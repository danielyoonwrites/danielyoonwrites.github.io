// The streaming calendar's check. From the repository folder: node streaming-calendar/tests/check.mjs
// It needs Playwright (it's in Claude's cloud sessions). It asks the API for nothing.
// Add a folder's path after the command to also save screenshots there.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';
import { comingDay, lastDay, isRolling, isSports, together, share, overdue, putIn } from '../scripts/update.mjs';

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require(`${execSync('npm root -g').toString().trim()}/playwright`)); }

const root = fileURLToPath(new URL('../', import.meta.url));
const shots = process.argv[2];
let passed = 0, failed = 0;
const check = (name, ok, extra = '') => { if (ok) passed += 1; else { failed += 1; console.log('FAILED:', name, extra); } };
const utc = text => Date.parse(text) / 1000;

/* ---------- the updater's rules ---------- */
check('midnight Pacific is that day', comingDay(utc('2027-01-01T08:00Z')) === '2027-01-01');
check('Harry Potter, 3 a.m. Eastern on December 25', comingDay(1798185480) === '2026-12-25');
check('a bare date (Neuromancer, January 22) stays that date', comingDay(utc('2027-01-22T00:00Z')) === '2027-01-22');
check('no date stays no date', comingDay(undefined) === null);
for (const t of ['2027-01-01T04:59Z', '2027-01-01T05:00Z', '2027-01-01T07:59Z', '2027-01-01T08:00Z', '2027-01-01T09:59Z', '2027-01-01T10:00Z'])
  check(`gone at ${t}: the last day is December 31`, lastDay(utc(t)) === '2026-12-31', lastDay(utc(t)));
const g = (...ids) => ids.map(id => ({ id }));
check('a soap’s newest season is left out', isRolling({ genres: g('romance'), lastAirYear: 2026, seasonCount: 64 }, 64, 2026));
check('an older season of a running show stays', !isRolling({ genres: g('reality'), lastAirYear: 2026, seasonCount: 13 }, 9, 2026));
check('a finished show’s last season stays', !isRolling({ genres: g('drama'), lastAirYear: 2014, seasonCount: 7 }, 7, 2026));
check('the news is left out', isRolling({ genres: g('news'), lastAirYear: 2010, seasonCount: 9 }, 1, 2026));
check('a live game is left out', isSports({ title: 'NFL Netflix Gameday: Packers vs. Rams', genres: [] }));
check('Kramer vs. Kramer stays', !isSports({ title: 'Kramer vs. Kramer', genres: g('drama') }));
check('a football documentary stays', !isSports({ title: 'The NFL Story', genres: g('documentary') }));
const line = season => ({ id: '1', service: 'hulu', day: '2026-12-31', seasons: [season], link: null });
check('seasons share one line', JSON.stringify(together([line(3), line(1), line(1)]).map(i => i.seasons)) === '[[1,3]]');
const noon = Date.parse('2027-01-10T12:00Z');
check('the month’s requests are shared out', share({ granted: 1000, used: 280, reset: Date.parse('2027-02-01T00:00Z') }, noon) === 31, share({ granted: 1000, used: 280, reset: Date.parse('2027-02-01T00:00Z') }, noon));
check('nothing is spent when nothing is left', share({ granted: 1000, used: 990, reset: noon + 864e5 }, noon) === 0);
const lists = () => ({ coming: { checked: {}, items: [] }, leaving: { checked: {}, items: [] }, added: { checked: {}, items: [] } });
check('at first, every list is due', overdue(lists(), noon).length === 17);
const long = { checked: {}, items: Array.from({ length: 30 }, (_, n) => ({ id: String(n), service: 'hulu', day: '2027-01-31', seasons: [] })) };
let kept = false; try { putIn(long, 'leaving', 'hulu', [], noon); } catch { kept = long.items.length === 30 && !long.checked.hulu; }
check('an empty answer doesn’t wipe a long list', kept);

/* ---------- the page ---------- */
const types = { html: 'text/html', css: 'text/css', js: 'text/javascript', json: 'application/json', svg: 'image/svg+xml', woff2: 'font/woff2' };
const server = createServer(async (request, response) => {
  const path = new URL(request.url, 'http://x').pathname.replace(/\/$/, '/index.html');
  try { const body = await readFile(root + path); response.writeHead(200, { 'content-type': types[path.split('.').pop()] ?? 'text/plain' }).end(body); }
  catch { response.writeHead(404).end(); }
}).listen(0);
const address = `http://localhost:${server.address().port}/`;
const browser = await chromium.launch();
const POSTER = '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="360"><rect width="240" height="360" fill="#456"/></svg>';

async function open(options, posters = true) {
  const context = await browser.newContext({ timezoneId: 'America/Los_Angeles', deviceScaleFactor: shots ? 2 : 1, ...options });
  const page = await context.newPage();
  page.problems = [];
  page.on('pageerror', e => page.problems.push(String(e)));
  page.on('console', m => { if (/Content Security Policy/.test(m.text())) page.problems.push(m.text()); });
  await page.route('https://cdn.movieofthenight.com/**', r => posters ? r.fulfill({ contentType: 'image/svg+xml', body: POSTER }) : r.abort());
  await page.clock.setFixedTime(new Date('2026-12-23T18:00:00Z'));
  await page.goto(address);
  await page.waitForSelector('.titles li');
  return page;
}
const shot = (page, name) => shots ? page.screenshot({ path: `${shots}/${name}.png` }) : null;
const wide = page => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

async function phone() {
  const page = await open({ viewport: { width: 360, height: 780 }, hasTouch: true, isMobile: true }, false);
  check('opens on Coming', await page.locator('.sign a[aria-current]').innerText() === 'Coming');
  check('opens on the first day with something', /December 24/.test(await page.locator('#list h2').innerText()));
  check('says who doesn’t share what’s coming', /Hulu, Peacock,? and Paramount\+/.test(await page.locator('#note').innerText()), await page.locator('#note').innerText());
  check('a poster that won’t load becomes a letter', await page.locator('div.poster').count() > 0);
  check('credits the data', await page.locator('footer a[href*="movieofthenight.com"]').count() === 1);
  await shot(page, 'phone-coming');
  check('the kind of title isn’t cut off', await page.evaluate(() => { const s = document.querySelector('#kind'), c = document.createElement('canvas').getContext('2d'); c.font = getComputedStyle(s).font; return c.measureText('Movies and shows').width + 32 <= s.clientWidth; }));
  check('a season has no year next to it', !(await page.locator('.facts').allInnerTexts()).some(t => /Season.*(19|20)\d\d/.test(t)));
  await page.getByRole('button', { name: /^Friday, January 1, / }).click();
  check('a tapped day shows that day', /January 1$/.test(await page.locator('#list h2').innerText()));
  check('no sideways scrolling', await wide(page) <= 0);
  if (shots) { await page.locator('#list').scrollIntoViewIfNeeded(); await page.evaluate(() => document.querySelector('#list').scrollIntoView()); await shot(page, 'phone-day'); }
  await page.getByRole('link', { name: 'Leaving' }).click();
  await page.waitForFunction(() => /^Last day/.test(document.querySelector('#list .count')?.textContent));
  await shot(page, 'phone-leaving');
  await page.getByRole('button', { name: /^Thursday, December 31, / }).click();
  check('a long day starts with 12', await page.locator('.titles li').count() === 12);
  await page.getByRole('button', { name: /^Show more/ }).click();
  check('then 24 more', await page.locator('.titles li').count() === 36);
  check('no sideways scrolling on Leaving', await wide(page) <= 0);
  const small = await page.evaluate(() => [...document.querySelectorAll('button, .sign a, select, input[type=search]')].filter(b => b.offsetParent && b.getBoundingClientRect().height < 44).map(b => b.textContent));
  check('everything to tap is at least 44 pixels tall', !small.length, small.join());
  await page.getByRole('button', { name: 'All 8 services' }).click();
  for (const name of ['Prime Video', 'Disney+', 'HBO Max', 'Apple TV', 'Peacock', 'Paramount+']) await page.getByRole('checkbox', { name }).uncheck();
  await shot(page, 'phone-services');
  await page.getByRole('button', { name: 'Show my calendar' }).click();
  await page.getByRole('button', { name: 'My 2 services' }).waitFor();
  const from = async () => new Set((await page.locator('.titles a').allInnerTexts()).map(t => t.split(':')[0].trim()));
  check('only the chosen services show', [...await from()].every(t => /Netflix|Hulu/.test(t)), [...await from()].join());
  await page.reload(); await page.waitForSelector('.titles li');
  check('the choice is kept', await page.locator('#services-button').innerText() === 'My 2 services');
  await page.goBack(); await page.waitForFunction(() => document.querySelector('.sign a[aria-current]').hash === '#coming');
  check('no errors on the phone', !page.problems.length, page.problems.join());
}
async function choices() {
  const page = await open({ viewport: { width: 320, height: 640 } });
  await page.selectOption('#kind', 'show');
  await page.waitForFunction(() => ![...document.querySelectorAll('.words .facts:first-of-type')].some(p => p.textContent.startsWith('Movie')));
  check('only shows', true);
  await page.selectOption('#kind', 'all');
  await page.fill('#find', 'harry potter');
  await page.waitForFunction(() => /title/.test(document.querySelector('#list h2').textContent) && document.querySelector('#calendar').childElementCount === 0);
  check('finding a title says when', (await page.locator('.titles').innerText()).includes('Coming Dec 25'));
  await page.fill('#find', 'zzzz'); await page.getByText('No match').waitFor();
  await page.fill('#find', ''); await page.waitForSelector('.week .day');
  for (const name of ['coming', 'leaving', 'added']) {
    await page.goto(`${address}#${name}`); await page.waitForSelector('.titles li');
    check(`no sideways scrolling at 320, ${name}`, await wide(page) <= 0);
  }
  check('no errors at 320', !page.problems.length, page.problems.join());
}
async function computer() {
  const page = await open({ viewport: { width: 1280, height: 860 } });
  check('posters load', await page.locator('img.poster').count() > 0);
  await page.goto(`${address}#leaving`); await page.waitForFunction(() => /^Last day/.test(document.querySelector('#list .count')?.textContent));
  await shot(page, 'computer-leaving');
  check('no sideways scrolling on a computer', await wide(page) <= 0);
  const dark = await open({ viewport: { width: 360, height: 780 }, colorScheme: 'dark' }, false);
  await dark.goto(`${address}#added`); await dark.waitForFunction(() => /added$/.test(document.querySelector('#list .count')?.textContent));
  await shot(dark, 'phone-dark-added');
  check('no errors on a computer', !page.problems.length && !dark.problems.length, [...page.problems, ...dark.problems].join());
}
const runs = await Promise.allSettled([phone(), choices(), computer()]);
for (const r of runs) if (r.status === 'rejected') check('a run finished', false, r.reason);
await browser.close();
server.close();
console.log(`${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
