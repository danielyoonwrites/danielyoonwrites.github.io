// After a merge: goes through the app that's online the way Dan does, at the size of his phone, once for each way of working.
//
//   node project-planner/tests/live.mjs
//
// It never taps "Ask AI if it's enough" or "Let AI draft it": those cost Dan's credit. Everything it writes stays in a
// test browser that's thrown away. It started with pull request 200, where a button was missing in two of the four ways.

import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright'), HOME = 'https://danielyoonwrites.github.io/project-planner/';
const proxy = process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY } : undefined, browser = await chromium.launch({ proxy });
let failed = 0;
const check = (what, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) failed++; console.log(ok ? `ok   ${what}` : `FAIL ${what}\n     got  ${JSON.stringify(got)}\n     want ${JSON.stringify(want)}`); };

for (const [key, name] of [['waterfall', 'Waterfall'], ['scrum', 'Scrum'], ['kanban', 'Kanban'], ['hybrid', 'Hybrid']]) {
  const context = await browser.newContext({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true }), page = await context.newPage(), errors = [], sent = [];
  page.setDefaultTimeout(8000);
  page.on('pageerror', e => errors.push(e.message));
  page.on('request', r => { if (r.url().includes('workers.dev')) sent.push(`${r.method()} ${new URL(r.url()).pathname}`); });
  const pause = () => page.waitForTimeout(600), tap = async (text, role = 'button') => { await page.getByRole(role, { name: text, exact: true }).last().click(); await pause(); };
  try {
    await page.goto(HOME); await tap('Plan a project', 'link'); await page.getByLabel('Name').fill('Test'); await tap('Next'); await tap('Next');
    check(`${name}: the step to choose it`, [await page.locator('h1').innerText(), await page.locator('main .kicker').innerText()], ['How do you want to work?', 'Step 3 of 4']);
    const box = page.locator(`[data-key=way-${key}]`); if (await box.getAttribute('aria-pressed') !== 'true') { await box.click(); await pause(); }
    await tap('Next'); await page.locator('[data-key=list]').fill('First thing\nSecond thing'); await tap('Make the plan');
    check(`${name}: the plan opens that way`, await page.locator('.segments [aria-pressed=true]').innerText(), name);
    await tap('Start: First thing'); await page.locator('[data-key=today]').fill('A line.');
    check(`${name}: the AI can be asked`, await page.locator('.work-sheet [data-key=ask]').innerText(), 'Ask AI if it’s enough');
    await page.locator('dialog[open]').last().getByRole('button', { name: 'Close', exact: true }).first().click(); await pause();
    check(`${name}: “Done” is there, too`, await page.getByRole('button', { name: 'Done: First thing', exact: true }).count(), 1);
    await tap('Write it down: First thing'); check(`${name}: what was written is still there`, await page.locator('[data-key=today]').inputValue(), 'A line.');
    await page.reload(); await pause(); await page.goto(HOME); await pause(); check(`${name}: and the project is there next time`, await page.getByText('Plan another', { exact: true }).count(), 1);
  } catch (e) { failed++; console.log(`FAIL ${name}: stopped: ${e.message.split('\n')[0]}`); }
  check(`${name}: nothing broke, and nothing went to the AI`, [errors, sent.filter(s => s !== 'GET /status')], [[], []]);
  await context.close();
}
// “Walk me through it,” once from the first screen to the plan
{
  const context = await browser.newContext({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true }), page = await context.newPage(), errors = [], sent = [], key = k => page.locator(`main [data-key="${k}"]`);
  page.setDefaultTimeout(8000); page.on('pageerror', e => errors.push(e.message)); page.on('request', r => { if (r.url().includes('workers.dev')) sent.push(`${r.method()} ${new URL(r.url()).pathname}`); });
  const pause = () => page.waitForTimeout(600), next = async () => { await page.locator('main [data-key=next], main [data-key=use-list]').first().click(); await pause(); };
  try {
    await page.goto(HOME); await page.getByRole('link', { name: 'Walk me through it' }).click(); await pause(); await key('name').fill('Test'); await key('why').fill('so that it works');
    for (let n = 1; n <= 10; n++) { check(`the walk: step ${n}, with its reason`, [(await page.locator('main .kicker').innerText()).startsWith(`Step ${n} of 11`), await key('full-tip').count()], [true, 1]); if (n === 8) await key('piece-0').fill('Blue walls'); if (n === 9) await key('list').fill('Buy paint, 1 day'); await next(); }
    check('the walk: everything on one page', await page.locator('.one-page h2').innerText(), 'Test'); await key('make').click(); await page.waitForSelector('.finish-date'); check('the walk: and then the plan', await page.getByRole('button', { name: 'Start: Buy paint', exact: true }).count(), 1);
  } catch (e) { failed++; console.log(`FAIL the walk: stopped: ${e.message.split('\n')[0]}`); }
  check('the walk: nothing broke, and nothing went to the AI', [errors, sent.filter(s => s !== 'GET /status')], [[], []]); await context.close();
}
await browser.close(); console.log(failed ? `${failed} failed` : 'All of it works.'); process.exit(failed ? 1 : 0);
