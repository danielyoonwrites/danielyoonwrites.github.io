// Checks the Fewer spam calls guide (fewer-spam-calls/) in Chromium, on phones 320 and 360 pixels
// wide and a computer 1280 wide. Written December 17, 2026, with the guide's new look for older
// eyes (Dan's "Look B low vision font"); question 3 became a state drop-down on December 19, 2026.
// Run it from the repository folder after changing the guide:
//   node scripts/check-fewer-spam-calls.mjs
// Only Claude's sessions run it (it needs Playwright's Chromium); the publish workflow doesn't.
// It serves the repository on http://127.0.0.1:8796 (python3), so that port must be free.
// Success ends with "... passed, 0 failed".
//
// What it checks:
// - every set of answers leads to the right steps, and Back and Start over work
// - every state with its own step gets that step and its own source, and no other state's
// - "Next" on the state question asks for a state if none is chosen
// - no step is still marked UNVERIFIED in the page (each state's facts need its official page)
// - all visible text reaches 7:1 contrast (WCAG's stricter level, AAA) on every screen
// - every button is at least 44 pixels tall (WCAG's stricter target size)
// - nothing scrolls sideways
// - printing shows only this person's steps
// - without JavaScript, every step shows on one page and no buttons show
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';

const require = createRequire(import.meta.url);
let playwright;
try {
  playwright = require('playwright');
} catch (error) {
  playwright = require('/opt/node-tools/node_modules/playwright'); // where Claude's cloud sessions keep it
}
const { chromium } = playwright;

const repository = fileURLToPath(new URL('../', import.meta.url));
const PORT = 8796;
const URL_ = `http://127.0.0.1:${PORT}/fewer-spam-calls/`;
const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: repository, stdio: 'ignore' });
await new Promise((resolve) => setTimeout(resolve, 800));

let passed = 0;
let failed = 0;
function check(what, ok, detail = '') {
  if (ok) passed += 1;
  else { failed += 1; console.log('FAIL:', what, detail); }
}

// The steps each set of answers should get, by their headings, in order.
const EVERYONE_FIRST = 'Join the Do Not Call list';
const EVERYONE_LAST = 'When a spam call gets through';
const CASES = [
  { phone: 'iphone', carrier: 'tmobile', state: 'oh',
    steps: [EVERYONE_FIRST, 'Turn on T-Mobile’s free Scam Block', 'Quiet unknown callers on your iPhone', EVERYONE_LAST] },
  { phone: 'samsung', carrier: 'verizon', state: 'ca',
    steps: [EVERYONE_FIRST, 'Turn on Verizon’s free Call Filter', 'Turn on spam blocking on your Samsung', 'Use California’s free DROP tool', EVERYONE_LAST] },
  { phone: 'android', carrier: 'att', state: 'elsewhere',
    steps: [EVERYONE_FIRST, 'Get AT&T’s free ActiveArmor app', 'Turn on spam filtering on your phone', EVERYONE_LAST] },
  { phone: 'unsure', carrier: 'other', state: 'ca',
    steps: [EVERYONE_FIRST, 'Ask your phone company', 'Use California’s free DROP tool', EVERYONE_LAST] },
];

// Looks at the screen now showing: contrast of all visible text, button sizes, sideways scrolling.
async function lookAtScreen(page, where) {
  const result = await page.evaluate(() => {
    const parse = (c) => c.match(/[\d.]+/g).map(Number);
    const lum = ([r, g, b]) => [r, g, b].map((v) => v / 255)
      .map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)))
      .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
    const backgroundOf = (el) => {
      for (let e = el; e; e = e.parentElement) {
        const c = parse(getComputedStyle(e).backgroundColor);
        if (c.length < 4 || c[3] > 0) return c;
      }
      return [255, 255, 255];
    };
    const lowContrast = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const text = walker.currentNode;
      if (!text.textContent.trim()) continue;
      const el = text.parentElement;
      if (!el.getClientRects().length) continue;
      const a = lum(parse(getComputedStyle(el).color));
      const b = lum(backgroundOf(el));
      const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      if (ratio < 7) lowContrast.push(`${ratio.toFixed(2)} "${text.textContent.trim().slice(0, 40)}"`);
    }
    const smallButtons = [...document.querySelectorAll('button, a.call')]
      .filter((b) => b.getClientRects().length && b.getBoundingClientRect().height < 44)
      .map((b) => `${b.textContent.trim()} (${Math.round(b.getBoundingClientRect().height)}px)`);
    return { lowContrast, smallButtons, sideways: document.documentElement.scrollWidth > window.innerWidth };
  });
  check(`${where}: all text at 7:1 or more`, result.lowContrast.length === 0, result.lowContrast.join('; '));
  check(`${where}: buttons at least 44 pixels tall`, result.smallButtons.length === 0, result.smallButtons.join('; '));
  check(`${where}: nothing scrolls sideways`, !result.sideways);
}

// The states with a step of their own, read from the page itself
const HTML = readFileSync(new URL('../fewer-spam-calls/index.html', import.meta.url), 'utf8');
const STATES_WITH_A_STEP = [...HTML.matchAll(/data-step data-state="(\w+)"/g)].map((m) => m[1]);
console.log(`states with their own step: ${STATES_WITH_A_STEP.join(', ')}`);
check('no step still marked UNVERIFIED', !HTML.includes('UNVERIFIED'));

const heading = (page) => page.evaluate(() => document.querySelector('[data-screen].active h2').textContent);
const label = (page) => page.textContent('#progress-label');

const browser = await chromium.launch({
  proxy: process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY, bypass: '127.0.0.1,localhost' } : undefined,
});

for (const width of [320, 360, 1280]) {
  const context = await browser.newContext({ viewport: { width, height: 800 } });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(URL_, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  if (width === 320) {
    console.log(`the guide's reading font loaded: ${await page.evaluate(() => document.fonts.check('20px "Atkinson Hyperlegible Next"'))}`);
  }

  for (const [n, c] of CASES.entries()) {
    const where = `${width} wide, answers ${c.phone}/${c.carrier}/${c.state}`;
    if (n === 0) await lookAtScreen(page, `${width} wide, question 1`);
    check(`${where}: starts on question 1`, (await label(page)) === 'Question 1 of 3');

    await page.click(`[data-answer="${c.phone}"]`);
    // Back from question 2 returns to question 1, then answer again
    if (n === 0) {
      await lookAtScreen(page, `${width} wide, question 2`);
      await page.click('.active [data-back]');
      check(`${where}: Back from question 2`, (await label(page)) === 'Question 1 of 3');
      await page.click(`[data-answer="${c.phone}"]`);
    }
    await page.click(`#question-carrier [data-answer="${c.carrier}"]`);
    if (n === 0) {
      await lookAtScreen(page, `${width} wide, question 3`);
      // "Next" before choosing a state: a note asks for one, and the page stays put
      await page.click('[data-state-next]');
      check(`${where}: asks for a state first`, (await label(page)) === 'Question 3 of 3'
        && await page.isVisible('#state-missing'));
      await lookAtScreen(page, `${width} wide, question 3 with its note`);
    }
    await page.selectOption('#state-pick', c.state);
    check(`${where}: the note goes away once a state is chosen`, !(await page.isVisible('#state-missing')));
    await page.click('[data-state-next]');

    const seen = [];
    while (await page.isVisible('[data-next]')) {
      seen.push(await heading(page));
      check(`${where}: progress words`, (await label(page)) === `Step ${seen.length} of ${c.steps.length}`, await label(page));
      await lookAtScreen(page, `${where}, step ${seen.length}`);
      await page.click('[data-next]');
      // Back once on the second step, then forward again
      if (seen.length === 1 && c.steps.length > 1) {
        await page.click('.step-buttons [data-back]');
        check(`${where}: Back from step 2`, (await heading(page)) === c.steps[0]);
        await page.click('[data-next]');
      }
    }
    check(`${where}: the right steps`, JSON.stringify(seen) === JSON.stringify(c.steps), seen.join(' | '));
    check(`${where}: last screen`, (await heading(page)) === 'You’re all set');
    await page.click('.sources summary');
    await lookAtScreen(page, `${where}, last screen`);
    const stateSources = await page.evaluate(() => [...document.querySelectorAll('.sources li[data-state]')]
      .filter((li) => li.getClientRects().length).map((li) => li.getAttribute('data-state')));
    const expected = STATES_WITH_A_STEP.includes(c.state) ? [c.state] : [];
    check(`${where}: sources show only this state's`, stateSources.every((s) => s === c.state)
      && expected.every((s) => stateSources.includes(s)), stateSources.join(', '));

    const recap = await page.evaluate(() => [...document.querySelectorAll('#recap-list li')].map((li) => li.textContent));
    check(`${where}: the list of your steps`, JSON.stringify(recap) === JSON.stringify(c.steps));

    // Printing shows the title, only these steps, and the sources
    await page.emulateMedia({ media: 'print' });
    const printed = await page.evaluate(() => [...document.querySelectorAll('h1, .screen.step h2')]
      .filter((el) => el.getClientRects().length).map((el) => el.textContent));
    check(`${where}: printing shows only these steps`, JSON.stringify(printed) === JSON.stringify(['Fewer spam calls', ...c.steps]), printed.join(' | '));
    await page.emulateMedia({ media: 'screen' });

    await page.click('[data-restart]');
    check(`${where}: Start over`, (await label(page)) === 'Question 1 of 3'
      && (await page.evaluate(() => document.querySelectorAll('.matched').length)) === 0);
  }
  check(`${width} wide: no script errors`, errors.length === 0, errors.join('; '));
  await context.close();
}

// Every state with its own step: choosing it shows that step (and no other state's), just before
// the last step, with its own source on the last screen
{
  const context = await browser.newContext({ viewport: { width: 360, height: 800 } });
  const page = await context.newPage();
  await page.goto(URL_, { waitUntil: 'networkidle' });
  for (const state of STATES_WITH_A_STEP) {
    await page.click('[data-answer="iphone"]');
    await page.click('#question-carrier [data-answer="other"]');
    await page.selectOption('#state-pick', state);
    await page.click('[data-state-next]');
    const seen = [];
    while (await page.isVisible('[data-next]')) {
      seen.push(await page.evaluate(() => document.querySelector('[data-screen].active').getAttribute('data-state')));
      if (seen.at(-1) === state) await lookAtScreen(page, `360 wide, ${state}'s own step`);
      await page.click('[data-next]');
    }
    check(`${state}: its own step, second to last`, seen.filter(Boolean).join() === state && seen.at(-2) === state, seen.join(', '));
    const sources = await page.evaluate(() => [...document.querySelectorAll('.sources li[data-state]')]
      .filter((li) => !li.hidden).map((li) => li.getAttribute('data-state')));
    check(`${state}: its own sources only`, sources.length > 0 && sources.every((s) => s === state), sources.join(', '));
    await page.click('[data-restart]');
  }
  await context.close();
}

// Without JavaScript: every step on one page, no buttons, no progress bar
const noScript = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 360, height: 800 } });
const plain = await noScript.newPage();
await plain.goto(URL_);
const shown = await plain.evaluate(() => ({
  steps: [...document.querySelectorAll('.screen.step')].filter((s) => s.getClientRects().length).length,
  allSteps: document.querySelectorAll('.screen.step').length,
  buttons: [...document.querySelectorAll('button')].filter((b) => b.getClientRects().length).length,
  progress: getComputedStyle(document.querySelector('.progress')).display,
}));
check('without JavaScript: every step shows', shown.steps === shown.allSteps && shown.allSteps > 0, JSON.stringify(shown));
check('without JavaScript: no buttons and no progress bar', shown.buttons === 0 && shown.progress === 'none', JSON.stringify(shown));

await browser.close();
server.kill();
console.log(`${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
