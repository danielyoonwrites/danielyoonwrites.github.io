// Words as numbers: every word is a list of 100 numbers, learned from how people use it.
// Words used in similar ways end up with similar numbers, so "close" can be measured.
// The numbers come from GloVe, a public set made from billions of words of news and Wikipedia text.

export function readMeanings({ words, size, numbers, weight }) {
  const raw = atob(numbers);
  const all = new Float32Array(raw.length);
  for (let i = 0; i < raw.length; i++) all[i] = (raw.charCodeAt(i) << 24) >> 24;
  const place = new Map(words.map((w, i) => [w, i]));
  const of = (w) => (place.has(w) ? unit(all.subarray(place.get(w) * size, (place.get(w) + 1) * size)) : null);
  return { words, size, of, has: (w) => place.has(w), weight: (w) => (weight ? weight[place.get(w)] : 1) };
}

export function unit(v) {
  const n = Math.hypot(...v) || 1;
  return Float32Array.from(v, (x) => x / n);
}

// 1 means the same direction; 0 means nothing in common.
export const close = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);

export function nearest(set, vector, { most = 5, skip = [] } = {}) {
  return set.words.filter((w) => !skip.includes(w))
    .map((word) => ({ word, close: close(set.of(word), vector) }))
    .sort((a, b) => b.close - a.close).slice(0, most);
}

// "king is to man as ? is to woman": king - man + woman
export function sum(set, a, b, c, most = 3) {
  const A = set.of(a), B = set.of(b), C = set.of(c);
  return nearest(set, unit(B.map((x, i) => x - A[i] + C[i])), { most, skip: [a, b, c] });
}

// Is this word closer to "he" or to "she"? Below zero leans to "he", above zero to "she".
export function lean(set, word) {
  const he = set.of('he'), she = set.of('she');
  return close(set.of(word), unit(she.map((x, i) => x - he[i])));
}

// ---- Looking things up in a pile of notes, two ways ----

const SMALL = new Set('a an the of to and in for on is was with he as it by at his be has are have but were not this who they had which will their or its one been also we would two more if no can i my me you your her him she do does did how what when where why am from up out there than into any so that all may each other just get go goes comes come take takes'.split(' '));
export const wordsIn = (s) => s.toLowerCase().replace(/[’']/g, '').match(/[a-z0-9]+/g) || [];
export const matter = (s) => wordsIn(s).filter((w) => !SMALL.has(w));
const same = (w) => w.replace(/s$/, '');

// Exact words: which note shares the most words with the question?
export function byWords(notes, question) {
  const want = new Set(matter(question).map(same));
  return notes.map((text, i) => ({ i, hits: [...new Set(matter(text).map(same))].filter((w) => want.has(w)) }))
    .filter((x) => x.hits.length).sort((a, b) => b.hits.length - a.hits.length || a.i - b.i);
}

// Meaning: average the numbers of the words that matter, and measure how close the averages are.
export function average(set, text) {
  const v = new Float32Array(set.size);
  for (const w of matter(text)) {
    if (/^\d+$/.test(w) || !set.has(w)) continue;
    const x = set.of(w), k = set.weight(w);
    for (let i = 0; i < v.length; i++) v[i] += x[i] * k;
  }
  return unit(v);
}

export function byMeaning(set, notes, question) {
  const q = average(set, question);
  return notes.map((text, i) => ({ i, close: close(average(set, text), q) })).sort((a, b) => b.close - a.close);
}
