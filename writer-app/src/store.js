// Everything saved in this browser (IndexedDB, database "writer-app"). Nothing is ever sent anywhere.
//
//   books   { id, kind: 'novel' or 'document', title, order: [its chapters, or its one page], made,
//             last: the chapter you had open, off: true while the record is off, paused: true if it ever was }
//   scenes  The pages, whatever they are. (The name is from the first version, when a novel had scenes.)
//           { id, book, kind, title, text, marks, draft: the number you're on, made, edited, removed }
//           kind is 'idea', 'research', 'character' or 'place' for a novel's notes. Without one, it's a chapter
//           or a document. A diary page is { id: "diary 2026-12-22", book: "diary", date: "2026-12-22" }.
//   drafts  { id, scene: its page, book, at, text, marks, number (a draft you finished) or auto: true, name }
//   days    { id: book + date, book, date, typed, pasted, cut, ms }
import { NOTES, hasWords, kindOf } from './kinds.js';
const NAME = 'writer-app', STORES = ['books', 'scenes', 'drafts', 'days'];
let db;

const done = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });

export async function open() {
  const r = indexedDB.open(NAME, 1);
  r.onupgradeneeded = () => {
    for (const s of STORES) r.result.createObjectStore(s, { keyPath: 'id' });
    r.transaction.objectStore('drafts').createIndex('scene', 'scene');
  };
  db = await done(r);
  db.onversionchange = () => db.close();
}

// Writes everything in one go: all of it is saved, or none of it.
export function save(items) {
  return new Promise((ok, no) => {
    const t = db.transaction(STORES, 'readwrite', { durability: 'strict' });
    t.oncomplete = () => ok();
    t.onerror = t.onabort = () => no(t.error || new Error('not saved'));
    for (const [store, value] of items) t.objectStore(store).put(value);
  });
}
export function remove(items) {
  return new Promise((ok, no) => {
    const t = db.transaction(STORES, 'readwrite');
    t.oncomplete = () => ok();
    t.onerror = t.onabort = () => no(t.error);
    for (const [store, id] of items) t.objectStore(store).delete(id);
  });
}
export const get = (store, id) => done(db.transaction(store).objectStore(store).get(id));
export const all = store => done(db.transaction(store).objectStore(store).getAll());
export const draftsOf = async page =>
  (await done(db.transaction('drafts').objectStore('drafts').index('scene').getAll(page))).sort((a, b) => b.at - a.at);

export const newId = () => crypto.randomUUID();

// ---- The diary ----
export const pageId = date => `diary ${date}`;
const isDate = d => /^\d{4}-\d\d-\d\d$/.test(d);
export const dateOf = id => typeof id === 'string' && id.startsWith('diary ') && isDate(id.slice(6)) ? id.slice(6) : '';
// Every day with something on its page, the newest first.
export const diaryPages = async () => (await all('scenes')).filter(s => s.date && hasWords(s)).sort((a, b) => b.date.localeCompare(a.date));

// ---- The backup file ----

export async function backup() {
  const out = { app: 'writer-app', version: 1, saved: new Date().toISOString() };
  for (const s of STORES) out[s] = await all(s);
  return JSON.stringify(out);
}

const text = (v, max = 5e6) => typeof v === 'string' ? v.slice(0, max) : '';
const num = v => Number.isFinite(v) ? v : 0;
const list = v => Array.isArray(v) ? v : [];

function cleanMarks(m, length) {
  const at = v => Math.min(length, Math.max(0, Math.trunc(num(v))));
  const c = m && m.count || {};
  return {
    ghosts: list(m && m.ghosts).filter(g => g && typeof g.text === 'string').map(g => ({ pos: at(g.pos), text: g.text })).sort((a, b) => a.pos - b.pos),
    added: list(m && m.added).filter(Array.isArray).map(([a, b]) => [at(a), at(b)]).filter(([a, b]) => b > a).sort((a, b) => a[0] - b[0]),
    count: { typed: num(c.typed), pasted: num(c.pasted), cut: num(c.cut) },
  };
}

const cleanDraft = (d, scene, book) => {
  const t = text(d.text), one = { id: newId(), scene, book, at: num(d.at), text: t, marks: cleanMarks(d.marks, t.length), name: text(d.name, 200) };
  if (d.number) one.number = num(d.number); else one.auto = true;
  return one;
};

// Reads a backup and gives back what to save. Nothing here is ever overwritten:
//   - a novel or a document that's already here, word for word, isn't added again; a different one comes in beside it
//   - a diary page goes back to its day; if that day has other words now, it becomes an older version of the page
// `here` is what this browser has: { books, pages, drafts }.
export function readBackup(raw, here = {}) {
  let file;
  try { file = JSON.parse(raw); } catch { file = null; }
  if (!file || file.app !== 'writer-app' || !Array.isArray(file.books)) throw new Error('not a backup');
  const ours = { books: list(here.books), pages: list(here.pages), drafts: list(here.drafts) };
  const taken = new Set([...ours.books, ...ours.pages, ...ours.drafts].map(x => x.id)), items = [], added = { novels: 0, documents: 0, days: 0 };
  const theirs = list(file.scenes).filter(s => s && typeof s.id === 'string' && typeof s.book === 'string');
  // Everything that's written in a book, to see whether two are the same.
  const plain = t => text(t, 200).replace(/( \(from a backup\))+$/, '').replace(/^Untitled (novel|document)$/, '');
  const words = (b, pages) => JSON.stringify([kindOf(b), plain(b.title), pages.filter(p => p.book === b.id && !p.removed).map(p => JSON.stringify([plain(p.title), text(p.text)])).sort()]);
  const older = (b, pages, drafts) => { const mine = new Set(pages.filter(p => p.book === b.id).map(p => p.id)); return drafts.filter(d => d && mine.has(d.scene)).map(d => text(d.text)); };
  for (const b of list(file.books)) {
    if (!b || typeof b.id !== 'string' || b.id === 'diary') continue;
    const pages = theirs.filter(s => s.book === b.id && !dateOf(s.id));
    if (!text(b.title).trim() && !pages.some(p => text(p.title).trim() || text(p.text).trim() || list(p.marks && p.marks.ghosts).length)) continue; // nothing in it
    const twin = ours.books.find(x => x.id === b.id);
    const same = words(b, pages), drafts = older(b, pages, list(file.drafts));
    if (ours.books.some(x => { if (words(x, ours.pages) !== same) return false; const have = new Set(older(x, ours.pages, ours.drafts)); return drafts.every(t => have.has(t)); })) continue;
    const ids = new Map(), id = old => { if (!ids.has(old)) { const free = twin || taken.has(old) || !/^[\w-]{1,64}$/.test(old) ? newId() : old; ids.set(old, free); taken.add(free); } return ids.get(old); };
    const kind = kindOf(b), known = new Set(pages.map(s => s.id)), order = [...new Set(list(b.order).filter(x => known.has(x)))];
    for (const s of pages) if (!s.removed && !NOTES.includes(s.kind) && !order.includes(s.id)) order.push(s.id);
    const title = text(b.title, 200), book = { id: id(b.id), kind, title: twin ? `${title || `Untitled ${kind}`} (from a backup)` : title, order: order.map(id), made: num(b.made) || Date.now(), paused: !!b.paused };
    if (b.off) book.off = true;
    if (order.includes(b.last)) book.last = id(b.last);
    items.push(['books', book]); added[`${kind}s`]++;
    for (const s of pages) {
      const t = text(s.text), page = { id: id(s.id), book: book.id, title: kind === 'document' && twin ? book.title : text(s.title, 200), text: t, marks: cleanMarks(s.marks, t.length), draft: Math.max(1, num(s.draft)), made: num(s.made), edited: num(s.edited), removed: num(s.removed) };
      if (kind === 'novel' && NOTES.includes(s.kind)) page.kind = s.kind;
      items.push(['scenes', page]);
    }
    for (const d of list(file.drafts)) if (d && known.has(d.scene)) items.push(['drafts', cleanDraft(d, id(d.scene), book.id)]);
    for (const d of list(file.days)) {
      if (!d || d.book !== b.id || !isDate(d.date)) continue;
      items.push(['days', { id: `${book.id} ${d.date}`, book: book.id, date: d.date, typed: num(d.typed), pasted: num(d.pasted), cut: num(d.cut), ms: num(d.ms) }]);
    }
  }
  for (const s of theirs) {
    if (s.book !== 'diary' || !dateOf(s.id)) continue;
    const id = s.id, t = text(s.text), page = { ...s, marks: cleanMarks(s.marks, t.length), text: t };
    const mine = ours.pages.find(p => p.id === id), known = new Set(ours.drafts.filter(d => d.scene === id).map(d => d.text));
    const add = d => { if (!d.text.trim() || known.has(d.text)) return 0; known.add(d.text); items.push(['drafts', d]); return 1; };
    let came = 0;
    if (!hasWords(mine)) {
      if (hasWords(page)) { came = 1; items.push(['scenes', { id, book: 'diary', date: dateOf(id), title: '', text: t, marks: page.marks, draft: 1, edited: num(s.edited) || 1, removed: 0 }]); }
    } else if (mine.text !== t) came = add({ ...cleanDraft({ ...page, at: s.edited, number: 0 }, id, 'diary'), name: 'From a backup' });
    known.add(mine ? mine.text : t);
    for (const d of list(file.drafts)) if (d && d.scene === id) came = Math.max(came, add(cleanDraft(d, id, 'diary')));
    added.days += came;
  }
  return { items, added, empty: !theirs.some(s => text(s.text).trim() || text(s.title).trim()) && !list(file.books).some(b => b && text(b.title).trim()) };
}
