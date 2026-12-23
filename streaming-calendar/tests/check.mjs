// The check for "What can the kids watch?" From the repository folder: node streaming-calendar/tests/check.mjs
// It needs Playwright (it's in Claude's cloud sessions). It asks the API for nothing.
// Add a folder's path after the command to also save screenshots there.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';
import { comingDay, lastDay, isRolling, isSports, maybeForKids, together, share, overdue, putIn, strictest, ratingIn, isStale, addAges } from '../scripts/update.mjs';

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

check('a crime drama isn’t kept', !maybeForKids({ genres: g('crime', 'drama') }) && maybeForKids({ genres: g('family') }));

/* ---------- age ratings (TMDB isn't asked: these answers have the shape its docs give) ---------- */
check('the strictest rating counts', strictest(['G', 'PG-13', 'PG']) === 'PG-13' && strictest(['TV-Y7-FV']) === 'TV-Y7' && strictest(['NR', '', undefined]) === null);
check('a movie’s American rating', ratingIn({ results: [{ iso_3166_1: 'DE', release_dates: [{ certification: '6' }] }, { iso_3166_1: 'US', release_dates: [{ certification: '' }, { certification: 'PG' }] }] }) === 'PG');
check('a show’s American rating', ratingIn({ results: [{ iso_3166_1: 'US', rating: 'TV-Y' }, { iso_3166_1: 'GB', rating: 'U' }] }) === 'TV-Y' && ratingIn({ results: [] }) === null);
check('ratings are asked for again in time', isStale(undefined, noon) && !isStale({ age: 'G', on: '2026-12-20' }, noon) && isStale({ age: 'G', on: '2026-09-01' }, noon) && isStale({ age: null, on: '2027-01-02' }, noon));
{
  const some = lists(); some.added.items = [{ tmdb: 'movie/1' }, { tmdb: 'tv/2' }, { tmdb: 'movie/3' }, { tmdb: null }];
  const asked = [], ages = { 'movie/3': { age: 'G', on: '2027-01-05' }, 'movie/9': { age: 'G', on: '2027-01-05' } };
  const answers = { 'movie/1/release_dates': { results: [{ iso_3166_1: 'US', release_dates: [{ certification: 'R' }] }] }, 'tv/2/content_ratings': { results: [{ iso_3166_1: 'US', rating: 'TV-G' }] } };
  await addAges(some, ages, 'x', noon, async url => { const path = url.split('/3/')[1]; asked.push(path); return { ok: true, status: 200, json: async () => answers[path] }; });
  check('each title gets its rating, asking only for new ones', some.added.items.map(i => i.age).join() === 'R,TV-G,G,' && asked.length === 2 && !ages['movie/9'], some.added.items.map(i => i.age).join() + asked);
  const none = lists(); none.added.items = [{ tmdb: 'movie/1' }];
  const { problem } = await addAges(none, {}, 'x', noon, async () => ({ ok: false, status: 401 }));
  check('a wrong token leaves titles hidden, not guessed', none.added.items[0].age === null && /401/.test(problem));
}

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

// The page's own lists, with the preview's age ratings put in (tests/ages-preview.json). The files in
// data/ have none until the TMDB token is on GitHub. A few made-up titles test the rules.
const AGES = JSON.parse(await readFile(process.env.AGES || `${root}tests/ages-preview.json`, 'utf8')); // AGES: another file, such as the real ages.json
for (const id of Object.keys(AGES)) AGES[id] = AGES[id].age ?? AGES[id]; // ages.json also has a date for each
const made = (id, more) => ({ id, title: id, year: 2020, kind: 'movie', service: 'netflix', day: '2026-12-30', seasons: [], link: 'https://www.netflix.com/title/1', rating: 1, about: 'Made up.', poster: null, tmdb: null, age: 'G', ...more });
const EXTRA = {
  leaving: [made('Test old classic', { rating: 99 }), made('Test grown-up cartoon', { age: 'TV-MA' }), made('Test unrated', { age: null }), made('Test thirteen', { age: 'PG-13' }), made('Test seven', { age: 'TV-Y7' }),
    made('Test two places'), made('Test two places', { service: 'hulu', link: 'https://www.hulu.com/x' }), made('Test show', { kind: 'show', seasons: [1, 2, 3], age: 'TV-Y' })],
  added: [], coming: [made('Test undated', { day: null })],
};
const ART = process.env.ART ? JSON.parse(await readFile(process.env.ART, 'utf8')) : {}; // stand-in pictures for screenshots

async function open(options, { posters = true, hash = '', plain = false } = {}) {
  const context = await browser.newContext({ timezoneId: 'America/Los_Angeles', deviceScaleFactor: shots ? 2 : 1, ...options });
  const page = await context.newPage();
  page.problems = [];
  page.on('pageerror', e => page.problems.push(String(e)));
  page.on('console', m => { if (/Content Security Policy/.test(m.text())) page.problems.push(m.text()); });
  await page.route('**/data/*.json', async route => {
    const name = route.request().url().match(/(\w+)\.json/)[1], list = JSON.parse(await readFile(`${root}data/${name}.json`, 'utf8'));
    for (const i of list.items) { i.age = AGES[i.tmdb] ?? null; if (ART[i.title]) i.poster = `https://cdn.movieofthenight.com/art/${encodeURIComponent(i.title)}`; }
    if (!plain) list.items.push(...EXTRA[name]);
    await route.fulfill({ json: list });
  });
  await page.route('https://cdn.movieofthenight.com/**', r => {
    const drawn = ART[decodeURIComponent(r.request().url().split('/art/')[1] ?? '')];
    return drawn || (posters && !process.env.ART) ? r.fulfill({ contentType: 'image/svg+xml', body: drawn ?? POSTER }) : r.abort();
  });
  await page.clock.setFixedTime(new Date('2026-12-23T18:00:00Z'));
  await page.goto(address + hash);
  await page.waitForFunction(() => document.querySelector('#now').childElementCount || document.querySelector('#found').childElementCount || document.querySelector('#one').childElementCount);
  return page;
}
const shot = (page, name) => shots ? page.screenshot({ path: `${shots}/${name}.png` }) : null;
const wide = page => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
const heading = (page, text) => page.waitForFunction(t => document.querySelector('#now h2')?.textContent === t, text);
const pick = async (page, button, choice) => { await page.locator(button).click(); await page.locator('dialog[open] button b').getByText(choice, { exact: true }).click(); };
const small = page => page.evaluate(() => [...document.querySelectorAll('button, .main, .also a, .back, input[type=search]')].filter(b => b.offsetParent && b.getBoundingClientRect().height < 43.5).map(b => b.textContent));

async function phone() {
  const page = await open({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true }, { posters: false, plain: true });
  const ask = () => page.locator('.ask').innerText().then(t => t.replace(/\s+/g, ' '));
  check('the sentence', await ask() === 'Something for the family, on any service, leaving soon', await ask());
  check('twelve posters at most', await page.locator('#row li').count() === 12);
  check('a poster that won’t load shows the title', await page.locator('div.poster').count() > 0);
  check('credits both sources', await page.locator('footer a[href*="movieofthenight.com"]').count() === 1 && /volunteers enter them.*not endorsed, certified, or otherwise approved by TMDB/s.test(await page.locator('footer').innerText()));
  check('the button is on the first screen', await page.evaluate(() => document.querySelector('#now .main').getBoundingClientRect().bottom <= innerHeight));
  check('the words fit the date', /Last day is December \d+\./.test(await page.locator('#now').innerText()));
  await shot(page, 'phone-home');
  await page.locator('.tmdb').scrollIntoViewIfNeeded(); await page.waitForFunction(() => document.querySelector('.tmdb').complete);
  check('TMDB’s logo shows, in its own shape', await page.locator('.tmdb').evaluate(i => i.naturalWidth > 0 && Math.abs(i.offsetWidth / i.offsetHeight - 190.24 / 81.52) < 0.06));
  await shot(page, 'phone-footer'); await page.evaluate(() => scrollTo(0, 0));
  const second = await page.locator('#row a').nth(1).getAttribute('aria-label');
  await page.locator('#row a').nth(1).click({ position: { x: 10, y: 60 } });
  await heading(page, second);
  check('tapping the poster at the side brings it forward', !page.url().includes('leaving/'));
  await page.evaluate(() => { document.querySelector('#row').scrollLeft = 1e5; });
  await page.waitForFunction(() => document.querySelector('#after').disabled);
  check('swiping reaches the last one', await page.locator('#now h2').innerText() === await page.locator('#row a').last().getAttribute('aria-label'));
  const last = await page.locator('#now h2').innerText();
  await page.getByRole('link', { name: 'About it' }).click();
  await page.waitForFunction(t => document.querySelector('#one h1')?.textContent === t, last);
  check('the title’s page says what the rating means', await page.locator('#one h2').innerText().then(t => /^Rated /.test(t)) && await page.locator('#one h2 + p').innerText().then(t => t.length > 20));
  check('no sideways scrolling on a title', await wide(page) <= 0);
  check('a title’s buttons are tall enough', !(await small(page)).length, (await small(page)).join());
  await page.goBack(); await page.waitForSelector('#home:not([hidden])');
  await page.waitForTimeout(150);
  check('Back returns to the same poster', await page.locator('#now h2').innerText() === last, await page.locator('#now h2').innerText());
  await page.getByRole('link', { name: /^See all/ }).click(); await page.waitForSelector('.grid li');
  await shot(page, 'phone-all');
  check('no sideways scrolling on every title', await wide(page) <= 0);
  check('at most 24 at first', await page.locator('.grid li').count() <= 24);
  const more = page.getByRole('button', { name: /^Show more/ });
  if (await more.count()) { await more.click(); await page.waitForFunction(() => document.querySelectorAll('.grid li').length > 24); }
  await page.fill('#find', 'little bear'); await page.waitForFunction(() => /Added December 18/.test(document.querySelector('#found').textContent));
  check('a search looks in every list', true);
  await page.locator('.grid a').first().click(); await page.waitForFunction(() => document.querySelector('#one h1')?.textContent === 'Little Bear');
  await shot(page, 'phone-title');
  await page.goBack(); await page.goBack(); await page.waitForSelector('#home:not([hidden])');
  check('everything to tap is tall enough', !(await small(page)).length, (await small(page)).join());
  await page.locator('#kids-button').click(); await shot(page, 'phone-kids'); await page.keyboard.press('Escape');
  check('closing without a choice changes nothing', /for the family/.test(await ask()));
  check('no sideways scrolling', await wide(page) <= 0);
  check('no errors on the phone', !page.problems.length, page.problems.join());
}
async function rules() {
  const page = await open({ viewport: { width: 320, height: 640 } }, { hash: '#all' });
  check('a well-rated classic isn’t put ahead of what’s made for children', await page.goto(`${address}#`).then(() => page.waitForSelector('#row li')).then(async () => await page.locator('#row a').first().getAttribute('aria-label') !== 'Test old classic'));
  await page.goto(`${address}#all`); await page.waitForSelector('.grid li');
  const find = async text => { await page.fill('#find', text); await page.waitForTimeout(260); return page.locator('#found').innerText(); };
  check('no R, TV-MA, PG-13 or unrated title', !/grown-up|unrated|thirteen/.test(await find('test')), await find('test'));
  check('one card for a title on two services', (await page.locator('.grid h3', { hasText: 'Test two places' }).count()) === 1);
  await page.locator('.grid a', { hasText: 'Test two places' }).click(); await page.waitForSelector('#one .main');
  check('both services are named', /Netflix and Hulu\. Last day is December 30\./.test(await page.locator('#one').innerText()), await page.locator('#one').innerText());
  check('and both can be opened', await page.locator('#one .main').count() === 2);
  await page.goto(`${address}#leaving/Test%20show`); await page.getByText('Netflix, seasons 1 to 3. Last day is December 30.').waitFor();
  await page.goto(`${address}#leaving/Test%20unrated`); await page.getByText('It’s no longer on the list').waitFor();
  check('an unrated title can’t be opened by its address', true);
  await page.goto(`${address}#all`); await page.waitForSelector('.grid li');
  await page.goto(`${address}#`); await page.waitForSelector('#row li');
  await pick(page, '#kids-button', 'Little ones');
  await page.waitForFunction(() => document.querySelector('#kids-button').textContent === 'little ones', null, { timeout: 5000 });
  await page.waitForTimeout(150);
  await page.getByRole('link', { name: /^See all/ }).click(); await page.waitForSelector('.grid li');
  check('little ones: no PG, no TV-Y7', !/Shrek|Test seven/.test(await find('shrek') + await find('test seven')));
  await page.fill('#find', ''); await page.goto(`${address}#`);
  await pick(page, '#kids-button', 'Ages 7 and up'); await page.waitForTimeout(150);
  await page.goto(`${address}#all`); await page.waitForSelector('.grid li');
  check('7 and up: TV-Y7 yes, TV-Y no', /Test seven/.test(await find('test')) && !/Test show/.test(await find('test')));
  await page.goto(`${address}#`);
  await pick(page, '#when-button', 'Coming soon'); await page.waitForTimeout(150);
  await page.goto(`${address}#all`); await page.waitForSelector('.grid li');
  check('a title with no date says so', /Netflix\. No date yet\./.test(await find('undated')));
  await page.goto(`${address}#`);
  await page.locator('#services-button').click();
  for (const name of ['Netflix', 'Prime Video', 'Disney+', 'HBO Max', 'Apple TV', 'Peacock', 'Paramount+']) await page.getByRole('checkbox', { name }).uncheck();
  await page.getByRole('button', { name: 'Show these' }).click(); await heading(page, 'Nothing to show');
  check('says why Hulu has nothing', /We can’t see what’s coming to Hulu\./.test(await page.locator('#now').innerText()), await page.locator('#now').innerText());
  check('no sideways scrolling at 320', await wide(page) <= 0);
  await page.reload(); await heading(page, 'Nothing to show');
  check('the choices are kept', (await page.locator('.ask').innerText()).replace(/\s+/g, ' ') === 'Something for ages 7 and up, on Hulu, coming soon', await page.locator('.ask').innerText());
  check('no errors at 320', !page.problems.length, page.problems.join());
}
async function computer() {
  const page = await open({ viewport: { width: 1280, height: 860 } }, { plain: true });
  check('posters load', await page.locator('#row img.poster').count() === 12 || Boolean(process.env.ART));
  check('the button shows without scrolling on a computer', await page.evaluate(() => document.querySelector('#now .main').getBoundingClientRect().bottom <= innerHeight));
  await shot(page, 'computer-home');
  const shape = async () => page.evaluate(() => [...document.querySelectorAll('.poster')].filter(p => p.offsetParent).every(p => Math.abs(p.offsetWidth / p.offsetHeight - 2 / 3) < 0.02));
  check('posters keep their shape', await shape());
  await page.goto(`${address}#all`); await page.waitForSelector('.grid li'); check('and in the grid', await shape());
  await page.locator('.grid a').first().click(); await page.waitForSelector('.top .poster'); check('and on a title’s page', await shape());
  await shot(page, 'computer-title');
  await page.goto(`${address}#`);
  const second = await page.locator('#row a').nth(1).getAttribute('aria-label');
  await page.getByRole('button', { name: 'The next title' }).click(); await heading(page, second);
  check('the arrow moves one', true);
  check('no sideways scrolling on a computer', await wide(page) <= 0);
  const dark = await open({ viewport: { width: 390, height: 780 }, colorScheme: 'dark' }, { posters: false, plain: true });
  await shot(dark, 'phone-dark');
  check('no errors on a computer', !page.problems.length && !dark.problems.length, [...page.problems, ...dark.problems].join());
}
const runs = await Promise.allSettled([phone(), rules(), computer()]);
for (const r of runs) if (r.status === 'rejected') check('a run finished', false, r.reason);
await browser.close();
server.close();
console.log(`${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
