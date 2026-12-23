// The writer app: a typewriter page that keeps every draft. Start reading here.
//
//   marks.js   crossed-out words and new words (the heart of the app)
//   words.js   counting, comparing two drafts, following one paragraph back in time
//   store.js   saving in this browser, and the backup file
//   panels.js  every screen that opens over the page: scenes, the diary's days, drafts, the record, settings
//   this file  the page itself: typing, the typewriter feel, saving while you write
import { EditorState, Transaction } from '@codemirror/state';
import { EditorView, keymap, placeholder } from '@codemirror/view';
import { history, historyKeymap, standardKeymap, undo, redo, undoDepth, redoDepth } from '@codemirror/commands';
import * as store from './store.js';
import * as sound from './sound.js';
import { marks, marksExtension, setMarks, showMarks, broughtBack, outside, nothing, putBack, takeOff, ghostText } from './marks.js';
import { changesBetween, countWords } from './words.js';
import { $, h, n, dateKey, fromKey, fullDate, shortDate, toast } from './dom.js';
import { startPanels } from './panels.js';

const BREAK = 30 * 60 * 1000;   // after a break this long, the page as it was is kept as a draft by itself
const TYPING = 2 * 60 * 1000;   // pauses up to this long still count as time at the page

// ---- What's open ----
export const cur = { book: null, scene: null, drafts: [], day: null, view: null };
// The diary is like a book with one page for each day. The page is the same as a scene everywhere else, so
// it's saved, backed up and crossed out the same way. It has no record, no finished drafts and no order.
const DIARY = { id: 'diary', order: [], off: true };
export const inDiary = () => cur.book === DIARY;
let turned = ''; // the date, when the diary was opened on today's page
let saved = nothing.count, savedOnce = false, lastKey = 0, saving = Promise.resolve(), timer = 0, asleep = false;
const kept = new Map(); // each scene's undo history, for as long as the app is open

// ---- Settings, on this device only ----
const defaults = { typewriter: true, sound: false, marks: true, backedUp: 0, nudged: '' };
export const settings = { ...defaults };
try { Object.assign(settings, JSON.parse(localStorage.getItem('writer-app:settings') || '{}')); } catch { /* start with the usual ones */ }
export function set(change) {
  Object.assign(settings, change);
  try { localStorage.setItem('writer-app:settings', JSON.stringify(settings)); } catch { /* they still count until the app closes */ }
  dress();
}
function dress() {
  document.body.classList.toggle('plain', !settings.typewriter);
  $('marks').setAttribute('aria-pressed', settings.marks);
  $('marks').textContent = settings.marks ? 'Hide marks' : 'Show marks';
  if (cur.view) { cur.view.dispatch({ effects: showMarks.of(showing()) }); layout(); }
}
const showing = () => ({ on: settings.marks, fresh: cur.scene.draft > 1 });

// ---- The page ----
function newState(scene) {
  return EditorState.create({
    doc: scene.text,
    selection: { anchor: Math.min(scene.caret ?? scene.text.length, scene.text.length) },
    extensions: [
      history(),
      keymap.of([...standardKeymap, ...historyKeymap]),
      EditorView.lineWrapping,
      placeholder(scene.date ? 'Start typing.' : 'Start typing. Backspace crosses words out instead of erasing them.'),
      EditorView.contentAttributes.of({ 'aria-label': 'The page', spellcheck: 'true', autocorrect: 'on', autocapitalize: 'sentences' }),
      marksExtension(scene.marks, showing()),
      EditorView.updateListener.of(changed),
      EditorView.domEventHandlers({
        copy: () => { rememberCopy(); return false; },
        cut: () => { rememberCopy(); return false; },
        click: (e, view) => {
          const g = e.target.closest && e.target.closest('.ghost');
          if (g) { offerGhost(view, view.posAtDOM(g)); return true; }
          closeGhost(); return false;
        },
      }),
    ],
  });
}
function rememberCopy() {
  const { state } = cur.view, { from, to } = state.selection.main;
  if (to > from) outside.copied = state.sliceDoc(from, to);
}

function changed(u) {
  if (u.docChanged || u.transactions.some(t => t.effects.some(e => e.is(setMarks)))) {
    const now = Date.now(), s = cur.scene, before = u.startState.doc.toString();
    if (s.edited && now - s.edited > BREAK) keepDraft(before, u.startState.field(marks), s.edited);
    if (outside.recording && u.docChanged) { if (now - lastKey < TYPING) cur.day.ms += now - lastKey; lastKey = now; }
    s.edited = now;
    saveSoon();
    if (u.transactions.some(t => t.isUserEvent('input.type') || t.isUserEvent('delete'))) typed(u);
    showCount();
  }
  if (u.docChanged || u.selectionSet || u.geometryChanged) carriage();
  if (u.docChanged) closeGhost();
}

// A draft the app keeps by itself, unless the last one says exactly the same.
function keepDraft(text, m, at) {
  if (!text.trim() || (cur.drafts[0] && cur.drafts[0].text === text)) return;
  const d = { id: store.newId(), scene: cur.scene.id, book: cur.book.id, at, text, marks: { ...m, run: undefined }, auto: true, name: '' };
  cur.drafts.unshift(d);
  pending.push(['drafts', d]);
  saveSoon();
}
const pending = [];

// ---- Saving ----
// Half a second after the last key, and at once when the app is closed or put away.
function saveSoon() { clearTimeout(timer); timer = setTimeout(flush, 500); }
function gather() {
  const m = cur.view.state.field(marks), s = cur.scene;
  s.text = cur.view.state.doc.toString();
  s.marks = { ghosts: m.ghosts, added: m.added, count: m.count };
  s.caret = cur.view.state.selection.main.head;
  if (cur.day.date !== dateKey()) cur.day = newDay();
  for (const k of ['typed', 'pasted', 'cut']) cur.day[k] = Math.max(0, cur.day[k] + m.count[k] - saved[k]);
  saved = m.count;
}
export function flush() {
  clearTimeout(timer);
  if (!cur.view || asleep) return saving;
  gather();
  const extra = pending.splice(0), stamp = cur.scene.edited;
  const items = [...extra];
  if (!inDiary()) items.push(['scenes', { ...cur.scene }], ['books', { ...cur.book }]);
  else if (cur.scene.edited) items.push(['scenes', { ...cur.scene }]); // looking at an empty day doesn't make a page
  if (cur.day.typed || cur.day.pasted || cur.day.cut || cur.day.ms) items.push(['days', { ...cur.day }]);
  saving = saving.then(() => store.save(items)).then(() => {
    $('trouble').hidden = true;
    if (!savedOnce && cur.scene.text) { savedOnce = true; if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); }
    try { const l = JSON.parse(localStorage.getItem('writer-app:last') || 'null'); if (l && l.edited <= stamp) localStorage.removeItem('writer-app:last'); } catch { /* nothing to tidy */ }
  }).catch(() => { pending.unshift(...extra); $('trouble').hidden = false; });
  return saving;
}
// When a phone closes the app it may not wait for the real save, so a second copy of this page goes
// somewhere that saves on the spot. The next time the app opens, the newer of the two wins.
function putAway() {
  if (!cur.view || asleep) return;
  gather();
  try { localStorage.setItem('writer-app:last', JSON.stringify({ id: cur.scene.id, text: cur.scene.text, marks: cur.scene.marks, edited: cur.scene.edited })); } catch { /* too long for it: the real save is on its way */ }
  flush();
}
addEventListener('pagehide', putAway);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return putAway();
  // A phone keeps the app open for days. Coming back on another day opens that day's page, unless
  // you were writing in the last half hour (just past midnight, for example).
  if (cur.view && !asleep && inDiary() && turned === cur.scene.date && turned !== dateKey() && !location.hash && Date.now() - cur.scene.edited > BREAK) openDiary();
});
// The second copy goes back to its page before anything opens, whichever page that was.
async function rescue() {
  try {
    const l = JSON.parse(localStorage.getItem('writer-app:last') || 'null');
    const s = l && (await store.get('scenes', l.id) || dayPage(l.id));
    if (s && l.edited > s.edited) await store.save([['scenes', { ...s, text: l.text, marks: l.marks, edited: l.edited }]]);
  } catch { /* no second copy */ }
}

const newDay = (book = cur.book) => ({ id: `${book.id} ${dateKey()}`, book: book.id, date: dateKey(), typed: 0, pasted: 0, cut: 0, ms: 0 });

// ---- Opening ----
const blank = book => ({ id: store.newId(), book: book.id, title: '', text: '', marks: { ghosts: [], added: [], count: nothing.count }, draft: 1, edited: 0, removed: 0 });
const dayPage = id => store.dateOf(id) && { ...blank(DIARY), id, date: store.dateOf(id) };

export async function newBook() {
  const book = { id: store.newId(), title: '', order: [], made: Date.now(), paused: false }, scene = blank(book);
  book.order = [scene.id]; book.last = scene.id;
  if (cur.view) await flush();
  await store.save([['books', book], ['scenes', scene]]);
  await openBook(book.id);
}
export async function addScene() {
  await flush();
  const scene = blank(cur.book);
  cur.book.order.splice(cur.book.order.indexOf(cur.scene.id) + 1, 0, scene.id);
  await store.save([['scenes', scene], ['books', { ...cur.book }]]);
  await openScene(scene.id);
}
const remember = (key, value) => { try { value ? localStorage.setItem(key, value) : localStorage.removeItem(key); } catch { /* next time it opens the book written in last */ } };
export async function openBook(id) {
  if (cur.view) await flush();
  const book = await store.get('books', id);
  await openScene(book.order.includes(book.last) ? book.last : book.order[0], book);
  remember('writer-app:book', id); remember('writer-app:diary', '');
}
// The book you had open last, or else the one written in last.
export async function openLastBook() {
  const books = await store.all('books'), scenes = await store.all('scenes');
  const written = b => Math.max(0, ...scenes.filter(x => x.book === b.id).map(x => x.edited));
  books.sort((a, b) => written(b) - written(a));
  let last = null;
  try { last = localStorage.getItem('writer-app:book'); } catch { /* the one written in last, then */ }
  if (!books.length) await newBook();
  else await openBook(books.some(b => b.id === last) ? last : books[0].id);
}
export async function openDiary(date = dateKey()) {
  await openScene(store.pageId(date), DIARY);
  turned = date === dateKey() ? date : '';
  remember('writer-app:diary', 'open');
}
export async function openScene(id, book = cur.book) {
  let scene, drafts, day, stamp;
  do { // once more if somebody typed while this was loading, so those letters are saved too
    if (cur.view) { await flush(); stamp = cur.scene.edited; }
    scene = await store.get('scenes', id) || dayPage(id); drafts = await store.draftsOf(id);
    day = book === cur.book ? cur.day : await store.get('days', `${book.id} ${dateKey()}`) || newDay(book);
  } while (cur.view && cur.scene.edited !== stamp);
  if (!scene) return;
  if (cur.scene && cur.view) kept.set(cur.scene.id, cur.view.state);
  Object.assign(cur, { book, day, scene, drafts });
  cur.book.last = id;
  outside.recording = !book.off;
  lastKey = 0;
  let state = kept.get(id);
  if (!state || state.doc.toString() !== scene.text) state = newState(scene);
  saved = state.field(marks).count;
  show(state);
  cur.view.dispatch({ effects: showMarks.of(showing()) });
  names(); showCount(); closeGhost(); layout(); toLine(false);
}
// Always a new view, never a new state in the old one: Chrome on Android would go on typing into the last
// scene's text (it keeps its own copy for the keyboard, and the library doesn't reset it).
function show(state) {
  const had = cur.view && cur.view.hasFocus;
  if (cur.view) cur.view.destroy();
  cur.view = new EditorView({ state, parent: $('editor') });
  if (had) cur.view.focus();
}
// Puts the page down without saving it: it's been torn out, or a backup has just changed it.
function putDown() { clearTimeout(timer); kept.delete(cur.scene.id); pending.length = 0; cur.view.destroy(); cur.view = null; }
export async function reopen() { putDown(); await openScene(cur.scene.id); }
// Deletes a diary page for good, with its older versions.
export async function tearOut() {
  await flush();
  const { id } = cur.scene, drafts = await store.draftsOf(id);
  putDown();
  await store.remove([['scenes', id], ...drafts.map(d => ['drafts', d.id])]);
  remember('writer-app:last', '');
  await openDiary();
}
export const sceneName = (scene, book = cur.book) => scene.date ? shortDate(fromKey(scene.date)) : scene.title.trim() || `Scene ${book.order.indexOf(scene.id) + 1}`;
export function names() {
  $('title').value = cur.scene.title;
  $('title').placeholder = sceneName({ ...cur.scene, title: '' });
  $('where').textContent = sceneName(cur.scene);
  $('draftno').textContent = `Draft ${cur.scene.draft}`;
  // The diary's machine is another color, so you always know which one you're typing in.
  const diary = inDiary();
  document.body.classList.toggle('diary', diary);
  $('title').hidden = $('drafts').hidden = diary; $('date').hidden = !diary;
  if (diary) $('date').textContent = fullDate(fromKey(cur.scene.date));
  $('scenes').href = diary ? '#/days' : '#/scenes';
  $('other').textContent = diary ? 'Book' : 'Diary';
  const enamel = getComputedStyle(document.body).backgroundColor;
  for (const m of document.querySelectorAll('meta[name=theme-color]')) if (matchMedia(m.media).matches) m.content = enamel;
}

// ---- Drafts ----
export async function finishDraft() {
  const text = cur.view.state.doc.toString(), m = cur.view.state.field(marks), number = cur.scene.draft;
  if (!text.trim()) return toast('This page is empty. Write something first.');
  const d = { id: store.newId(), scene: cur.scene.id, book: cur.book.id, at: Date.now(), text, marks: { ghosts: m.ghosts, added: m.added, count: m.count }, number, name: '' };
  cur.drafts.unshift(d); pending.push(['drafts', d]);
  cur.scene.draft++;
  // A clean page: the crossed-out words stay in the finished draft.
  cur.scene.text = text; cur.scene.caret = cur.view.state.selection.main.head;
  cur.scene.marks = { ghosts: [], added: [], count: m.count };
  show(newState(cur.scene));
  names(); await flush(); toLine(false);
  toast(`Draft ${number} is saved. You’re on draft ${number + 1}.`);
}
// Brings older words into the page, as marks you can see and undo. `from` and `to` are the part that changes.
export async function bringBack(old, from = 0, to = cur.view.state.doc.length) {
  const view = cur.view, now = view.state.sliceDoc(from, to);
  if (from === 0 && to === view.state.doc.length) keepDraft(now, view.state.field(marks), Date.now());
  const changes = changesBetween(now, old, from);
  if (changes.length) view.dispatch({ changes, annotations: [broughtBack.of(true), Transaction.userEvent.of('input.bringback')] });
  await flush();
}
export async function record(on) {
  await flush();
  outside.recording = on;
  cur.book.off = !on;
  if (!on) cur.book.paused = true;
  await flush(); showCount();
}

// ---- Tapping a crossed-out word ----
function offerGhost(view, pos) {
  const list = view.state.field(marks).ghosts, i = list.findIndex(g => g.pos === pos && g.text.trim());
  if (i < 0) return;
  const text = ghostText(list[i].text.trim());
  $('ghost').replaceChildren(
    h('p', {}, h('s', {}, text)),
    h('div', {},
      h('button', { onclick: () => { putBack(view, i); closeGhost(); } }, 'Put it back'),
      h('button', { class: 'quiet', onclick: () => { takeOff(view, i); closeGhost(); toast('Taken off the page.', 'Undo', () => undo(view)); } }, 'Take it off the page')));
  $('ghost').hidden = false;
}
function closeGhost() { $('ghost').hidden = true; }

// ---- The typewriter feel ----
// The line you're typing stays at one height and the paper moves up behind it. The red pointer follows
// your place in the line. The bell rings near the end of a line, when the sounds are on.
const desk = $('desk'), LINE = 0.58;
let rang = false;
function layout() {
  const title = (inDiary() ? $('date') : $('title')).offsetHeight + 34;
  $('lead').style.height = settings.typewriter ? `${Math.max(12, Math.round(desk.clientHeight * LINE - title))}px` : '12px';
  carriage();
}
function toLine(always = true) {
  if (!cur.view) return;
  cur.view.requestMeasure({
    key: 'line',
    read: v => v.coordsAtPos(v.state.selection.main.head),
    write: c => {
      if (!c) return;
      const box = desk.getBoundingClientRect(), at = c.top - box.top, target = desk.clientHeight * LINE;
      if (settings.typewriter ? always || at < 0 || at > target : at < 0 || at > desk.clientHeight - 60) desk.scrollTop += at - target;
    },
  });
}
function carriage() {
  if (!cur.view || !settings.typewriter) return;
  cur.view.requestMeasure({
    key: 'carriage',
    read: v => { const c = v.coordsAtPos(v.state.selection.main.head), r = $('ruler').getBoundingClientRect(), t = v.contentDOM.getBoundingClientRect(); return c && { x: c.left - r.left, start: t.left - r.left, wide: t.width }; },
    write: m => {
      if (!m) return;
      $('ruler').style.setProperty('--start', `${m.start}px`); $('ruler').style.setProperty('--wide', `${m.wide}px`);
      $('pointer').style.transform = `translateX(${m.x}px)`;
      const near = (m.x - m.start) / m.wide > 0.86;
      if (near && !rang && settings.sound && ringing) sound.bell();
      rang = near; ringing = false;
    },
  });
}
let ringing = false;
function typed(u) {
  if (!settings.typewriter) return;
  toLine();
  if (settings.sound) {
    let last = '';
    u.changes.iterChanges((a, b, c, d, t) => { last = t.toString(); });
    sound.ready(); sound.key(/^\s*$/.test(last)); ringing = true;
  }
}
function showCount() {
  const c = cur.view.state.field(marks).count, d = cur.day;
  if (inDiary()) { const words = countWords(cur.view.state.doc.toString()); $('today').textContent = words ? n(words, 'word') : ''; }
  else $('today').textContent = outside.recording ? `${n(Math.max(0, d.typed + c.typed - saved.typed), 'word')} today` : 'Record is off';
  $('undo').disabled = !undoDepth(cur.view.state); $('redo').disabled = !redoDepth(cur.view.state);
}

// ---- The buttons around the page ----
const keep = e => e.preventDefault(); // so a tap doesn't close the phone's keyboard
for (const [id, does] of [['undo', undo], ['redo', redo]]) {
  $(id).addEventListener('mousedown', keep);
  $(id).addEventListener('click', () => { does(cur.view); toLine(false); });
}
$('other').addEventListener('click', async () => { await (inDiary() ? openLastBook() : openDiary()); if (!cur.scene.text) cur.view.focus(); });
$('marks').addEventListener('mousedown', keep);
$('marks').addEventListener('click', () => set({ marks: !settings.marks }));
$('title').addEventListener('input', e => { cur.scene.title = e.target.value; $('where').textContent = sceneName(cur.scene); saveSoon(); });
$('title').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); cur.view.focus(); } });
$('paper').addEventListener('click', e => { if (e.target === $('paper')) { cur.view.focus(); cur.view.dispatch({ selection: { anchor: cur.view.state.doc.length } }); } });
$('copyall').addEventListener('click', async () => {
  const text = cur.view.state.doc.toString();
  try { await navigator.clipboard.writeText(text); toast('Copied. Paste it somewhere safe.'); } catch { toast('Couldn’t copy. Select the words on the page and copy them.'); }
});
addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key === 's') { e.preventDefault(); flush().then(() => toast('Saved. The app also saves by itself while you type.')); } });

// Fit the space above the phone's keyboard.
const fit = () => { const v = window.visualViewport; document.documentElement.style.setProperty('--h', `${v ? v.height : innerHeight}px`); if (v && v.offsetTop) scrollTo(0, 0); };
if (window.visualViewport) window.visualViewport.addEventListener('resize', fit);
fit();
new ResizeObserver(() => { layout(); if (cur.view && cur.view.hasFocus) toLine(); }).observe(desk);

// ---- One tab at a time ----
// Two tabs writing the same page would save over each other, so the newest one asks the other to finish.
const channel = 'BroadcastChannel' in window ? new BroadcastChannel('writer-app') : null;
async function takeOver() {
  if (!navigator.locks) return;
  await new Promise(go => {
    const hold = steal => navigator.locks.request('writer-app', steal ? { steal: true } : {}, () => { go(); return new Promise(let_go => { release = let_go; }); }).catch(() => sleep());
    hold(false);
    if (channel) channel.postMessage('mine');
    setTimeout(() => { if (!release) hold(true); }, 2500);
  });
}
let release = null;
function sleep() { if (asleep) return; asleep = true; $('elsewhere').hidden = false; document.body.classList.add('asleep'); }
if (channel) channel.onmessage = async e => { if (e.data !== 'mine' || asleep || !release) return; await flush(); sleep(); release(); };
$('here').addEventListener('click', () => location.reload());

// ---- Start ----
async function start() {
  await takeOver();
  try { await store.open(); } catch {
    $('nosave').hidden = false; return;
  }
  await rescue();
  let diary = false;
  try { diary = !!localStorage.getItem('writer-app:diary'); } catch { /* the book, then */ }
  await (diary ? openDiary() : openLastBook());
  dress();
  startPanels();
  document.body.classList.add('ready');
  if (document.fonts) document.fonts.ready.then(() => { cur.view.requestMeasure(); layout(); toLine(false); });
  if (/KAKAOTALK/i.test(navigator.userAgent)) $('inapp').hidden = false;
  nudge();
  if ('serviceWorker' in navigator) {
    const had = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('sw.js').catch(() => {});
    // A new version is in: load it now if nothing was typed yet, or the next time the app opens.
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !lastKey && !location.hash) location.reload(); });
  }
}
// Once a day at most: words that only live in one browser can be lost, so say when there's no fresh copy.
async function nudge() {
  const today = dateKey(), scenes = await store.all('scenes');
  const since = scenes.filter(s => s.edited > settings.backedUp && s.text.trim());
  if (settings.nudged === today || !since.length || Math.min(...since.map(s => s.edited)) > Date.now() - 12 * 36e5) return;
  set({ nudged: today });
  toast('Your newest words are only in this browser.', 'Save a backup', () => { location.hash = '#/more'; });
}
start();
