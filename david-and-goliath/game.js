// game.js: draws the game, reads the finger, plays the sounds, and moves between the screens.
// The world itself (levels, physics, what counts as a hit) is in sim.js.
//
// How it plays: put a finger anywhere, pull back, and let go. The stone flies the opposite way,
// like a sling, and dots show where it will go. Hit Goliath on the head and he falls on his face
// (1 Samuel 17:49). Five stones a round; after five misses there are five more.
//
// Screens use the address's # part, so the phone's Back button works:
//   no #        the first screen
//   #level-3    playing level 3 (moving to the next level replaces the address, so Back goes to the start)

(function () {
  'use strict';

  const Sim = window.Sim;
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const $ = (id) => document.getElementById(id);
  const screens = { start: $('start'), done: $('done'), end: $('end') };
  const hud = $('hud');
  const toastEl = $('toast');

  // ---- Colors ----
  const C = {
    skyTop: '#A9DCF0', skyLow: '#F7ECD6', sun: '#FFF1BF',
    farHill: '#CFDDB6', nearHill: '#B6CB97', tent: '#EFE3CB', tentDark: '#D2C2A2',
    grass: '#8DB25E', sand: '#E3C893', sandDeep: '#D2B077', brook: '#79C2DF', brookLight: '#BFE6F3',
    pebble: '#A9A39A', stone: '#8E8A85', stoneLight: '#C9C5BF',
    clay: '#C8703F', clayDark: '#9E5229', clayLight: '#E39A63',
    wood: '#B7834A', woodDark: '#7E5428', earth: '#C9A66B', earthDark: '#A88650',
    rock: '#B3ACA1', rockDark: '#857E74', rockLight: '#D3CDC3',
    skin: '#C98E62', skinDark: '#A8704A', hair: '#3B2A1E', tunic: '#E39B3B', tunicDark: '#B8752A',
    belt: '#7A4E26', bag: '#8A5A2B', strap: '#6B4423',
    gSkin: '#D29A6C', bronze: '#C08B3E', bronzeDark: '#8A5F24', bronzeLight: '#E2B567',
    cloth: '#8E3B2E', beard: '#4A3022', plume: '#B83A2E', spear: '#7A5230', iron: '#8B9096',
    ink: '#2B2420', cream: '#FFF8EC', dot: 'rgba(255,255,255,0.95)', dotEdge: 'rgba(43,36,32,0.35)',
  };

  // ---- The camera: which part of the world fits on the screen ----
  // This box always shows, whatever the phone's shape. Extra room becomes sky above and sand below.
  const BOX = { x0: 88, x1: 880, y0: -500, y1: 70 }; // from just behind David to just past Goliath's spear
  const TOP_ROOM = 64; // room at the top of the screen for the stones and the buttons
  const view = { w: 0, h: 0, dpr: 1, scale: 1, ox: 0, oy: 0 };

  function layout() {
    view.w = window.innerWidth;
    view.h = window.innerHeight;
    view.dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(view.w * view.dpr);
    canvas.height = Math.round(view.h * view.dpr);
    const bw = BOX.x1 - BOX.x0, bh = BOX.y1 - BOX.y0;
    const room = view.h - TOP_ROOM;
    view.scale = Math.min(view.w / bw, room / bh);
    view.ox = (view.w - bw * view.scale) / 2 - BOX.x0 * view.scale;
    const extra = room - bh * view.scale;
    view.oy = TOP_ROOM + extra * 0.65 - BOX.y0 * view.scale; // where the ground (y = 0) sits on the screen
  }
  const toScreen = (x, y) => ({ x: x * view.scale + view.ox, y: y * view.scale + view.oy });

  // ---- Sound: made in the browser (Web Audio), no sound files ----
  const Sound = {
    ctx: null, noise: null, on: true, lastKnock: 0,
    unlock() {
      if (!this.on) return;
      if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      const len = this.ctx.sampleRate;
      this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    },
    ready() { return this.on && this.ctx && this.ctx.state === 'running'; },
    gain(peak, attack, decay, at) {
      const g = this.ctx.createGain();
      const t = at || this.ctx.currentTime;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(peak, t + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
      g.connect(this.ctx.destination);
      return g;
    },
    noiseThrough(filterType, freq, q, out, length) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noise;
      const f = this.ctx.createBiquadFilter();
      f.type = filterType; f.frequency.value = freq; f.Q.value = q;
      src.connect(f); f.connect(out);
      src.start(); src.stop(this.ctx.currentTime + length);
      return f;
    },
    tone(type, f0, f1, out, length, at) {
      const o = this.ctx.createOscillator();
      const t = at || this.ctx.currentTime;
      o.type = type;
      o.frequency.setValueAtTime(f0, t);
      if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + length);
      o.connect(out); o.start(t); o.stop(t + length + 0.05);
    },
    whoosh(power) {
      if (!this.ready()) return;
      const g = this.gain(0.22 * (0.4 + power), 0.04, 0.35);
      const f = this.noiseThrough('bandpass', 500, 1.2, g, 0.45);
      f.frequency.exponentialRampToValueAtTime(1800, this.ctx.currentTime + 0.3);
    },
    knock(strength, wood) {
      if (!this.ready()) return;
      const now = performance.now();
      if (now - this.lastKnock < 70) return;
      this.lastKnock = now;
      const v = Math.min(1, strength / 9);
      if (v < 0.12) return;
      const g = this.gain(0.35 * v, 0.003, 0.09);
      this.noiseThrough('bandpass', wood ? 700 : 1500, 4, g, 0.12);
      this.tone('sine', wood ? 260 : 520, wood ? 200 : 420, this.gain(0.2 * v, 0.003, 0.08), 0.1);
    },
    clang() {
      if (!this.ready()) return;
      this.tone('triangle', 540, 530, this.gain(0.14, 0.005, 0.6), 0.6);
      this.tone('triangle', 810, 800, this.gain(0.08, 0.005, 0.45), 0.45);
    },
    bonk() {
      if (!this.ready()) return;
      this.tone('sine', 420, 140, this.gain(0.45, 0.005, 0.2), 0.2);
    },
    thud() {
      if (!this.ready()) return;
      this.tone('sine', 95, 40, this.gain(0.7, 0.005, 0.45), 0.45);
      this.noiseThrough('lowpass', 300, 0.7, this.gain(0.4, 0.005, 0.3), 0.35);
    },
    cheer() {
      if (!this.ready()) return;
      const t = this.ctx.currentTime;
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        this.tone('triangle', f, f, this.gain(0.16, 0.01, 0.35, t + i * 0.12), 0.4, t + i * 0.12);
      });
    },
    stomp() {
      if (!this.ready()) return;
      this.tone('sine', 120, 60, this.gain(0.22, 0.005, 0.18), 0.2);
    },
    pop() {
      if (!this.ready()) return;
      this.tone('sine', 520, 880, this.gain(0.2, 0.005, 0.12), 0.12);
    },
  };

  const SOUND_KEY = 'david-and-goliath-sound';
  try { Sound.on = localStorage.getItem(SOUND_KEY) !== 'off'; } catch (e) { /* private mode: sound stays on */ }

  function showSoundButton() {
    const b = $('sound');
    b.setAttribute('aria-pressed', String(Sound.on));
    b.setAttribute('aria-label', Sound.on ? 'Sound is on. Tap to turn it off' : 'Sound is off. Tap to turn it on');
  }

  // ---- What's happening now ----
  let game = null;          // the level being played (from Sim.create)
  let playing = false;      // false on the first screen
  let aim = null;           // the finger, while it pulls back
  let acc = 0;              // time waiting to become physics steps
  let last = performance.now();
  let clock = 0;            // milliseconds since the page opened, for small animations
  let shownScreen = null;
  let armorHits = 0;        // stones that bounced off Goliath's armor in this level
  let thudDone = false;
  let hintUntil = 0;        // show the pulling hand until this time (or always, before the first throw of level 1)
  let lastThrowStep = -100;
  const trail = [];
  const particles = [];
  const floaters = [];
  let shake = 0;

  // ---- Moving between screens ----

  function route() {
    const m = /^#level-(\d+)$/.exec(window.location.hash);
    const n = m ? parseInt(m[1], 10) : 0;
    if (n >= 1 && n <= Sim.LEVELS.length) {
      startLevel(n - 1);
    } else {
      // The first screen, with level 1 waiting behind it
      game = Sim.create(0);
      playing = false;
      hud.hidden = true;
      show('start');
    }
  }

  function startLevel(i) {
    game = Sim.create(i);
    playing = true;
    aim = null;
    armorHits = 0;
    thudDone = false;
    hintUntil = 0;
    lastThrowStep = -100;
    trail.length = 0; particles.length = 0; floaters.length = 0;
    hud.hidden = false;
    show(null);
  }

  function show(name) {
    shownScreen = name;
    Object.keys(screens).forEach((k) => { screens[k].hidden = k !== name; });
    if (name && name !== 'start') {
      const button = screens[name].querySelector('button');
      if (button) button.focus({ preventScroll: true });
    }
  }

  $('play').addEventListener('click', () => {
    Sound.unlock();
    window.location.hash = 'level-1'; // a new entry, so Back returns to this screen
  });
  $('next').addEventListener('click', () => {
    Sound.unlock();
    history.replaceState(null, '', '#level-' + (game.levelIndex + 2));
    route();
  });
  $('again').addEventListener('click', () => {
    Sound.unlock();
    history.replaceState(null, '', '#level-1');
    route();
  });
  $('restart').addEventListener('click', () => {
    Sound.unlock();
    if (playing) startLevel(game.levelIndex);
  });
  $('sound').addEventListener('click', () => {
    Sound.on = !Sound.on;
    try { localStorage.setItem(SOUND_KEY, Sound.on ? 'on' : 'off'); } catch (e) { /* not saved */ }
    if (Sound.on) Sound.unlock();
    showSoundButton();
  });
  window.addEventListener('hashchange', route);

  let toastTimer = 0;
  function toast(text) {
    toastEl.textContent = text;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 1600);
  }

  // ---- The finger ----

  function fullPull() {
    return Math.max(90, Math.min(240, 0.3 * Math.min(view.w, view.h)));
  }

  // From the finger's pull to the stone's speed. Pull left and down to throw right and up.
  function aimVelocity(a) {
    const dx = a.x0 - a.x, dy = a.y0 - a.y;
    const len = Math.hypot(dx, dy);
    const power = Math.min(1, len / fullPull());
    let angle = Math.atan2(-dy, dx); // 0 = straight right, up is positive
    const lo = (-15 * Math.PI) / 180, hi = (85 * Math.PI) / 180;
    if (angle < lo || angle > hi) angle = Math.abs(angle - lo) < Math.abs(angle - hi) ? lo : hi;
    const v = power * Sim.MAX_SPEED;
    return { x: Math.cos(angle) * v, y: -Math.sin(angle) * v, power: power };
  }

  canvas.addEventListener('pointerdown', (e) => {
    Sound.unlock();
    if (!playing || !game || game.status !== 'ready' || aim) return;
    aim = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY };
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* fine without it */ }
    e.preventDefault();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!aim || e.pointerId !== aim.id) return;
    aim.x = e.clientX; aim.y = e.clientY;
  });
  canvas.addEventListener('pointerup', (e) => {
    if (!aim || e.pointerId !== aim.id) return;
    aim.x = e.clientX; aim.y = e.clientY;
    const v = aimVelocity(aim);
    aim = null;
    if (v.power < 0.12) {
      hintUntil = clock + 5000; // a tap, not a pull: show how again
      return;
    }
    if (Sim.launch(game, v.x, v.y)) {
      lastThrowStep = game.stepCount;
      trail.length = 0;
      hintUntil = 0;
      Sound.whoosh(v.power);
    }
  });
  canvas.addEventListener('pointercancel', () => { aim = null; });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  // ---- What happened in the world ----

  function handleEvents() {
    const events = game.events.splice(0);
    events.forEach((ev) => {
      if (ev.type === 'knock') Sound.knock(ev.strength, ev.wood);
      else if (ev.type === 'land') Sound.knock(ev.strength * 0.5, true);
      else if (ev.type === 'armor') {
        Sound.clang();
        armorHits += 1;
        if (armorHits <= 2) {
          const p = Sim.goliathPose(game);
          floaters.push({ text: 'Aim for his head', x: p.x, y: p.ground - 400, born: clock });
        }
      } else if (ev.type === 'won') {
        Sound.bonk();
      } else if (ev.type === 'landed') {
        Sound.stomp();
        puff();
      } else if (ev.type === 'refill') {
        Sound.pop();
        toast('Five more stones');
      }
    });

    if (game.status === 'won') {
      const since = game.stepCount - game.wonStep;
      if (!thudDone && Sim.fallAmount(game) >= 1) {
        thudDone = true;
        Sound.thud();
        shake = 10;
        try { if (navigator.vibrate) navigator.vibrate(40); } catch (e) { /* no buzz */ }
        dust();
        setTimeout(() => Sound.cheer(), 250);
      }
      if (since === 8 + Sim.FALL_STEPS + 70 && shownScreen === null) {
        show(game.levelIndex === Sim.LEVELS.length - 1 ? 'end' : 'done');
      }
    }
  }

  // A cloud of dust where Goliath falls
  function dust() {
    const p = Sim.goliathPose(game);
    for (let i = 0; i < 18; i++) {
      const along = -60 - Math.random() * 380;
      particles.push({
        x: p.x + along, y: p.ground - 4, vx: (Math.random() - 0.5) * 3, vy: -1 - Math.random() * 2.5,
        r: 14 + Math.random() * 18, life: 0, max: 700 + Math.random() * 500,
      });
    }
  }
  // A little puff at his feet when he lands from a jump
  function puff() {
    const p = Sim.goliathPose(game);
    for (let i = 0; i < 6; i++) {
      const side = i % 2 ? 1 : -1;
      particles.push({
        x: p.x + side * (30 + Math.random() * 30), y: p.ground - 4,
        vx: side * (1 + Math.random() * 1.5), vy: -0.5 - Math.random(),
        r: 8 + Math.random() * 8, life: 0, max: 400 + Math.random() * 300,
      });
    }
  }

  // ---- The loop: move the world in fixed steps, then draw ----

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(100, now - last);
    last = now;
    clock += dt;

    if (playing && game) {
      acc += dt;
      let n = 0;
      while (acc >= Sim.STEP_MS && n < 6) {
        Sim.step(game);
        if (game.stone) {
          trail.push({ x: game.stone.position.x, y: game.stone.position.y });
          if (trail.length > 12) trail.shift();
        } else if (trail.length) {
          trail.shift();
        }
        handleEvents();
        acc -= Sim.STEP_MS;
        n++;
      }
      if (n === 6) acc = 0;
    }

    particles.forEach((p) => { p.life += dt; p.x += p.vx * dt * 0.06; p.y += p.vy * dt * 0.06; p.vy *= 0.98; });
    for (let i = particles.length - 1; i >= 0; i--) if (particles[i].life > particles[i].max) particles.splice(i, 1);
    for (let i = floaters.length - 1; i >= 0; i--) if (clock - floaters[i].born > 1900) floaters.splice(i, 1);
    shake *= Math.pow(0.85, dt / 16.7);
    if (shake < 0.3) shake = 0;

    draw();
  }

  // ---- Drawing ----

  function draw() {
    const v = view;
    ctx.setTransform(v.dpr, 0, 0, v.dpr, 0, 0);
    drawSky();

    const sx = shake ? (Math.random() - 0.5) * shake : 0;
    const sy = shake ? (Math.random() - 0.5) * shake : 0;
    ctx.setTransform(v.dpr * v.scale, 0, 0, v.dpr * v.scale, v.dpr * (v.ox + sx), v.dpr * (v.oy + sy));

    // What part of the world is on the screen
    const wx0 = (0 - v.ox) / v.scale - 40, wx1 = (v.w - v.ox) / v.scale + 40;
    const wy1 = (v.h - v.oy) / v.scale + 40;

    drawHills(wx0, wx1);
    drawGround(wx0, wx1, wy1);
    if (!game) return;

    game.things.forEach((t) => { if (t.type === 'hill') drawHill(t.body); });
    drawGoliath();
    game.things.forEach((t) => { if (t.type !== 'hill') drawThing(t); });
    drawDavid();
    drawStone();
    drawAim();
    drawParticles();
    drawFloaters();

    ctx.setTransform(v.dpr, 0, 0, v.dpr, 0, 0);
    if (playing) { drawStonesLeft(); drawLevelDots(); drawHint(); }
  }

  function drawSky() {
    const groundY = view.oy;
    const g = ctx.createLinearGradient(0, 0, 0, Math.max(1, groundY));
    g.addColorStop(0, C.skyTop);
    g.addColorStop(1, C.skyLow);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, view.w, view.h);
    // A soft sun, high on the right
    const s = toScreen(820, -470);
    ctx.fillStyle = C.sun;
    ctx.globalAlpha = 0.9;
    circle(Math.min(s.x, view.w - 40), Math.max(TOP_ROOM + 30, s.y), 34 * Math.max(0.6, view.scale));
    ctx.globalAlpha = 1;
  }

  // Two rows of hills, the same shape every time (no randomness), with small tents on the far row.
  function hillHeight(x, row) {
    return row === 0
      ? 150 + 45 * Math.sin(x / 260) + 25 * Math.sin(x / 97 + 1)
      : 70 + 28 * Math.sin(x / 180 + 2) + 14 * Math.sin(x / 61);
  }
  function drawHills(wx0, wx1) {
    [0, 1].forEach((row) => {
      ctx.fillStyle = row === 0 ? C.farHill : C.nearHill;
      ctx.beginPath();
      ctx.moveTo(wx0, 10);
      for (let x = wx0; x <= wx1; x += 20) ctx.lineTo(x, -hillHeight(x, row));
      ctx.lineTo(wx1, 10);
      ctx.closePath();
      ctx.fill();
      if (row === 0) {
        // Israel's camp on the left hills, the Philistines' on the right (1 Samuel 17:3)
        [-160, -100, 60, 105, 935, 990, 1060].forEach((tx) => drawTent(tx, -hillHeight(tx, 0) + 4));
      }
    });
  }
  function drawTent(x, y) {
    ctx.fillStyle = C.tent;
    ctx.beginPath(); ctx.moveTo(x - 22, y); ctx.lineTo(x, y - 26); ctx.lineTo(x + 22, y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = C.tentDark;
    ctx.beginPath(); ctx.moveTo(x - 4, y); ctx.lineTo(x, y - 12); ctx.lineTo(x + 4, y); ctx.closePath(); ctx.fill();
  }

  function drawGround(wx0, wx1, wy1) {
    const g = ctx.createLinearGradient(0, 0, 0, wy1);
    g.addColorStop(0, C.sand);
    g.addColorStop(1, C.sandDeep);
    ctx.fillStyle = g;
    ctx.fillRect(wx0, 0, wx1 - wx0, wy1);
    ctx.fillStyle = C.grass;
    ctx.fillRect(wx0, -3, wx1 - wx0, 9);
    // The brook David took his stones from (1 Samuel 17:40)
    ctx.fillStyle = C.brook;
    ellipse(330, 30, 120, 13);
    ctx.fillStyle = C.brookLight;
    ellipse(310, 27, 60, 4);
    ctx.fillStyle = C.pebble;
    [[205, 30, 6], [222, 40, 4], [455, 34, 5], [470, 26, 4], [440, 44, 3]].forEach((p) => circle(p[0], p[1], p[2]));
    // Tufts of grass
    ctx.strokeStyle = C.grass;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (let x = Math.floor(wx0 / 90) * 90; x < wx1; x += 90) {
      const tx = x + 30 * Math.sin(x);
      ctx.beginPath();
      ctx.moveTo(tx - 6, 2); ctx.lineTo(tx - 9, -10);
      ctx.moveTo(tx, 2); ctx.lineTo(tx, -13);
      ctx.moveTo(tx + 6, 2); ctx.lineTo(tx + 9, -10);
      ctx.stroke();
    }
  }

  function drawHill(body) {
    const vs = body.vertices;
    ctx.fillStyle = C.earth;
    ctx.beginPath();
    vs.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.closePath();
    ctx.fill();
    // Grass along the flat top
    const top = vs.filter((p) => p.y < body.position.y);
    if (top.length >= 2) {
      ctx.strokeStyle = C.grass;
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(top[0].x, top[0].y);
      top.slice(1).forEach((p) => ctx.lineTo(p.x, p.y));
      ctx.stroke();
    }
    ctx.fillStyle = C.earthDark;
    [[480, -40, 10], [700, -60, 8], [820, -30, 12], [560, -20, 6]].forEach((p) => circle(p[0], p[1], p[2]));
  }

  function drawThing(t) {
    const b = t.body;
    ctx.save();
    ctx.translate(b.position.x, b.position.y);
    ctx.rotate(b.angle);
    if (t.type === 'jar') drawJar();
    else if (t.type === 'block') drawBlock(t.w, t.h);
    else drawWood(t.w, t.h);
    ctx.restore();
  }

  // A round clay jar, 46 wide and 58 tall, drawn around its middle
  function drawJar() {
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = C.clayDark;
    ctx.fillStyle = C.clay;
    ctx.beginPath();
    ctx.moveTo(-9, -23);
    ctx.bezierCurveTo(-9, -15, -23, -13, -23, 4);
    ctx.bezierCurveTo(-23, 22, -12, 29, 0, 29);
    ctx.bezierCurveTo(12, 29, 23, 22, 23, 4);
    ctx.bezierCurveTo(23, -13, 9, -15, 9, -23);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = C.clayDark;
    roundRect(-13, -29, 26, 7, 3); ctx.fill();
    ctx.fillStyle = C.clayLight;
    ctx.fillRect(-21, 2, 42, 5);
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = '#FFFFFF';
    ellipse(-10, -4, 5, 9);
    ctx.globalAlpha = 1;
  }

  // A block of stone wall that doesn't move: rows of stones with a light top
  function drawBlock(w, h) {
    ctx.fillStyle = C.rock;
    ctx.strokeStyle = C.rockDark;
    ctx.lineWidth = 2.5;
    roundRect(-w / 2, -h / 2, w, h, 6);
    ctx.fill(); ctx.stroke();
    ctx.lineWidth = 2;
    ctx.beginPath();
    const rows = Math.max(1, Math.round(h / 38));
    const rowH = h / rows;
    for (let r = 1; r < rows; r++) {
      const y = -h / 2 + r * rowH;
      ctx.moveTo(-w / 2 + 3, y); ctx.lineTo(w / 2 - 3, y);
    }
    for (let r = 0; r < rows; r++) {
      const y0 = -h / 2 + r * rowH, x = r % 2 ? w / 6 : -w / 6;
      ctx.moveTo(x, y0 + 3); ctx.lineTo(x, y0 + rowH - 3);
    }
    ctx.stroke();
    ctx.fillStyle = C.rockLight;
    ctx.globalAlpha = 0.6;
    roundRect(-w / 2 + 5, -h / 2 + 4, w - 10, 6, 3); ctx.fill();
    ctx.globalAlpha = 1;
  }

  function drawWood(w, h) {
    ctx.fillStyle = C.wood;
    ctx.strokeStyle = C.woodDark;
    ctx.lineWidth = 2.5;
    roundRect(-w / 2, -h / 2, w, h, 3);
    ctx.fill(); ctx.stroke();
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    if (w > h) {
      ctx.moveTo(-w / 2 + 12, -2); ctx.lineTo(w / 2 - 30, -2);
      ctx.moveTo(-w / 2 + 40, 3); ctx.lineTo(w / 2 - 12, 3);
    } else {
      ctx.moveTo(-2, -h / 2 + 10); ctx.lineTo(-2, h / 2 - 24);
      ctx.moveTo(3, -h / 2 + 30); ctx.lineTo(3, h / 2 - 8);
    }
    ctx.stroke();
  }

  // ---- David ----
  // He stands at Sim.DAVID_X, facing right. While the finger pulls, his sling whirls over his head.

  function drawDavid() {
    const ready = game.status === 'ready';
    const throwing = game.stepCount - lastThrowStep < 14;
    ctx.save();
    ctx.translate(Sim.DAVID_X, 0);

    // Legs and sandals
    ctx.fillStyle = C.skin;
    ctx.fillRect(-13, -42, 10, 40);
    ctx.fillRect(4, -42, 10, 40);
    ctx.fillStyle = C.belt;
    roundRect(-16, -6, 15, 6, 2); ctx.fill();
    roundRect(2, -6, 16, 6, 2); ctx.fill();

    // Tunic and belt
    ctx.fillStyle = C.tunic;
    ctx.beginPath();
    ctx.moveTo(-19, -98); ctx.lineTo(19, -98); ctx.lineTo(27, -36); ctx.lineTo(-27, -36); ctx.closePath();
    ctx.fill();
    ctx.fillStyle = C.tunicDark;
    ctx.fillRect(-24, -44, 48, 6);
    ctx.fillStyle = C.belt;
    ctx.fillRect(-22, -70, 44, 6);
    // The shepherd's bag at his side, where the stones are
    ctx.fillStyle = C.bag;
    roundRect(-30, -68, 17, 21, 6); ctx.fill();
    ctx.strokeStyle = C.bag; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-22, -68); ctx.lineTo(14, -97); ctx.stroke();

    // Head and hair
    ctx.fillStyle = C.skin;
    ctx.fillRect(-5, -104, 10, 8);
    circle(0, -116, 19);
    ctx.fillStyle = C.hair;
    ctx.beginPath(); ctx.arc(-2, -119, 19, Math.PI * 0.95, Math.PI * 2.02); ctx.fill();
    [[-15, -128], [-7, -134], [3, -135], [12, -130], [-18, -118]].forEach((p) => circle(p[0], p[1], 7));
    // Face (he looks toward Goliath)
    ctx.fillStyle = C.ink;
    circle(9, -117, 2.4);
    ctx.strokeStyle = C.ink; ctx.lineWidth = 2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(9, -110, 5, 0.2, 1.3); ctx.stroke();
    ctx.fillStyle = 'rgba(214, 110, 90, 0.35)';
    circle(4, -110, 4);

    // Arm and sling
    const shoulder = { x: 8, y: -92 };
    let hand;
    ctx.strokeStyle = C.skin; ctx.lineWidth = 9; ctx.lineCap = 'round';
    if (aim && ready) {
      hand = { x: 18, y: -150 };
    } else if (throwing) {
      hand = { x: 38, y: -126 };
    } else {
      hand = { x: 20, y: -62 };
    }
    ctx.beginPath(); ctx.moveTo(shoulder.x, shoulder.y); ctx.lineTo(hand.x, hand.y); ctx.stroke();
    ctx.fillStyle = C.skin; circle(hand.x, hand.y, 6);

    // The sling: two cords and a little pouch
    let pouch;
    if (aim && ready) {
      const v = aimVelocity(aim);
      const spin = clock * (0.012 + 0.03 * v.power);
      pouch = { x: hand.x + Math.cos(spin) * 34, y: hand.y - 8 + Math.sin(spin) * 12 };
    } else if (throwing) {
      pouch = { x: hand.x - 30, y: hand.y - 22 };
    } else {
      pouch = { x: hand.x + 3, y: hand.y + 30 };
    }
    ctx.strokeStyle = C.strap; ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(hand.x, hand.y); ctx.lineTo(pouch.x - 4, pouch.y);
    ctx.moveTo(hand.x, hand.y); ctx.lineTo(pouch.x + 4, pouch.y);
    ctx.stroke();
    ctx.fillStyle = C.strap;
    ellipse(pouch.x, pouch.y + 2, 8, 5);
    if (ready && playing) {
      ctx.fillStyle = C.stone;
      circle(pouch.x, pouch.y - 1, 6);
    }
    ctx.restore();
  }

  // ---- Goliath ----
  // Drawn from the point between his feet, facing left toward David. When hit, he wobbles,
  // drops his spear, and falls forward onto his face (1 Samuel 17:49).
  // On some levels he walks back and forth or jumps: Sim.goliathPose says where he is now.

  function drawGoliath() {
    const g = Sim.goliathPose(game);
    const fall = g.fall;
    const hit = game.status === 'won';
    const breathe = hit ? 0 : Math.sin(clock / 600) * 2;
    const wobble = hit && fall === 0 ? Math.sin(clock / 40) * 0.03 : 0;
    const air = g.ground - g.y; // how high he is off the ground, in a jump
    // While he walks, his feet take turns lifting
    const stride = g.walking && air < 1 ? Math.sin(game.stepCount / 7) : 0;
    const liftFront = Math.max(0, stride) * 10, liftBack = Math.max(0, -stride) * 10;

    // His shadow on the ground, smaller while he's up in the air
    if (fall < 1) {
      const k = Math.max(0.45, 1 - air / 160);
      ctx.globalAlpha = 0.24 * k;
      ctx.fillStyle = C.ink;
      ellipse(g.x, g.ground - 2, 70 * k, 10 * k);
      ctx.globalAlpha = 1;
    }

    // The spear, held upright at his back; it falls the other way when he's hit
    ctx.save();
    ctx.translate(g.x + 52, g.y);
    ctx.rotate(fall * 1.45);
    ctx.fillStyle = C.spear;
    ctx.fillRect(-4.5, -430, 9, 430);
    ctx.fillStyle = C.iron;
    ctx.beginPath(); ctx.moveTo(0, -478); ctx.lineTo(-11, -430); ctx.lineTo(11, -430); ctx.closePath(); ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(g.x - 60, g.y);           // he tips over the front of his feet
    ctx.rotate(-fall * Math.PI / 2 + wobble);
    ctx.translate(60, 0);

    // Legs, with bronze guards on the shins (the front leg is the one nearer David, on the left)
    ctx.fillStyle = C.gSkin;
    ctx.fillRect(4, -125, 26, 122 - liftBack);
    ctx.fillRect(-32, -125, 26, 122 - liftFront);
    ctx.fillStyle = C.bronze;
    roundRect(2, -84 - liftBack, 30, 74, 6); ctx.fill();
    roundRect(-34, -84 - liftFront, 30, 74, 6); ctx.fill();
    ctx.fillStyle = C.belt;
    roundRect(-40, -8 - liftFront, 34, 8, 3); ctx.fill();
    roundRect(0, -8 - liftBack, 34, 8, 3); ctx.fill();

    // Skirt
    ctx.fillStyle = C.cloth;
    roundRect(-54, -166 + breathe, 108, 58, 8); ctx.fill();
    ctx.strokeStyle = C.bronzeDark; ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = -42; x <= 42; x += 14) { ctx.moveTo(x, -160 + breathe); ctx.lineTo(x, -112); }
    ctx.stroke();

    // Coat of bronze scales
    ctx.fillStyle = C.bronze;
    roundRect(-60, -266 + breathe, 120, 112, 22); ctx.fill();
    ctx.strokeStyle = C.bronzeDark; ctx.lineWidth = 2;
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 6; col++) {
        const x = -50 + col * 20 + (row % 2) * 10, y = -246 + row * 19 + breathe;
        if (x > 52) continue;
        ctx.beginPath(); ctx.arc(x, y, 9, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
      }
    }
    ctx.fillStyle = C.bronzeLight;
    ctx.globalAlpha = 0.45;
    roundRect(-46, -256 + breathe, 18, 70, 9); ctx.fill();
    ctx.globalAlpha = 1;

    // Arms: the back one holds the spear (when standing), the front one hangs as a fist
    ctx.strokeStyle = C.gSkin; ctx.lineWidth = 22; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(40, -240 + breathe); ctx.lineTo(fall ? 30 : 50, -186); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-46, -240 + breathe); ctx.lineTo(-62, -172); ctx.stroke();
    ctx.fillStyle = C.gSkin;
    circle(-63, -168, 14);
    ctx.fillStyle = C.bronze;
    roundRect(-74, -205, 24, 16, 5); ctx.fill();

    // Neck and head (seen from the side, facing left: nose and eye on the left, ear on the right)
    const hx = Sim.GOLIATH.headDX, hy = Sim.GOLIATH.headDY + breathe, r = Sim.GOLIATH.headR;
    ctx.fillStyle = C.gSkin;
    ctx.fillRect(-18, hy + 20, 28, 30);
    circle(hx, hy, r);
    circle(hx - r + 1, hy + 4, 9);            // nose
    ctx.fillStyle = C.skinDark;
    circle(hx + 16, hy + 2, 7);               // ear
    // Beard, below the mouth
    ctx.fillStyle = C.beard;
    ctx.beginPath();
    ctx.moveTo(hx - r + 8, hy + 18);
    ctx.quadraticCurveTo(hx - r + 8, hy + r + 24, hx + 2, hy + r + 16);
    ctx.quadraticCurveTo(hx + r + 2, hy + r - 4, hx + r - 2, hy + 10);
    ctx.quadraticCurveTo(hx + 10, hy + 22, hx - r + 8, hy + 18);
    ctx.fill();
    // Eye, brow and mouth; dizzy eyes and an open mouth once hit
    const ex = hx - 21, ey = hy - 3;
    if (hit) {
      ctx.strokeStyle = C.ink; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ex - 6, ey - 6); ctx.lineTo(ex + 6, ey + 6);
      ctx.moveTo(ex + 6, ey - 6); ctx.lineTo(ex - 6, ey + 6);
      ctx.stroke();
      ctx.fillStyle = '#6B2A22';
      ellipse(hx - 26, hy + 19, 6, 7);
    } else {
      ctx.fillStyle = '#FFFFFF';
      ellipse(ex, ey, 8, 7);
      ctx.fillStyle = C.ink;
      circle(ex - 3, ey, 3.8);
      ctx.strokeStyle = C.beard; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(ex - 13, ey - 13); ctx.lineTo(ex + 12, ey - 8); ctx.stroke();
      ctx.strokeStyle = '#6B2A22'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(hx - 36, hy + 17); ctx.lineTo(hx - 18, hy + 15); ctx.stroke();
    }
    // Bronze helmet with a red crest
    const top = hy - 20;
    ctx.fillStyle = C.plume;
    ctx.beginPath(); ctx.ellipse(hx + 6, top - r + 2, 32, 15, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = C.bronze;
    ctx.beginPath(); ctx.arc(hx, top, r + 3, Math.PI, 0); ctx.closePath(); ctx.fill();
    roundRect(hx - r - 8, top - 4, 2 * r + 14, 10, 4); ctx.fill();
    ctx.fillStyle = C.bronzeDark;
    ctx.fillRect(hx + 10, top - r + 6, 5, r - 4);
    ctx.fillStyle = C.bronzeLight;
    ctx.globalAlpha = 0.5;
    ellipse(hx - 16, top - 24, 13, 6);
    ctx.globalAlpha = 1;
    ctx.restore();

    // Little stars circling his head while he wobbles
    if (hit && fall < 0.3) {
      const headX = g.x + Sim.GOLIATH.headDX, headY = g.y + Sim.GOLIATH.headDY - 50;
      ctx.fillStyle = '#F5C542';
      for (let i = 0; i < 3; i++) {
        const a = clock / 180 + (i * Math.PI * 2) / 3;
        star(headX + Math.cos(a) * 46, headY + Math.sin(a) * 12, 9);
      }
    }
  }

  function drawStone() {
    trail.forEach((p, i) => {
      ctx.globalAlpha = (i / trail.length) * 0.35;
      ctx.fillStyle = C.stoneLight;
      circle(p.x, p.y, Sim.STONE_R * (0.4 + (0.5 * i) / trail.length));
    });
    ctx.globalAlpha = 1;
    const s = game.stone;
    if (!s) return;
    ctx.save();
    ctx.translate(s.position.x, s.position.y);
    ctx.rotate(s.angle);
    ctx.fillStyle = C.stone;
    circle(0, 0, Sim.STONE_R);
    ctx.fillStyle = C.stoneLight;
    circle(-4, -4, 4.5);
    ctx.restore();
  }

  // The dotted line: where the stone will go if the finger lets go now
  function drawAim() {
    if (!aim || game.status !== 'ready') return;
    const v = aimVelocity(aim);
    if (v.power < 0.12) return;
    drawDots(Sim.predict(v.x, v.y, 66, game), 1);
  }
  function drawDots(points, alpha) {
    for (let i = 2; i < points.length; i += 4) {
      const p = points[i];
      const k = 1 - i / points.length;
      ctx.globalAlpha = alpha * (0.35 + 0.65 * k);
      ctx.fillStyle = C.dotEdge;
      circle(p.x, p.y, 4 + 5 * k + 1.5);
      ctx.fillStyle = C.dot;
      circle(p.x, p.y, 4 + 5 * k);
    }
    ctx.globalAlpha = 1;
  }

  function drawParticles() {
    particles.forEach((p) => {
      const k = p.life / p.max;
      ctx.globalAlpha = 0.55 * (1 - k);
      ctx.fillStyle = '#E8D7B5';
      circle(p.x, p.y, p.r * (0.6 + k));
    });
    ctx.globalAlpha = 1;
  }

  function drawFloaters() {
    floaters.forEach((f) => {
      const age = (clock - f.born) / 1900;
      const s = 1 / view.scale; // keep the words the same size on every screen
      ctx.save();
      ctx.translate(f.x, f.y - age * 40);
      ctx.scale(s, s);
      ctx.globalAlpha = age < 0.8 ? 1 : (1 - age) * 5;
      ctx.font = '800 19px ui-rounded, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const w = ctx.measureText(f.text).width + 26;
      ctx.fillStyle = C.cream;
      roundRect(-w / 2, -18, w, 36, 18); ctx.fill();
      ctx.fillStyle = C.ink;
      ctx.fillText(f.text, 0, 1);
      ctx.restore();
    });
    ctx.globalAlpha = 1;
  }

  // ---- In the corner: stones left, and which level ----

  function drawStonesLeft() {
    for (let i = 0; i < Sim.STONES_PER_ROUND; i++) {
      const x = 26 + i * 28, y = 30;
      const full = i < game.stonesLeft;
      ctx.fillStyle = full ? C.stone : 'rgba(255,255,255,0.45)';
      ctx.strokeStyle = full ? 'rgba(43,36,32,0.35)' : 'rgba(43,36,32,0.25)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(x, y, 11, 9.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      if (full) { ctx.fillStyle = C.stoneLight; circle(x - 3.5, y - 3, 3); }
    }
  }

  function drawLevelDots() {
    for (let i = 0; i < Sim.LEVELS.length; i++) {
      const x = 22 + i * 20, y = 58;
      ctx.fillStyle = i < game.levelIndex ? C.clayDark : i === game.levelIndex ? C.clay : 'rgba(255,255,255,0.6)';
      circle(x, y, i === game.levelIndex ? 7 : 5);
    }
  }

  // A hand that shows how to pull back and let go: before the first throw of level 1,
  // and again after a tap that didn't pull.
  function drawHint() {
    const firstTime = game.levelIndex === 0 && game.throws === 0;
    if (game.status !== 'ready' || aim || (!firstTime && clock > hintUntil)) return;
    const cycle = 2600;
    const t = (clock % cycle) / cycle;
    // Start in the middle of the screen (a finger can start anywhere), so the hand stays on screen
    const startPt = { x: view.w * 0.55, y: Math.min(view.oy - 60, view.h * 0.6) };
    const pull = { x: -0.62 * fullPull(), y: 0.42 * fullPull() };
    const move = t < 0.12 ? 0 : t < 0.55 ? ease((t - 0.12) / 0.43) : 1;
    const hand = { x: startPt.x + pull.x * move, y: startPt.y + pull.y * move };
    const alpha = t < 0.08 ? t / 0.08 : t > 0.8 ? Math.max(0, (0.92 - t) / 0.12) : 1;

    // The dots this pull would make, in world units
    if (move > 0.05) {
      const fake = { x0: startPt.x, y0: startPt.y, x: hand.x, y: hand.y };
      const v = aimVelocity(fake);
      ctx.save();
      ctx.setTransform(view.dpr * view.scale, 0, 0, view.dpr * view.scale, view.dpr * view.ox, view.dpr * view.oy);
      drawDots(Sim.predict(v.x, v.y, 66, game), 0.55 * alpha);
      ctx.restore();
    }

    ctx.globalAlpha = alpha;
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 8]);
    ctx.beginPath(); ctx.moveTo(startPt.x, startPt.y); ctx.lineTo(hand.x, hand.y); ctx.stroke();
    ctx.setLineDash([]);
    // The fingertip
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(hand.x, hand.y, 17, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    if (t > 0.55 && t < 0.8) {
      // "Let go": a ring that grows
      const k = (t - 0.55) / 0.25;
      ctx.strokeStyle = 'rgba(255,255,255,' + (1 - k) + ')';
      ctx.beginPath(); ctx.arc(hand.x, hand.y, 17 + k * 22, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // The words, for a grown-up to read aloud
    const text = 'Pull back, then let go';
    ctx.font = '800 19px ui-rounded, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const w = ctx.measureText(text).width + 30;
    const y = Math.min(view.h - 36, view.oy + 70 * view.scale + 36);
    ctx.fillStyle = 'rgba(255,248,236,0.95)';
    roundRect(view.w / 2 - w / 2, y - 20, w, 40, 20); ctx.fill();
    ctx.fillStyle = C.ink;
    ctx.fillText(text, view.w / 2, y + 1);
  }

  // ---- Small drawing helpers ----

  function circle(x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
  function ellipse(x, y, rx, ry) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); }
  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function star(x, y, r) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const rr = i % 2 ? r * 0.45 : r;
      ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
  }
  function ease(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }

  // ---- Start ----

  window.addEventListener('resize', layout);
  document.addEventListener('visibilitychange', () => { last = performance.now(); acc = 0; });
  layout();
  showSoundButton();
  route();
  requestAnimationFrame(frame);

  // For the saved checks in tests/: a read-only look at what's happening.
  window.__dg = { get game() { return game; }, view: view, Sim: Sim, aimVelocity: aimVelocity, fullPull: fullPull };
})();
