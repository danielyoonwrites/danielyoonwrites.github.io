// sim.js: the game's world, without any drawing.
// It holds the ten levels, builds each one in the physics library (Matter.js, in vendor/),
// moves Goliath on the levels where he walks or jumps, throws a stone, and decides what counts
// as a hit. game.js draws it and reads the finger.
// Because nothing here touches the screen, the saved checks in tests/ run it in Node too.
//
// Directions: x grows to the right, y grows DOWN (as on a screen). The ground's surface is y = 0,
// so anything above the ground has a negative y. One unit is about one centimeter.

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./vendor/matter.min.js')); // Node (the saved checks)
  } else {
    root.Sim = factory(root.Matter); // the browser
  }
})(typeof self !== 'undefined' ? self : this, function (Matter) {
  'use strict';

  const { Engine, Bodies, Body, Composite, Events, Query, Sleeping } = Matter;

  // ---- Fixed numbers ----

  const STEP_MS = 1000 / 60;      // the world moves in steps of 1/60 of a second
  const GRAVITY_Y = 0.7;          // a little gentler than real gravity, so a stone is easy to follow
  const GRAVITY_PER_STEP = GRAVITY_Y * 0.001 * STEP_MS * STEP_MS; // speed added each step (Matter's own formula)
  const STONES_PER_ROUND = 5;     // five smooth stones (1 Samuel 17:40)
  const MAX_SPEED = 15;           // a full pull throws the stone at 15 units per step
  const DAVID_X = 128;            // where David stands
  const LAUNCH = { x: 150, y: -175 }; // where the stone leaves the sling, above David's head
  const STONE_R = 13;
  const JAR = { w: 46, h: 58 };
  const FALL_STEPS = 40;          // how long Goliath takes to fall, once hit
  // Groups for "what bumps into what" (Matter.js collision filters): everything bumps into
  // everything, except that a Goliath who moves doesn't bump into jars and wood (see create).
  const CATEGORY = { things: 0x0002, goliath: 0x0004 };

  // Weights (Matter.js "density"). A jar is about one and a half times as heavy as the stone, so a
  // pile stops a stone instead of being shoved aside, but a hard hit near the top of a stack still
  // knocks jars flying.
  const DENSITY = { stone: 0.02, jar: 0.006, wood: 0.006 };

  // Goliath's shape, from the point between his feet. The drawing in game.js uses the same numbers.
  const GOLIATH = {
    bodyW: 120, bodyH: 260,       // his armor: a stone that hits here bounces off
    headDX: -6, headDY: -295,     // the middle of his head
    headR: 44,                    // his head as drawn
    hitR: 64,                     // a hit anywhere in this bigger circle counts (generous, for young kids)
  };

  // ---- The levels ----
  // goliath: where he stands (x), the height of the ground under his feet (base), and how he moves:
  //   walk: he walks back and forth, `range` units each way, once every `period` steps (60 steps = 1 second)
  //   jump: he jumps `height` units high, once every `every` steps, staying up for `air` steps
  // things: jars and wood that can be knocked over; stone blocks and a hill that stay put.
  // A jar's "row" is how many jars sit under it.
  //
  // Why the piles are so tall: the stone leaves the sling 175 units up, above David's head, and
  // climbs toward Goliath's head (about 295 units up), so a pile has to reach about as high as his
  // head to be in the way. Each pile is checked (tests/levels-test.mjs) to block a good share of
  // the throws that would hit Goliath with nothing in front of him, so a child has to throw higher
  // or knock it down first, while every level can still be won with one stone.

  const LEVELS = [
    // 1. Goliath alone: a warm-up.
    { goliath: { x: 680, base: 0 }, things: [] },

    // 2. A tall stack of jars in front of him: throw over it, or knock it down first.
    { goliath: { x: 760, base: 0 }, things: jarStack(650, 6, 0) },

    // 3. A stone wall that doesn't move, with jars on top.
    {
      goliath: { x: 770, base: 0 },
      things: [
        block(655, 0, 90, 230),
        jar(632, 0, -230), jar(678, 0, -230), jar(655, 1, -230),
      ],
    },

    // 4. Goliath on a low hill, behind a wooden stand with jars on it.
    {
      goliath: { x: 790, base: -100 },
      things: [
        hill(300, 940, 360, 880, 100),
        post(640, -100, 190), post(720, -100, 190),
        plank(680, -290, 110),
        jar(657, 0, -306), jar(703, 0, -306), jar(680, 1, -306),
      ],
    },

    // 5. A wooden table with jars under it and a pile of jars on top.
    {
      goliath: { x: 800, base: 0 },
      things: [
        post(610, 0, 150), post(720, 0, 150),
        plank(665, -150, 150),
        jar(642, 0), jar(688, 0), jar(642, 1), jar(688, 1),
      ].concat(jarPyramid(665, [2, 2, 1], -166)),
    },

    // 6. He walks back and forth, behind a big pile of jars.
    { goliath: { x: 740, base: 0, walk: { range: 60, period: 420 } }, things: jarPyramid(526, [3, 3, 2, 2, 1, 1], 0) },

    // 7. He jumps up and down, behind a stone wall with jars on it.
    {
      goliath: { x: 760, base: 0, jump: { height: 70, every: 150, air: 48 } },
      things: [block(650, 0, 80, 250), jar(650, 0, -250), jar(650, 1, -250)],
    },

    // 8. He walks behind a tall wooden gate with jars on it.
    {
      goliath: { x: 770, base: 0, walk: { range: 50, period: 420 } },
      things: [
        post(540, 0, 250), post(620, 0, 250),
        plank(580, -250, 110),
        jar(557, 0, -266), jar(603, 0, -266), jar(557, 1, -266), jar(603, 1, -266),
      ],
    },

    // 9. He jumps on the hill, behind a tower of jars.
    {
      goliath: { x: 810, base: -100, jump: { height: 60, every: 160, air: 46 } },
      things: [hill(300, 940, 360, 880, 100)].concat(jarTower(677, 5, -100)),
    },

    // 10. He walks and jumps, behind a tower of jars on a stone block.
    {
      goliath: {
        x: 770, base: 0,
        walk: { range: 45, period: 480 },
        jump: { height: 55, every: 170, air: 44 },
      },
      things: [block(590, 0, 100, 110)].concat(jarTower(590, 3, -110)),
    },
  ];

  // One stack of jars, `rows` high, at x.
  function jarStack(x, rows, base) {
    const out = [];
    for (let r = 0; r < rows; r++) out.push(jar(x, r, base));
    return out;
  }
  // Two columns of jars, `rows` high, side by side around x, with one more jar on top.
  function jarTower(x, rows, base) {
    const out = [];
    for (let r = 0; r < rows; r++) out.push(jar(x - JAR.w / 2, r, base), jar(x + JAR.w / 2, r, base));
    out.push(jar(x, rows, base));
    return out;
  }
  // A pile of jars around x: `counts` says how many jars in each row, from the bottom up.
  function jarPyramid(x, counts, base) {
    const out = [];
    counts.forEach(function (n, r) {
      const left = x - ((n - 1) * JAR.w) / 2;
      for (let i = 0; i < n; i++) out.push(jar(left + i * JAR.w, r, base));
    });
    return out;
  }
  function jar(x, row, base) {
    const b = base || 0;
    return { type: 'jar', x: x, y: b - JAR.h / 2 - row * JAR.h };
  }
  function post(x, base, height) {
    return { type: 'post', x: x, y: base - height / 2, w: 18, h: height };
  }
  function plank(x, top, width) {
    // "top" is the height the plank rests on; the plank is 16 units thick.
    return { type: 'plank', x: x, y: top - 8, w: width, h: 16 };
  }
  // A block of stone wall that stays put, standing on `base`.
  function block(x, base, width, height) {
    return { type: 'block', x: x, y: base - height / 2, w: width, h: height };
  }
  // A hill that stays put: its foot runs from x0 to x1 on the ground, its flat top from t0 to t1.
  function hill(x0, x1, t0, t1, height) {
    return { type: 'hill', points: [{ x: x0, y: 0 }, { x: t0, y: -height }, { x: t1, y: -height }, { x: x1, y: 0 }] };
  }

  // The balance point of a flat shape (its centroid), from its corners in order.
  function centroid(pts) {
    let a = 0, cx = 0, cy = 0;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[(i + 1) % pts.length];
      const cross = p.x * q.y - q.x * p.y;
      a += cross; cx += (p.x + q.x) * cross; cy += (p.y + q.y) * cross;
    }
    return { x: cx / (3 * a), y: cy / (3 * a) };
  }

  // Where Goliath is at a given step, relative to where he stands: dx (walking) and dy (jumping).
  function moveAt(g, step) {
    let dx = 0, dy = 0;
    if (g.walk) dx = g.walk.range * Math.sin((2 * Math.PI * step) / g.walk.period);
    if (g.jump) {
      const t = step % g.jump.every;
      if (t < g.jump.air) {
        const u = t / g.jump.air;
        dy = -g.jump.height * 4 * u * (1 - u); // up and down in a smooth arc
      }
    }
    return { dx: dx, dy: dy };
  }

  // ---- Building a level ----

  function create(levelIndex) {
    const level = LEVELS[levelIndex];
    const engine = Engine.create({
      gravity: { x: 0, y: GRAVITY_Y },
      positionIterations: 10, // more careful stacking, so jars stand still
      velocityIterations: 8,
    });
    const world = engine.world;

    const ground = Bodies.rectangle(1000, 150, 8000, 300, {
      isStatic: true, label: 'ground', friction: 0.9, restitution: 0.1,
    });
    Composite.add(world, ground);

    const things = level.things.map(function (t) {
      let body;
      if (t.type === 'jar') {
        body = Bodies.rectangle(t.x, t.y, JAR.w, JAR.h, {
          label: 'jar', chamfer: { radius: 8 }, density: DENSITY.jar, friction: 0.7,
          frictionStatic: 1, restitution: 0.05,
        });
      } else if (t.type === 'hill') {
        // Matter.js places a shape by its middle (its centroid), so work that out first.
        const c = centroid(t.points);
        body = Bodies.fromVertices(c.x, c.y, [t.points], {
          label: 'hill', isStatic: true, friction: 0.9,
        });
      } else if (t.type === 'block') {
        body = Bodies.rectangle(t.x, t.y, t.w, t.h, {
          label: 'block', isStatic: true, friction: 0.9, restitution: 0.2, chamfer: { radius: 6 },
        });
      } else {
        body = Bodies.rectangle(t.x, t.y, t.w, t.h, {
          label: t.type, density: DENSITY.wood, friction: 0.8, frictionStatic: 1, restitution: 0.05,
        });
      }
      body.collisionFilter.category = CATEGORY.things;
      Composite.add(world, body);
      return { type: t.type, w: t.w || JAR.w, h: t.h || JAR.h, body: body };
    });

    const g = level.goliath;
    // A Goliath who walks or jumps doesn't bump into jars and wood: they pass behind him (they're
    // drawn in front of him), so he never shoves one into a pile. A stone still bounces off his armor.
    const moving = !!(g.walk || g.jump);
    const goliathBody = Bodies.rectangle(g.x, g.base - GOLIATH.bodyH / 2, GOLIATH.bodyW, GOLIATH.bodyH, {
      isStatic: true, label: 'goliathBody', restitution: 0.4,
      collisionFilter: { category: CATEGORY.goliath, mask: moving ? ~CATEGORY.things : ~0 },
    });
    const goliathHead = Bodies.circle(g.x + GOLIATH.headDX, g.base + GOLIATH.headDY, GOLIATH.hitR, {
      isStatic: true, isSensor: true, label: 'goliathHead',
    });
    Composite.add(world, [goliathBody, goliathHead]);

    const state = {
      levelIndex: levelIndex,
      engine: engine,
      things: things,
      goliath: {
        x: g.x, base: g.base, walk: g.walk || null, jump: g.jump || null,
        dx: 0, dy: 0, body: goliathBody, head: goliathHead,
      },
      stone: null,
      stonesLeft: STONES_PER_ROUND,
      throws: 0,
      status: 'ready',   // 'ready' (a stone waits in the sling), 'flying', or 'won'
      stepCount: 0,
      wonStep: null,
      stoneSteps: 0,
      stillSteps: 0,
      frozen: false,     // true while the jars and wood are held still (see freeze below)
      calm: null,        // while things are slow: where they were when it began, and for how many steps
      events: [],        // what happened, for game.js to draw and play sounds: read and cleared each step
    };

    Events.on(engine, 'collisionStart', function (ev) {
      ev.pairs.forEach(function (pair) { onTouch(state, pair.bodyA, pair.bodyB); });
    });

    // Let the jars settle before the player sees them, then hold them still.
    for (let i = 0; i < 30; i++) Engine.update(engine, STEP_MS);
    freeze(state);
    state.events.length = 0;
    return state;
  }

  // Holding the jars still. In the physics library a tall pile slides apart very slowly, a few
  // units over half a minute, and after a hit a leftover pile can tremble in place for a long
  // time; a child staring at it while aiming would see both. So once, for a whole second, nothing
  // has moved faster than a tremble and nothing has ended up more than a few units from where it
  // was, and no stone is flying, the jars and wood are "put to sleep": they stay exactly where
  // they are. Every throw wakes them all first, so a stone always meets real, loose jars.
  // A falling jar speeds up past a tremble within a few steps, and a sliding one ends up too far
  // away, so neither is put to sleep. (The library's own sleeping isn't used: in a check it left
  // a jar asleep in mid-air after a hit.)
  const CALM_STEPS = 60;     // one second
  const TREMBLE = 0.5;       // units per step: slower than this may be only a tremble (a falling
                             // jar is faster within a few steps)
  const TREMBLE_TURN = 0.02; // turning per step, likewise
  const CALM_DRIFT = 3;      // units: over the second, nothing may end up farther than this
  const CALM_DRIFT_TURN = 0.05;
  const CALM_MAX_STEPS = 180; // after three seconds with nothing faster than a tremble, hold still anyway
                              // (after a big crash, pieces pressed into each other can creep apart
                              // slowly for a long time)

  function freeze(state) {
    state.things.forEach(function (t) { if (!t.body.isStatic) Sleeping.set(t.body, true); });
    state.frozen = true;
    state.calm = null;
  }
  function wake(state) {
    state.things.forEach(function (t) { if (t.body.isSleeping) Sleeping.set(t.body, false); });
    state.frozen = false;
    state.calm = null;
  }
  function loosePlaces(state) {
    return state.things.map(function (t) { return { x: t.body.position.x, y: t.body.position.y, a: t.body.angle }; });
  }
  // Called each step while no stone is flying.
  function holdStillWhenCalm(state) {
    const slow = state.things.every(function (t) {
      const b = t.body;
      return b.isStatic || (b.speed < TREMBLE && b.angularSpeed < TREMBLE_TURN);
    });
    if (!slow) { state.calm = null; return; }
    if (!state.calm) { state.calm = { from: loosePlaces(state), steps: 0, slowFor: 0 }; return; }
    state.calm.steps += 1;
    state.calm.slowFor += 1;
    if (state.calm.slowFor >= CALM_MAX_STEPS) { freeze(state); return; }
    if (state.calm.steps < CALM_STEPS) return;
    const from = state.calm.from;
    const now = loosePlaces(state);
    const stayed = now.every(function (p, i) {
      return Math.hypot(p.x - from[i].x, p.y - from[i].y) <= CALM_DRIFT && Math.abs(p.a - from[i].a) <= CALM_DRIFT_TURN;
    });
    if (stayed) { freeze(state); return; }
    state.calm.from = now; // still sliding: watch for another second
    state.calm.steps = 0;
  }

  // Two things touched. Only some touches matter.
  function onTouch(state, a, b) {
    let stone = null, other = null;
    if (a.label === 'stone') { stone = a; other = b; } else if (b.label === 'stone') { stone = b; other = a; }

    if (stone) {
      const speed = Math.hypot(stone.velocity.x, stone.velocity.y);
      if (other.label === 'goliathHead') {
        if (state.status === 'flying') win(state);
      } else if (other.label === 'goliathBody') {
        if (state.status === 'flying') state.events.push({ type: 'armor', x: stone.position.x, y: stone.position.y });
      } else if (other.label === 'jar' || other.label === 'plank' || other.label === 'post') {
        state.events.push({ type: 'knock', strength: speed, wood: other.label !== 'jar' });
      } else if (other.label === 'block') {
        state.events.push({ type: 'knock', strength: speed * 0.8, wood: true });
      } else if (other.label === 'ground' || other.label === 'hill') {
        if (speed > 2) state.events.push({ type: 'land', strength: speed });
        // Once the stone has come down, it rolls to a stop quickly (a round body in the physics
        // library would otherwise roll on and on, and the next stone would wait), and it no
        // longer bumps Goliath's legs, so a Goliath who walks can't keep pushing it along.
        stone.frictionAir = 0.04;
        stone.collisionFilter.mask = ~CATEGORY.goliath;
      }
      return;
    }
    // Jars bumping each other or the ground: a softer knock, only when they hit hard enough.
    const moving = Math.max(a.speed || 0, b.speed || 0);
    if ((a.label === 'jar' || b.label === 'jar') && moving > 2.5) {
      state.events.push({ type: 'knock', strength: moving * 0.6, wood: false });
    }
  }

  function win(state) {
    state.status = 'won';
    state.wonStep = state.stepCount;
    state.wonDy = state.goliath.dy; // if he was in the air, he drops to the ground first
    // Take Goliath out of the physics, so the stone and the jars don't bump into him as he falls.
    Composite.remove(state.engine.world, [state.goliath.body, state.goliath.head]);
    state.events.push({ type: 'won' });
  }

  // ---- Throwing ----

  // Throw the next stone at velocity (vx, vy), in units per step. Returns false if it can't throw now.
  function launch(state, vx, vy) {
    if (state.status !== 'ready' || state.stonesLeft <= 0) return false;
    const stone = Bodies.circle(LAUNCH.x, LAUNCH.y, STONE_R, {
      label: 'stone', density: DENSITY.stone, restitution: 0.35, friction: 0.4, frictionAir: 0,
    });
    wake(state);
    Composite.add(state.engine.world, stone);
    Body.setVelocity(stone, { x: vx, y: vy });
    state.stone = stone;
    state.stonesLeft -= 1;
    state.throws += 1;
    state.status = 'flying';
    state.stoneSteps = 0;
    state.stillSteps = 0;
    state.events.push({ type: 'throw' });
    return true;
  }

  // Move the world one step forward.
  function step(state) {
    // Goliath walks or jumps (until he's hit). He's moved before the physics step, so a stone
    // meets him where he's drawn.
    const g = state.goliath;
    if (state.status !== 'won' && (g.walk || g.jump)) {
      const m = moveAt(g, state.stepCount + 1);
      const wasInAir = g.dy < -1;
      g.dx = m.dx; g.dy = m.dy;
      Body.setPosition(g.body, { x: g.x + g.dx, y: g.base - GOLIATH.bodyH / 2 + g.dy });
      Body.setPosition(g.head, { x: g.x + GOLIATH.headDX + g.dx, y: g.base + GOLIATH.headDY + g.dy });
      if (wasInAir && g.dy === 0) state.events.push({ type: 'landed' });
    }

    Engine.update(state.engine, STEP_MS);
    state.stepCount += 1;

    // With no stone flying, hold the jars still once they have stopped moving for a second.
    if (!state.stone && !state.frozen) holdStillWhenCalm(state);

    const stone = state.stone;
    if (!stone) return;
    state.stoneSteps += 1;
    const speed = Math.hypot(stone.velocity.x, stone.velocity.y);
    state.stillSteps = speed < 0.25 ? state.stillSteps + 1 : 0;
    const gone = stone.position.x > 2400 || stone.position.x < -800 || stone.position.y > 400;
    if (gone || state.stillSteps > 20 || state.stoneSteps > 420) {
      Composite.remove(state.engine.world, stone);
      state.stone = null;
      if (state.status === 'flying') {
        state.status = 'ready';
        state.events.push({ type: 'stoneDone' });
        if (state.stonesLeft === 0) {
          // No "you lose" screen for young kids: five more stones, and keep going.
          state.stonesLeft = STONES_PER_ROUND;
          state.events.push({ type: 'refill' });
        }
      }
    }
  }

  // Where a stone thrown at (vx, vy) will be for the next n steps. Uses the same sums as
  // Matter.js, so the dotted line matches the real flight. Given a level's state, the dots stop
  // where the stone would first hit something solid (a jar, wood, stone, the hill or the ground),
  // so a child can see when a pile is in the way. They go on through Goliath's head.
  function predict(vx, vy, n, state) {
    const points = [];
    const solid = state
      ? Composite.allBodies(state.engine.world).filter(function (b) {
        return !b.isSensor && b.label !== 'stone' && b.label !== 'goliathBody';
      })
      : null;
    let x = LAUNCH.x, y = LAUNCH.y, ux = vx, uy = vy;
    for (let i = 0; i < n; i++) {
      uy += GRAVITY_PER_STEP;
      x += ux; y += uy;
      if (solid && Query.point(solid, { x: x, y: y }).length) break;
      points.push({ x: x, y: y });
    }
    return points;
  }

  // How far Goliath has fallen: 0 standing, 1 flat on the ground.
  function fallAmount(state) {
    if (state.wonStep === null) return 0;
    const t = (state.stepCount - state.wonStep - 8) / FALL_STEPS; // a short pause first, when he's dizzy
    if (t <= 0) return 0;
    return t >= 1 ? 1 : t * t; // speeds up as he falls, like a real fall
  }

  // Where to draw Goliath now: his feet (x, y), how far he has fallen, and whether he's walking.
  function goliathPose(state) {
    const g = state.goliath;
    let dy = g.dy;
    if (state.status === 'won') {
      const t = Math.min(1, (state.stepCount - state.wonStep) / 8);
      dy = state.wonDy * (1 - t) * (1 - t); // drops to the ground during the dizzy pause
    }
    return {
      x: g.x + g.dx,
      y: g.base + dy,
      ground: g.base,
      fall: fallAmount(state),
      walking: !!g.walk && state.status !== 'won',
    };
  }

  return {
    STEP_MS: STEP_MS, STONES_PER_ROUND: STONES_PER_ROUND, MAX_SPEED: MAX_SPEED,
    DAVID_X: DAVID_X, LAUNCH: LAUNCH, STONE_R: STONE_R, JAR: JAR, GOLIATH: GOLIATH,
    FALL_STEPS: FALL_STEPS, LEVELS: LEVELS,
    create: create, launch: launch, step: step, predict: predict,
    fallAmount: fallAmount, goliathPose: goliathPose,
  };
});
