// Walks through the job search helper in a test browser, at a phone's width and a computer's.
// Run from the repository folder:  node job-search-helper/tests/app-test.mjs [folder for screenshots]
// It serves the folder itself on 127.0.0.1 (nothing leaves this machine) and stops when done.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const shots = process.argv[2] || null;
const PORT = 8797;
const URL0 = `http://127.0.0.1:${PORT}/index.html`;

let passed = 0, failed = 0;
function ok(cond, name) {
  if (cond) passed++; else { failed++; console.log('FAILED:', name); }
}

const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: root, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 900));

async function run(width, height, label) {
  // For screenshots the real font is loaded through the session's proxy; nothing else outside is allowed.
  const proxy = shots && process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY, bypass: '127.0.0.1,localhost' } : undefined;
  const browser = await chromium.launch({ proxy });
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: shots ? 2 : 1 });
  const fonts = u => shots && /^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(u.href);
  await context.route(u => !u.href.startsWith(`http://127.0.0.1:${PORT}/`) && !fonts(u), route => route.abort());
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  // A blocked font is not a script error; a refusal by the page's safety rule is.
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR_FAILED/.test(m.text())) errors.push(m.text()); });
  // A tap changes the address, and the new screen is drawn a moment later: wait for it.
  const settle = () => page.waitForTimeout(80);
  // innerText gives small labels in capitals (that's how CSS shows them), so matches ignore capitals.
  const text = async () => { await settle(); return (await page.locator('#app').innerText()).replace(/\s+/g, ' '); };
  const tap = async (name) => { await page.getByRole('button', { name, exact: true }).first().click(); await settle(); };
  const noSideScroll = async (where) => ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `${label}: no sideways scroll on ${where}`);
  const shot = async (name) => { if (shots) { await page.evaluate(() => window.scrollTo(0, 0)); await page.screenshot({ path: path.join(shots, `${label}-${name}.png`), fullPage: true }); } };

  await page.goto(URL0);
  await page.waitForSelector('.rows');
  ok(/Job search helper/.test(await text()), `${label}: home shows the name`);
  ok(/Add a past job first/.test(await text()), `${label}: home says to add a job first`);
  await noSideScroll('home');
  await shot('01-home-empty');

  // 1. About you
  await page.getByRole('button', { name: /About you/ }).click();
  ok(/1 of 8/i.test(await text()), `${label}: about starts at 1 of 8`);
  await page.fill('#job', 'cashier');
  await page.waitForSelector('.match');
  const first = (await page.locator('.match').first().innerText()).replace(/\s+/g, ' ');
  ok(/^Cashier\b/.test(first), `${label}: "cashier" finds Cashier first (got "${first}")`);
  ok(await page.locator('.match').count() <= 8, `${label}: at most 8 matches`);
  await shot('02-about-search');
  await page.locator('.match').first().click();
  ok(await page.locator('.picked li').count() === 1, `${label}: one job picked`);
  await page.fill('#job', 'pastor');
  await page.waitForSelector('.match');
  await page.locator('.match', { hasText: /^Pastor/ }).first().click();
  ok(await page.locator('.picked li').count() === 2, `${label}: two jobs picked`);
  await page.fill('#job', 'zzzz');
  await page.waitForFunction(() => /No match/.test(document.querySelector('[role=status]').textContent));
  ok(true, `${label}: nonsense finds no match`);
  await page.fill('#job', '');
  await noSideScroll('about 1');
  await tap('Continue');
  ok(/2 of 8/i.test(await text()), `${label}: step 2`);
  await tap('Skip');
  ok(/3 of 8/i.test(await text()), `${label}: step 3`);
  await page.selectOption('#state', 'California');
  await tap('Continue');
  await shot('03-about-where');
  await tap('Remote only');
  await tap('No travel at all');
  await tap('Part-time');
  ok(/7 of 8/i.test(await text()), `${label}: step 7`);
  await page.check('#cant-Sundays');
  await page.check('#cant-Overnight');
  await shot('04-about-times');
  await tap('Continue');
  await page.fill('#claims', 'Five years at a grocery store checkout. Trained new cashiers.');
  await tap('See jobs to search for');

  // 2. Jobs to search for
  await page.waitForSelector('details');
  let t = await text();
  ok(/You’ve worked as Cashier/.test(t), `${label}: titles screen names the first job`);
  ok(await page.locator('#app details').count() === 5, `${label}: five related jobs first`);
  await page.locator('#app details summary').first().click();
  const links = await page.locator('#app details[open] a.go').evaluateAll(a => a.map(x => x.href));
  ok(links.length === 3 && /google\.com\/search\?q=.*jobs%20remote/.test(links[0]) && /indeed\.com\/jobs\?q=.*&l=remote/.test(links[1]) && /linkedin\.com\/jobs\/search\/\?keywords=.*remote&location=California/.test(links[2]), `${label}: three search links use the title and "remote" (${links.join(' ')})`);
  ok(/mynextmove\.org\/profile\/summary\/\d\d-\d{4}\.\d\d/.test(await page.locator('#app details[open] .fold a:not(.go)').first().getAttribute('href')), `${label}: My Next Move link has the occupation code`);
  ok(/Preparation, in O\*NET’s words/.test(await text()), `${label}: preparation line shows`);
  await noSideScroll('titles');
  await shot('05-titles');
  await tap('Show more');
  ok(await page.locator('#app details').count() === 10, `${label}: ten after Show more`);
  await tap('Show more');
  ok(await page.locator('#app details').count() === 20, `${label}: twenty after the second`);
  ok(await page.getByRole('button', { name: 'Show more', exact: true }).count() === 0, `${label}: no more to show`);
  await page.locator('.chips .chip', { hasText: 'Pastor' }).first().click();
  await page.waitForFunction(() => /You’ve worked as Pastor/.test(document.querySelector('#app').innerText));
  t = await text();
  ok(/Directors, Religious Activities and Education/.test(t), `${label}: Pastor leads to O*NET's first related job`);
  ok(/Other names for the same work: .*Minister/.test(t), `${label}: other names for the same work`);
  await shot('06-titles-second-job');

  // 3. Check a posting: one that passes with a warning
  await tap('Check a posting');
  await tap('Start the check');
  ok(/Add the job title and the employer first/.test(await text()), `${label}: asks for title and employer`);
  await page.fill('#c-title', 'Customer Support Associate');
  await page.fill('#c-employer', 'Example Company');
  await page.fill('#c-link', 'https://example.com/jobs/123');
  await shot('07-check-start');
  await tap('Start the check');
  t = await text();
  ok(/1 of 10/i.test(t) && /employer’s own website/.test(t), `${label}: ten questions for this person, the first about the employer's site`);
  await shot('08-check-question');
  await tap('Yes, it’s there');
  ok(/It asks you to pay for anything/.test(await text()), `${label}: scam signs listed`);
  await shot('09-check-scam');
  await tap('None of these');
  await tap('None of these');
  ok(/live in California\?/.test(await text()), `${label}: the state question uses their state`);
  await tap('It doesn’t say');
  ok(/fully remote\?/.test(await text()), `${label}: the place question fits "remote only"`);
  await tap('Yes, fully remote');
  await tap('No, or it doesn’t mention any');
  ok(/Is it part-time\?/.test(await text()), `${label}: hours question`);
  await tap('Yes');
  t = await text();
  ok(/Sundays/.test(t) && /Overnight/.test(t) && !/Saturdays/.test(t), `${label}: only their own times are listed`);
  await tap('No');
  await tap('No, I have what’s required');
  await tap('A wage or salary, and it’s enough');
  await page.waitForFunction(() => /Maybe: check these first/.test(document.querySelector('#app').innerText));
  ok(/doesn’t say whether it hires in California/.test(await text()), `${label}: the warning is shown`);
  await noSideScroll('result');
  await shot('10-result-maybe');

  // The same link again is noticed
  await tap('Check another posting');
  await page.fill('#c-title', 'Customer Support Associate');
  await page.fill('#c-employer', 'Example Company');
  await page.fill('#c-link', 'https://example.com/jobs/123');
  await tap('Start the check');
  ok(/You checked this link on/.test(await text()), `${label}: a link checked before is noticed`);

  // One that fails at the scam step and stops there
  await page.fill('#c-title', 'Data Entry Clerk');
  await page.fill('#c-employer', 'Unknown');
  await page.fill('#c-link', '');
  await tap('Start the check');
  await tap('I can’t find the employer’s website');
  await tap('Yes, at least one');
  await page.waitForFunction(() => /Skip this one/.test(document.querySelector('#app').innerText));
  ok(/sign of a scam/.test(await text()), `${label}: a scam sign stops the check with the reason`);
  await shot('11-result-skip');

  // One that passes cleanly
  await tap('Check another posting');
  await page.fill('#c-title', 'Office Assistant');
  await page.fill('#c-employer', 'Good Co');
  await tap('Start the check');
  for (const a of ['Yes, it’s there', 'None of these', 'None of these', 'Yes', 'Yes, fully remote', 'No, or it doesn’t mention any', 'Yes', 'No', 'No, I have what’s required', 'A wage or salary, and it’s enough']) await tap(a);
  await page.waitForFunction(() => /Worth applying/.test(document.querySelector('#app').innerText));
  ok(true, `${label}: a clean posting ends in Worth applying`);

  // Back from a result doesn't land in a dead question
  await page.goBack();
  await page.waitForTimeout(300);
  ok(/Which job is it\?/.test(await text()), `${label}: Back after a result opens a fresh check`);

  // Your list
  await page.goto(URL0 + '#/list');
  await page.waitForSelector('details');
  t = await text();
  ok(/Kept · 2/i.test(t) && /Skipped · 1/i.test(t), `${label}: list counts 2 kept, 1 skipped`);
  await page.locator('#app details summary', { hasText: 'Office Assistant' }).click();
  await tap('I applied');
  await page.locator('#app details summary', { hasText: 'Office Assistant' }).click();
  ok(/Applied /.test(await text()), `${label}: "I applied" is recorded`);
  await noSideScroll('list');
  await shot('12-list');

  // The message for an AI chat
  await page.goto(URL0 + '#/check');
  await page.fill('#c-title', 'Tutor');
  await page.fill('#c-employer', 'School');
  await tap('Copy a message for an AI chat instead');
  const msg = await page.locator('#msg').inputValue();
  ok(/I live in California\./.test(msg) && /Where: remote only\./.test(msg) && /Times I can't work: Sundays, Overnight\./.test(msg) && /Five years at a grocery store/.test(msg) && /Tutor at School/.test(msg) && /PASTE THE JOB LINK HERE/.test(msg), `${label}: the message carries their limits and words`);
  await noSideScroll('message');
  await shot('13-message');

  // The message that asks an AI chat to search for openings
  await page.goto(URL0 + '#/titles');
  await page.waitForSelector('details');
  await tap('Or have an AI chat search for you');
  await page.waitForSelector('#msg');
  let find = await page.locator('#msg').inputValue();
  ok(/^Search for job openings for me\./.test(find) && /If you can't search the web and open pages in this chat, say so now and stop\./.test(find), `${label}: the search message says what it asks, and to stop if the chat can't search`);
  ok(/Jobs I've had:\n- Cashier\n- Pastor\n/.test(find) && !/Work I'd like to move toward/.test(find), `${label}: the search message lists their past jobs, and no wanted work when none was given`);
  ok(/O\*NET data\..*\n(- .+\n){6}Search in the order above/.test(find) && /- Directors, Religious Activities and Education\n/.test(find), `${label}: the search message offers three related jobs for each past job, in O*NET's order`);
  ok(/I live in California\.\n/.test(find) && /Where: remote only\./.test(find) && /Travel: none\./.test(find) && /Hours: part-time\./.test(find) && /Times I can't work: Sundays, Overnight\./.test(find) && /Five years at a grocery store/.test(find), `${label}: the search message carries their limits and words`);
  ok(/   a\. Open today\?/.test(find) && /   i\. Pay\.\n4\. Stop when five jobs have passed/.test(find) && /Never make up a job, an employer or a link/.test(find) && /Couldn't open: leads you found/.test(find), `${label}: the search message has the nine checks, a stopping point and the rule against made-up jobs`);
  ok(await page.locator('#city').count() === 0, `${label}: remote only is not asked for a city`);
  ok(/can make up a job/.test(await text()), `${label}: the search screen warns that a chat can make up a job`);
  await tap('Copy the message');
  ok(/Copied|Select the words/.test(await page.locator('[role=status]').innerText()), `${label}: Copy the message answers`);
  await noSideScroll('search message');
  await shot('14-search-message');

  // In-person work: the search screen asks for a city, keeps it, and puts it in the message
  await page.goto(URL0 + '#/about/4');
  await tap('In person, close to home');
  await page.goto(URL0 + '#/search');
  await page.waitForSelector('#city');
  ok(/I haven't told you my city\. Ask me for it before you search\./.test(await page.locator('#msg').inputValue()), `${label}: with no city, the message tells the chat to ask for one`);
  await page.fill('#city', 'Springfield');
  find = await page.locator('#msg').inputValue();
  ok(/I live in California\. My city or area: Springfield\.\n- Where: in person, close to where I live\./.test(find) && !/Ask me for it/.test(find), `${label}: the city goes into the message as it's typed`);
  await shot('15-search-message-city');
  await page.reload();
  await page.waitForSelector('#city');
  ok(await page.locator('#city').inputValue() === 'Springfield', `${label}: the city is kept after a reload`);
  await page.goto(URL0 + '#/check');
  await page.fill('#c-title', 'Tutor');
  await page.fill('#c-employer', 'School');
  await tap('Copy a message for an AI chat instead');
  ok(!/Springfield/.test(await page.locator('#msg').inputValue()), `${label}: the message that checks one posting leaves the city out`);
  await page.goto(URL0 + '#/about/4');
  await tap('Remote only');

  // Home after use, saved across a reload
  await page.goto(URL0);
  await page.reload();
  await page.waitForSelector('.rows');
  t = await text();
  ok(/Cashier, Pastor\. California, remote only, part-time\./.test(t) && /2 kept, 1 skipped/.test(t), `${label}: home sums up what's saved after a reload`);
  await shot('16-home-used');

  // Erase
  await tap('Erase what’s saved');
  await tap('Erase everything');
  await page.waitForSelector('.rows');
  ok(/Add a past job first/.test(await text()) && await page.evaluate(() => localStorage.getItem('job-search-helper') === null), `${label}: erase clears everything`);
  await page.goto(URL0 + '#/search');
  ok(/Add a job you’ve had first/.test(await text()), `${label}: with no jobs saved, the search screen asks for one first`);

  // Nothing but this folder was asked for, apart from the fonts (blocked here)
  ok(await page.evaluate(() => !document.querySelector('[style]')), `${label}: no inline styles (the page's safety rule would block them)`);
  ok(errors.length === 0, `${label}: no script errors (${errors.join(' | ')})`);
  await browser.close();
}

try {
  await run(360, 740, 'phone');
  await run(320, 640, 'small');
  await run(1280, 800, 'computer');
} finally {
  server.kill();
}
console.log(`${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
