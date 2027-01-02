// The writer app: a typewriter page that keeps every draft. Start reading here.
//
//   marks.js    crossed-out words and new words (the heart of the app)
//   looks.js    italic and bold, kept beside the text
//   format.js   the formatting buttons: italic, bold, a scene break and a list
//   words.js    counting, comparing two drafts, following one paragraph back in time
//   kinds.js    what a page can be (a chapter, an idea, a diary page…) and the words for it
//   store.js    saving in this browser, and the backup file
//   lock.js     the diary's lock: scrambling, the passcode and the recovery code
//   route.js    where you are in the app, and how Back works
//   screens.js  the cover, a novel's front page, the lists, and everything that opens over a page
//   this file   the page itself: typing, the typewriter feel, saving while you write
import { EditorState, Transaction } from '@codemirror/state';
import { EditorView, keymap, placeholder, ViewPlugin, MatchDecorator, Decoration } from '@codemirror/view';
import { history, historyKeymap, standardKeymap, undo, redo, undoDepth, redoDepth } from '@codemirror/commands';
import * as store from './store.js';
import * as sound from './sound.js';
import { marks, marksExtension, setMarks, setLooks, showMarks, broughtBack, outside, nothing, toKeep, putBack, takeOff, ghostText } from './marks.js';
import { sameLooks } from './looks.js';
import { formatExtension, toggle, isOn, inList, sceneBreak, list, ITALIC, BOLD } from './format.js';
import { changesBetween, countWords } from './words.js';
import { KINDS, isNote, isUsed, kindOf, pageKind, pageName, bookName, links } from './kinds.js';
import { $, h, n, dateKey, fromKey, fullDate, toast } from './dom.js';
import { go, redraw } from './route.js';
import { startScreens } from './screens.js';

const BREAK = 30 * 60 * 1000;   // after a break this long, the page as it was is kept as a draft by itself
const AWAY = 5 * 60 * 1000;      // away from the app this long, the diary locks by itself (when it has a lock)
const TYPING = 2 * 60 * 1000;   // pauses up to this long still count as time at the page

// ---- What's open ----
export const cur = { book: null, page: null, drafts: [], day: null, view: null }; // nothing, while no page is open
// The diary is like a book with one page for each day. It has no record, no finished drafts and no order.
export const DIARY = { id: 'diary', title: '', order: [], off: true };
let asToday = false; // the diary was opened on "today," whatever day that is
let saved = nothing.count, savedOnce = false, lastKey = 0, touched = false, saving = Promise.resolve(true), unsaved = false, timer = 0, asleep = false;
const kept = new Map(); // each page's undo history, for as long as the app is open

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
  if (cur.view) { cur.view.dispatch({ effects: showMarks.of(showing()) }); carriage(); }
}
const showing = () => ({ on: settings.marks, fresh: cur.page.draft > 1 });

// ---- The page ----
const linkMarks = new MatchDecorator({ regexp: /(?:https?:\/\/|www\.)[^\s<>"“”]*[^\s<>"“”.,;:!?)\]'’]/gi, decoration: Decoration.mark({ class: 'link' }) });
const linkPlugin = ViewPlugin.define(view => ({ deco: linkMarks.createDeco(view), update(u) { this.deco = linkMarks.updateDeco(u, this.deco); } }), { decorations: v => v.deco });
const starting = page => page.date ? 'Start typing.' : (KINDS[page.kind] || KINDS.chapter).start;
function newState(page) {
  return EditorState.create({
    doc: page.text,
    selection: { anchor: Math.min(page.caret ?? page.text.length, page.text.length) },
    extensions: [
      history(),
      formatExtension(pageKind(page, cur.book) === 'chapter'),
      keymap.of([...standardKeymap, ...historyKeymap]),
      EditorView.lineWrapping,
      placeholder(starting(page)),
      linkPlugin,
      EditorView.contentAttributes.of({ 'aria-label': 'The page', spellcheck: 'true', autocorrect: 'on', autocapitalize: 'sentences' }),
      marksExtension(page.marks, showing()),
      EditorView.updateListener.of(changed),
      EditorView.domEventHandlers({
        click: (e, view) => {
          const g = e.target.closest && e.target.closest('.ghost');
          if (g) { offerGhost(view, g); return true; }
          closeGhost();
          if (e.target.closest && e.target.closest('.link')) offerLink(view, view.posAtDOM(e.target.closest('.link')));
          return false;
        },
      }),
    ],
  });
}

function changed(u) {
  if (u.docChanged || u.transactions.some(t => t.effects.some(e => e.is(setMarks) || e.is(setLooks)))) {
    const now = Date.now(), s = cur.page, before = u.startState.doc.toString();
    if (s.edited && now - s.edited > BREAK) keepDraft(before, u.startState.field(marks), s.edited);
    if (outside.recording && u.docChanged) { if (now - lastKey < TYPING) cur.day.ms += now - lastKey; lastKey = now; }
    s.edited = now;
    saveSoon();
    if (u.transactions.some(t => t.isUserEvent('input.type') || t.isUserEvent('delete'))) typed(u);
    showCount();
  }
  if (u.docChanged || u.selectionSet || u.geometryChanged) carriage();
  showLook();
  if (u.docChanged) closeGhost();
}

// A draft the app keeps by itself, unless the last one says exactly the same and looks the same.
function keepDraft(text, m, at) {
  const last = cur.drafts[0];
  if (!text.trim() || (last && last.text === text && sameLooks(last.marks.looks || [], m.looks))) return;
  const d = { id: store.newId(), scene: cur.page.id, book: cur.book.id, at, text, marks: toKeep(m), auto: true, name: '' };
  cur.drafts.unshift(d);
  pending.push(['drafts', d]);
  saveSoon();
}
const pending = [];

// ---- Saving ----
// Half a second after the last key, and at once when the app is closed or put away.
function saveSoon() { unsaved = true; clearTimeout(timer); timer = setTimeout(flush, 500); }
function gather() {
  const m = cur.view.state.field(marks), p = cur.page;
  p.text = cur.view.state.doc.toString();
  p.marks = toKeep(m);
  p.caret = cur.view.state.selection.main.head;
  if (cur.day.date !== dateKey()) cur.day = newDay(cur.book);
  for (const k of ['typed', 'pasted', 'cut']) cur.day[k] = Math.max(0, cur.day[k] + m.count[k] - saved[k]);
  saved = m.count;
}
// Says whether it worked, so a page is never put away with words that aren't saved. If it didn't, it tries again by
// itself every three seconds.
export function flush() {
  clearTimeout(timer);
  if (!cur.view || asleep) return saving;
  gather(); unsaved = false; morePad();
  const extra = pending.splice(0), stamp = cur.page.edited, words = !!cur.page.text, items = [...extra];
  if (!cur.page.date) items.push(['scenes', { ...cur.page }], ['books', { ...cur.book }]);
  else if (cur.page.edited) items.push(['scenes', { ...cur.page }]); // looking at an empty day doesn't make a page
  if (cur.day.typed || cur.day.pasted || cur.day.cut || cur.day.ms) items.push(['days', { ...cur.day }]);
  saving = saving.then(() => store.save(items)).then(() => {
    $('trouble').hidden = true;
    if (!savedOnce && words) { savedOnce = true; if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); }
    try { const l = JSON.parse(localStorage.getItem('writer-app:last') || 'null'); if (l && l.edited <= stamp) forget(); } catch { /* nothing to tidy */ }
    if (copyAt && copyAt <= stamp) forgetSealed();
    return true;
  }).catch(e => { pending.unshift(...extra); unsaved = true; $('trouble').hidden = false; if (e.message === store.STALE) sleep(); else { clearTimeout(timer); timer = setTimeout(flush, 3000); } return false; });
  return saving;
}
const forget = () => { try { localStorage.removeItem('writer-app:last'); } catch { /* there is none */ } };
// When a phone closes the app it may not wait for the real save, so a second copy of this page goes
// somewhere that saves on the spot. The next time the app opens, the newer of the two wins.
function putAway() {
  if (!cur.view || asleep) return;
  gather(); copyAway(); flush();
}
const copyOf = p => ({ id: p.id, text: p.text, marks: p.marks, caret: p.caret, edited: p.edited });
function copyAway() {
  const copy = copyOf(cur.page);
  try {
    if (!cur.page.date || !store.hasLock()) return localStorage.setItem('writer-app:last', JSON.stringify(copy));
    if (!copy.edited || copy.edited === copyAt) return;
    const text = store.copyWith(pad, copy); // never a readable copy of a locked diary
    pad = null;
    if (text) { localStorage.setItem(SEALED, text); copyAt = copy.edited; }
    morePad();
  } catch { /* too long for it: the real save is on its way */ }
}
// With the diary's lock on, that copy is scrambled with a pad that's made ahead of time, big enough to go on typing.
const SEALED = 'writer-app:last-diary';
let pad = null, making = false, copyAt = 0;
function forgetSealed() { copyAt = 0; try { localStorage.removeItem(SEALED); } catch { /* there is none */ } }
async function morePad() {
  if (making || !cur.view || !cur.page.date || !store.hasLock() || store.isShut()) return;
  const size = 65536 + 6 * JSON.stringify(copyOf(cur.page)).length;
  if (pad && pad.room > size / 2) return;
  making = true;
  try { const made = await store.newPad(size); pad = store.isShut() ? null : made; } catch { /* the real save is still there */ } finally { making = false; }
}
addEventListener('pagehide', putAway);
document.addEventListener('visibilitychange', async () => {
  if (document.hidden) { putAway(); return left(); }
  if (await cameBack()) return;
  // A phone keeps the app open for days. Coming back to the diary on another day opens that day's page.
  if (cur.view && !asleep && location.hash === '#/diary/today' && todayId() !== cur.page.id) redraw();
});
// The second copy goes back to its page before anything opens, whichever page that was. A diary page waits until the
// diary is opened. If the saved page says something else, that stays as an older version.
async function rescue() { try { await putBackCopy(JSON.parse(localStorage.getItem('writer-app:last') || 'null')); } catch { /* no second copy */ } }
async function putBackCopy(l) {
  const p = l && (await store.get('scenes', l.id) || dayPage(l.id));
  if (!p || l.edited <= p.edited) return;
  const items = [['scenes', { ...p, text: l.text, marks: l.marks, caret: l.caret, edited: l.edited }]];
  if (p.text.trim() && !l.text.startsWith(p.text.trimEnd())) items.push(['drafts', { id: store.newId(), scene: p.id, book: p.book, at: p.edited, text: p.text, marks: toKeep(p.marks), auto: true, name: '' }]);
  await store.save(items);
}

// ---- The diary's lock ----
// Once it's opened, the diary stays open until the app is closed, or left for five minutes, or "Lock now."
let leftAt = 0, awayTimer = 0;
export async function openDiary(secret) {
  const bad = await store.openDiary(secret);
  if (bad !== null) $('toast').hidden = true; // it may still say that the diary is locked
  if (bad === null) return false;
  try {
    const raw = localStorage.getItem(SEALED), plain = JSON.parse(localStorage.getItem('writer-app:last') || 'null');
    if (raw) { await putBackCopy(await store.openCopy(raw)); forgetSealed(); }
    if (plain && store.dateOf(plain.id)) { await putBackCopy(plain); forget(); } // from an old tab that didn't know about the lock
  } catch { /* the saved page is the newest */ }
  if (bad) toast(`${n(bad, 'saved page')} in the diary couldn’t be opened. Nothing was deleted.`);
  setTimeout(nudge, 1500);
  if (document.hidden) left(); // somebody left while it was opening
  return true;
}
// Forgets the key, and every diary word the app still had in memory. If the page can't be saved, it stays
// open: those words are only here.
export async function lockDiary() {
  if (!store.hasLock() || store.isShut()) return true;
  if (cur.view && cur.page.date && !await putDown()) return false;
  store.shutDiary(); pad = null;
  for (const id of [...kept.keys()]) if (store.dateOf(id)) kept.delete(id);
  outside.copied = '';
  if (cur.view) return true; // a novel that's open stays as it is
  wipe(); $('panel').replaceChildren();
  await redraw();
  return true;
}
// Takes the last page off the screen, and out of what's behind it.
function wipe() {
  $('stage').hidden = true;
  for (const id of ['editor', 'ghost', 'date', 'today', 'where']) $(id).replaceChildren();
  $('title').value = '';
  for (const id of ['days', 'notes', 'drafts', 'more']) $(id).removeAttribute('href');
}
const onDiary = () => store.hasLock() && !store.isShut();
function left() {
  if (!onDiary()) return;
  leftAt = Date.now(); clearTimeout(awayTimer); awayTimer = setTimeout(lockDiary, AWAY);
  if (location.hash.startsWith('#/diary')) document.body.classList.add('unseen'); // so its words don't flash up when somebody comes back late
}
async function cameBack() {
  clearTimeout(awayTimer);
  const late = onDiary() && leftAt && Date.now() - leftAt >= AWAY;
  leftAt = 0;
  if (late) await lockDiary();
  document.body.classList.remove('unseen');
  return late;
}
// Turning the lock on or off is done with no page open. Copies in the clear are thrown away with it.
export async function turnOnLock(lock, keys, stayOpen = false) {
  await flush(); await store.turnOn(lock, keys);
  forget(); wipe(); kept.clear(); outside.copied = '';
  if (!stayOpen) store.shutDiary();
}
export async function turnOffLock(secret) {
  if (!await openDiary(secret)) return false; // this puts an unsaved copy back on its page first
  return store.turnOff(secret);
}
export async function deleteDiary() { await store.deleteDiary(); forgetSealed(); }

const newDay = book => ({ id: `${book.id} ${dateKey()}`, book: book.id, date: dateKey(), typed: 0, pasted: 0, cut: 0, ms: 0 });

// ---- New pages, novels and documents ----
const blank = (book, more) => ({ id: store.newId(), book: book.id, title: '', text: '', marks: toKeep(nothing), draft: 1, made: Date.now(), edited: 0, removed: 0, ...more });
const dayPage = id => store.dateOf(id) && blank(DIARY, { id, date: store.dateOf(id) });
export const inBook = (pages, book) => pages.filter(p => p.book === book.id);
export const bookUsed = (book, pages) => !!book.title.trim() || book.order.length > 1 || inBook(pages, book).some(isUsed);

// One that was started and never used is used now, so empty ones don't pile up.
export async function newBook(kind) {
  const pages = await store.all('scenes'), empty = (await store.all('books')).find(b => kindOf(b) === kind && !bookUsed(b, pages) && (kind === 'novel' || b.order.length === 1));
  if (empty) return empty;
  const book = { id: store.newId(), kind, title: '', order: [], made: Date.now(), paused: false }, items = [['books', book]];
  if (kind === 'document') { const page = blank(book); book.order = [page.id]; items.push(['scenes', page]); }
  await store.save(items);
  return book;
}
// kind: 'chapter', or one of the notes. Gives back the new page's id.
export async function addPage(bookId, kind) {
  await flush();
  const book = await bookOf(bookId), final = book.order[book.order.length - 1];
  const empty = inBook(await store.all('scenes'), book).find(p => !p.removed && !isUsed(p) && (kind === 'chapter' ? p.id === final : p.kind === kind));
  if (empty) return empty.id;
  const page = blank(book, kind === 'chapter' ? {} : { kind });
  if (kind === 'chapter') book.order.push(page.id);
  await store.save([['scenes', page], ['books', { ...book }]]);
  return page.id;
}
// The one that's open, or else the saved one: so nobody writes over a change with an old copy.
const bookOf = async id => cur.book && cur.book.id === id ? cur.book : store.get('books', id);
export const saveBook = book => store.save([['books', { ...book }]]);

// ---- Opening a page, and putting it down ----
export const todayId = () => asToday && cur.view && cur.page.date && Date.now() - cur.page.edited < BREAK ? cur.page.id : store.pageId(dateKey()); // just past midnight, you stay on the page you're writing
// The page's own address.
export const base = () => cur.page.date ? `#/diary/${asToday ? 'today' : cur.page.date}` : `#/page/${cur.page.id}`;

export async function openPage(id, today = false) {
  if (cur.view && cur.page.id === id) { asToday = today; return true; }
  const page = await store.get('scenes', id) || dayPage(id);
  const book = page && (page.date ? DIARY : await store.get('books', page.book));
  if (!book || page.removed) return false;
  const drafts = await store.draftsOf(id), day = await store.get('days', `${book.id} ${dateKey()}`) || newDay(book);
  Object.assign(cur, { book, page, drafts, day });
  asToday = today; lastKey = 0;
  if (pageKind(page, book) === 'chapter') book.last = id;
  outside.recording = !book.off && !isNote(page);
  let state = kept.get(id);
  if (!state || state.doc.toString() !== page.text) state = newState(page);
  saved = state.field(marks).count;
  $('stage').hidden = false;
  show(state);
  desk.scrollTop = 0;
  // Back to where you were typing, even far down a long chapter.
  cur.view.dispatch({ effects: [showMarks.of(showing()), EditorView.scrollIntoView(cur.view.state.selection.main.head, { yMargin: 60 })] });
  names(); showCount(); showLook(); closeGhost(); carriage(); toLine();
  pad = null; morePad();
  return true;
}
// Saves the page and closes it. If somebody types while it's saving, it saves once more.
export async function putDown() {
  let stamp;
  while (cur.view && cur.page.edited !== stamp) { stamp = cur.page.edited; if (!await flush()) return false; }
  if (cur.view) { kept.set(cur.page.id, cur.view.state); drop(); }
  return true;
}
function drop() {
  clearTimeout(timer); pending.length = 0; closeGhost();
  cur.view.destroy(); Object.assign(cur, { view: null, book: null, page: null, drafts: [], day: null });
}
// Deletes for good: one page with its older versions, or a whole novel or document.
export async function remove(book, page) {
  if (cur.view) { await flush(); drop(); }
  const pages = page ? [page] : inBook(await store.all('scenes'), book), ids = new Set(pages.map(p => p.id));
  const drafts = (await store.all('drafts')).filter(d => ids.has(d.scene)), days = page ? [] : (await store.all('days')).filter(d => d.book === book.id);
  await store.remove([...pages.map(p => ['scenes', p.id]), ...drafts.map(d => ['drafts', d.id]), ...days.map(d => ['days', d.id]), ...(page ? [] : [['books', book.id]])]);
  for (const id of ids) kept.delete(id);
  forget(); forgetSealed();
}
// Always a new view, never a new state in the old one: Chrome on Android would go on typing into the last
// page's text (it keeps its own copy for the keyboard, and the library doesn't reset it).
function show(state) {
  const had = cur.view && cur.view.hasFocus;
  if (cur.view) cur.view.destroy();
  cur.view = new EditorView({ state, parent: $('editor') });
  if (had) cur.view.focus();
}
// What's around the page: its title, and the bar at the top.
export function names() {
  const { page, book } = cur, kind = pageKind(page, book), diary = kind === 'diary', note = isNote(page), at = base();
  $('title').hidden = diary; $('date').hidden = !diary;
  if (diary) $('date').textContent = fullDate(fromKey(page.date));
  $('title').value = page.title;
  $('title').placeholder = note ? KINDS[kind].title : kind === 'document' ? 'Title' : pageName({ ...page, title: '', text: '' }, book);
  const up = diary ? ['#/', 'Home'] : kind === 'document' ? ['#/documents', 'Documents'] : [`#/novel/${book.id}`, bookName(book)];
  $('up').href = up[0]; $('where').textContent = up[1];
  $('draftno').textContent = `Draft ${page.draft}`;
  for (const [id, on] of [['days', diary], ['notes', kind === 'chapter'], ['drafts', !diary && !note], ['more', true]]) { $(id).hidden = !on; $(id).href = `${at}/${id}`; }
}

// ---- Drafts ----
export async function finishDraft() {
  const text = cur.view.state.doc.toString(), m = cur.view.state.field(marks), number = cur.page.draft;
  if (!text.trim()) return toast('This page is empty. Write something first.');
  const d = { id: store.newId(), scene: cur.page.id, book: cur.book.id, at: Date.now(), text, marks: toKeep(m), number, name: '' };
  cur.drafts.unshift(d); pending.push(['drafts', d]);
  cur.page.draft++;
  // A clean page: the crossed-out words stay in the finished draft.
  cur.page.text = text; cur.page.caret = cur.view.state.selection.main.head;
  cur.page.marks = { ghosts: [], added: [], looks: m.looks, count: m.count };
  show(newState(cur.page));
  names(); await flush(); toLine();
  toast(`Draft ${number} is saved. You’re on draft ${number + 1}.`);
}
// Brings older words into the page, as marks you can see and undo, and looking the way they did. `from` and `to` are the
// part that changes.
export async function bringBack(old, looks = [], from = 0, to = cur.view.state.doc.length) {
  const view = cur.view, now = view.state.sliceDoc(from, to);
  if (from === 0 && to === view.state.doc.length) keepDraft(now, view.state.field(marks), Date.now());
  const changes = changesBetween(now, old, from);
  view.dispatch({ changes, effects: setLooks.of({ from, to: from + old.length, looks }), annotations: [broughtBack.of(true), Transaction.userEvent.of('input.bringback')] });
  await flush();
}
export async function record(book, on) {
  await flush();
  book.off = !on;
  if (!on) book.paused = true;
  await saveBook(book);
  if (cur.book === book) { outside.recording = on; showCount(); }
}

// ---- Tapping a crossed-out word ----
// Two crossed-out words can be in the same place, side by side, so it also counts which of them was tapped.
function offerGhost(view, tapped) {
  const pos = view.posAtDOM(tapped), nth = [...view.contentDOM.querySelectorAll('.ghost')].filter(g => view.posAtDOM(g) === pos).indexOf(tapped);
  const list = view.state.field(marks).ghosts, i = list.indexOf(list.filter(g => g.pos === pos && g.text.trim())[nth]);
  if (i < 0) return;
  const text = ghostText(list[i].text.trim());
  $('ghost').replaceChildren(
    h('p', {}, h('s', {}, text)),
    h('div', {},
      h('button', { onclick: () => { putBack(view, i); closeGhost(); } }, 'Put it back'),
      h('button', { class: 'quiet', onclick: () => { takeOff(view, i); closeGhost(); toast('Taken off the page.', 'Undo', () => undo(view)); } }, 'Take it off the page')));
  $('ghost').hidden = false;
}
function offerLink(view, pos) {
  const line = view.state.doc.lineAt(pos), link = links(line.text).find(([a, b]) => pos - line.from >= a && pos - line.from < b);
  if (!link) return;
  $('ghost').replaceChildren(h('p', {}, link[2]), h('div', {}, h('a', { href: link[2], target: '_blank', rel: 'noopener noreferrer' }, 'Open the link')));
  $('ghost').hidden = false;
}
function closeGhost() { $('ghost').hidden = true; }

// ---- The typewriter feel ----
// The page starts at the top. Once the line you're typing gets low on the screen, it stays there and the
// paper moves up behind it. The red pointer follows your place in the line. The bell rings near the end of
// a line, when the sounds are on.
const desk = $('desk'), LOW = 0.72;
let rang = false;
function toLine() {
  if (!cur.view) return;
  cur.view.requestMeasure({
    key: 'line',
    read: v => v.coordsAtPos(v.state.selection.main.head),
    write: c => {
      if (!c) return;
      const at = c.top - desk.getBoundingClientRect().top, low = settings.typewriter ? desk.clientHeight * LOW : desk.clientHeight - 60;
      if (at < 0 || at > low) desk.scrollTop += at - Math.min(low, desk.clientHeight * LOW);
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
      $('ruler').style.setProperty('--start', `${m.start}px`); $('ruler').style.setProperty('--wide-line', `${m.wide}px`);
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
  // A chapter shows what you typed today. Everything else shows how long the page is. On a narrow phone, "12 words
  // today" is only "12 today."
  if (outside.recording && pageKind(cur.page, cur.book) === 'chapter') { const [many, word] = n(Math.max(0, d.typed + c.typed - saved.typed), 'word').split(' '); $('today').replaceChildren(many, h('span', {}, ` ${word}`), ' today'); }
  else { const words = countWords(cur.view.state.doc.toString()); $('today').textContent = words ? n(words, 'word') : ''; }
  $('undo').disabled = !undoDepth(cur.view.state); $('redo').disabled = !redoDepth(cur.view.state);
}

// ---- The buttons around the page ----
const keep = e => e.preventDefault(); // so a tap doesn't close the phone's keyboard
for (const [id, does] of [['undo', undo], ['redo', redo]]) {
  $(id).addEventListener('mousedown', keep);
  $(id).addEventListener('click', () => { does(cur.view); toLine(); });
}
// The formatting. On a phone, "Aa" swaps it in for the other buttons under the page, and "Done" swaps it back.
const looks = { italic: [v => toggle(v, ITALIC), s => isOn(s, ITALIC)], bold: [v => toggle(v, BOLD), s => isOn(s, BOLD)], list: [list, inList], scene: [sceneBreak] };
for (const [id, [does]] of Object.entries(looks)) {
  $(id).addEventListener('mousedown', keep);
  $(id).addEventListener('click', () => { does(cur.view); cur.view.focus(); toLine(); });
}
function showLook() {
  const chapter = pageKind(cur.page, cur.book) === 'chapter';
  $('list').hidden = chapter; $('scene').hidden = !chapter;
  for (const [id, [, on]] of Object.entries(looks)) if (on) $(id).setAttribute('aria-pressed', on(cur.view.state));
}
$('aa').addEventListener('mousedown', keep);
$('aa').addEventListener('click', () => {
  const open = document.body.classList.toggle('formatting');
  $('aa').textContent = open ? 'Done' : 'Aa'; $('aa').setAttribute('aria-expanded', open); $('aa').setAttribute('aria-label', open ? 'Done formatting' : 'Aa, formatting');
});
$('marks').addEventListener('mousedown', keep);
$('marks').addEventListener('click', () => set({ marks: !settings.marks }));
$('title').addEventListener('input', e => { cur.page.title = e.target.value; if (kindOf(cur.book) === 'document') cur.book.title = e.target.value; if (!cur.page.edited) cur.page.edited = Date.now(); saveSoon(); });
$('title').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); cur.view.focus(); } });
$('paper').addEventListener('click', e => { if (e.target === $('paper')) { cur.view.focus(); cur.view.dispatch({ selection: { anchor: cur.view.state.doc.length } }); } });
$('copyall').addEventListener('click', async () => {
  const text = cur.view.state.doc.toString();
  try { await navigator.clipboard.writeText(text); toast('Copied. Paste it somewhere safe.'); } catch { toast('Couldn’t copy. Select the words on the page and copy them.'); }
});
addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key === 's' && cur.view) { e.preventDefault(); flush().then(() => toast('Saved. The app also saves by itself while you type.')); } });

// Fit the space above the phone's keyboard.
const fit = () => { const v = window.visualViewport; document.documentElement.style.setProperty('--h', `${v ? v.height : innerHeight}px`); if (v && v.offsetTop) scrollTo(0, 0); };
if (window.visualViewport) window.visualViewport.addEventListener('resize', fit);
fit();
new ResizeObserver(() => { carriage(); if (cur.view && cur.view.hasFocus) toLine(); }).observe(desk);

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
// Another tab has the turn. This one stops, and keeps nothing on its page: the lock may be on by now.
function sleep() {
  if (asleep) return;
  if (cur.view && unsaved) { gather(); copyAway(); }
  asleep = true; if (cur.view) drop();
  kept.clear(); store.shutDiary(); pad = null; wipe(); $('panel').replaceChildren();
  $('elsewhere').hidden = false; document.body.classList.add('asleep');
}
// Only what isn't saved yet is saved here: a save that starts in a tab the phone has frozen would hold up the new one.
if (channel) channel.onmessage = async e => { if (e.data !== 'mine' || asleep || !release) return; await (unsaved ? flush() : saving); sleep(); release(); };
$('here').addEventListener('click', () => location.reload());

// ---- Start ----
async function start() {
  await takeOver();
  try { await store.open(waits => { $('blocked').hidden = !waits; }); } catch {
    $('nosave').hidden = false; return;
  }
  await rescue();
  for (const old of ['writer-app:book', 'writer-app:diary']) try { localStorage.removeItem(old); } catch { /* from an older version */ }
  dress();
  await startScreens();
  document.body.classList.add('ready');
  if (document.fonts) document.fonts.ready.then(() => { if (cur.view) { carriage(); toLine(); } });
  nudge();
  if ('serviceWorker' in navigator) {
    const had = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('sw.js').catch(() => {});
    // A new version is in: load it now if nothing was typed yet, or the next time the app opens.
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !touched) location.reload(); });
    document.addEventListener('input', () => { touched = true; }, { capture: true, once: true });
  }
}
// Once a day at most: words that only live in one browser can be lost, so say when there's no fresh copy.
async function nudge() {
  const today = dateKey(), since = (await store.all('scenes')).filter(s => s.edited > settings.backedUp && s.text.trim());
  if (settings.nudged === today || !since.length || Math.min(...since.map(s => s.edited)) > Date.now() - 12 * 36e5) return;
  set({ nudged: today });
  toast('Your newest words are only in this browser.', 'Save a backup', () => { go('#/settings'); });
}
start();
