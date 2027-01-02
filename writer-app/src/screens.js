// Every screen but the page itself: the cover, the lists, a novel's front page, settings, and the ones that
// open over a page. route.js says which address is which.
import * as store from './store.js';
import * as app from './app.js';
import { cur } from './app.js';
import * as route from './route.js';
import { newLock, weak, samePasscode, asCode, showCode } from './lock.js';
import { KINDS, NOTES, isNote, isUsed, kindOf, pageKind, pageName, bookName, hasWords, links } from './kinds.js';
import { compare, paragraphHistory, countWords } from './words.js';
import { marks } from './marks.js';
import { cutOut, sameLooks, withStars } from './looks.js';
import { shownPieces } from './format.js';
import { $, h, n, when, longDate, fullDate, shortDate, dateKey, fromKey, download, fileName, toast } from './dom.js';
import * as sound from './sound.js';

const { go, redraw, now } = route;
let busy = false, last = '', compareBy = 'page', itself = false, moving = false, fold = 'idea', opener = null;
const places = new Map(); // how far down each screen was, for when you come back to it

// ---- Drawing a screen ----
// One at a time, in order, so two quick taps never open two pages at once.
let line = Promise.resolve();
const draw = fresh => (line = line.then(() => drawNow(fresh)).catch(trouble).then(() => { document.body.dataset.at = now(); })); // the tests wait for data-at

export async function startScreens() {
  $('desk').addEventListener('click', () => { if (over() && innerWidth >= 900) go(app.base()); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && over()) go(app.base()); });
  await route.start(draw);
}
const over = () => document.body.classList.contains('open');

async function drawNow(fresh) {
  const at = now(), [, first = '', id = '', name = '', which = ''] = at.split('/'), box = $('panel');
  if (!box.hidden) places.set(last, box.scrollTop);
  if (at !== last) { $('toast').hidden = true; moving = false; }
  const was = last, onPage = first === 'page' || first === 'diary';
  const want = first === 'page' ? id : first === 'diary' ? id === 'today' ? app.todayId() : store.pageId(id) : '';

  // Put down the page that was open. If it can't be saved, stay on it: its words are only here.
  if (cur.view && cur.page.id !== want && !await app.putDown()) { if (!cur.view) return; route.swap(app.base()); last = now(); return showPage(); }
  last = at;
  if (!/^#\/lock\/(code|check)$/.test(location.hash)) making = null;
  if (location.hash !== '#/backup') waiting = null;
  if (first === 'diary' && store.isShut()) return showScreen(door(), fresh, was);
  const opened = onPage && !(cur.view && cur.page.id === want);
  if (onPage && !await app.openPage(want, id === 'today')) return showScreen(gone(), fresh, was);
  if (onPage) {
    dress(pageKind(cur.page, cur.book));
    if (!name) return showPage(fresh && opened);
    await app.flush();
    if (!cur.view) return; // another tab took over
    const s = overPage[name] && await overPage[name](which);
    if (s) return showOver(s, fresh, was);
    route.swap(app.base()); last = now(); return showPage(); // that screen isn't for this kind of page
  }
  $('stage').hidden = true;
  if (!first) return showCover(await cover());
  const s = screens[first] && await screens[first](id, name);
  if (s) return showScreen(s, fresh, was);
  if (first === 'novel') return showScreen(gone(), fresh, was);
  route.swap('#/'); return drawNow(true); // an address from an older version
}

// The paint of the machine: red for a novel, blue for a document, yellow for the diary. Home is red too.
// The phone's own bar, above the app, gets the color of what's right below it.
function dress(kind, top = '--bar') {
  document.body.dataset.kind = kind === 'document' || kind === 'diary' ? kind : 'novel';
  const paint = getComputedStyle(document.body).getPropertyValue(top).trim();
  for (const m of document.querySelectorAll('meta[name=theme-color]')) m.content = paint;
}
function showPage(ready) {
  $('stage').hidden = false; $('stage').inert = false;
  $('panel').hidden = true; document.body.classList.remove('open', 'full');
  if (opener) { opener.focus({ preventScroll: true }); opener = null; }
  // An empty page is ready to type on. A person or a place starts with its name.
  if (ready && !isUsed(cur.page)) { if (cur.page.kind === 'character' || cur.page.kind === 'place') $('title').focus(); else cur.view.focus(); }
}
function fill(kind, kids, fresh) {
  const box = $('panel');
  box.className = kind; box.hidden = false;
  box.replaceChildren(...kids);
  box.scrollTop = fresh ? 0 : places.get(now()) || 0;
}
// A screen by itself.
function showScreen({ kind, back, more, title, body, look, after, focus }, fresh, was) {
  dress(kind);
  $('stage').hidden = true; document.body.classList.remove('open'); document.body.classList.add('full'); opener = null;
  fill('screen', [
    h('nav', { class: 'bar' }, h('a', { class: 'up', href: back[0] }, h('span', {}, back[1])), more && h('a', { href: more }, 'More')),
    h('div', { class: `in ${look || ''}` }, h('h1', { id: 'heading', tabindex: '-1' }, title), body), ...(after ? [after] : [])], fresh);
  if (was !== now()) (focus || $('heading')).focus({ preventScroll: true });
}
// A screen over the page: all of a phone, or a column beside the page on a computer.
function showOver({ back, title, body }, fresh, was) {
  if (!over()) opener = document.activeElement && document.activeElement.closest('#top a');
  $('stage').hidden = false; $('stage').inert = innerWidth < 900;
  document.body.classList.remove('full'); document.body.classList.add('open');
  fill('over', [
    h('nav', { class: 'bar' }, back && h('a', { class: 'up', href: `${app.base()}/${back[0]}` }, h('span', {}, back[1])), h('button', { class: 'close', onclick: () => go(app.base()) }, 'Close')),
    h('div', { class: 'in' }, h('h1', { id: 'heading', tabindex: '-1' }, title), body)], fresh);
  if (was !== now() || !$('panel').contains(document.activeElement)) $('heading').focus({ preventScroll: true });
}
function showCover(kids) {
  dress('', '--set');
  document.body.classList.remove('open'); document.body.classList.add('full'); opener = null;
  fill('cover', kids, false);
}
const gone = () => ({ kind: '', back: ['#/', 'Home'], title: 'Not here any more', body: h('p', {}, 'This page was taken out or deleted.') });
function trouble(e) {
  console.error(e);
  $('stage').hidden = true;
  fill('screen', [h('div', { class: 'in' }, h('h1', {}, 'This didn’t open'), h('p', {}, 'Everything that was saved is still here. Try once more.'), h('div', { class: 'acts' }, h('button', { class: 'main', onclick: () => location.reload() }, 'Try again')))], true);
}

// ---- Small pieces ----
// A button does one thing at a time, so a double tap never makes two.
const once = does => async e => { if (busy) return; busy = true; try { await does(e); } catch (err) { console.error(err); toast('That didn’t work. Try again.'); } finally { busy = false; } };
const button = (label, does, kind = '', more = {}) => h('button', { class: kind, onclick: once(does), ...more }, label);
const link = (to, label) => h('p', {}, h('a', { href: to }, label));
const acts = (...kids) => h('div', { class: 'acts' }, kids);
const small = (...kids) => h('p', { class: 'small' }, kids);
// Words from a page or a draft, in italic and bold where they are.
const styled = (text, looks, from, to) => shownPieces(text, looks, from, to).map(([words, name]) => name ? h('span', { class: name }, words) : words);
// What changed between two texts, each with its own look. Words that stayed look the way they do now.
function marked(parts, one, two) {
  let a = 0, b = 0;
  return parts.map(({ kind, text }) => {
    const cut = kind === 'cut', words = cut ? styled(one.text, one.looks, a, a + text.length) : styled(two.text, two.looks, b, b + text.length);
    if (kind !== 'new') a += text.length;
    if (!cut) b += text.length;
    return kind === 'same' ? words : h(cut ? 'del' : 'ins', {}, words);
  });
}
const nameOf = d => d.name || (d.number ? `Draft ${d.number}` : 'Kept by itself');
const peek = page => page.text.trim().replace(/\s+/g, ' ').slice(0, 90) || (hasWords(page) ? 'Everything is crossed out' : 'Empty so far');
const row = (href, name, about, more = {}) => h('li', { class: 'row', ...more }, h('a', { class: 'open', href }, h('strong', {}, name), h('span', { class: 'peek' }, about)));
const count = pages => pages.reduce((sum, p) => sum + countWords(p.text), 0);
const byNewest = (a, b) => b.edited - a.edited || b.made - a.made;

async function add(bookId, kind) {
  await go(`#/page/${await app.addPage(bookId, kind)}`);
}
async function start(kind) {
  const book = await app.newBook(kind);
  await go(kind === 'novel' ? `#/novel/${book.id}` : `#/page/${book.order[0]}`);
}
// Everything in one novel, sorted out.
async function novelParts(id) {
  const book = await store.get('books', id);
  if (!book || kindOf(book) !== 'novel') return null;
  const every = app.inBook(await store.all('scenes'), book), byId = new Map(every.map(p => [p.id, p]));
  return {
    book, every,
    chapters: book.order.map(x => byId.get(x)).filter(p => p && !p.removed),
    out: every.filter(p => p.removed && !isNote(p)),
    notes: Object.fromEntries(NOTES.map(k => [k, every.filter(p => p.kind === k && !p.removed && isUsed(p)).sort(k === 'character' || k === 'place' ? (a, b) => pageName(a, book).localeCompare(pageName(b, book)) : byNewest)])),
  };
}

// ---- The cover ----
async function cover() {
  const pages = await store.all('scenes'), books = (await store.all('books')).filter(b => app.bookUsed(b, pages));
  const of = kind => books.filter(b => kindOf(b) === kind), novels = of('novel'), documents = of('document');
  const today = pages.find(p => p.id === store.pageId(dateKey()) && hasWords(p)), days = pages.filter(p => p.date && hasWords(p));
  const chapters = b => b.order.length ? n(b.order.length, 'chapter') : 'No chapters yet';
  const choice = (kind, name, about, to, does) => h(to ? 'a' : 'button', { class: 'kind', 'data-kind': kind, href: to, onclick: to ? null : once(does) }, h('i'), h('span', {}, h('strong', {}, name), h('small', {}, about)));
  // The page you wrote on last. Today's diary page is already one tap away.
  const latest = pages.filter(p => !p.date && !p.removed && isUsed(p)).sort(byNewest)[0], home = latest && books.find(b => b.id === latest.book);
  return [h('div', { class: 'page' },
    /KAKAOTALK/i.test(navigator.userAgent) && h('p', { class: 'notice' }, 'You’re inside KakaoTalk’s browser. Open this page in Chrome instead, so your words are all kept in one place.'),
    h('h1', { id: 'heading', tabindex: '-1' }, 'What are you writing?'),
    h('div', { class: 'kinds' },
      choice('document', 'Document', documents.length ? n(documents.length, 'document') : 'One page', documents.length ? '#/documents' : null, () => start('document')),
      choice('novel', 'Novel', novels.length > 1 ? n(novels.length, 'novel') : novels.length ? `${bookName(novels[0])}: ${chapters(novels[0]).toLowerCase()}` : 'Chapters and notes', novels.length > 1 ? '#/novels' : novels.length ? `#/novel/${novels[0].id}` : null, () => start('novel')),
      choice('diary', 'Diary', store.isShut() ? 'Locked' : today ? `Today: ${n(countWords(today.text), 'word')}` : days.length ? `${n(days.length, 'day')} so far` : 'A page a day', '#/diary/today')),
    home && h('a', { class: 'resume', href: `#/page/${latest.id}`, 'data-kind': kindOf(home) }, h('span', {}, 'Keep writing'), h('strong', {}, pageName(latest, home)), kindOf(home) === 'novel' && h('span', {}, `in ${bookName(home)}`)),
    h('p', { class: 'foot' }, h('a', { href: '#/settings' }, 'Settings and backup'))),
  h('div', { class: 'machine', 'aria-hidden': 'true' })];
}

const lists = kind => async () => {
  const pages = await store.all('scenes'), books = (await store.all('books')).filter(b => kindOf(b) === kind && app.bookUsed(b, pages));
  const rows = books.map(b => { const mine = app.inBook(pages, b).filter(p => !p.removed); return { b, mine, edited: Math.max(b.made, ...mine.map(p => p.edited)) }; }).sort((a, z) => z.edited - a.edited);
  return { kind, back: ['#/', 'Home'], title: kind === 'novel' ? 'Novels' : 'Documents', body: [
    acts(button(`New ${kind}`, () => start(kind), 'main')),
    rows.length ? h('ol', { class: 'rows' }, rows.map(({ b, mine, edited }) => {
      const page = mine.find(p => p.id === b.order[0]), words = n(count(mine.filter(p => !isNote(p))), 'word');
      return kind === 'novel' ? row(`#/novel/${b.id}`, bookName(b), `${n(b.order.length, 'chapter')}, ${words}`) : row(`#/page/${b.order[0]}`, page ? pageName(page, b) : bookName(b), `${when(edited)}, ${words}`);
    })) : h('p', {}, `No ${kind}s yet.`)] };
};

// The novel's name, typed on its front page. A long one gets smaller letters and more lines.
function nameBox(book) {
  const box = h('textarea', { id: 'name', rows: 1, value: book.title, placeholder: 'Name your novel', 'aria-label': 'The novel’s name', maxlength: 200, autocomplete: 'off', enterkeyhint: 'done',
    oninput: () => { if (box.value.includes('\n')) box.value = box.value.replace(/\s*\n\s*/g, ' '); fit(); book.title = box.value; app.saveBook(book).catch(() => toast('Couldn’t save the name just now.')); },
    onkeydown: e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); box.blur(); } } });
  const fit = () => { box.classList.toggle('long', (box.value || box.placeholder).length > 11); box.style.height = 'auto'; box.style.height = `${box.scrollHeight}px`; };
  new ResizeObserver(fit).observe(box);
  document.fonts.ready.then(fit);
  return box;
}

const screens = {
  documents: lists('document'),
  novels: lists('novel'),

  // ---- A novel ----
  async novel(id, name) {
    const parts = await novelParts(id);
    if (!parts) return null;
    if (name) return inNovel[KINDS[name] ? 'list' : name === 'chapters' ? 'chapters' : name] ? inNovel[KINDS[name] ? 'list' : name](parts, name) : null;
    const { book, chapters, notes, out } = parts, at = `#/novel/${id}`;
    // The chapters are typed on the title page. In a long novel, it's the few around where you stopped.
    const next = chapters.find(p => p.id === book.last) || chapters[chapters.length - 1];
    const from = chapters.length > 6 ? Math.max(0, Math.min(chapters.indexOf(next) - 2, chapters.length - 5)) : 0, some = chapters.length > 6 ? chapters.slice(from, from + 5) : chapters;
    const chapter = (p, i) => h('li', {}, h('a', { href: `#/page/${p.id}`, 'aria-current': p === next && 'true' },
      p.title.trim() ? h('span', {}, String(from + i + 1)) : null, h('span', { class: 'to' }, pageName(p, book)), h('span', { class: 'dots' }), h('span', { class: 'long' }, n(countWords(p.text), 'word'))));
    const card = k => { const many = notes[k].length; return h('li', { class: 'card' },
      h(many ? 'a' : 'div', { class: 'open', href: many ? `${at}/${k}` : null }, h('strong', {}, KINDS[k].many), h('span', {}, many ? n(many, 'card') : KINDS[k].hint)),
      button(`Add ${k}`, () => add(id, k))); };
    return { kind: 'novel', back: ['#/', 'Home'], more: `${at}/more`, look: 'titled', title: nameBox(book),
      body: [
        chapters.length > 0 && h('p', { class: 'words' }, n(count(chapters), 'word')),
        chapters.length > 0 && h('ol', { class: 'chapters' }, some.map(chapter)),
        acts(button('Add chapter', () => add(id, 'chapter'), 'main')),
        chapters.length + out.length > 0 && link(`${at}/chapters`, some.length < chapters.length ? `All ${chapters.length} chapters` : 'All chapters')],
      after: h('ul', { class: 'cards' }, NOTES.map(card)) };
  },

  // ---- Settings and the backup ----
  async settings() {
    const flip = (key, label, hint) => h('label', { class: 'switch' }, h('span', {}, h('strong', {}, label), h('small', {}, hint)),
      h('input', { type: 'checkbox', role: 'switch', checked: app.settings[key], onchange: e => { app.set({ [key]: e.target.checked }); if (key === 'sound' && e.target.checked) { sound.ready(); sound.key(false); } } }));
    const file = h('input', { type: 'file', id: 'file', class: 'away', accept: '.json,application/json', onchange: e => restore(e.target.files[0]) });
    const from = route.before();
    return { kind: '', back: from && from !== '#/' ? [from, 'Back'] : ['#/', 'Home'], title: 'Settings and backup', body: [
      flip('typewriter', 'Typewriter page', 'Typewriter letters, and a paper that moves up as you type.'),
      flip('sound', 'Key sounds', 'Keys, and a bell near the end of a line.'),
      h('h2', {}, 'Keep it safe'),
      h('p', {}, 'Everything you write stays in this browser, on this device. It’s never sent to anyone, so nobody can get it back for you if it’s lost. A backup is one file with everything in it: novels, notes, documents, drafts and your diary.'),
      h('p', {}, store.hasLock() ? 'The diary is locked, here and in the backup file. Your novels, notes and documents aren’t: anyone who can use this browser, or who gets the file, can read those.' : 'The diary has no lock yet. Anyone who can use this browser, or who gets the backup file, can read everything in it.'),
      link('#/lock', store.hasLock() ? 'The diary’s lock' : 'Lock the diary'),
      oldBackup(),
      small(app.settings.backedUp ? `Last backup: ${when(app.settings.backedUp)}` : 'No backup yet.'),
      acts(button('Save a backup', saveBackup, 'main'), button('Open a backup', () => file.click()), file)] };
  },

  lock(step) { const start = store.hasLock() ? 'on' : 'new', s = step && lockScreens[step] && lockScreens[step](); if (step && !s) route.swap('#/lock'); return s || lockScreens[start](); },
  backup: () => waiting && backupScreen(),
};

// ---- The diary's lock ----
let making = null; // a new lock, or a new recovery code, until it's on paper
let waiting = null; // a backup with a diary in it, until its passcode is typed
// A form that says what's wrong right under it. `does` gives back what's wrong, or nothing.
function ask(label, fields, does) {
  const wrong = h('p', { class: 'wrong', role: 'alert' }), send = h('button', { class: 'main', type: 'submit' }, label);
  return h('form', { class: 'ask', novalidate: true, onsubmit: async e => {
    e.preventDefault();
    if (busy) return;
    busy = true; send.disabled = true; wrong.textContent = '';
    let no = '';
    try { no = await does(...fields.map(f => f.box.value)); } catch (err) { console.error(err); no = 'That didn’t work, and nothing changed. Try once more.'; }
    busy = false; send.disabled = false;
    if (no) { wrong.textContent = no; fields[0].box.focus(); }
  } }, fields.map(f => f.row), wrong, acts(send));
}
// "Show" puts what's typed under the box. The box itself stays a passcode box, so the phone's keyboard
// doesn't learn the words. "one-time-code" is there to keep Chrome from offering to save it. That's from memory and
// not checked on a phone, so the screen says to say no.
let fields = 0;
function secret(label, hint) {
  const id = `secret${++fields}`, seen = h('output', { for: id, hidden: true }), tell = () => { seen.textContent = box.value || ' '; };
  const box = h('input', { id, type: 'password', autocomplete: 'one-time-code', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', maxlength: 200, enterkeyhint: 'done', oninput: tell });
  const eye = h('button', { type: 'button', 'aria-pressed': 'false', 'aria-label': `Show ${label.toLowerCase()}`, onmousedown: e => e.preventDefault(), onclick: () => { seen.hidden = !seen.hidden; eye.setAttribute('aria-pressed', String(!seen.hidden)); eye.textContent = seen.hidden ? 'Show' : 'Hide'; tell(); } }, 'Show');
  return { box, row: h('div', { class: 'field secret' }, h('label', { for: id }, label), h('div', {}, box, eye), seen, hint && small(hint)) };
}
function codeBox(label = 'Recovery code') {
  const id = `secret${++fields}`, box = h('input', { id, type: 'text', class: 'code', autocomplete: 'off', autocapitalize: 'characters', autocorrect: 'off', spellcheck: 'false', maxlength: 40, enterkeyhint: 'done', placeholder: 'XXXX XXXX XXXX XXXX' });
  return { box, row: h('div', { class: 'field' }, h('label', { for: id }, label), box) };
}
const twice = (one, two) => weak(one) || (samePasscode(one, two) ? '' : 'The two passcodes aren’t the same. Tap “Show” to compare them.');
const NOTIT = 'That isn’t the passcode. Capitals don’t matter, but every letter does.';
const oldBackup = () => store.hasLock() && app.settings.backedUp > 0 && app.settings.backedUp < store.lockMade() && h('p', { class: 'warn' }, `Your last backup, from ${when(app.settings.backedUp)}, isn’t locked. Anyone who opens that file can read the diary in it. Save a new backup, then delete the older files.`);
const toDiary = async () => { await go('#/'); await go('#/diary/today'); };

function door() {
  const box = secret('Passcode');
  return { kind: 'diary', back: ['#/', 'Home'], title: 'Your diary is locked', focus: box.box, body: [
    ask('Open the diary', [box], async typed => { if (!await app.openDiary(typed)) return NOTIT; await draw(true); }),
    link('#/lock/forgot', 'Forgot the passcode?')] };
}
const lockScreen = (title, body, more = {}) => ({ kind: 'diary', back: ['#/lock', 'The lock'], title, body, ...more });
const upFromLock = () => { const from = route.before(); return from.startsWith('#/diary') ? [from, 'Diary'] : ['#/settings', 'Settings']; };
const lockScreens = {
  new() {
    if (store.hasLock()) return lockScreens.on();
    const one = secret('Passcode', 'A few words that don’t go together are easy to remember and hard to guess.'), two = secret('The same passcode again');
    return lockScreen('Lock the diary', [
      h('p', {}, 'Your passcode scrambles the diary. Without it, nobody can read your pages, here or in a backup file.'),
      h('p', { class: 'warn' }, 'Next you get a recovery code to write down. If you ever lose both the passcode and the code, the diary is gone for good. Nobody can bring it back.'),
      ask('Next', [one, two], async (a, b) => { const no = twice(a, b); if (no) return no; making = await newLock(a); await go('#/lock/code'); }),
      small('If Chrome offers to save the passcode, say no. Anyone holding your phone could open the diary with it.')], { back: upFromLock() });
  },
  code() {
    if (!making) return null;
    return lockScreen('Write this down', [
      h('p', {}, 'This is your recovery code. If you forget the passcode, it opens the diary.'),
      h('p', { class: 'bigcode' }, showCode(making.code).split(' ').map(x => h('span', {}, x))),
      h('p', {}, 'Write it on paper, and keep the paper somewhere safe at home. Don’t keep it on this phone.'),
      acts(button('I wrote it down', () => go('#/lock/check'), 'main'))]);
  },
  check() {
    if (!making) return null;
    const box = codeBox('The code, from your paper');
    return lockScreen('Check your paper', [
      h('p', {}, 'Type the code from your paper, to be sure that it’s right. Spaces and capitals don’t matter.'),
      ask(making.keep ? 'Use this code' : 'Lock the diary', [box], async typed => {
        if (asCode(typed) !== making.code) return 'That isn’t the same code. Check each group of four, or go back and look at it again.';
        const m = making;
        if (m.keep) { await m.keep(); making = null; await go('#/lock'); return void toast('The new code works now. Throw the old one away.'); }
        await app.turnOnLock(m.lock, m.keys); making = null; await toDiary(); toast('The diary is locked. Open it with your passcode.');
      })], { back: ['#/lock/code', 'The code'], focus: box.box });
  },
  on() {
    if (!store.hasLock()) return lockScreens.new();
    return lockScreen('The diary’s lock', [
      h('p', {}, 'The lock is on. The diary locks by itself when you close the app, or after five minutes in another app or with the screen off.'),
      !store.isShut() && acts(button('Lock now', lockNow, 'main')),
      oldBackup(),
      link('#/lock/passcode', 'Change the passcode'), link('#/lock/renew', 'Get a new recovery code'), link('#/lock/forgot', 'Forgot the passcode?'), link('#/lock/off', 'Take the lock off')], { back: upFromLock() });
  },
  passcode() {
    if (!store.hasLock()) return null;
    const old = secret('Passcode now'), one = secret('New passcode'), two = secret('The new one again');
    return lockScreen('Change the passcode', [
      ask('Change it', [old, one, two], async (o, a, b) => { const no = twice(a, b); if (no) return no; if (!await store.changePasscode(o, a)) return NOTIT; await go('#/lock'); toast('The passcode is changed. Your recovery code still works.'); }),
      small('Backup files you saved before still open with the old passcode.')]);
  },
  renew() {
    if (!store.hasLock()) return null;
    const box = secret('Passcode');
    return lockScreen('A new recovery code', [
      h('p', {}, 'Get a new one if you lost the paper, or if somebody saw it. The old code stops working here, but it still opens backup files you saved before.'),
      ask('Next', [box], async typed => { const made = await store.newCode(typed); if (!made) return NOTIT; making = made; await go('#/lock/code'); })]);
  },
  off() {
    if (!store.hasLock()) return null;
    const box = secret('Passcode');
    return lockScreen('Take the lock off?', [
      h('p', {}, 'Your pages stay. But anyone who can use this browser can read them again, and so can anyone who gets a new backup file.'),
      ask('Take it off', [box], async typed => { const off = await app.turnOffLock(typed); if (!off) return NOTIT; if (off !== true) return `${n(off, 'saved page')} couldn’t be opened, so the lock stays on. Nothing was deleted.`; await go('#/'); toast('The lock is off.'); })]);
  },
  forgot() {
    if (!store.hasLock()) return null;
    const code = codeBox(), one = secret('New passcode'), two = secret('The new one again');
    return lockScreen('Forgot the passcode?', [
      h('p', {}, 'Use the recovery code from your paper, and choose a new passcode.'),
      ask('Open the diary', [code, one, two], async (c, a, b) => {
        const no = twice(a, b); if (no) return no;
        if (!await store.changePasscode(c, a)) return 'That isn’t the recovery code. Check each group of four.';
        await app.openDiary(a); await toDiary(); toast('Your new passcode is set. The same recovery code still works.');
      }),
      h('details', {}, h('summary', {}, 'Lost the code too?'), h('p', {}, 'Then nobody can open this diary. You can delete it and start an empty one.'), link('#/lock/delete', 'Delete the locked diary'))],
      { back: store.isShut() && route.before().startsWith('#/diary') ? ['#/diary/today', 'Diary'] : ['#/lock', 'The lock'] });
  },
  delete() {
    if (!store.hasLock()) return null;
    return lockScreen('', [], sure('#/lock/forgot', 'Delete the locked diary?', 'This deletes every page in the diary, for good. If you find the passcode or the code one day, a backup file you saved before can still bring the pages back.',
      'Delete it', async () => { await app.deleteDiary(); await go('#/'); toast('The diary is deleted. A new one starts empty.'); }));
  },
};
async function lockNow() {
  if (await app.lockDiary()) { await go('#/'); return toast('The diary is locked.'); }
  if (cur.view) await go(app.base());
  toast('This page couldn’t be saved, so the diary is still open.');
}

// A backup whose diary needs a passcode before it can come in: this browser's, the backup's own, or one after the other.
function backupScreen() {
  const mine = store.isShut(), box = secret('Passcode'), leave = button('Leave the diary out', () => bringIn(store.withoutDiary(waiting)).catch(noLuck));
  const next = async () => { if (waiting.sealed.length && !waiting.same && !waiting.keys) await draw(true); else return bringIn(waiting); };
  return { kind: 'diary', back: ['#/settings', 'Settings'], title: mine ? 'Open your diary first' : 'This backup’s diary is locked', focus: box.box, body: [
    h('p', {}, mine ? 'There are diary pages in this backup. Type the passcode you use here now.' : 'Type the passcode it had when you saved this file. Its recovery code works too.'),
    ask(mine ? 'Open the diary' : 'Open the backup', [box], async typed => {
      if (mine) { if (!await app.openDiary(typed)) return NOTIT; return next(); }
      const open = await store.withDiary(waiting, typed);
      if (!open) return 'That doesn’t open this file. Try the passcode you had back then, or the recovery code.';
      return bringIn(open);
    }), acts(leave)] };
}

const inNovel = {
  chapters({ book, chapters, out }) {
    // Nothing is open here, so the saved copies are the only ones.
    const save = async (pages, order) => { book.order = order; await store.save([...pages.map(p => ['scenes', p]), ['books', { ...book }]]); await redraw(); };
    const shift = async (i, by) => {
      const o = chapters.map(p => p.id); [o[i], o[i + by]] = [o[i + by], o[i]];
      await save([], o);
      const b = document.querySelectorAll('.row .moves')[i + by].children[by < 0 ? 0 : 1]; if (!b.disabled) b.focus();
    };
    const putIn = (p, i = book.order.length) => { const o = book.order.filter(x => x !== p.id); o.splice(i, 0, p.id); return save([{ ...p, removed: 0 }], o); };
    const takeOut = async (p, i) => {
      const name = pageName(p, book);
      await save([{ ...p, removed: Date.now() }], book.order.filter(x => x !== p.id));
      toast(`${name} is taken out.`, 'Undo', () => putIn(p, i));
    };
    return { kind: 'novel', back: [`#/novel/${book.id}`, bookName(book)], title: 'Chapters', body: [
      acts(button('Add chapter', () => add(book.id, 'chapter'), 'main'), chapters.length > 0 && button(moving ? 'Done' : 'Move or take out', () => { moving = !moving; return redraw(); })),
      chapters.length ? h('ol', { class: 'rows' }, chapters.map((p, i) => {
        const name = pageName(p, book), about = `${n(countWords(p.text), 'word')}, draft ${p.draft}`;
        return moving ? h('li', { class: 'row' }, h('div', { class: 'open' }, h('strong', {}, name), h('span', {}, about)), h('div', { class: 'moves' },
          button('Up', () => shift(i, -1), '', { disabled: i === 0, 'aria-label': `Move ${name} up` }),
          button('Down', () => shift(i, 1), '', { disabled: i === chapters.length - 1, 'aria-label': `Move ${name} down` }),
          button('Take out', () => takeOut(p, i), '', { 'aria-label': `Take out ${name}` }))) : row(`#/page/${p.id}`, name, about);
      })) : h('p', {}, 'No chapters yet.'),
      out.length > 0 && h('details', {}, h('summary', {}, `Taken out (${out.length})`), h('ul', { class: 'rows' }, out.map(p => h('li', { class: 'row' }, h('div', { class: 'open' }, h('strong', {}, p.title.trim() || 'Untitled chapter'), h('span', { class: 'peek' }, peek(p))), h('div', { class: 'moves' }, button('Put it back', () => putIn(p)))))))] };
  },
  list({ book, notes }, kind) {
    return { kind: 'novel', back: [`#/novel/${book.id}`, bookName(book)], title: KINDS[kind].many, body: [
      acts(button(`Add ${kind}`, () => add(book.id, kind), 'main')),
      notes[kind].length ? h('ol', { class: 'rows' }, notes[kind].map(p => row(`#/page/${p.id}`, pageName(p, book), p.title.trim() ? peek(p) : when(p.edited)))) : h('p', {}, 'Nothing here yet.')] };
  },
  more({ book }) {
    const at = `#/novel/${book.id}`;
    return { kind: 'novel', back: [at, bookName(book)], title: 'This novel', body: [
      link(`${at}/record`, 'How this novel was written'),
      acts(button('Save it as a text file', () => exportNovel(book.id))),
      h('h2', {}, 'Other novels'),
      link('#/novels', 'All novels, and a new one'),
      h('h2', {}, 'Delete'),
      link(`${at}/delete`, 'Delete this novel')] };
  },
  async record({ book }) { return { kind: 'novel', back: [`#/novel/${book.id}/more`, 'This novel'], ...await record(book) }; },
  delete({ book, chapters, notes }) {
    const many = NOTES.reduce((sum, k) => sum + notes[k].length, 0);
    return { kind: 'novel', back: [`#/novel/${book.id}/more`, 'This novel'], ...sure(`#/novel/${book.id}/more`, `Delete ${book.title.trim() ? `“${book.title.trim()}”` : 'this novel'}?`,
      `This deletes ${n(chapters.length, 'chapter')} and ${n(many, 'note')}, with every draft, for good. Nobody can bring them back, except from a backup file you saved before.`,
      'Delete it', async () => { await app.remove(book); await go('#/'); toast('The novel is deleted.'); }) };
  },
};
// Asks once before something is gone for good. Keeping it is the main button.
const sure = (from, title, text, label, does) => ({ title, body: [h('p', {}, text), acts(button('Keep it', () => go(from), 'main'), button(label, does))] });

// ---- The screens over a page ----
const overPage = {
  // A novel's ideas, research, characters and places, next to the chapter you're writing.
  async notes() {
    const { notes } = await novelParts(cur.book.id) || {};
    if (!notes || pageKind(cur.page, cur.book) !== 'chapter') return null;
    return { title: 'Notes', body: NOTES.map(k => h('details', { open: fold === k, ontoggle: e => { if (e.target.open) { fold = k; for (const d of document.querySelectorAll('.over details')) if (d !== e.target) d.open = false; } } },
      h('summary', {}, `${KINDS[k].many} (${notes[k].length})`),
      notes[k].length > 0 && h('ol', { class: 'rows' }, notes[k].map(p => row(`${app.base()}/note/${p.id}`, pageName(p, cur.book), p.title.trim() ? peek(p) : when(p.edited)))),
      acts(button(`Add ${k}`, () => add(cur.book.id, k))))) };
  },
  async note(id) {
    const p = await store.get('scenes', id);
    if (!p || p.removed || p.book !== cur.book.id) return null;
    let done = 0; const text = [];
    for (const [a, b, to] of links(p.text)) { text.push(p.text.slice(done, a), h('a', { href: to, target: '_blank', rel: 'noopener noreferrer' }, p.text.slice(a, b))); done = b; }
    return { back: ['notes', 'Notes'], title: pageName(p, cur.book), body: [h('div', { class: 'sheet' }, text, p.text.slice(done) || (p.text ? '' : 'Empty so far.')), acts(button('Write on it', () => go(`#/page/${id}`)))] };
  },

  // ---- The diary ----
  async days() {
    if (!cur.page.date) return null;
    const pages = await store.diaryPages(), today = dateKey(), open = cur.page.date, months = new Map();
    for (const p of pages) { const m = p.date.slice(0, 7); months.set(m, [...(months.get(m) || []), p]); }
    const to = date => `#/diary/${date === today ? 'today' : date}`;
    const list = ([key, mine], i) => { const rows = h('ol', { class: 'rows' }, mine.map(p => row(to(p.date), p.date === today ? 'Today' : shortDate(fromKey(p.date)), peek(p), { 'aria-current': p.date === open && 'true' }))); return i ? h('details', { open: open.startsWith(key) }, h('summary', {}, `${monthOf(key)} (${mine.length})`), rows) : [h('h2', {}, monthOf(key)), rows]; };
    return { title: 'Diary', body: [
      open !== today && acts(button('Go to today’s page', () => go(to(today)), 'main')),
      pages.length ? [...months].map(list) : h('p', {}, 'Your pages show up here once you’ve written on them, one for each day.'),
      h('label', { class: 'field' }, 'Open the page for another day', h('input', { type: 'date', min: '1900-01-01', max: today, onchange: e => { if (e.target.value && e.target.validity.valid) go(to(e.target.value)); } }))] };
  },
  tear() {
    if (!cur.page.date || !cur.page.edited) return null;
    const { book, page } = cur, day = fullDate(fromKey(page.date)), at = app.base();
    return { back: ['more', 'More'], ...sure(`${at}/more`, 'Tear out this page?', `This deletes the page for ${day}, with its crossed-out words and older versions, for good. Nobody can bring it back, except from a backup file you saved before.`,
      'Tear it out', async () => { await app.remove(book, page); await go(at); toast(`The page for ${day} is gone.`); }) };
  },

  // ---- Drafts ----
  drafts() {
    const text = cur.view.state.doc.toString(), older = cur.drafts, kind = pageKind(cur.page, cur.book), numbered = kind === 'chapter' || kind === 'document';
    const s = { title: numbered ? 'Drafts' : 'Older versions', back: !numbered && ['more', 'More'] };
    const tabs = h('div', { class: 'tabs', role: 'group', 'aria-label': 'What to compare' },
      ['page', 'paragraph'].map(t => h('button', { 'aria-pressed': String(compareBy === t), onclick: () => { compareBy = t; redraw(); } }, t === 'paragraph' ? 'One paragraph' : kind === 'chapter' ? 'Whole chapter' : 'Whole page')));
    if (compareBy === 'paragraph') return { ...s, body: [tabs, paragraph(older, numbered)] };
    return { ...s, body: [tabs,
      numbered && h('div', { class: 'now' }, h('strong', {}, `Draft ${cur.page.draft}, what’s on the page now`), h('span', {}, n(countWords(text), 'word')),
        acts(button(`Finish draft ${cur.page.draft}`, async () => { await app.finishDraft(); await redraw(); }, 'main')),
        small(`This keeps the page as it is, with everything you crossed out, and gives you a clean copy to work on as draft ${cur.page.draft + 1}.`)),
      older.length ? h('ol', { class: 'rows carbon' }, older.map(d => row(`${app.base()}/draft/${d.id}`, nameOf(d), `${when(d.at)}, ${n(countWords(d.text), 'word')}`, { class: `row${d.number ? '' : ' auto'}` })))
        : h('p', {}, numbered ? 'No older drafts yet. The app also keeps one by itself whenever you come back after half an hour or more.' : 'None yet. The app keeps one by itself whenever you come back to a page after half an hour or more.')] };
  },
  draft(id) {
    const d = cur.drafts.find(x => x.id === id);
    if (!d) return null;
    const text = cur.view.state.doc.toString(), { looks } = cur.view.state.field(marks), parts = compare(d.text, text), numbered = ['chapter', 'document'].includes(pageKind(cur.page, cur.book));
    const sum = kind => countWords(parts.filter(p => p.kind === kind).map(p => p.text).join(' ')), cut = sum('cut'), fresh = sum('new');
    const sameWords = d.text === text, same = sameWords && sameLooks(d.marks.looks || [], looks), what = numbered ? 'draft' : 'version', all = numbered ? 'Drafts' : 'Older versions';
    return { back: ['drafts', all], title: nameOf(d), body: [
      small(`${when(d.at)}, ${n(countWords(d.text), 'word')}`),
      h('div', { class: 'tabs', role: 'group', 'aria-label': 'What to show' }, [[false, 'What changed since'], [true, `This ${what}`]].map(([v, label]) => h('button', { 'aria-pressed': String(itself === v), onclick: () => { itself = v; redraw(); } }, label))),
      !itself && small(same ? `Nothing. The page still says the same as this ${what}.` : sameWords ? 'The words are the same. Only the italic or bold changed.' : [`Since this ${what}: `, h('ins', {}, `${n(fresh, 'word')} new`), ' and ', h('del', {}, `${n(cut, 'word')} cut`), '.']),
      h('div', { class: `sheet${itself ? ' copy' : ''}` }, itself ? styled(d.text, d.marks.looks) : marked(parts, { text: d.text, looks: d.marks.looks }, { text, looks })),
      !same && acts(button(`Bring this ${what} back`, async () => {
        await app.bringBack(d.text, d.marks.looks); await go(app.base());
        toast(`${d.name || d.number ? nameOf(d) : 'It'}${d.name || d.number ? ' is' : '’s'} back on the page. What you had is kept in ${numbered ? 'Drafts' : 'the older versions'}.`);
      }, 'main')),
      h('label', { class: 'field' }, `Name this ${what}`, h('input', { value: d.name, placeholder: numbered ? 'For example, the sad ending' : '', maxlength: 200, onchange: async e => { d.name = e.target.value.trim(); await store.save([['drafts', d]]); redraw(); } }))] };
  },

  // ---- The ways out ----
  more() {
    const { page, book } = cur, kind = pageKind(page, book), at = app.base(), settings = link('#/settings', 'Settings and backup'), versions = link(`${at}/drafts`, 'Older versions of this page');
    if (kind === 'diary') return { title: 'More', body: [store.hasLock() && acts(button('Lock now', lockNow, 'main')), versions, link('#/lock', store.hasLock() ? 'The diary’s lock' : 'Lock the diary'), settings, acts(button('Save the diary as a text file', exportDiary)), page.edited > 0 && link(`${at}/tear`, 'Tear out this page')] };
    if (isNote(page)) return { title: 'More', body: [versions, settings, link(`${at}/delete`, `Delete this ${kind}`)] };
    if (kind === 'document') return { title: 'More', body: [link(`${at}/record`, 'How this document was written'), settings, acts(button('Save it as a text file', exportDocument)), link(`${at}/delete`, 'Delete this document')] };
    return { title: 'More', body: [link(`#/novel/${book.id}/chapters`, 'All chapters'), link(`#/novel/${book.id}/record`, 'How this novel was written'), settings, acts(button('Save the novel as a text file', () => exportNovel(book.id)))] };
  },
  async record() { return kindOf(cur.book) === 'document' ? { back: ['more', 'More'], ...await record(cur.book) } : null; },
  delete() {
    const { page, book } = cur, kind = pageKind(page, book), note = isNote(page);
    if (!note && kind !== 'document') return null;
    return { back: ['more', 'More'], ...sure(`${app.base()}/more`, `Delete this ${kind}?`, `This deletes “${pageName(page, book)},” with its older ${note ? 'versions' : 'drafts'}, for good. Nobody can bring it back, except from a backup file you saved before.`,
      'Delete it', async () => { await app.remove(book, note ? page : null); await go(note ? `#/novel/${book.id}` : '#/'); toast(`The ${kind} is deleted.`); }) };
  },
};

function paragraph(older, numbered) {
  const { state } = cur.view, at = state.doc.lineAt(state.selection.main.head), { looks } = state.field(marks);
  if (!at.text.trim()) return h('p', {}, 'Close this, tap a paragraph on the page, and come back. Its older versions show up here.');
  const list = paragraphHistory(at.text, older);
  return [
    small('The paragraph where your cursor is:'),
    h('div', { class: 'sheet' }, styled(at.text, cutOut(looks, at.from, at.to))),
    list.length ? [small('Its older versions. Underlined words aren’t in it now.'),
      list.map(o => h('div', { class: 'older' }, h('div', { class: 'sheet copy' }, olderWords(o, at.text)),
        small(`${nameOf(o.draft)}, ${when(o.draft.at)}`),
        acts(button('Bring this version back', async () => { await app.bringBack(o.text, cutOut(o.draft.marks.looks || [], o.from, o.from + o.text.length), at.from, at.to); await go(app.base()); toast('It’s back on the page, with the changes marked.'); }))))]
      : h('p', {}, older.length ? `No older version of this paragraph. It hasn’t changed, or it isn’t in any ${numbered ? 'draft you’ve kept' : 'older version of the page'}.` : `Nothing to compare yet. Older versions show up here once you’ve ${numbered ? 'finished a draft, or ' : ''}come back after half an hour or more.`)];
}

// An older version of a paragraph, with the words that aren't in it now underlined.
function olderWords(o, now) {
  let at = o.from;
  return compare(o.text, now).filter(p => p.kind !== 'new').map(({ kind, text }) => { const words = styled(o.draft.text, o.draft.marks.looks, at, at += text.length); return kind === 'cut' ? h('u', {}, words) : words; });
}

// ---- How a novel or a document was written ----
async function record(book) {
  const kind = kindOf(book), title = `How this ${kind} was written`, r = await facts(book);
  const table = (rows, head) => h('table', {}, head && h('thead', {}, h('tr', {}, head.map(x => h('th', { scope: 'col' }, x)))), h('tbody', {}, rows.map(([a, ...b]) => h('tr', {}, h('th', { scope: 'row' }, a), b.map(x => h('td', {}, x))))));
  const num = x => x.toLocaleString('en-US');
  return { title, body: [
    r.days.length ? [
      table(r.lines),
      h('details', {}, h('summary', {}, 'Day by day'), table(r.days.map(d => [longDate(fromKey(d.date)), num(d.typed), num(d.pasted), num(d.cut)]), ['Day', 'Typed', 'Pasted', 'Cut'])),
      acts(button('Save this record', () => download(`${fileName(bookName(book))} - how it was written.txt`, recordText(title, book, r), 'text/plain')))]
      : h('p', {}, 'Nothing yet. This fills in as you write.'),
    kind === 'novel' && small('This counts the chapters. Your notes aren’t in it.'),
    h('h2', {}, 'What it can and can’t show'),
    h('p', {}, 'It shows how the words got onto the page: when, how many, and what was cut. It can’t prove who thought of them. Somebody could type in words that an AI wrote.'),
    h('label', { class: 'switch' }, h('span', {}, h('strong', {}, 'Keep this record'), h('small', {}, 'Only you can see it. If you turn it off, the record says that it was off for a while. Your drafts are kept either way.')),
      h('input', { type: 'checkbox', role: 'switch', checked: !book.off, onchange: async e => { await app.record(book, e.target.checked); redraw(); } }))] };
}
async function facts(book) {
  const days = (await store.all('days')).filter(d => d.book === book.id).sort((a, b) => b.date.localeCompare(a.date)), sum = k => days.reduce((t, d) => t + d[k], 0);
  const notes = new Set(app.inBook(await store.all('scenes'), book).filter(isNote).map(p => p.id)), drafts = (await store.all('drafts')).filter(d => d.book === book.id && !notes.has(d.scene));
  const minutes = Math.round(sum('ms') / 6e4), auto = drafts.filter(d => d.auto).length;
  const time = minutes < 60 ? n(Math.max(1, minutes), 'minute') : n(Math.round(minutes / 6) / 10, 'hour');
  const lines = days.length ? [
    ['Started', longDate(fromKey(days[days.length - 1].date))], ['Last written', longDate(fromKey(days[0].date))],
    ['Days with writing', String(days.length)], ['Time at the page', `About ${time}`],
    ['Words typed', sum('typed').toLocaleString('en-US')], ['Words that came in at once (pasted or dictated)', sum('pasted').toLocaleString('en-US')], ['Words cut', sum('cut').toLocaleString('en-US')],
    ['Drafts finished', String(drafts.length - auto)], ['Drafts the app kept by itself', String(auto)],
    ...(book.paused ? [['The record was off', book.off ? 'It’s off now' : 'Part of the time']] : []),
  ] : [];
  return { days, lines };
}
const recordText = (title, book, r) => [`${title}: ${bookName(book)}`, `Saved ${longDate(new Date())}`, '',
  ...r.lines.map(([a, b]) => `${a}: ${b}`), '', 'Day by day',
  ...r.days.map(d => `${d.date}: ${d.typed} typed, ${d.pasted} pasted or dictated, ${d.cut} cut`), '',
  'This shows how the words got onto the page. It can’t prove who thought of them. The writer’s own app made this file, and a text file can be changed.', ''].join('\n');

// ---- Files ----
// A blank line between paragraphs, but not between the lines of a list. Italic and bold are marked with stars, the way
// Markdown does it, because a plain text file can't show them.
const spaced = ({ text, marks }) => withStars(text, marks.looks || []).trim().replace(/\n+/g, '\n\n').replace(/^(- .*)\n\n(?=- )/gm, '$1\n');
async function exportNovel(id) {
  await app.flush();
  const { book, chapters } = await novelParts(id), body = chapters.filter(p => p.text.trim()).map(p => `${pageName(p, book)}\n\n${spaced(p)}`).join('\n\n\n');
  if (!body) return toast('There’s nothing in the chapters so far.');
  download(`${fileName(bookName(book))}.txt`, `${bookName(book)}\n\n\n${body}\n`, 'text/plain');
}
async function exportDocument() {
  await app.flush();
  const { page, book } = cur;
  if (!page.text.trim()) return toast('This document is empty so far.');
  download(`${fileName(pageName(page, book))}.txt`, `${page.title.trim() ? `${page.title.trim()}\n\n` : ''}${spaced(page)}\n`, 'text/plain');
}
async function exportDiary() {
  await app.flush();
  const pages = (await store.diaryPages()).filter(p => p.text.trim()).reverse();
  if (!pages.length) return toast('Your diary is empty so far.');
  download(`Diary ${dateKey()}.txt`, pages.map(p => `${fullDate(fromKey(p.date))}\n\n${spaced(p)}\n`).join('\n\n'), 'text/plain');
  if (store.hasLock()) toast('This text file isn’t locked. Anyone who opens it can read your diary.');
}
const monthOf = key => fromKey(`${key}-01`).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
async function saveBackup() {
  download(`writer-backup-${dateKey()}.json`, await store.backup(), 'application/json');
  app.set({ backedUp: Date.now() }); await redraw();
  toast('Look in your downloads for the file, and keep a copy somewhere else.');
}
async function restore(file) {
  if (!file) return;
  try { waiting = store.lookIn(await file.text()); } catch { return toast('That file isn’t a backup from this app, so nothing changed.'); }
  if (waiting.diary && (store.isShut() || waiting.sealed.length && !waiting.same)) return go('#/backup');
  await bringIn(waiting).catch(noLuck);
}
const noLuck = () => toast('That backup couldn’t be saved here, and nothing changed.');
// Adds what's in a backup. A locked diary keeps its lock: if this browser has none, the lock comes along.
async function bringIn(b) {
  if (b.sealed.length && !b.keys) b = await store.withDiary(b);
  const { items, added, empty } = store.readBackup(b.file, { books: await store.all('books'), pages: await store.all('scenes'), drafts: await store.all('drafts') });
  const lockToo = !!b.keys && !store.hasLock() && items.some(([, v]) => v.book === 'diary');
  if (lockToo) await app.turnOnLock({ ...b.lock, made: Date.now() }, b.keys, true); // the date tells which backup files are older than the lock here
  if (items.length) try { await store.save(items); } catch (e) {
    if (!lockToo) throw e;
    return 'The backup’s pages couldn’t be saved, but the diary here is locked now, with the backup’s passcode. Try once more.';
  }
  waiting = null;
  await go(items.length ? '#/' : '#/settings');
  const came = [[added.novels, 'novel'], [added.documents, 'document'], [added.days, 'diary page']].filter(([many]) => many).map(([many, name]) => n(many, name));
  toast([items.length ? `Added from the backup: ${came.length > 1 ? `${came.slice(0, -1).join(', ')} and ${came[came.length - 1]}` : came[0]}.` : empty ? 'There’s nothing in that backup.' : 'Everything in that backup is already here.',
    lockToo && 'The diary is locked with the backup’s passcode.', b.bad > 0 && `${n(b.bad, 'saved page')} in it couldn’t be opened.`].filter(Boolean).join(' '));
}
