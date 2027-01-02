// Raises every ?v= number in the app by one, so phones load the new files instead of the ones they kept.
//
//   node learn-ai/tests/new-version.mjs           raise the number
//   node learn-ai/tests/new-version.mjs --check   only check that every number is the same
//
// They all have to match: the scripts name each other with their number, and two numbers for one file
// would load it twice.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const under = (dir) => readdirSync(root + dir, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? under(`${dir}/${f.name}`) : f.name.endsWith('.js') ? [`${dir}/${f.name}`] : []));
const files = ['index.html', 'style.css', ...under('js'), ...under('data')];
const text = Object.fromEntries(files.map((f) => [f, readFileSync(root + f, 'utf8')]));
const found = files.flatMap((f) => [...text[f].matchAll(/\?v=(\d+)/g)].map((m) => [f, +m[1]]));
const numbers = [...new Set(found.map(([, n]) => n))], top = Math.max(...numbers);
// Anything of the app's own that gets loaded needs a number: scripts, the style sheet, the typeface.
const loads = [/(?:from|import) '(\.{1,2}\/[^']+)'/g, /(?:src|href)="((?!#|https:|icon\.svg)[^"]+)"/g, /url\(["']?((?!#)[^"')]+)/g];
const bare = files.flatMap((f) => loads.flatMap((how) => [...text[f].matchAll(how)]).filter((m) => !/\?v=\d+$/.test(m[1])).map((m) => `${f} loads ${m[1]}`));

if (process.argv.includes('--check')) {
  if (numbers.length > 1) console.log('The numbers differ:', found.filter(([, n]) => n !== top).map(([f, n]) => `${f} has ${n}, not ${top}`).join('; '));
  if (bare.length) console.log('No number:', bare.join('; '));
  if (numbers.length === 1 && !bare.length) console.log(`Every file is at ?v=${top}: ${found.length} places in ${files.length} files.`);
  process.exit(numbers.length === 1 && !bare.length ? 0 : 1);
}
for (const f of files) { const next = text[f].replace(/\?v=\d+/g, `?v=${top + 1}`); if (next !== text[f]) writeFileSync(root + f, next); }
console.log(`Now at ?v=${top + 1}.`);
