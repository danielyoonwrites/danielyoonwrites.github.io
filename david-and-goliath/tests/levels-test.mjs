// Saved checks for the game's world (sim.js), run in Node with no browser:
//   node david-and-goliath/tests/levels-test.mjs
// It checks that the jars stand still until hit, that the dotted aiming line matches the real flight,
// and that every level can be won with one stone, by trying a grid of throws.
// It must end with "0 failed".

import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const Sim = require('../sim.js');

let passed = 0, failed = 0;
function check(ok, what) {
  if (ok) { passed++; console.log('  ok   ' + what); } else { failed++; console.log('  FAIL ' + what); }
}

// 1. Jars and planks stand still for 10 seconds when nothing touches them.
for (let i = 0; i < Sim.LEVELS.length; i++) {
  const s = Sim.create(i);
  const start = s.things.map((t) => ({ x: t.body.position.x, y: t.body.position.y, a: t.body.angle }));
  for (let k = 0; k < 600; k++) Sim.step(s);
  let worst = 0, worstAngle = 0;
  s.things.forEach((t, j) => {
    worst = Math.max(worst, Math.hypot(t.body.position.x - start[j].x, t.body.position.y - start[j].y));
    worstAngle = Math.max(worstAngle, Math.abs(t.body.angle - start[j].a));
  });
  check(worst < 3 && worstAngle < 0.05, `level ${i + 1}: things stand still (moved ${worst.toFixed(2)} units, turned ${worstAngle.toFixed(3)})`);
}

// 2. The dotted line matches the stone's real path (before it hits anything).
{
  const s = Sim.create(0);
  const vx = 9, vy = -9;
  const dots = Sim.predict(vx, vy, 40);
  Sim.launch(s, vx, vy);
  let worst = 0;
  for (let k = 0; k < 40; k++) {
    Sim.step(s);
    if (!s.stone) break;
    worst = Math.max(worst, Math.hypot(s.stone.position.x - dots[k].x, s.stone.position.y - dots[k].y));
  }
  check(worst < 1, `the aiming dots match the flight (off by at most ${worst.toFixed(3)} units over 40 steps)`);
}

// 3. Every level can be won with one stone. Try throws at every 2 degrees and every 4% of power.
function throwOnce(levelIndex, angleDeg, power) {
  const s = Sim.create(levelIndex);
  const a = (angleDeg * Math.PI) / 180;
  const v = power * Sim.MAX_SPEED;
  Sim.launch(s, Math.cos(a) * v, -Math.sin(a) * v);
  for (let k = 0; k < 500; k++) {
    Sim.step(s);
    if (s.status === 'won') return true;
    if (s.status === 'ready') return false;
  }
  return false;
}

for (let i = 0; i < Sim.LEVELS.length; i++) {
  let wins = 0, tries = 0;
  const winners = [];
  for (let ang = 0; ang <= 84; ang += 2) {
    for (let p = 0.2; p <= 1.0001; p += 0.04) {
      tries++;
      if (throwOnce(i, ang, p)) { wins++; winners.push(`${ang}°/${Math.round(p * 100)}%`); }
    }
  }
  const share = (100 * wins) / tries;
  console.log(`       level ${i + 1}: ${wins} of ${tries} throws win (${share.toFixed(1)}%), e.g. ${winners.slice(0, 4).join(', ')}`);
  check(wins >= 10, `level ${i + 1} can be won with one stone`);
}

// 4. After five misses, five more stones (no "you lose" screen).
{
  const s = Sim.create(0);
  let refills = 0;
  for (let n = 0; n < 5; n++) {
    Sim.launch(s, -6, -2); // thrown backwards, away from Goliath: always a miss
    for (let k = 0; k < 500 && s.status === 'flying'; k++) Sim.step(s);
    refills += s.events.filter((e) => e.type === 'refill').length;
    s.events.length = 0;
  }
  check(refills === 1 && s.stonesLeft === 5 && s.status === 'ready', 'after five misses there are five more stones');
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
