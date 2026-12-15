// Plays the game in a test browser, the way a finger would: press, pull back, let go.
// Run from the repository folder:  node david-and-goliath/tests/page-test.mjs [folder for screenshots]
// It serves the folder itself on 127.0.0.1 (nothing leaves this machine) and stops when done.
// It must end with "0 failed".
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const shots = process.argv[2] || null;
const PORT = 8798;
const URL0 = `http://127.0.0.1:${PORT}/index.html`;

let passed = 0, failed = 0;
function ok(cond, name) {
  if (cond) { passed++; console.log('  ok   ' + name); } else { failed++; console.log('  FAIL ' + name); }
}

const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: root, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 900));

const browser = await chromium.launch();

// Find a throw that wins this level, worked out with the game's own sums, and the finger pull
// (in screen pixels) that makes it. Throws near the middle of a winning patch are picked first.
// Where Goliath walks or jumps, the stone leaves a little after this moment (the finger takes
// time to pull), so the throw must win whenever it leaves, from `soon` to `late` steps from now.
async function findWinningPull(page, soon = 0, late = 0) {
  return page.evaluate(([soon, late]) => {
    const { Sim, game, fullPull, aimVelocity } = window.__dg;
    const moving = !!(Sim.LEVELS[game.levelIndex].goliath.walk || Sim.LEVELS[game.levelIndex].goliath.jump);
    const offsets = [];
    if (moving) { for (let o = soon; o <= late; o += 5) offsets.push(o); } else offsets.push(0);
    const winsAt = (vx, vy, offset) => {
      const s = Sim.create(game.levelIndex);
      const startAt = moving ? game.stepCount + offset : 0;
      for (let k = 0; k < startAt; k++) Sim.step(s);
      Sim.launch(s, vx, vy);
      for (let k = 0; k < 500; k++) { Sim.step(s); if (s.status === 'won') return true; if (s.status === 'ready') return false; }
      return false;
    };
    const wins = (vx, vy) => offsets.every((o) => winsAt(vx, vy, o));
    const fp = fullPull();
    const found = [];
    for (let ang = 10; ang <= 70; ang += 2) {
      for (let p = 0.4; p <= 1.0001; p += 0.04) {
        const a = (ang * Math.PI) / 180;
        // The finger moves opposite to the throw: left and down to throw right and up.
        const dx = -Math.round(Math.cos(a) * p * fp), dy = Math.round(Math.sin(a) * p * fp);
        const v = aimVelocity({ x0: 0, y0: 0, x: dx, y: dy });
        if (wins(v.x, v.y)) found.push({ ang, p, dx, dy });
      }
    }
    // Prefer one whose neighbors also win, so a tiny difference doesn't turn it into a miss.
    const key = (f) => `${f.ang}/${Math.round(f.p * 100)}`;
    const set = new Set(found.map(key));
    const safe = found.filter((f) => set.has(`${f.ang}/${Math.round((f.p + 0.04) * 100)}`) && set.has(`${f.ang}/${Math.round((f.p - 0.04) * 100)}`));
    return (safe.length ? safe : found)[0] || null;
  }, [soon, late]);
}

// Where Goliath is drawn now (his feet)
const goliathAt = (page) => page.evaluate(() => window.__dg.Sim.goliathPose(window.__dg.game));

// A real touch on the screen (not a mouse), through Chrome's own touch events.
async function touchDrag(page, cdp, x0, y0, dx, dy) {
  const pt = (x, y) => [{ x, y, radiusX: 8, radiusY: 8, force: 1, id: 1 }];
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pt(x0, y0) });
  for (let i = 1; i <= 10; i++) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pt(x0 + (dx * i) / 10, y0 + (dy * i) / 10) });
    await page.waitForTimeout(16);
  }
  await page.waitForTimeout(120);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

async function run(device, label) {
  const context = await browser.newContext({ ...devices[device], deviceScaleFactor: shots ? 2 : 1 });
  await context.route((u) => !u.href.startsWith(`http://127.0.0.1:${PORT}/`), (route) => route.abort());
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  const shot = async (name) => { if (shots) await page.screenshot({ path: path.join(shots, `${label}-${name}.png`) }); };
  const state = () => page.evaluate(() => {
    const g = window.__dg.game;
    return { level: g.levelIndex + 1, status: g.status, stonesLeft: g.stonesLeft, throws: g.throws };
  });
  const visible = (sel) => page.locator(sel).isVisible();
  const vp = page.viewportSize();

  // The first screen
  await page.goto(URL0);
  await page.waitForTimeout(600);
  ok(await visible('#start'), `${label}: the first screen shows`);
  ok(/David and Goliath/.test(await page.locator('#start').innerText()), `${label}: it has the name`);
  ok(!(await visible('#hud')), `${label}: no game buttons on the first screen`);
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth && document.documentElement.scrollHeight <= window.innerHeight),
    `${label}: nothing scrolls`);
  await shot('01-start');

  // Play
  await page.click('#play');
  await page.waitForTimeout(1400);
  ok((await page.evaluate(() => location.hash)) === '#level-1', `${label}: Play goes to level 1`);
  ok(await visible('#hud') && !(await visible('#start')), `${label}: the game shows, with its buttons`);
  let s = await state();
  ok(s.stonesLeft === 5 && s.status === 'ready', `${label}: five stones, one in the sling`);
  await shot('02-level1-hint');

  // A tap without pulling throws nothing
  await page.touchscreen.tap(vp.width * 0.5, vp.height * 0.5);
  await page.waitForTimeout(200);
  s = await state();
  ok(s.stonesLeft === 5 && s.throws === 0, `${label}: a tap alone doesn't throw`);

  // Aim and let go, with a real touch
  const pull = await findWinningPull(page);
  ok(!!pull, `${label}: a winning throw exists on level 1`);
  const x0 = vp.width * 0.6, y0 = vp.height * 0.45;
  if (shots) {
    // Hold the pull for the screenshot, then let go
    const pt = (x, y) => [{ x, y, radiusX: 8, radiusY: 8, force: 1, id: 1 }];
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pt(x0, y0) });
    for (let i = 1; i <= 10; i++) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pt(x0 + (pull.dx * i) / 10, y0 + (pull.dy * i) / 10) });
      await page.waitForTimeout(16);
    }
    await page.waitForTimeout(400);
    await shot('03-aiming');
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  } else {
    await touchDrag(page, cdp, x0, y0, pull.dx, pull.dy);
  }
  await page.waitForTimeout(150);
  s = await state();
  ok(s.throws === 1 && s.stonesLeft === 4, `${label}: letting go throws one stone`);
  await page.waitForFunction(() => window.__dg.game.status === 'won', null, { timeout: 8000 }).catch(() => {});
  ok((await state()).status === 'won', `${label}: the stone hits Goliath on the head`);
  await page.waitForTimeout(500);
  await shot('04-falling');
  await page.waitForSelector('#done:not([hidden])', { timeout: 6000 }).catch(() => {});
  ok(await visible('#done'), `${label}: "Goliath fell down" shows after he falls`);
  await shot('05-done');

  // Next level replaces the address, so Back goes to the first screen, not to level 1
  await page.click('#next');
  await page.waitForTimeout(400);
  ok((await page.evaluate(() => location.hash)) === '#level-2' && (await state()).level === 2, `${label}: Next goes to level 2`);
  await page.goBack();
  await page.waitForTimeout(400);
  ok(await visible('#start'), `${label}: Back from a level goes to the first screen`);

  // Five misses: five more stones, no "you lose"
  await page.goto(URL0 + '#level-1');
  await page.waitForTimeout(500);
  let toastSeen = false;
  for (let n = 0; n < 5; n++) {
    // A short pull to the right throws a small stone almost straight up: a miss
    await touchDrag(page, cdp, vp.width * 0.4, vp.height * 0.5, 30, 0);
    await page.waitForFunction(() => window.__dg.game.status === 'ready', null, { timeout: 8000 }).catch(() => {});
    if (n === 4) toastSeen = /Five more stones/.test(await page.locator('#toast').innerText());
  }
  s = await state();
  ok(s.throws === 5 && s.stonesLeft === 5 && s.status === 'ready', `${label}: after five misses there are five more stones`);
  ok(toastSeen, `${label}: it says "Five more stones"`);

  // Start again button
  await page.click('#restart');
  await page.waitForTimeout(200);
  s = await state();
  ok(s.throws === 0 && s.stonesLeft === 5, `${label}: the start-again button starts the level over`);

  // Sound button
  await page.click('#sound');
  ok((await page.getAttribute('#sound', 'aria-pressed')) === 'false', `${label}: the sound button turns sound off`);
  await page.reload();
  await page.waitForTimeout(400);
  ok((await page.getAttribute('#sound', 'aria-pressed')) === 'false', `${label}: sound stays off after reloading`);
  await page.click('#sound');

  // Level 6: Goliath walks back and forth, and a finger can still hit him
  await page.goto(URL0 + '#level-6');
  await page.waitForTimeout(600);
  const a = await goliathAt(page);
  await page.waitForTimeout(1500);
  const b = await goliathAt(page);
  ok(Math.abs(b.x - a.x) > 10, `${label}: on level 6 Goliath walks (moved ${Math.abs(b.x - a.x).toFixed(0)} units in 1.5 seconds)`);
  await shot('06-level6');
  const pull6 = await findWinningPull(page, 10, 90);
  ok(!!pull6, `${label}: a throw exists on level 6 that wins whenever the finger lets go`);
  if (pull6) await touchDrag(page, cdp, vp.width * 0.6, vp.height * 0.45, pull6.dx, pull6.dy);
  await page.waitForFunction(() => window.__dg.game.status === 'won', null, { timeout: 8000 }).catch(() => {});
  ok((await state()).status === 'won', `${label}: a finger's throw hits the walking Goliath`);

  // Level 7: he jumps
  await page.goto(URL0 + '#level-7');
  await page.waitForTimeout(300);
  let highest = 0;
  for (let i = 0; i < 30; i++) {
    const p = await goliathAt(page);
    highest = Math.max(highest, p.ground - p.y);
    await page.waitForTimeout(100);
  }
  ok(highest > 30, `${label}: on level 7 Goliath jumps (${highest.toFixed(0)} units up)`);

  // The last level (10) ends with "David won with a sling and a stone."
  await page.goto(URL0 + '#level-10');
  await page.waitForTimeout(600);
  await shot('07-level10');
  const pull10 = await findWinningPull(page, 10, 90);
  ok(!!pull10, `${label}: a throw exists on level 10 that wins whenever the finger lets go`);
  if (pull10) await touchDrag(page, cdp, vp.width * 0.6, vp.height * 0.45, pull10.dx, pull10.dy);
  await page.waitForSelector('#end:not([hidden])', { timeout: 12000 }).catch(() => {});
  ok(await visible('#end') && /David won with a sling and a stone/.test(await page.locator('#end').innerText()), `${label}: the last level ends with the story's line`);
  await shot('08-end');
  await page.click('#again');
  await page.waitForTimeout(300);
  ok((await state()).level === 1 && !(await visible('#end')), `${label}: Play again starts at level 1`);

  ok(errors.length === 0, `${label}: no errors in the browser${errors.length ? ': ' + errors.join(' | ') : ''}`);
  await context.close();
}

try {
  await run('Pixel 7', 'phone');
  await run('Pixel 7 landscape', 'phone-sideways');
} finally {
  await browser.close();
  server.kill();
}
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
