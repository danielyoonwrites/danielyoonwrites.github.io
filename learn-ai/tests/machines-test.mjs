// The small machines in the lessons, run without a browser, and held to what the lessons say about them.
//   node learn-ai/tests/machines-test.mjs
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { readBooks, wordCount, guess, onlyFirst, inBooks, reshape, write, cut } from '../js/machines/nextword.js';
import { readList, cutUp } from '../js/machines/pieces.js';
import { readMeanings, lean, byWords, byMeaning } from '../js/machines/meaning.js';
import { makeNet, questions, practice, practiceOne, surprise, guessLetter, invent, dice, inner } from '../js/machines/net.js';
import { FIRST } from '../data/first.js';
import { NOTES, ASKED } from '../data/notes.js';
import { LESSONS } from '../js/lessons/index.js';

const file = (name) => readFileSync(new URL(`../data/${name}`, import.meta.url));
let good = 0; const bad = [];
const same = (what, got, want) => { if (JSON.stringify(got) === JSON.stringify(want)) good++; else bad.push(`${what}\n    got  ${JSON.stringify(got)}\n    want ${JSON.stringify(want)}`); };
const yes = (what, ok) => same(what, Boolean(ok), true);
const doing = (id, kind) => LESSONS.find((l) => l.id === id).steps.map((s) => s.do).filter((d) => d?.kind === kind);

// ---- The word machine ----
const books = readBooks(file('two-books.txt').toString('utf8'));
same('the two books come to 55,734 words', wordCount(books), 55734);
const white = guess(books, ['The', 'White'], 2);
same('what the first screen shows is what the machine really says', { ...white, list: white.list.map(({ word, count, share }) => ({ word, count, share: +share.toFixed(6) })) }, FIRST);
const one = guess(onlyFirst(books), ['The', 'White'], 2);
same('in the first book, “The White” comes up 22 times, and 21 are the Rabbit', [one.total, one.list[0].word, one.list[0].count], [22, 'Rabbit', 21]);
same('after “the capital of” it has two answers, both wrong', guess(books, cut('the capital of'), 3).list.map((x) => [x.word, x.share]), [['Paris', 0.5], ['Rome', 0.5]]);
for (const line of doing('makes-things-up', 'inBook')[0].lines) same(`${line.where ? 'really in the books' : 'made up'}: ${line.text}`, inBooks(books, line.text), Boolean(line.where));
yes('turned all the way down, it always takes the likeliest word', reshape(white.list, 0).every((x, i) => x.share === (i ? 0 : 1)));
yes('at 1, the dial changes nothing', reshape(white.list, 1).every((x, i) => Math.abs(x.share - white.list[i].share) < 1e-9));
yes('turned up, the long shots get more of a chance', reshape(white.list, 2).at(-1).share > white.list.at(-1).share);
yes('words it has never seen together still get an answer, by looking back less', guess(books, ['purple', 'White'], 2).back === 1);
same('a word it has never seen gets no answer', guess(books, ['zebra'], 2).total, 0);
yes('what it writes always stops', [1, 2, 3].every((back) => write(books, ['Alice'], { back, random: dice(back) }).length <= 25));

// ---- The pieces. These numbers match OpenAI's own list, as the gpt-tokenizer package cuts it up. ----
const z = gunzipSync(file('pieces.gz')), list = readList(z.buffer.slice(z.byteOffset, z.byteOffset + z.byteLength));
const ids = (t) => cutUp(list, t).map((x) => x.id);
same('the list has 199,998 pieces', list.list.length, 199998);
same('strawberry, in a sentence, is 101830', ids('How many r’s are in strawberry?'), [5299, 1991, 428, 802, 553, 306, 101830, 30]);
same('the same question in English', ids('Where is the library?'), [11977, 382, 290, 11282, 30]);
same('the same question in Spanish', ids('¿Dónde está la biblioteca?'), [11986, 168311, 5541, 557, 94852, 30]);
same('the same question in Korean takes more', ids('도서관이 어디에 있어요?'), [5827, 4865, 15853, 2186, 154074, 3107, 60147, 7952, 30]);
same('possesses arrives as two numbers', ids('possesses').length, 2);
for (const t of ['The babysitter forgot the marshmallows again.', 'don’t  stop\n\nnow, 12345 times', 'ça va? 도서관 🙂']) {
  const bytes = cutUp(list, t).map((x) => x.key).join('');
  same(`nothing is lost when it’s cut up: ${t}`, new TextDecoder().decode(Uint8Array.from(bytes, (c) => c.charCodeAt(0))), t);
}

// ---- Meaning as numbers ----
const set = readMeanings(JSON.parse(file('meanings.json')));
yes('nurse, housekeeper and receptionist lean to “she”', ['nurse', 'housekeeper', 'receptionist'].every((w) => lean(set, w) > 0.2));
yes('engineer, captain and boss lean to “he”', ['engineer', 'captain', 'boss'].every((w) => lean(set, w) < -0.1));
yes('every word that the lesson uses is in the set', [...doing('meaning', 'leaning')[0].words, ...doing('meaning', 'near')[0].words, 'he', 'she'].every((w) => set.has(w)));

// ---- Looking things up. The note each search finds first; 0 means it finds nothing. ----
const some = readMeanings(JSON.parse(file('note-words.json')));
const found = { 'How do I get my money back when I leave?': [10, 8], 'My dog just had puppies. Is that OK?': [3, 3], 'When does the garbage go out?': [0, 4], 'My neighbor plays drums at midnight': [0, 2], 'My friend is coming for a week. Where can she park?': [6, 3], 'Can I paint my walls?': [0, 7], 'Is there a swimming pool?': [0, 6] };
same('the questions are the ones checked here', Object.keys(ASKED), Object.keys(found));
for (const [q, a] of Object.entries(ASKED)) {
  const w = byWords(NOTES, q)[0], hits = [w ? w.i + 1 : 0, byMeaning(some, NOTES, q)[0].i + 1];
  same(`what the two searches find for “${q}”`, hits, found[q]);
  yes(`there’s an answer ready for every note they find: ${q}`, a.right ? hits.filter(Boolean).every((n) => a.says[n]) : a.loose && a.honest);
}

// ---- The network ----
const towns = file('towns.txt').toString('utf8').trim().split('\n'), net = makeNet(), quiz = questions(towns, net.back);
same('it has 4,649 numbers', net.size, 4649);
yes('it starts out knowing nothing', Math.abs(surprise(net, quiz) - Math.log(27)) < 0.02);
{ // The nudge: work out the direction by hand for a few of its numbers, and compare.
  const n = makeNet({ seed: 3 }), X = Uint8Array.from([0, 19, 16, 18]), y = 9, tiny = 1e-2;
  const loss = () => -Math.log(inner.forward(n, X, 0)[y]);
  inner.forward(n, X, 0); inner.backward(n, X, 0, y, 1);
  for (const [k, i] of [['E', 192], ['A', 700], ['a', 5], ['B', 9 * 64 + 3], ['b', 9]]) {
    const was = n[k][i]; n[k][i] = was + tiny; const up = loss(); n[k][i] = was - tiny; const down = loss(); n[k][i] = was;
    yes(`the nudge points the right way (${k})`, Math.abs((up - down) / (2 * tiny) - n.grad[k][i]) < 1e-3);
  }
}
{ const n = makeNet(), r = practiceOne(n, [0, 0, 0, 19], 16); yes('one nudge makes the right letter likelier', r.after > r.before); }
for (let i = 0; i < 1500; i++) practice(net, quiz);
yes('after 1,500 rounds it’s much less surprised', surprise(net, quiz) < 2.35);
yes('it has found out how towns end', guessLetter(net, 'Mayvill')[0].letter === 'e');
yes('it can make up a name', /^[A-Z][a-z]{2,13}$/.test(invent(net, { random: dice(1) })));

// ---- What it costs, small mistakes that add up, and the planner. These files expect a browser, so give them a little of one. ----
globalThis.addEventListener ??= () => {}; globalThis.localStorage ??= { getItem: () => null, setItem() {} };
const { PRICES, costOf, dollars } = await import('../js/widgets/setup.js');
const { makePlan, planText, compared, HOME_STEP } = await import('../js/widgets/planner.js');
same('the largest model costs 80 times as much as the smallest', [PRICES.large.in / PRICES.small.in, PRICES.large.out / PRICES.small.out].map(Math.round), [80, 80]);
same('500 emails, 200 words in and 5 out', [costOf(PRICES.small, 500, 200, 5), costOf(PRICES.large, 500, 200, 5)].map(dollars), ['2 cents', '$1.35']);
same('20 steps that are each right 95% of the time', Math.round(0.95 ** 20 * 100), 36);
const some3 = (list) => list.reduce((all, x) => [...all, ...all.map((y) => [...y, x])], [[]]);
let plans = 0; const wrong = new Set();
for (const facts of ['none', 'few', 'lots', 'own', 'live']) for (const act of ['write', 'reply', 'undo', 'send']) for (const steps of ['one', 'same', 'kinds', 'parts', 'open']) for (const wrongs of ['fix', 'cost', 'hurt']) for (const who of ['me', 'known', 'any']) for (const t of some3(['strangers', 'private', 'out'])) {
  const p = makePlan({ job: 'x', facts, act, steps, wrong: wrongs, who, true: t }), text = planText(p), id = [facts, act, steps, wrongs, who, t].join(' '); plans++;
  const must = (what, ok) => { if (!ok) wrong.add(`${what}, for example: ${id}`); };
  const reply = act === 'reply' && who !== 'me', acts = act === 'undo' || act === 'send'; // an answer that goes straight to me is one that I read
  must('every part of the plan is filled in', p.name && p.shape && p.where && p.form && ['desk', 'out', 'why', 'locks', 'test', 'later'].every((k) => p[k].length) && !/undefined|null|NaN/.test(text));
  must('five to eight things to test', p.test.length >= 5 && p.test.length <= 8);
  must('no line twice', ['test', 'locks', 'desk', 'later'].every((k) => new Set(p[k]).size === p[k].length));
  must('every reason leads to a lesson', p.why.every(([, l]) => LESSONS.some((x) => x.id === l)));

  // The three warning signs, worked out here a second time, on their own.
  const strangers = t.includes('strangers') || who === 'any' || facts === 'live';
  const secret = t.includes('private') || facts === 'own';
  const out = t.includes('out') || acts || facts === 'live' || (reply && who === 'any');
  const three = strangers && secret && out, two = [strangers, secret, out].filter(Boolean).length === 2;
  must('all three signs together always get a warning, and only then', three === /Take one of the three away/.test(p.locks[0]) && three === p.three);
  must('two of them are named, with the third to stay away from', two === p.locks.some((l) => /^It has two of the three warning signs: .+, and .+\. Don’t add the third/.test(l)));
  must('it never says to stay away from a sign that it already has', !(strangers && /third: letting it read what strangers/.test(text)) && !(secret && /third: letting it see/.test(text)) && !(out && /third: letting it send/.test(text)));

  if (act === 'send' || (acts && three) || (wrongs === 'hurt' && (acts || reply))) must('it waits for a person', p.out.some((o) => o.lock));
  if (wrongs === 'hurt') must('a person decides', /person/.test(text) && !/^An agent/.test(p.name) && p.form !== 'agent');
  if (wrongs === 'hurt' && acts) must('it only suggests', p.name === 'It suggests, and a person decides');
  if (wrongs === 'hurt' && reply) must('it only drafts', p.name === 'It drafts, and a person answers');
  if (reply) must('it names a person, and gives nothing away', /someone to call/.test(text) && /Give it only what everyone who asks may see/.test(text));
  must('it says that it can only write when that’s so', !/It can only write/.test(text) || (!reply && !acts && !out));
  must('when they say it sees something private, it says that a model can run at home', t.includes('private') === /models that you can run there yourself/.test(text));
  if (steps === 'open') must('something that picks its own steps has a reason to stop', p.locks.some((l) => l.startsWith('It stops')));

  // The guess, against the plan.
  for (const guess of ['one', 'chain', 'route', 'side', 'agent']) {
    const says = compared(p, guess), hit = guess === { one: 'one', same: 'chain', kinds: 'route', parts: 'side', open: 'agent' }[steps], hurt = steps === 'open' && wrongs === 'hurt';
    must('the guess is compared', says.startsWith('You guessed “') && !/undefined/.test(says) && (hurt ? /a person decides\.$/.test(says) : hit === /The plan starts with that, too\.$/.test(says)));
  }
}
same(`the planner’s rules hold for all ${plans} ways to answer`, [...wrong].slice(0, 5), []);
same('that is five times four times five times three times three times eight', plans, 7200);
same('and its link leads to the screen about your own computer', /yourself/.test(LESSONS.find((l) => l.id === 'cost').steps[HOME_STEP() - 1].title), true);

console.log(bad.length ? `${bad.length} wrong:\n  ${bad.join('\n  ')}` : `All ${good} are right.`);
process.exit(bad.length ? 1 : 0);
