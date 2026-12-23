// Checks that every MDN page the app links to exists, and that each lesson's link has the page's real title.
// It reads MDN's own source on GitHub (github.com/mdn/content), because Claude's cloud sessions can't open MDN itself.
//   node code-refresher/tests/check-mdn.mjs
import { lessons, terms } from './load.mjs';

const RAW = 'https://raw.githubusercontent.com/mdn/content/main/files/en-us/';
const pages = new Map(terms.map(term => [term.mdn, null]));
for (const lesson of lessons) pages.set(lesson.mdn[1], lesson.mdn[0]);
const plain = text => text.replace(/[`"]/g, '').replace(/[‘’]/g, "'").replace(/\s*[—:]\s*/g, ' ').trim().toLowerCase();

let bad = 0;
await Promise.all([...pages].map(async ([page, title]) => {
  const folder = page.toLowerCase().replaceAll('::', '_doublecolon_').replaceAll(':', '_colon_').replaceAll('*', '_star_');
  const answer = await fetch(`${RAW}${folder}/index.md`);
  const text = answer.ok ? await answer.text() : '';
  const slug = text.match(/^slug: (.*)$/m)?.[1], real = text.match(/^title: (.*)$/m)?.[1].replace(/^'(.*)'$/, '$1');
  if (slug !== page) { bad++; console.log(`NOT FOUND ${page} (${answer.status}${slug ? `, now at ${slug}` : ''})`); }
  else if (title && plain(title) !== plain(real)) { bad++; console.log(`OTHER TITLE ${page}\n  here ${title}\n  MDN  ${real}`); }
}));
console.log(`${pages.size - bad} of ${pages.size} MDN pages right`);
process.exit(bad ? 1 : 0);
