// Uses the whole app in a real browser, the way a person would, and checks what happens.
//
//   node project-planner/tests/app-test.mjs            every part (about half a minute)
//   node project-planner/tests/app-test.mjs order fit  only the parts with these names
//
// Needs Playwright with Chromium (already in Claude's cloud sessions). It serves the folder itself and leaves
// nothing behind. When a part fails, a picture of the screen is saved and its place is printed.
// Success ends with "… passed, 0 failed".

import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile, mkdtemp, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import os from 'node:os';
import { cleanAll, uid } from '../js/store.js';
import { readList, makeTasks } from '../js/read.js';
import { LESSONS } from '../js/lessons.js';
import { TERMS } from '../js/terms.js';
import { QUESTIONS } from '../js/practice.js';
import { SOURCES } from '../js/sources.js';

const { chromium } = createRequire(import.meta.url)('playwright');
const KEY = 'project-planner:v1', TODAY = '2026-12-21', root = fileURLToPath(new URL('../../', import.meta.url));
const shots = await mkdtemp(path.join(os.tmpdir(), 'planner-'));

// ---------- The folder, served the way GitHub Pages does it ----------
const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', png: 'image/png', woff2: 'font/woff2', webmanifest: 'application/manifest+json' };
const server = createServer(async (q, a) => {
  try {
    let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
    const file = path.join(root, path.normalize(p)), body = await readFile(file);
    a.writeHead(200, { 'content-type': TYPES[path.extname(file).slice(1)] || 'text/plain' }); a.end(body);
  } catch { a.writeHead(404); a.end('not found'); }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const APP = `http://127.0.0.1:${server.address().port}/project-planner/`;

// ---------- Counting ----------
let passed = 0; const failures = [];
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// ---------- A saved project to start from ----------
const POTLUCK = `# The place
1 | Pick a date | 0.5 days | none | must
2 | Reserve the park shelter | 1 day | after 1 | must
3 | Wait for the permit | 7 days | after 2 | must
# The people
4 | Make the flyer | 1 day | after 1 | must
5 | Hand out flyers | 2 days | after 4 | must | Sam
6 | Count who is coming | 0.5 days | after 5 | should
# The food
7 | Buy plates and drinks | 1 day | after 6 | must
8 | Rent a popcorn machine | 0.5 days | after 6 | could
# Finish
9 | Milestone: The potluck is over and the park is clean | 0 | after 3, 7, 8 | must
Risk | The city may be slow, so the permit might come too late | chance 2 | impact 3 | If it isn’t here by Jan 4, use the church lot`;
function project(text = POTLUCK, more = {}) {
  const read = readList(text), made = makeTasks(read);
  return { id: 'demo', name: 'Neighborhood potluck', goal: 'forty neighbors have eaten together and the park is clean', start: TODAY, due: null, tasks: made.tasks, unsure: made.unsure,
    notes: read.risks.map(r => ({ id: uid('n'), type: 'risk', ...r, on: TODAY })), ...more };
}
const saved = (...projects) => JSON.stringify({ v: 2, ...cleanAll({ projects }) });

// ---------- The AI server's stand-in: nothing is sent anywhere, and nothing costs money ----------
// `ai` says what it answers: { status, owner, draft }, or null when it can't be reached. Unless a part says otherwise, there's no AI yet.
const SERVER = 'https://project-planner.danyoonsignup.workers.dev', NO_AI = { status: { left: 0, why: 'setup' } }, AI = { status: { left: 2, why: '' } };
const said = (text, stop = 'end_turn') => [{ type: 'message_start', message: { usage: { input_tokens: 1400, output_tokens: 1 } } }, { type: 'content_block_delta', delta: { type: 'text_delta', text } }, ...(stop ? [{ type: 'message_delta', delta: { stop_reason: stop }, usage: { output_tokens: 3000 } }] : [])].map(e => `event: ${e.type}\ndata: ${JSON.stringify(e)}\n\n`).join('');
const PARTY = `# The food
1 | Choose a cake | 0.5 days | none | must
2 | Order the cake | 0.25 days | after 1 | must
3 | Wait for the cake | 2 days | after 2 | must
# The people
4 | Send the invitations | 1 day | none | should | Sam
# Finish
5 | Milestone: everyone has eaten cake | 0 | after 3, 4 | must
Risk | The baker may be full, so there might be no cake | chance 2 | impact 3 | Bake one
Assume | About 12 people are coming`;
// In the page: a draft that comes piece by piece, whenever the test says so.
const byHand = () => { const real = window.fetch; window.fetch = (url, more) => !/\/(draft|check)$/.test(url) ? real(url, more) : new Promise((yes, no) => {
  let c; const bytes = new TextEncoder(), body = new ReadableStream({ start: x => { c = x; } }), stop = () => { const e = new DOMException('stopped', 'AbortError'); c.error(e); no(e); };
  if (more.signal.aborted) return stop(); more.signal.addEventListener('abort', stop); const say = e => { const all = bytes.encode(`event: ${e.type}\ndata: ${JSON.stringify(e)}\n\n`); for (let i = 0; i < all.length; i += 2) c.enqueue(all.slice(i, i + 2)); };
  window.ai = { title: t => say({ type: 'content_block_delta', delta: { type: 'thinking_delta', thinking: `${t}\n` } }), text: t => say({ type: 'content_block_delta', delta: { type: 'text_delta', text: t } }), end: (stop = 'end_turn') => { say({ type: 'message_delta', delta: { stop_reason: stop }, usage: { output_tokens: 3000 } }); c.close(); }, breakOff: () => c.error(new TypeError('network')) };
  yes(new Response(body, { headers: { 'content-type': 'text/event-stream' } })); }); };

// ---------- One part: its own browser window, nothing shared with the others ----------
const browser = await chromium.launch();
// Two quick taps on one spot count as one for the app (js/ui.js, "Two quick taps"). Somebody who means both of them takes longer than that, and so do
// the checks: before a click near the last one, they wait. (page.mouse.click doesn't wait.)
const lastTap = () => addEventListener('click', e => { if (e.detail) window.lastTap = [e.timeStamp, e.clientX, e.clientY]; }, true);
{
  const page = await browser.newPage(), locator = Object.getPrototypeOf(page.locator('body')), click = locator.click; await page.close();
  locator.click = async function (...more) {
    for (let tries = 0; ; tries++) try { await this.scrollIntoViewIfNeeded(); break; } catch (e) { if (tries > 4 || !/not attached/.test(e.message)) throw e; }          // drawn again just now
    const b = await this.boundingBox(), [ago, x, y] = await this.page().evaluate(() => window.lastTap ? [performance.now() - lastTap[0], lastTap[1], lastTap[2]] : [1e9]);
    if (b && ago < 520 && Math.abs(b.x + b.width / 2 - x) < 40 && Math.abs(b.y + b.height / 2 - y) < 120) await new Promise(yes => setTimeout(yes, 520 - ago));
    await click.apply(this, more);
  };
}
async function part(name, { width = 360, height = 740, store = null, day = TODAY, more = {}, broken = null, ai = NO_AI } = {}, run) {
  const context = await browser.newContext({ viewport: { width, height }, ...(width < 900 ? { hasTouch: true, isMobile: true } : {}), acceptDownloads: true, ...more }), bad = [], server = { ...ai, asked: [], gone: !ai };
  const newTab = async store => {
    const page = await context.newPage(); page.setDefaultTimeout(4000); await page.addInitScript(lastTap);
    page.on('pageerror', e => bad.push(`error on the page: ${e.message}`));
    page.on('console', m => { if (m.type() === 'error' && !(broken && m.text().includes(broken))) bad.push(`in the console: ${m.text()}`); });      // broken: words of an error this part makes on purpose
    if (store) await page.addInitScript(([k, v]) => { if (!sessionStorage.seeded) { sessionStorage.seeded = '1'; localStorage.setItem(k, v); } }, [KEY, store]);
    await page.clock.setFixedTime(new Date(`${day}T10:00:00`));
    await page.route(`${SERVER}/**`, async r => {
      const what = new URL(r.request().url()).pathname.slice(1), body = r.request().postDataJSON(), a = typeof server[what] === 'function' ? server[what](body) : server[what]; server.asked.push([what, body]); if (server.wait) await (server.wait.then ? server.wait : new Promise(yes => setTimeout(yes, server.wait))); if (server.gone) return r.abort();
      await r.fulfill({ status: ['draft', 'check'].includes(what) && a?.error ? 429 : 200, headers: { 'access-control-allow-origin': '*' }, contentType: typeof a === 'string' ? 'text/event-stream' : 'application/json', body: typeof a === 'string' ? a : JSON.stringify(a ?? { error: 'address' }) });
    });
    return page;
  };
  const check = (what, got, want = true) => { if (same(got, want)) passed++; else failures.push(`${name}: ${what}\n      got  ${JSON.stringify(got)}\n      want ${JSON.stringify(want)}`); };
  const kitFor = page => {
    const top = async () => (await page.locator('dialog[open]').count()) ? page.locator('dialog[open]').last() : page.locator('body');
    const settle = () => page.waitForTimeout(60), words = async at => (await at.innerText()).replace(/\s*\n\s*/g, '\n').trim();
    const kit = {
      page, context, check, top, settle, words, server,
      another: async () => kitFor(await newTab()),                        // the same app in a second tab
      open: async (hash = '') => { await page.goto(APP + hash); await page.waitForSelector('main'); },
      tap: async (label, { exact = true, n = 0, role = 'button' } = {}) => { await (await top()).getByRole(role, { name: label, exact }).nth(n).click(); await settle(); if (/^Start/.test(label)) await kit.closeWork(); },
      // “Start” opens the sheet for writing things down (its own part is “work-down”). The other parts go on without it.
      closeWork: async () => { if (await page.locator('.work-sheet[open]').count()) { await page.locator('.work-sheet').getByRole('button', { name: 'Close', exact: true }).first().click(); await page.waitForTimeout(80); } },
      has: async (text, { exact = false } = {}) => (await (await top()).getByText(text, { exact }).count()) > 0,
      sees: async text => (await top()).getByText(text).first().waitFor().then(() => true, () => false),          // the same, for something that may take a moment
      sign: async (at = '.ask-ai .trouble') => { await page.locator(at).first().waitFor().catch(() => {}); return await page.locator(at).count() ? words(page.locator(at).first()) : ''; },
      finish: async () => (await page.locator('.finish-date').innerText()).trim(),
      toast: async () => { await page.waitForSelector('.toast.on', { timeout: 1500 }).catch(() => {}); return await page.locator('.toast.on').count() ? page.locator('.toast.on span').innerText() : ''; },
      act: async label => { await page.locator('.toast.on').getByRole('button', { name: label, exact: true }).click(); await settle(); },
      title: async () => (await page.locator('dialog[open]').count()) ? page.locator('dialog[open] h2').last().innerText() : '',
      sheets: () => page.locator('dialog[open]').count(),
      store: () => page.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY),
      one: async () => (await kit.store()).projects[0],
      task: async n => (await kit.one()).tasks.find(t => t.name === n),
      hash: () => page.evaluate(() => location.hash),
      back: async () => { await page.goBack({ timeout: 2000 }).catch(() => {}); await settle(); },
      day: async d => { await page.clock.setFixedTime(new Date(`${d}T10:00:00`)); await page.reload(); await page.waitForSelector('main'); },
    };
    return kit;
  };
  const page = await newTab(store);
  try { await run(kitFor(page)); } catch (e) {
    const file = path.join(shots, `${name}.png`); await page.screenshot({ path: file }).catch(() => {});
    const at = (e.stack || '').split('\n').find(l => l.includes('app-test.mjs') && !l.includes(' part ')) || '';
    failures.push(`${name}: stopped: ${e.message.replace(/\u001b\[\d+m/g, '').split('\n').slice(0, 9).join(' ')}\n      ${at.trim()}\n      picture: ${file}`);
  }
  check('no errors on the page', bad, []);
  await context.close();
}

// ---------- The parts ----------
// For writing things down: a task that's ready to start, and what's on its sheet
const WALL = saved(project('1 | Paint the wall | 2 days | none | must\n2 | Hang the shelves | 1 day | after 1 | must', { notes: [], unsure: undefined }));
const working = ({ page, task }) => ({ box: key => page.locator(`.work-sheet [data-key="${key}"]`), ask: async () => { await page.locator('.work-sheet [data-key=ask]').click(); await page.waitForTimeout(150); }, wall: () => task('Paint the wall'), verdict: () => page.locator('.verdict').first() });
// For the AI's parts: a new project, typed in up to its last step, and what's on the screen there
const fill = async ({ page, open, tap }, list = '', due = '2026-12-31') => { await open('#/new'); await page.getByLabel('Name').fill('Sam’s birthday'); await page.locator('main textarea').fill('everyone has eaten cake'); await tap('Next'); await page.getByLabel('Due').fill(due); await tap('Next'); await tap('Next'); if (list) await page.locator('[data-key=list]').fill(list); };
// Moves the draft that's written by hand: say('title' | 'text' | 'end' | 'breakOff', words)
const byHandSay = page => (what, x) => page.evaluate(([w, x]) => { window.ai[w](x); }, [what, x]).then(() => page.waitForTimeout(40));
// All the windows share one clipboard, so only one part at a time may use it. copied() gives what's in it after something is pressed.
let turn = Promise.resolve(); const alone = work => { const mine = turn.then(work); turn = mine.catch(() => {}); return mine; }, copied = (page, press) => alone(async () => { await press(); return page.evaluate(() => navigator.clipboard.readText()); });
// For what's pasted: the box, what it says it has read, the button that uses the list, and where the cursor or the focus is
const CLIPBOARD = { permissions: ['clipboard-read', 'clipboard-write'] }, ANSWER = `Sure! Here’s a plan:\n\n\`\`\`\n${PARTY}\n\`\`\`\n\nTell me if you want fewer tasks.`;
const boxes = ({ page, tap }, where = 'main') => { const box = which => page.locator(`${where} [data-key=${which}]`); return { box, count: async which => (await page.locator(`${where} [data-key=said-${which}]`).innerText()).trim(), main: () => page.locator(`${where} [data-key=use-list]`).innerText(), at: () => page.evaluate(() => { const e = document.activeElement; return e.dataset.key || e.className || e.tagName; }), use: async label => { await page.waitForTimeout(520); await tap(label); },          // right after “Look it over,” a tap doesn't count yet
  paste: async (which, text, over) => { await box(which).focus(); await box(which).evaluate((e, all) => e.setSelectionRange(all ? 0 : e.value.length, e.value.length), over === 'all'); await alone(async () => { await page.evaluate(x => navigator.clipboard.writeText(x), text); await page.keyboard.press('ControlOrMeta+v'); await page.waitForTimeout(30); }); await page.waitForTimeout(50); } }; };
// Two quick taps on one spot, whatever the first one puts there
const twoTaps = async (page, at, times = 2) => { await at.scrollIntoViewIfNeeded(); await page.waitForTimeout(520); const b = await at.boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2; for (let i = 0; i < times; i++) { await page.mouse.click(x + 3 * i, y - 2 * i); await page.waitForTimeout(110); } };
// A file of the app with a mistake in it, put there on purpose
const breaks = async (page, file, from, to) => page.route(`**/js/${file}*`, async r => { const text = await readFile(path.join(root, 'project-planner/js', file), 'utf8'); if (!text.includes(from)) throw new Error(`${file} has no “${from}”`); await r.fulfill({ contentType: 'text/javascript', body: text.replace(from, to) }); });
const heads = page => page.locator('.draft .fold-name, .draft .part .fold-name').allInnerTexts(), draftIt = page => page.locator('[data-key=draft-it]').click(), looks = page => page.locator('.draft [type=checkbox]').first().waitFor({ state: 'attached' });

// For “Walk me through it”: what's on the screen, “Next” (from the keyboard, or tapped, after the moment in which a second tap doesn't count), and the start with only a name
const walking = ({ page, open }) => { const key = k => page.locator(`main [data-key="${k}"]`), button = () => page.locator('main [data-key=next], main [data-key=use-list]').first(), tapNext = async () => { await page.waitForTimeout(520); await button().click(); await page.waitForTimeout(80); }, next = async () => { await button().press('Enter'); await page.waitForTimeout(60); };
  return { key, next, tapNext, h1: () => page.locator('h1').innerText(), begin: async (name = 'A website') => { await open(); await open('#/new/guide'); await key('name').fill(name); await next(); } }; };

const PARTS = {
  // Somebody new makes a first plan.
  async first() {
    await part('first', {}, async ({ page, open, tap, has, check, toast, finish, hash, back, one, store }) => {
      await open(); check('the first screen says what it’s for', await page.locator('h1').innerText(), 'Know what to do today, and when you’ll be done.');
      await tap('Plan a project', { role: 'link' });
      await tap('Next'); check('a name is needed', [await toast(), await hash()], ['Give it a name first.', '#/new']);
      await page.getByLabel('Name').fill('Neighborhood potluck'); await page.locator('main textarea').fill('forty neighbors have eaten together'); await tap('Next');
      await page.getByLabel('Due').fill('2026-12-01'); await tap('Next'); check('a due date before the start is caught', await toast(), 'It’s due before it starts. Check the two dates.');
      await page.getByLabel('Due').fill('2027-01-16'); await tap('Saturday'); await tap('Next');
      check('then the way of working: the first one is open, and says what it is', [await page.locator('h1').innerText(), await page.locator('.way-list [aria-pressed=true] strong').innerText(), await page.locator('.way-about').count(), await has('Plan it all first, then go through each stage once, in order.')], ['How do you want to work?', 'Waterfall', 1, true]); await tap('Next');
      await tap('Make the plan'); check('a task is needed', await toast(), 'Type at least one task.');
      await page.locator('[data-key=list]').fill('Pick a date, ½ day\nReserve the park shelter, 1 day\nWait for the permit, 6 days\nMake the flyer\nHost the potluck, 1 day');
      check('it says what it read', (await page.locator('[data-key=said-list]').innerText()).trim(), '5 tasks read, 4 lengths. 1 without a length.');
      await page.reload(); await page.waitForSelector('main'); check('a half-made plan is still there after a reload', (await page.locator('[data-key=list]').inputValue()).split('\n').length, 5);
      await tap('Make the plan'); await page.waitForSelector('.finish-date');
      // ½ + 1 + 5 + 1 + 1 = 8½ work days from December 21, Monday to Saturday
      check('the finish', await finish(), 'Wed, Dec 30'); check('and the room before it’s due', await has('15 work days to spare.'));
      const p = await one(); check('everything typed is kept', [p.name, p.goal, p.due, p.workdays, p.tasks.length], ['Neighborhood potluck', 'forty neighbors have eaten together', '2027-01-16', [1, 2, 3, 4, 5, 6], 5]);
      check('the half-made plan is gone', (await store()).draft ?? null, null);
      await back(); await page.waitForTimeout(250); check('Back skips the finished steps', [await page.locator('h1').innerText(), (await hash()).replace('#/', '')], ['Your projects', '']);
      check('and the project is on the list', await page.locator('.big-lines a').first().innerText(), 'Neighborhood potluck\nFinishes Wed, Dec 30. Next: Pick a date');
      await tap('Plan another', { role: 'link' }); check('another one starts empty', await page.getByLabel('Name').inputValue(), '');
    });
  },

  // The step where somebody picks a way of working: what each one is, three questions, and the plan opens in it
  async setup() {
    await part('setup', {}, async kit => { const { page, open, tap, check, title, one, words, back, sheets, hash, finish } = kit, picked = () => page.locator('.way-list [aria-pressed=true] strong').allInnerTexts(), about = () => words(page.locator('.way-about')), plan = async list => { await tap('Next'); await page.locator('[data-key=list]').fill(list); await tap('Make the plan'); await page.waitForSelector('.finish-date'); };
      const begin = async () => { await open(); await open('#/new'); await page.getByLabel('Name').fill('A website'); await tap('Next'); await tap('Next'); }, way = k => page.locator(`[data-key=way-${k}]`);
      await begin(); check('four ways, two of them agile', [await page.locator('.way-list strong').allInnerTexts(), await page.locator('.way-list li:has(.tag) strong').allInnerTexts()], [['Waterfall', 'Scrum', 'Kanban', 'Hybrid'], ['Scrum', 'Kanban']]);
      for (const k of ['scrum', 'kanban', 'hybrid', 'waterfall']) { await way(k).click(); await page.waitForTimeout(40); check(`${k}: it’s picked, only it is open, and it’s on the screen`, [(await picked()).join().toLowerCase(), await page.locator('.way-about').count(), /^What it is: .+\nFor example: .+/.test(await about()), await way(k).evaluate(e => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }), await page.evaluate(() => document.activeElement.dataset.key)], [k, 1, true, true, `way-${k}`]); }
      await tap('The full definition'); check('the definition has its source', [await title(), await page.locator('dialog blockquote, dialog q').count() > 0, await page.locator('dialog a[href^=http]').count() > 0], ['Waterfall', true, true]); await back();
      await page.locator('main .term').click(); await page.waitForTimeout(60); check('Agile is explained, too', await title(), 'Agile'); await back();
      await tap('Which one fits?'); await tap('New requests keep arriving'); check('the questions suggest one', [await words(page.locator('dialog .big-answer')), await page.locator('dialog .main').innerText()], ['Kanban', 'Use Kanban']); await tap('Use Kanban'); await page.waitForTimeout(120); check('and one tap picks it', [await sheets(), await picked()], [0, ['Kanban']]);
      await page.reload(); await page.waitForSelector('main'); check('it stays after a reload', await picked(), ['Kanban']); await plan('Draw it, 1 day\nBuild it, 2 days'); check('the plan opens as a board', [(await one()).method, await page.locator('.segments [aria-pressed=true]').innerText()], ['kanban', 'Kanban']); const days = await finish();
      await begin(); check('the next project starts with the first one again', await picked(), ['Waterfall']); await tap('Which one fits?'); await tap('It’s one project with an end'); await tap('Yes, most of them'); check('the one that’s picked already', await page.locator('dialog .main').innerText(), 'Keep Waterfall'); await tap('Keep Waterfall'); await page.waitForTimeout(120);
      await way('scrum').click(); await plan('Draw it, 1 day\nBuild it, 2 days'); check('the same tasks end on the same day', [await page.locator('.segments [aria-pressed=true]').innerText(), await finish()], ['Scrum', days]);
    });
  },

  // “Walk me through it”: a first project, one question on each screen, with the reasons
  'guide': () => Promise.all([part('guide', { more: CLIPBOARD }, async kit => { const { page, open, tap, check, title, one, words, back, hash, store, toast, has } = kit, { key, tapNext: next, h1 } = walking(kit);
    await open(); await tap('Walk me through it', { role: 'link' }); check('the first screen leads there', [await hash(), await h1()], ['#/new/guide', 'What’s the project?']);
    await next(); check('a name is needed', [await toast(), await hash()], ['Give it a name first.', '#/new/guide']); await key('name').fill('Paint the spare room'); await key('why').fill('so that my sister can stay over');
    const steps = [], tips = []; for (let n = 1; n <= 10; n++) {          // each step has its reason, and each reason its source
      await key('full-tip').click(); await page.waitForTimeout(80); tips.push(await page.locator('dialog figure, dialog blockquote').count() > 0 && await page.locator('dialog a[href^=http]').count() > 0); await back(); steps.push(await h1());
      if (n === 2) await key('goal').fill('the walls are blue'); if (n === 3) await key('out').fill('paint the ceiling'); if (n === 4) { await key('say').fill('Sam'); await key('touches').fill('the landlord'); } if (n === 5) await page.getByLabel('Due').fill('2027-01-29'); if (n === 6) await key('gives-work').click();
      if (n === 7) { await key('arrive-one').click(); await page.waitForTimeout(520); await key('steps-yes').click(); check('what fits is picked, and says why', [await page.locator('.way-list strong').allInnerTexts(), await has('This one fits.')], [['Waterfall'], true]); }
      if (n === 8) { await key('piece-0').fill('Blue walls'); await tap('Add another piece'); check('one more line, ready to type in', await page.evaluate(() => document.activeElement.dataset.key), 'piece-3'); await page.keyboard.type('A bed'); }
      if (n === 9) { check('a box for each piece', await page.locator('main textarea[data-key^=list]').evaluateAll(all => all.map(e => e.labels[0].querySelector('.field-name').textContent)), ['Blue walls', 'A bed']); await next(); check('a task is needed', [await toast(), await hash()], ['Type at least one task.', '#/new/guide/9']);
        await key('list').fill('Buy paint, 2 hours\nPaint the walls, 2 days'); await key('list-1').fill('Buy a bed, 1 day'); check('it counts them', (await key('said-list').innerText()).trim(), '3 tasks read, 3 lengths.'); }
      if (n === 10) { check('it pretends that it’s the due date', await has('Pretend it’s Jan 29'), true); await key('risk-0').fill('The landlord said no'); await key('plan-0').fill('paint it white'); }
      await next(); }
    check('ten questions, and each one has a source', [steps, tips.every(Boolean)], [['What’s the project?', 'How will you know it’s done?', 'What’s not part of it?', 'Who’s part of it?', 'When can you work on it?', 'If it gets tight, what gives first?', 'How do you want to work?', 'What will you have at the end?', 'What does each piece take?', 'Say it failed. What happened?'], true]);
    const PAGE = ['Paint the spare room', 'Why', 'so that my sister can stay over', 'It’s done when', 'the walls are blue', 'We won’t', 'Paint the ceiling', 'Who has the final say', 'Sam', 'Who else it touches', 'The landlord', 'When', 'Starts Dec 21, due Jan 29. Monday to Friday.', 'What gives first', 'How much gets done', 'The pieces', 'Blue walls; A bed (3 tasks)', 'What could go wrong', 'The landlord said no. If so: paint it white'];
    check('then all of it on one page', [await hash(), (await words(page.locator('.one-page'))).split('\n'), await page.locator('.left-empty').count(), await has('send it to Sam')], ['#/new/guide/11', PAGE, 0, true]); check('it says that it’ll be in the notes', await has('This page goes into its notes.'), true);
    const copy = await copied(page, () => key('copy-page').click()); check('which can be copied', [copy.split('\n')[0], copy.includes('Who has the final say: Sam'), await toast()], ['Paint the spare room', true, 'Copied. Paste it into a message.']);
    await key('page-4-Who has the final say').click(); await page.waitForTimeout(520); check('a tap on a line changes it', [await h1(), await key('next').innerText()], ['Who’s part of it?', 'Back to the page']); await key('say').fill('Kim'); await next(); check('and leads back', [await hash(), (await words(page.locator('.one-page'))).includes('Kim')], ['#/new/guide/11', true]);
    await key('page-9-The pieces').click(); await page.waitForTimeout(520); check('from the tasks, too', await key('use-list').innerText(), 'Back to the page'); await key('use-list').click(); await page.waitForTimeout(80); check('and Back goes to the step before', await hash(), '#/new/guide/11'); await page.locator('.head [aria-label=Back]').click(); await page.waitForTimeout(80); check('which is what could go wrong', [await hash(), await key('next').innerText()], ['#/new/guide/10', 'Next']); await next();
    await key('make').click(); await page.waitForSelector('.finish-date'); const p = await one(); check('the plan has all of it', [p.name, p.goal, p.due, p.method, p.tasks.map(t => [t.group, t.name, t.days])], ['Paint the spare room', 'the walls are blue', '2027-01-29', 'waterfall', [['Blue walls', 'Buy paint', .25], ['Blue walls', 'Paint the walls', 2], ['A bed', 'Buy a bed', 1]]]);
    check('and its notes have the page and the risk', p.notes.map(n => [n.type, n.who, n.text.split('\n')[0], n.plan ?? null]), [['decision', 'Kim', 'The project on one page: Paint the spare room', null], ['risk', '', 'The landlord said no', 'paint it white']]);
    check('nothing is left of the draft', [(await store()).draft, await page.evaluate(() => localStorage.getItem('project-planner:v1:guide'))], [null, null]); await back(); await page.waitForTimeout(300); check('Back passes all eleven steps', [await h1(), (await hash()).replace('#/', '')], ['Your projects', '']);
    await tap('Walk me through it', { role: 'link' }); check('the next one starts empty', [await key('name').inputValue(), await key('why').inputValue()], ['', '']);
  }), part('guide-least', {}, async kit => { const { page, open, check, one, words, has } = kit, { key, next, begin, h1 } = walking(kit);
    await begin(); check('nobody has to begin at the first step to see that it needs a name', await h1(), 'How will you know it’s done?'); for (let n = 2; n < 9; n++) await next(); check('without pieces, there’s one box', await page.locator('main textarea[data-key^=list]').count(), 1); await key('list').fill('Buy paint'); await next(); await next();
    check('what’s missing is only named', [(await words(page.locator('.one-page'))).split('\n'), await words(page.locator('.left-empty'))], [['A website', 'When', 'Starts Dec 21, no due date. Monday to Friday.', 'The work', '1 task'], 'Left empty: why, it’s done when, we won’t, who has the final say, who else it touches, what gives first, what could go wrong.']);
    await key('page-2-It’s done when').click(); await page.waitForTimeout(80); check('and can still be said', await h1(), 'How will you know it’s done?'); await key('goal').fill('it’s online'); await next(); check('nothing is promised about the notes', await has('goes into its notes'), false); await key('make').click(); await page.waitForSelector('.finish-date'); const p = await one(); check('a plan, and no page in its notes', [p.goal, p.tasks.length, p.notes], ['it’s online', 1, []]);
    await open(); await open('#/new/guide/7'); await page.waitForTimeout(120); check('a step without a name leads to the first one', await h1(), 'What’s the project?');
  }), part('guide-ways', {}, async kit => { const { page, open, tap, check, one, store } = kit, { key, next, begin, h1 } = walking(kit), say = async k => { await key(k).click(); await page.waitForTimeout(520); };
    // What was said before counts, so nobody is asked twice if there's a date that can't move
    for (const [way, due, gives, answers] of [['waterfall', '', '', ['arrive-one', 'steps-yes']], ['kanban', '', '', ['arrive-stream']], ['scrum', '', '', ['arrive-one', 'steps-no']], ['scrum', '2027-01-29', 'date', ['arrive-one', 'steps-no']], ['hybrid', '2027-01-29', 'work', ['arrive-one', 'steps-no']], ['hybrid', '2027-01-29', '', ['arrive-one', 'steps-no', 'firm-yes']]]) {
      await begin(); if (due) { await open('#/new/guide/5'); await page.getByLabel('Due').fill(due); await next(); } if (gives) { await open('#/new/guide/6'); await say(`gives-${gives}`); } await open('#/new/guide/7'); for (const a of answers) { check(`${way}: it asks “${a}”`, await key(a).count(), 1); await say(a); }
      check(`${way}: that’s the one`, [await page.locator('.way-list li.on').count(), (await store()).draft.method], [1, way]); await next(); await next(); await key('list').fill('Draw it, 1 day\nBuild it, 2 days'); await next(); await next(); await key('make').click(); await page.waitForSelector('.finish-date'); check(`${way}: the plan opens in it`, [(await one()).method, (await page.locator('.segments [aria-pressed=true]').innerText()).toLowerCase()], [way, way]); }
    await begin(); await open('#/new/guide/7'); await say('all-ways'); check('all four can be seen', await page.locator('.way-list strong').allInnerTexts(), ['Waterfall', 'Scrum', 'Kanban', 'Hybrid']); await say('way-kanban'); await next(); await tap('Back', { role: 'link' }); await page.waitForTimeout(80); check('the one that was picked stays', [await h1(), (await store()).draft.method], ['How do you want to work?', 'kanban']);
  }), part('guide-between', {}, async kit => { const { page, open, tap, check, one, store, hash } = kit, { key, next, h1 } = walking(kit);
    await open('#/new'); await page.getByLabel('Name').fill('A website'); await tap('Walk me through it'); check('from the short way to the long one, with the name', [await hash(), await key('name').inputValue()], ['#/new/guide', 'A website']); await key('why').fill('so that people find us'); await next(); await key('goal').fill('it’s online'); await next(); await next(); await key('say').fill('me'); await next();
    await open('#/new/4'); check('the short way’s box has room for a list', (await key('list').boundingBox()).height > 190); await open('#/new/guide/5');
    await page.reload(); await page.waitForSelector('main'); await open(); await tap('Finish the plan you started', { role: 'link' }); check('it goes on where it stopped', await h1(), 'When can you work on it?'); await page.locator('.head [aria-label=Back]').click(); await page.waitForTimeout(80); check('and its Back arrow leads to the step before', [await h1(), await key('say').inputValue()], ['Who’s part of it?', 'me']);
    await open('#/new/guide'); await tap('Use the short way'); check('back to the short one, with everything', [await hash(), await h1(), await page.locator('main textarea').inputValue()], ['#/new', 'What’s the project?', 'it’s online']); await open(); check('which is where it goes on now', await page.locator('.hero .main').getAttribute('href'), '#/new'); await open('#/new');
    for (let i = 0; i < 3; i++) await tap('Next'); await key('list').fill('Draw it, 1 day'); await tap('Make the plan'); await page.waitForSelector('.finish-date'); check('nothing that was said is lost', (await one()).notes.map(n => [n.type, n.who, n.text.includes('Why: so that people find us')]), [['decision', 'Me', true]]);
    await open(); await open('#/new/guide'); await key('why').fill('no name yet'); await page.waitForTimeout(40); await page.getByRole('button', { name: 'Start over' }).count() || await page.reload(); await tap('Start over'); check('starting over stays on this way', [await hash(), await key('why').inputValue(), (await store()).draft], ['#/new/guide', '', null]); await kit.act('Undo'); check('and can be undone', await key('why').inputValue(), 'no name yet');
  }), part('guide-old-tab', {}, async kit => { const { page, open, check, store, back } = kit, { key, begin, h1 } = walking(kit);
    // A tab from before there was this way saves over the draft without what was said
    await begin(); await key('goal').fill('it’s online'); await open('#/new/guide/3'); await key('out').fill('sell anything'); await page.evaluate(k => { const d = JSON.parse(localStorage.getItem(k)); delete d.draft.guide; d.draft.name = 'Renamed in the old tab'; localStorage.setItem(k, JSON.stringify(d)); }, KEY);
    await page.reload(); await page.waitForSelector('main'); check('it comes back', [await key('out').inputValue(), await h1()], ['sell anything', 'What’s not part of it?']); await open('#/new/guide'); check('with what the old tab changed', await key('name').inputValue(), 'Renamed in the old tab');
  }), part('guide-ai', { ai: { ...AI, draft: said(`${PARTY}\nRisk | The oven may break, so there’s no cake | chance 2 | impact 3 | Buy one`) } }, async kit => { const { page, open, tap, check, one, server, words, hash, has, toast } = kit, { key, next, begin } = walking(kit);
    await begin(); await open('#/new/guide/8'); await key('piece-0').fill('The food'); await key('piece-1').fill('The people'); await next(); await key('list').fill('Order the cake'); await draftIt(page); await looks(page); const { goal, typed } = server.asked.find(a => a[0] === 'draft')[1].project;
    check('the AI gets the pieces with what’s typed under them', [goal, typed], ['', '# The food\nOrder the cake\n# The people']); check('and what it wrote can be looked over right there', [await hash(), await heads(page), await page.locator('[data-key^=keep-]').count(), await page.locator('.draft ~ .row-buttons .main').innerText()], ['#/new/guide/9', await heads(page), 5, 'Next']);
    await tap('Next'); await page.waitForTimeout(80); check('its risks are named at the next step', await has('The AI’s draft has 2 risks in it already.'), true); await next(); check('the page counts its tasks', (await words(page.locator('.one-page'))).includes('The food; The people'), true); await key('make').click(); await page.waitForSelector('.finish-date'); const p = await one(); check('and the plan has them', [p.tasks.length, p.notes.map(n => n.type), p.unsure], [5, ['risk', 'risk', 'note'], 'draft']);
  }), part('guide-safe', {}, async kit => { const { page, open, check } = kit, { key, begin } = walking(kit), evil = '<img src=x onerror="window.hacked=1"><b>Bold</b>';
    await begin(); for (const [n, keys] of [[1, ['name', 'why']], [2, ['goal']], [3, ['out']], [4, ['say', 'touches']], [8, ['piece-0']], [9, ['list']], [10, ['risk-0', 'plan-0']]]) { await open(`#/new/guide/${n}`); for (const k of keys) await key(k).fill(evil); }
    for (const n of [9, 11]) { await open(`#/new/guide/${n}`); check(`typed code stays text at step ${n}`, [await page.evaluate(() => window.hacked ?? null), await page.locator('main b:text-is("Bold"), main img').count()], [null, 0]); }
  }), part('guide-quick', {}, async kit => { const { page, check, hash, store } = kit, { key, begin } = walking(kit);
    await begin(); await twoTaps(page, key('next')); check('two quick taps on “Next” don’t skip a question', await hash(), '#/new/guide/3'); await kit.open('#/new/guide/6'); await twoTaps(page, key('gives-date')); check('and two on an answer pick it', (await store()).draft.guide.gives, 'date'); await page.waitForTimeout(520); await key('gives-date').click(); check('a tap on it later takes it back', (await store()).draft.guide.gives, '');
  })]),

  // A new project that somebody doesn't want after all, and two quick taps on a slow phone
  'over': () => Promise.all([part('over', { ai: { ...AI, draft: said(PARTY) } }, async kit => { const { page, open, tap, check, toast, act, store, hash, words } = kit, again = () => page.getByRole('button', { name: 'Start over' }), name = page.getByLabel('Name');
    await open('#/new'); check('nothing typed yet: nothing to start over', await again().count(), 0); await fill(kit, 'Bake a cake'); await draftIt(page); await looks(page); await page.evaluate(() => { location.hash = '#/new'; }); await page.waitForTimeout(60); await again().click(); await page.waitForTimeout(80);
    check('everything is gone, and what the AI wrote, too', [await name.inputValue(), await toast(), (await store()).draft, (await store()).answers, await again().count()], ['', '“Sam’s birthday” is gone.', null, {}, 0]); await act('Undo'); check('undo brings it back', [await name.inputValue(), Object.keys((await store()).answers).length], ['Sam’s birthday', 1]); for (let i = 0; i < 3; i++) await tap('Next'); check('with its draft', [await hash(), (await words(page.locator('.draft-head'))).split('.')[0]], ['#/new/4', 'Here’s a draft\n5 tasks']);
  }), part('over-broken', { store: JSON.stringify({ v: 1, projects: [], draft: { id: 'half', name: 'Bad', goal: '', start: TODAY, due: '', workdays: [1, 2, 3, 4, 5], daysOff: [], list: 'Bake a cake' } }), broken: 'boom' }, async ({ page, open, tap, check, words, toast, store }) => {
    await breaks(page, 'ask.js', 'export function withoutRequest(text) {', 'export function withoutRequest(text) { throw new Error("boom");'); await open('#/new/4'); check('a last step that doesn’t open has a way out', (await words(page.locator('main'))).split('\n'), ['This screen didn’t open', 'The app made a mistake here. Your plans are still saved.', 'Save a backup file', 'Your projects', 'Start over']);
    await tap('Start over'); await page.waitForTimeout(80); check('and it leads to an empty first step', [await page.locator('h1').innerText(), await page.getByLabel('Name').inputValue(), await toast(), (await store()).draft], ['What’s the project?', '', '“Bad” is gone.', null]);
  }), part('over-twice', {}, async kit => { const { page, tap, check, store } = kit, twice = key => page.locator(key).evaluate(b => { b.click(); b.click(); });
    await fill(kit, 'Bake a cake, 1 day'); await twice('[data-key=use-list]'); await page.waitForSelector('.finish-date'); check('two taps on “Make the plan” make one plan', (await store()).projects.length, 1);
    await kit.open('#/p/' + (await store()).projects[0].id + '/tasks'); await tap('Paste a list'); await page.locator('dialog [data-key=list]').fill(PARTY); await twoTaps(page, page.locator('dialog [data-key=use-list]')); await page.waitForTimeout(80); check('and two on “Look it over” don’t add anything yet', [await kit.title(), (await store()).projects[0].tasks.length], ['Here’s a draft', 1]);
    await tap('Add these'); await page.waitForTimeout(80); await page.locator('.toast.on button').evaluate(b => { b.click(); b.click(); }); await page.waitForTimeout(80); check('and two on “Undo” undo it once', [(await store()).projects[0].tasks.length, await page.locator('.toast.on').count()], [1, 0]);
  }), part('over-quick', { ai: AI, store: saved(project('A one, 1 day\nB two, 1 day\nC three, 1 day\nD four, 1 day')) }, async kit => { const { page, open, tap, check, store, one, title, hash, sheets } = kit, button = name => page.getByRole('button', { name, exact: true }).last(), days = async () => (await store()).draft.workdays;
    // Two quick taps on one spot are one, whatever the first one has put there
    await fill(kit, `Buy ice\n${PARTY}`); await tap('Look it over'); await looks(page); await twoTaps(page, button('Add it')); check('two on “Add it” add it, and make no plan yet', [await hash(), (await store()).projects.length, await kit.has('6 tasks.')], ['#/new/4', 1, true]);
    const food = page.locator('.draft details', { hasText: 'The food' }), cake = food.locator('.pick', { hasText: 'Choose a cake' }); await twoTaps(page, food.locator('summary')); check('two on a part open it', await food.evaluate(e => e.open), true); await twoTaps(page, cake.locator('span').first()); check('two on a task leave it out', [await cake.locator('input').isChecked(), await kit.has('5 tasks.')], [false, true]);
    await twoTaps(page, page.getByRole('link', { name: 'Back' })); check('two on “Back” go back twice', await hash(), '#/new/2'); await open('#/new'); await twoTaps(page, button('Next')); check('two on “Next” don’t skip a step', await hash(), '#/new/2');
    const saturday = button('Saturday'); await twoTaps(page, saturday); check('two on a day turn it on', [await saturday.getAttribute('aria-pressed'), await days()], ['true', [1, 2, 3, 4, 5, 6]]); await twoTaps(page, saturday, 3); check('and three turn it off', await days(), [1, 2, 3, 4, 5]);
    await saturday.focus(); for (const key of ['Enter', 'Tab', 'Enter']) { await page.keyboard.press(key); await page.waitForTimeout(80); } check('quick keys all count', await days(), [0, 1, 2, 3, 4, 5, 6]);
    { const b = await saturday.boundingBox(); await page.waitForTimeout(520); for (let i = 0; i < 3; i++) { await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await page.waitForTimeout(290); } check('somebody who goes on tapping, three times a second: the third one counts again', await days(), [0, 1, 2, 3, 4, 5, 6]); }
    const at = await button('Next').boundingBox(), x = at.x + at.width / 2; await page.waitForTimeout(520); await page.mouse.click(x, at.y - 6); await page.waitForTimeout(80); await page.mouse.click(x, at.y + 6); await page.waitForTimeout(80); check('a tap beside a button, and right after it one on it: that one counts', await hash(), '#/new/3');
    await open('#/p/demo'); await twoTaps(page, button('Start: A one')); check('two on “Start” don’t finish the task, too', (await one()).tasks[0].status, 'doing'); await kit.closeWork(); await tap('Done: A one'); check('and after a moment “Done” works', (await one()).tasks[0].status, 'done');
    await open('#/p/demo/tasks'); for (const name of ['Paste a list', 'Let AI draft it']) { await twoTaps(page, page.locator('main').getByRole('button', { name, exact: true }), 3); check(`three on “${name}” leave it open`, [await title(), (await one()).tasks.length], [name, 4]); await tap('Close'); await page.waitForTimeout(80); }
    await tap('Check the order'); await twoTaps(page, button('Next')); check('two on “Next” don’t skip a question', await page.locator('.kicker').innerText(), '2 of 2'); await twoTaps(page, page.locator('dialog .sheet-head button')); await page.waitForTimeout(80); check('and two on the way out close only that', [await sheets(), await hash()], [0, '#/p/demo/tasks']);
    const back = await page.getByRole('link', { name: 'Back' }).boundingBox(); await tap('More for this project'); await page.waitForTimeout(520); for (let i = 0; i < 2; i++) { await page.mouse.click(back.x + 20, back.y + 20); await page.waitForTimeout(130); } check('two beside a sheet close it, and don’t go back from there', [await sheets(), await hash()], [0, '#/p/demo/tasks']);
    await twoTaps(page, page.getByRole('button', { name: /^B two/ }).first()); check('two on a task open it, and change nothing in it', [await title(), await page.locator('dialog .task-name').inputValue(), (await one()).tasks[1].status], ['Task', 'B two', 'todo']);
  })]),

  // The most important habit: what really has to come first?
  async order() {
    await part('order', { store: saved(project('Pick a date, ½ day\nReserve the park shelter, 1 day\nWait for the permit, 1 week\nMake the flyer, 1 day\nHand out flyers, 2 days\nHost the potluck, 1 day')) }, async ({ page, open, tap, check, toast, act, finish, one, has, title, back, top }) => {
      await open('#/p/demo'); check('one after the other', await finish(), 'Mon, Jan 4');
      check('the tip', await has('The app assumed each task waits for the one above it.'));
      await tap('Check the order'); check('the first question', await page.locator('.ask').innerText(), 'What has to be finished before you can start “Reserve the park shelter”?');
      const box = name => page.locator('dialog[open]').getByRole('checkbox', { name, exact: true });
      await tap('Next'); await tap('Next'); check('the third', await page.locator('.ask').innerText(), 'What has to be finished before you can start “Make the flyer”?');
      await box('Wait for the permit').click(); check('nothing picked is fine', await has('Nothing picked, so it can start any time.'));
      await box('Pick a date').click(); check('the finish moves as you answer', await page.locator('dialog .sheet-foot').innerText(), 'Finishes Dec 29, up from Jan 4\nBack\nNext');
      await back(); check('closing in the middle keeps it', await toast(), 'Saved so far. You can pick it up where you left off. The finish moves up to Dec 29.');
      await tap('Check the order'); check('and it goes on from there', await page.locator('.kicker').innerText(), '3 of 5');
      await tap('Next'); await tap('Next'); check('a task that nothing waits for is offered', await box('Wait for the permit').count(), 1);
      await box('Wait for the permit').click(); await tap('Next'); check('the last screen is honest about a later date', [await page.locator('.big-answer').innerText(), await has('Finishes Dec 30, moved from Dec 29. That’s closer to the truth.')], ['That’s the order.', true]);
      await tap('Done'); check('nobody asks about the order again', [(await one()).unsure ?? null, await has('The app assumed')], [null, false]);
      await act('Undo'); check('undo', (await one()).unsure, 'app');
      await tap('Why?'); check('the reason behind the tip', (await title()).length > 5); check('with its source', await (await top()).locator('.quote a').count() > 0);
    });
    await part('order-ai', { store: saved(project()) }, async ({ open, tap, has, check, page, one }) => {
      await open('#/p/demo'); check('a drafted list gets its own tip', await has('If an AI drafted this list, go through the order once.'));
      await page.locator('[data-key=tab-coach]').click(); check('the plan check asks too', await page.locator('.findings h3').first().innerText(), 'Has anybody checked the order?');
      await tap('It’s fine'); check('and takes no for an answer', [(await one()).unsure ?? null, await has('Has anybody checked the order?')], [null, false]);
    });
  },

  // Doing the work, day by day.
  async work() {
    await part('work', { store: saved(project()) }, async ({ page, open, tap, check, toast, act, finish, one, task, day, has, title }) => {
      await open('#/p/demo'); check('the finish', await finish(), 'Tue, Dec 29');
      await tap('Save as the baseline'); check('the baseline', [(await one()).baseline.finish, await toast()], ['2026-12-29', 'Saved. This plan finishes Dec 29, and you’ll see it as thin grey lines from now on.']);
      await tap('Start: Pick a date'); check('started', [(await task('Pick a date')).status, (await task('Pick a date')).startedOn], ['doing', TODAY]);
      await day('2026-12-23'); check('two days later the date has moved by itself', await finish(), 'Thu, Dec 31'); check('and says from where', await has('The baseline said Dec 29.'));
      await tap('Done: Pick a date'); check('done today, the way the plan had it by then, so nothing moves', [await toast(), await finish(), await page.locator('.toast.on button').allInnerTexts()], ['Done: Pick a date.', 'Thu, Dec 31', ['Finished earlier?', 'Undo']]);
      await act('Finished earlier?'); await page.locator('[data-key=date-doneOn]').fill(TODAY); await page.locator('[data-key=date-doneOn]').blur(); await tap('Close'); check('it was done two days ago', await toast(), 'Saved. The finish moves up to Dec 30.');
      await act('Write why'); check('a change note opens with the words in it', [await title(), await page.locator('dialog textarea').first().inputValue()], ['Change', 'The finish moved from Dec 31 to Dec 30 because ']);
      await tap('Save'); check('left as it was, there’s nothing to save yet: it waits for the reason', [await title(), await page.evaluate(() => document.activeElement.tagName), (await one()).notes.length], ['Change', 'TEXTAREA', 1]);
      await page.keyboard.press('Escape'); await page.waitForTimeout(80); check('and closing it keeps nothing', (await one()).notes.length, 1);
      await tap('Start: Reserve the park shelter'); await tap('Done: Reserve the park shelter');
      check('a wait starts by itself', [(await task('Wait for the permit')).status, await toast()], ['doing', 'Done: Reserve the park shelter. The wait has started: “Wait for the permit.”']);
      await act('Undo'); check('undo puts both back', [(await task('Reserve the park shelter')).status, (await task('Wait for the permit')).status], ['doing', 'todo']);
      await tap('Done: Reserve the park shelter');
      await tap('Start: Make the flyer'); await tap('Done: Make the flyer'); check('what’s done on the day it began was done today, so nobody asks', await page.locator('.toast.on button').allInnerTexts(), ['Undo']);
      for (const name of ['Wait for the permit', 'Hand out flyers', 'Count who is coming', 'Buy plates and drinks', 'Rent a popcorn machine']) { if (await page.getByRole('button', { name: `Start: ${name}` }).count()) await tap(`Start: ${name}`); await tap(`Done: ${name}`); }
      check('the milestone is reached by itself', (await task('The potluck is over and the park is clean')).status, 'done');
      await open('#/p/demo/tasks'); await page.locator('.fold-name', { hasText: 'Finished' }).click(); await page.getByRole('button', { name: /^Buy plates and drinks/ }).click(); await page.locator('dialog [data-key=fold-task-more] summary').click(); await tap('It isn’t done after all'); await tap('Close');
      check('a task that isn’t done after all takes the milestone behind it along', [(await task('Buy plates and drinks')).status, (await task('The potluck is over and the park is clean')).status, (await task('The potluck is over and the park is clean')).doneOn, await toast()], ['todo', 'todo', null, 'Saved. “The potluck is over and the park is clean” isn’t done either. The finish moves to Dec 24.']);
      await act('Undo'); check('undo puts both back where they were', [(await task('Buy plates and drinks')).status, (await task('The potluck is over and the park is clean')).status], ['done', 'done']); await open('#/p/demo');
      check('the project is finished, next to what was planned', [await page.locator('.finish-label').innerText(), await has('Every task is done.'), await has('The baseline said Dec 29.')], ['Finished', true, true]);
      await tap('Write down what you learned'); await tap('Save'); check('the three questions alone aren’t a note', [await title(), (await one()).notes.length], ['Note', 1]); await page.keyboard.type('start the permit sooner'); await tap('Save'); check('the last note', (await one()).notes[0].text.endsWith('start the permit sooner'));
    });
  },

  // A due date, and what to do when the plan doesn't fit.
  async fit() {
    await part('fit', { store: saved(project(POTLUCK.replace('the permit | 7 days', 'the permit | 2 days'))) }, async ({ page, open, tap, check, has, toast, act, finish, one, sheets }) => {
      await open('#/p/demo'); await tap('Set one'); await page.getByLabel('Due date').fill('2026-12-25'); check('the answer shows right away', await has('½ day late.'));
      await tap('Use this date'); check('saved', [(await one()).due, await has('½ day late.'), await sheets()], ['2026-12-25', true, 0]);
      await tap('Make it fit'); const ways = await page.locator('.ways strong').allInnerTexts();
      check('every way that makes it comes before moving the date', [ways.length > 2, ways.at(-1)], [true, 'Move the due date to Dec 28']); check('the cheapest comes first', ways[0], 'Leave out “Rent a popcorn machine”'); check('no must is offered for leaving out', ways.some(w => /Leave out “(Pick|Reserve|Make|Hand|Buy)/.test(w)), false);
      const first = await page.locator('.ways .gets').first().innerText(); check('the first one makes the date', /on time$/.test(first));
      await tap(`Use this: ${ways[0]}`); check('and does what it said', [`Finishes ${await finish()}, on time`, await has('late.')], [first, false]);
      await act('Undo'); check('undo', await finish(), 'Mon, Dec 28');
      await tap('Make it fit'); await tap('Use this: move the due date'); check('moving the date', [(await one()).due, await has('Nothing to spare.')], ['2026-12-28', true]);
    });
    await part('fit-over', { store: saved(project('1 | Bake the cake | 1 day | none\n2 | Event: The party | 1 day | after 1 | must | on 2026-12-21\n3 | Clean up | 1 day | after 2', { notes: [] })) }, async ({ page, open, tap, check, has, one }) => {
      await open('#/p/demo'); for (const n of ['Bake the cake']) { await tap(`Start: ${n}`); await tap(`Done: ${n}`); } await tap('Yes, it’s done').catch(() => {}); await open('#/p/demo/tasks'); if ((await one()).tasks[1].status !== 'done') { await page.getByRole('button', { name: /^The party/ }).click(); await tap('Done'); }
      await open('#/p/demo'); await tap('Set one'); await page.getByLabel('Due date').fill('2026-12-21'); check('a due date on a day that’s over with isn’t called “nothing to spare”', [await has('“The party” was that day, so nothing that’s left can be late for it.'), await has('It fits, with nothing to spare.')], [true, false]);
      await page.getByLabel('Due date').fill('2026-12-23'); check('another day counts as always: today was the party, and tomorrow somebody cleans up', await has('1 work day to spare.'));
    });
    await part('fit-musts', { store: saved(project('Paint the walls, 3 days\nPaint the trim, 2 days\nMove the bed back, 1 day', { due: '2026-12-22' })) }, async ({ open, tap, has, check, title, page, one }) => {
      await open('#/p/demo'); await tap('Make it fit'); check('when everything is a must, it says so', await has('Every task is marked as a must.'));
      await tap('Mark what could go'); check('and helps sort them', await title(), 'What could go?'); await page.locator('[data-key^=mark-][data-key$=could]').nth(1).click(); await tap('Close'); check('kept', (await one()).tasks[1].priority, 'could');
    });
  },

  // Paint dries on Sunday, too.
  async wait() {
    const shelves = `1 | Paint the wall | 5 days | none | must
2 | Wait for the paint to dry | 2 days | after 1 | must
3 | Hang the shelves | 1 day | after 2 | must
4 | Order the lamp | 1 day | none | must | Sam
5 | Wait for the lamp | 5 business days | after 4 | must
6 | Hang the lamp | 1 day | after 3, 5 | must`;
    await part('wait', { store: saved(project(shelves, { notes: [], unsure: undefined })) }, async ({ page, open, tap, check, toast, finish, task }) => {
      const says = name => page.locator(`.bar-row[aria-label^="${name}"]`).getAttribute('aria-label'), box = name => page.locator(`.bar-row[aria-label^="${name}"] .bar`).evaluate(b => { const t = b.parentElement.getBoundingClientRect(), r = b.getBoundingClientRect(); return [r.left - t.left, r.right - t.left].map(x => Math.round(x * 10) / 10); });
      const edit = async name => { await open('#/p/demo/tasks'); await tap(new RegExp(`^${name}`), { exact: undefined }); };
      await open('#/p/demo');
      check('painted on Friday, dry on Sunday, shelves on Monday', [await says('Paint the wall'), await says('Wait for the paint'), await says('Hang the shelves'), await finish()], ['Paint the wall, Dec 21–25, can’t slip', 'Wait for the paint to dry, Dec 26–27, can’t slip', 'Hang the shelves, Dec 28, can’t slip', 'Tue, Dec 29']);
      const [paint, dry, hang] = [await box('Paint the wall'), await box('Wait for the paint'), await box('Hang the shelves')];
      check('the hollow bar fills the weekend between them', [Math.abs(dry[0] - paint[1]) < 1, Math.abs(hang[0] - dry[1]) < 1, Math.round((dry[1] - dry[0]) / (paint[1] - paint[0]) * 10) / 10], [true, true, .4]);
      check('5 business days is a week on the calendar', [(await task('Wait for the lamp')).days, await says('Wait for the lamp')], [7, 'Wait for the lamp, Dec 22–28, can’t slip']);
      await edit('Wait for the paint');
      check('its length is asked in days on the calendar', await page.locator('dialog .field .hint').first().innerText(), 'In days, weekends too. Think of the last time.');
      check('it has no note, so nothing says it does: there’s only a place for one', await page.locator('dialog [data-key=write]').innerText(), 'Write something down');
      check('and one tap can make it a week', await page.locator('dialog .field').first().getByRole('button').allInnerTexts(), ['½', '1', '2', '3', '7', '14']);
      await tap('7 days, a week'); check('a week from Saturday ends on Friday, and the weekend after it is spare', await page.locator('dialog .state p').innerText(), 'Dec 26 – Jan 1. It can take until Jan 3. That’s 2 days of float, weekends included.');
      await tap('Close'); check('the finish', [await toast(), await open('#/p/demo').then(finish), await says('Wait for the paint'), await says('Hang the shelves')], ['Saved. The finish moves to Jan 5.', 'Tue, Jan 5', 'Wait for the paint to dry, Dec 26 – Jan 1, can take until Jan 3', 'Hang the shelves, Jan 4, can’t slip']);
      const tail = await page.locator('.bar-row[aria-label^="Wait for the paint"] .tail').evaluate(b => Math.round(b.getBoundingClientRect().right - b.parentElement.getBoundingClientRect().left)); check('its thin line goes up to Monday morning, when the shelves begin', Math.abs(tail - (await box('Hang the shelves'))[0]) <= 1);
      await edit('Wait for the lamp'); check('a wait with room says how long it can take', await page.locator('dialog .state p').innerText(), 'Dec 22–28. It can take until Jan 4. That’s 7 days of float, weekends included.');
      check('and why it’s 7 days is in its note', await page.locator('dialog [data-key=write]').innerText(), 'See the note'); await tap('See the note'); check('one tap away', [await page.locator('dialog [data-key=note]').inputValue(), await page.locator('dialog [data-key=done-when]').count()], ['5 business days', 0]);
      await page.goBack(); await open('#/p/demo'); check('more help wouldn’t change this one, so nothing says it would', await page.getByText('any number of helpers').count(), 0);
      await tap('Scrum'); const line = name => page.locator('.items li', { hasText: name }).locator('small').innerText(); check('in a sprint, a wait has its length, too', await line('Wait for the paint'), '7 days of waiting');
      await tap('Start: Order the lamp'); await tap('Done: Order the lamp'); check('and once it has begun, the day it’s over', [await line('Wait for the lamp'), await line('Paint the wall')], ['Waiting until Dec 28', '5 days']);
    });
    // Friday evening the wall was finished, and the paint began to dry. Now it's Monday.
    await part('wait-help', { store: saved(project('1 | Paint the wall | 2 days | none | must\n2 | Paint the door | 2 days | none | must\n3 | Wait for the paint to dry | 2 days | after 1, 2 | must', { notes: [], unsure: undefined })) }, async ({ page, open, tap, check, finish }) => {
      const help = () => page.locator('.view .hint', { hasText: 'helpers' }).allInnerTexts();
      await open('#/p/demo'); check('one person paints until Thursday, two until Tuesday: what more help would change is said in dates', [await finish(), await help()], ['Sat, Dec 26', ['With any number of helpers, it could be done on Dec 24. With the people on it now, it’s Dec 26.']]);
      await open('#/p/demo/tasks'); await tap(/^Paint the door/, { exact: undefined }); await page.locator('dialog').getByLabel('Someone else’s name').fill('Sam'); await page.keyboard.press('Tab'); await tap('Close'); await open('#/p/demo'); check('with a second person it’s that day, and nothing is left to say', [await finish(), await help()], ['Thu, Dec 24', []]);
    });
    const wall = project('1 | Paint the wall | 1 day | none | must\n2 | Wait for the paint to dry | 2 days | after 1 | must\n3 | Wait for the lamp | none | must\n4 | Hang the lamp | 1 day | after 2, 3 | must', { notes: [], unsure: undefined, start: '2026-12-18' });
    wall.tasks = wall.tasks.map((t, i) => i > 1 ? t : { ...t, startedOn: '2026-12-18', ...(i ? { status: 'doing' } : { status: 'done', doneOn: '2026-12-18' }) });
    await part('wait-over', { store: saved(wall) }, async ({ page, open, tap, check }) => {
      await open('#/p/demo/coach'); check('dry since Sunday evening: the coach asks', await page.getByText('Is the wait over for “Wait for the paint to dry”?').count(), 1);
      await open('#/p/demo/tasks'); const ask = page.locator('.ask-length'); check('a wait without a length: weekends count, and a week is one tap', [await ask.locator('span').first().innerText(), await ask.getByRole('button').allInnerTexts()], ['How many days, weekends too?', ['½', '1', '2', '3', '7', '14']]);
      await open('#/p/demo'); await tap('Done: Wait for the paint to dry'); await page.locator('.fold-name', { hasText: 'Finished' }).click();
      check('done on Monday: it took the whole weekend', await page.locator('.done-list li', { hasText: 'Wait for the paint' }).locator('small').innerText(), 'Dec 18–21, guess 2 days, took 3 days');
    });
    await part('wait-up', { store: saved(wall) }, async ({ page, open, tap, check, finish, one }) => {
      const line = () => page.locator('.today li, .items li, .cards li', { hasText: 'Wait for the paint' }).first().locator('small').innerText();
      await open('#/p/demo'); check('dry since Sunday evening, and nobody has said so: it’s in nobody’s way', [await line(), await finish(), await page.locator('.bar-row[aria-label^="Wait for the paint"]').getAttribute('aria-label')], ['Should be over by now', 'Tue, Dec 22', 'Wait for the paint to dry, Dec 18–20, can take until Dec 21']);
      await tap('Scrum'); const scrum = await line(); await tap('Kanban'); check('Scrum and Kanban say it, too', [scrum, await line()], ['Should be over by now', 'Waiting, day 3. Should be over by now']);
      await open('#/p/demo/tasks'); await tap(/^Wait for the paint/, { exact: undefined }); check('its own page says what to do', await page.locator('dialog .state p').innerText(), 'Dec 18–20. Its time is up. If it isn’t over yet, give it more days.');
      await tap('7 days, a week'); check('not dry yet', await page.locator('dialog .state p').innerText().then(t => t.slice(0, 10)), 'Dec 18–25.');
      await page.locator('[data-key=date-startedOn]').fill('2026-12-16'); await page.locator('[data-key=date-startedOn]').blur(); check('it began earlier than that', [await page.locator('dialog .field-name').first().innerText(), await page.locator('dialog .state p').innerText().then(t => t.slice(0, 10))], ['Waiting since', 'Dec 16–23.']);
      await page.locator('[data-key=date-startedOn]').fill('2026-12-30'); await page.locator('[data-key=date-startedOn]').blur(); check('but not on a day that’s still to come', await page.locator('[data-key=date-startedOn]').inputValue(), '2026-12-16');
      await tap('Close'); check('kept', await one().then(p => [p.tasks[1].startedOn, p.tasks[1].days]), ['2026-12-16', 7]);
    });
    // Finished on Friday, ticked off on Monday: the paint has been drying since Friday.
    const late = { ...wall, tasks: wall.tasks.slice(0, 2).concat({ ...wall.tasks[3], needs: [wall.tasks[1].id] }).map((t, i) => ({ ...t, ...(i ? { status: 'todo', startedOn: null } : { status: 'doing', doneOn: null }) })) };
    await part('wait-earlier', { store: saved(late) }, async ({ page, open, tap, check, toast, finish, one, words }) => {
      const doneOn = async on => { const box = page.locator('[data-key=date-doneOn]'); await box.fill(on); await box.blur(); };
      await open('#/p/demo'); await tap('Done: Paint the wall'); check('ticked off on Monday, the paint begins to dry on Monday', [await toast(), await finish()], ['Done: Paint the wall. The wait has started: “Wait for the paint to dry.”', 'Thu, Dec 24']);
      check('unless it was finished earlier', await page.locator('.toast.on button').allInnerTexts(), ['Finished earlier?', 'Undo']);
      await tap('Finished earlier?'); check('its page opens', [await page.locator('dialog .task-name').inputValue(), await page.locator('dialog .state p').innerText()], ['Paint the wall', 'Finished Dec 21. Started Dec 18.']);
      await doneOn('2026-12-24'); check('not on a day that’s still to come', await page.locator('[data-key=date-doneOn]').inputValue(), '2026-12-21');
      await doneOn('2026-12-18'); await page.locator('dialog').getByRole('button', { name: 'Close' }).first().click(); await page.waitForTimeout(80);
      check('on Friday: the wait goes along, and the shelves can go up today', [await toast(), await finish(), await one().then(p => p.tasks.map(t => [t.status, t.startedOn, t.doneOn]))], ['Saved. The finish moves up to Dec 21.', 'Mon, Dec 21', [['done', '2026-12-18', '2026-12-18'], ['doing', '2026-12-18', null], ['todo', null, null]]]);
      await tap('Undo'); check('and back again', await one().then(p => p.tasks[1].startedOn), TODAY);
    });
    // The same for a milestone: it was reached on Saturday, and somebody says so on Monday. It has one day, not a first and a last one.
    await part('reached', { store: saved(project('1 | Buy ice | 1 day | none | must\n2 | The ice is here | 0 days | after 1 | must\n3 | Make lemonade | 1 day | none | must', { notes: [], unsure: undefined })) }, async ({ page, open, tap, check, one, closeWork }) => {
      const line = () => page.locator('.done-list li', { hasText: 'The ice is here' }).locator('small').innerText();
      await open('#/p/demo'); await tap('Start: Buy ice'); await tap('Done: Buy ice'); await open('#/p/demo/tasks'); await page.locator('.fold-name', { hasText: 'Finished' }).click(); const was = await line(); await page.getByRole('button', { name: /^The ice is here/ }).click();
      check('its page says when it was reached', [was, await page.locator('dialog .state p').innerText()], ['Dec 21', 'Reached Dec 21.']);
      await page.locator('[data-key=date-doneOn]').fill('2026-12-19'); await page.locator('[data-key=date-doneOn]').blur(); await tap('Close'); check('and it can have been earlier', [await line(), await one().then(p => [p.tasks[1].startedOn, p.tasks[1].doneOn])], ['Dec 19', ['2026-12-19', '2026-12-19']]);
      // Work that's going turns out to be a milestone. It waits for what it needs, like any other, and its page says so right away.
      await page.getByRole('button', { name: /^Make lemonade/ }).click(); await page.locator('dialog').getByRole('button', { name: 'Start', exact: true }).click(); await page.waitForTimeout(80); await closeWork();
      await page.locator('[data-key=quick-add]').fill('Buy lemons, 2 days'); await page.keyboard.press('Enter'); await page.waitForTimeout(80); await page.getByRole('button', { name: /^Make lemonade/ }).click(); await page.locator('dialog [data-key=add-need]').click(); await page.locator('dialog').last().getByRole('checkbox', { name: 'Buy lemons' }).click(); await tap('Use these');
      await page.locator('dialog [data-key=fold-task-more] summary').click(); await tap('Milestone'); const early = await page.locator('dialog .state p').innerText().then(t => t.slice(0, 7)); await tap('Close'); check('a milestone is never half done', [early, await one().then(p => p.tasks.filter(t => t.name === 'Make lemonade').map(t => [t.kind, t.status, t.startedOn])[0])], ['Dec 23.', ['milestone', 'todo', null]]);
    });
    // “Done” on a task's page, though nobody ever tapped “Start.” In the morning, the next task could still begin today. In the afternoon it's today's work, and it stays that.
    for (const [hour, says] of [['10', ['Tue, Dec 22', 'Wed, Dec 23']], ['15', ['Wed, Dec 23', 'Wed, Dec 23']]]) await part(`wait-noon-${hour}`, { store: saved(project('1 | Sort the books | 1 day | none | must\n2 | Move the shelf | 1 day | after 1 | must\n3 | Put them back | 1 day | after 2 | must', { notes: [], unsure: undefined })) }, async ({ page, open, tap, check, finish, one, day }) => {
      await page.clock.setFixedTime(new Date(`${TODAY}T${hour}:00:00`)); await open('#/p/demo'); const was = await finish();
      await open('#/p/demo/tasks'); await tap(/^Sort the books/, { exact: undefined }); await page.locator('dialog').getByRole('button', { name: 'Done', exact: true }).click(); await page.waitForTimeout(80);
      await open('#/p/demo'); const then = await finish(), kept = await one().then(p => [p.tasks[0].status, p.tasks[0].startedOn, !!p.tasks[0].thatDay]); await day('2026-12-22'); await open('#/p/demo'); check(`ticked off at ${hour}:00: the finish then, and the next morning`, [was, then, await finish(), kept], ['Wed, Dec 23', ...says, ['done', null, hour === '15']]);
    });
    // Work and waiting, typed into one line
    await part('wait-typed', { store: saved(project('1 | Buy paint | 1 day | none | must', { notes: [], unsure: undefined })) }, async ({ page, open, check, toast, one }) => {
      await open('#/p/demo/tasks'); await page.locator('[data-key=quick-add]').fill('Paint the wall, 1 day, then wait 2 days'); await page.keyboard.press('Enter'); const says = await toast();
      check('one line, two tasks, and both are named', [says, await one().then(p => p.tasks.slice(-2).map(t => [t.name, t.kind, t.days, t.needs.length]))], ['Added “Paint the wall” and “Wait.”', [['Paint the wall', 'work', 1, 0], ['Wait', 'wait', 2, 1]]]);
    });
    // The first version counted waiting in work days, and kept a week of it as 5.
    const first = JSON.parse(saved(project('1 | Paint the wall | 1 day | none | must\n2 | Wait for the shelves | 5 days | after 1 | must\n3 | Hang the shelves | 1 day | after 2 | must', { notes: [], unsure: undefined }))); first.v = 1;
    await part('wait-first', { store: JSON.stringify(first) }, async ({ page, open, tap, check, store, finish, one }) => {
      const kept = () => page.evaluate(() => JSON.parse(localStorage.getItem('project-planner:v1'))).then(d => [d.v, d.projects[0].tasks[1].days]);
      await open('#/p/demo'); check('a plan from the first version keeps its finish', await finish(), 'Tue, Dec 29'); await open('#/p/demo/tasks'); await tap(/^Wait for the shelves/, { exact: undefined }); check('a week of waiting is a week', await page.locator('dialog .field').first().getByRole('button', { pressed: true }).getAttribute('aria-label'), '7 days, a week');
      await tap('Close'); await open('#/p/demo'); await tap('Start: Paint the wall'); check('and it’s kept that way', await kept(), [3, 7]); await page.reload(); await page.waitForTimeout(80); check('once', [await finish(), (await one()).tasks[1].days], ['Tue, Dec 29', 7]);
    });
  },
  // Everything leads up to a day that doesn't move.
  async event() {
    const wedding = `1 | Book the hall | 1 day | none | must
2 | Wait for the invitations to be printed | 5 days | after 1 | must
3 | Choose the flowers | 1 day | after 1 | could
4 | Host the wedding | 1 day | after 2, 3 | must
5 | Return the chairs | 1 day | after 4 | must`, due = '2027-01-30';
    await part('event', { store: saved(project(wedding, { due, notes: [], unsure: undefined })) }, async ({ page, open, tap, has, check, toast, act, finish, one, task, title, sheets, day }) => {
      const about = () => page.locator('.finish > p:nth-of-type(3)').innerText(), label = () => page.locator('.finish-label').innerText();
      await open('#/p/demo'); check('something that sounds like a big day gets a question', await page.locator('.tip p').innerText(), '“Host the wedding” is planned for Dec 28, as soon as it can be. Does it happen on Jan 30?');
      await tap('Yes, on Jan 30'); check('yes: the day becomes the big date, a Saturday too', [await label(), await finish(), await about(), (await task('Host the wedding')).on], ['Host the wedding', 'Sat, Jan 30', '24 work days to spare.', due]);
      check('what comes after it isn’t red', await page.locator('.bar.red').count(), 0); check('it has a mark of its own', [await page.locator('.bar.event').count(), await has('Event, on its own day')], [1, true]);
      await act('Undo'); check('undo', [await label(), (await task('Host the wedding')).kind], ['Finishes', 'work']);
      await tap('No'); check('no: it doesn’t ask again', [await page.locator('.tip').count(), await page.reload().then(() => page.waitForSelector('.tip')).then(() => has('Does it happen on'))], [0, false]);
      await open('#/p/demo/coach'); check('and the coach doesn’t either', await has('happen on Jan 30?'), false);
      const edit = async name => { await open('#/p/demo/tasks'); await tap(new RegExp(`^${name}`), { exact: undefined }); }, more = () => page.locator('[data-key=fold-task-more] summary').click(), foot = () => page.locator('dialog .sheet-foot p').innerText(), on = () => page.getByLabel('What day is it?');
      await edit('Host the wedding'); await more(); await tap('Event'); check('changing the kind by hand: the due date is filled in, and there’s no “Not before”', [await title(), await on().inputValue(), await page.getByLabel('Not before').count()], ['Event', due, 0]);
      await tap('Close'); check('it says how that leaves the plan', [await toast(), (await task('Host the wedding')).kind], ['Saved.', 'event']);
      await edit('Host the wedding'); await on().fill('2027-02-06'); check('the footer has the room before it', await foot(), '29 days to spare, up from 24 days\nClose');
      await tap('Close'); check('the due date goes along with a new day', [(await one()).due, await toast()], ['2027-02-06', 'Saved. 29 days to spare now.']); await act('Undo'); check('and comes back with it', (await one()).due, due);

      await open('#/p/demo'); await tap('More for this project'); await tap('Name, dates and days off'); await page.getByLabel('Due', { exact: true }).fill('2027-01-02'); check('settings count toward the day too', await page.locator('dialog .sheet-foot b').innerText(), '4 days to spare');
      await tap('Close'); check('a new due date takes the event along', [(await task('Host the wedding')).on, await toast()], ['2027-01-02', 'Saved. “Host the wedding” moved to Jan 2, too.']);
      await tap('More for this project'); await tap('Name, dates and days off'); await page.getByLabel('Due', { exact: true }).fill('2026-12-26'); await tap('Close'); check('too close: how much is missing, in red', [await about(), await page.locator('.finish .late').innerText()], ['1 day short. The work before it ends Dec 26.', '1 day short.']);
      await tap('Make it fit'); const ways = await page.locator('.ways strong').allInnerTexts(); check('a Saturday wedding can move to a later Saturday, not to a Tuesday', ways.at(-1), 'Move “Host the wedding” to Sat, Jan 2'); check('every other way out gets it ready in time', (await page.locator('.ways .gets').allInnerTexts()).slice(0, -1).every(g => g.startsWith('Ready in time')));
      await tap('Use this: move the event'); check('and the due date moves along', [(await one()).due, (await task('Host the wedding')).on, await about()], ['2027-01-02', '2027-01-02', '4 work days to spare.']);

      await tap('Kanban'); check('an event isn’t a card', await page.locator('.card strong', { hasText: 'Host the wedding' }).count(), 0); await tap('Hybrid'); check('it’s with the firm dates', await page.locator('.stones li').first().innerText(), 'Host the wedding\nEvent, Jan 2'); await tap('Scrum'); check('in sprints, the room is counted the same way', await about(), '4 work days to spare.'); await tap('Waterfall');
      await day('2027-01-04'); check('once the day has passed, it asks', [await about(), await has('short.')], ['That day has passed. Did it happen?', false]); await tap('Yes, it’s done'); check('done, on its own day', [(await task('Host the wedding')).status, (await task('Host the wedding')).doneOn], ['done', '2027-01-02']);
      check('what’s left isn’t late', [await label(), await about()], ['Finishes', '“Host the wedding” was Jan 2. This comes after it.']);
    });
    await part('event-new', { store: saved(project('Write the talk, 3 days', { due: null, notes: [], unsure: undefined })) }, async ({ page, open, tap, has, check, task, one, back }) => {
      await open('#/p/demo/tasks'); await page.getByLabel('A new task').fill('Give the talk on January 7'); await page.keyboard.press('Enter'); await page.waitForTimeout(80);
      check('a task typed with “on” and a day is an event', [(await task('Give the talk')).kind, (await task('Give the talk')).on], ['event', '2027-01-07']); check('and says so in the list', await has('Event, Jan 7'));
      await open('#/p/demo'); check('without a due date, a day that everything leads up to still is the big date', [await page.locator('.finish-label').innerText(), await page.locator('.finish-date').innerText()], (await one()).tasks[1].needs.length ? ['Give the talk', 'Thu, Jan 7'] : ['Finishes', 'Thu, Jan 7']);
    });
  },

  // The same tasks, four ways.
  async ways() {
    await part('ways', { store: saved(project(POTLUCK, { unsure: undefined })) }, async ({ page, open, tap, check, one, title, has, toast, sheets, task }) => {
      await open('#/p/demo');
      await tap('Scrum'); check('Scrum', [(await one()).method, await page.locator('.sprint h2').innerText()], ['scrum', 'This sprint']);
      await tap('1 week'); check('one-week sprints', [(await one()).sprintWeeks, await page.locator('.sprint-head span').innerText()], [1, 'Dec 21–27']);
      await tap('Write it'); check('a sprint goal, no longer than what’s kept', [await title(), await page.locator('dialog textarea').getAttribute('maxlength'), cleanAll({ projects: [{ name: 'A', sprintGoals: { [TODAY]: 'x'.repeat(900) } }] }).projects[0].sprintGoals[TODAY].length], ['Sprint goal', '600', 600]); await page.locator('dialog textarea').fill('invite everybody on the street'); await tap('Save'); check('kept with its sprint', (await one()).sprintGoals, { [TODAY]: 'invite everybody on the street' });
      await tap('Write it'); await page.locator('dialog textarea').fill('Somebody else has checked it'); await tap('Save'); check('the Definition of Done', (await one()).doneRule, 'Somebody else has checked it');
      await tap('Kanban'); check('Kanban', await page.locator('.column-head h2').allInnerTexts(), ['Doing', 'Ready', 'Done']);
      await tap('2 at most'); await tap('1'); check('the limit', (await one()).wipLimit, 1);
      await tap('Start: Pick a date'); await tap('Done: Pick a date'); await tap('Start: Make the flyer'); await tap('Start: Reserve the park shelter');
      check('over the limit, it asks first', [await title(), (await task('Reserve the park shelter')).status], ['You already have 1 going', 'todo']);
      await tap('Start it anyway'); check('and lets you', [(await task('Reserve the park shelter')).status, await sheets()], ['doing', 0]);
      await tap('Hybrid'); check('Hybrid shows the milestones', await page.locator('.stones strong').allInnerTexts(), ['The potluck is over and the park is clean']);
      await tap('Add a milestone'); await page.locator('dialog .task-name').fill('The flyers are out'); await page.getByLabel('Firm date').fill('2026-12-22');
      await page.locator('dialog [data-key=add-need]').click(); await page.locator('dialog').last().getByRole('checkbox', { name: 'Hand out flyers' }).click(); await tap('Use these'); await tap('Add it');
      check('a firm date that won’t hold shows in red', await page.locator('.stones .late').count(), 1);
      await tap('Which one fits?'); await tap('It’s one project with an end'); await tap('No, I’ll learn as I go'); await tap('No'); check('three questions pick a way', await page.locator('.big-answer').innerText(), 'Scrum');
      await tap('Use Scrum'); await page.reload(); await page.waitForSelector('main'); check('and it’s still there after a reload', await page.locator('.segments [aria-pressed=true]').innerText(), 'Scrum');
    });
  },

  // Whatever is half typed or picked stays, even if the phone is turned or another tab saves something in the meantime.
  async keep() {
    const turn = async page => { await page.setViewportSize({ width: 1000, height: 500 }); await page.waitForTimeout(80); await page.setViewportSize({ width: 360, height: 740 }); await page.waitForTimeout(80); };
    await part('keep', { store: saved(project()) }, async ({ page, open, tap, check, one, toast }) => {
      const box = page.locator('[data-key=quick-add]'); await open('#/p/demo/tasks'); await box.click(); await page.keyboard.type('Find a gri');
      await turn(page); check('a half-typed task is still there after turning the phone, and so is the cursor', [await box.inputValue(), await page.evaluate(() => document.activeElement.dataset.key)], ['Find a gri', 'quick-add']);
      const other = await page.context().newPage(); await other.clock.setFixedTime(new Date(`${TODAY}T10:00:00`)); await other.goto(`${APP}#/p/demo`); await other.getByRole('button', { name: 'Start: Pick a date' }).click(); await page.waitForTimeout(200);
      check('and after another tab saved something', [await box.inputValue(), await page.getByRole('button', { name: /^Pick a date.*going/ }).count()], ['Find a gri', 1]);
      await page.locator('[data-key=tab-plan]').click(); await page.waitForTimeout(60); await page.locator('[data-key=tab-tasks]').click(); await page.waitForTimeout(60); check('and after a look at the plan', await box.inputValue(), 'Find a gri');
      await box.press('End'); await page.keyboard.type('ll, 1 day'); await page.keyboard.press('Enter'); await page.waitForTimeout(80); check('once it’s added, the box is empty', [await box.inputValue(), (await one()).tasks.some(t => t.name === 'Find a grill' && t.days === 1)], ['', true]);
      await box.fill('Hang the lights, 1 day, after 30'); await page.keyboard.press('Enter'); await page.waitForTimeout(80); check('a link that can’t be made is mentioned', await toast(), 'Added “Hang the lights.” 1 link pointed at a task that isn’t there. Check the order.');
      await tap('Paste a list'); await page.locator('dialog [data-key=list]').fill('Borrow tables, 1 day, after 2\nReturn tables, 1 day, after 1, 9'); await tap('Add these'); check('in a pasted list, too', (await toast()).replace(/ The finish.*/, ''), 'Added 2 tasks. The list went round in a circle, so 1 link had to go. 1 link pointed at a task that isn’t there. Check the order.');
    });
    await part('keep-round', {}, async ({ page, open, tap, check }) => {
      const at = async () => [await page.locator('.practice .kicker').innerText(), await page.locator('.question h2').innerText()];
      const right = async () => { const ask = await page.locator('.question h2').innerText(); await page.getByRole('button', { name: QUESTIONS.find(x => x.ask === ask).answers[0], exact: true }).click(); };
      await open('#/practice'); await right(); await tap('Next'); const where = await at(); check('the second question', where[0], '2 of 5'); await turn(page); check('turning the phone doesn’t start the round over', await at(), where);
      await page.getByRole('link', { name: 'Back' }).click(); await page.waitForTimeout(80); await page.goto(`${APP}#/practice`); await page.waitForTimeout(80); check('coming back goes on with it', await at(), where);
      for (let i = 0; i < 4; i++) { await right(); await tap('Next'); } const end = page.locator('.practice h2'); check('the end', await end.innerText(), 'All 5. Nice work.'); await turn(page); check('still there after turning the phone', await end.innerText(), 'All 5. Nice work.');
      await page.goto(`${APP}#/learn`); await page.waitForTimeout(80); await page.goto(`${APP}#/practice`); await page.waitForTimeout(80); check('after that, coming back starts a new round', (await at())[0], '1 of 5');
    });
    await part('keep-day', {}, async ({ page, open, tap, check, one, toast }) => {
      const day = page.getByLabel('A day off', { exact: true }); await open('#/new'); await page.getByLabel('Name').fill('Room'); await tap('Next');
      await page.locator('.fold summary').click(); await day.fill('2026-12-24'); await tap('Add'); await day.fill('2026-12-25'); await tap('Saturday'); check('a picked day stays picked while something else changes', await day.inputValue(), '2026-12-25');
      await tap('Next'); await tap('Next'); await page.locator('[data-key=list]').fill('Paint, 4 days'); await tap('Make the plan'); await page.waitForSelector('.finish-date'); check('and going on without “Add” still counts it', (await one()).daysOff, ['2026-12-24', '2026-12-25']);
      await tap('More for this project'); await page.getByRole('button', { name: 'Name, dates and days off' }).click(); await page.waitForTimeout(80); await page.locator('dialog .fold summary', { hasText: 'Days off' }).click(); await day.fill('2026-12-28'); await tap('Close'); check('closing the settings, too', [(await one()).daysOff, await toast()], [['2026-12-24', '2026-12-25', '2026-12-28'], 'Saved.']);
    });
  },

  // The app says so when there's no room for more tasks, and nothing that was typed is lost.
  async many() {
    const lots = n => Array.from({ length: n }, (_, i) => `Task ${i + 1}, 1 day`).join('\n'), said = n => `That would make ${n} tasks, and the app can plan 500 in one project. Put the rest in another one.`;
    await part('many', { store: saved(project(lots(499), { unsure: undefined, notes: [] })) }, async ({ page, open, tap, check, one, toast, sheets }) => {
      const box = page.locator('[data-key=quick-add]'), list = page.locator('dialog [data-key=list]'), much = async () => (await one()).tasks.length;
      await open('#/p/demo/tasks'); await tap('Paste a list'); await list.fill('One\nTwo'); await tap('Add these'); check('one too many in a list: said on top of the sheet, and the list is still there', [await toast(), await page.locator('dialog .toast.on').count(), await list.inputValue(), await sheets(), await much()], [said(501), 1, 'One\nTwo', 1, 499]);
      check('the message can be read', await page.locator('.toast.on').evaluate(e => { const r = e.getBoundingClientRect(), at = document.elementFromPoint(r.left + 30, r.top + r.height / 2); return e.contains(at); }));
      await list.fill('One'); await tap('Add these'); check('the 500th fits', [await much(), (await toast()).startsWith('Added 1 task.')], [500, true]);
      await box.fill('One more'); await page.keyboard.press('Enter'); await page.waitForTimeout(80); check('the 501st doesn’t, and stays in the box', [await toast(), await box.inputValue(), await much()], [said(501), 'One more', 500]);
      await open('#/p/demo'); await tap('Hybrid'); await tap('Add a milestone'); check('and no sheet opens for one that couldn’t be saved', [await toast(), await sheets()], [said(501), 0]);
    });
    await part('many-new', {}, async ({ page, open, tap, check, toast, hash, store }) => {
      await open('#/new'); await page.getByLabel('Name').fill('Big'); await tap('Next'); await tap('Next'); await tap('Next'); await page.locator('[data-key=list]').evaluate((el, text) => { el.value = text; el.dispatchEvent(new Event('input', { bubbles: true })); }, lots(501)); await tap('Make the plan'); check('a new project says it before it’s made', [await toast(), await hash(), (await store()).projects.length], [said(501), '#/new/4', 0]);
    });
  },

  // Adding, changing and removing tasks, and everything about closing a sheet.
  async tasks() {
    await part('tasks', { store: saved(project(POTLUCK, { unsure: undefined })) }, async ({ page, open, tap, check, toast, act, one, task, title, sheets, back, has, hash, top, closeWork }) => {
      await open('#/p/demo/tasks');
      await page.locator('[data-key=quick-add]').fill('Call the caterer, half a day'); await page.keyboard.press('Enter'); await page.waitForTimeout(80);
      check('typed in one line', [(await task('Call the caterer')).days, await toast()], [0.5, 'Added “Call the caterer.”']);
      check('ready for the next one', await page.evaluate(() => document.activeElement.dataset.key), 'quick-add');
      await act('Set the order'); check('its own sheet', [await title(), await page.locator('dialog .task-name').inputValue()], ['Task', 'Call the caterer']);
      await tap('3 days'); await page.locator('dialog [data-key=add-need]').click(); check('a second sheet on top', await sheets(), 2);
      await page.locator('dialog').last().getByRole('checkbox', { name: 'Count who is coming' }).click(); await tap('Use these');
      await page.locator('dialog').getByLabel('Someone else’s name').fill('Ana'); await page.keyboard.press('Tab');
      await page.locator('dialog [data-key=fold-task-more] summary').click(); await page.waitForTimeout(80); await tap('Could have'); await back();
      const t = await task('Call the caterer'), n = await task('Count who is coming'); check('Back closes the sheet, and everything is kept', [t.days, t.needs, t.who, t.priority, await sheets(), await hash()], [3, [n.id], 'Ana', 'could', 0, '#/p/demo/tasks']);
      // Several ways to close
      const row = page.getByRole('button', { name: /^Pick a date/ });
      await row.click(); await page.keyboard.press('Escape'); await page.waitForTimeout(80); check('Escape closes it', await sheets(), 0);
      await row.click(); await page.waitForTimeout(80); await page.mouse.click(180, 20); await page.waitForTimeout(80); check('a tap beside it closes it', await sheets(), 0);
      await row.click(); await page.waitForTimeout(80); await page.evaluate(() => { const b = document.querySelector('dialog [aria-label=Close]'); b.click(); b.click(); b.click(); }); await page.waitForTimeout(150); check('three quick taps on the X only close it', [await sheets(), await hash()], [0, '#/p/demo/tasks']);
      await row.click(); await page.waitForTimeout(80); await page.evaluate(() => { const b = [...document.querySelectorAll('dialog button')].find(x => x.textContent === 'Start'); b.click(); b.click(); }); await page.waitForTimeout(200); check('and two quick taps on Start start it once', [(await task('Pick a date')).status, await sheets(), await hash()], ['doing', 1, '#/p/demo/tasks']); await closeWork();
      // On hold, and gone
      await page.getByRole('button', { name: /^Call the caterer/ }).or(page.locator('.fold-name', { hasText: 'Everything else' })).first().click(); if (!await sheets()) await page.getByRole('button', { name: /^Call the caterer/ }).click();
      await tap('Put it on hold'); await tap('Close'); check('on hold', [(await task('Call the caterer')).status, await page.locator('.fold-name', { hasText: 'On hold' }).count()], ['hold', 1]);
      const before = (await one()).tasks.length; await page.getByRole('button', { name: /^Reserve the park/ }).click(); await tap('Delete'); check('deleted', [(await one()).tasks.length, (await one()).tasks.some(x => x.needs.length && x.name === 'Wait for the permit' && x.needs[0] === undefined)], [before - 1, false]);
      check('what waited for it now waits for what it waited for', (await task('Wait for the permit')).needs, [(await task('Pick a date')).id]);
      await act('Undo'); check('undo', (await one()).tasks.length, before);
      await tap('Paste a list'); await page.locator('dialog [data-key=list]').fill('Borrow tables, 1 day\nReturn tables, 1 day'); await tap('Add these'); check('a pasted list', [(await one()).tasks.length, await toast()], [before + 2, 'Added 2 tasks.']);
      // A length asked for right on the list
      await page.locator('[data-key=quick-add]').fill('Find a grill'); await page.keyboard.press('Enter'); await page.waitForTimeout(80); await page.getByRole('group', { name: 'Length of Find a grill' }).getByRole('button', { name: 'half a day' }).click(); await page.waitForTimeout(80); check('one tap gives it a length', (await task('Find a grill')).days, 0.5);
    });
  },

  async notes() {
    await part('notes', { store: saved(project()) }, async ({ page, open, tap, check, one, toast, act, has, title }) => {
      await open('#/p/demo/notes');
      await tap('Decision'); await page.locator('dialog textarea').fill('We’ll use the church lot, because the park is booked.'); await tap('Save'); check('a decision', [(await one()).notes[0].type, (await one()).notes[0].on], ['decision', TODAY]);
      await tap('Risk'); await page.locator('dialog textarea').first().fill('It may rain, so we would need a roof'); await tap('3 High', { n: 0 }); await tap('3 High', { n: 1 }); check('chance times impact', await has('3 × 3 = 9.')); check('typing isn’t lost when a number is picked', await page.locator('dialog textarea').first().inputValue(), 'It may rain, so we would need a roof'); await tap('Save');
      const risk = (await one()).notes[0]; check('a risk', [risk.type, risk.chance, risk.impact], ['risk', 3, 3]);
      check('the biggest risk is first', (await page.locator('[data-key^=note-] .note-text').first().innerText()), 'It may rain, so we would need a roof');
      await page.getByRole('button', { name: /^It may rain/ }).click(); await tap('It happened: make it an issue'); check('it becomes an issue', await title(), 'Issue'); await tap('Close'); check('kept', (await one()).notes.find(n => n.id === risk.id).type, 'issue');
      await page.getByRole('button', { name: /^It may rain/ }).click(); await tap('Mark it solved'); await tap('Close'); check('solved', (await one()).notes.find(n => n.id === risk.id).closed, true);
      const many = (await one()).notes.length; await page.getByRole('button', { name: /^It may rain/ }).click(); await tap('Delete'); check('deleted', (await one()).notes.length, many - 1); await act('Undo'); check('undo', (await one()).notes.length, many);
      await tap('Note'); await tap('Close'.replace('Close', 'Save')); check('an empty note isn’t saved', [(await title()), (await one()).notes.length], ['Note', many]);
    });
  },

  // The trainer.
  async learn() {
    await part('learn', {}, async ({ page, open, tap, check, title, sheets, back, has, store, hash, top }) => {
      await open('#/tips'); check('ten stages', await page.locator('.fold').count(), 10);
      await page.locator('.fold summary').first().click(); await page.locator('.fold[open] [data-key^=lesson-]').first().click(); const t = await title(); check('a tip opens', LESSONS.some(l => l.title === t));
      check('with a reason, something to try and a source', [await page.locator('dialog .reading').count(), await page.locator('dialog .try').count(), await page.locator('dialog .quote a').count() > 0], [1, 1, true]);
      const href = await page.locator('dialog .quote a').first().getAttribute('href'); check('the source link is one from the list', Object.values(SOURCES).some(s => href.startsWith(s.url.split('#')[0].slice(0, 40))));
      await tap('Next tip'); check('the next one', [await title() !== t, await sheets()], [true, 1]);
      await page.locator('dialog .word-row .term').first().click(); await page.waitForTimeout(80); check('a word opens on top', await sheets(), 2); await back(); check('Back returns to the tip', await sheets(), 1); await back(); check('and then to the list', [await sheets(), await hash()], [0, '#/tips']);
      check('it remembers what was read', Object.keys((await store()).read).length, 2); check('and shows it', await page.locator('.read').count(), 2);
      await open('#/words'); const find = async (q, want) => { await page.getByLabel('Find a word').fill(q); check(`searching “${q}”`, (await page.locator('.word-list mark').allInnerTexts())[0], want); };
      await find('float', 'Float'); await find('slack', 'Float'); await find('wip', TERMS.find(x => x.id === 'wip').word); await find('gantt', TERMS.find(x => /gantt/i.test(x.word)).word);
      await page.getByLabel('Find a word').fill('zzz'); check('nothing found', await has('Nothing for “zzz.” Try a shorter word.'));
      await open('#/sources'); check('every source is listed with a link', await page.locator('.sources li > a[href^="https://"]').count(), Object.keys(SOURCES).length);
    });
    await part('practice', {}, async ({ page, open, tap, check, store, day, has, title }) => {
      await open('#/practice');
      const answer = async right => { const ask = await page.locator('.question h2').innerText(), q = QUESTIONS.find(x => x.ask === ask); await page.getByRole('button', { name: right ? q.answers[0] : q.answers[1], exact: true }).click(); return q; };
      const first = await answer(true); check('right', await page.locator('.question .try h3').innerText(), 'Yes'); check('it comes back tomorrow', (await store()).practice[first.id], { step: 1, due: '2026-12-22' });
      await tap('Read why'); check('and says why', await title(), LESSONS.find(l => l.id === first.lesson).title); await page.goBack(); await page.waitForTimeout(80);
      await tap('Next'); const second = await answer(false); check('wrong', [await page.locator('.question .try h3').innerText(), await page.locator('.answers .right span').innerText()], ['Not this time', second.answers[0]]);
      for (let i = 0; i < 3; i++) { await tap('Next'); await answer(true); } await tap('Next'); check('the end of a round', await page.locator('.practice h2').innerText(), '4 of 5');
      await day('2026-12-22'); await page.goto(`${APP}#/learn`); await page.waitForTimeout(80); check('the next day they’re due', await has('5 are due today.'));
      await page.goto(`${APP}#/practice`); await page.waitForTimeout(80); const again = await answer(true); check('those come first, and the gap grows', (await store()).practice[again.id].due, again.id === second.id ? '2026-12-23' : '2026-12-25');
    });
    await part('back', { store: saved(project()) }, async ({ page, open, tap, check, hash }) => {
      await open('#/p/demo/coach'); await page.getByRole('link', { name: /^Practice/ }).click(); await page.waitForTimeout(80); await page.getByRole('link', { name: 'Back' }).click(); await page.waitForTimeout(120);
      check('the arrow on a trainer page goes back to the project', await hash(), '#/p/demo/coach');
      const other = await page.context().newPage(); await other.goto(`${APP}#/practice`); await other.waitForSelector('main'); await other.getByRole('link', { name: 'Back' }).click(); await other.waitForTimeout(120); check('and opened on its own, to the trainer’s first page', await other.evaluate(() => location.hash), '#/learn');
    });
    // Opened by a link right to it: Back leads up to the first screen, and never around in a circle or out of the app
    await part('back-link', { store: JSON.stringify({ v: 1, projects: [], draft: { id: 'half', name: 'Bad', goal: '', start: TODAY, due: '', workdays: [1, 2, 3, 4, 5], daysOff: [], list: 'Bake a cake' } }) }, async ({ page, check, store, tap }) => { const arrow = page.getByRole('link', { name: 'Back', exact: true });
      const from = async hash => { await page.goto(`${APP}style.css`); await page.goto(APP + hash); await page.waitForSelector('main'); await page.waitForTimeout(80); }, way = async () => { const out = []; while (out.length < 6 && await arrow.count()) { await arrow.click(); await page.waitForTimeout(100); out.push(await page.evaluate(() => location.hash)); } return out; };
      for (const [hash, up] of [['#/new/4', ['#/new/3', '#/new/2', '#/new/1', '#/']], ['#/practice', ['#/learn', '#/']], ['#/owner', ['#/']], ['#/nowhere', []]]) { await from(hash); check(`up from ${hash}`, await way(), up); }
      await from('#/learn'); await page.getByRole('link', { name: /^Tips/ }).click(); await page.waitForTimeout(80); check('down one, and up again', await way(), ['#/learn', '#/']); await from('#/new/2'); await page.reload(); await page.waitForSelector('main'); check('after a reload, too', await way(), ['#/new/1', '#/']);
      await from('#/new/4'); await tap('Make the plan'); await page.waitForSelector('.finish-date'); await page.locator('[data-key=tab-coach]').click(); await page.waitForTimeout(80); await page.getByRole('link', { name: /^Practice/ }).click(); await page.waitForTimeout(80); await arrow.click(); await page.waitForTimeout(120); check('from a trainer page back to a plan that was made a moment ago', await page.evaluate(() => location.hash), `#/p/${(await store()).projects[0].id}/coach`);
      await from('#/new/4'); check('a last step with nothing typed is the first one', [await page.locator('h1').innerText(), await way(), (await store()).draft], ['What’s the project?', ['#/'], null]);
    });
  },

  // One tip at a time, and gone for good once it's put away.
  async tips() {
    await part('tips', { store: saved(project()) }, async ({ page, open, tap, check, store }) => {
      await open('#/p/demo'); const seen = [];
      for (let i = 0; i < 4; i++) { check(`one tip at a time (${i + 1})`, await page.locator('.tip').count(), 1); seen.push(await page.locator('.tip p').innerText()); await tap('Got it'); check('put away', await page.locator('.tip').count(), 0); await page.reload(); await page.waitForSelector('main'); }
      check('a different one every time', new Set(seen).size, 4); check('all remembered', Object.keys((await store()).got).length, 4);
    });
  },

  // Dates typed on a keyboard, and one tap that has to be enough.
  async typing() {
    const early = text => [...new Set(text.match(/"0\d{3}-\d\d-\d\d"/g) || [])];
    await part('typing', { width: 1280, height: 900, store: saved(project(POTLUCK, { unsure: undefined, due: '2027-01-15' })) }, async ({ page, open, tap, check, one, store, title, sheets, task }) => {
      const type = async (label, keys) => { await page.getByLabel(label, { exact: true }).focus(); let seen = ''; for (const k of keys) { await page.keyboard.press(k); await page.waitForTimeout(20); seen += JSON.stringify(await store()); } return early(seen); };
      await open('#/new'); await page.getByLabel('Name').fill('Typed'); await tap('Next'); check('typing a due date never goes through the year 2 or 202', await type('Due', '01082027'), []); check('and it ends up right', [await page.getByLabel('Due', { exact: true }).inputValue(), (await store()).draft.due], ['2027-01-08', '2027-01-08']);
      await open('#/p/demo'); await tap('More for this project'); await tap('Name, dates and days off'); await type('Due', '02052027'); check('in a sheet, too, with the answer next to it', [await page.getByLabel('Due', { exact: true }).inputValue(), await page.locator('dialog .sheet-foot b').innerText()], ['2027-02-05', 'Finishes Dec 29']);
      check('the field keeps the focus', await page.evaluate(() => document.activeElement.type), 'date');
      await type('Starts', ['Backspace']); await page.keyboard.press('Tab'); await page.keyboard.press('Tab'); await page.keyboard.press('Tab'); await page.keyboard.press('Tab'); await page.waitForTimeout(40); check('half a date goes back to the last whole one', await page.getByLabel('Starts', { exact: true }).inputValue(), TODAY);
      await tap('Close'); check('kept', [(await one()).due, (await one()).start], ['2027-02-05', TODAY]);
      // No due date any more, taken out part by part
      await tap('More for this project'); await tap('Name, dates and days off'); await page.getByLabel('Due', { exact: true }).focus(); for (const k of ['Backspace', 'ArrowRight', 'Backspace', 'ArrowRight', 'Backspace']) await page.keyboard.press(k); await tap('Close'); check('a date that’s taken out is gone', (await one()).due, null);
      // A number, then one click on Close
      const other = () => page.getByLabel('Another number of days'); await open('#/p/demo/tasks'); await page.getByRole('button', { name: /^Pick a date/ }).click(); await other().fill('4'); await tap('Close'); check('one click on Close is enough after typing', [await sheets(), (await task('Pick a date')).days], [0, 4]);
      await page.getByRole('button', { name: /^Pick a date/ }).click(); await other().fill('6'); await page.keyboard.press('Tab'); await page.waitForTimeout(60); check('Tab goes on to the next thing', await page.evaluate(() => document.activeElement !== document.body && !!document.activeElement.closest('dialog')), true); await tap('Close'); check('and keeps it', (await task('Pick a date')).days, 6);
    });
    await part('typing-phone', { store: saved(project(POTLUCK, { unsure: undefined })) }, async ({ page, open, check, sheets, task }) => {
      await open('#/p/demo/tasks'); await page.getByRole('button', { name: /^Pick a date/ }).tap(); await page.getByLabel('Another number of days').fill('4'); await page.locator('dialog .sheet-foot').getByRole('button', { name: 'Close' }).tap(); await page.waitForTimeout(80); check('one tap on Close is enough on a phone', [await sheets(), (await task('Pick a date')).days], [0, 4]);
      await page.getByRole('button', { name: /^Pick a date/ }).tap(); await page.getByLabel('Another number of days').fill('3.5'); await page.locator('dialog').getByRole('button', { name: '1 day' }).tap(); await page.waitForTimeout(80); check('and a tap on a length wins over what was typed', await page.locator('dialog [data-key^=len-][aria-pressed=true]').getAttribute('aria-label'), '1 day');
    });
  },

  // Work on hold: it isn't done, and it isn't late.
  async hold() {
    await part('hold', { store: saved(project('1 | Buy paint | 1 day | none\n2 | Get the permit | 2 days | none\n3 | Milestone: ready to paint | 0 | after 1, 2\n4 | Wait: paint dries | 1 day | after 2', { due: '2027-01-08', notes: [] })) }, async ({ page, open, tap, check, toast, task, has, finish, words }) => {
      const hold = async name => { await open('#/p/demo/tasks'); await page.getByRole('button', { name: new RegExp(`^${name}`) }).first().click(); const more = page.locator('dialog [data-key=fold-task-more]'); if (!await more.evaluate(e => e.open)) await more.locator('summary').click(); await tap('Put it on hold'); await tap('Close'); };
      await hold('Get the permit'); check('what waits for it can’t go on either', await toast(), 'Saved. 2 tasks that wait for it can’t go on either. The finish moves up to Dec 21.');
      check('the list says why', await page.locator('[data-key^=task-]', { hasText: 'Ready to paint' }).first().innerText(), 'Ready to paint\nMilestone, waits for “Get the permit,” which is on hold');
      await open('#/p/demo'); check('the date says what it leaves out', [await finish(), await page.locator('.finish .hint').innerText()], ['Mon, Dec 21', 'Not counting 3 tasks on hold.']); check('and nothing behind it is offered', await page.locator('.today li').count(), 1);
      await tap('Start: Buy paint'); await tap('Done: Buy paint'); check('a milestone that waits for something on hold isn’t reached', [(await task('Ready to paint')).status, (await task('Wait: paint dries')).status, await toast()], ['todo', 'todo', 'Done: Buy paint. Everything left is on hold.']);
      check('with everything left on hold, there’s no date, and it isn’t finished', [await words(page.locator('.finish')), await page.locator('.finish-date').count()], ['Everything left is on hold.\nPick a task up again, and there’ll be a date here.', 0]);
      check('what’s on hold is right there', await page.locator('.fold[open] .line').allInnerTexts(), ['Get the permit', 'Ready to paint\nWaits for “Get the permit”', 'Wait: paint dries\nWaits for “Get the permit”']);
      for (const m of ['Scrum', 'Kanban', 'Hybrid', 'Waterfall']) { await tap(m); check(`${m}, too`, [await has('Everything left is on hold.'), await page.locator('.fold[open] .line').count()], [true, 3]); if (m === 'Hybrid') check('its milestone, too', await page.locator('.stones li').innerText(), 'Ready to paint\nOn hold for now'); }
      await tap('More for this project'); check('a baseline of nothing isn’t offered', [await has('Save as the baseline'), await has('Copy the plan as text')], [false, true]); await tap('Name, dates and days off'); check('the settings', await page.locator('dialog .sheet-foot b').innerText(), 'Everything left is on hold'); await tap('Close');
      await open('#/p/demo/coach'); check('the coach', await has('Everything left is on hold, so there’s nothing to check right now.')); await open(); check('and the list of projects', await page.locator('.big-lines a').first().innerText(), 'Neighborhood potluck\nEverything left is on hold');
      await open('#/p/demo/tasks'); await page.getByRole('button', { name: /^Ready to paint/ }).click(); check('the milestone says what it waits for', await has('It waits for “Get the permit,” which is on hold, so it’s out of the plan for now.')); await tap('Open that one'); await page.waitForTimeout(80);
      check('and leads there', [await page.locator('dialog .task-name').inputValue(), await has('On hold, and so is what waits for it.')], ['Get the permit', true]); await tap('Pick it up again'); await tap('Close'); await open('#/p/demo'); check('picked up again, everything is back: paint today, the permit until Wednesday, dry on Thursday', [await finish(), await page.locator('.finish .hint').count()], ['Thu, Dec 24', 0]);
    });
    await part('hold-event', { store: saved(project('1 | Order the cake | 1 day | none\n2 | Event: The party | 1 day | after 1 | must | on 2027-01-08', { due: '2027-01-08', notes: [] })) }, async ({ page, open, tap, check, has }) => {
      await open('#/p/demo/tasks'); await page.getByRole('button', { name: /^Order the cake/ }).click(); await page.locator('dialog [data-key=fold-task-more] summary').click(); await tap('Put it on hold'); await tap('Close'); await open('#/p/demo');
      check('before a big day, work on hold isn’t called done', [await page.locator('.finish-date').innerText(), await has('What’s left before it is on hold.'), await has('is done')], ['Fri, Jan 8', true, false]);
    });
  },

  // Every screen gives the same date and the same dates in red.
  async agree() {
    const work = 'A one, 3 days\nB two, 3 days\nC three, 2 days\nD four, 3 days', dates = async ({ page, open, tap }) => { const out = []; await open('#/p/demo'); out.push((await page.locator('.finish-date').innerText()).replace(/^\w+, /, '')); await open(); out.push((await page.locator('.big-lines a small').first().innerText()).match(/Finishes \w+, (\w+ \d+)/)[1]);
      await open('#/p/demo'); await tap('More for this project'); await tap('Name, dates and days off'); out.push((await page.locator('dialog .sheet-foot b').innerText()).replace('Finishes ', '')); await tap('Close');
      await open('#/p/demo/tasks'); await page.getByRole('button', { name: /^D four/ }).click(); out.push((await page.locator('dialog .state b').first().innerText()).split(/[–-]/).pop().trim()); await tap('Close'); return out; };
    await part('agree', { store: saved(project(work, { method: 'scrum', sprintWeeks: 1, unsure: undefined, notes: [] })) }, async kit => {
      const { page, open, tap, check, act, toast, finish, has, one } = kit;
      check('in Scrum, the plan, the list, the settings and the task all say the same day', new Set((await dates(kit)).map(x => x.replace(/^\w+ (?=\d+$)/, ''))).size, 1);
      await open('#/p/demo'); const big = await finish(); check('sprints cost some time here, and it says so', await has('Without sprints it would be'));
      await tap('Set one'); await page.getByLabel('Due date').fill('2026-12-30'); await tap('Use this date'); await tap('Make it fit'); const gets = await page.locator('.ways .gets').first().innerText(); await page.locator('.ways button').first().click(); await page.waitForTimeout(80); check('a way out does what it says, sprints and all', gets.startsWith(`Finishes ${await finish()}`), true); await act('Undo'); check('and back', await finish(), big);
      await tap('Start: A one'); await tap('Done: A one'); const said = (await toast()).match(/The finish moves(?: up)? to (\w+ \d+)/); check('a message about the finish names the day on the screen', said ? (await finish()).endsWith(said[1]) : (await finish()) === big);
      await tap('More for this project'); await tap(/^Save (as the|a new) baseline/, { exact: undefined }); check('the baseline is this plan, too', (await finish()).endsWith((await toast()).match(/finishes (\w+ \d+)/)[1]));
    });
    await part('firm', { store: saved(project('1 | Print the flyers | 4 days | none\n2 | Milestone: the flyers are out | 0 | after 1\n3 | Clean up | 2 days | after 2', { due: '2027-01-08', notes: [] })) }, async ({ page, open, tap, check, has, task }) => {
      await open('#/p/demo/tasks'); await page.getByRole('button', { name: /^The flyers are out/ }).click(); await page.getByLabel('Firm date').fill('2026-12-23'); check('the milestone says it won’t make its firm date', (await page.locator('dialog .state .late').innerText()).trim(), 'That’s after its firm date, Dec 23.'); await tap('Close');
      for (const m of ['Waterfall', 'Scrum', 'Kanban']) { await open('#/p/demo'); await tap(m); check(`${m}: right under the big date`, await page.locator('.finish').getByText('has to happen by').innerText(), '“The flyers are out” has to happen by Dec 23. The plan has it on Dec 24.'); }
      await tap('Hybrid'); check('Hybrid: in the list of milestones, once', [await page.locator('.finish').getByText('has to happen by').count(), await page.locator('.stones .late').innerText()], [0, ', after its firm date, Dec 23']);
      await tap('Waterfall'); check('and on the timeline', await page.locator('.bar-row', { hasText: 'The flyers are out' }).getAttribute('aria-label'), 'The flyers are out, Dec 24, after its firm date, Dec 23');
      await open('#/p/demo/coach'); check('the coach asks about it first', await page.locator('.findings h3').first().innerText().then(t => t.includes('The flyers are out')), true); await tap('Look at it'); check('and opens it', await page.locator('dialog .task-name').inputValue(), 'The flyers are out');
    });
    await part('waits-for-event', { store: saved(project('1 | Event: The rehearsal | 1 day | none | must | on 2027-01-06\n2 | Event: The wedding | 1 day | after 1 | must | on 2027-01-02', { due: '2027-01-02', notes: [] })) }, async ({ page, open, tap, check, has, one, task }) => {
      await open('#/p/demo'); check('two events in the wrong order: it says what’s wrong', [await page.locator('.finish-date').innerText(), await has('What has to come first ends Jan 6.')], ['Sat, Jan 2', true]);
      await tap('Make it fit'); check('and that one of them has to move', [await has('One of the two days has to move.'), await page.locator('.ways strong').allInnerTexts(), await has('Every task is marked')], [true, ['Move “The wedding” to Sat, Jan 9'], false]); await tap('Use this: move the event'); check('one tap moves it', [(await one()).due, (await task('The wedding')).on, await has('short')], ['2027-01-09', '2027-01-09', false]);
    });
  },

  // Undo takes back one thing: the last one.
  async undo() {
    await part('stays', { store: saved(project('Buy a lamp, 1 day\nPaint the wall, 2 days\nSand the floor, 2 days\nLet the floor dry, 2 days, after 3', { unsure: undefined, due: null, notes: [] })) }, async ({ page, open, tap, check, one, day, act }) => {
      const rows = async () => (await page.locator('.bar-row').allInnerTexts()).map(x => x.split('\n')[0]), names = async () => { const p = await one(); return p.order?.map(id => p.tasks.find(t => t.id === id).name); };
      await open('#/p/demo'); check('the floor goes first, because it has to dry', await rows(), ['Sand the floor', 'Let the floor dry', 'Paint the wall', 'Buy a lamp']); check('nothing has begun, so there’s no order to remember', (await names()) === undefined);
      await tap('Start: Sand the floor'); await day('2026-12-22'); await tap('Done: Sand the floor'); await page.waitForTimeout(80); check('ticking it off leaves the rest in its order', await rows(), ['Let the floor dry', 'Paint the wall', 'Buy a lamp']);
      await tap('Scrum'); await tap('Waterfall'); await day('2026-12-23'); check('and it’s the same the next morning, and after a look at it in sprints', [await rows(), await names()], [['Let the floor dry', 'Paint the wall', 'Buy a lamp'], ['Let the floor dry', 'Paint the wall', 'Buy a lamp']]);
    });
    // In sprints of a week the shelf would come before the lamp, because it still fits into the first one. That's only for the sprints.
    await part('stays-sprint', { store: saved(project('Paint the wall, 2 days\nBuy a lamp, 1 day\nBuild a shelf, 3 days, after 1', { unsure: undefined, due: null, notes: [], sprintWeeks: 1 })) }, async ({ page, open, tap, check, one }) => {
      const rows = async () => (await page.locator('.bar-row').allInnerTexts()).map(x => x.split('\n')[0]), names = async () => { const p = await one(); return p.order?.map(id => p.tasks.find(t => t.id === id).name); }, all = ['Paint the wall', 'Buy a lamp', 'Build a shelf'];
      await open('#/p/demo'); await tap('Start: Paint the wall'); check('somebody has begun', await rows(), all); await tap('Scrum'); check('the wall and the shelf fill the first sprint', /Paint the wall[^]*Build a shelf[^]*Next sprint[^]*1 task/.test(await page.locator('main').innerText())); await tap('Waterfall'); check('a look at it in sprints leaves the order alone', [await rows(), await names()], [all, all]);
      await open('#/p/demo/tasks'); await page.locator('[data-key=quick-add]').fill('Order a mirror, half a day'); await page.keyboard.press('Enter'); await page.waitForTimeout(80); await open('#/p/demo'); check('the order it remembers is the one on the screen, with what’s new', [(await rows()).length, await names()], [4, await rows()]);
    });
    await part('undo', { store: saved(project(POTLUCK, { unsure: undefined })) }, async ({ page, open, tap, check, toast, act, one, task, closeWork }) => {
      await open('#/p/demo'); await page.getByRole('button', { name: 'Start: Pick a date' }).click(); await toast(); check('there’s a way back', await page.locator('.toast.on button', { hasText: 'Undo' }).count(), 1); await closeWork();
      await tap('Kanban'); check('after the next change, the old Undo is gone', await page.locator('.toast.on').count(), 0); await tap('Waterfall');
      await tap('Done: Pick a date'); await page.evaluate(k => { const d = JSON.parse(localStorage.getItem(k)); d.projects[0].name = 'Renamed elsewhere'; d.projects[0].changed += 5000; localStorage.setItem(k, JSON.stringify(d)); }, KEY);
      await act('Undo'); check('and it never takes back what somebody did in another window', [await toast(), (await one()).name, (await task('Pick a date')).status], ['It has changed again since, so that can’t be undone.', 'Renamed elsewhere', 'done']);
    });
  },

  // Getting plans out, and back in.
  async files() {
    await part('files', { store: saved(project(POTLUCK, { due: '2027-01-08' })), more: CLIPBOARD }, async ({ page, open, tap, check, toast, act, store, one, has }) => {
      const grab = async press => { const [d] = await Promise.all([page.waitForEvent('download'), press()]); return [d.suggestedFilename(), await readFile(await d.path(), 'utf8')]; };
      await open(); await page.locator('[data-key=fold-backup] summary').click(); const [name, backup] = await grab(() => tap('Save a backup file')); check('a backup file with today’s date', name, `project-plans-backup-${TODAY}.json`);
      await page.evaluate(k => localStorage.removeItem(k), KEY); await page.reload(); await page.waitForSelector('main'); check('everything is gone', await page.locator('h1').innerText(), 'Know what to do today, and when you’ll be done.');
      const give = async text => { await page.locator('[data-key=fold-backup] summary').click(); const [chooser] = await Promise.all([page.waitForEvent('filechooser'), tap('Open a backup file')]); await chooser.setFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from(text) }); await page.waitForTimeout(150); };
      await give('{"hello": 1}'); check('a wrong file is turned away', await toast(), 'That isn’t a backup from this app.'); await page.reload(); await page.waitForSelector('main');
      await give(backup); check('and the right one brings it all back', [await toast(), (await one()).name, (await one()).tasks.length, (await one()).due], ['1 project brought back.', 'Neighborhood potluck', 9, '2027-01-08']);
      await open('#/p/demo'); await tap('More for this project'); const text = await copied(page, () => tap(/^Copy the plan as text/, { exact: undefined }));
      check('the plan as text', [text.includes('Neighborhood potluck'), text.includes('Hand out flyers'), text.includes('Sam'), text.includes('undefined')], [true, true, true, false]);
      await tap('More for this project'); const [cal, ics] = await grab(() => tap(/^Save it as a calendar file/, { exact: undefined })); check('a calendar file with one event for each task and one for the due date', [cal, (ics.match(/BEGIN:VEVENT/g) || []).length, ics.startsWith('BEGIN:VCALENDAR\r\n')], ['neighborhood-potluck.ics', 10, true]);
      await tap('More for this project'); await tap('Name, dates and days off'); await page.getByLabel('Name').fill('Block party'); await tap('Wednesday'); check('the finish answers right away', await page.locator('dialog .sheet-foot b').innerText(), 'Finishes Dec 31'); await tap('Close'); check('settings', [(await one()).name, (await one()).workdays], ['Block party', [1, 2, 4, 5]]);
      await tap('More for this project'); await tap('Name, dates and days off'); await tap('Delete this project'); await page.waitForTimeout(150); check('deleted', [(await store()).projects.length, await page.locator('h1').innerText()], [0, 'Know what to do today, and when you’ll be done.']); await act('Undo'); check('undo', (await one()).name, 'Block party');
    });
    await part('backups', { store: saved(project(POTLUCK, { id: 'one', name: 'One' }), project(POTLUCK, { id: 'two', name: 'Two' })) }, async ({ page, open, tap, check, toast, act, store, title, sheets, back }) => {
      const T0 = new Date(`${TODAY}T10:00:00`).getTime(), DAYS = 86400000, now = async () => (await store()).projects.map(p => p.name), start = await (async () => { await open(); return store(); })();
      const give = async projects => { await open(); const fold = page.locator('[data-key=fold-backup]'); if (!await fold.evaluate(e => e.open)) await fold.locator('summary').click(); const [chooser] = await Promise.all([page.waitForEvent('filechooser'), tap('Open a backup file')]); await chooser.setFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ app: 'project-planner', ...start, projects })) }); await page.waitForTimeout(180); };
      const [one, two] = start.projects, set = (p, name, days) => ({ ...p, name, changed: T0 + days * DAYS }), here = async projects => { await page.evaluate(([k, v]) => localStorage.setItem(k, JSON.stringify(v)), [KEY, { ...start, projects }]); await page.reload(); await page.waitForSelector('main'); };
      await give([one, two]); check('the same file again', [await toast(), await now()], ['Everything in that file is already here.', ['One', 'Two']]);
      await here([set(one, 'One', 0), set(two, 'Two', 0)]); await give([set(one, 'One, later', 2), { ...one, id: 'three', name: 'Three' }]); check('what’s missing is added, and what’s newer in the file replaces the old one', [await toast(), await now()], ['1 project brought back. “One, later” was newer in the file, so that’s what you have now.', ['Three', 'One, later', 'Two']]);
      await act('Undo'); check('undo', await now(), ['One', 'Two']);
      await here([set(one, 'One, today', 0), set(two, 'Two', 0)]); await give([set(one, 'One, old', -3)]); check('an older copy never replaces a newer one by itself', [await title(), await now(), await page.locator('dialog .reading').innerText()], ['Which one do you want?', ['One, today', 'Two'], '“One, old” is in that file, and it’s here, too. The one here was changed Dec 21, and the one in the file Dec 18.']);
      await tap('Keep the one here'); check('keep it', [await toast(), await now(), await sheets()], ['Nothing changed.', ['One, today', 'Two'], 0]);
      await give([set(one, 'One, old', -3)]); await back(); check('closing keeps it, too', await now(), ['One, today', 'Two']);
      await give([set(one, 'One, old', -3)]); await tap('Use the one from the file'); check('or take the old one, on purpose', [await toast(), await now()], ['“One, old” is back to how the file has it.', ['One, old', 'Two']]); await act('Undo'); check('and back', await now(), ['One, today', 'Two']);
      await give([set(one, 'One, old', -3), set(two, 'Two, old', -3), { ...one, id: 'three', name: 'Three' }]); check('more than one', [await title(), await page.locator('dialog .reading').innerText()], ['Which ones do you want?', '2 projects in that file are here, too: “One, old” and “Two, old.” The ones here were changed later.']); await tap('Keep the ones here'); check('the missing one still comes back', [await toast(), await now()], ['1 project brought back.', ['Three', 'One, today', 'Two']]);
    });
  },

  // The backup file has everything in it that somebody typed, and opening one never writes over anything
  'files-typed': () => part('files-typed', { store: saved(project(POTLUCK, { id: 'one', name: 'One' })), more: CLIPBOARD }, async kit => { const { page, open, tap, check, toast, act, store } = kit, box = page.locator('dialog [data-key=list]');
    const openFold = async () => { await open(); const f = page.locator('[data-key=fold-backup]'); if (!await f.evaluate(e => e.open)) await f.locator('summary').click(); }, give = async text => { await openFold(); const [chooser] = await Promise.all([page.waitForEvent('filechooser'), tap('Open a backup file')]); await chooser.setFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from(text) }); await page.waitForTimeout(180); };
    const here = async db => { await page.evaluate(([k, v]) => { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); }, [KEY, db && JSON.stringify(db)]); await page.reload(); await page.waitForSelector('main'); }, now = async () => { const s = await store(); return [s.projects.map(p => p.name), s.draft?.name ?? null, s.draft?.list ?? null, s.boxes]; };
    await fill(kit, 'Bake a cake, 1 day'); await open('#/p/one/tasks'); await tap('Paste a list'); await box.fill('Buy ice'); await tap('Close'); await page.evaluate(() => localStorage.setItem('project-planner:passcode', 'four secret words here')); await page.reload(); await openFold(); const [file] = await Promise.all([page.waitForEvent('download'), tap('Save a backup file')]), text = await readFile(await file.path(), 'utf8'), all = await store();
    const ALL = [['One'], 'Sam’s birthday', 'Bake a cake, 1 day', { one: { list: 'Buy ice', answer: '' } }]; check('what’s saved, and the passcode isn’t in the file', [await now(), text.includes('Buy ice'), text.includes('Bake a cake'), text.includes('secret')], [ALL, true, true, false]);
    await here(null); await give(text); check('opened where there’s nothing: all of it is back', [await toast(), await now()], ['1 project brought back, and the one you’d started.', ALL]); await act('Undo'); check('and gone again with one undo', await now(), [[], null, null, {}]);
    await here(all); await give(text); check('opened where everything is: nothing happens', [await toast(), await now()], ['Everything in that file is already here.', ALL]);
    await here({ ...all, draft: null, boxes: {} }); await give(text); check('only what was typed is missing', [await toast(), await now()], ['The project you’d started is back. What you’d typed for “One” is back, too.', ALL]); await act('Undo'); check('undone', await now(), [['One'], null, null, {}]);
    const other = { ...all.draft, id: 'other', name: 'Another one', list: 'Buy tape' }; await here({ ...all, draft: other, boxes: { one: { list: 'Call Sam', answer: '' } } }); await give(text); check('something else has been typed here since: that stays', [await toast(), await now()], ['The file has a project you’d started, too. Finish the one here, and then open the file again.', [['One'], 'Another one', 'Buy tape', { one: { list: 'Call Sam', answer: '' } }]]);
    await here({ ...all, projects: [], boxes: {} }); await openFold(); check('a project that’s only been started can be saved, too', await page.getByRole('button', { name: 'Save a backup file' }).count(), 1); await here(null); await openFold(); check('and nothing can’t', await page.getByRole('button', { name: 'Save a backup file' }).count(), 0);
  }),

  // “Let AI draft it”: asking, watching it write, looking it over.
  'ai-new': () => part('ai-new', { ai: { ...AI, draft: said(`${PARTY}\n# Later\n# | Task | Length | After | Priority`) } }, async kit => { const { page, tap, check, one, store, server, words, has, toast, act, hash } = kit;
    const typed = 'Order the cake, 1 day\nAsk Mom for the big table, half a day\nSam sends the invitations'; await fill(kit, typed);
    check('how many are left', await has('2 free drafts left today.')); check('what it will do with a list that’s started', await has('It keeps what you’ve typed and adds what’s missing. You look it over before anything is added.'));
    check('nothing that was typed has gone out yet', server.asked, [['status', null]]);
    await draftIt(page); await looks(page);
    check('what’s sent, and nothing else', server.asked.filter(x => x[0] === 'draft'), [['draft', { project: { name: 'Sam’s birthday', goal: 'everyone has eaten cake', start: TODAY, due: '2026-12-31', workdays: [1, 2, 3, 4, 5], room: 9, typed, have: [] } }]]);
    check('when it would be done', await words(page.locator('.draft-head')), 'Here’s a draft\n5 tasks. Finishes Dec 24, 5 days to spare.\nOpen a part to leave something out.');
    check('what it cost is Dan’s to know', await has(/Only you see this/), false);
    check('the focus is on the news', await page.evaluate(() => document.activeElement.className), 'draft-title');
    check('its parts', await heads(page), ['What it guessed\nIs any of this wrong?', 'The food\nChoose a cake, Order the cake, Wait for the cake', 'The people\nSend the invitations', 'Finish\nEveryone has eaten cake', 'What could go wrong\nWith a plan for each']);
    check('a heading or titles with nothing under them are no news', await page.locator('.draft > .hint').count(), 0); check('what was typed and isn’t in it', await words(page.locator('.draft .state')), 'You typed “Ask Mom for the big table.” The draft doesn’t have it in those words.\nAdd it');
    await tap('Add it'); check('goes in with one tap', [await has('6 tasks.'), (await heads(page)).at(-2), await page.locator('.draft .state').count()], [true, 'What you typed\nAsk Mom for the big table', 0]);
    await page.locator('.draft summary', { hasText: 'The food' }).click(); const cake = page.getByRole('checkbox', { name: 'Order the cake' }); await cake.click(); await cake.click(); check('left out, and back in', await has('6 tasks.')); await cake.click(); check('one left out', [await has('5 tasks.'), await page.locator('.draft summary', { hasText: 'The food' }).innerText()], [true, 'The food\nChoose a cake, Wait for the cake\n2 of 3']);
    await page.reload(); await looks(page); check('a reload changes nothing', [await has('5 tasks.'), server.asked.filter(x => x[0] === 'draft').length], [true, 1]);
    await tap('Throw it away'); check('thrown away: what was typed is back', [await page.locator('[data-key=list]').inputValue(), await toast()], [typed, 'The draft is gone.']); await act('Undo'); check('and so is the draft, with an undo', await has('5 tasks.'));
    await tap('Make the plan'); await page.waitForSelector('.finish-date'); const p = await one(), id = n => p.tasks.find(t => t.name === n)?.id;
    check('the plan has what was kept, and what waited for the one left out waits for the one before it', p.tasks.map(t => [t.name, t.days, t.who, t.priority, t.needs.map(x => p.tasks.find(y => y.id === x).name)]), [['Choose a cake', .5, 'Me', 'must', []], ['Wait for the cake', 2, '', 'must', ['Choose a cake']], ['Send the invitations', 1, 'Sam', 'should', []], ['Everyone has eaten cake', 0, '', 'must', ['Wait for the cake', 'Send the invitations']], ['Ask Mom for the big table', .5, 'Me', 'must', []]]);
    check('the risk and the guess are in the notes', p.notes.map(n => [n.type, n.text]), [['risk', 'The baker may be full, so there might be no cake'], ['note', 'We’re assuming: About 12 people are coming']]); check('somebody still has to check the order', [p.unsure, !!id('Choose a cake')], ['draft', true]);
    check('and nothing is left behind', [(await store()).draft, (await store()).answers], [null, {}]);
  }),

  'ai-writing': () => part('ai-writing', { ai: AI }, async kit => { const { page, tap, check, has, toast, act, words, hash, back, store, server } = kit; const say = byHandSay(page);
    await page.addInitScript(byHand); await fill(kit); await draftIt(page); await page.waitForFunction(() => window.ai);
    check('before the first word', (await words(page.locator('.draft-head'))).replace(/\d+ s/, '0 s'), 'Writing your draft\nReading your project\n0 s\nStop'); check('the focus is there', await page.evaluate(() => document.activeElement.className), 'draft-title');
    await say('title', 'Working out what’s first'); check('what it’s thinking about', await has('Working out what’s first'));
    await say('text', '# The food\n1 | Choose a cake | 0.5 days | none | must\n2 | Order the'); check('only whole lines are shown', [await has('1 task so far'), await heads(page)], [true, ['The food\nChoose a cake']]);
    await say('text', ' cake | 1 day | after 1 | must\n# The people\n3 | Send the invitations | 1 day | none | must\n'); await page.waitForFunction(() => document.querySelector('.draft-side span').textContent !== '0 s'); check('it grows', [await has('3 tasks so far'), await heads(page)], [true, ['The food\nChoose a cake, Order the cake', 'The people\nSend the invitations']]);
    await page.getByRole('link', { name: 'Back' }).click(); await page.waitForTimeout(60); check('Back while it writes', await hash(), '#/new/3'); await page.evaluate(() => { location.hash = '#/new'; }); await page.waitForTimeout(60); check('nobody can start over meanwhile', [await page.getByRole('button', { name: 'Next' }).count(), await page.getByRole('button', { name: 'Start over' }).count()], [1, 0]);
    await say('text', '4 | Bake bread | 1 day | after 3 | must'); await say('end'); check('it goes on, and says when it’s ready', await toast(), 'The draft for “Sam’s birthday” is ready.');
    await act('Look at it'); await looks(page); check('all of it is there', [await hash(), await has('4 tasks.')], ['#/new/4', true]);
    await tap('Throw it away'); await page.waitForTimeout(60); check('it asks again how many are left', server.asked.filter(x => x[0] === 'status').length, 2);
    await page.evaluate(() => { window.ai = null; }); await draftIt(page); await page.waitForFunction(() => window.ai); await say('text', '1 | Choose a cake | 1 day | none | must\n2 | Eat'); await tap('Stop');
    check('stopped', [await toast(), await page.locator('[data-key=draft-it]').count(), (await store()).answers], ['Stopped. It still counts as one of today’s drafts.', 1, {}]);
    await act('Keep what came'); check('what came can be kept, without a promise about the finish', [await words(page.locator('.draft-head')), await words(page.locator('.draft .trouble'))], ['Here’s a draft\n1 task.\nOpen a part to leave something out.', 'You stopped it, so the end is missing.']);
    await tap('Throw it away'); await page.evaluate(() => { window.ai = null; }); await draftIt(page); await page.waitForFunction(() => window.ai); await say('text', '1 | Choose a cake | 1 day | none | must\n2 | Order it | 1 day | after 1 | must\n3 | Wa'); await say('breakOff');
    check('it breaks off', [await has('2 tasks.'), await words(page.locator('.draft .trouble'))], [true, 'It broke off, so the end may be missing.']);
    await tap('Throw it away'); await page.evaluate(() => { window.ai = null; }); await draftIt(page); await page.waitForFunction(() => window.ai); await say('text', '1 | Choose a cake | 1 day | none | must\n2 | Order it | 1 day | after 1 | must\n3 | Wa'); await page.reload(); await looks(page);
    check('the page is closed while it writes: what came is still there', [await has('2 tasks.'), await words(page.locator('.draft .trouble'))], [true, 'It broke off, so the end may be missing.']);
    await tap('Throw it away'); await draftIt(page); await page.waitForFunction(() => window.ai); await page.reload(); await page.waitForSelector('[data-key=draft-it]'); check('nothing had come yet', await words(page.locator('.ask-ai .trouble')), 'It broke off before any tasks came. It still counts as one of today’s drafts.');
  }),

  // A project that has a list already
  'ai-more': () => part('ai-more', { ai: AI, store: saved(project(POTLUCK, { start: '2026-12-14', unsure: undefined })) }, async kit => { const { page, open, tap, check, has, toast, act, one, title, sheets, words, server } = kit; const say = byHandSay(page), link = () => page.locator('main [data-key=ai]').innerText();
    await page.addInitScript(byHand); await page.addInitScript(() => { const now = window.fetch; window.sent = []; window.fetch = (url, more) => { if (more?.body) window.sent.push(JSON.parse(more.body)); return now(url, more); }; }); await open('#/p/demo/tasks'); const before = (await one()).tasks.length;
    await tap('Let AI draft it'); check('the sheet', [await title(), await has('It reads what you’ve told the app about this project and writes what’s missing from the list.')], ['Let AI draft it', true]);
    await page.locator('dialog [data-key=draft-it]').click(); await page.waitForFunction(() => window.ai); check('it’s told what’s on the list', await page.evaluate(() => { const { have, typed, start, due, room } = window.sent[0].project; return [have.length, have[0], have.at(-1), typed, start, due, room]; }), [9, 'Pick a date', 'The potluck is over and the park is clean', '', TODAY, null, 0]);
    check('its title says what’s going on, to a screen reader, too', [await title(), await page.getByRole('dialog', { name: 'Writing your draft' }).count()], ['Writing your draft', 1]); await tap('Close'); await page.waitForTimeout(80); check('closed: it goes on, and the button says so', [await sheets(), await link()], [0, 'The AI is writing']);
    await say('text', '# Clean-up\n1 | Borrow trash cans | 0.5 days | none | must\n2 | Clean the park | 1 day | after 1 | must\nAssume | The city lends trash cans\n'); await say('end'); check('ready', [await toast(), await link()], ['The draft for “Neighborhood potluck” is ready.', 'Look at the AI’s draft']);
    await act('Look at it'); await page.waitForTimeout(100); check('the sheet opens again', [await title(), await words(page.locator('dialog .sheet-foot'))], ['Here’s a draft', '2 tasks\nAdd these']);
    await tap('Add these'); await page.waitForTimeout(80); check('added, above the finish line', [(await one()).tasks.length, (await one()).tasks.slice(-3).map(t => t.name), (await toast()).split('.')[0]], [before + 2, ['Borrow trash cans', 'Clean the park', 'The potluck is over and the park is clean'], 'Added 2 tasks']); check('its guess is in the notes, and the order waits to be checked', [(await one()).notes.map(n => n.text).slice(1), (await one()).unsure], [['We’re assuming: The city lends trash cans'], 'draft']); check('and it’s used up', await link(), 'Let AI draft it');
    await act('Undo'); check('undo takes them out and brings the draft back', [(await one()).tasks.length, (await one()).notes.length, await link()], [before, 1, 'Look at the AI’s draft']);
    await tap('Look at the AI’s draft'); await page.locator('dialog .draft summary', { hasText: 'Clean-up' }).click(); for (const n of ['Borrow trash cans', 'Clean the park']) await page.getByRole('checkbox', { name: n }).click(); check('nothing at all can’t be added', await words(page.locator('dialog .sheet-foot')), 'Everything is left out.');
    await tap('Throw it away'); check('thrown away', [await title(), await toast()], ['Let AI draft it', 'The draft is gone.']);
    await page.evaluate(() => { window.ai = null; }); await page.locator('dialog [data-key=draft-it]').click(); await page.waitForFunction(() => window.ai); await say('text', 'Assume | Nothing is missing'); await say('end'); check('nothing is missing, which isn’t trouble', [await words(page.locator('dialog .ask-ai > .state')), await page.locator('dialog .trouble').count()], ['The AI looked at your list and found nothing that’s missing.', 0]);
    await page.evaluate(() => { window.ai = null; }); await page.locator('dialog [data-key=draft-it]').click(); await page.waitForFunction(() => window.ai); await say('text', 'What kind of potluck is it?'); await say('end'); check('an answer that isn’t about the list doesn’t mean that nothing is missing', [await words(page.locator('dialog .trouble')), await page.locator('dialog .ask-ai > .state').count()], ['There were no tasks in the AI’s answer. Say more about what done looks like, then try again. This one still counts.', 0]);
    await tap('Close'); await tap('Let AI draft it'); check('closed and opened again: that’s over', await page.locator('dialog .trouble').count(), 0);
  }),

  'ai-late': () => part('ai-late', { ai: { ...AI, draft: { error: 'busy' } }, broken: 'Failed to load resource' }, async kit => { const { page, tap, check, words, server } = kit;
    await fill(kit, '', '2026-12-22'); await draftIt(page); check('it didn’t work', !!await kit.sign()); server.draft = said(PARTY); await draftIt(page); await looks(page);
    check('a draft that’s late says so, in red', [await words(page.locator('.draft-head')), await page.locator('.draft-head b.late').count()], ['Here’s a draft\n5 tasks. Finishes Dec 23, ¾ day late.\nOpen a part to leave something out.', 1]);
    await tap('Throw it away'); check('the old trouble is over', await page.locator('.ask-ai .trouble').count(), 0);
  }),

  // Nothing comes for 45 seconds, or the project is deleted before the draft is there
  'ai-quiet': () => part('ai-quiet', { ai: AI, store: saved(project()) }, async kit => { const { page, open, tap, check, has, words, toast, store } = kit, say = byHandSay(page), wait = s => page.clock.runFor(s * 1000).then(() => page.waitForTimeout(40));
    await page.addInitScript(byHand); await fill(kit); await draftIt(page); await page.waitForFunction(() => window.ai); await wait(40); await say('title', 'Counting the guests'); await wait(40); check('a sound every now and then is enough', await has('Counting the guests'));
    await wait(10); check('silence means it broke off', await words(page.locator('.ask-ai .trouble')), 'It broke off before any tasks came. It still counts as one of today’s drafts.');
    await page.evaluate(() => { window.ai = null; }); await open('#/p/demo/tasks'); await tap('Let AI draft it'); await page.locator('dialog [data-key=draft-it]').click(); await page.waitForFunction(() => window.ai); await tap('Close'); await tap('More for this project'); await tap('Name, dates and days off'); await tap('Delete this project'); await page.waitForTimeout(150);
    await say('text', '1 | Clean the park | 1 day | none | must\n'); await say('end'); check('a draft for a project that’s gone', [(await store()).answers, await toast()], [{}, 'Deleted “Neighborhood potluck.”']);
  }),

  // What was typed counts more than what the AI makes of it: its notes, its lengths, what's done already, and what comes first
  'ai-keeps': () => part('ai-keeps', { ai: { ...AI, draft: said(PARTY) } }, async kit => { const { page, tap, check, one, words } = kit;
    await fill(kit, 'Task\tDays\tAfter\tNotes\tStatus\nOrder the cake\t1\t\tNo nuts\tDone\nBlow up balloons\t0.5\t\tAsk Dad\nHang the balloons\t0.25\t2\nClean the hall\t1\t1, 3\nRisk | It may rain, so nobody can sit outside | 2 | 2 | Rent a tent'); await draftIt(page); await looks(page);
    check('what the draft doesn’t have', await words(page.locator('.draft .state')), 'You typed “Blow up balloons,” “Hang the balloons” and “Clean the hall.” The draft doesn’t have them in those words.\nAdd them'); await tap('Add them');
    await page.locator('.draft summary', { hasText: 'The food' }).click(); check('the draft shows what was typed', await words(page.locator('.draft .pick', { hasText: 'Order the cake' })), 'Order the cake\n1 day, with a note');
    await tap('Make the plan'); await page.waitForSelector('.finish-date'); const p = await one(), of = n => p.tasks.find(t => t.name === n), after = n => of(n).needs.map(x => p.tasks.find(t => t.id === x).name);
    check('the length, the note and what’s done are the typed ones', [of('Order the cake').days, of('Order the cake').note, of('Order the cake').status, after('Order the cake')], [1, 'No nuts', 'done', ['Choose a cake']]);
    check('what was added back has its note and its place', [of('Blow up balloons').note, after('Blow up balloons'), after('Hang the balloons'), after('Clean the hall')], ['Ask Dad', [], ['Blow up balloons'], ['Order the cake', 'Hang the balloons']]);
    check('and the typed risk is there with the other one', p.notes.filter(n => n.type === 'risk').map(n => [n.text, n.plan]), [['The baker may be full, so there might be no cake', 'Bake one'], ['It may rain, so nobody can sit outside', 'Rent a tent']]);
  }),

  // Two rooms with the same task, two meetings, and an event that nobody gave a length
  'ai-doubles': () => part('ai-doubles', { ai: AI }, async kit => { const { page, tap, check, one, words, server } = kit, plan = async () => (await one()).tasks.map(t => [t.name, t.days, t.who, t.status, t.group]), parts = async () => { await page.locator('.draft summary').evaluateAll(all => all.forEach(s => { s.parentElement.open = true; })); return (await page.locator('.draft .pick').allInnerTexts()).map(x => x.replace(/\s*\n\s*/g, ': ')); };
    server.draft = said('# Kitchen\n1 | Paint the walls | 2 days | none | must\n# Bathroom\n2 | Paint the walls | 2 days | none | must\n# Finish\n3 | Milestone: both rooms are painted | 0 | after 1, 2 | must'); await fill(kit, 'Phase\tTask\tDays\tOwner\tStatus\nKitchen\tPaint the walls\t3\tSam\t\nBathroom\tPaint the walls\t1\tAna\tDone'); await draftIt(page); await looks(page);
    check('one name in two rooms: the draft shows what was typed about each', [await parts(), await page.locator('.draft .state').count()], [['Paint the walls: 3 days, Sam', 'Paint the walls: 1 day, Ana', 'Both rooms are painted: Milestone'], 0]); await tap('Make the plan'); await page.waitForSelector('.finish-date'); check('and so does the plan', (await plan()).slice(0, 2), [['Paint the walls', 3, 'Sam', 'todo', 'Kitchen'], ['Paint the walls', 1, 'Ana', 'done', 'Bathroom']]);
    await kit.open(); server.draft = said('1 | Event: Church retreat | 3 days | none | must | on 2027-03-05\n2 | Team meeting | 0.5 days | none | must\n3 | Clean the cabins | 0.5 days | after 1 | must'); await fill(kit, 'Church retreat on March 5\nTeam meeting\nTeam meeting, 1 hour\n🎂', '2027-03-31'); await draftIt(page); await looks(page);
    check('an event keeps the AI’s three days, and the draft says how long it is', (await parts())[0], 'Church retreat: Event, Mar 5, 3 days');
    check('two meetings, and the draft has one', await words(page.locator('.draft .state')), 'You typed “🎂.” The draft doesn’t have it in those words. You typed “Team meeting” more often than the draft has it.\nAdd them'); await tap('Add them'); check('now it has both', [(await parts()).slice(3), await page.locator('.draft .state').count()], [['Team meeting: ¼ day', '🎂: No length'], 0]);
  }),

  // An answer from somebody's own AI chat has a box of its own. It stays in there until it's used, and it's looked over before anything is added.
  'ai-paste': () => part('ai-paste', { ai: { status: { left: 0, why: 'everyone' } }, more: CLIPBOARD }, async kit => { const { page, open, tap, check, has, one, store, words, hash, back } = kit, { box, count, paste, main, at, use } = boxes(kit), fold = page.locator('.ask-ai .fold'), warns = () => words(page.locator('.draft .state')), typed = 'Order the cake, 1 day\nAsk Mom for the big table, half a day';
    await fill(kit, typed); await fold.locator('summary').click(); check('the steps say what happens then', await page.locator('.ask-ai .steps li').last().locator('span').first().textContent(), 'Come back and paste the answer here. You look it over before anything is added.');
    check('nothing in it yet: the button only goes to the box', [await count('answer'), await main()], ['', 'Make the plan']); await page.locator('[data-key=use-answer]').click(); await page.waitForTimeout(60); check('and nothing else happens', [await at(), await page.locator('.draft').count(), await kit.toast()], ['answer', 0, '']);
    await paste('answer', ANSWER); check('pasted: it says what it read, and nothing has changed around it', [await count('answer'), await box('answer').inputValue(), await box('list').inputValue(), await page.locator('.draft').count()], ['5 tasks read, 5 lengths, 1 risk. 2 other lines left out.', ANSWER, typed, 0]);
    check('the button below the list takes the answer along', await main(), 'Look it over'); await page.reload(); await page.waitForSelector('main'); check('a reload keeps it, and the way to it is open', [await box('answer').inputValue(), await fold.evaluate(e => e.open)], [ANSWER, true]);
    const LOOK = 'Here’s a draft\n5 tasks. Finishes Dec 24, 5 days to spare.\nOpen a part to leave something out.', TYPED = 'You typed “Ask Mom for the big table.” The draft doesn’t have it in those words.\nAdd it'; await page.locator('[data-key=use-answer]').click(); await looks(page);
    check('the look-over', [await words(page.locator('.draft-head')), await at(), await warns()], [LOOK, 'draft-title', TYPED]); check('its guess and its risk are there to look at', (await heads(page)).filter(x => /^What /.test(x)).length, 2); await tap('Add it'); check('the focus goes on at the top', [await at(), await has('6 tasks.')], ['draft-title', true]);
    await tap('Back to the answer'); check('back: both boxes are the way they were', [await box('answer').inputValue(), await box('list').inputValue(), await at(), await page.locator('[data-key=use-answer]').evaluate(e => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; })], [ANSWER, typed, 'use-answer', true]);
    await fold.locator('summary').click(); await box('list').fill(`${typed}\nBuy ice`); await page.locator('[data-key=use-list]').click(); await looks(page); check('what’s typed in the meantime counts, from the other button, too', [await words(page.locator('.draft-head')), await warns()], [LOOK, 'You typed “Ask Mom for the big table” and “Buy ice.” The draft doesn’t have them in those words.\nAdd them']); await tap('Back to the answer'); check('and the way to the answer is open again', [await fold.evaluate(e => e.open), await at()], [true, 'use-answer']);
    await tap('Look it over'); await tap('Add them'); await page.locator('.draft summary', { hasText: 'What you typed' }).click(); await page.getByRole('checkbox', { name: 'Buy ice' }).click(); await use('Make the plan'); await page.waitForSelector('.finish-date'); check('the plan has both, without what was left out', (await one()).tasks.map(t => [t.name, t.days]), [['Choose a cake', .5], ['Order the cake', 1], ['Wait for the cake', 2], ['Send the invitations', 1], ['Everyone has eaten cake', 0], ['Ask Mom for the big table', .5]]);
    check('and nothing is left behind', [(await store()).draft, (await store()).answers, (await store()).boxes], [null, {}, {}]);
    await page.evaluate(k => { const d = JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify({ ...d, draft: { id: 'half', name: 'Another one', goal: '', start: '2026-12-21', due: '', workdays: [1, 2, 3, 4, 5], daysOff: [], list: 'Bake a cake', answer: '1 | Buy tape | 1 day | none | must' }, answers: { half: { text: '1 | Buy tents | 1 day | none | must', end: 'done', out: [], on: 1 } } })); }, KEY); await page.reload(); await page.waitForSelector('main'); await open('#/new/4'); await looks(page); await tap('Make the plan'); await page.waitForSelector('.finish-date'); check('a plan from the button’s draft: an answer that’s still in its box goes along', [(await one()).tasks.map(t => t.name), (await store()).boxes[(await one()).id]], [['Buy tents'], { list: '', answer: '1 | Buy tape | 1 day | none | must' }]);
    // The request instead of the answer, a whole chat, and an answer with a single task
    await open(); await fill(kit, 'Order the cake | 1 day | who: Sam'); await fold.locator('summary').click(); const ask = await copied(page, () => tap('Copy the request')); await paste('answer', ask); check('the request pasted back: it says so', [await count('answer'), await main()], ['That’s the request. Paste it into an AI chat, and copy what the AI answers.', 'Make the plan']); await page.locator('[data-key=use-answer]').click(); check('and there’s nothing to look over', await page.locator('.draft').count(), 0);
    await paste('answer', `${ask}\n\n${ANSWER}`, 'all'); check('a whole chat, with the request at its top', await count('answer'), '5 tasks read, 5 lengths, 1 risk. 2 other lines left out.');
    await paste('answer', '- Buy tape, 1 day\n- Call Sam', 'all'); check('a plain list is read, too', [await count('answer'), await main()], ['2 tasks read, 1 length. 1 without a length.', 'Look it over']);
    await paste('answer', '1 | Buy tape | 1 day | none | must\nLet me know if you need more!', 'all'); check('one task is enough', await count('answer'), '1 task read, 1 length. 1 other line left out.'); await tap('Look it over'); check('and it’s looked over like any other', (await heads(page)).at(-1), 'Everything else\nBuy tape');
    await page.getByRole('link', { name: 'Back' }).click(); await page.waitForTimeout(60); await tap('Next'); check('after a look at the dates it’s still there', [await hash(), await has('Here’s a draft')], ['#/new/4', true]); await use('Make the plan'); await page.waitForSelector('.finish-date'); check('and it makes the plan', (await one()).tasks.map(t => t.name), ['Buy tape']);
  }),

  // An AI's answer that ends up in the box for somebody's own list, with other lines around it. No line goes missing without a word.
  'ai-list': () => part('ai-list', { ai: AI, more: CLIPBOARD }, async kit => { const { page, open, tap, check, one, words, store } = kit, { box, count, paste, main, at, use } = boxes(kit), warns = () => words(page.locator('.draft .state')), plan = async () => (await one()).tasks.map(t => t.name), again = async list => { await open(); await fill(kit, list); };
    await fill(kit, 'Order the cake, 1 day\nAsk Mom for the big table, half a day\n'); await paste('list', ANSWER); check('it stays in the box', [await box('list').inputValue(), await count('list'), await main()], [`Order the cake, 1 day\nAsk Mom for the big table, half a day\n${ANSWER}`, '5 tasks read, 5 lengths, 1 risk. 4 other lines left out.', 'Look it over']);
    await tap('Look it over'); await looks(page); check('the lines around it are shown', [await warns(), await at()], ['“Ask Mom for the big table” and “Tell me if you want fewer tasks” aren’t in the draft. They looked different from the other lines.\nAdd them', 'draft-title']); await tap('Back to the list'); check('back: the list is the way it was', [await box('list').inputValue().then(x => x.endsWith('fewer tasks.')), await at()], [true, 'use-list']);
    await tap('Look it over'); await use('Make the plan'); await page.waitForSelector('.finish-date'); check('what was typed about a task counts here, too', (await one()).tasks.map(t => [t.name, t.days])[1], ['Order the cake', 1]);
    await again('| # | Task | Days |\n|---|---|---|\n| 1 | Book the band | 1 |\n| 2 | Send the invites | 2 |\n\nAlso to do:\n- Buy ice\n- Ask Joe for the speakers\n- Return the keys'); check('a table with loose lines under it', [await count('list'), await main()], ['2 tasks read, 2 lengths. 4 other lines left out.', 'Look it over']); await tap('Look it over'); check('they’re all there', await warns(), '“Buy ice,” “Ask Joe for the speakers” and “Return the keys” aren’t in the draft. They looked different from the other lines.\nAdd them'); await tap('Add them'); await use('Make the plan'); await page.waitForSelector('.finish-date'); check('and go in with one tap', await plan(), ['Book the band', 'Send the invites', 'Buy ice', 'Ask Joe for the speakers', 'Return the keys']);
    await again('Team meeting\nTeam meeting, 1 hour\n1 | Team meeting | 0.5 days | none | must\n2 | Clean the hall | 1 day | after 1 | must'); await tap('Look it over'); check('one that’s there twice', await warns(), '“Team meeting” is on your list more often than in the draft.\nAdd it'); await tap('Add it'); await use('Make the plan'); await page.waitForSelector('.finish-date'); check('gets in there twice', await plan(), ['Team meeting', 'Clean the hall', 'Team meeting']);
    await again('Buy ice\n```\nBuy tape, 1 day\nCall Sam, 1 day\n```\nSweep'); check('a code block with a plain list in it, and lines around it', [await count('list'), await main()], ['2 tasks read, 2 lengths. 2 other lines left out.', 'Look it over']); await tap('Look it over'); check('the lines around it are named', await warns(), '“Buy ice” and “Sweep” aren’t in the draft. They looked different from the other lines.\nAdd them');
    await again(''); await box('list').evaluate((e, text) => { e.value = text; e.dispatchEvent(new Event('input', { bubbles: true })); }, Array.from({ length: 501 }, (_, i) => `${i + 1} | Task ${i + 1} | 1 day | none | must`).join('\n')); await tap('Look it over'); check('more than fits: it says so before anybody looks it over', [await kit.toast(), await page.locator('.draft').count(), (await box('list').inputValue()).length > 9000], ['That would make 501 tasks, and the app can plan 500 in one project. Put the rest in another one.', 0, true]);
    // The one that once locked somebody out: a table with an empty row, and an answer under it
    await again('Task | Days\nBook the band | 1\nSend the invites | 2\nRisks | '); check('a row that only says “Risks” isn’t a risk, and that’s said', await count('list'), '2 tasks read, 2 lengths. “Risks” has no tasks under it.'); await paste('list', `\n${PARTY}`); await tap('Look it over'); await looks(page); await page.reload(); await page.waitForSelector('[data-key=use-list]'); check('the screen opens again', await count('list'), '7 tasks read, 7 lengths, 1 risk.'); await tap('Look it over'); await use('Make the plan'); await page.waitForSelector('.finish-date'); check('and the plan is made', (await plan()).length, 7);
    // In two parts, and changed by hand after that
    const half = PARTY.indexOf('# The people'); await again(''); await paste('list', PARTY.slice(0, half)); check('the first part', await count('list'), '3 tasks read, 3 lengths.'); await paste('list', PARTY.slice(half)); check('the second part goes below it', [await box('list').inputValue(), await count('list')], [PARTY, '5 tasks read, 5 lengths, 1 risk.']);
    await box('list').evaluate(e => { const i = e.value.indexOf('2 | Order'); e.setSelectionRange(i, e.value.indexOf('\n', i) + 1); }); await alone(() => page.keyboard.press('ControlOrMeta+x')); check('a line that’s cut out of it', [await count('list'), await at()], ['4 tasks read, 4 lengths, 1 risk.', 'list']); await page.keyboard.press('ControlOrMeta+z'); check('comes back with the keyboard’s own undo', await count('list'), '5 tasks read, 5 lengths, 1 risk.');
    await paste('list', 'Task\tDays\nBuy tape\t1\nHang the lamp\t2', 'all'); check('a list from a spreadsheet needs no look', [await count('list'), await main()], ['2 tasks read, 2 lengths.', 'Make the plan']); await tap('Make the plan'); await page.waitForSelector('.finish-date'); check('and nothing is left behind', [await plan(), (await store()).draft, (await store()).boxes], [['Buy tape', 'Hang the lamp'], null, {}]);
  }),

  // What isn't a task is told, and what's long stays whole
  'ai-lines': () => part('ai-lines', { ai: AI, more: CLIPBOARD }, async kit => { const { page, open, tap, check, words, one } = kit, { box, count, main } = boxes(kit), warns = () => words(page.locator('.draft .state')), again = async list => { await open(); await fill(kit, list); }; await fill(kit);
    const put = text => box('list').evaluate((e, text) => { e.value = text; e.dispatchEvent(new Event('input', { bubbles: true })); }, text); await put(`${Array.from({ length: 520 }, (_, i) => `Something somebody said ${i + 1}`).join('\n')}\n${PARTY}`); check('a long chat around a draft', await count('list'), '5 tasks read, 5 lengths, 1 risk. 520 other lines left out.'); await tap('Look it over'); await looks(page); check('is no reason to turn it away', await warns(), '“Something somebody said 1,” “Something somebody said 2” and 518 more aren’t in the draft. They looked different from the other lines.\nAdd them'); await tap('Add them'); check('but all of it is too much', [await kit.toast(), await words(page.locator('.draft-head')).then(x => x.split('\n')[1].split('.')[0])], ['That would make 525 tasks, and the app can plan 500 in one project. Put the rest in another one.', '5 tasks']);
    await again('WEDDING\t\t\nTask\tDays\tWho\nBook the band\t1\tAna\nTotal\t1\t\nMusic:'); check('lines that can’t be tasks are counted', [await count('list'), await main()], ['1 task read, 1 length. 2 other lines left out. “Music” has no tasks under it.', 'Look it over']); await tap('Look it over'); check('and named', await words(page.locator('.draft > .hint')), '“WEDDING” and “Total 1” aren’t tasks, so they’re left out. “Music” has no tasks under it.');
    await again(`${'Tell everybody where to park. '.repeat(4)}\nTask | Days\nBook the band | 1\nTotal | 1\n\`\`\`\n${PARTY}\n\`\`\``); await tap('Look it over'); check('a long one is cut, and a | is a space', [await warns(), await words(page.locator('.draft > .hint'))], ['“Tell everybody where to park. Tell everybody where to park. Tell…” and “Book the band” aren’t in the draft. They looked different from the other lines.\nAdd them', '“Total 1” isn’t a task, so it’s left out.']);
    // The request itself, in the wrong box
    await again('Buy ice'); await page.locator('.ask-ai .fold summary').click(); const ask = await copied(page, () => tap('Copy the request')); await put(ask); check('the request is no list', [await count('list'), await main()], ['That’s the request. Paste it into an AI chat, and copy what the AI answers.', 'Make the plan']); await tap('Make the plan'); check('and makes no plan', [await kit.toast(), await kit.hash(), await box('list').inputValue()], ['Type at least one task.', '#/new/4', ask]);
    await put('Buy ice'); await box('answer').evaluate((e, text) => { e.value = text; e.dispatchEvent(new Event('input', { bubbles: true })); }, ask); await tap('Make the plan'); await page.waitForSelector('.finish-date'); check('and in the box for the answer, it doesn’t go along with the plan', [(await one()).tasks.map(t => t.name), (await kit.store()).boxes], [['Buy ice'], {}]); await again('Buy ice');
    // A note that's longer than a screen
    const long = 'Ask about the chairs. '.repeat(200).trim(), note = page.locator('dialog [data-key=note]'); await put(`Task\tDays\tNotes\nCall the hall\t1\t${long}\nEat\t1\t`); await tap('Make the plan'); await page.waitForSelector('.finish-date'); await open(`#/p/${(await one()).id}/tasks`); await page.getByRole('button', { name: /^Call the hall/ }).first().click(); await tap('See the note');
    check('a long note is whole', await note.inputValue(), long); await note.focus(); await page.keyboard.press('ControlOrMeta+End'); await page.keyboard.type(' Twice.'); await kit.back(); check('and stays that way when somebody adds to it', (await one()).tasks[0].note, `${long} Twice.`);
  }),

  // The two boxes of a project that has a list already
  'ai-boxes': () => part('ai-boxes', { ai: AI, store: saved(project()), more: CLIPBOARD }, async kit => { const { page, open, tap, check, act, toast, title, words, store, one, sheets } = kit, { box, count, paste, main, at, use } = boxes(kit, 'dialog'), foot = () => words(page.locator('dialog .sheet-foot')), text = '# Tables\n1 | Borrow tables | 1 day | none | must\n2 | Return tables | 1 day | after 1 | must\nAssume | The church has tables', typed = 'Borrow tables, 2 days\nCall the city\n', tasks = async () => (await one()).tasks.length, mine = async () => { const { list = '', answer = '' } = (await store()).boxes.demo || {}; return list || answer ? { list, answer } : null; };
    await open('#/p/demo/tasks'); const before = await tasks(); await tap('Paste a list'); await box('list').fill(typed); await kit.back(); await tap('Paste a list'); check('typed, and closed with Back: it’s still there', await box('list').inputValue(), typed);
    await page.waitForTimeout(80); await page.mouse.click(180, 10); await page.waitForTimeout(100); await page.reload(); await page.waitForSelector('main'); await tap('Paste a list'); check('after a tap beside the sheet and a reload, too', [await box('list').inputValue(), await main()], [typed, 'Add these']);
    await paste('list', text); check('an AI’s lines under it', [await count('list'), await main()], ['2 tasks read, 2 lengths. 2 other lines left out.', 'Look it over']); await tap('Look it over'); check('the look-over', [await title(), await words(page.locator('dialog .state')), await at(), await foot()], ['Here’s a draft', '“Call the city” isn’t in the draft. It looked different from the other lines.\nAdd it', 'H2', '2 tasks\nAdd these']);
    await tap('Back to the list'); check('and back', [await title(), await box('list').inputValue(), await at()], ['Paste a list', typed + text, 'use-list']); await tap('Look it over'); await tap('Close'); await page.waitForTimeout(80); check('closed: the button for the AI’s own draft says nothing about it', await page.locator('main [data-key=ai]').innerText(), 'Let AI draft it');
    await tap('Paste a list'); check('and the list is still in its box', await box('list').inputValue(), typed + text); await tap('Look it over'); await tap('Add it'); check('it goes in without a heading of its own', (await heads(page)).at(-1), 'Everything else\nCall the city'); await use('Add these'); await page.waitForTimeout(80); check('added, with what was typed about it', [(await one()).tasks.slice(-4).map(t => [t.name, t.days]), (await toast()).split('.')[0], await mine()], [[['Borrow tables', 2], ['Return tables', 1], ['Call the city', null], ['The potluck is over and the park is clean', 0]], 'Added 3 tasks', null]);
    await act('Undo'); check('undone: the list is back in its box', [await tasks(), (await mine()).list], [before, typed + text]); await tap('Paste a list'); await box('list').fill('Buy tape'); await tap('Add these'); await page.waitForTimeout(80); check('a plain list goes right in', [await tasks(), await toast(), await mine()], [before + 1, 'Added 1 task.', null]);
    await tap('Paste a list'); await box('list').fill('Hang the lamp'); await page.keyboard.press('Escape'); await page.waitForTimeout(80); check('the message about the last one is still there', await toast(), 'Added 1 task.'); await act('Undo'); check('an undo doesn’t take the place of what’s been typed since', [await tasks(), (await mine()).list], [before, 'Buy tape\nHang the lamp']);
    // The answer from an AI chat
    await tap('Let AI draft it'); await page.locator('dialog .fold summary').click(); check('its box is empty: that’s another one', await box('answer').inputValue(), ''); await paste('answer', 'Assume | Nothing is missing.'); check('an answer without tasks', await count('answer'), 'No new tasks in it.'); await tap('Look it over'); check('nothing is missing, and it says so', [await words(page.locator('dialog .ask-ai > .state')), await box('answer').inputValue(), await at()], ['The AI looked at your list and found nothing that’s missing.', '', 'H2']);
    const more = 'You could rent a tent, too.\nAssume | Nothing is missing.'; await paste('answer', 'What kind of tables are they?\nAssume | The church has tables'); check('an answer that asks back', await count('answer'), 'No tasks in it yet.'); await paste('answer', more, 'all'); await tap('Look it over'); check('an answer that says more than that stays in its box', [await words(page.locator('dialog .ask-ai > .state')), await box('answer').inputValue()], ['The AI looked at your list and found nothing that’s missing.', more]); await box('answer').fill('');
    await paste('answer', `Here you go:\n${text}`); await tap('Close'); await page.waitForTimeout(80); await tap('Let AI draft it'); check('one with tasks is still there after closing, and the way to it is open', [await box('answer').inputValue(), await page.locator('dialog .fold').evaluate(e => e.open)], [`Here you go:\n${text}`, true]); await tap('Look it over'); check('looked over', [await title(), await page.locator('dialog .state').count(), await foot()], ['Here’s a draft', 0, '2 tasks\nAdd these']);
    await use('Add these'); await page.waitForTimeout(80); check('added: the answer is used up, and the other box is the way it was', [await tasks(), (await one()).notes.at(-1).text, await mine()], [before + 2, 'We’re assuming: The church has tables', { list: 'Buy tape\nHang the lamp', answer: '' }]);
    // Gone and back with its project
    await tap('More for this project'); await tap('Name, dates and days off'); await tap('Delete this project'); await page.waitForTimeout(150); check('deleted: nothing of it is left', (await store()).boxes, {}); await act('Undo'); check('brought back with what was in its boxes', await mine(), { list: 'Buy tape\nHang the lamp', answer: '' });
    // The example is never saved, but its boxes work the same
    await open('#/p/example/tasks'); await tap('Paste a list'); await paste('list', `Buy tape\n${PARTY}`); await tap('Close'); await page.waitForTimeout(80); await tap('Paste a list'); check('the example', [await count('list'), await main(), Object.keys((await store()).boxes)], ['5 tasks read, 5 lengths, 1 risk. 1 other line left out.', 'Look it over', ['demo']]); await tap('Look it over'); await tap('Add it'); check('looks it over, too', [await title(), await foot(), await sheets()], ['Here’s a draft', '6 tasks\nAdd these', 1]);
  }),

  // A draft that's still being written, or waits to be used, and a pasted list: neither gets in the other's way
  'ai-both': () => part('ai-both', { ai: AI, store: saved(project()), more: CLIPBOARD }, async kit => { const { page, open, tap, check, act, toast, title, words, store, one, another } = kit, { box, paste, use } = boxes(kit, 'dialog'), say = byHandSay(page), foot = () => words(page.locator('dialog .sheet-foot')), link = () => page.locator('main [data-key=ai]').innerText(), OWN = '1 | Buy tape | 1 day | none | must\n2 | Hang the lamp | 1 day | after 1 | must';
    await page.addInitScript(byHand); await open('#/p/demo/tasks'); const before = (await one()).tasks.length; await tap('Let AI draft it'); await page.locator('dialog [data-key=draft-it]').click(); await page.waitForFunction(() => window.ai); await tap('Close'); await page.waitForTimeout(80); await tap('Paste a list'); check('while the AI writes, a list can go in', await title(), 'Paste a list'); await paste('list', OWN); await tap('Look it over');
    await say('text', '1 | Clean the park | 1 day | none | must\n'); await say('end'); check('the AI is finished, and what’s being looked over stays', [await toast(), await foot()], ['The draft for “Neighborhood potluck” is ready.', '2 tasks\nAdd these']); await use('Add these'); await page.waitForTimeout(80); check('the list goes in, and the AI’s draft still waits', [(await one()).tasks.length, (await toast()).split('.')[0], await link()], [before + 2, 'Added 2 tasks', 'Look at the AI’s draft']);
    await tap('Paste a list'); await paste('list', OWN); await tap('Look it over'); await tap('Back to the list'); check('back to a list isn’t back to the AI’s draft', [await title(), await box('list').inputValue(), Object.values((await store()).answers).map(a => a.text)], ['Paste a list', OWN, ['1 | Clean the park | 1 day | none | must\n']]);
    // The same list in another tab
    const b = await another(); await b.open('#/p/demo/tasks'); await b.tap('Paste a list'); check('it’s there in another tab', await b.page.locator('dialog [data-key=list]').inputValue(), OWN); await tap('Look it over'); await b.tap('Look it over'); await b.page.waitForTimeout(520); await b.tap('Add these'); await page.waitForTimeout(150); check('used over there: it’s used up here, and can’t go in twice', [await title(), await box('list').inputValue(), (await one()).tasks.length], ['Paste a list', '', before + 4]);
    await box('list').focus(); await b.tap('Paste a list'); await b.page.locator('dialog [data-key=list]').fill('Rake the leaves'); await page.waitForTimeout(150); check('typed over there while the cursor is in the box here: it’s here, too', [await box('list').inputValue(), await words(page.locator('dialog [data-key=said-list]'))], ['Rake the leaves', '1 task read.']);
    await b.page.locator('dialog [data-key=list]').fill(OWN); await page.waitForTimeout(150); await tap('Look it over'); await b.tap('Look it over'); await page.waitForTimeout(520); const at = await page.locator('dialog .sheet-foot .main').boundingBox(); await page.mouse.move(at.x + 20, at.y + 10); await page.mouse.down(); await b.tap('Add these'); await page.waitForTimeout(150); await page.mouse.up(); await page.waitForTimeout(100); check('pressed here while it’s being used over there: it goes in once', [(await one()).tasks.length, await title(), await box('list').inputValue()], [before + 6, 'Paste a list', '']); await b.page.close();
    await tap('Close'); await page.waitForTimeout(80); await tap('Look at the AI’s draft'); await tap('Add these'); await page.waitForTimeout(80); check('and in the end, the AI’s', [(await one()).tasks.length, (await store()).answers], [before + 7, {}]);
    // It doesn't work out while a list is looked over
    const fails = async () => { await page.evaluate(() => { window.ai = null; }); await tap('Let AI draft it'); await page.locator('dialog [data-key=draft-it]').click(); await page.waitForFunction(() => window.ai); await tap('Close'); await page.waitForTimeout(80); await tap('Paste a list'); await box('list').fill(OWN); await tap('Look it over'); await say('breakOff'); }, WHY = 'It broke off before any tasks came. It still counts as one of today’s drafts.';
    await fails(); check('the AI’s draft breaks off meanwhile', [await toast(), await title()], ['The draft for “Neighborhood potluck” didn’t work out.', 'Here’s a draft']); await act('See why'); await page.waitForTimeout(150); check('and that’s why', [await title(), await words(page.locator('dialog .trouble'))], ['Let AI draft it', WHY]); await tap('Close'); await page.waitForTimeout(80);
    await fails(); await tap('Close'); await page.waitForTimeout(80); await tap('Let AI draft it'); check('whoever doesn’t ask then sees it later', await words(page.locator('dialog .trouble')), WHY); await tap('Close'); await page.waitForTimeout(80); await tap('Let AI draft it'); check('once', await page.locator('dialog .trouble').count(), 0);
  }),

  // More than the AI can read or write
  'ai-long': () => part('ai-long', { ai: AI, store: saved(project(Array.from({ length: 450 }, (_, i) => `Bring a chair to table number ${i + 1}, 1 day`).join('\n'))) }, async kit => { const { page, open, tap, check, has, words } = kit, box = page.locator('main [data-key=list]'), line = 'Send the invitations to everybody on this street, 1 day\n';
    await fill(kit, line.repeat(40)); check('a list that fits', await page.locator('[data-key=draft-it]').count(), 1); await box.focus(); await box.evaluate(e => { e.setSelectionRange(e.value.length, e.value.length); }); await page.keyboard.insertText(line.repeat(20)); await page.waitForTimeout(40);
    check('one that’s too long: it says what to do instead', [await page.locator('[data-key=draft-it]').count(), await words(page.locator('.ask-ai > .hint').first()), await page.evaluate(() => document.activeElement.dataset.key)], [0, 'Your list is too long for the AI to write out again. Make the plan first. Then tap “Let AI draft it” on Tasks, and it adds what’s missing.', 'list']);
    await page.keyboard.press('Control+A'); await page.keyboard.insertText('Bake a cake'); await page.waitForTimeout(40); check('shorter again', [await page.locator('[data-key=draft-it]').count(), await has('It keeps what you’ve typed and adds what’s missing.')], [1, true]);
    await page.addInitScript(() => { const now = window.fetch; window.sent = []; window.fetch = (url, more) => { if (more?.body) window.sent.push(JSON.parse(more.body)); return now(url, more); }; }); await page.reload(); await open('#/p/demo/tasks'); await tap('Let AI draft it'); const hint = await words(page.locator('dialog .ask-ai > .hint').first()), n = +hint.match(/first (\d+) of your 450 tasks/)?.[1];
    check('a project with more tasks than it can read says how many it reads', n > 300 && n < 450); await page.locator('dialog [data-key=draft-it]').click(); await page.waitForTimeout(60); check('and that’s what’s sent', await page.evaluate(() => window.sent[0].project.have.length), n);
  }),

  // A plan that was half typed with the version before this one, which gave it no id
  'ai-before': () => part('ai-before', { ai: { ...AI, draft: said(PARTY) }, store: JSON.stringify({ v: 1, projects: [], draft: { name: 'Sam’s birthday', goal: '', start: TODAY, due: '2026-12-31', workdays: [1, 2, 3, 4, 5], daysOff: [], list: 'Bake a cake' } }) }, async kit => { const { page, open, check, has, store } = kit;
    await open('#/new/4'); await draftIt(page); await looks(page); check('it gets its draft', [await has('Here’s a draft'), Object.keys((await store()).answers).join() === (await store()).draft.id], [true, true]); await page.reload(); await looks(page); check('and keeps it', await has('Here’s a draft'));
  }),

  // A slow connection
  'ai-slow': () => part('ai-slow', { ai: { ...AI, draft: { error: 'busy' } }, broken: 'Failed to load resource' }, async kit => { const { page, tap, check, sees, toast, server } = kit;
    server.wait = 900; await fill(kit); server.wait = 0; server.status = { left: 1, why: '' }; await draftIt(page); await kit.sign(); check('how many are left', await sees('1 free draft left today.')); await page.waitForTimeout(950);
    await page.getByRole('link', { name: 'Back' }).click(); await page.waitForTimeout(60); await tap('Next'); check('an older number that came later doesn’t count', await sees('1 free draft left today.'));
    server.wait = 1500; await draftIt(page); await tap('Stop'); check('stopped before the server had said anything', [await toast(), await page.locator('[data-key=draft-it]').count(), await page.locator('.ask-ai .trouble').count()], ['Stopped before the AI began. It may still count as one of today’s drafts.', 1, 0]);
  }),

  // Trouble belongs to one project
  'ai-old': () => part('ai-old', { ai: { ...AI, draft: { error: 'busy' } }, broken: 'Failed to load resource' }, async kit => { const { page, tap, check, open, sign } = kit;
    await fill(kit, 'Bake a cake'); await draftIt(page); check('it didn’t work', (await sign()).slice(0, 35), 'The AI has too much to do right now'); await tap('Make the plan'); await page.waitForSelector('.finish-date');
    await open(); await fill(kit); check('the next project starts without it', await page.locator('.ask-ai .trouble').count(), 0);
    // An AI's draft that belongs to another project
    await page.evaluate(k => { const d = JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify({ ...d, answers: { another: { text: '1 | Buy tents | 1 day | none | must', end: 'done', out: [], on: 1 } } })); }, KEY); await page.reload(); await page.waitForSelector('.ask-ai'); check('and never gets another one’s draft', await page.locator('[data-key=draft-it]').count(), 1);
  }),

  // Deleted and brought back, and so is its draft
  'ai-undo': () => part('ai-undo', { ai: AI, store: saved(project()) }, async kit => { const { page, open, tap, check, act, store, hash } = kit, say = byHandSay(page), link = async () => { await open('#/p/demo/tasks'); return page.locator('main [data-key=ai]').innerText(); };
    const begin = async () => { await page.evaluate(() => { window.ai = null; }); await tap('Let AI draft it'); await page.locator('dialog [data-key=draft-it]').click(); await page.waitForFunction(() => window.ai); await tap('Close'); }, remove = async () => { await tap('More for this project'); await tap('Name, dates and days off'); await tap('Delete this project'); await page.waitForTimeout(150); };
    await page.addInitScript(byHand); await open('#/p/demo/tasks'); await begin(); await say('text', '1 | Clean the park | 1 day | none | must\n'); await say('end'); await remove(); check('gone with its project', [await hash(), (await store()).answers], ['#/', {}]);
    await act('Undo'); check('and back with it', [(await store()).projects.length, await link()], [1, 'Look at the AI’s draft']); await tap('Look at the AI’s draft'); await tap('Throw it away'); await tap('Close');
    await begin(); await remove(); await say('text', '1 | Clean the park | 1 day | none | must\n'); await say('end'); await act('Undo'); check('finished while it was gone', [Object.values((await store()).answers).map(a => a.end), await link()], [['done'], 'Look at the AI’s draft']);
    await tap('Look at the AI’s draft'); await tap('Throw it away'); await tap('Close'); await begin(); await remove(); await act('Undo'); await page.evaluate(() => { location.hash = '#/p/demo/tasks'; }); await page.waitForTimeout(60); check('brought back while it’s still being written', await page.locator('main [data-key=ai]').innerText(), 'The AI is writing');
    await say('text', '1 | Clean the park | 1 day | none | must\n'); await say('end'); check('and it gets there', await page.locator('main [data-key=ai]').innerText(), 'Look at the AI’s draft');
  }),

  // Thrown away, more typed, and brought back
  'ai-back': () => part('ai-back', { ai: { ...AI, draft: said(PARTY) } }, async kit => { const { page, tap, check, act, one, words, server } = kit, warns = () => words(page.locator('.draft .state')), list = page.locator('main [data-key=list]'), message = () => page.locator('.toast.on').count();
    await fill(kit, 'Order the cake\nBuy ice'); await draftIt(page); await looks(page); await tap('Add it'); await page.locator('.draft summary', { hasText: 'What you typed' }).click(); await page.getByRole('checkbox', { name: 'Buy ice' }).click(); await tap('Throw it away');
    await list.fill('Order the cake\nBuy ice\nCall Mom'); await act('Undo'); check('a draft that’s back asks about everything that has been typed by now', await warns(), 'You typed “Buy ice” and “Call Mom.” The draft doesn’t have them in those words.\nAdd them');
    await tap('Add them'); await tap('Make the plan'); await page.waitForSelector('.finish-date'); check('and with one tap, all of it is in there', (await one()).tasks.slice(-2).map(t => t.name), ['Buy ice', 'Call Mom']);
    await kit.open(); await fill(kit); await draftIt(page); await looks(page); await tap('Throw it away'); check('the message with its “Undo”', await message(), 1); await list.fill(PARTY); await tap('Look it over'); check('goes away once something else is looked over', [await message(), await page.locator('.draft').count()], [0, 1]);
    // The AI's draft breaks off, and an answer from another chat takes its place
    await tap('Back to the list'); await list.fill(''); server.draft = said('Sorry'); await draftIt(page); await page.locator('.ask-ai .trouble').waitFor(); await page.locator('.ask-ai .fold summary').click(); await page.locator('main [data-key=answer]').fill(PARTY); await page.locator('[data-key=use-answer]').click(); await looks(page); await tap('Back to the answer'); check('what went wrong before isn’t said again', await page.locator('.trouble').count(), 0);
  }),

  // No free drafts left. On a project, there's only one way then, so it's open from the start.
  'ai-only': () => part('ai-only', { ai: { status: { left: 0, why: 'everyone' } }, store: saved(project()) }, async kit => { const { page, open, tap, check, sees } = kit;
    await open('#/p/demo/tasks'); await tap('Let AI draft it'); check('used up for today: the other way is open', [await sees('Today’s free AI drafts are used up. There are more tomorrow.'), await page.locator('dialog .fold').evaluate(e => e.open), await page.locator('dialog [data-key=draft-it]').count()], [true, true, 0]);
  }),

  // The same app in two tabs
  'ai-tabs': () => part('ai-tabs', { ai: AI, store: saved(project()) }, async kit => { const { page, open, tap, check, another, one, title, sheets, hash, store } = kit, b = await another(), say = byHandSay(page), asked = () => kit.server.asked.filter(x => x[0] === 'draft').length, link = k => k.page.locator('main [data-key=ai]').innerText(), later = (ms = 150) => b.page.waitForTimeout(ms), before = 9;
    const begin = async () => { await page.evaluate(() => { window.ai = null; }); await page.locator('dialog [data-key=draft-it]').click(); await page.waitForFunction(() => window.ai); await later(); }, away = on => page.evaluate(v => { Object.defineProperty(document, 'hidden', { value: v, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }, on);
    await b.page.addInitScript(() => addEventListener('storage', e => { if (window.deaf) e.stopImmediatePropagation(); }, true));
    await page.addInitScript(byHand); await open('#/p/demo/tasks'); await b.open('#/p/demo/tasks'); await tap('Let AI draft it'); await begin(); check('the other tab knows', await link(b), 'The AI is writing');
    await b.tap('The AI is writing'); check('and waits for it', [await b.title(), await b.words(b.page.locator('dialog .sheet-in'))], ['Writing your draft', 'In another tab. It’ll be here, too, as soon as it’s finished.']);
    await say('text', '1 | Borrow trash cans | 0.5 days | none | must\n2 | Clean'); await away(true); await later(400); check('it doesn’t take the first half for all of it', await b.title(), 'Writing your draft'); await away(false);
    await say('text', ' the park | 1 day | after 1 | must\n'); await say('end'); await later(); check('then it’s there in both', [await title(), await b.title()], ['Here’s a draft', 'Here’s a draft']);
    await b.tap('Add these'); await later(); check('used in one, it’s used up in the other', [await title(), (await one()).tasks.length], ['Let AI draft it', before + 2]);
    // Finished while nobody was looking, and used in the other tab by the time somebody comes back
    await begin(); await tap('Close'); await say('text', '1 | Rake the leaves | 0.5 days | none | must\n'); await away(true); await say('end'); await later(); await b.tap('Look at the AI’s draft'); await b.tap('Add these'); await later(); await away(false); check('no news about something that’s used up', [await kit.toast(), (await one()).tasks.length], ['', before + 3]);
    // Both tabs at the same moment: the second one doesn't know yet, because nothing it hears from the first one gets through
    await b.page.evaluate(() => { window.deaf = true; }); await tap('Let AI draft it'); await begin(); await b.tap('Let AI draft it'); await b.page.locator('dialog [data-key=draft-it]').click(); await later(); check('only one of them asks', asked(), 0);
    await b.page.evaluate(k => { window.deaf = false; dispatchEvent(new StorageEvent('storage', { key: k, storageArea: localStorage })); }, KEY); check('and the other one waits', await b.title(), 'Writing your draft'); await b.tap('Close'); await tap('Stop');
    await begin(); await say('text', '1 | Sweep the path | 0.5 days | none | must\n2 | Wa'); await away(true); await page.close(); await b.sees('Look at the AI’s draft'); check('a tab that’s closed: the other one gets what had come', await link(b), 'Look at the AI’s draft'); await b.tap('Look at the AI’s draft'); check('and says so', await b.words(b.page.locator('dialog .trouble')), 'It broke off, so the end may be missing.');
    const c = await another(); await c.open('#/p/demo/tasks'); await c.tap('Look at the AI’s draft'); await b.tap('Close'); await b.tap('More for this project'); await b.tap('Name, dates and days off'); await b.tap('Delete this project'); await later(300); check('its project is deleted in another tab', [await c.sheets(), await c.hash()], [0, '#/']);
    // One that's still being typed in
    await c.page.addInitScript(byHand); await c.page.reload(); await fill(c); await draftIt(c.page); await c.page.waitForFunction(() => window.ai); await b.open('#/new/4'); await later(); check('a new project, too', await b.words(b.page.locator('main .draft')), 'Writing your draft\nIn another tab. It’ll be here, too, as soon as it’s finished.'); await c.page.close(); check('and what became of it', await b.sign(), 'It broke off before any tasks came. It still counts as one of today’s drafts.');
  }),

  // Two tabs that get in each other's way
  'ai-two': () => part('ai-two', { ai: AI, store: saved(project()) }, async kit => { const { page, open, tap, check, act, toast, another, store } = kit, b = await another(), say = byHandSay(page), later = (ms = 150) => page.waitForTimeout(ms), link = k => k.page.locator('main [data-key=ai]').innerText(), DRAFT = '1 | Borrow trash cans | 0.5 days | none | must\n2 | Clean the park | 1 day | after 1 | must\n', tasks = async () => (await store()).projects[0].tasks.length;
    const begin = async () => { await page.evaluate(() => { window.ai = null; }); await tap('Let AI draft it'); await page.locator('dialog [data-key=draft-it]').click(); await page.waitForFunction(() => window.ai); await later(); }, remove = async k => { await k.tap('More for this project'); await k.tap('Name, dates and days off'); await k.tap('Delete this project'); await later(); };
    await page.addInitScript(byHand); await open('#/p/demo/tasks'); await b.open('#/p/demo/tasks'); const before = await tasks();
    // Deleted over there while it's being written here
    await begin(); await tap('Close'); await remove(b); await say('text', DRAFT); await say('end'); await later(); check('finished while its project is gone', (await store()).answers, {}); await b.act('Undo'); await later(500); await b.page.evaluate(() => { location.hash = '#/p/demo/tasks'; }); await later(); check('brought back over there: the whole draft is there, too', [await link(b), Object.values((await store()).answers).map(a => [a.end, a.text])], ['Look at the AI’s draft', [['done', DRAFT]]]);
    // An undo that can't be done
    await open('#/p/demo/tasks'); await tap('Look at the AI’s draft'); await tap('Add these'); await later(); await b.page.getByRole('button', { name: /^Pick a date/ }).click(); await b.page.locator('dialog .task-name').fill('Pick the date'); await b.tap('Close'); await later(); await act('Undo'); check('it has changed over there: no undo, and no draft that could be added twice', [await toast(), await link(kit), (await store()).answers, await tasks()], ['It has changed again since, so that can’t be undone.', 'Let AI draft it', {}, before + 2]);
    // An older one never comes back over a newer one
    await begin(); await say('text', DRAFT); await say('end'); await later(); await tap('Throw it away'); kit.server.draft = said('1 | Rake the leaves | 1 day | none | must'); await later(); await b.tap('Let AI draft it'); await b.page.locator('dialog [data-key=draft-it]').click(); await looks(b.page); await later(); await act('Undo'); check('there’s a newer one by now', [await toast(), Object.values((await store()).answers).map(a => a.text.slice(4, 19))], ['There’s a newer draft now, so this one can’t come back.', ['Rake the leaves']]); await tap('Close'); await b.tap('Throw it away'); await b.tap('Close'); await later();
    await begin(); await say('text', DRAFT); await say('end'); await tap('Throw it away'); check('one was thrown away', await toast(), 'The draft is gone.'); await page.evaluate(() => { window.ai = null; }); await page.locator('dialog [data-key=draft-it]').click(); await page.waitForFunction(() => window.ai); check('a new one has begun here: the old message is gone', await page.locator('.toast.on').count(), 0); await tap('Stop'); await tap('Close');
    // An open sheet over there, whatever it's about, doesn't keep that tab in the past
    await b.tap('More for this project'); await begin(); await tap('Close'); await say('text', DRAFT); await say('end'); await later(); await b.tap('Close'); await later(); check('closing a sheet shows what has happened in the meantime', await link(b), 'Look at the AI’s draft'); await tap('Look at the AI’s draft'); await tap('Throw it away'); await tap('Close'); await later();
    // A tab that holds on
    const hold = () => b.page.evaluate(() => { navigator.locks.request('project-planner:draft:demo', () => new Promise(yes => { window.letGo = yes; })); }), asked = () => kit.server.asked.filter(x => x[0] === 'draft').length, slow = asked(); await hold(); await later(); await page.evaluate(() => { window.ai = null; }); await tap('Let AI draft it'); await page.locator('dialog [data-key=draft-it]').click(); await later(300); await b.page.evaluate(() => window.letGo()); await page.waitForFunction(() => window.ai); check('for a moment: it waits, and begins', await kit.title(), 'Writing your draft'); await tap('Stop'); await later();
    await hold(); await later(); await page.locator('dialog [data-key=draft-it]').click(); check('for longer: it says so', [await kit.sign('dialog .trouble'), await kit.title(), asked() - slow], ['Another tab with this app is still busy with this project. Close that tab, then try again. This one didn’t count.', 'Let AI draft it', 0]);
    await page.locator('dialog [data-key=draft-it]').click(); await later(100); await tap('Stop'); await later(400); check('stopped while it waits: nothing to say', [await kit.title(), await page.locator('dialog .trouble').count()], ['Let AI draft it', 0]); await b.page.evaluate(() => window.letGo());
  }),

  // Somebody who uses the keyboard, or listens to the screen
  'ai-keys': () => part('ai-keys', { ai: AI, store: saved(project()) }, async kit => { const { page, open, tap, check, has, server } = kit, say = byHandSay(page), at = () => page.evaluate(() => { const e = document.activeElement; return e.dataset.key || e.className || e.tagName; }), voice = () => page.locator('dialog > [role=status].visually-hidden').textContent();
    let answer; await page.addInitScript(byHand); server.wait = new Promise(yes => { answer = yes; }); await fill(kit); await page.locator('[data-key=draft-it]').focus(); check('not there yet', await has(/left today/), false); answer(); server.wait = 0; check('the number comes, and the button keeps the focus', [await kit.sees('2 free drafts left today.'), await at()], [true, 'draft-it']);
    const begin = async () => { await page.evaluate(() => { window.ai = null; }); await page.locator('[data-key=draft-it]').focus(); await page.keyboard.press('Enter'); await page.waitForFunction(() => window.ai); await page.waitForTimeout(40); };
    await begin(); await page.keyboard.press('Tab'); check('one step to Stop', await at(), 'stop'); await page.keyboard.press('Enter'); await page.waitForTimeout(60); check('after Stop, back on the button', await at(), 'draft-it');
    await begin(); await say('breakOff'); await page.waitForTimeout(60); check('and after it broke off', await at(), 'draft-it');
    await begin(); await page.getByRole('link', { name: 'Back' }).focus(); await say('text', '1 | Clean the park | 1 day | none | must\n'); await say('end'); await page.waitForTimeout(150); check('somebody who’s somewhere else on the screen stays there, and hears it', [await page.evaluate(() => document.activeElement.ariaLabel), await page.locator('body > [role=status].visually-hidden').textContent()], ['Back', 'Here’s a draft, 1 task.']);
    await open('#/p/demo/tasks'); await tap('Let AI draft it'); await begin(); await say('text', '1 | Clean the park | 1 day | none | must\n'); await say('end'); await page.waitForTimeout(150); check('in a sheet, it’s said that the draft is there', [await voice(), await at(), await page.getByRole('dialog', { name: 'Here’s a draft' }).count()], ['Here’s a draft, 1 task.', 'H2', 1]);
    await page.locator('dialog [data-key=throw-away]').focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(60); check('thrown away: it goes on at the title, and not nowhere', [await at(), await kit.title()], ['H2', 'Let AI draft it']); await page.locator('.toast.on button').focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(60); check('and after Undo, too', [await at(), await kit.title()], ['H2', 'Here’s a draft']);
  }),

  // Every way it can say no
  'ai-no': () => part('ai-no', { ai: AI, broken: 'Failed to load resource' }, async kit => { const { page, check, words, server, open, has } = kit; await fill(kit);
    const again = async () => { await page.locator('.ask-ai').waitFor(); await page.waitForTimeout(60); await draftIt(page); await page.waitForTimeout(120); return [await page.locator('.ask-ai .trouble').count() ? await words(page.locator('.ask-ai .trouble')) : await words(page.locator('.ask-ai > p').first()), await page.locator('[data-key=draft-it]').count()]; };
    const OTHER = 'The AI isn’t answering right now. This one didn’t count. Try again later, or use your own AI chat.';
    for (const [draft, text, button] of [[{ error: 'busy' }, 'The AI has too much to do right now. Try again in a minute. This one didn’t count.', 1], [{ error: 'key' }, OTHER, 1], [{ error: 'server' }, OTHER, 1], [said('', 'refusal'), 'The AI wouldn’t answer this one. Other words may help. It still counts as one of today’s drafts.', 1], [said('Sorry, I need to know more.'), 'There were no tasks in the AI’s answer. Say more about what done looks like, then try again. This one still counts.', 1], [said('Assume | It’s for about 12 people'), 'There were no tasks in the AI’s answer. Say more about what done looks like, then try again. This one still counts.', 1], [said('1 | Half a li', 'max_tokens'), 'The AI ran out of room before it wrote any tasks. Describe a smaller piece of the project, then try again. This one still counts.', 1],
      [{ error: 'you' }, 'Today’s two free AI drafts are used up. There are two more tomorrow.', 0], [{ error: 'everyone' }, 'Today’s free AI drafts are used up. There are more tomorrow.', 0], [{ error: 'month' }, 'This month’s AI drafts are used up. There are more next month.', 0], [{ error: 'credit' }, 'The AI drafts are used up for now.', 0]]) { server.draft = draft; await page.reload(); check(typeof draft === 'string' ? text.slice(0, 40) : draft.error, await again(), [text, button]); }
    check('copy and paste is still there', await page.locator('.ask-ai .fold-name').innerText(), 'Use your own AI chat\nClaude, ChatGPT, Gemini or another one');
    server.draft = { error: 'setup' }; await page.reload(); await page.locator('.ask-ai').waitFor(); await page.waitForTimeout(60); server.status = { left: 0, why: 'setup' }; await draftIt(page); await page.waitForTimeout(120); check('the server isn’t set up', [await words(page.locator('.ask-ai .trouble')), await page.locator('.ask-ai .fold-name').innerText()], [OTHER, 'Let AI draft it\nFor when you don’t know where to start']);
    server.status = AI.status; await page.reload(); check('two left', await kit.sees('2 free drafts left today.')); server.gone = true;
    check('no connection', [...await again(), await has(/left today/), await page.locator('.ask-ai .fold-name').innerText()], ['The connection broke before the AI could answer, so this one may still count. Check it, then try again.', 1, false, 'Use your own AI chat\nClaude, ChatGPT, Gemini or another one']);
    server.gone = false; server.draft = { error: 'busy' }; server.status = { left: 1, why: '' }; check('it did count: the number says so', [(await again())[1], await kit.sees('1 free draft left today.')], [1, true]);
    server.gone = true;
    await page.reload(); await page.waitForTimeout(150); check('no connection from the start: the way it was before', [await page.locator('[data-key=draft-it]').count(), await page.locator('.ask-ai .fold-name').innerText()], [0, 'Let AI draft it\nFor when you don’t know where to start']);
  }),

  'ai-copy': () => part('ai-copy', { store: saved(project()), more: CLIPBOARD }, async ({ page, open, tap, check, one, toast }) => {
    await open('#/p/demo/tasks'); await tap('Let AI draft it'); await page.waitForTimeout(80); if (!await page.locator('dialog .fold').evaluate(e => e.open)) await page.locator('dialog .fold summary').click(); const ask = await copied(page, () => tap('Copy the request'));
    check('the request has the project in it, and its list', [ask.includes('Neighborhood potluck'), ask.includes('forty neighbors have eaten together'), ask.includes('- Hand out flyers\n')], [true, true, true]);
    check('three AI chats, by their own addresses', await page.locator('dialog .steps a').evaluateAll(a => a.map(x => x.href)), ['https://claude.ai/', 'https://chatgpt.com/', 'https://gemini.google.com/']);
    await page.locator('dialog [data-key=answer]').fill('```\n1 | Borrow tables | 1 day | none | must\n2 | Return tables | 1 day | after 1 | must\n```'); await tap('Look it over'); await page.waitForTimeout(520); await tap('Add these'); check('the answer comes back in the same place', [(await one()).tasks.length, (await toast()).split('.')[0]], [11, 'Added 2 tasks']);
  }),

  // Nothing left today, for a project that has a list: copy and paste is the one way, so it's open already. And typing isn't interrupted.
  'ai-none-left': () => part('ai-none-left', { ai: { status: { left: 0, why: 'you' } }, store: saved(project()) }, async ({ page, open, tap, check, words, server }) => {
    server.wait = 500; await open('#/p/demo/tasks'); await tap('Let AI draft it'); await page.locator('dialog .fold summary').click(); const box = page.locator('dialog [data-key=answer]'); await box.fill('Borrow tables'); await box.evaluate(e => { e.same = true; }); await page.waitForTimeout(700);
    check('the answer about how many are left doesn’t interrupt somebody who’s typing', [await box.inputValue(), await page.evaluate(() => [document.activeElement.dataset.key, document.activeElement.same])], ['Borrow tables', ['answer', true]]);
    server.wait = 0; await page.reload(); await page.waitForSelector('main'); await tap('Let AI draft it'); await page.waitForTimeout(80); check('it says so, and the other way is open', [await words(page.locator('dialog .ask-ai > p').first()), await page.locator('dialog [data-key=draft-it]').count(), await page.locator('dialog .fold').evaluate(e => e.open), await page.locator('dialog [data-key=answer]').inputValue()], ['Today’s two free AI drafts are used up. There are two more tomorrow.', 0, true, 'Borrow tables']);
  }),

  // Dan's own page
  'ai-owner': () => part('ai-owner', { ai: AI }, async kit => { const { page, open, tap, check, has, words, server, store } = kit; const stats = () => page.locator('.stats li').allInnerTexts(), pass = () => page.evaluate(() => localStorage.getItem('project-planner:passcode'));
    server.owner = { left: 0, why: 'passcode' }; await open('#/owner'); check('nobody sees anything without the passcode', [await words(page.locator('main')), server.asked], ['The AI\nFor the person who runs this app.\nPasscode\nOpen', []]);
    await page.getByLabel('Passcode').fill('guess'); await tap('Open'); await page.waitForTimeout(80); check('a wrong one isn’t kept', [await words(page.locator('.trouble')), await pass()], ['That isn’t the passcode.', null]);
    server.owner = { left: 0, why: 'too-many-tries' }; await page.getByLabel('Passcode').fill('guess'); await tap('Open'); check('ten wrong ones', await kit.sees('Too many wrong tries today.') && await words(page.locator('.trouble')), 'Too many wrong tries today. The right one works again tomorrow.');
    await fill({ page, open: async h => { await page.evaluate(x => { location.hash = x; }, h); await page.waitForTimeout(60); }, tap }); check('somebody who only guessed still gets the free ones', [await kit.sees('2 free drafts left today.'), await page.locator('.ask-ai .trouble').count()], [true, 0]); await page.evaluate(() => { location.hash = '#/owner'; }); await page.waitForTimeout(60); check('and the page has forgotten the guess', await page.locator('.trouble').count(), 0);
    server.owner = { left: 9, why: '', today: { yours: 1, visitors: 3 }, month: { drafts: 12, cents: 74.4 }, most: { yours: 10, visitors: 20, cents: 6000 }, trouble: { why: 'credit', on: '2026-12-20' }, checks: { left: 18, why: '', today: { yours: 2, visitors: 5 }, month: { checks: 4, cents: 10 }, most: { yours: 20, visitors: 20 } } };
    await page.getByLabel('Passcode').fill(' the right one '); await tap('Open'); await page.waitForTimeout(80); check('the numbers', [await stats(), server.asked.at(-1)], [['$0.74\nthis month\n$60.00 at most', '12 drafts\nthis month\n5.4 cents each', '4 checks\nthis month\n2.5 cents each'], ['owner', { passcode: 'the right one' }]]);
    check('and today’s', (await page.locator('main .reading').allInnerTexts()).map(x => x.trim()), ['Drafts today: 1 of your 10, and 3 of the visitors’ 20.', 'Checks today: 2 of your 20, and 5 of the visitors’ 20.']);
    check('what went wrong last', await words(page.locator('.trouble')), 'The API credit was used up on Dec 20. See what’s left.');
    server.draft = said(PARTY); await open('#/new'); await page.getByLabel('Name').fill('Mine'); await tap('Next'); await tap('Next'); await tap('Next'); await page.waitForTimeout(80); check('his own drafts', await has('9 drafts left today.')); await draftIt(page); await looks(page); check('what one cost, only for him', [server.asked.find(x => x[0] === 'draft')[1].passcode, await has(/^Only you see this: it took \d+ seconds? and cost 6\.56 cents\.$/)], ['the right one', true]);
    check('the passcode stays out of what the app saves and backs up', JSON.stringify(await store()).includes('the right one'), false);
    await open('#/owner'); await page.waitForTimeout(80); await tap('Forget the passcode here'); check('forgotten', [await pass(), await page.getByLabel('Passcode').count()], [null, 1]);
    server.owner = { left: 0, why: 'setup', error: 'setup', missing: ['a PASSCODE with at least 12 letters'] }; await page.getByLabel('Passcode').fill('x'); await tap('Open'); await page.waitForTimeout(80); check('a secret is missing', await words(page.locator('main .reading')), 'The server is running, but it still needs a PASSCODE with at least 12 letters. Put it in Cloudflare, under “Runtime variables and secrets,” and tick “Secret” there.');
  }),
  // A passcode that this browser has kept, and that doesn't work right now
  'ai-passcode': () => part('ai-passcode', { ai: { ...AI, draft: { error: 'credit' }, owner: { left: 9, why: '', today: { yours: 1, visitors: 0 }, month: { drafts: 1, cents: 6 }, most: { yours: 10, visitors: 20, cents: 6000 }, trouble: { why: 'credit', on: '2026-12-21' } } }, broken: 'Failed to load resource' }, async kit => { const { page, tap, check, sees, sign, words, server } = kit, go = h => page.evaluate(x => { location.hash = x; }, h), pass = () => page.evaluate(() => localStorage.getItem('project-planner:passcode'));
    await page.addInitScript(() => { if (!sessionStorage.once) { sessionStorage.once = '1'; localStorage.setItem('project-planner:passcode', 'the old one, long'); } }); const right = server.owner;
    await fill(kit); check('it works', await sees('9 drafts left today.')); await draftIt(page); await sees('The AI drafts are used up for now.'); await go('#/owner'); check('the credit is gone: his page says so, and doesn’t ask for the passcode again', [await sign('main .trouble'), await page.getByLabel('Passcode').count()], ['The API credit was used up on Dec 21. See what’s left.', 0]);
    server.owner = { left: 0, why: 'too-many-tries' }; server.draft = { error: 'busy' }; await page.reload(); await fill(kit); check('ten wrong ones from this connection: the free ones are there, and it’s kept for tomorrow', [await sign(), await sees('2 free drafts left today.'), await pass()], ['Too many wrong passcodes today. Yours works again tomorrow.', true, 'the old one, long']);
    await draftIt(page); await sees('The AI has too much to do right now.'); check('it isn’t sent along then', server.asked.filter(x => x[0] === 'draft').map(x => x[1].passcode), ['the old one, long', undefined]);
    server.owner = right; await page.reload(); check('the next day', await sees('9 drafts left today.'));
    const here = await page.evaluate(() => location.hash); await go('#/owner'); await page.locator('.stats').waitFor(); check('one draft is “1 draft”', await page.locator('.stats li').allInnerTexts(), ['$0.06\nthis month\n$60.00 at most', '1 draft\nthis month\n6 cents']);
    server.owner = { ...right, trouble: { why: 'key', on: '2026-12-21' } }; await tap('Check again'); check('the AI turned the key down: where the new one goes, in the words on his screen', await sees('The AI turned the key down on Dec 21.') && await words(page.locator('main .trouble')), 'The AI turned the key down on Dec 21. It may have run out. Make a new key, then put it in Cloudflare, under “Runtime variables and secrets,” as the new ANTHROPIC_API_KEY.'); await go(here); await page.locator('.ask-ai').waitFor();
    server.owner = { left: 0, why: 'passcode' }; await page.reload(); check('it has changed', [await sign(), await sees('2 free drafts left today.'), await pass()], ['Your passcode has changed. Type the new one.', true, null]);
    await page.getByRole('link', { name: 'Type the new one' }).click(); await sees('For the person who runs this app.'); check('and there he can type it', await words(page.locator('main')), 'The AI\nFor the person who runs this app.\nThe passcode has changed. Type the new one.\nPasscode\nOpen'); server.owner = right; await page.getByLabel('Passcode').fill('the new one, long'); await tap('Open'); await page.locator('.stats').waitFor(); check('it’s kept', [await pass(), await page.locator('.stats li').count()], ['the new one, long', 2]);
  }),

  // Writing down what you do: “Start” opens the place for it, and everything stays.
  'write': () => Promise.all([
    part('write', { ai: AI, store: saved(project('1 | Paint the wall | 2 days | none | must\n2 | Wait for the paint to dry | 2 days | after 1 | must\n3 | Hang the shelves | 1 day | after 2 | must', { notes: [], unsure: undefined })) }, async kit => { const { page, open, check, title, sheets, task, words, back, toast, act, day, has } = kit;
      const press = name => page.getByRole('button', { name, exact: true }).last().click().then(() => page.waitForTimeout(120)), box = key => page.locator(`.work-sheet [data-key="${key}"]`), wall = () => task('Paint the wall'), log = async () => ((await wall()).log || []).map(d => [d.on.slice(5), d.text]);
      await open('#/p/demo'); await press('Start: Paint the wall'); check('“Start” opens it', [await title(), (await wall()).status, await toast(), await words(page.locator('.work-name'))], ['Working on it', 'doing', 'Started.', 'Paint the wall']);
      check('and nothing is typed for you, so no keyboard is in the way', await page.evaluate(() => document.activeElement.tagName), 'H2'); await act('Undo'); await page.waitForTimeout(120); check('Undo closes it, too', [await sheets(), (await wall()).status], [0, 'todo']);
      await press('Start: Paint the wall'); await box('today').fill('First coat is on. '); check('typing puts the message away', await page.locator('.toast.on').count(), 0); await page.waitForTimeout(600); check('it’s saved while you type, and a space at the end stays', [await log(), await box('today').inputValue(), await page.evaluate(() => document.activeElement.dataset.key)], [[['12-21', 'First coat is on. ']], 'First coat is on. ', 'today']);
      await box('today').fill('First coat is on. The corners need more.'); await back(); check('closed right after the last letter', await log(), [['12-21', 'First coat is on. The corners need more.']]);
      await press('Write it down: Paint the wall'); check('it’s back where it was', await box('today').inputValue(), 'First coat is on. The corners need more.'); await box('done-when').fill('Nobody can see the old color'); await page.reload(); await page.waitForSelector('main'); check('the page went away right after the last letter', (await wall()).doneWhen, 'Nobody can see the old color');
      await day('2026-12-22'); await page.locator('[data-key^=today-]').first().click(); await page.waitForTimeout(120); check('the next day, its name leads there, and today is empty', [await title(), await box('today').inputValue(), await words(page.locator('.earlier .field-name')), await box('day-2026-12-21').inputValue()], ['Working on it', '', 'Mon, Dec 21', 'First coat is on. The corners need more.']);
      await box('today').fill('Second coat.'); await box('day-2026-12-21').fill('First coat.'); await page.waitForTimeout(600); check('an earlier day can be changed', await log(), [['12-21', 'First coat.'], ['12-22', 'Second coat.']]);
      await box('today').fill('Second coat. Late in the evening'); await page.clock.setFixedTime(new Date('2026-12-23T00:10:00')); await page.waitForTimeout(600); await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await page.waitForTimeout(80); check('left open past midnight: what you wrote stays with its day', [await log(), await box('today').inputValue(), await page.locator('.earlier .field').count()], [[['12-21', 'First coat.'], ['12-22', 'Second coat. Late in the evening']], '', 2]);
      await press('Change the task'); check('the task’s own sheet is one tap away, and it’s the only one', [await title(), await sheets(), await words(page.locator('.written'))], ['Task', 1, 'What you wrote\n2 days']); await press('3 days'); await back(); check('a change there keeps what you wrote', [(await wall()).days, await log().then(l => l.length), (await wall()).doneWhen], [3, 2, 'Nobody can see the old color']);
      await press('Write it down: Paint the wall'); await box('day-2026-12-21').fill(''); await page.waitForTimeout(600); await back(); check('a day that’s emptied is gone', await log(), [['12-22', 'Second coat. Late in the evening']]);
      await press('Write it down: Paint the wall'); await box('today').fill('It’s even now.'); await page.locator('.work-sheet .sheet-foot').getByRole('button', { name: 'Done' }).click(); await page.waitForTimeout(150); check('“Done” there finishes it, with the last words', [(await wall()).status, await sheets(), await log().then(l => l.at(-1)[1])], ['done', 0, 'It’s even now.']);
      await open('#/p/demo/tasks'); await page.locator('.fold-name', { hasText: 'Finished' }).click(); await page.getByRole('button', { name: /^Paint the wall/ }).click(); await press('What you wrote'); check('it can be read afterward', [await title(), await has('Finished Dec 23.'), await words(page.locator('.sheet-foot button'))], ['What you did', true, 'Close']); await back();
      await page.evaluate(k => { const d = JSON.parse(localStorage.getItem(k)); d.v = 2; for (const t of d.projects[0].tasks) for (const w of ['doneWhen', 'log', 'look']) delete t[w]; d.projects[0].name = 'From an old tab'; localStorage.setItem(k, JSON.stringify(d)); }, KEY); await page.reload(); await page.waitForSelector('main');
      await page.locator('.fold-name', { hasText: 'Finished' }).click(); await page.getByRole('button', { name: /^Paint the wall/ }).click(); await press('What you wrote'); check('a tab with the version from before saves over it: what you wrote is still there', [await box('today').inputValue(), await box('done-when').inputValue(), (await kit.one()).name], ['It’s even now.', 'Nobody can see the old color', 'From an old tab']); await back();
      await page.getByRole('button', { name: /^Wait for the paint/ }).click(); await press('Write something down'); check('waiting has a place for it, too, but nothing for the AI to judge', [await title(), await box('today').count(), await box('ask').count(), await box('done-when').count()], ['Waiting', 1, 0, 0]);
    }),
    part('write-example', { ai: AI }, async ({ page, open, check, words, store, title, server }) => {
      await open('#/p/example'); await page.locator('.today').getByRole('button', { name: /^(Start|Write it down): / }).first().click(); await page.waitForTimeout(100); await page.locator('[data-key=today]').fill('Trying it out'); await page.waitForTimeout(600);
      check('in the example you can write, and nothing is kept or sent', [await title(), await page.locator('[data-key=ask]').count(), await words(page.locator('.work-sheet .hint.gap')), JSON.stringify(await store() ?? '').includes('Trying'), server.asked.filter(x => x[0] === 'check').length], ['Working on it', 0, 'In a project of your own, an AI can tell you here if it’s enough.', false, 0]);
    }),
    ...['scrum', 'hybrid'].map(method => part(`write-${method}`, { ai: { ...AI, status: { left: 2, why: '', checks: { left: 3, why: '' } }, check: said('Answer | almost\nWhy | Half is left.\nMissing | Do the other half.\nRight work | Yes.') }, store: saved(project('A one, 1 day\nB two, 1 day', { method })) }, async ({ page, open, check, title, task, words }) => { const row = page.locator('.sprint li', { hasText: 'A one' }), say = page.getByRole('button', { name: 'Write it down: A one' });
      await open('#/p/demo'); await page.getByRole('button', { name: 'Start: A one' }).click(); await page.waitForTimeout(120); check('it opens from the sprint', await title(), 'Working on it'); await page.locator('[data-key=today]').fill('Half of it is there.'); await page.locator('.work-sheet [data-key=ask]').click(); await page.waitForTimeout(200); await page.goBack(); await page.waitForTimeout(100);
      check('the sprint has both buttons, and what the AI said', [await row.locator('.going-buttons button').allInnerTexts(), /1 day, going\. The AI said “.+”/.test(await words(row))], [['Write it down', 'Done'], true]); await say.click(); await page.waitForTimeout(80); check('and it leads back to what was written', [await title(), await page.locator('[data-key=today]').inputValue()], ['Working on it', 'Half of it is there.']); await page.goBack(); await page.waitForTimeout(80);
      await page.locator('[data-key^=item-]').first().click(); await page.waitForTimeout(80); check('so does its name', await title(), 'Working on it'); await page.goBack(); await page.waitForTimeout(80); await page.getByRole('button', { name: 'Done: A one' }).click(); await page.waitForTimeout(80); check('and “Done” is done', (await task('A one')).status, 'done'); })),
    part('write-kanban', { ai: AI, store: saved(project('A one, 1 day\nB two, 1 day', { method: 'kanban' })) }, async ({ page, open, check, title, tap }) => { await open('#/p/demo'); await tap('Kanban'); await page.getByRole('button', { name: 'Start: A one' }).click(); await page.waitForTimeout(120); check('it opens from the board', await title(), 'Working on it'); await page.goBack(); await page.waitForTimeout(80); await page.getByRole('button', { name: 'Write it down: A one' }).click(); await page.waitForTimeout(80); check('and again from its card', await title(), 'Working on it'); }),
  ]),

  // “Is it enough?”
  'enough': () => Promise.all([
    part('enough', { ai: { ...AI, status: { left: 2, why: '', checks: { left: 3, why: '' } } }, store: WALL }, async kit => { const { page, open, check, words, task, toast, server, has, sheets } = kit, { box, ask, wall, verdict } = working(kit), say = byHandSay(page), sent = () => page.evaluate(() => window.sent); await page.addInitScript(byHand); await page.addInitScript(() => { const f = window.fetch; window.fetch = (url, more) => { if (String(url).endsWith('/check')) window.sent = [...window.sent || [], JSON.parse(more.body)]; return f(url, more); }; });
      await open('#/p/demo'); await page.getByRole('button', { name: 'Start: Paint the wall' }).click(); await box('ask').waitFor(); check('how many there are', await has('3 free checks left today.'));
      await ask(); check('nothing written: it asks for that, and sends nothing', [await toast(), await sent() ?? null, await page.evaluate(() => document.activeElement.dataset.key)], ['Write down what you did first. That’s all the AI gets to see.', null, 'today']);
      await box('today').fill('First coat is on.'); await ask(); const one = (await sent())[0]; check('what’s sent, all of it', [Object.keys(one), one.work], [['work'], { project: 'Neighborhood potluck', goal: 'forty neighbors have eaten together and the park is clean', task: 'Paint the wall', part: '', doneWhen: '', note: '', days: [{ on: TODAY, text: 'First coat is on.' }], before: [], after: ['Hang the shelves'], last: null }]);
      check('it says that it’s reading', await words(verdict()), 'The AI is reading it'); await say('text', 'Answer | not yet\nWhy | One coat'); check('only whole lines are shown', await words(verdict()), 'The AI is reading it\nNot yet'); await say('text', ' lets the old color through.\nGood | The first coat is on.\nMissing | Paint a second coat. It’s done when no old color shows.\nIdea | You could paint across the first coat, so you see what you missed.\nRight work | Yes. The shelves need a dry wall.\nCheck | Look at it in daylight.\nDone when | No old color shows in daylight.\n'); await say('end'); await page.waitForTimeout(120);
      check('the whole answer', await words(verdict()), 'Not yet\nOne coat lets the old color through.\nDo this next\nPaint a second coat. It’s done when no old color shows.\nIdeas that could help\nYou could paint across the first coat, so you see what you missed.\nWhat’s good\nThe first coat is on.\nIs it the right work?\nYes. The shelves need a dry wall.\nCheck this yourself\nLook at it in daylight.\nWhat would be enough\nNo old color shows in daylight.\nUse this\nThat’s an AI’s opinion. It only knows what you wrote here, and it can be wrong.');
      check('nothing new to ask about yet, and it says how to go on', [await box('ask').count(), await has('Write more above, and you can ask again. 3 free checks left today.')], [0, true]); await page.locator('[data-key=use-done-when]').click(); await page.waitForTimeout(80); check('its words can become yours, and the answer still counts', [await box('done-when').inputValue(), (await wall()).doneWhen, await box('ask').count(), await page.locator('[data-key=use-done-when]').count()], ['No old color shows in daylight.', 'No old color shows in daylight.', 0, 0]);
      await page.goBack(); await page.waitForTimeout(100); check('the plan says it, too', (await words(page.locator('.today li').first())).includes('The AI said “Not yet”')); await page.reload(); await page.getByRole('button', { name: 'Write it down: Paint the wall' }).click(); await page.waitForTimeout(100); check('and it stays', (await words(verdict())).startsWith('Not yet'));
      await box('today').fill('First coat is on. The second one, too.'); await page.waitForTimeout(650); check('more is written, so it can be asked again', [await words(box('ask')), (await words(verdict())).split('\n')[0]], ['Ask again', 'From earlier today, before you wrote more.']);
      await ask(); const two = (await sent()).at(-1).work; check('then it gets its last answer, and what would be enough', [two.last.on, two.last.text.startsWith('Answer | not yet'), two.doneWhen], [TODAY, true, 'No old color shows in daylight.']);
      await page.goBack(); await page.waitForTimeout(100); await say('text', 'Answer | enough\nWhy | No old color shows.\nRight work | Yes.\n'); await say('end'); await page.waitForTimeout(150); check('closed in the meantime: a message leads to the answer', await toast(), 'The AI looked at “Paint the wall.”'); await page.locator('.toast.on').getByRole('button', { name: 'Read it' }).click(); await page.waitForTimeout(120); check('it’s enough', (await words(verdict())).split('\n').slice(0, 2), ['It’s enough', 'No old color shows.']); check('then nobody is asked for more', await has('Write more above'), false);
      await box('sent').click(); await page.waitForTimeout(80); check('what’s sent is said', [await sheets(), await page.locator('dialog').last().locator('li').count()], [2, 5]);
    }),
    part('enough-not', { ai: { ...AI, status: { left: 2, why: '', checks: { left: 3, why: '' } } }, store: WALL, broken: 'Failed to load resource', more: CLIPBOARD }, async kit => { const { page, open, check, words, server, sign, has } = kit, { box, ask, wall, verdict } = working(kit), at = '.work-sheet .ask-ai .trouble';
      await open('#/p/demo'); await page.getByRole('button', { name: 'Start: Paint the wall' }).click(); await box('today').fill('First coat is on.');
      for (const [what, answer, want] of [['busy', { error: 'busy' }, 'The AI has too much to do right now. Try again in a minute. This one didn’t count.'], ['an error', { error: 'ai' }, 'The AI isn’t answering right now. This one didn’t count. Try again later, or use your own AI chat.'], ['no', said('', 'refusal'), 'The AI wouldn’t answer this one. Other words may help. It still counts as one of today’s checks.'], ['nonsense', said('Looks great to me!'), 'The AI’s answer didn’t make sense. Try again. This one still counts.'], ['cut off at once', said('Answ', null), 'It broke off before there was an answer. It still counts as one of today’s checks.']]) { server.check = answer; await ask(); check(what, [await sign(at), await box('ask').count(), (await wall()).look ?? null], [want, 1, null]); }
      server.check = said('Answer | almost\nWhy | One corner is left.\nMissing | Paint the cor', null); await ask(); await page.waitForTimeout(80); check('broken off halfway: what came is kept, without the half line', await words(verdict()), 'Almost\nOne corner is left.\nIt broke off here.\nThat’s an AI’s opinion. It only knows what you wrote here, and it can be wrong.');
      server.check = said('Answer | get help now\nWhy | I’m sorry it’s this hard. The wall can wait.\nMissing | Paint'); await box('today').fill('First coat is on. And then'); await page.waitForTimeout(650); await ask(); await page.waitForTimeout(80); check('somebody is in danger: the work is put aside, and there’s a number to call', [await words(verdict()), await page.locator('.verdict a').evaluateAll(a => a.map(x => x.getAttribute('href')))], ['Please talk to somebody now\nI’m sorry it’s this hard. The wall can wait.\nIn the United States, call 988, day or night. If a life is in danger right now, call 911.\nAnywhere else, call your local emergency number.', ['tel:988', 'tel:911']]);
      const none = { left: 0, why: 'you' }; server.status = { left: 2, why: '', checks: none }; server.check = { error: 'you' }; await box('today').fill('First coat is on. Corners, too.'); await page.waitForTimeout(650); await ask(); await page.waitForTimeout(150); check('used up', [await has('Today’s free checks are used up. There are more tomorrow.'), await box('ask').count(), await page.locator(at).count()], [true, 0, 0]);
      const text = await copied(page, () => box('copy-check').click().then(() => page.waitForTimeout(80))); check('there’s still another AI chat', [text.includes('Task: Paint the wall'), text.includes('First coat is on. Corners, too.'), text.includes('Answer | enough, almost, not yet')], [true, true, true]);
      server.status = { left: 2, why: '' }; await page.reload(); await page.getByRole('button', { name: 'Write it down: Paint the wall' }).click(); check('a server that knows no checks yet', [await kit.sees('The AI isn’t answering right now.'), await box('ask').count(), await box('copy-check').count()], [true, 0, 1]);
      server.gone = true; await page.reload(); await page.getByRole('button', { name: 'Write it down: Paint the wall' }).click(); await page.waitForTimeout(200); await box('today').fill('No signal here.'); await page.waitForTimeout(600); check('without a connection, writing works', (await wall()).log.at(-1).text, 'No signal here.');
    }),
  ]),

  // The real project on the first screen.
  async example() {
    await part('example', {}, async ({ page, open, tap, check, store, has, back, hash, closeWork }) => {
      await open(); await tap('Look at a real one', { role: 'link' }); check('it says it’s real', await has('A real project: the video editor on this site.')); const was = await page.locator('.today').innerText();
      await tap('What’s real here?'); check('and what isn’t', await page.locator('dialog h3').allInnerTexts(), ['Real', 'Filled in for this example']); await back(); await page.locator('[data-key=tab-tasks]').click(); await page.waitForTimeout(60); check('no AI for a plan that isn’t kept', [await page.locator('[data-key=ai]').count(), await page.getByRole('button', { name: 'Paste a list' }).count()], [0, 1]); await page.locator('[data-key=tab-plan]').click(); await page.waitForTimeout(60);
      await page.locator('.today').getByRole('button', { name: /^(Start|Done): / }).first().click(); await page.waitForTimeout(80); await closeWork(); check('it can be changed', await page.locator('.today').innerText() !== was); check('but nothing is saved', (await store())?.projects?.length ?? 0, 0);
      await page.locator('[data-key=tab-coach]').click(); await page.getByRole('link', { name: /^Words/ }).click(); await page.waitForTimeout(80); await page.getByRole('link', { name: 'Back' }).click(); await page.waitForTimeout(120); check('back from the trainer to the example', await hash(), '#/p/example/coach');
      await open('#/p/example'); const first = await page.locator('.today').innerText(); await page.locator('.today').getByRole('button', { name: /^(Start|Done): / }).first().click(); await page.waitForTimeout(80); await page.locator('.toast.on').getByRole('button', { name: 'Undo' }).click(); await page.waitForTimeout(80); check('undo works in the example', await page.locator('.today').innerText(), first);
      await page.getByRole('link', { name: 'Back' }).click(); await page.waitForTimeout(80); await tap('Look at a real one', { role: 'link' }); check('it starts over once it’s left', await page.locator('.today').innerText(), was);
      for (const m of ['Scrum', 'Kanban', 'Hybrid', 'Waterfall']) { await tap(m); check(`${m} draws`, await page.locator('.finish-date').count(), 1); }
    });
  },

  // Things that shouldn't break it.
  async safe() {
    const evil = '<img src=x onerror="window.hacked=1"><b>Bold</b>';
    await part('safe', { store: saved(project(`${evil}, 1 day\nSecond, 2 days`, { name: evil, goal: evil, notes: [{ id: 'n1', type: 'risk', text: evil, on: TODAY, link: 'javascript:window.hacked=1' }] })) }, async ({ page, open, tap, check }) => {
      for (const at of ['', '#/p/demo', '#/p/demo/tasks', '#/p/demo/notes', '#/p/demo/coach']) { await open(at); check(`typed code stays text on ${at || 'the first screen'}`, [await page.evaluate(() => window.hacked ?? null), await page.locator('main b:text-is("Bold"), main img').count()], [null, 0]); }
      await open('#/p/demo/notes'); await page.locator('[data-key^=note-]').first().click(); check('and so does a link that isn’t one', await page.locator('dialog a[href^=javascript]').count(), 0);
    });
    for (const [what, text] of [['nonsense', 'not json at all'], ['an old or broken shape', JSON.stringify({ v: 1, projects: [{ id: 'demo', tasks: [{ id: 1, needs: 'x' }, null, { name: 'Real one', needs: ['gone', 't2'], id: 't2' }] }, 7] })]])
      await part(`safe-${what}`, { store: text }, async ({ page, open, check, tap }) => { await open(); check(`it opens with ${what} in its storage`, await page.locator('h1').count(), 1); await open('#/new'); await page.getByLabel('Name').fill('Works'); await tap('Next'); check('and still works', await page.locator('h1').innerText(), 'When can you work on it?'); });
    await part('safe-full', { store: saved(project()) }, async ({ page, open, tap, check, one, hash, words }) => {
      const strip = () => page.locator('.not-saving').count(), full = on => page.evaluate(v => { Storage.prototype.setItem = v ? () => { throw new DOMException('full', 'QuotaExceededError'); } : window.realSetItem; }, on);
      await page.addInitScript(() => { window.realSetItem = Storage.prototype.setItem; });
      await open('#/p/demo'); check('nothing to say while it saves', await strip(), 0);
      await full(true); await tap('Start: Pick a date'); check('a browser that won’t save says so, and that it can be put in a file', await words(page.locator('.not-saving')), 'This browser isn’t saving your changes. They’ll be gone when you close the page, so keep them in a file.\nSave a backup file');
      check('in view, right under the top', await page.locator('.not-saving').evaluate(e => Math.round(e.getBoundingClientRect().top)) < 60);
      await tap('Done: Pick a date'); await tap('Start: Reserve the park shelter'); check('both changes are still here', [await page.getByRole('button', { name: 'Done: Reserve the park shelter' }).count(), await page.getByRole('button', { name: 'Start: Pick a date' }).count(), (await one()).tasks[0].status], [1, 0, 'todo']);
      await page.locator('[data-key=tab-tasks]').click(); await page.waitForTimeout(60); check('and it says so on every screen', [await strip(), await hash()], [1, '#/p/demo/tasks']);
      const [d] = await Promise.all([page.waitForEvent('download'), tap('Save a backup file')]), kept = JSON.parse(await readFile(await d.path(), 'utf8')).projects[0].tasks; check('the file has all of it', [kept[0].status, kept[1].status], ['done', 'doing']);
      await full(false); await page.locator('[data-key=quick-add]').fill('Find a grill'); await page.keyboard.press('Enter'); await page.waitForTimeout(80); check('once it can save again, everything is saved and the note goes', [await strip(), (await one()).tasks[0].status, (await one()).tasks.some(t => t.name === 'Find a grill')], [0, 'done', true]);
    });
    // Something in the app itself breaks
    await part('safe-broken', { store: saved(project()), broken: 'boom' }, async ({ page, open, check, words }) => {
      await breaks(page, 'coach.js', 'export function nextUp(', 'export function nextUp() { throw new Error("boom"); }\nfunction unused(');
      await open('#/p/demo'); check('a screen that can’t be drawn isn’t blank', await words(page.locator('main')), 'Neighborhood potluck: Plan\nThis screen didn’t open\nThe app made a mistake here. Your plans are still saved. The other tabs may still work.\nSave a backup file\nYour projects');
      await page.locator('[data-key=tab-tasks]').click(); await page.waitForTimeout(60); check('and the way to the others is still there', await page.locator('[data-key=quick-add]').count(), 1);
    });
    await part('safe-row', { store: saved(project(), project('Something else, 1 day', { id: 'fine', name: 'Another one', notes: [] })), broken: 'boom' }, async ({ page, open, tap, check, one }) => {
      await breaks(page, 'engine.js', 'export const planFor = (project, now = today(), goal) =>', 'export const planFor = (project, now = today(), goal) => { if (project.id === "demo") throw new Error("boom"); return planned(project, now, goal); };\nconst planned = (project, now, goal) =>');
      await open(); check('one project that can’t be shown doesn’t take the others with it', (await page.locator('.big-lines a').allInnerTexts()).slice(0, 2), ['Neighborhood potluck\nThe app can’t show this one right now.', 'Another one\nFinishes Mon, Dec 21. Next: Something else']);
    });
    await part('safe-plan', { store: saved(project()), broken: 'boom' }, async ({ page, open, check, one }) => {
      const hidden = []; page.removeAllListeners('pageerror'); page.on('pageerror', e => hidden.push(e.message));
      await breaks(page, 'engine.js', 'export const planFor = (project, now = today(), goal) =>', 'export const planFor = (project, now = today(), goal) => { if (project.tasks.some(t => t.name === "Find a grill")) throw new Error("boom"); return planned(project, now, goal); };\nconst planned = (project, now, goal) =>');
      await open('#/p/demo/tasks'); await page.locator('[data-key=quick-add]').fill('Find a grill'); await page.keyboard.press('Enter'); await page.waitForTimeout(80); check('a change is saved even if the app can’t work out the plan after it', [(await one()).tasks.some(t => t.name === 'Find a grill'), hidden], [true, ['boom']]);
    });
    await part('safe-button', { store: saved(project()) }, async ({ page, open, tap, check }) => {
      await breaks(page, 'actions.js', 'export function startTask(', 'export function startTask() { throw new Error("boom"); }\nfunction unused('); const hidden = []; page.removeAllListeners('pageerror'); page.on('pageerror', e => hidden.push(e.message));
      await open('#/p/demo'); await tap('Start: Pick a date'); check('a button that breaks says so', [await page.locator('.toast.on span').innerText(), hidden], ['That didn’t work. Your plans are still saved.', ['boom']]);
    });
    await part('safe-sent', { ai: { ...AI, status: { left: 2, why: '', checks: { left: 3, why: '' } } }, store: JSON.stringify({ v: 2, ...cleanAll({ projects: [project('A one, 1 day\nB two, 1 day')], draft: { id: 'half', name: 'Another one', start: TODAY, workdays: [1, 2, 3, 4, 5] } }) }) }, async ({ page, open, check, words }) => { const sheet = () => page.locator('dialog[open]').last(), names = async () => (await words(sheet())).match(/you tap “[^”]+”/g);
      await open(); await page.locator('[data-key=fold-backup] summary').click(); const line = await words(page.locator('[data-key=fold-backup] p').first()); check('the first screen names both buttons that send something', ['Let AI draft it', 'Ask AI if it’s enough'].map(n => line.includes(n)), [true, true]);
      await page.getByRole('button', { name: 'What’s sent then?' }).click(); check('and says what each one sends', await names(), ['you tap “Let AI draft it,”', 'you tap “Ask AI if it’s enough,”']);
      await open('#/new/4'); await page.locator('[data-key=sent]').click(); check('next to the draft, only the draft', await names(), ['you tap “Let AI draft it,”']);
      await open('#/p/demo'); await page.getByRole('button', { name: 'Start: A one' }).click(); await page.reload(); await page.getByRole('button', { name: 'Write it down: A one' }).click(); await page.locator('.work-sheet [data-key=sent]').click(); check('next to the check, only the check', await names(), ['you tap “Ask AI if it’s enough,”']); });
    await part('safe-tabs', { store: saved(project()) }, async ({ page, context, open, check, one }) => {
      await open('#/p/demo'); const other = await context.newPage(); await other.clock.setFixedTime(new Date(`${TODAY}T10:00:00`)); await other.goto(`${APP}#/p/demo`); await other.waitForSelector('main');
      await other.getByRole('button', { name: 'Start: Pick a date' }).click(); await page.waitForTimeout(200); check('the other tab catches up', await page.getByRole('button', { name: 'Done: Pick a date' }).count(), 1);
      await page.getByRole('button', { name: 'Scrum' }).click(); await page.waitForTimeout(80); const p = await one(); check('and neither one loses the other’s change', [p.method, p.tasks[0].status], ['scrum', 'doing']);
      // Saved elsewhere, and this tab wasn't told
      await page.evaluate(k => { const d = JSON.parse(localStorage.getItem(k)); d.projects[0].name = 'Renamed elsewhere'; localStorage.setItem(k, JSON.stringify(d)); }, KEY);
      await page.getByRole('button', { name: 'Kanban' }).click(); await page.waitForTimeout(80); check('not even then', [(await one()).name, (await one()).method], ['Renamed elsewhere', 'kanban']);
    });
    await part('safe-lost', {}, async ({ open, check, page }) => { await open('#/p/nobody'); check('an address that isn’t there', await page.locator('h1').innerText(), 'Know what to do today, and when you’ll be done.'); });
  },
};

// ---------- Every screen, at three widths: nothing sticks out, everything can be tapped and has a name ----------
const SCREENS = [['', 'home'], ['#/new', 'new'], ['#/learn', 'learn'], ['#/tips/schedule', 'tips'], ['#/words', 'words'], ['#/practice', 'practice'], ['#/sources', 'sources'], ['#/p/demo/tasks', 'task list'], ['#/p/demo/notes', 'note list'], ['#/p/demo/coach', 'coach'], ['#/new/3', 'the ways of working'], ['#/new/4', 'the last step'], ['#/owner', 'Dan’s page']];
const SHEETS = [['#/new/4', 'What’s sent?'], ['#/p/demo', /^Write it down/], ['#/p/demo/tasks', 'Look at the AI’s draft'], ['#/p/demo', 'Make it fit'], ['#/p/demo', 'Which one fits?'], ['#/p/demo', 'More for this project'], ['#/p/demo', 'Why?'], ['#/p/demo/tasks', 'Paste a list'], ['#/p/demo/tasks', 'Check the order'], ['#/p/demo/notes', 'Risk'], ['#/p/demo/tasks', /^Pick a date/]];
const look = () => {
  const box = document.querySelector('dialog[open]:last-of-type') || document.body, seen = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; }, out = [];
  if (document.documentElement.scrollWidth > innerWidth) out.push(`the page is ${document.documentElement.scrollWidth} wide`);
  for (const e of box.querySelectorAll('*')) { if (!seen(e) || e.closest('.offscreen, .visually-hidden')) continue; const r = e.getBoundingClientRect(); if (r.right > innerWidth + 1 || r.left < -1) out.push(`${e.tagName}.${e.className} sticks out`); }
  for (const e of box.querySelectorAll('button, a, input, textarea, summary')) {
    if (!seen(e) || e.closest('.visually-hidden')) continue; const r = e.getBoundingClientRect(), label = (e.getAttribute('aria-label') || e.closest('label')?.textContent || e.textContent || '').trim();
    if (!label) out.push(`${e.outerHTML.slice(0, 80)} has no name`);
    if (Math.min(r.height, r.width) < 23 && !e.closest('label') && !/^inline/.test(getComputedStyle(e).display)) out.push(`“${label.slice(0, 30)}” is only ${Math.round(r.width)} by ${Math.round(r.height)}`);
  }
  for (const e of box.querySelectorAll('p, small, span, button, a, li, label')) if (seen(e) && e.childNodes.length && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 13) out.push(`“${e.textContent.trim().slice(0, 30)}” is only ${getComputedStyle(e).fontSize}`);
  return [...new Set(out)].slice(0, 6);
};
// With a message at the bottom of the screen: is anything that can be tapped stuck behind it, even with the page scrolled all the way down?
const behind = () => { const el = document.createElement('div'); el.className = 'toast on'; el.innerHTML = '<span>The draft for “Neighborhood potluck” didn’t work out.</span><button type="button">See why</button>'; document.body.append(el); scrollTo(0, 1e6); const t = el.getBoundingClientRect(); const out = [...document.querySelectorAll('main button, main a, main input, main textarea, main summary')].filter(e => { const r = e.getBoundingClientRect(); return e.checkVisibility() && r.bottom > t.top && r.top < t.bottom && r.right > t.left && r.left < t.right; }).map(e => e.textContent.trim().slice(0, 30)); el.remove(); scrollTo(0, 0); return out; };
const LONG = project(POTLUCK + '\n10 | A task with averyveryverylongwordthatcannotbreakanywhereatallbecauseithasnospaces and then some more words after it | 12 days | after 9 | could | Bartholomew Featherstonehaugh', { due: '2026-12-28', name: 'The spring neighborhood potluck and block party with everybody on our street' });
// One task is going on, with a lot written about it, and an answer from the AI that has every part
Object.assign(LONG.tasks.find(t => t.name === 'Make the flyer'), { status: 'doing', startedOn: TODAY, log: [{ on: '2026-12-20', text: 'Drew it on paper. '.repeat(12) }, { on: TODAY, text: 'https://example.org/averyveryverylongaddressthatcannotbreakanywhereatall/flyer-final-final-2 is the newest one' }], look: { on: TODAY, of: 'older', whole: false, text: `Answer | another task\nWhy | ${'You wrote about the picture, and not about the words on it. '.repeat(2)}\nGood | The drawing averyveryverylongwordthatcannotbreakanywhereatallbecauseithasnospaces\nMissing | ${'Put the day and the place on it. '.repeat(3)}\nMissing | Ask somebody to read it.\nRight work | Yes, for the invitations.\nCheck | The date.\nDone when | Everybody can tell when and where it is.` } });
// With a project that's being typed in, and an AI's draft with long words in it
const HALF = { id: 'half', name: LONG.name, goal: '', start: TODAY, due: '2026-12-28', workdays: [1, 2, 3, 4, 5], daysOff: [], list: '' }, WORDY = { text: `${PARTY}\n${POTLUCK}\n12 | Pay for averyveryverylongwordthatcannotbreakanywhereatallbecauseithasnospaces | 3 days | none | could | Bartholomew Featherstonehaugh`, end: 'cut', out: [1], seconds: 40, cents: 6.5, on: 1 };
const LONGER = JSON.stringify({ v: 2, ...cleanAll({ projects: [LONG], draft: HALF, answers: { demo: WORDY } }) }), DRAFTED = JSON.stringify({ v: 2, ...cleanAll({ draft: HALF, answers: { half: WORDY } }) });
// The dates above the chart, for plans of many lengths and many due dates: do two of them touch, or are there too few to read it by?
const axes = async () => {
  const { timeline } = await import('./js/plan.js?v=1'), { planFor, addDays } = await import('./js/engine.js?v=1'), chart = document.querySelector('.timeline'), now = '2026-12-21', out = []; let seen = 0;
  for (const days of [1, 3, 4, 6, 9, 14, 22, 40, 90, 200]) for (const more of [null, -3, 0, 1, 2, 3, 5, 8, 13, 21, 34, 55, 120, 400]) {
    const p = { id: 'x', name: 'x', start: now, due: more === null ? null : addDays(now, Math.round(days * 1.4) + more), workdays: [1, 2, 3, 4, 5], daysOff: [], people: [], notes: [], tasks: [{ id: 'a', name: 'a', kind: 'work', status: 'todo', days, needs: [], priority: 'must' }] };
    chart.replaceChildren(...timeline(p, planFor(p, now), now, { ticks: innerWidth < 900 ? 4 : 8 }).childNodes);
    const spans = [...chart.querySelectorAll('.axis div span')].map(e => [e.textContent, e.getBoundingClientRect(), e.className]).sort((a, b) => a[1].left - b[1].left); seen++;
    spans.forEach(([text, r], i) => { if (i && r.left < spans[i - 1][1].right + 2) out.push(`${days} days, due ${p.due}: “${spans[i - 1][0]}” and “${text}”`); if (r.right > innerWidth) out.push(`“${text}” sticks out`); });
    if (spans.length < 2 && days > 1) out.push(`${days} days, due ${p.due}: only “${spans.map(x => x[0])}”`); if (p.due && p.due >= now && !spans.some(x => x[2])) out.push(`${days} days: no due date`);
  }
  return [seen, out.slice(0, 5)];
};
// Somebody on the last step of “Walk me through it,” with long answers to everything
const LONG_ONE = 'averyveryverylongwordthatcannotbreakanywhereatallbecauseithasnospaces and some more', WALKED = JSON.stringify({ v: 3, ...cleanAll({ draft: { ...HALF, name: LONG_ONE.slice(0, 80), goal: LONG_ONE, list: `# ${LONG_ONE}\nBuy ice\n# The food\nBake a cake, 1 day\n`,
  guide: { on: true, at: 11, why: LONG_ONE, out: `${LONG_ONE}\n${LONG_ONE}`, say: 'Bartholomew Featherstonehaugh-Cholmondeley', touches: LONG_ONE, gives: 'work', arrive: 'one', steps: 'yes', risks: [{ text: LONG_ONE, plan: LONG_ONE }, { text: 'It rained', plan: '' }] } } }) });
for (const width of [320, 360, 1280]) {
  PARTS[`size${width}`] = () => Promise.all([
    part(`size${width}-guide`, { width, height: width > 900 ? 900 : 640, store: WALKED, ai: AI }, async ({ page, open, check }) => {
      for (let n = 1; n <= 11; n++) { await open(`#/new/guide/${n}`); check(`step ${n} at ${width}`, [await page.evaluate(look), await page.evaluate(behind)], [[], []]); }
      await open('#/new/guide/7'); for (const k of ['all-ways', 'ask-again']) { if (k === 'ask-again') await page.reload(); await page.locator(`[data-key=${k}]`).click(); await page.waitForTimeout(60); check(`step 7 with “${k}” at ${width}`, await page.evaluate(look), []); }
    }),
    part(`size${width}`, { width, height: width > 900 ? 900 : 640, store: LONGER, ai: AI }, async ({ page, open, check, tap }) => {
      await open('#/p/demo'); check(`the dates above the chart at ${width}`, await page.evaluate(axes), [140, []]);
      for (const [hash, name] of SCREENS) { await open(hash); check(`${name} at ${width}`, [await page.evaluate(look), await page.evaluate(behind)], [[], []]); }
      for (const m of ['Waterfall', 'Scrum', 'Kanban', 'Hybrid']) { await open('#/p/demo'); await tap(m); check(`${m} at ${width}`, await page.evaluate(look), []); }
    }),
    part(`size${width}-sheets`, { width, height: width > 900 ? 900 : 640, store: LONGER, ai: AI }, async ({ page, open, check, tap }) => {
      for (const [hash, press] of SHEETS) { await open(hash); await page.waitForTimeout(30); await tap(press, { exact: typeof press === 'string' }); await page.waitForTimeout(260); check(`“${press}” at ${width}`, [await page.locator('dialog[open]').count(), await page.evaluate(look)], [1, []]); await page.goBack(); await page.waitForTimeout(60); }
      await open(); await page.evaluate(() => localStorage.clear()); await page.reload(); await page.waitForSelector('main'); check(`the first visit at ${width}`, await page.evaluate(look), []); await open('#/p/example'); check(`the example at ${width}`, await page.evaluate(look), []);
      await page.evaluate(([k, v]) => localStorage.setItem(k, v), [KEY, DRAFTED]); await page.reload(); await open('#/new/4'); await page.waitForSelector('.draft'); await page.evaluate(() => document.querySelectorAll('.draft details').forEach(d => { d.open = true; })); check(`a draft, all of it open, at ${width}`, [await page.locator('.draft').count(), await page.evaluate(look)], [1, []]);
    })]);
}

// ---------- Go ----------
const began = Date.now(), wanted = process.argv.slice(2), jobs = Object.entries(PARTS).filter(([n]) => !wanted.length || wanted.some(w => n === w || n.startsWith(`${w}-`))), unknown = wanted.filter(w => !Object.keys(PARTS).some(n => n === w || n.startsWith(`${w}-`)));
if (unknown.length) { console.log(`No part is called ${unknown.join(' or ')}. There are: ${Object.keys(PARTS).join(', ')}`); process.exit(1); }
if (!wanted.length) { let out = ''; try { out = execFileSync('node', [fileURLToPath(new URL('new-version.mjs', import.meta.url)), '--check'], { encoding: 'utf8' }); passed++; } catch (e) { failures.push(`versions: ${e.stdout || out}`); } }
const queue = [...jobs]; await Promise.all(Array.from({ length: 5 }, async () => { for (let j; (j = queue.shift());) await j[1](); }));
await browser.close(); server.close();
for (const f of failures) console.log(`FAIL ${f}`);
console.log(`${passed} passed, ${failures.length} failed  (${Math.round((Date.now() - began) / 1000)} seconds)`);
process.exit(failures.length ? 1 : 0);
