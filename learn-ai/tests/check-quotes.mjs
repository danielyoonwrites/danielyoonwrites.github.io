// Opens every page the lessons rest on, and checks that each quotation is really there, word for word.
// It also checks the prices in “What it costs.” Run it again whenever READ_ON in js/sources.js gets old.
//
//   node learn-ai/tests/check-quotes.mjs /some/empty/folder
//
// The folder keeps the text of each page, so a second run only opens what's missing. Use a scratch folder,
// never one in this repository: the pages belong to other people. Empty it to read everything fresh.
// Needs curl and pdftotext, which are in Claude's cloud sessions. The papers come one at a time, because
// arxiv.org asks for that, so a first run takes about four minutes.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { SOURCES } from '../js/sources.js';
import { LESSONS } from '../js/lessons/index.js';

const run = promisify(execFile), folder = process.argv[2];
if (!folder || folder.startsWith('-')) { console.log('Give a scratch folder: node learn-ai/tests/check-quotes.mjs /some/empty/folder'); process.exit(1); }
mkdirSync(folder, { recursive: true });

// ---- Everything the app says in somebody else's words ----
const claims = [];
for (const l of LESSONS) {
  for (const f of l.facts) claims.push([l.id, f.from, f.quote]);
  for (const { do: d } of l.steps) {
    if (!d) continue;
    for (const x of [d.items, d.rows].filter(Array.isArray).flat()) if (x.quote) claims.push([l.id, x.from, x.quote]);
    if (d.from) for (const t of d.turns) claims.push([l.id, d.from, t.t]);
  }
}
// Words quoted in the middle of a lesson, where there's no list of facts to look in.
const said = [['way-out', 'a-hallu', 'can drastically reduce false information'], ['thinking', 'debate-understand', 'heated debate'], ['run', 'agents', 'ground truth'],
  ['locks', 'owasp-inject', 'no reliable prevention mechanism exists today'], ['hand-over', 'jagged-abstract', 'jagged technology frontier']];
for (const [id, from, quote] of said) {
  if (!JSON.stringify(LESSONS.find((l) => l.id === id)).includes(`“${quote}`)) { console.log(`The lesson ${id} doesn't say “${quote}” any more. Change the list in this file.`); process.exit(1); }
  claims.push([id, from, quote]);
}
// What the price pages have to say for “What it costs” to be right.
const prices = [['a-pricing', /\$0\.10 \/ MTok .*\$0\.50 \/ MTok/, 'Anthropic, smallest'], ['a-pricing', /\$8 \/ MTok .*\$40 \/ MTok/, 'Anthropic, largest'],
  ['o-pricing', /Short\s+\$0\.10\s+Long\s+\S+\s+Short\s+\$0\.50/, 'OpenAI, smallest'], ['o-pricing', /Short\s+\$8\.00\s+Long\s+\S+\s+Short\s+\$40\.00/, 'OpenAI, largest'],
  ['g-pricing', /\$0\.10[\s\S]*\$0\.40/, 'Google, smallest'], ['g-pricing', /\$4\.00[\s\S]*\$20\.00/, 'Google, largest']];
const wanted = [...new Set([...claims.map((c) => c[1]), ...prices.map((p) => p[0])])];

// ---- Opening the pages ----
// Some sites have a plain-text copy of each page, and the journal's abstract comes from OpenAlex, a public index.
const address = (url) => url.replace('arxiv.org/abs/', 'arxiv.org/pdf/')
  .replace(/^(https:\/\/(?:platform|code)\.claude\.com\/docs\/.*)$/, '$1.md').replace(/^(https:\/\/ai\.google\.dev\/.*)$/, '$1.md.txt')
  .replace('https://doi.org/', 'https://api.openalex.org/works/doi:');
const words = (html) => html.replace(/<(script|style|svg|noscript)[^>]*>[\s\S]*?<\/\1>/gi, ' ').replace(/<\/?(b|i|em|strong|a|span|abbr|cite|sup|sub|code)\b[^>]*>/gi, '')
  .replace(/<[^>]+>/g, '\n').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
  .replace(/&nbsp;/g, ' ').replace(/&(l|r)squo;/g, '’').replace(/&(l|r)dquo;/g, '"').replace(/&mdash;/g, '—').replace(/&ndash;/g, '–').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
async function open(id) {
  const kept = `${folder}/${id}.txt`, raw = `${folder}/${id}.raw`;
  if (existsSync(kept)) return false;
  await run('curl', ['-sSL', '--fail', '-m', '120', '--retry', '2', '-A', 'Mozilla/5.0', '-o', raw, address(SOURCES[id].url)]);
  const start = readFileSync(raw).subarray(0, 5).toString();
  let text;
  if (start === '%PDF-') text = (await Promise.all([[], ['-layout']].map((how) => run('pdftotext', [...how, raw, '-'], { maxBuffer: 1e8 })))).map((r) => r.stdout).join('\n');
  else {
    text = readFileSync(raw, 'utf8');
    if (text.includes('"abstract_inverted_index"')) { const w = JSON.parse(text); text = `${w.title}\n${Object.entries(w.abstract_inverted_index).flatMap(([t, at]) => at.map((i) => [i, t])).sort((a, b) => a[0] - b[0]).map((x) => x[1]).join(' ')}`; }
    else if (/<html|<!doctype html/i.test(text.slice(0, 3000))) text = words(text);
  }
  writeFileSync(kept, text);
  return true;
}
const trouble = {}, missing = wanted.filter((id) => !existsSync(`${folder}/${id}.txt`));
const get = (id) => open(id).catch((e) => { trouble[id] = String(e.stderr || e.message).trim().split('\n').at(-1); });
const papers = missing.filter((id) => SOURCES[id].url.includes('arxiv.org')), pages = missing.filter((id) => !papers.includes(id));
if (missing.length) console.log(`Opening ${missing.length} pages: ${papers.length} of them from arxiv.org, one at a time.`);
await Promise.all([
  (async () => { for (const id of papers) { await get(id); await new Promise((f) => setTimeout(f, 3000)); } })(),
  ...[1, 2, 3, 4].map(async () => { while (pages.length) await get(pages.shift()); })]);

// ---- Comparing. Line breaks, split words and the shape of quotation marks don't count as differences. ----
const plain = (s) => s.replace(/-\n\s*(?=[a-z])/g, '').replace(/[’‘ʼ`´]/g, "'").replace(/[“”]/g, '"').replace(/[‐‑–—−]/g, '-').replace(/\u00a0/g, ' ')
  .replace(/ﬁ/g, 'fi').replace(/ﬂ/g, 'fl').replace(/ﬀ/g, 'ff').replace(/ﬃ/g, 'ffi').replace(/\s+/g, ' ').replace(/\s*-\s*/g, '-').replace(/\s+([,.;:!?)])/g, '$1').toLowerCase();
const texts = {}, text = (id) => (texts[id] ??= existsSync(`${folder}/${id}.txt`) ? plain(readFileSync(`${folder}/${id}.txt`, 'utf8')) : '');
let good = 0, bad = 0;
for (const [where, id, quote] of claims) {
  const t = text(id), q = plain(quote);
  if (t.includes(q)) { good++; continue; }
  bad++;
  if (!t) { console.log(`NOT OPENED  ${where}: ${id} (${trouble[id] || 'the page was empty'})`); continue; }
  const w = q.split(' '); let k = w.length; while (k && !t.includes(w.slice(0, k).join(' '))) k--;
  const at = k ? t.indexOf(w.slice(0, k).join(' ')) : 0;
  console.log(`NOT THERE   ${where}: ${id}\n   the app says: ${quote}\n   the page says: ${k ? t.slice(at, at + q.length + 60) : '(nothing like it)'}`);
}
for (const [id, look, name] of prices) { if (existsSync(`${folder}/${id}.txt`) && look.test(readFileSync(`${folder}/${id}.txt`, 'utf8'))) good++; else { bad++; console.log(`PRICE       ${name}: the page doesn't show it any more. See PRICES in js/widgets/setup.js.`); } }
console.log(bad ? `${bad} need a look, ${good} are right.` : `All ${good} are right: ${claims.length} quotations and ${prices.length} prices, in ${wanted.length} pages.`);
process.exit(bad ? 1 : 0);
