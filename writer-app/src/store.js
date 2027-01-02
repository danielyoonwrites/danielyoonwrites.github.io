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
//
// With the diary's lock on, no diary page or older version of one is in those four. They're in here instead:
//   sealed  { id, box }  one scrambled thing each; not even its date can be read
//   lock    two records: `diary`, the scrambled keys (see lock.js), and `turn`, which tab may save
// Everybody else asks for pages the same way as before. While the diary is open they get the pages back in
// the clear, from memory; while it's shut they get no diary pages at all, and saving one is an error.
import { NOTES, hasWords, kindOf } from './kinds.js';
import * as locks from './lock.js';
import { cleanLooks } from './looks.js';
const NAME = 'writer-app', STORES = ['books', 'scenes', 'drafts', 'days'];
let db, lock = null, keys = null;
const clear = new Map(); // the diary while it's open: "scenes diary 2026-12-22" and so on, each { store, value, id: its name in `sealed` }

const done = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const me = crypto.randomUUID(); // this tab
export const STALE = 'another tab has the turn';
// Does it all, or none of it. Only the tab that opened last may save. A phone can leave an old tab asleep for days,
// and what that tab remembers (a page, or that there's no lock) may no longer be true when it wakes up.
const write = does => new Promise((ok, no) => {
  const t = db.transaction([...STORES, 'sealed', 'lock'], 'readwrite', { durability: 'strict' }); let stale = false;
  t.oncomplete = () => ok();
  t.onerror = t.onabort = () => no(stale ? new Error(STALE) : t.error || new Error('not saved'));
  const turn = t.objectStore('lock').get('turn');
  turn.onsuccess = () => { if (turn.result && turn.result.tab !== me) { stale = true; t.abort(); } };
  does(name => t.objectStore(name));
});

// Version 2 added the lock. Never go back to a lower number: a browser won't open it. `waits` is told when an old
// tab is in the way (true), and when it no longer is (false).
export async function open(waits = () => {}) {
  const r = indexedDB.open(NAME, 2);
  r.onblocked = () => waits(true);
  r.onupgradeneeded = () => {
    const have = r.result.objectStoreNames;
    for (const s of [...STORES, 'sealed', 'lock']) if (!have.contains(s)) r.result.createObjectStore(s, { keyPath: 'id' });
    const drafts = r.transaction.objectStore('drafts');
    if (!drafts.indexNames.contains('scene')) drafts.createIndex('scene', 'scene');
  };
  db = await done(r); waits(false);
  db.onversionchange = () => db.close();
  lock = await done(db.transaction('lock').objectStore('lock').get('diary')) || null;
  await new Promise(ok => { const t = db.transaction('lock', 'readwrite'); t.oncomplete = t.onabort = () => ok(); t.objectStore('lock').put({ id: 'turn', tab: me }); });
}

const ofDiary = (store, value) => store !== 'books' && value.book === 'diary';
const idOfDiary = (store, id) => store !== 'books' && typeof id === 'string' && (id.startsWith('diary ') || clear.has(`${store} ${id}`));
const copy = v => v && structuredClone(v);
const shut = () => new Error('the diary is locked');

export async function save(items) {
  const hidden = lock ? items.filter(([s, v]) => ofDiary(s, v)) : [], plain = lock ? items.filter(([s, v]) => !ofDiary(s, v)) : items;
  if (hidden.length && !keys) throw shut();
  const with_ = keys, sealed = await Promise.all(hidden.map(async ([s, v]) => { const value = copy(v); return { store: s, value, ...await locks.seal(with_, s, value) }; }));
  await write(at => { for (const [s, v] of plain) at(s).put(v); for (const { id, box } of sealed) at('sealed').put({ id, box }); });
  if (keys === with_) for (const { store, value, id } of sealed) clear.set(`${store} ${value.id}`, { store, value, id });
}
export async function remove(items) {
  const hidden = lock ? items.filter(([s, id]) => idOfDiary(s, id)) : [], plain = lock ? items.filter(([s, id]) => !idOfDiary(s, id)) : items;
  if (hidden.length && !keys) throw shut();
  const with_ = keys, names = await Promise.all(hidden.map(([s, id]) => locks.nameFor(with_, s, id)));
  await write(at => { for (const [s, id] of plain) at(s).delete(id); for (const id of names) at('sealed').delete(id); });
  for (const [s, id] of hidden) clear.delete(`${s} ${id}`);
}
const inClear = store => [...clear.values()].filter(x => x.store === store).map(x => copy(x.value));
const saved = store => done(db.transaction(store).objectStore(store).getAll());
export async function get(store, id) {
  if (!lock || !idOfDiary(store, id)) return done(db.transaction(store).objectStore(store).get(id));
  if (!keys) throw shut();
  const x = clear.get(`${store} ${id}`); return x && copy(x.value);
}
export const all = async store => [...await saved(store), ...inClear(store)];
export const draftsOf = async page =>
  (lock && dateOf(page) ? inClear('drafts').filter(d => d.scene === page) : await done(db.transaction('drafts').objectStore('drafts').index('scene').getAll(page))).sort((a, b) => b.at - a.at);

// ---- The diary's lock ----
export const hasLock = () => !!lock;
export const isShut = () => !!lock && !keys;
export const lockMade = () => lock ? lock.made : 0;
export function shutDiary() { keys = null; clear.clear(); }
// Opens the diary with the passcode or the recovery code. Says how many saved things wouldn't open (damaged
// ones stay where they are), or null when that isn't the passcode.
export async function openDiary(secret) {
  const k = await locks.unlock(lock, secret);
  return k ? openWith(k) : null;
}
async function openWith(k) {
  const all = await saved('sealed'), open = await Promise.all(all.map(x => locks.unseal(k, x)));
  clear.clear(); keys = k; let bad = 0;
  all.forEach(({ id }, i) => { if (open[i]) { const [store, value] = open[i]; clear.set(`${store} ${value.id}`, { store, value, id }); } else bad++; });
  return bad;
}
// Scrambles the whole diary and takes the readable pages away, in one go. Before anything is taken away, every
// scrambled page has to open again and say the same.
export async function turnOn(made, k) {
  const plain = []; for (const s of STORES) for (const v of await saved(s)) if (ofDiary(s, v)) plain.push([s, v]);
  const sealed = await Promise.all(plain.map(([s, v]) => locks.seal(k, s, v)));
  const back = await Promise.all(sealed.map(x => locks.unseal(k, x)));
  if (back.some((x, i) => JSON.stringify(x) !== JSON.stringify(plain[i]))) throw new Error('a page didn’t come back the same');
  await write(at => { at('lock').put(made); for (const x of sealed) at('sealed').put(x); for (const [s, v] of plain) at(s).delete(v.id); });
  lock = made; await openWith(k);
}
// Takes the lock off: every page goes back in the clear, in one go. True when it's off, false when that isn't the
// passcode, or how many pages are damaged: those stop it, because without the lock nothing could ever open them.
export async function turnOff(secret) {
  const bad = await openDiary(secret);
  if (bad === null) return false;
  if (bad) return bad;
  await write(at => { for (const { store, value } of clear.values()) at(store).put(value); at('sealed').clear(); at('lock').delete('diary'); });
  lock = null; shutDiary();
  return true;
}
const putLock = async next => { await write(at => at('lock').put(next)); lock = next; };
export async function changePasscode(secret, passcode) {
  const next = await locks.withPasscode(lock, secret, passcode);
  if (next) await putLock(next);
  return !!next;
}
// A new recovery code counts only once it's on paper: `keep` puts it in place of the old one.
export async function newCode(secret) {
  const next = await locks.withNewCode(lock, secret);
  return next && { code: next.code, keep: () => putLock({ ...lock, code: next.lock.code }) };
}
// For somebody who lost both. Deletes the locked diary, and the lock with it.
export async function deleteDiary() {
  await write(at => { at('sealed').clear(); at('lock').delete('diary'); });
  lock = null; shutDiary();
}
// The emergency copy of the page you're on, scrambled, as text (see "The emergency copy" in lock.js).
export const newPad = size => locks.newPad(keys, size);
export const copyWith = (pad, page) => pad && keys && pad.keys === keys ? locks.mixIn(pad, page) : null;
export async function openCopy(raw) { const page = await locks.unmix(keys, raw); return page && dateOf(page.id) ? page : null; }

export const newId = () => crypto.randomUUID();

// ---- The diary ----
export const pageId = date => `diary ${date}`;
const isDate = d => /^\d{4}-\d\d-\d\d$/.test(d);
export const dateOf = id => typeof id === 'string' && id.startsWith('diary ') && isDate(id.slice(6)) ? id.slice(6) : '';
// Every day with something on its page, the newest first.
export const diaryPages = async () => (await all('scenes')).filter(s => s.date && hasWords(s)).sort((a, b) => b.date.localeCompare(a.date));

// ---- The backup file ----

export async function backup() {
  const out = { app: 'writer-app', version: lock ? 2 : 1, saved: new Date().toISOString() };
  for (const s of STORES) out[s] = await saved(s);
  if (lock) { out.lock = locks.lockText(lock); out.sealed = (await saved('sealed')).map(locks.sealedText); } // still scrambled, so it doesn't matter whether the diary is open
  return JSON.stringify(out);
}
// A backup file, and its locked diary if it has one. `keys` are this browser's when it's the same lock.
export function lookIn(raw) {
  let file; try { file = JSON.parse(raw); } catch { file = null; }
  if (!file || file.app !== 'writer-app' || !Array.isArray(file.books)) throw new Error('not a backup');
  const its = file.lock ? locks.lockFrom(file.lock) : null, sealed = its ? list(file.sealed).map(locks.sealedFrom).filter(Boolean) : [];
  const bad = list(file.sealed).length - sealed.length; // nothing in the file says how to open these
  return { file, lock: its, sealed, bad, diary: sealed.length > 0 || list(file.scenes).some(s => s && s.book === 'diary'), same: !!its && !!lock && its.key === lock.key };
}
// The same file with its diary in the clear, or without any diary. Null when the passcode isn't the one.
export async function withDiary(b, secret) {
  const k = b.same && keys ? keys : await locks.unlock(b.lock, secret);
  if (!k) return null;
  const open = (await Promise.all(b.sealed.map(x => locks.unseal(k, x)))), bad = b.bad + open.filter(x => !x).length, more = s => open.filter(x => x && x[0] === s).map(x => x[1]);
  return { ...b, keys: k, bad, file: { ...b.file, scenes: [...list(b.file.scenes), ...more('scenes')], drafts: [...list(b.file.drafts), ...more('drafts')] } };
}
export const withoutDiary = b => ({ ...b, sealed: [], bad: 0, file: { ...b.file, scenes: list(b.file.scenes).filter(s => s && s.book !== 'diary') } });

const text = (v, max = 5e6) => typeof v === 'string' ? v.slice(0, max) : '';
const num = v => Number.isFinite(v) ? v : 0;
const list = v => Array.isArray(v) ? v : [];

function cleanMarks(m, length) {
  const at = v => Math.min(length, Math.max(0, Math.trunc(num(v))));
  const c = m && m.count || {};
  return {
    ghosts: list(m && m.ghosts).filter(g => g && typeof g.text === 'string').map(g => ({ pos: at(g.pos), text: g.text, ...(typeof g.look === 'string' && g.look.length === g.text.length && /^[0-3]*$/.test(g.look) ? { look: g.look } : {}) })).sort((a, b) => a.pos - b.pos),
    added: list(m && m.added).filter(Array.isArray).map(([a, b]) => [at(a), at(b)]).filter(([a, b]) => b > a).sort((a, b) => a[0] - b[0]),
    looks: cleanLooks(m && m.looks, length),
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
  let file = raw;
  if (typeof raw === 'string') try { file = JSON.parse(raw); } catch { file = null; }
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
