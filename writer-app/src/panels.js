// The screens that open over the page. Each has its own address (#/drafts), so the phone's Back button closes it.
import * as store from './store.js';
import * as app from './app.js';
import { marks } from './marks.js';
import { compare, paragraphHistory, countWords } from './words.js';
import { $, h, n, when, longDate, fullDate, shortDate, dateKey, fromKey, download, fileName, toast } from './dom.js';
import * as sound from './sound.js';

const go = where => { location.hash = where; };
// How many screens deep we are is kept with each step of the browser's history, so Close goes all the way
// back to the page, and the phone's Back button never opens a screen that was just closed.
let fromApp = false, depth = 0, turn = 0, tab = 'scene', moving = false, itself = false, tearing = false;

export function startPanels() {
  addEventListener('hashchange', () => {
    const known = history.state && history.state.depth;
    if (Number.isInteger(known)) depth = known;
    else if (location.hash) history.replaceState({ depth: ++depth }, '');
    else depth = 0;
    drawPanel();
  });
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  history.replaceState({ depth: 0 }, '');
  $('desk').addEventListener('click', () => { if (location.hash && innerWidth >= 900) closeAll(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && location.hash) closeAll(); });
  drawPanel();
}
function closeAll() { hide(); if (depth) history.go(-depth); }
function hide() {
  const box = $('panel'), wasOpen = !box.hidden;
  turn++;
  box.hidden = true; document.body.classList.remove('open'); $('stage').inert = false; moving = false;
  if (wasOpen && focusBack) focusBack.focus({ preventScroll: true });
}

let focusBack = null;
export async function drawPanel() {
  let [, name, id] = location.hash.split('/');
  const box = $('panel'), diary = app.inDiary();
  // The diary has days where a book has scenes, so an address from the other one opens its twin.
  name = (diary ? { scenes: 'days', record: 'more' } : { days: 'scenes', tear: 'more' })[name] || name;
  const draw = screens[name];
  if (name !== 'tear') tearing = false;
  const wasOpen = !box.hidden;
  if (box.dataset.name !== location.hash && !fromApp) $('toast').hidden = true;
  fromApp = false;
  if (!draw) return hide();
  const mine = ++turn;
  if (!wasOpen) focusBack = document.activeElement && document.activeElement.closest('a, button') || null;
  await app.flush();
  const [title, ...body] = await draw(id) || ['Not here any more', h('p', {}, 'This was taken out.')];
  if (mine !== turn) return;
  const more = ['#/more', 'More'];
  const back = { draft: ['#/drafts', diary ? 'Older versions' : 'Drafts'], drafts: diary && more, record: more, tear: more, books: diary ? more : ['#/scenes', 'Scenes'] }[name];
  const at = box.dataset.name === location.hash ? box.scrollTop : 0;
  box.replaceChildren(
    h('div', { class: 'bar' }, back ? h('a', { class: 'back', href: back[0], onclick: e => { if (depth > 1) { e.preventDefault(); history.back(); } } }, back[1]) : h('span'), h('button', { class: 'close', onclick: closeAll }, 'Close')),
    h('h2', { tabindex: '-1', id: 'heading' }, title), ...body.flat(9).filter(Boolean));
  box.dataset.name = location.hash;
  box.hidden = false; document.body.classList.add('open');
  $('stage').inert = innerWidth < 900;
  box.scrollTop = at;
  if (!wasOpen || !at) $('heading').focus({ preventScroll: true });
}

// Marked-up text: crossed out, new, or the same.
const marked = parts => parts.map(p => p.kind === 'cut' ? h('del', {}, p.text) : p.kind === 'new' ? h('ins', {}, p.text) : p.text);
const nameOf = d => d.name || (d.number ? `Draft ${d.number}` : 'Kept by itself');
const button = (label, does, kind = '') => h('button', { class: kind, onclick: does }, label);

const screens = {
  // ---- The diary ----
  async days() {
    const pages = await store.diaryPages(), today = dateKey(), open = app.cur.scene.date, months = new Map();
    for (const p of pages) { const m = p.date.slice(0, 7); months.set(m, [...(months.get(m) || []), p]); }
    const turn = async date => { await app.openDiary(date); closeAll(); if (!app.cur.scene.text) app.cur.view.focus(); };
    const row = p => h('li', { class: 'row', 'aria-current': p.date === open && 'true' }, h('button', { class: 'open', onclick: () => turn(p.date) },
      h('strong', {}, p.date === today ? 'Today' : shortDate(fromKey(p.date))), h('span', { class: 'peek' }, p.text.trim().slice(0, 90) || 'Everything is crossed out')));
    const list = (m, i) => { const [key, mine] = m, rows = h('ol', { class: 'rows' }, mine.map(row)); return i ? h('details', { open: open.startsWith(key) }, h('summary', {}, `${monthOf(key)} (${mine.length})`), rows) : [h('h3', {}, monthOf(key)), rows]; };
    return ['Diary',
      open !== today && h('div', { class: 'acts' }, button('Go to today’s page', () => turn(today), 'main')),
      pages.length ? [...months].map(list) : h('p', {}, 'Your pages show up here once you’ve written on them, one for each day.'),
      h('label', { class: 'field' }, 'Open the page for another day', h('input', { type: 'date', min: '1900-01-01', max: today, onchange: e => { if (e.target.value && e.target.validity.valid) turn(e.target.value); } }))];
  },
  async tear() {
    const { scene } = app.cur, day = fullDate(fromKey(scene.date));
    return ['Tear out this page?',
      h('p', {}, `This deletes the page for ${day}, with its crossed-out words and older versions, for good. Nobody can bring it back, except from a backup file you saved before.`),
      h('div', { class: 'acts' },
        button('Keep it', () => history.back(), 'main'),
        button('Tear it out', async () => { if (tearing) return; tearing = true; await app.tearOut(); closeAll(); toast(`The page for ${day} is gone.`); }))];
  },

  // ---- Scenes ----
  async scenes() {
    const every = (await store.all('scenes')).filter(s => s.book === app.cur.book.id), byId = new Map(every.map(s => [s.id, s]));
    const inOrder = app.cur.book.order.map(id => byId.get(id)).filter(Boolean), out = every.filter(s => s.removed);
    const total = inOrder.reduce((sum, s) => sum + countWords(s.text), 0);
    const redo = async () => { await app.flush(); app.names(); drawPanel(); };
    const shift = async (i, by) => { const o = app.cur.book.order; [o[i], o[i + by]] = [o[i + by], o[i]]; await redo(); const b = document.querySelectorAll(`.row:nth-child(${i + by + 1}) button`)[by < 0 ? 0 : 1]; if (b && !b.disabled) b.focus(); };
    const takeOut = async s => {
      const o = app.cur.book.order, i = o.indexOf(s.id);
      const next = o[i + 1] || o[i - 1];
      if (app.cur.scene.id === s.id) await app.openScene(next);
      o.splice(o.indexOf(s.id), 1);
      if (app.cur.book.last === s.id) app.cur.book.last = next;
      await store.save([['scenes', { ...await store.get('scenes', s.id), removed: Date.now() }]]);
      await redo();
      toast(`“${s.title.trim() || 'Scene'}” is taken out.`, 'Undo', () => putIn(s, i));
    };
    const putIn = async (s, i = app.cur.book.order.length) => { app.cur.book.order.splice(i, 0, s.id); await store.save([['scenes', { ...await store.get('scenes', s.id), removed: 0 }]]); await redo(); };
    return ['Scenes',
      h('label', { class: 'field' }, 'Book title', h('input', { value: app.cur.book.title, placeholder: 'Untitled book', maxlength: 200, oninput: e => { app.cur.book.title = e.target.value; }, onchange: () => app.flush() })),
      h('ol', { class: 'rows' }, inOrder.map((s, i) => h('li', { class: 'row', 'aria-current': s.id === app.cur.scene.id && 'true' },
        h('button', { class: 'open', onclick: async () => { if (s.id !== app.cur.scene.id) await app.openScene(s.id); closeAll(); } }, h('strong', {}, app.sceneName(s)), h('span', {}, `${n(countWords(s.text), 'word')}, draft ${s.draft}`)),
        moving && h('div', { class: 'moves' },
          h('button', { disabled: i === 0, 'aria-label': `Move ${app.sceneName(s)} up`, onclick: () => shift(i, -1) }, 'Up'),
          h('button', { disabled: i === inOrder.length - 1, 'aria-label': `Move ${app.sceneName(s)} down`, onclick: () => shift(i, 1) }, 'Down'),
          h('button', { disabled: inOrder.length === 1, 'aria-label': `Take out ${app.sceneName(s)}`, onclick: () => takeOut(s) }, 'Take out'))))),
      h('div', { class: 'acts' },
        button('Add a scene', async () => { await app.addScene(); closeAll(); app.cur.view.focus(); }, 'main'),
        inOrder.length > 1 && button(moving ? 'Done' : 'Change the order', () => { moving = !moving; drawPanel(); })),
      h('p', { class: 'small' }, `${n(total, 'word')} in this book. New scenes go in after the one you have open.`),
      out.length > 0 && h('details', {}, h('summary', {}, `Taken out (${out.length})`), out.map(s => h('div', { class: 'row' }, h('div', { class: 'open' }, h('strong', {}, s.title.trim() || 'Untitled scene'), h('span', {}, s.text.trim().slice(0, 80) || 'Empty')), h('div', { class: 'moves' }, button('Put it back', () => putIn(s)))))),
      h('p', {}, h('a', { href: '#/books' }, 'All books'))];
  },

  async books() {
    const books = (await store.all('books')).sort((a, b) => b.made - a.made), scenes = await store.all('scenes');
    return ['All books',
      h('ol', { class: 'rows' }, books.map(b => { const mine = scenes.filter(s => s.book === b.id && !s.removed); return h('li', { class: 'row', 'aria-current': b.id === app.cur.book.id && 'true' },
        h('button', { class: 'open', onclick: async () => { await app.openBook(b.id); closeAll(); } }, h('strong', {}, b.title.trim() || 'Untitled book'), h('span', {}, `${n(mine.length, 'scene')}, ${n(mine.reduce((t, s) => t + countWords(s.text), 0), 'word')}`))); })),
      h('div', { class: 'acts' }, button('Start a new book', async () => { await app.newBook(); closeAll(); app.cur.view.focus(); }, 'main'))];
  },

  // ---- Drafts ----
  async drafts() {
    const now = app.cur.view.state.doc.toString(), older = app.cur.drafts, diary = app.inDiary(), heading = diary ? 'Older versions' : 'Drafts';
    const tabs = h('div', { class: 'tabs', role: 'group', 'aria-label': 'What to compare' },
      ['scene', 'paragraph'].map(t => h('button', { 'aria-pressed': String(tab === t), onclick: () => { tab = t; drawPanel(); } }, t === 'paragraph' ? 'One paragraph' : diary ? 'Whole page' : 'Whole scene')));
    if (tab === 'paragraph') return [heading, tabs, ...paragraph(older)];
    return [heading, tabs,
      !diary && h('div', { class: 'now' }, h('strong', {}, `Draft ${app.cur.scene.draft}, what’s on the page now`), h('span', {}, n(countWords(now), 'word')),
        button(`Finish draft ${app.cur.scene.draft}`, async () => { await app.finishDraft(); drawPanel(); }, 'main'),
        h('p', { class: 'small' }, `This keeps the page as it is, with everything you crossed out, and gives you a clean copy to work on as draft ${app.cur.scene.draft + 1}.`)),
      older.length ? h('ol', { class: 'rows carbon' }, older.map(d => h('li', { class: `row${d.number ? '' : ' auto'}` }, h('a', { class: 'open', href: `#/draft/${d.id}` }, h('strong', {}, nameOf(d)), h('span', {}, `${when(d.at)}, ${n(countWords(d.text), 'word')}`)))))
        : h('p', {}, diary ? 'None yet. The app keeps one by itself whenever you come back to a page after half an hour or more.' : 'No older drafts yet. The app also keeps one by itself whenever you come back after half an hour or more.')];
  },

  async draft(id) {
    const d = app.cur.drafts.find(x => x.id === id);
    if (!d) return null;
    const now = app.cur.view.state.doc.toString(), parts = compare(d.text, now);
    const sum = kind => countWords(parts.filter(p => p.kind === kind).map(p => p.text).join(' ')), cut = sum('cut'), fresh = sum('new');
    const same = d.text === now, diary = app.inDiary(), what = diary ? 'version' : 'draft';
    return [nameOf(d),
      h('p', { class: 'small' }, `${when(d.at)}, ${n(countWords(d.text), 'word')}`),
      h('div', { class: 'tabs', role: 'group', 'aria-label': 'What to show' }, [[false, 'What changed since'], [true, `This ${what}`]].map(([v, label]) => h('button', { 'aria-pressed': String(itself === v), onclick: () => { itself = v; drawPanel(); } }, label))),
      !itself && h('p', { class: 'small' }, same ? `Nothing. The page still says the same as this ${what}.` : [`Since this ${what}: `, h('ins', {}, n(fresh, 'word') + ' new'), ' and ', h('del', {}, n(cut, 'word') + ' cut'), '.']),
      h('div', { class: `sheet${itself ? ' copy' : ''}` }, itself ? d.text : marked(parts)),
      h('div', { class: 'acts' }, !same && button(`Bring this ${what} back`, async () => {
        await app.bringBack(d.text); closeAll();
        toast(diary ? 'It’s back on the page. What you had is kept in the older versions.' : `${nameOf(d)} is back on the page. What you had is kept in Drafts.`);
      }, 'main')),
      h('label', { class: 'field' }, `Name this ${what}`, h('input', { value: d.name, placeholder: diary ? '' : 'For example, the sad ending', maxlength: 200, onchange: async e => { d.name = e.target.value.trim(); await store.save([['drafts', d]]); drawPanel(); } }))];
  },

  // ---- Settings and the ways out ----
  async more() {
    const flip = (key, label, hint) => h('label', { class: 'switch' }, h('span', {}, h('strong', {}, label), h('small', {}, hint)),
      h('input', { type: 'checkbox', role: 'switch', checked: app.settings[key], onchange: e => { app.set({ [key]: e.target.checked }); if (key === 'sound' && e.target.checked) { sound.ready(); sound.key(false); } } }));
    const file = h('input', { type: 'file', id: 'file', class: 'away', accept: '.json,application/json', onchange: e => restore(e.target.files[0]) });
    return ['More',
      flip('typewriter', 'Typewriter page', 'The line you’re typing stays in one place, and the paper moves up.'),
      flip('sound', 'Key sounds', 'Keys, and a bell near the end of a line.'),
      app.inDiary() ? [h('h3', {}, 'The diary'),
        h('p', {}, h('a', { href: '#/drafts' }, 'Older versions of this page')),
        h('div', { class: 'acts' }, button('Save the diary as a text file', exportDiary), app.cur.scene.edited > 0 && button('Tear out this page', () => go('#/tear')))]
        : [h('h3', {}, 'The book'),
          h('p', {}, h('a', { href: '#/record' }, 'How this book was written')),
          h('div', { class: 'acts' }, button('Save the book as a text file', exportBook))],
      h('h3', {}, 'Keep it safe'),
      h('p', {}, 'Everything you write stays in this browser, on this device. It’s never sent to anyone, so nobody can get it back for you if it’s lost. A backup is one file with every book, draft and mark in it, and your diary.'),
      h('p', {}, 'There’s no lock. Anyone who can use this browser, or who gets the backup file, can read what you wrote.'),
      h('p', { class: 'small' }, app.settings.backedUp ? `Last backup: ${when(app.settings.backedUp)}` : 'No backup yet.'),
      h('div', { class: 'acts' }, button('Save a backup', saveBackup, 'main'), button('Open a backup', () => file.click()), file)];
  },

  // ---- How this book was written ----
  async record() {
    const r = await facts();
    const table = (rows, head) => h('table', {}, head && h('thead', {}, h('tr', {}, head.map(x => h('th', { scope: 'col' }, x)))), h('tbody', {}, rows.map(([a, ...b]) => h('tr', {}, h('th', { scope: 'row' }, a), b.map(x => h('td', {}, x))))));
    const on = !app.cur.book.off;
    return ['How this book was written',
      r.days.length ? [
        table(r.lines),
        h('details', {}, h('summary', {}, 'Day by day'), table(r.days.map(d => [longDate(fromKey(d.date)), d.typed.toLocaleString('en-US'), d.pasted.toLocaleString('en-US'), d.cut.toLocaleString('en-US')]), ['Day', 'Typed', 'Pasted', 'Cut'])),
        h('div', { class: 'acts' }, button('Save this record', () => download(`${fileName(app.cur.book.title)} - how it was written.txt`, recordText(r), 'text/plain')))]
        : h('p', {}, 'Nothing yet. This fills in as you write.'),
      h('h3', {}, 'What it can and can’t show'),
      h('p', {}, 'It shows how the words got onto the page: when, how many, and what was cut. It can’t prove who thought of them. Somebody could type in words that an AI wrote.'),
      h('label', { class: 'switch' }, h('span', {}, h('strong', {}, 'Keep this record'), h('small', {}, 'Only you can see it. If you turn it off, the record says that it was off for a while. Your drafts are kept either way.')),
        h('input', { type: 'checkbox', role: 'switch', checked: on, onchange: async e => { await app.record(e.target.checked); drawPanel(); } }))];
  },
};

function paragraph(older) {
  const { state } = app.cur.view, line = state.doc.lineAt(state.selection.main.head);
  if (!line.text.trim()) return [h('p', {}, 'Close this, tap a paragraph on the page, and come back. Its older versions show up here.')];
  const list = paragraphHistory(line.text, older);
  return [
    h('p', { class: 'small' }, 'The paragraph where your cursor is:'),
    h('div', { class: 'sheet' }, line.text),
    list.length ? [h('p', { class: 'small' }, 'Its older versions. Underlined words aren’t in it now.'),
      list.map(o => h('div', { class: 'older' }, h('div', { class: 'sheet copy' }, compare(o.text, line.text).filter(p => p.kind !== 'new').map(p => p.kind === 'cut' ? h('u', {}, p.text) : p.text)),
        h('p', { class: 'small' }, `${nameOf(o.draft)}, ${when(o.draft.at)}`),
        h('div', { class: 'acts' }, button('Bring this version back', async () => { await app.bringBack(o.text, line.from, line.to); closeAll(); toast('It’s back on the page, with the changes marked.'); }))))]
      : h('p', {}, older.length ? `No older version of this paragraph. It hasn’t changed, or it isn’t in any ${app.inDiary() ? 'older version of the page' : 'draft you’ve kept'}.` : `Nothing to compare yet. Older versions show up here once you’ve ${app.inDiary() ? '' : 'finished a draft, or '}come back after half an hour or more.`)];
}

async function facts() {
  const days = (await store.all('days')).filter(d => d.book === app.cur.book.id).sort((a, b) => b.date.localeCompare(a.date));
  const drafts = (await store.all('drafts')).filter(d => d.book === app.cur.book.id), sum = k => days.reduce((t, d) => t + d[k], 0);
  const minutes = Math.round(sum('ms') / 6e4), auto = drafts.filter(d => d.auto).length;
  const time = minutes < 60 ? n(Math.max(1, minutes), 'minute') : n(Math.round(minutes / 6) / 10, 'hour');
  const lines = days.length ? [
    ['Started', longDate(fromKey(days[days.length - 1].date))], ['Last written', longDate(fromKey(days[0].date))],
    ['Days with writing', String(days.length)], ['Time at the page', `About ${time}`],
    ['Words typed', sum('typed').toLocaleString('en-US')], ['Words that came in at once (pasted or dictated)', sum('pasted').toLocaleString('en-US')], ['Words cut', sum('cut').toLocaleString('en-US')],
    ['Drafts finished', String(drafts.length - auto)], ['Drafts the app kept by itself', String(auto)],
    ...(app.cur.book.paused ? [['The record was off', app.cur.book.off ? 'It’s off now' : 'For part of this book']] : []),
  ] : [];
  return { days, lines };
}
function recordText(r) {
  return [`How this book was written: ${app.cur.book.title.trim() || 'Untitled book'}`, `Saved ${longDate(new Date())}`, '',
    ...r.lines.map(([a, b]) => `${a}: ${b}`), '', 'Day by day',
    ...r.days.map(d => `${d.date}: ${d.typed} typed, ${d.pasted} pasted or dictated, ${d.cut} cut`), '',
    'This shows how the words got onto the page. It can’t prove who thought of them. The writer’s own app made this file, and a text file can be changed.', ''].join('\n');
}
async function exportBook() {
  await app.flush();
  const scenes = await Promise.all(app.cur.book.order.map(id => store.get('scenes', id)));
  const body = scenes.filter(s => s.text.trim()).map(s => (s.title.trim() ? `${s.title.trim()}\n\n` : '') + s.text.trim().replace(/\n+/g, '\n\n')).join('\n\n* * *\n\n');
  if (!body) return toast('This book is empty so far.');
  download(`${fileName(app.cur.book.title)}.txt`, `${app.cur.book.title.trim() || 'Untitled book'}\n\n\n${body}\n`, 'text/plain');
}
async function exportDiary() {
  await app.flush();
  const pages = (await store.diaryPages()).filter(p => p.text.trim()).reverse();
  if (!pages.length) return toast('Your diary is empty so far.');
  download(`Diary ${dateKey()}.txt`, pages.map(p => `${fullDate(fromKey(p.date))}\n\n${p.text.trim().replace(/\n+/g, '\n\n')}\n`).join('\n\n'), 'text/plain');
}
const monthOf = key => fromKey(`${key}-01`).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
async function saveBackup() {
  await app.flush();
  download(`writer-backup-${dateKey()}.json`, await store.backup(), 'application/json');
  app.set({ backedUp: Date.now() }); drawPanel();
  toast('Look in your downloads for the file, and keep a copy somewhere else.');
}
async function restore(file) {
  if (!file) return;
  try {
    const raw = await file.text(), inBook = !app.inDiary();
    await app.flush();
    const here = { books: (await store.all('books')).map(b => b.id), pages: await store.diaryPages(), drafts: await store.all('drafts') };
    const { items, books, pages } = store.readBackup(raw, here);
    await store.save(items);
    if (!inBook) await app.reopen(); // the page that's open may have just come back
    toast(`Added from the backup: ${n(books.length, 'book')}${pages ? ` and ${n(pages, 'diary page')}` : ''}.`); fromApp = true; go(inBook ? '#/books' : '#/days');
  } catch { toast('That file isn’t a backup from this app, so nothing changed.'); }
}
