// Raises every ?v= number in the app by one, so phones load the new files instead of the ones they kept.
//
//   node project-planner/tests/new-version.mjs           raise the number
//   node project-planner/tests/new-version.mjs --check   only check that every number is the same
//
// They all have to match: the scripts name each other with their number, and two numbers for one file
// would load it twice.

import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const files = ['index.html', ...readdirSync(`${root}js`).filter(f => f.endsWith('.js')).map(f => `js/${f}`)];
const found = files.flatMap(f => [...readFileSync(root + f, 'utf8').matchAll(/\?v=(\d+)/g)].map(m => [f, +m[1]]));
const numbers = [...new Set(found.map(([, n]) => n))], top = Math.max(...numbers);
// Every import of one of the app's own files needs a number.
const bare = files.flatMap(f => [...readFileSync(root + f, 'utf8').matchAll(/(?:from|import) '(\.\/[^'?]+)'/g)].map(m => `${f} → ${m[1]}`));

if (process.argv.includes('--check')) {
  if (numbers.length > 1) console.log('The numbers differ:', found.filter(([, n]) => n !== top).map(([f, n]) => `${f} has ${n}, not ${top}`).join('; '));
  if (bare.length) console.log('No number:', bare.join('; '));
  if (numbers.length === 1 && !bare.length) console.log(`Every file is at ?v=${top}.`);
  process.exit(numbers.length === 1 && !bare.length ? 0 : 1);
}
for (const f of files) { const s = readFileSync(root + f, 'utf8'), next = s.replace(/\?v=\d+/g, `?v=${top + 1}`); if (next !== s) writeFileSync(root + f, next); }
console.log(`Now at ?v=${top + 1}.`);
