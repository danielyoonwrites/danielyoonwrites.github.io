// Runs axe, a free accessibility checker, over every screen: before and after each hands-on part is used, light and dark.
//   npm install axe-core@4.10.2       in a scratch folder, not here
//   node learn-ai/tests/axe-check.mjs /that/folder/node_modules/axe-core/axe.min.js
// DARK=1 or LIGHT=1 for only one of the two, WIDTH=1280 for a computer.
import { serve, chromium, version } from './serve.mjs';
import { use } from './drive.mjs';
import { LESSONS } from '../js/lessons/index.js';
import { WORDS } from '../js/glossary.js';

const axe = process.argv[2];
if (!axe) { console.log('Give the path to axe.min.js.'); process.exit(1); }
const { home, stop } = await serve();
const browser = await chromium.launch();
const width = +(process.env.WIDTH || 360), found = new Map();
let screens = 0;
async function check(page, where) {
  screens++;
  // Phrases in the middle of a sentence (.tap) are left out of the size rule, as the guidelines allow.
  const list = await page.evaluate(async () => (await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'], resultTypes: ['violations'] }))
    .violations.map((v) => ({ ...v, nodes: v.nodes.filter((n) => v.id !== 'target-size' || !/class="tap/.test(n.html)) })).filter((v) => v.nodes.length)
    .map((v) => [v.id, v.help, v.nodes.map((n) => `${n.target.join(' ')}  ${n.html.slice(0, 160)}  ${(n.any[0] || n.all[0] || n.none[0])?.message || ''}`)]));
  for (const [id, help, nodes] of list) { const k = `${id}: ${help}`; if (!found.has(k)) found.set(k, []); found.get(k).push(`${where}: ${nodes[0]}${nodes.length > 1 ? ` (and ${nodes.length - 1} more)` : ''}`); }
}
const open = async (page, hash) => { await page.goto(`${home}?${hash.length}${hash}`); await page.waitForSelector('main h1'); };
const makers = { // screens around the lessons, and how to get them into a state worth checking
  'the front page': ['#/'], 'part 4': ['#/part/4'], practice: ['#/practice'], tools: ['#/tools'], words: ['#/words'], 'one word': [`#/words/${WORDS[3].id}`], about: ['#/about'], 'a wrong address': ['#/nothing-here'],
};
const colors = process.env.DARK ? ['dark'] : process.env.LIGHT ? ['light'] : ['light', 'dark'];
// A very tall window, so the bar at the bottom never covers anything: covered buttons would be reported as too small.
await Promise.all(colors.flatMap((color) => [0, 1, 2].map(async (lane) => {
  const context = await browser.newContext({ viewport: { width, height: 3000 }, isMobile: width < 700, hasTouch: width < 700, colorScheme: color, reducedMotion: 'reduce', bypassCSP: true });
  await context.addInitScript({ path: axe });
  const page = await context.newPage();
  if (!lane) for (const [name, [hash]] of Object.entries(makers)) { await open(page, hash); await check(page, `${name}, ${color}`); }
  for (const l of LESSONS.filter((x, i) => i % 3 === lane)) {
    await open(page, `#/lesson/${l.id}/1`);
    for (let at = 1; at <= l.steps.length; at++) {
      await page.waitForFunction(() => { const d = document.querySelector('.lesson > .desk'); return d && !/One moment/.test(d.textContent); });
      await check(page, `${l.id} ${at}, ${color}`);
      await page.evaluate(use, [l.id, at, version]);
      await check(page, `${l.id} ${at} used, ${color}`);
      await page.evaluate(() => document.querySelector('.steps .main, .steps .second').click());
      await page.waitForFunction((n) => document.querySelector('.bar .n')?.textContent.startsWith(`${n} of`), at + 1);
    }
    await page.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true; }));
    await check(page, `the end of ${l.id}, ${color}`);
  }
  if (!lane) { // the front page, practice and tools again, with everything done
    for (const [name, hash] of [['the front page, partway', '#/'], ['part 1, partway', '#/part/1']]) { await open(page, hash); await check(page, `${name}, ${color}`); }
    await open(page, '#/tools');
    for (const href of await page.locator('main a[href^="#/tools/"]').evaluateAll((all) => all.map((a) => a.getAttribute('href')))) { await open(page, href); await page.waitForTimeout(500); await check(page, `${href}, ${color}`); }
  }
  await context.close();
})));
for (const [what, where] of found) console.log(`\n${what}\n  ${where.slice(0, 4).join('\n  ')}${where.length > 4 ? `\n  and ${where.length - 4} more screens` : ''}`);
console.log(found.size ? `\n${found.size} kinds of trouble, in ${screens} screens.` : `Nothing found in ${screens} screens.`);
await browser.close(); stop();
process.exit(found.size ? 1 : 0);
