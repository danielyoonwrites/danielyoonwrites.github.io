// Saved checks for the game's world (sim.js), run in Node with no browser:
//   node david-and-goliath/tests/levels-test.mjs
// It checks that the jars stand still until hit, that the dotted aiming line matches the real flight
// and stops at a pile, that Goliath walks and jumps where he should, that every level can be won
// with one stone (trying a grid of throws, at several moments on the levels where he moves), and
// that the piles are really in the way. It takes about two minutes. It must end with "0 failed".

import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const Sim = require('../sim.js');
const { Sleeping, Composite, Query } = require('../vendor/matter.min.js');

let passed = 0, failed = 0;
function check(ok, what) {
  if (ok) { passed++; console.log('  ok   ' + what); } else { failed++; console.log('  FAIL ' + what); }
}
const moves = (lv) => !!(lv.goliath.walk || lv.goliath.jump);
function where(s) { return s.things.map((t) => ({ x: t.body.position.x, y: t.body.position.y, a: t.body.angle })); }
function drift(s, start) {
  let worst = 0, worstAngle = 0;
  s.things.forEach((t, j) => {
    worst = Math.max(worst, Math.hypot(t.body.position.x - start[j].x, t.body.position.y - start[j].y));
    worstAngle = Math.max(worstAngle, Math.abs(t.body.angle - start[j].a));
  });
  return { worst, worstAngle };
}
function wakeAll(s) { s.things.forEach((t) => { if (t.body.isSleeping) Sleeping.set(t.body, false); }); }
function velocity(angleDeg, power) {
  const a = (angleDeg * Math.PI) / 180, v = power * Sim.MAX_SPEED;
  return { x: Math.cos(a) * v, y: -Math.sin(a) * v };
}

// 1. Jars and wood stand still for 10 seconds when nothing touches them. They are held still
//    (sim.js, "Holding the jars still"), so also check that they stand on their own, awake,
//    for 5 seconds: longer than a stone's flight, when they're awake.
for (let i = 0; i < Sim.LEVELS.length; i++) {
  if (!Sim.LEVELS[i].things.some((t) => t.type === 'jar' || t.type === 'post' || t.type === 'plank')) continue;
  const s = Sim.create(i);
  let start = where(s);
  for (let k = 0; k < 600; k++) Sim.step(s);
  let d = drift(s, start);
  check(d.worst < 0.5 && d.worstAngle < 0.01, `level ${i + 1}: things stand still (moved ${d.worst.toFixed(2)} units)`);
  wakeAll(s); s.frozen = true; // awake, and keep them awake for this check
  start = where(s);
  for (let k = 0; k < 300; k++) Sim.step(s);
  d = drift(s, start);
  check(d.worst < 3 && d.worstAngle < 0.05, `level ${i + 1}: awake, they stand on their own (moved ${d.worst.toFixed(2)} units, turned ${d.worstAngle.toFixed(3)})`);
}

// 2. After a stone knocks a pile, the jars settle and are held still again, and none is held in
//    mid-air: every held jar or piece of wood touches something (the ground, the hill, a stone
//    block, Goliath, or another jar or piece of wood).
for (let i = 0; i < Sim.LEVELS.length; i++) {
  if (!Sim.LEVELS[i].things.some((t) => t.type === 'jar')) continue;
  let allHeld = true, floating = 0;
  for (const [ang, p] of [[20, 1], [25, 1], [30, 1], [35, 1], [40, 1], [30, 0.85], [28, 0.75], [16, 1]]) {
    const s = Sim.create(i);
    const v = velocity(ang, p);
    Sim.launch(s, v.x, v.y);
    for (let k = 0; k < 900; k++) Sim.step(s);
    if (!s.frozen) allHeld = false;
    const bodies = Composite.allBodies(s.engine.world).filter((b) => !b.isSensor && b.label !== 'stone');
    s.things.forEach((t) => {
      if (!t.body.isSleeping) return;
      const touching = Query.collides(t.body, bodies.filter((b) => b !== t.body));
      if (touching.length === 0) floating++;
    });
  }
  check(allHeld && floating === 0, `level ${i + 1}: after a hit, the jars settle and are held still, none in mid-air` +
    (floating ? ` (${floating} held in mid-air)` : '') + (allHeld ? '' : ' (some never settled)'));
}

// 3. The dotted line matches the stone's real path, and stops at a pile that's in the way.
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
{
  const s = Sim.create(1); // level 2: the stack of jars
  const v = velocity(18, 1); // a flat, hard throw, straight at the stack
  const free = Sim.predict(v.x, v.y, 66);
  const dots = Sim.predict(v.x, v.y, 66, s);
  const last = dots[dots.length - 1];
  check(dots.length < free.length && last.x > 560 && last.x < 640,
    `on level 2 the dots stop at the stack of jars (they end at x = ${last.x.toFixed(0)})`);
}

// 4. A hard throw can knock jars off the stack on level 2 (so "knock it down first" works).
{
  let most = 0;
  for (const ang of [15, 20, 25, 30]) {
    const s = Sim.create(1);
    const v = velocity(ang, 1);
    Sim.launch(s, v.x, v.y);
    const start = where(s);
    for (let k = 0; k < 200; k++) Sim.step(s);
    most = Math.max(most, s.things.filter((t, j) => Math.hypot(t.body.position.x - start[j].x, t.body.position.y - start[j].y) > 20).length);
  }
  check(most >= 2, `on level 2 a hard throw knocks jars off the stack (up to ${most} jars)`);
}

// 5. Goliath moves on levels 6 to 10, and stops once he's hit.
{
  for (let i = 0; i < Sim.LEVELS.length; i++) {
    const lv = Sim.LEVELS[i];
    if (!moves(lv)) continue;
    const s = Sim.create(i);
    let minX = Infinity, maxX = -Infinity, minY = Infinity, landed = 0;
    for (let k = 0; k < 600; k++) {
      Sim.step(s);
      const p = Sim.goliathPose(s);
      minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minY = Math.min(minY, p.y);
      landed += s.events.filter((e) => e.type === 'landed').length;
      s.events.length = 0;
    }
    const walked = maxX - minX, jumped = lv.goliath.base - minY;
    const ok = (!lv.goliath.walk || walked > lv.goliath.walk.range) &&
      (!lv.goliath.jump || (jumped > lv.goliath.jump.height * 0.9 && landed >= 3));
    check(ok, `level ${i + 1}: Goliath ${lv.goliath.walk ? `walks ${walked.toFixed(0)} units` : ''}${lv.goliath.walk && lv.goliath.jump ? ' and ' : ''}${lv.goliath.jump ? `jumps ${jumped.toFixed(0)} units high (landed ${landed} times)` : ''}`);
  }
}

// 6. Every level can be won with one stone, and the piles are really in the way.
//    Try throws at every 3 degrees and every 5% of power. On levels where Goliath moves, try them
//    at six moments as he walks or jumps, and each moment must have wins.
//    "In the way": with the jars, wood and stone blocks taken out (the hill stays), at least a
//    fifth more throws would win.
function throwOnce(levelIndex, angleDeg, power, delay, empty) {
  const lv = Sim.LEVELS[levelIndex];
  const saved = lv.things;
  if (empty) lv.things = saved.filter((t) => t.type === 'hill');
  const s = Sim.create(levelIndex);
  lv.things = saved;
  for (let k = 0; k < delay; k++) Sim.step(s);
  const v = velocity(angleDeg, power);
  Sim.launch(s, v.x, v.y);
  for (let k = 0; k < 500; k++) {
    Sim.step(s);
    if (s.status === 'won') return true;
    if (s.status === 'ready') return false;
  }
  return false;
}

for (let i = 0; i < Sim.LEVELS.length; i++) {
  const lv = Sim.LEVELS[i];
  const delays = moves(lv) ? [0, 50, 100, 150, 200, 250] : [0];
  const hasPile = lv.things.some((t) => t.type !== 'hill');
  let wins = 0, winsEmpty = 0, tries = 0, worstMoment = Infinity;
  const winners = [];
  for (const d of delays) {
    let w = 0;
    for (let ang = 0; ang <= 84; ang += 3) {
      for (let p = 0.2; p <= 1.0001; p += 0.05) {
        tries++;
        if (throwOnce(i, ang, p, d, false)) { wins++; w++; if (d === 0) winners.push(`${ang}°/${Math.round(p * 100)}%`); }
        if (hasPile && throwOnce(i, ang, p, d, true)) winsEmpty++;
      }
    }
    worstMoment = Math.min(worstMoment, w);
  }
  const share = (100 * wins) / tries;
  console.log(`       level ${i + 1}: ${wins} of ${tries} throws win (${share.toFixed(1)}%)` +
    (hasPile ? `, ${winsEmpty} with nothing in the way` : '') + `, e.g. ${winners.slice(0, 3).join(', ')}`);
  check(worstMoment >= 10, `level ${i + 1} can be won with one stone` + (moves(lv) ? ` at every moment tried (at least ${worstMoment} ways)` : ''));
  if (hasPile) check(wins <= 0.8 * winsEmpty, `level ${i + 1}: the pile is in the way (blocks ${Math.round(100 - (100 * wins) / winsEmpty)}% of winning throws)`);
}

// 7. After five misses, five more stones (no "you lose" screen).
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
