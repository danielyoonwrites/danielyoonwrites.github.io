// Downloads the text of every source the trainer quotes, so check-trainer.mjs can compare them again.
//
//   node project-planner/tests/get-sources.mjs FOLDER
//
// It needs curl, pdftotext and python3 (all of them are in Claude's cloud sessions), and a network that allows
// these sites. The texts belong to their owners, so they stay out of this repository: use a temporary folder.
// Six download at a time. NASA's schedule handbook is 27 MB, so that one takes the longest.

import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdirSync, writeFileSync, readFileSync, existsSync, statSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { SOURCES } from '../js/sources.js';

const folder = process.argv[2];
if (!folder) { console.log('Give a folder to put the texts in.'); process.exit(1); }
mkdirSync(folder, { recursive: true });

// NASA's page about the WBS handbook has no text in it. The handbook is the Word file behind it (no page numbers then).
const ELSEWHERE = { wbs: 'https://ntrs.nasa.gov/api/citations/20210023927/downloads/WBS_Handbook.docx' };

// Word and Excel files are zip files with XML inside. This only reads the XML; it runs nothing.
const OFFICE = `
import sys,zipfile,re,html
z=zipfile.ZipFile(sys.argv[1]); names=z.namelist()
strip=lambda x: html.unescape(re.sub(r'<[^>]+>','',x))
if 'word/document.xml' in names:
    x=z.read('word/document.xml').decode('utf8','replace')
    print(strip(re.sub(r'</w:tc>',' | ',re.sub(r'</w:p>','\\n',x))))
else:
    x=z.read('xl/sharedStrings.xml').decode('utf8','replace')
    print('\\n'.join(strip(m) for m in re.findall(r'<si>(.*?)</si>',x,re.S)))
`;
const entities = { amp: '&', lt: '<', gt: '>', quot: '"', apos: '\'', nbsp: ' ', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', ndash: '–', mdash: '—', hellip: '…' };
const fromHtml = s => s.replace(/<(script|style|head|nav|svg)[^>]*>[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, m => /^<\/?(b|i|em|strong|a|span|abbr|cite|sup|sub)\b/i.test(m) ? '' : ' ')
  .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d)).replace(/&(\w+);/g, (m, n) => entities[n] ?? m);
const run = async (program, args) => (await promisify(execFile)(program, args, { encoding: 'utf8', maxBuffer: 1 << 28 })).stdout;

let failed = 0;
async function fetchOne([id, source]) {
  const out = join(folder, `${id}.txt`), raw = join(folder, `${id}.download`);
  if (existsSync(out) && statSync(out).size > 500) return console.log(`have it   ${id}`);
  try {
    let text;
    if (source.url.startsWith('https://doi.org/')) {
      // Only the abstract, from OpenAlex, which lists it word by word with each word's place.
      const work = JSON.parse(await run('curl', ['-sSf', '-L', '-m', '60', `https://api.openalex.org/works/${source.url}`]));
      const place = []; for (const [word, spots] of Object.entries(work.abstract_inverted_index || {})) for (const i of spots) place[i] = word;
      text = `${work.title}\n${place.join(' ')}`;
    } else {
      const url = ELSEWHERE[id] || source.url;
      await run('curl', ['-sSf', '-L', '-m', '300', '-o', raw, url]);
      if (source.pdf) text = await run('pdftotext', ['-layout', raw, '-']);
      else if (/\.(docx|xlsx)$/.test(url)) text = await run('python3', ['-I', '-c', OFFICE, raw]);
      else text = fromHtml(readFileSync(raw, 'utf8'));
    }
    writeFileSync(out, text); console.log(`${String(text.split(/\s+/).length).padStart(7)} words  ${id}`);
  } catch (e) { failed++; console.log(`FAILED    ${id}  ${String(e.stderr || e.message).trim().split('\n').pop()}`); }
  rmSync(raw, { force: true });
}
const queue = Object.entries(SOURCES);
await Promise.all(Array.from({ length: 6 }, async () => { while (queue.length) await fetchOne(queue.shift()); }));
console.log(failed ? `\n${failed} could not be downloaded.` : '\nAll there.');
process.exitCode = failed ? 1 : 0;
