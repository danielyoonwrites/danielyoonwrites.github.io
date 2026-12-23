// Everything saved in this browser (IndexedDB, database "writer-app"). Nothing is ever sent anywhere.
//
//   books   { id, title, order: [scene ids], made, last: scene id, paused: true if the record was ever off }
//   scenes  { id, book, title, text, marks, draft: the number you're on, edited, removed }
//   drafts  { id, scene, book, at, text, marks, number (a draft you finished) or auto: true, name }
//   days    { id: book + date, book, date, typed, pasted, cut, ms }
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
export const draftsOf = async scene =>
  (await done(db.transaction('drafts').objectStore('drafts').index('scene').getAll(scene))).sort((a, b) => b.at - a.at);

export const newId = () => crypto.randomUUID();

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

// Reads a backup and gives back what to save. Books always come in as new ones, so nothing here is overwritten.
export function readBackup(raw, taken = []) {
  let file;
  try { file = JSON.parse(raw); } catch { file = null; }
  if (!file || file.app !== 'writer-app' || !Array.isArray(file.books) || !file.books.length) throw new Error('not a backup');
  const ids = new Map(), fresh = old => { if (!ids.has(old)) ids.set(old, newId()); return ids.get(old); };
  const items = [], books = [];
  for (const b of file.books) {
    if (!b || typeof b.id !== 'string') continue;
    const scenes = list(file.scenes).filter(s => s && s.book === b.id && typeof s.id === 'string');
    const known = new Set(scenes.map(s => s.id));
    const inOrder = list(b.order).filter(id => known.has(id));
    for (const s of scenes) if (!s.removed && !inOrder.includes(s.id)) inOrder.push(s.id);
    if (!scenes.length) continue;
    let title = text(b.title, 200);
    if (taken.includes(b.id)) title = `${title || 'Untitled book'} (from a backup)`;
    const book = { id: fresh(b.id), title, order: inOrder.map(fresh), made: num(b.made) || Date.now(), paused: !!b.paused };
    if (inOrder.includes(b.last)) book.last = fresh(b.last);
    books.push(book); items.push(['books', book]);
    for (const s of scenes) {
      const t = text(s.text);
      items.push(['scenes', { id: fresh(s.id), book: book.id, title: text(s.title, 200), text: t, marks: cleanMarks(s.marks, t.length), draft: Math.max(1, num(s.draft)), edited: num(s.edited), removed: num(s.removed) }]);
    }
    for (const d of list(file.drafts)) {
      if (!d || d.book !== b.id || !known.has(d.scene)) continue;
      const t = text(d.text), one = { id: newId(), scene: fresh(d.scene), book: book.id, at: num(d.at), text: t, marks: cleanMarks(d.marks, t.length), name: text(d.name, 200) };
      if (d.number) one.number = num(d.number); else one.auto = true;
      items.push(['drafts', one]);
    }
    for (const d of list(file.days)) {
      if (!d || d.book !== b.id || !/^\d{4}-\d\d-\d\d$/.test(d.date)) continue;
      items.push(['days', { id: `${book.id} ${d.date}`, book: book.id, date: d.date, typed: num(d.typed), pasted: num(d.pasted), cut: num(d.cut), ms: num(d.ms) }]);
    }
  }
  if (!books.length) throw new Error('not a backup');
  return { items, books };
}
