// Checks the parts that need no screen: marks, comparing, following a paragraph, and the backup file.
//   cd writer-app && npm install && node tests/parts-test.mjs
import { EditorState } from '@codemirror/state';
import { history, undo, redo } from '@codemirror/commands';
import { marks, marksExtension, outside, putBack, toKeep } from '../src/marks.js';
import * as looks from '../src/looks.js';
import { toggle, isOn, list, inList, sceneBreak, remember, ITALIC, BOLD } from '../src/format.js';
import { compare, changesBetween, countWords, paragraphHistory } from '../src/words.js';
import { readBackup, lookIn, withDiary, withoutDiary } from '../src/store.js';
import * as locks from '../src/lock.js';
import { KINDS, pageKind, pageName, bookName, kindOf, links } from '../src/kinds.js';
let good = 0, bad = 0;
const is = (name, got, want) => { const a = JSON.stringify(got), b = JSON.stringify(want); if (a === b) good++; else { bad++; console.log(`FAILED ${name}\n  got  ${a}\n  want ${b}`); } };

// A small writer: types, backspaces and taps around, the way the page sees it.
class Writer {
  constructor(doc = '', m) { this.state = EditorState.create({ doc, selection: { anchor: doc.length }, extensions: [history(), marksExtension(m, { on: true, fresh: true })] }); this.dispatch = t => { this.state = (t.state ? t : this.state.update(t)).state; }; }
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

is('Backspace crosses out at once, letter by letter', [1, 2, 3, 4].map(n => new Writer().type('I went home').back(n).page), ['I went hom[e]', 'I went ho[me]', 'I went h[ome]', 'I went [home]']);
is('even the first word on the page', new Writer().type('Hello').back(5).page, '[Hello]');
is('a slip goes away when the word is finished', [new Writer().type('the hoem').back(2).type('me').page, new Writer().type('the hoem').back(2).type('me ').page, new Writer().type('the catt').back().type('.').page], ['the ho[em]me', 'the home ', 'the cat.']);
is('even one it took more letters to fix', [new Writer().type('the abaord').back(4).type('oard ').page, new Writer().type('we wlaked').back(5).type('alked.').page], ['the aboard ', 'we walked.']);
is('so does one wrong first letter', [new Writer().type('the j').back().type('home').page, new Writer().type('the j').back().type('home ').page], ['the [j]home', 'the home ']);
is('a whole word stays', [new Writer().type('the dog').back(3).type('cat sat ').page, new Writer().type('go to').back(2).type('in there ').page, new Writer().type('go to').back(2).type(', ').page, new Writer().type('go to ').back(4).type(' in ').page], ['the [dog]cat sat ', 'go [to]in there ', 'go [to], ', 'go[ to ] in ']);
is('and so does a big change inside a word', [new Writer().type('so happy').back(4).type('ungry ').page, new Writer().type('the understanding').back(8).type('ground ').page, new Writer().type('the cat').back(3).type('car ').page], ['so h[appy]ungry ', 'the under[standing]ground ', 'the [cat]car ']);
is('words crossed out one after another stay apart', [new Writer().type('the dog').back(3).type('cat').back(3).type('fox ').m.ghosts.map(g => g.text), new Writer().type('the dog').back(3).type('cat').back(7).m.ghosts.map(g => g.text)], [['dog', 'cat'], ['the dog', 'cat']]);
is('a space typed twice and taken back leaves nothing', new Writer().type('the ').back().type(' dog ').m.ghosts, []);
is('going back over several words', new Writer().type('the old cat').back(8).type(' dog').page, 'the[ old cat] dog');
is('the Delete key crosses out what’s ahead', (() => { const w = new Writer('She ran home').at(4); for (let i = 0; i < 3; i++) w.do({ changes: { from: 4, to: 5 }, userEvent: 'delete.forward' }); return w.page; })(), 'She [ran] home');
is('a keyboard’s own correction leaves no mark', [new Writer().type('helllo').do({ changes: { from: 2, to: 3 }, userEvent: 'input.type' }).page, new Writer().type('teh').do({ changes: { from: 1, to: 3, insert: 'he' }, userEvent: 'input.type' }).page], ['hello', 'the']);
{ const said = (...all) => { const w = new Writer('Dear you, '); let was = ''; for (const t of all) { w.do({ changes: { from: 10, to: 10 + was.length, insert: t }, selection: { anchor: 10 + t.length }, userEvent: 'input.type.compose' }); was = t; } return w; }, cut = (from, to) => w => w.do({ changes: { from, to }, selection: { anchor: from }, userEvent: 'input.type.compose' }).page;
  is('nor does a keyboard that guesses again while you glide or dictate', [said('hello', 'held', 'help').page, said('I want', 'I went', 'I went home').page, cut(11, 15)(said('hello'))], ['Dear you, help', 'Dear you, I went home', 'Dear you, h']);
  is('but a whole word it takes away at once is crossed out', cut(10, 15)(said('hello')), 'Dear you, [hello]'); }
{ const w = new Writer().type('나는 '), swap = (a, b) => w.do({ changes: { from: 3, to: 3 + a.length, insert: b }, selection: { anchor: 3 + b.length }, userEvent: 'input.type' }); for (const [a, b] of [['', 'ㅎ'], ['ㅎ', '하'], ['하', '한'], ['한', '하'], ['하', 'ㅎ'], ['ㅎ', '']]) swap(a, b); is('a Korean syllable taken apart is crossed out whole', w.page, '나는 [한]'); }
is('crossing out an old word, letter by letter', new Writer('She ran home').back(4).type('away').page, 'She ran [home]away');
is('crossing out by selecting', new Writer('She ran home').at(4, 7).type('walked').page, 'She [ran]walked home');
is('select everything and delete keeps every word', new Writer().type('One two').at(0, 7).back().page, '[One two]');
is('a second cut takes in the first one, in order', new Writer('a b c d e').at(4, 5).back().at(2, 7).back().page, 'a [b c d ]e');
is('an autocorrect just after the space leaves no mark', new Writer().type('teh ').do({ changes: { from: 0, to: 3, insert: 'the' }, userEvent: 'input.type' }).page, 'the ');
is('typing at the end of an old word, then erasing into it', new Writer('cat').type('s').back(2).page, 'ca[ts]');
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
  // Typing and taking back whole words, in any order: every one of them is still on the page.
  { const w3 = new Writer(), all = []; let here = []; for (let i = 0; i < 30; i++) { if (here.length && rnd(3) === 0) { const n = 1 + rnd(Math.min(4, here.length)); w3.back(here.splice(-n).join('').length); } else { const t = ['river', 'glass', 'she', 'ran', 'to', 'door', '강물'][rnd(7)] + ' '; w3.type(t); here.push(t); all.push(t.trim()); } }
    const left = w3.page.split(/[\s[\]]+/).filter(Boolean); if (left.sort().join() !== all.sort().join() || w3.text !== here.join('')) { is(`round ${round}: every word taken back is still there`, left, all); break; } }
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
const alsoDiary = { ...file, scenes: [...file.scenes, dp('2026-12-20', 'One'), dp('2026-12-21', 'Two'), dp('2026-13', 'Bad date'), { id: 'x', book: 'diary', text: 'No date' }], drafts: [...file.drafts, { id: 'q', scene: 'diary 2026-12-21', book: 'diary', at: 4, text: 'Tw', auto: true }, { id: 'q2', scene: 'diary 2026-12-21', book: 'diary', at: 5, text: 'Two', auto: true }] };
const read = here => { const r = readBackup(JSON.stringify(alsoDiary), here); return [r.added.days, r.items.filter(i => i[1].book === 'diary').map(([s, v]) => `${s}: ${v.id.startsWith('diary') ? v.id.slice(6) : v.scene.slice(6)} ${v.text}`)]; };
is('a diary comes back to an empty app', read({}), [2, ['scenes: 2026-12-20 One', 'scenes: 2026-12-21 Two', 'drafts: 2026-12-21 Tw']]);
is('a page with other words is left alone', read({ pages: [dp('2026-12-20', 'Mine'), dp('2026-12-21', 'Two')], drafts: [] }), [2, ['drafts: 2026-12-20 One', 'drafts: 2026-12-21 Tw']]);
is('and nothing comes in twice', read({ pages: [dp('2026-12-20', 'Mine'), dp('2026-12-21', 'Two')], drafts: [{ scene: 'diary 2026-12-20', text: 'One' }, { scene: 'diary 2026-12-21', text: 'Tw' }] }), [0, []]);
is('an emptied page takes its words back', read({ pages: [dp('2026-12-20', '')], drafts: [] })[1][0], 'scenes: 2026-12-20 One');
is('the diary never comes in as a book', after(alsoDiary).books.map(b => b.title), ['T']);
is('an empty backup', [readBackup('{"app":"writer-app","books":[null]}').items, readBackup('{"app":"writer-app","books":[]}').empty, readBackup(JSON.stringify(file)).empty], [[], true, false]);
for (const f of ['', 'hello', '{}', '[]', '{"app":"writer-app"}']) { let no = false; try { readBackup(f); } catch { no = true; } is(`not a backup: ${f}`, no, true); }
// The diary's lock: what opens it, what doesn't, and what a scrambled page gives away.
{
  const { lock, keys, code } = await locks.newLock('River stone  Lamp'), opens = async (l, x) => !!await locks.unlock(l, x), shown = locks.showCode(code);
  is('the passcode opens it, whatever the capitals and spaces', await Promise.all(['river stone lamp', ' RIVER stone lamp ', 'River\u00a0stone lamp'].map(x => opens(lock, x))), [true, true, true]);
  is('nothing close to it does', await Promise.all(['river stone lam', 'riverstonelamp', 'river stone lamps', '', ' '].map(x => opens(lock, x))), [false, false, false, false, false]);
  is('the code: four groups of four, with no letters that look like others', /^[0-9A-HJKMNP-TV-Z]{4}( [0-9A-HJKMNP-TV-Z]{4}){3}$/.test(shown), true);
  is('the code opens it, however it’s written', await Promise.all([shown, code.toLowerCase(), shown.replace(/ /g, '-'), code.replace(/0/g, 'O').replace(/1/g, 'l')].map(x => opens(lock, x))), [true, true, true, true]);
  is('a code with one wrong letter doesn’t', await opens(lock, (code[0] === '7' ? '8' : '7') + code.slice(1)), false);
  const made = await Promise.all(Array.from({ length: 6 }, () => locks.newLock('river stone lamp'))); is('no two locks are alike, even with the same passcode', new Set(made.flatMap(m => [m.code, m.lock.key, ...['passcode', 'code'].flatMap(w => [m.lock[w].salt, m.lock[w].iv, m.lock[w].box].map(String))])).size, 48);
  is('a new passcode: the old one stops, the code still works', await (async () => { const l = await locks.withPasscode(lock, 'river stone lamp', 'paper boat noon'); return [await opens(l, 'paper boat noon'), await opens(l, 'river stone lamp'), await opens(l, code)]; })(), [true, false, true]);
  is('a new code: the old one stops, the passcode still works', await (async () => { const l = await locks.withNewCode(lock, 'river stone lamp'); return [await opens(l.lock, l.code), await opens(l.lock, code), await opens(l.lock, 'river stone lamp')]; })(), [true, false, true]);
  is('neither can be changed without one that works', [await locks.withPasscode(lock, 'nope', 'paper boat noon'), await locks.withNewCode(lock, 'nope')], [null, null]);
  is('the browser won’t give the keys away', await Promise.all([keys.words, keys.names].map(k => crypto.subtle.exportKey('raw', k).then(() => 'gave it', () => 'no'))), ['no', 'no']);
  is('what’s too easy to guess', ['short', '12345678901', '1234 5678 90', 'aaaaaaaaaa', 'Password123', 'iloveyou!', 'river stone lamp', '강과 돌과 등불입니다'].map(x => !!locks.weak(x)), [true, true, true, true, true, true, false, false]);

  const v = { id: 'diary 2026-12-23', book: 'diary', date: '2026-12-23', text: 'Marigold. 비가 왔다. 🌧 “hard”\n\nend', marks: { ghosts: [{ pos: 2, text: 'crossed' }], added: [], count: { typed: 3 } }, edited: 5 };
  const one = await locks.seal(keys, 'scenes', v), two = await locks.seal(keys, 'scenes', v), raw = Buffer.from(one.box);
  is('a page comes back exactly', await locks.unseal(keys, one), ['scenes', v]);
  is('scrambled, no word or date shows', ['Marigold', 'crossed', '2026', 'diary', 'scenes'].filter(w => raw.includes(w) || one.id.includes(w)), []);
  is('the same page twice looks different, in the same place', [one.id === two.id, Buffer.from(two.box).equals(raw)], [true, false]);
  const other = await locks.seal(keys, 'scenes', { ...v, id: 'diary 2026-12-22' }), bent = Uint8Array.from(one.box); bent[40] ^= 1;
  is('a changed page, two pages swapped, and another lock’s page don’t open', [await locks.unseal(keys, { id: one.id, box: bent }), await locks.unseal(keys, { id: other.id, box: one.box }), await locks.unseal(made[0].keys, one), await locks.unseal(keys, { id: one.id, box: new Uint8Array(3) })], [null, null, null, null]);

  // The emergency copy: mixed with a pad on the spot, opened with the key.
  const pad = await locks.newPad(keys, 4000), copy = locks.mixIn(pad, v); is('the emergency copy comes back exactly, and shows nothing', [await locks.unmix(keys, copy), /Marigold|2026/.test(copy + Buffer.from(JSON.parse(copy).box, 'base64'))], [v, false]);
  is('another lock can’t open it, and a pad that’s too small says so', [await locks.unmix(made[1].keys, copy), locks.mixIn(await locks.newPad(keys, 20), v)], [null, null]);

  // In a backup file.
  const draft = { id: 'q9', scene: 'diary 2026-12-23', book: 'diary', at: 3, text: 'Mari', auto: true };
  const raw2 = JSON.stringify({ ...file, version: 2, lock: locks.lockText(lock), sealed: [one, await locks.seal(keys, 'drafts', draft)].map(locks.sealedText) }), b = lookIn(raw2);
  is('a locked diary in a file', [b.sealed.length, b.diary, b.same, /Marigold|2026-12-23/.test(raw2)], [2, true, false, false]);
  is('the wrong passcode doesn’t open the file', await withDiary(b, 'nope'), null);
  const got = x => { const r = readBackup(x.file); return [r.added, r.items.filter(i => i[1].book === 'diary').map(i => i[1].text.slice(0, 8))]; };
  is('the passcode does, and so does the code', [got(await withDiary(b, 'River Stone Lamp')), got(await withDiary(b, shown))], Array(2).fill([{ novels: 1, documents: 0, days: 1 }, ['Marigold', 'Mari']]));
  is('or the diary stays out, and the rest comes', got(withoutDiary(b)), [{ novels: 1, documents: 0, days: 0 }, []]);
  is('a page nothing can open is counted', (await withDiary(lookIn(JSON.stringify({ ...file, lock: locks.lockText(lock), sealed: [locks.sealedText(one), { id: 'x', box: 'AAAA' }, { id: 'y' }] })), code)).bad, 2);
  is('a file whose lock is broken', (x => [x.sealed.length, x.bad])(lookIn(JSON.stringify({ ...file, lock: { passcode: 'x' }, sealed: [locks.sealedText(one)] }))), [0, 1]);
}
// Italic and bold, a list and a scene break.
{
  const { lookAt, layOver, turn, cutOut, toLetters, fromLetters, cleanLooks, withStars } = looks;
  // The list of looks against the slow, plain way: one number for each letter.
  let seed = 3; const r = n => (seed = seed * 48271 % 2147483647) % n, N = 30;
  for (let round = 0; round < 1500; round++) {
    let l = [], plain = '0'.repeat(N), ok = true;
    for (let i = 0; i < 12 && ok; i++) {
      let a = r(N + 1), b = r(N + 1); if (a > b) [a, b] = [b, a]; const look = r(4), bit = 1 + r(2), on = !!r(2);
      if (r(2)) { l = layOver(l, a, b, [[0, b - a, look]]); plain = plain.slice(0, a) + String(look).repeat(b - a) + plain.slice(b); }
      else { l = turn(l, a, b, bit, on); plain = plain.slice(0, a) + [...plain.slice(a, b)].map(x => (on ? x | bit : x & ~bit)).join('') + plain.slice(b); }
      const c = r(N - (b - a) + 1);
      ok = toLetters(l, 0, N) === plain && [...plain].every((x, j) => lookAt(l, j) === +x) && JSON.stringify(fromLetters(plain)) === JSON.stringify(l) && JSON.stringify(cleanLooks(l, N)) === JSON.stringify(l)
        && toLetters(layOver(l, c, c + b - a, cutOut(l, a, b)), 0, N) === plain.slice(0, c) + plain.slice(a, b) + plain.slice(c + b - a);
    }
    if (!ok) { is(`looks, round ${round}`, l, plain); break; }
    good++;
  }
  is('looks from a broken file', [cleanLooks('x', 9), cleanLooks([null, [0, 9, 7], [5, 2, 1], ['a', 3, 2], [2, 99, 1]], 10)], [[], [[0, 3, 2], [3, 10, 1]]]);
  is('a text file gets stars, and never across paragraphs or around spaces', withStars('She never said it. \nNo.', [[4, 9, 1], [15, 23, 2]]), 'She *never* said **it.** \n**No.**');

  // <i word>, <b word> and <ib word>, with [crossed out] words.
  const show = (text, l) => looks.pieces(text, l).map(([t, k]) => (k ? `<${['', 'i', 'b', 'ib'][k]} ${t}>` : t)).join('');
  const reads = w => { let out = '', at = 0; const upTo = pos => { out += show(w.text.slice(at, pos), cutOut(w.m.looks, at, pos)); at = pos; }; for (const g of w.m.ghosts) { upTo(g.pos); out += `[${show(g.text, fromLetters(g.look || ''))}]`; } upTo(w.text.length); return out; };
  const pen = (w, ...bits) => { for (const b of bits) toggle(w, b); return w; }, W = (...x) => new Writer(...x);
  is('the pen', reads(pen(pen(W().type('I did '), ITALIC).type('not'), ITALIC).type(' go')), 'I did <i not> go');
  is('both at once, and one of them off', reads(pen(pen(W(), ITALIC, BOLD).type('so '), BOLD).type('very')), '<ib so ><i very>');
  is('picked words, and off again', [reads(pen(W('I did not go').at(6, 9), BOLD)), reads(pen(W('I did not go').at(6, 9), BOLD, BOLD))], ['I did <b not> go', 'I did not go']);
  is('the word the cursor is in', [reads(pen(W('I didn’t go').at(4), ITALIC)), isOn(pen(W('I didn’t go').at(4), ITALIC).state, ITALIC)], ['I <i didn’t> go', true]);
  is('partly italic turns all italic first', reads(pen(pen(W('one two').at(0, 3), ITALIC).at(0, 7), ITALIC)), '<i one two>');
  is('tapping somewhere else puts the pen down', reads(pen(W('one two').at(3), BOLD).at(7).at(3).type('s')), 'ones two');
  is('typing inside italic words is italic, and so is going on after them', [reads(pen(W('one two').at(0, 3), ITALIC).at(1).type('x')), reads(pen(W('one two').at(0, 3), ITALIC).at(3).type('x')), reads(pen(W('one two').at(4, 7), ITALIC).at(4).type('x'))], ['<i oxne> two', '<i onex> two', 'one x<i two>']);
  is('a keyboard that sends the whole word again changes only its new letters', reads(pen(W('I did ').type('n'), ITALIC).type('ev').do({ changes: { from: 6, to: 9, insert: 'never' }, selection: { anchor: 11 }, userEvent: 'input.type.compose' })), 'I did n<i ever>');
  is('crossed out, words keep their look', reads(pen(W('I did not go').at(6, 9), ITALIC).at(12).back(9)), 'I d[id <i not> go]');
  { const w = pen(W('I did not go').at(6, 9), ITALIC).at(10).back(7); putBack(w, 0); is('and have it when they’re put back', reads(w), 'I did <i not> go'); undo(w); is('undone', reads(w), 'I d[id <i not> ]go'); }
  { const w = pen(W('one two three').at(4, 7), BOLD).at(0, 7); remember(w.state); w.at(13).paste('one two'); is('a paste of your own words looks the same', reads(w), 'one <b two> threeone <b two>'); w.paste('zzz'); is('and other words look like the ones before them', reads(w), 'one <b two> threeone <b twozzz>'); outside.copied = ''; outside.looks = []; }
  { const w = pen(W('one two').at(0, 3), ITALIC); undo(w); const a = reads(w); redo(w); is('undo and redo', [a, reads(w)], ['one two', '<i one> two']); }
  { const w = W('eggs\nmilk').at(0, 9); list(w); const a = w.page; const on = inList(w.state); list(w); is('a list, on and off, leaves no marks', [a, on, w.page, w.m.count], ['- eggs\n- milk', true, 'eggs\nmilk', { typed: 0, pasted: 0, cut: 0 }]); }
  is('scene breaks', [[W('One.'), 4], [W('One. Two.'), 4], [W('One.\nTwo.'), 4], [W('One.\n'), 5], [W('One.\n#\n'), 7], [W('One.'), 0], [W(''), 0]].map(([w, at]) => { w.at(at); sceneBreak(w); w.type('X'); return w.page; }), ['One.\n#\nX', 'One.\n#\nXTwo.', 'One.\n#\nXTwo.', 'One.\n#\nX', 'One.\n#\nX', '#\nXOne.', '#\nX']);
  is('after an italic sentence, a scene break is plain, and so is what comes next', (w => { sceneBreak(w); return reads(w.type('X')); })(pen(W(), ITALIC).type('Go.')), '<i Go.>\n#\nX');
  is('saved and opened again', (w => reads(W(w.text, JSON.parse(JSON.stringify(toKeep(w.m))))))(pen(W('I did not go').at(6, 9), ITALIC).at(12).back(4)), 'I did <i no>[<i t> go]');

  // A lot of random writing: nothing crossed out may change its words or its look, and undo and redo go all the way.
  for (let round = 0; round < 150; round++) {
    const w = W('The boat came in at dawn.\n- rope\nEmpty.'), first = reads(w); let ok = true, why = '';
    for (let i = 0; i < 40 && ok; i++) {
      const n = w.text.length, what = r(9), a = r(n + 1), b = Math.min(n, a + r(6));
      if (what < 3) w.type(['so ', 'x', '\n', 'boats.'][r(4)]); else if (what === 3) w.at(a, b); else if (what === 4) pen(w, 1 + r(2)); else if (what === 5) list(w); else if (what === 6) sceneBreak(w); else if (what === 7 && w.m.ghosts.length) putBack(w, r(w.m.ghosts.length));
      else { w.at(a); const was = reads(w).replace(/[[\]]/g, '').replace(/>(<i?b? )/g, '>$1'), flat = x => { let t = ''; let at = 0; for (const g of x.m.ghosts) { t += toLetters(x.m.looks, at, g.pos) + (g.look || '0'.repeat(g.text.length)); at = g.pos; } return t + toLetters(x.m.looks, at, x.text.length); }, before = [w.page.replace(/[[\]]/g, ''), flat(w)]; w.back(1 + r(4)); const now = [w.page.replace(/[[\]]/g, ''), flat(w)]; if (JSON.stringify(now) !== JSON.stringify(before)) { ok = false; why = `${JSON.stringify(before)} → ${JSON.stringify(now)}`; } }
      const m = w.m, len = w.text.length; if (!m.ghosts.every(g => !g.look || g.look.length === g.text.length) || !m.looks.every(([x, y, k], j) => x < y && y <= len && k && (!j || m.looks[j - 1][1] <= x))) { ok = false; why = JSON.stringify(m); }
    }
    const last = reads(w); let times = 0; while (undo(w)) times++; const back = reads(w); while (redo(w)) times--; if (back !== first) { ok = false; why = `undo: ${back}`; } else if (reads(w) !== last || times) { ok = false; why = `redo: ${reads(w)} | ${last}`; }
    if (!ok) { is(`random writing, round ${round}`, why, ''); break; }
    good++;
  }
}
console.log(`${good} passed, ${bad} failed`); process.exit(bad ? 1 : 0);
