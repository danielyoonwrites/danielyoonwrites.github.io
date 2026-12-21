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
3 | Wait for the permit | 5 days | after 2 | must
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
const saved = (...projects) => JSON.stringify({ v: 1, ...cleanAll({ projects }) });

// ---------- One part: its own browser window, nothing shared with the others ----------
const browser = await chromium.launch();
async function part(name, { width = 360, height = 740, store = null, day = TODAY, more = {} } = {}, run) {
  const context = await browser.newContext({ viewport: { width, height }, ...(width < 900 ? { hasTouch: true, isMobile: true } : {}), acceptDownloads: true, ...more });
  const page = await context.newPage(), bad = [];
  page.setDefaultTimeout(4000);
  page.on('pageerror', e => bad.push(`error on the page: ${e.message}`));
  page.on('console', m => { if (m.type() === 'error') bad.push(`in the console: ${m.text()}`); });
  if (store) await page.addInitScript(([k, v]) => { if (!sessionStorage.seeded) { sessionStorage.seeded = '1'; localStorage.setItem(k, v); } }, [KEY, store]);
  await page.clock.setFixedTime(new Date(`${day}T10:00:00`));

  const check = (what, got, want = true) => { if (same(got, want)) passed++; else failures.push(`${name}: ${what}\n      got  ${JSON.stringify(got)}\n      want ${JSON.stringify(want)}`); };
  const top = async () => (await page.locator('dialog[open]').count()) ? page.locator('dialog[open]').last() : page.locator('body');
  const settle = () => page.waitForTimeout(60);
  const kit = {
    page, context, check, top, settle,
    open: async (hash = '') => { await page.goto(APP + hash); await page.waitForSelector('main'); },
    tap: async (label, { exact = true, n = 0, role = 'button' } = {}) => { await (await top()).getByRole(role, { name: label, exact }).nth(n).click(); await settle(); },
    has: async (text, { exact = false } = {}) => (await (await top()).getByText(text, { exact }).count()) > 0,
    finish: async () => (await page.locator('.finish-date').innerText()).trim(),
    toast: async () => ((await page.locator('.toast.on span').count()) ? page.locator('.toast.on span').innerText() : ''),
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
  try { await run(kit); } catch (e) {
    const file = path.join(shots, `${name}.png`); await page.screenshot({ path: file }).catch(() => {});
    const at = (e.stack || '').split('\n').find(l => l.includes('app-test.mjs') && !l.includes(' part ')) || '';
    failures.push(`${name}: stopped: ${e.message.replace(/\u001b\[\d+m/g, '').split('\n').slice(0, 9).join(' ')}\n      ${at.trim()}\n      picture: ${file}`);
  }
  check('no errors on the page', bad, []);
  await context.close();
}

// ---------- The parts ----------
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
      await tap('Make the plan'); check('a task is needed', await toast(), 'Type at least one task.');
      await page.locator('[data-key=list]').fill('Pick a date, ½ day\nReserve the park shelter, 1 day\nWait for the permit, 5 days\nMake the flyer\nHost the potluck, 1 day');
      check('it says what it read', (await page.locator('.read-count').innerText()).trim(), '5 tasks read, 4 lengths. 1 without a length.');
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

  // The most important habit: what really has to come first?
  async order() {
    await part('order', { store: saved(project('Pick a date, ½ day\nReserve the park shelter, 1 day\nWait for the permit, 5 days\nMake the flyer, 1 day\nHand out flyers, 2 days\nHost the potluck, 1 day')) }, async ({ page, open, tap, check, toast, act, finish, one, has, title, back, top }) => {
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
      await tap('Done: Pick a date'); check('done', await toast(), 'Done: Pick a date. The finish moves up to Dec 30.');
      await act('Write why'); check('a change note opens with the words in it', [await title(), await page.locator('dialog textarea').first().inputValue()], ['Change', 'The finish moved from Dec 31 to Dec 30 because ']);
      await tap('Save'); check('left as it was, it isn’t kept', (await one()).notes.length, 1);
      await tap('Start: Reserve the park shelter'); await tap('Done: Reserve the park shelter');
      check('a wait starts by itself', [(await task('Wait for the permit')).status, await toast()], ['doing', 'Done: Reserve the park shelter. The wait has started: Wait for the permit. The finish moves up to Dec 29.']);
      await act('Undo'); check('undo puts both back', [(await task('Reserve the park shelter')).status, (await task('Wait for the permit')).status], ['doing', 'todo']);
      await tap('Done: Reserve the park shelter');
      for (const name of ['Wait for the permit', 'Make the flyer', 'Hand out flyers', 'Count who is coming', 'Buy plates and drinks', 'Rent a popcorn machine']) { if (await page.getByRole('button', { name: `Start: ${name}` }).count()) await tap(`Start: ${name}`); await tap(`Done: ${name}`); }
      check('the milestone is reached by itself', (await task('The potluck is over and the park is clean')).status, 'done');
      check('the project is finished, next to what was planned', [await page.locator('.finish-label').innerText(), await has('Every task is done.'), await has('The baseline said Dec 29.')], ['Finished', true, true]);
      await tap('Write down what you learned'); await page.keyboard.type('start the permit sooner'); await tap('Save'); check('the last note', (await one()).notes[0].text.endsWith('start the permit sooner'));
    });
  },

  // A due date, and what to do when the plan doesn't fit.
  async fit() {
    await part('fit', { store: saved(project(POTLUCK.replace('the permit | 5 days', 'the permit | 2 days'))) }, async ({ page, open, tap, check, has, toast, act, finish, one, sheets }) => {
      await open('#/p/demo'); await tap('Set one'); await page.getByLabel('Due date').fill('2026-12-25'); check('the answer shows right away', await has('½ day late.'));
      await tap('Use this date'); check('saved', [(await one()).due, await has('½ day late.'), await sheets()], ['2026-12-25', true, 0]);
      await tap('Make it fit'); const ways = await page.locator('.ways strong').allInnerTexts();
      check('every way that makes it comes before moving the date', [ways.length > 2, ways.at(-1)], [true, 'Move the due date to Dec 28']); check('the cheapest comes first', ways[0], 'Leave out “Rent a popcorn machine”'); check('no must is offered for leaving out', ways.some(w => /Leave out “(Pick|Reserve|Make|Hand|Buy)/.test(w)), false);
      const first = await page.locator('.ways .gets').first().innerText(); check('the first one makes the date', /on time$/.test(first));
      await tap(`Use this: ${ways[0]}`); check('and does what it said', [`Finishes ${await finish()}, on time`, await has('late.')], [first, false]);
      await act('Undo'); check('undo', await finish(), 'Mon, Dec 28');
      await tap('Make it fit'); await tap('Use this: move the due date'); check('moving the date', [(await one()).due, await has('Nothing to spare.')], ['2026-12-28', true]);
    });
    await part('fit-musts', { store: saved(project('Paint the walls, 3 days\nPaint the trim, 2 days\nMove the bed back, 1 day', { due: '2026-12-22' })) }, async ({ open, tap, has, check, title, page, one }) => {
      await open('#/p/demo'); await tap('Make it fit'); check('when everything is a must, it says so', await has('Every task is marked as a must.'));
      await tap('Mark what could go'); check('and helps sort them', await title(), 'What could go?'); await page.locator('[data-key^=mark-][data-key$=could]').nth(1).click(); await tap('Close'); check('kept', (await one()).tasks[1].priority, 'could');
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
      await open('#/p/demo'); check('something that sounds like a big day gets a question', await page.locator('.tip p').innerText(), '“Host the wedding” is planned for Dec 29, as soon as it can be. Does it happen on Jan 30?');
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
      await tap('More for this project'); await tap('Name, dates and days off'); await page.getByLabel('Due', { exact: true }).fill('2026-12-26'); await tap('Close'); check('too close: how much is missing, in red', [await about(), await page.locator('.finish .late').innerText()], ['1 day short. The work before it ends Dec 28.', '1 day short.']);
      await tap('Make it fit'); const ways = await page.locator('.ways strong').allInnerTexts(); check('a Saturday wedding can move to a later Saturday, not to a Tuesday', ways.at(-1), 'Move “Host the wedding” to Sat, Jan 2'); check('every other way out gets it ready in time', (await page.locator('.ways .gets').allInnerTexts()).slice(0, -1).every(g => g.startsWith('Ready in time')));
      await tap('Use this: move the event'); check('and the due date moves along', [(await one()).due, (await task('Host the wedding')).on, await about()], ['2027-01-02', '2027-01-02', '4 work days to spare.']);

      await tap('Kanban'); check('an event isn’t a card', await page.locator('.card strong', { hasText: 'Host the wedding' }).count(), 0); await tap('Hybrid'); check('it’s with the firm dates', await page.locator('.stones li').first().innerText(), 'Host the wedding\nEvent, Jan 2'); await tap('Scrum'); check('in sprints', await about(), 'The work before it ends Dec 28.'); await tap('Waterfall');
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
      await tap('Write it'); check('a sprint goal', await title(), 'Sprint goal'); await page.locator('dialog textarea').fill('invite everybody on the street'); await tap('Save'); check('kept with its sprint', (await one()).sprintGoals, { [TODAY]: 'invite everybody on the street' });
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

  // Adding, changing and removing tasks, and everything about closing a sheet.
  async tasks() {
    await part('tasks', { store: saved(project(POTLUCK, { unsure: undefined })) }, async ({ page, open, tap, check, toast, act, one, task, title, sheets, back, has, hash, top }) => {
      await open('#/p/demo/tasks');
      await page.locator('[data-key=quick-add]').fill('Call the caterer, half a day'); await page.keyboard.press('Enter'); await page.waitForTimeout(80);
      check('typed in one line', [(await task('Call the caterer')).days, await toast()], [0.5, 'Added “Call the caterer.”']);
      check('ready for the next one', await page.evaluate(() => document.activeElement.dataset.key), 'quick-add');
      await act('Set the order'); check('its own sheet', [await title(), await page.locator('dialog .task-name').inputValue()], ['Task', 'Call the caterer']);
      await tap('3 days'); await page.locator('dialog [data-key=add-need]').click(); check('a second sheet on top', await sheets(), 2);
      await page.locator('dialog').last().getByRole('checkbox', { name: 'Count who is coming' }).click(); await tap('Use these');
      await page.locator('dialog').getByLabel('Someone else’s name').fill('Ana'); await page.keyboard.press('Tab'); await tap('More'.replace('More', 'More'), { role: 'group' }).catch(() => {});
      await page.locator('dialog [data-key=fold-task-more] summary').click(); await page.waitForTimeout(80); await tap('Could have'); await back();
      const t = await task('Call the caterer'), n = await task('Count who is coming'); check('Back closes the sheet, and everything is kept', [t.days, t.needs, t.who, t.priority, await sheets(), await hash()], [3, [n.id], 'Ana', 'could', 0, '#/p/demo/tasks']);
      // Several ways to close
      const row = page.getByRole('button', { name: /^Pick a date/ });
      await row.click(); await page.keyboard.press('Escape'); await page.waitForTimeout(80); check('Escape closes it', await sheets(), 0);
      await row.click(); await page.waitForTimeout(80); await page.mouse.click(180, 20); await page.waitForTimeout(80); check('a tap beside it closes it', await sheets(), 0);
      await row.click(); await page.waitForTimeout(80); await page.evaluate(() => { const b = document.querySelector('dialog [aria-label=Close]'); b.click(); b.click(); b.click(); }); await page.waitForTimeout(150); check('three quick taps on the X only close it', [await sheets(), await hash()], [0, '#/p/demo/tasks']);
      await row.click(); await page.waitForTimeout(80); await page.evaluate(() => { const b = [...document.querySelectorAll('dialog button')].find(x => x.textContent === 'Start'); b.click(); b.click(); }); await page.waitForTimeout(200); check('and two quick taps on Start start it once', [(await task('Pick a date')).status, await sheets(), await hash()], ['doing', 0, '#/p/demo/tasks']);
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
  },

  // One tip at a time, and gone for good once it's put away.
  async tips() {
    await part('tips', { store: saved(project()) }, async ({ page, open, tap, check, store }) => {
      await open('#/p/demo'); const seen = [];
      for (let i = 0; i < 4; i++) { check(`one tip at a time (${i + 1})`, await page.locator('.tip').count(), 1); seen.push(await page.locator('.tip p').innerText()); await tap('Got it'); check('put away', await page.locator('.tip').count(), 0); await page.reload(); await page.waitForSelector('main'); }
      check('a different one every time', new Set(seen).size, 4); check('all remembered', Object.keys((await store()).got).length, 4);
    });
  },

  // Getting plans out, and back in.
  async files() {
    await part('files', { store: saved(project(POTLUCK, { due: '2027-01-08' })), more: { permissions: ['clipboard-read', 'clipboard-write'] } }, async ({ page, open, tap, check, toast, act, store, one, has }) => {
      const grab = async press => { const [d] = await Promise.all([page.waitForEvent('download'), press()]); return [d.suggestedFilename(), await readFile(await d.path(), 'utf8')]; };
      await open(); await page.locator('[data-key=fold-backup] summary').click(); const [name, backup] = await grab(() => tap('Save a backup file')); check('a backup file with today’s date', name, `project-planner-${TODAY}.json`);
      await page.evaluate(k => localStorage.removeItem(k), KEY); await page.reload(); await page.waitForSelector('main'); check('everything is gone', await page.locator('h1').innerText(), 'Know what to do today, and when you’ll be done.');
      const give = async text => { await page.locator('[data-key=fold-backup] summary').click(); const [chooser] = await Promise.all([page.waitForEvent('filechooser'), tap('Open a backup file')]); await chooser.setFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from(text) }); await page.waitForTimeout(150); };
      await give('{"hello": 1}'); check('a wrong file is turned away', await toast(), 'That isn’t a backup from this app.'); await page.reload(); await page.waitForSelector('main');
      await give(backup); check('and the right one brings it all back', [await toast(), (await one()).name, (await one()).tasks.length, (await one()).due], ['1 project brought back.', 'Neighborhood potluck', 9, '2027-01-08']);
      await open('#/p/demo'); await tap('More for this project'); await tap(/^Copy the plan as text/, { exact: undefined }); const text = await page.evaluate(() => navigator.clipboard.readText());
      check('the plan as text', [text.includes('Neighborhood potluck'), text.includes('Hand out flyers'), text.includes('Sam'), text.includes('undefined')], [true, true, true, false]);
      await tap('More for this project'); const [cal, ics] = await grab(() => tap(/^Save it as a calendar file/, { exact: undefined })); check('a calendar file with one event for each task and one for the due date', [cal, (ics.match(/BEGIN:VEVENT/g) || []).length, ics.startsWith('BEGIN:VCALENDAR\r\n')], ['neighborhood-potluck.ics', 10, true]);
      await tap('More for this project'); await tap('Name, dates and days off'); await page.getByLabel('Name').fill('Block party'); await tap('Wednesday'); check('the finish answers right away', await page.locator('dialog .sheet-foot b').innerText(), 'Finishes Dec 31'); await tap('Close'); check('settings', [(await one()).name, (await one()).workdays], ['Block party', [1, 2, 4, 5]]);
      await tap('More for this project'); await tap('Name, dates and days off'); await tap('Delete this project'); await page.waitForTimeout(150); check('deleted', [(await store()).projects.length, await page.locator('h1').innerText()], [0, 'Know what to do today, and when you’ll be done.']); await act('Undo'); check('undo', (await one()).name, 'Block party');
    });
    await part('ai', { store: saved(project()), more: { permissions: ['clipboard-read', 'clipboard-write'] } }, async ({ page, open, tap, check }) => {
      await open('#/p/demo/tasks'); await tap('Let AI draft it'); await tap('Copy the request'); const ask = await page.evaluate(() => navigator.clipboard.readText());
      check('the request has the project in it', [ask.includes('Neighborhood potluck'), ask.includes('forty neighbors have eaten together')], [true, true]);
      check('three AI chats, by their own addresses', await page.locator('dialog .steps a').evaluateAll(a => a.map(x => x.href)), ['https://claude.ai/', 'https://chatgpt.com/', 'https://gemini.google.com/']);
    });
  },

  // The real project on the first screen.
  async example() {
    await part('example', {}, async ({ page, open, tap, check, store, has, back, hash }) => {
      await open(); await tap('Look at a real one', { role: 'link' }); check('it says it’s real', await has('A real project: the video editor on this site.')); const was = await page.locator('.today').innerText();
      await tap('What’s real here?'); check('and what isn’t', await page.locator('dialog h3').allInnerTexts(), ['Real', 'Filled in for this example']); await back();
      await page.locator('.today').getByRole('button', { name: /^(Start|Done): / }).first().click(); await page.waitForTimeout(80); check('it can be changed', await page.locator('.today').innerText() !== was); check('but nothing is saved', (await store())?.projects?.length ?? 0, 0);
      await page.locator('[data-key=tab-coach]').click(); await page.getByRole('link', { name: /^Words/ }).click(); await page.waitForTimeout(80); await page.getByRole('link', { name: 'Back' }).click(); await page.waitForTimeout(120); check('back from the trainer to the example', await hash(), '#/p/example/coach');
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
    await part('safe-full', {}, async ({ page, open, check, toast, settle }) => {
      await page.addInitScript(() => { Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); }; });
      await open('#/new'); await page.getByLabel('Name').fill('Works'); await settle(); check('a browser that won’t save says so', await toast(), 'This browser won’t let the app save. Keep a backup file from the first screen.');
    });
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
const SCREENS = [['', 'home'], ['#/new', 'new'], ['#/learn', 'learn'], ['#/tips/schedule', 'tips'], ['#/words', 'words'], ['#/practice', 'practice'], ['#/sources', 'sources'], ['#/p/demo/tasks', 'task list'], ['#/p/demo/notes', 'note list'], ['#/p/demo/coach', 'coach']];
const SHEETS = [['#/p/demo', 'Make it fit'], ['#/p/demo', 'Which one fits?'], ['#/p/demo', 'More for this project'], ['#/p/demo', 'Why?'], ['#/p/demo/tasks', 'Paste a list'], ['#/p/demo/tasks', 'Check the order'], ['#/p/demo/notes', 'Risk'], ['#/p/demo/tasks', /^Pick a date/]];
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
const LONG = project(POTLUCK + '\n10 | A task with averyveryverylongwordthatcannotbreakanywhereatallbecauseithasnospaces and then some more words after it | 12 days | after 9 | could | Bartholomew Featherstonehaugh', { due: '2026-12-28', name: 'The spring neighborhood potluck and block party with everybody on our street' });
for (const width of [320, 360, 1280]) {
  PARTS[`size${width}`] = () => Promise.all([
    part(`size${width}`, { width, height: width > 900 ? 900 : 640, store: saved(LONG) }, async ({ page, open, check, tap }) => {
      for (const [hash, name] of SCREENS) { await open(hash); check(`${name} at ${width}`, await page.evaluate(look), []); }
      for (const m of ['Waterfall', 'Scrum', 'Kanban', 'Hybrid']) { await open('#/p/demo'); await tap(m); check(`${m} at ${width}`, await page.evaluate(look), []); }
    }),
    part(`size${width}-sheets`, { width, height: width > 900 ? 900 : 640, store: saved(LONG) }, async ({ page, open, check, tap }) => {
      for (const [hash, press] of SHEETS) { await open(hash); await page.waitForTimeout(30); await tap(press, { exact: typeof press === 'string' }); await page.waitForTimeout(260); check(`“${press}” at ${width}`, [await page.locator('dialog[open]').count(), await page.evaluate(look)], [1, []]); await page.goBack(); await page.waitForTimeout(60); }
      await open(); await page.evaluate(() => localStorage.clear()); await page.reload(); await page.waitForSelector('main'); check(`the first visit at ${width}`, await page.evaluate(look), []); await open('#/p/example'); check(`the example at ${width}`, await page.evaluate(look), []);
    })]);
}

// ---------- Go ----------
const began = Date.now(), wanted = process.argv.slice(2), jobs = Object.entries(PARTS).filter(([n]) => !wanted.length || wanted.includes(n));
if (!wanted.length) { let out = ''; try { out = execFileSync('node', [fileURLToPath(new URL('new-version.mjs', import.meta.url)), '--check'], { encoding: 'utf8' }); passed++; } catch (e) { failures.push(`versions: ${e.stdout || out}`); } }
const queue = [...jobs]; await Promise.all(Array.from({ length: 5 }, async () => { for (let j; (j = queue.shift());) await j[1](); }));
await browser.close(); server.close();
for (const f of failures) console.log(`FAIL ${f}`);
console.log(`${passed} passed, ${failures.length} failed  (${Math.round((Date.now() - began) / 1000)} seconds)`);
process.exit(failures.length ? 1 : 0);
