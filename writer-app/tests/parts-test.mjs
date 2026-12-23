// Checks the parts that need no screen: marks, comparing, following a paragraph, and the backup file.
//   cd writer-app && npm install && node tests/parts-test.mjs
import { EditorState } from '@codemirror/state';
import { history, undo, redo } from '@codemirror/commands';
import { marks, marksExtension, outside } from '../src/marks.js';
import { compare, changesBetween, countWords, paragraphHistory } from '../src/words.js';
import { readBackup } from '../src/store.js';
import { KINDS, pageKind, pageName, bookName, kindOf, links } from '../src/kinds.js';
let good = 0, bad = 0;
const is = (name, got, want) => { const a = JSON.stringify(got), b = JSON.stringify(want); if (a === b) good++; else { bad++; console.log(`FAILED ${name}\n  got  ${a}\n  want ${b}`); } };

// A small writer: types, backspaces and taps around, the way the page sees it.
class Writer {
  constructor(doc = '', m) { this.state = EditorState.create({ doc, selection: { anchor: doc.length }, extensions: [history(), marksExtension(m, { on: true, fresh: true })] }); this.dispatch = t => { this.state = t.state; }; }
  do(spec) { this.state = this.state.update(spec).state; return this; }
  type(text) { for (const c of text) { const s = this.state.selection.main; this.do({ changes: { from: s.from, to: s.to, insert: c }, selection: { anchor: s.from + 1 }, userEvent: 'input.type' }); } return this; }
  back(n = 1) { while (n--) { const s = this.state.selection.main, from = s.empty ? s.from - 1 : s.from; if (from < 0) break; this.do({ changes: { from, to: s.to }, selection: { anchor: from }, userEvent: 'delete.backward' }); } return this; }
  at(a, b = a) { return this.do({ selection: { anchor: a, head: b }, userEvent: 'select' }); }
  paste(t) { const s = this.state.selection.main; return this.do({ changes: { from: s.from, to: s.to, insert: t }, selection: { anchor: s.from + t.length }, userEvent: 'input.paste' }); }
  get text() { return this.state.doc.toString(); }
  get m() { return this.state.field(marks); }
  // The page as a reader sees it, with [crossed out] words in their places.
  get page() { let out = '', at = 0; for (const g of this.m.ghosts) { out += this.text.slice(at, g.pos) + `[${g.text}]`; at = g.pos; } return out + this.text.slice(at); }
}

is('a typo in the word you’re typing leaves no mark', new Writer().type('the catt').back().page, 'the cat');
is('a whole word erased while typing it leaves no mark', new Writer().type('the dog').back(3).type('cat').page, 'the cat');
is('going back past it crosses words out', new Writer().type('the old cat').back(8).type(' dog').page, 'the[ old ] dog');
is('crossing out an old word, letter by letter', new Writer('She ran home').back(4).type('away').page, 'She ran [home]away');
is('crossing out by selecting', new Writer('She ran home').at(4, 7).type('walked').page, 'She [ran]walked home');
is('select everything and delete keeps every word', new Writer().type('One two').at(0, 7).back().page, '[One two]');
is('a second cut takes in the first one, in order', new Writer('a b c d e').at(4, 5).back().at(2, 7).back().page, 'a [b c d ]e');
is('an autocorrect just after the space leaves no mark', new Writer().type('teh ').do({ changes: { from: 0, to: 3, insert: 'the' }, userEvent: 'input.type' }).page, 'the ');
is('typing in the middle of an old word, then erasing it', new Writer('cat').type('s').back(2).page, 'ca[t]');
{ const w = new Writer('She ran home').back(4).type('away'); undo(w); undo(w); is('undo takes the marks away again', [w.text, w.m.ghosts], ['She ran home', []]); redo(w); redo(w); is('redo brings them back', w.page, 'She ran [home]away'); }
is('typed, pasted and cut words are counted apart', new Writer('old words here').type(' and then').paste(' four pasted words more').at(0, 9).back().m.count, { typed: 2, pasted: 4, cut: 2 });
is('a long piece that comes in at once isn’t typing', new Writer().do({ changes: { from: 0, insert: 'one two three four five six seven eight' }, userEvent: 'input.type' }).m.count, { typed: 0, pasted: 8, cut: 0 });
{ outside.copied = 'my own words'; const w = new Writer().paste('my own words'); outside.copied = ''; is('moving your own words isn’t pasting', w.m.count.pasted, 0); }
{ outside.recording = false; const w = new Writer().type('one two'); outside.recording = true; is('nothing is counted while the record is off', w.m.count.typed, 0); }
is('new words', new Writer('a cat').at(2).type('big ').m.added, [[2, 6]]);
is('words', [countWords('Don’t — stop. 3 times'), countWords('  '), countWords('나는 글을 쓴다')], [4, 0, 3]);

// Random writing, thousands of steps: undoing everything has to give back the first page and its marks,
// and no word may leave the page without being crossed out.
let seed = 7; const rnd = n => (seed = seed * 48271 % 2147483647) % n;
const words = ['river', 'glass', 'she', 'ran', 'the', 'a', 'door.', 'slowly', '\n', 'and'];
const some = n => Array.from({ length: n }, () => words[rnd(words.length)]).join(' ');
for (let round = 0; round < 150; round++) {
  const first = some(20), w = new Writer(first); let ok = true, cutText = 0;
  for (let i = 0; i < 40; i++) {
    const L = w.text.length, before = w.m;
    [() => w.type(some(1) + ' '), () => w.back(1 + rnd(9)), () => w.at(rnd(L + 1)), () => { const a = rnd(L + 1), b = rnd(L + 1); w.at(Math.min(a, b), Math.min(L, Math.min(a, b) + rnd(25))); }, () => w.paste(some(3)), () => undo(w), () => redo(w)][rnd(7)]();
    let last = 0; for (const g of w.m.ghosts) { if (g.pos < last || g.pos > w.text.length) ok = false; last = g.pos; }
    for (const [a, b] of w.m.added) if (a >= b || b > w.text.length) ok = false;
  }
  if (!ok) { is(`round ${round}: marks stay on the page`, false, true); break; }
  while (undo(w)); if (w.text !== first || w.m.ghosts.length || w.m.added.length) { is(`round ${round}: undoing everything`, [w.text, w.m.ghosts], [first, []]); break; }
  const w2 = new Writer(first); for (let i = 0; i < 12; i++) { const L = w2.text.length, a = rnd(L + 1); w2.at(a, Math.min(L, a + rnd(20))); w2.back(); }
  const back = w2.page.replace(/[[\]]/g, ''); if (back !== first) { is(`round ${round}: every cut word is still there`, back, first); break; }
  const b = some(rnd(60)), parts = compare(first, b), side = k => parts.filter(p => p.kind !== k).map(p => p.text).join('');
  if (side('new') !== first || side('cut') !== b) { is(`round ${round}: comparing`, [side('new'), side('cut')], [first, b]); break; }
  const s = EditorState.create({ doc: 'x' + first + 'y' }); const t = s.update({ changes: changesBetween(first, b, 1) }).state.doc.toString();
  if (t !== 'x' + b + 'y') { is(`round ${round}: bringing back`, t, 'x' + b + 'y'); break; }
  good++;
}
is('a comparison reads in words', compare('She ran to the old house.', 'She walked slowly to the house.'), [{ kind: 'same', text: 'She ' }, { kind: 'cut', text: 'ran ' }, { kind: 'new', text: 'walked slowly ' }, { kind: 'same', text: 'to the ' }, { kind: 'cut', text: 'old ' }, { kind: 'same', text: 'house.' }]);
{ const big = some(6000), t = Date.now(); compare(big, some(6000)); const ms = Date.now() - t; is('two completely different long scenes compare in under 3 seconds', ms < 3000, true); console.log(`  (6,000 words against 6,000: ${ms} ms)`); }

const p1 = 'The boat came in at dawn, empty.', p2 = 'The boat came in at dawn, and it was empty.', p3 = 'The small boat came in before dawn, and nobody was in it.';
is('a paragraph is followed back through its drafts', paragraphHistory(p3, [{ at: 1, text: `Hello there.\n${p1}` }, { at: 2, text: `${p2}\nSomething else happened that day.` }]).map(o => o.text), [p2, p1]);
is('and never mixed up with another one', paragraphHistory('A new thought about the harbor.', [{ at: 1, text: p1 }]), []);

const file = { app: 'writer-app', version: 1, books: [{ id: 'b', title: 'T', order: ['s', 'gone'], last: 's', made: 1 }], scenes: [{ id: 's', book: 'b', title: 'S', text: 'Hi', marks: { ghosts: [{ pos: 99, text: 'x' }], added: [[0, 50]], count: { typed: 1 } }, draft: 2, edited: 5 }], drafts: [{ id: 'd', scene: 's', book: 'b', at: 3, text: 'Ho', number: 1 }], days: [{ book: 'b', date: '2026-12-22', typed: 1 }] };
// What this browser would have after opening a backup.
const after = (raw, here = {}) => { const r = readBackup(JSON.stringify(raw), here), of = s => r.items.filter(i => i[0] === s).map(i => i[1]); return { ...r, books: of('books'), pages: of('scenes'), drafts: of('drafts'), days: of('days') }; };
const both = (x, y) => ({ books: [...(x.books || []), ...y.books], pages: [...(x.pages || []), ...y.pages], drafts: [...(x.drafts || []), ...y.drafts] });
{
  const r = after(file); is('a backup comes back as it was, on a new phone', [r.added, r.books[0].title, r.books[0].order, r.pages[0].id, r.drafts[0].scene, r.days[0].id], [{ novels: 1, documents: 0, days: 0 }, 'T', ['s'], 's', 's', 'b 2026-12-22']);
  is('and its marks stay on the page', r.pages[0].marks.ghosts[0].pos, 2); is('a book from the first version is a novel', kindOf(r.books[0]), 'novel');
  is('opening it again adds nothing', after(file, both({}, r)).items, []);
  const mine = both({}, r); mine.pages = [{ ...mine.pages[0], text: 'Hi there' }];
  const two = after(file, mine); is('one you’ve changed since stays, and the old one comes in beside it', [two.books[0].title, two.books[0].id === 'b', two.pages[0].id === 's', two.pages[0].text, two.books[0].order[0] === two.pages[0].id, two.books[0].last === two.pages[0].id, two.drafts[0].scene === two.pages[0].id, two.days[0].id], ['T (from a backup)', false, false, 'Hi', true, true, true, `${two.books[0].id} 2026-12-22`]);
  is('just once', after(file, both(mine, two)).items, []);
  const less = both({}, r); less.drafts = []; is('missing drafts count as a difference', after(file, less).added.novels, 1);
}
{
  const page = (id, book, more) => ({ id, book, title: '', text: '', marks: { ghosts: [], added: [], count: {} }, draft: 1, edited: 1, removed: 0, ...more });
  const kinds = { app: 'writer-app', books: [{ id: 'n', kind: 'novel', title: 'N', order: ['c'] }, { id: 'd', kind: 'document', title: '', order: ['p'] }, { id: 'e', kind: 'novel', title: ' ', order: ['x'] }], scenes: [page('c', 'n', { text: 'One' }), page('i', 'n', { kind: 'idea', text: 'What if' }), page('r', 'n', { kind: 'nonsense', text: 'Two' }), page('out', 'n', { text: 'Cut', removed: 5 }), page('p', 'd', { text: 'A letter' }), page('x', 'e')] };
  const r = after(kinds); is('novels, notes and documents keep their kinds, and an empty novel isn’t added', [r.added, r.books.map(b => [b.kind, b.order]), r.pages.map(p => [p.id, p.kind])], [{ novels: 1, documents: 1, days: 0 }, [['novel', ['c', 'r']], ['document', ['p']]], [['c', null], ['i', 'idea'], ['r', null], ['out', null], ['p', null]].map(([a, b]) => b ? [a, b] : [a, undefined])]);
  const [novel, doc] = r.books, of = id => r.pages.find(p => p.id === id);
  is('what each page is', ['c', 'i', 'p'].map(id => pageKind(of(id), id === 'p' ? doc : novel)), ['chapter', 'idea', 'document']);
  is('names, when there’s no title', [pageName(of('c'), novel), pageName(of('r'), novel), pageName(of('i'), novel), pageName(of('p'), doc), pageName(page('q', 'n', { kind: 'place' }), novel), bookName(doc)], ['Chapter 1', 'Chapter 2', 'What if', 'A letter', 'Untitled place', 'Untitled document']);
}
is('links in a page', links('See https://a.example/b_(c)?d=1, (www.b.example/x) and "http://c.example". Not a.link').map(l => l[2]), ['https://a.example/b_(c)?d=1', 'https://www.b.example/x', 'http://c.example']);
is('every kind has its words', Object.values(KINDS).every(k => k.many && k.hint && k.start), true);
// The diary in a backup: pages go back to their days, and never over other words.
const dp = (date, text, more = {}) => ({ id: `diary ${date}`, book: 'diary', date, title: '', text, marks: { ghosts: [], added: [], count: {} }, draft: 1, edited: 9, removed: 0, ...more });
const withDiary = { ...file, scenes: [...file.scenes, dp('2026-12-20', 'One'), dp('2026-12-21', 'Two'), dp('2026-13', 'Bad date'), { id: 'x', book: 'diary', text: 'No date' }], drafts: [...file.drafts, { id: 'q', scene: 'diary 2026-12-21', book: 'diary', at: 4, text: 'Tw', auto: true }, { id: 'q2', scene: 'diary 2026-12-21', book: 'diary', at: 5, text: 'Two', auto: true }] };
const read = here => { const r = readBackup(JSON.stringify(withDiary), here); return [r.added.days, r.items.filter(i => i[1].book === 'diary').map(([s, v]) => `${s}: ${v.id.startsWith('diary') ? v.id.slice(6) : v.scene.slice(6)} ${v.text}`)]; };
is('a diary comes back to an empty app', read({}), [2, ['scenes: 2026-12-20 One', 'scenes: 2026-12-21 Two', 'drafts: 2026-12-21 Tw']]);
is('a page with other words is left alone', read({ pages: [dp('2026-12-20', 'Mine'), dp('2026-12-21', 'Two')], drafts: [] }), [2, ['drafts: 2026-12-20 One', 'drafts: 2026-12-21 Tw']]);
is('and nothing comes in twice', read({ pages: [dp('2026-12-20', 'Mine'), dp('2026-12-21', 'Two')], drafts: [{ scene: 'diary 2026-12-20', text: 'One' }, { scene: 'diary 2026-12-21', text: 'Tw' }] }), [0, []]);
is('an emptied page takes its words back', read({ pages: [dp('2026-12-20', '')], drafts: [] })[1][0], 'scenes: 2026-12-20 One');
is('the diary never comes in as a book', after(withDiary).books.map(b => b.title), ['T']);
is('an empty backup', [readBackup('{"app":"writer-app","books":[null]}').items, readBackup('{"app":"writer-app","books":[]}').empty, readBackup(JSON.stringify(file)).empty], [[], true, false]);
for (const f of ['', 'hello', '{}', '[]', '{"app":"writer-app"}']) { let no = false; try { readBackup(f); } catch { no = true; } is(`not a backup: ${f}`, no, true); }
console.log(`${good} passed, ${bad} failed`); process.exit(bad ? 1 : 0);
