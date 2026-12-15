// sim.js: the game's world, without any drawing.
// It holds the five levels, builds each one in the physics library (Matter.js, in vendor/),
// throws a stone, and decides what counts as a hit. game.js draws it and reads the finger.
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

  const { Engine, Bodies, Body, Composite, Events } = Matter;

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

  // Goliath's shape, from the point between his feet. The drawing in game.js uses the same numbers.
  const GOLIATH = {
    bodyW: 120, bodyH: 260,       // his armor: a stone that hits here bounces off
    headDX: -6, headDY: -295,     // the middle of his head
    headR: 44,                    // his head as drawn
    hitR: 64,                     // a hit anywhere in this bigger circle counts (generous, for young kids)
  };

  // ---- The levels ----
  // goliath: where he stands (x) and the height of the ground under his feet (base).
  // things: jars, wooden planks and posts that can be knocked over, and a hill that stays put.
  // A jar's "row" is how many jars sit under it.

  const LEVELS = [
    { goliath: { x: 680, base: 0 }, things: [] },
    {
      goliath: { x: 720, base: 0 },
      things: [jar(570, 0), jar(570, 1), jar(620, 0)],
    },
    {
      goliath: { x: 760, base: 0 },
      things: [
        jar(560, 0), jar(608, 0), jar(656, 0),
        jar(584, 1), jar(632, 1),
        jar(608, 2),
      ],
    },
    {
      // Goliath on a low hill. The hill is wide, so he has room to fall on it.
      goliath: { x: 780, base: -100 },
      things: [
        hill(300, 940, 360, 880, 100),
        jar(540, 0, -100), jar(588, 0, -100), jar(564, 1, -100),
      ],
    },
    {
      goliath: { x: 790, base: 0 },
      things: [
        post(585, 0, 120), post(695, 0, 120),
        plank(640, -120, 170),
        jar(615, 0, -136), jar(665, 0, -136),
        jar(640, 1, -136),
      ],
    },
  ];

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
          label: 'jar', chamfer: { radius: 8 }, density: 0.0015, friction: 0.7,
          frictionStatic: 1, restitution: 0.05,
        });
      } else if (t.type === 'hill') {
        // Matter.js places a shape by its middle (its centroid), so work that out first.
        const c = centroid(t.points);
        body = Bodies.fromVertices(c.x, c.y, [t.points], {
          label: 'hill', isStatic: true, friction: 0.9,
        });
      } else {
        body = Bodies.rectangle(t.x, t.y, t.w, t.h, {
          label: t.type, density: 0.002, friction: 0.8, frictionStatic: 1, restitution: 0.05,
        });
      }
      Composite.add(world, body);
      return { type: t.type, w: t.w || JAR.w, h: t.h || JAR.h, body: body };
    });

    const g = level.goliath;
    const goliathBody = Bodies.rectangle(g.x, g.base - GOLIATH.bodyH / 2, GOLIATH.bodyW, GOLIATH.bodyH, {
      isStatic: true, label: 'goliathBody', restitution: 0.4,
    });
    const goliathHead = Bodies.circle(g.x + GOLIATH.headDX, g.base + GOLIATH.headDY, GOLIATH.hitR, {
      isStatic: true, isSensor: true, label: 'goliathHead',
    });
    Composite.add(world, [goliathBody, goliathHead]);

    const state = {
      levelIndex: levelIndex,
      engine: engine,
      things: things,
      goliath: { x: g.x, base: g.base, body: goliathBody, head: goliathHead },
      stone: null,
      stonesLeft: STONES_PER_ROUND,
      throws: 0,
      status: 'ready',   // 'ready' (a stone waits in the sling), 'flying', or 'won'
      stepCount: 0,
      wonStep: null,
      stoneSteps: 0,
      stillSteps: 0,
      events: [],        // what happened, for game.js to draw and play sounds: read and cleared each step
    };

    Events.on(engine, 'collisionStart', function (ev) {
      ev.pairs.forEach(function (pair) { onTouch(state, pair.bodyA, pair.bodyB); });
    });

    // Let the jars settle on the ground before the player sees them.
    for (let i = 0; i < 30; i++) Engine.update(engine, STEP_MS);
    state.events.length = 0;
    return state;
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
      } else if (other.label === 'ground' || other.label === 'hill') {
        if (speed > 2) state.events.push({ type: 'land', strength: speed });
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
    // Take Goliath out of the physics, so the stone and the jars don't bump into him as he falls.
    Composite.remove(state.engine.world, [state.goliath.body, state.goliath.head]);
    state.events.push({ type: 'won' });
  }

  // ---- Throwing ----

  // Throw the next stone at velocity (vx, vy), in units per step. Returns false if it can't throw now.
  function launch(state, vx, vy) {
    if (state.status !== 'ready' || state.stonesLeft <= 0) return false;
    const stone = Bodies.circle(LAUNCH.x, LAUNCH.y, STONE_R, {
      label: 'stone', density: 0.01, restitution: 0.35, friction: 0.4, frictionAir: 0,
    });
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
    Engine.update(state.engine, STEP_MS);
    state.stepCount += 1;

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

  // Where a stone thrown at (vx, vy) will be for the next n steps, if it hits nothing.
  // Uses the same sums as Matter.js, so the dotted line matches the real flight.
  function predict(vx, vy, n) {
    const points = [];
    let x = LAUNCH.x, y = LAUNCH.y, ux = vx, uy = vy;
    for (let i = 0; i < n; i++) {
      uy += GRAVITY_PER_STEP;
      x += ux; y += uy;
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

  return {
    STEP_MS: STEP_MS, STONES_PER_ROUND: STONES_PER_ROUND, MAX_SPEED: MAX_SPEED,
    DAVID_X: DAVID_X, LAUNCH: LAUNCH, STONE_R: STONE_R, JAR: JAR, GOLIATH: GOLIATH,
    FALL_STEPS: FALL_STEPS, LEVELS: LEVELS,
    create: create, launch: launch, step: step, predict: predict, fallAmount: fallAmount,
  };
});
