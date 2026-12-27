// A tiny neural network that learns, live in the browser, to spell American town names.
//
// It's the same kind of learning a big language model does, at a very small size: guess the next
// letter, look at the real one, then nudge every number a little so the real one is likelier next time.
// It starts with random numbers and knows nothing. Nobody tells it that towns end in "ville".

const LETTERS = 'abcdefghijklmnopqrstuvwxyz';
export const STOP = 0; // the end of a name (and the blank space before it starts)
export const SIZE = 27;
export const letter = (i) => (i === STOP ? '' : LETTERS[i - 1]);
export const number = (c) => LETTERS.indexOf(c) + 1;

// A small random-number maker, so a test (or a lesson) can start from the same place twice.
export function dice(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function bell(random) { // a random number from the bell curve
  return Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
}

export function makeNet({ back = 4, wide = 10, hidden = 64, seed = 7 } = {}) {
  const random = dice(seed);
  const part = (n, scale) => Float32Array.from({ length: n }, () => bell(random) * scale);
  const inputs = back * wide;
  const net = {
    back, wide, hidden, inputs, random,
    E: part(SIZE * wide, 1),                         // a short list of numbers for each letter
    A: part(hidden * inputs, 5 / 3 / Math.sqrt(inputs)), // first layer
    a: new Float32Array(hidden),
    B: part(SIZE * hidden, 0.01),                    // second layer: one score for each next letter
    b: new Float32Array(SIZE),
    steps: 0,
  };
  net.parts = ['E', 'A', 'a', 'B', 'b'];
  net.size = net.parts.reduce((n, k) => n + net[k].length, 0);
  net.speed = Object.fromEntries(net.parts.map((k) => [k, new Float32Array(net[k].length)]));
  net.spread = Object.fromEntries(net.parts.map((k) => [k, new Float32Array(net[k].length)]));
  net.grad = Object.fromEntries(net.parts.map((k) => [k, new Float32Array(net[k].length)]));
  net.x = new Float32Array(inputs);
  net.h = new Float32Array(hidden);
  net.p = new Float32Array(SIZE);
  net.dh = new Float32Array(hidden);
  net.dx = new Float32Array(inputs);
  return net;
}

// Turn names into questions: "after these four letters, which letter comes next?"
export function questions(names, back) {
  const X = [];
  const Y = [];
  for (const name of names) {
    const seen = new Array(back).fill(STOP);
    for (const c of [...name.toLowerCase()].map(number).concat(STOP)) {
      X.push(...seen);
      Y.push(c);
      seen.shift();
      seen.push(c);
    }
  }
  return { X: Uint8Array.from(X), Y: Uint8Array.from(Y), count: Y.length };
}

// The machine's guess: how likely it thinks each next letter is.
function forward(net, X, at) {
  const { back, wide, hidden, inputs, E, A, a, B, b, x, h, p } = net;
  for (let i = 0; i < back; i++) for (let j = 0; j < wide; j++) x[i * wide + j] = E[X[at + i] * wide + j];
  for (let i = 0; i < hidden; i++) {
    let s = a[i];
    for (let j = 0, r = i * inputs; j < inputs; j++) s += A[r + j] * x[j];
    h[i] = Math.tanh(s);
  }
  let top = -Infinity;
  for (let i = 0; i < SIZE; i++) {
    let s = b[i];
    for (let j = 0, r = i * hidden; j < hidden; j++) s += B[r + j] * h[j];
    p[i] = s;
    if (s > top) top = s;
  }
  let sum = 0;
  for (let i = 0; i < SIZE; i++) { p[i] = Math.exp(p[i] - top); sum += p[i]; }
  for (let i = 0; i < SIZE; i++) p[i] /= sum;
  return p;
}

// How wrong was the guess, and which way should each number move?
function backward(net, X, at, y, scale) {
  const { back, wide, hidden, inputs, A, B, x, h, p, dh, dx, grad } = net;
  dh.fill(0);
  dx.fill(0);
  for (let i = 0; i < SIZE; i++) {
    const d = (p[i] - (i === y ? 1 : 0)) * scale;
    grad.b[i] += d;
    for (let j = 0, r = i * hidden; j < hidden; j++) { grad.B[r + j] += d * h[j]; dh[j] += d * B[r + j]; }
  }
  for (let i = 0; i < hidden; i++) {
    const d = dh[i] * (1 - h[i] * h[i]);
    grad.a[i] += d;
    for (let j = 0, r = i * inputs; j < inputs; j++) { grad.A[r + j] += d * x[j]; dx[j] += d * A[r + j]; }
  }
  for (let i = 0; i < back; i++) for (let j = 0; j < wide; j++) grad.E[X[at + i] * wide + j] += dx[i * wide + j];
}

// Nudge every number a little (this way of nudging is called Adam).
function nudge(net, rate) {
  net.steps++;
  const m = 1 - 0.9 ** net.steps;
  const v = 1 - 0.999 ** net.steps;
  for (const k of net.parts) {
    const w = net[k], g = net.grad[k], s = net.speed[k], q = net.spread[k];
    for (let i = 0; i < w.length; i++) {
      s[i] = 0.9 * s[i] + 0.1 * g[i];
      q[i] = 0.999 * q[i] + 0.001 * g[i] * g[i];
      w[i] -= rate * (s[i] / m) / (Math.sqrt(q[i] / v) + 1e-8);
      g[i] = 0;
    }
  }
}

// One round of practice: 32 guesses, then one nudge. Gives back how surprised it was, on average.
export function practice(net, quiz, { batch = 32, rate = 0.004 } = {}) {
  let loss = 0;
  for (let n = 0; n < batch; n++) {
    const q = Math.floor(net.random() * quiz.count);
    const p = forward(net, quiz.X, q * net.back);
    loss -= Math.log(p[quiz.Y[q]] + 1e-12);
    backward(net, quiz.X, q * net.back, quiz.Y[q], 1 / batch);
  }
  nudge(net, rate);
  return loss / batch;
}

// Practice on one single question, so a learner can watch one guess being corrected.
export function practiceOne(net, seen, y, rate = 0.02) {
  const X = Uint8Array.from(seen);
  const p = forward(net, X, 0);
  const before = p[y];
  backward(net, X, 0, y, 1);
  nudge(net, rate);
  return { before, after: forward(net, X, 0)[y] };
}

export function surprise(net, quiz, most = 4000) {
  const step = Math.max(1, Math.floor(quiz.count / most));
  let loss = 0, n = 0;
  for (let q = 0; q < quiz.count; q += step) { loss -= Math.log(forward(net, quiz.X, q * net.back)[quiz.Y[q]] + 1e-12); n++; }
  return loss / n;
}

// How likely is each next letter after what's written so far?
export function guessLetter(net, written) {
  const seen = new Array(net.back).fill(STOP).concat([...written.toLowerCase()].map(number)).slice(-net.back);
  const p = forward(net, Uint8Array.from(seen), 0);
  return [...p].map((share, i) => ({ i, letter: letter(i), share })).sort((x, y) => y.share - x.share);
}

// Let it invent a name, one letter at a time.
export function invent(net, { dial = 0.8, most = 14, random = net.random } = {}) {
  let out = '';
  while (out.length < most) {
    const list = guessLetter(net, out);
    const w = list.map((x) => (x.i === STOP && out.length < 3 ? 0 : x.share ** (1 / dial)));
    let r = random() * w.reduce((a, b) => a + b, 0);
    let k = 0;
    while (k < w.length - 1 && (r -= w[k]) > 0) k++;
    if (list[k].i === STOP) break;
    out += list[k].letter;
  }
  return out[0].toUpperCase() + out.slice(1);
}

export const inner = { forward, backward };
