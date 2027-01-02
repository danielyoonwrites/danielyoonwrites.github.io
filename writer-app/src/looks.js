// How words look: italic and bold. Like the crossed-out words, it's kept beside the page's text, so the text stays
// plain: a list of [from, to, look], in order, where a look is ITALIC, BOLD, or both added together.
export const ITALIC = 1, BOLD = 2;

// Puts stretches that touch and look the same together, and leaves out the empty and the plain ones.
function join(list) {
  const out = [];
  for (const [a, b, look] of list) {
    if (b <= a || !look) continue;
    const last = out[out.length - 1];
    if (last && last[1] === a && last[2] === look) last[1] = b; else out.push([a, b, look]);
  }
  return out;
}
const clip = (looks, from, to) => looks.filter(([a, b]) => b > from && a < to).map(([a, b, look]) => [Math.max(a, from), Math.min(b, to), look]);
// Every letter from one place to another, the plain ones too.
function spans(looks, from, to) {
  const out = [];
  let at = from;
  for (const [a, b, look] of clip(looks, from, to)) { if (a > at) out.push([at, a, 0]); out.push([a, b, look]); at = b; }
  if (to > at) out.push([at, to, 0]);
  return out;
}
const around = (looks, from, to, middle) => join([...clip(looks, 0, from), ...middle, ...clip(looks, to, Infinity)]);

// The look of the letter that starts at this place.
export const lookAt = (looks, pos) => (looks.find(([a, b]) => pos >= a && pos < b) || [0, 0, 0])[2];
// One stretch of it, counted from its own start; and laying that over another stretch.
export const cutOut = (looks, from, to) => clip(looks, from, to).map(([a, b, look]) => [a - from, b - from, look]);
export const layOver = (looks, from, to, piece) => around(looks, from, to, clip(piece, 0, to - from).map(([a, b, look]) => [from + a, from + b, look]));
// Turns italic or bold on or off in one stretch.
export const turn = (looks, from, to, bit, on) => around(looks, from, to, spans(looks, from, to).map(([a, b, look]) => [a, b, on ? look | bit : look & ~bit]));
// After the text changed. Typing inside a stretch makes it longer; typing right before or after it doesn't.
export const follow = (looks, changes) => join(looks.map(([a, b, look]) => [changes.mapPos(a, 1), changes.mapPos(b, -1), look]));
export const sameLooks = (one, two) => JSON.stringify(one) === JSON.stringify(two);

// The same thing as one number for each letter, for a crossed-out word: "00111" is two plain letters and three italic ones.
export const toLetters = (looks, from, to) => spans(looks, from, to).map(([a, b, look]) => String(look).repeat(b - a)).join('');
export const fromLetters = letters => [...letters.matchAll(/([1-3])\1*/g)].map(m => [m.index, m.index + m[0].length, +m[1]]);

// What somebody saved, made safe: a backup file can have anything in it.
export function cleanLooks(looks, length) {
  if (!Array.isArray(looks)) return [];
  const at = v => Math.min(length, Math.max(0, Math.trunc(Number.isFinite(v) ? v : 0)));
  let end = 0;
  return join(looks.filter(l => Array.isArray(l) && [1, 2, 3].includes(l[2])).map(([a, b, look]) => [at(a), at(b), look]).sort((x, y) => x[0] - y[0])
    .map(([a, b, look]) => { const from = Math.max(a, end); end = Math.max(end, b); return [from, b, look]; }));
}

// The text in pieces that each have one look: [[text, look], …].
export const pieces = (text, looks, from = 0, to = text.length) => spans(looks, from, to).map(([a, b, look]) => [text.slice(a, b), look]);

// For a plain text file: *italic*, **bold** and ***both***, the way Markdown writes it. The stars hug the words, and
// never go from one paragraph into the next.
export const withStars = (text, looks) => pieces(text, looks).map(([words, look]) => (!look ? words : words.replace(/[^\n]+/g, line => {
  const [, before, inside, after] = /^(\s*)(.*?)(\s*)$/.exec(line), stars = '*'.repeat(look);
  return inside ? before + stars + inside + stars + after : line;
}))).join('');
