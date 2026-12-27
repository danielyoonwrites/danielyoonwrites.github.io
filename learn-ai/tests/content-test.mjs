// The words in the app: every link between lessons, words and sources works, every question is fair,
// and the writing keeps to the app's rules (SPEC.md, "The words").
//   node learn-ai/tests/content-test.mjs
import { readFileSync } from 'node:fs';
import { PARTS, LESSONS, CARDS } from '../js/lessons/index.js';
import { SOURCES } from '../js/sources.js';
import { WORDS } from '../js/glossary.js';
globalThis.addEventListener ??= () => {}; globalThis.localStorage ??= { getItem: () => null, setItem() {} };
const { WIDGETS } = await import('../js/widgets/index.js');

let good = 0; const bad = [];
const yes = (what, ok) => { if (ok) good++; else bad.push(what); };
const ids = LESSONS.map((l) => l.id), words = new Map(WORDS.map((w) => [w.term, w]));
const twice = (list) => list.filter((x, i) => list.indexOf(x) !== i);

// ---- Everything that points somewhere arrives ----
yes(`no lesson has another one’s name: ${twice(ids)}`, !twice(ids).length);
yes('the lessons are in order, part by part', LESSONS.every((l, i) => l.n === i + 1 && (!i || l.part >= LESSONS[i - 1].part)) && PARTS.every((p) => LESSONS.some((l) => l.part === p.n)));
const used = new Set();
for (const l of LESSONS) {
  yes(`${l.id}: a title, 2 to 6 screens, something to keep, more to read, sources, and extra questions`, l.title && l.steps.length >= 2 && l.steps.length <= 6 && l.keep && l.deeper?.length && l.facts?.length && l.checks?.length >= 2);
  yes(`${l.id}: something to try, and what to look for`, !l.tryit || ((l.tryit.ask || l.tryit.do) && l.tryit.look));
  yes(`${l.id}: a request that asks for the person’s own words comes with the reminder about private things`, l.tryit.own || !/\[(paste|list|describe|a job)|attached|: (\n|$)/.test(l.tryit.ask || ''));
  for (const s of l.steps) { yes(`${l.id}: every screen has something to do or to answer`, s.do || s.ask || s.say); if (s.do) yes(`${l.id}: there’s a hands-on part called ${s.do.kind}`, WIDGETS[s.do.kind]); }
  for (const f of l.facts) { used.add(f.from); yes(`${l.id}: the source ${f.from} is listed`, SOURCES[f.from]); yes(`${l.id}: “${f.claim}” has the source’s own words`, f.quote?.length > 8); }
  for (const x of l.steps.flatMap((s) => [s.do?.items, s.do?.rows].filter(Array.isArray).flat())) if (x.from && typeof x.from === 'string') { used.add(x.from); yes(`${l.id}: the source ${x.from} is listed`, SOURCES[x.from]); }
  for (const w of l.words || []) yes(`${l.id}: “${w}” is in the word list`, words.has(w));
}
const spoken = (v) => (typeof v === 'string' ? v : v && typeof v === 'object' ? Object.values(v).map(spoken).join(' ') : '');
for (const w of WORDS) {
  const l = LESSONS.find((x) => x.id === w.lesson);
  yes(`the word “${w.term}” leads to a lesson that lists it as new, and says it`, l?.words?.includes(w.term) && spoken([l.steps, l.keep, l.deeper]).toLowerCase().includes(w.term.toLowerCase()));
  yes(`the word “${w.term}” is explained in a sentence or two`, w.says.length < 220);
}
yes(`no word is listed twice: ${twice([...words.keys()])}`, words.size === WORDS.length);
yes('the word list is in order', WORDS.every((w, i) => !i || WORDS[i - 1].term.localeCompare(w.term, 'en', { sensitivity: 'base' }) <= 0));
for (const [id, s] of Object.entries(SOURCES)) yes(`the source ${id} has a title, a name, a year if it’s a study, and a safe link`, s.title && s.by && (s.year || s.kind === 'page') && s.url.startsWith('https://') && ['study', 'textbook', 'page'].includes(s.kind));
const idle = Object.keys(SOURCES).filter((id) => !used.has(id) && !/-pricing$/.test(id)); // the price table in “What it costs” uses those
yes(`every source is used by a lesson: ${idle}`, !idle.length);

// ---- The questions are fair ----
const picks = [...CARDS.map((c) => [c.id, c.options]), ...LESSONS.flatMap((l) => l.steps.filter((s) => s.do?.kind === 'pick').map((s) => [l.id, s.do.options]))];
const size = (o) => o.text.replace(/\*/g, '').length;
let longest = 0;
for (const [id, options] of picks) {
  const right = options.filter((o) => o.right), rest = options.filter((o) => !o.right);
  yes(`${id}: one right answer out of three, and a reason for each`, right.length === 1 && options.length === 3 && options.every((o) => o.text && o.because));
  if (right.length !== 1) continue;
  yes(`${id}: no two answers are the same`, !twice(options.map((o) => o.text)).length);
  const most = Math.max(...rest.map(size));
  if (size(right[0]) > most) longest++;
  yes(`${id}: the right answer isn’t given away by its length (${size(right[0])} letters against ${most})`, size(right[0]) <= most * 1.25 + 6);
}
yes(`the longest answer is the right one in ${longest} of ${picks.length} questions, which is no more than a third`, longest <= picks.length / 3);
for (const l of LESSONS) for (const s of l.steps) if (s.do?.kind === 'sort') for (const it of s.do.items) yes(`${l.id}: “${it.text}” belongs in a group that’s there`, it.because && [it.bin].flat().every((b) => s.do.bins.some((x) => x.id === b)));

// ---- The writing ----
const all = [];
const gather = (v, where, key) => {
  if (typeof v === 'function') { for (const n of [0, 1, 3, 99]) try { gather(v(n, 6), where, key); } catch { /* this one needs other numbers */ } }
  else if (typeof v === 'string') { if (!['id', 'kind', 'from', 'bin', 'url', 'quote', 'is', 'where'].includes(key)) all.push([where, v]); }
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) gather(x, where, Array.isArray(v) ? key : k);
};
for (const l of LESSONS) gather(l, l.id);
for (const w of WORDS) all.push([`the word ${w.term}`, w.says]);
const outside = (t) => t.replace(/“[^”]*”/g, '“”'); // the rules are for the app's own voice, not for what people in it say
for (const [where, t] of all) {
  yes(`${where}: curly quotes and apostrophes only: ${t}`, !/["']/.test(t));
  yes(`${where}: no dash as a pause, no arrow, no emoji: ${t}`, !/[—→←]| – |\p{Extended_Pictographic}/u.test(t));
  yes(`${where}: every lesson link got its number, and every star has its pair: ${t}`, !/\[\[|\]\]/.test(t) && (t.match(/\*/g) || []).length % 2 === 0);
  yes(`${where}: no word in all capitals that isn’t a name: ${t}`, (outside(t).match(/\b[A-Z]{3,}\b/g) || []).every((w) => ['RAG', 'MCP', 'API', 'GPT', 'LLM', 'RLHF', 'VII', 'VIII', 'FAO', 'MIT', 'OWASP'].includes(w) || t.startsWith('IMPORTANT!!!')));
}
for (const l of LESSONS) {
  for (const s of l.steps) if (s.say) { const n = s.say.join(' ').split(/\s+/).length; yes(`${l.id}: “${s.title}” is short enough for a phone (${n} words)`, n <= 70); }
  for (const t of [l.title, l.keep, ...l.deeper, ...l.steps.flatMap((s) => [s.title, ...(s.say || [])])].filter(Boolean)) yes(`${l.id}: no exclamation mark in the app’s own voice: ${t}`, !outside(t).includes('!'));
}

// ---- The page itself ----
const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
yes('hidden from search engines while Dan looks it over (delete this line when it goes on the website)', /<meta name="robots" content="noindex">/.test(page));
yes('nothing can load from anywhere else', /default-src 'none'/.test(page) && !/(src|href)="https?:/.test(page.replace(/<a [^>]*>/g, '')));

console.log(bad.length ? `${bad.length} wrong:\n  ${bad.join('\n  ')}` : `All ${good} are right: ${LESSONS.length} lessons, ${picks.length} questions, ${WORDS.length} words, ${Object.keys(SOURCES).length} sources.`);
process.exit(bad.length ? 1 : 0);
