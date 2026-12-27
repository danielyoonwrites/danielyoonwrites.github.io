// The next-word machine: a tiny language model that learns by counting.
//
// It reads two books and keeps every word in order. To guess the next word, it finds every
// place where the last one, two or three words appear, and counts what came after them.
// Nothing here is a trick: the shares on screen are these counts, and "Why?" shows the lines.
//
// A real language model does the same job (weigh every possible next piece, pick one, repeat)
// in a very different way: with billions of learned numbers, not a list of counts.

const PIECE = /[A-Za-z\u00C0-\u00FF]+(?:[\u2019'-][A-Za-z\u00C0-\u00FF]+)*|[,.;:!?\u2014]/g;
const END = 0; // stands for "the paragraph ended here"

export const isWord = (s) => /[A-Za-z\u00C0-\u00FF]/.test(s);
export const cut = (text) => String(text).replace(/'/g, '\u2019').match(PIECE) || [];

export function readBooks(text) {
  const ids = [END];          // every word in order, as numbers
  const forms = [''];         // number -> how the word is usually written
  const byKey = new Map();    // the word in small letters -> its number
  const seen = [new Map()];   // number -> each way it was written, with a count
  const at = [[0, 0]];        // where each word sits: [paragraph, place in the paragraph]
  const paragraphs = [];
  const chapters = [];
  let chapter = -1;
  let second = 0;             // where the second book starts

  for (const line of text.split('\n')) {
    if (!line) continue;
    if (line.startsWith('#')) {
      const [book, roman, title] = line.slice(1).split('|').map((s) => s.trim());
      if (chapters.length && chapters[chapters.length - 1].book !== book) second = ids.length;
      chapters.push({ book, roman, title });
      chapter = chapters.length - 1;
      continue;
    }
    const p = paragraphs.push({ text: line, chapter }) - 1;
    let m;
    PIECE.lastIndex = 0;
    while ((m = PIECE.exec(line))) {
      const key = m[0].toLowerCase();
      let id = byKey.get(key);
      if (id === undefined) {
        id = forms.length;
        byKey.set(key, id);
        forms.push(m[0]);
        seen.push(new Map());
      }
      seen[id].set(m[0], (seen[id].get(m[0]) || 0) + 1);
      ids.push(id);
      at.push([p, m.index]);
    }
    ids.push(END);
    at.push([p, line.length]);
  }

  forms.forEach((_, id) => {
    let best = '', top = 0;
    for (const [w, n] of seen[id]) if (n > top) { best = w; top = n; }
    if (id) forms[id] = best;
  });

  return { ids: Int32Array.from(ids), forms, byKey, at, paragraphs, chapters, second };
}

export const wordCount = (books) => books.ids.reduce((n, id) => n + (id && isWord(books.forms[id]) ? 1 : 0), 0);

// The same machine, if it had read only the first book.
export const onlyFirst = (books) => ({ ...books, ids: books.ids.subarray(0, books.second), plain: null });

// Every place in the books where these last few words appear, and what came next.
export function places(books, words, back) {
  const want = words.slice(-back).map((w) => books.byKey.get(String(w).toLowerCase()));
  const found = [];
  if (!want.length || want.some((id) => id === undefined)) return found;
  const { ids } = books;
  const n = want.length;
  for (let i = n; i < ids.length; i++) {
    let ok = true;
    for (let k = 1; k <= n; k++) if (ids[i - k] !== want[n - k]) { ok = false; break; }
    if (ok && ids[i] !== END) found.push(i);
  }
  return found;
}

// The possible next words, likeliest first. If the machine has never seen these words together,
// it looks back at fewer of them, and says so with `back`.
export function guess(books, words, back = 2) {
  for (let n = Math.min(back, words.length); n >= 1; n--) {
    const found = places(books, words, n);
    if (!found.length) continue;
    const counts = new Map();
    for (const i of found) counts.set(books.ids[i], (counts.get(books.ids[i]) || 0) + 1);
    const list = [...counts].map(([id, count]) => ({ id, word: books.forms[id], count, share: count / found.length }));
    list.sort((a, b) => b.count - a.count || a.word.localeCompare(b.word));
    return { list, total: found.length, back: n };
  }
  return { list: [], total: 0, back: 0 };
}

// The dial: near 0 it nearly always takes the likeliest word; above 1 it gives the long shots more of a chance.
export function reshape(list, dial) {
  if (!list.length) return [];
  if (dial <= 0.01) return list.map((x, i) => ({ ...x, share: i === 0 ? 1 : 0 }));
  const top = Math.log(list[0].share);
  const w = list.map((x) => Math.exp((Math.log(x.share) - top) / dial));
  const sum = w.reduce((a, b) => a + b, 0);
  return list.map((x, i) => ({ ...x, share: w[i] / sum }));
}

export function pick(list, random = Math.random) {
  let r = random();
  for (const x of list) { r -= x.share; if (r < 0) return x; }
  return list[list.length - 1];
}

// Write on from the given words, one word at a time, stopping at the end of a sentence.
export function write(books, start, { back = 2, dial = 1, most = 24, least = 0, random = Math.random } = {}) {
  const words = [...start];
  for (let i = 0; i < most; i++) {
    const { list } = guess(books, words, back);
    if (!list.length) break;
    const next = pick(reshape(list, dial), random);
    words.push(next.word);
    if (/[.!?]/.test(next.word) && words.length - start.length >= least) break;
  }
  return words;
}

// Words back into a readable line: no space before a comma, and a capital after a full stop.
export function join(words) {
  let out = '';
  let fresh = true;
  for (const w of words) {
    if (/^[,.;:!?]$/.test(w)) { out += w; if (/[.!?]/.test(w)) fresh = true; continue; }
    const shown = fresh && isWord(w) ? w[0].toUpperCase() + w.slice(1) : w;
    out += (out ? ' ' : '') + shown;
    if (isWord(w)) fresh = false;
  }
  return out;
}

// The real line around one place in the books, split so the matching words can be marked.
export function line(books, i, back, around = 46) {
  const [p, end] = books.at[i];
  const first = books.at[i - back];
  const para = books.paragraphs[p];
  const start = first && first[0] === p ? first[1] : end;
  const word = para.text.slice(end).match(PIECE)[0];
  let a = Math.max(0, start - around);
  while (a > 0 && para.text[a - 1] !== ' ') a--;
  let z = Math.min(para.text.length, end + word.length + around);
  while (z < para.text.length && para.text[z] !== ' ') z++;
  return {
    before: (a > 0 ? '\u2026' : '') + para.text.slice(a, start),
    match: para.text.slice(start, end),
    word: para.text.slice(end, end + word.length),
    after: para.text.slice(end + word.length, z) + (z < para.text.length ? '\u2026' : ''),
    chapter: books.chapters[para.chapter],
  };
}

// Is this run of words really in the books, word for word? Punctuation is left out of the comparison.
export function inBooks(books, text) {
  const want = cut(text).filter(isWord).map((w) => books.byKey.get(w.toLowerCase()));
  if (!want.length || want.some((id) => id === undefined)) return false;
  if (!books.plain) books.plain = Int32Array.from([...books.ids].filter((id) => id && isWord(books.forms[id])));
  const { plain } = books;
  outer: for (let i = 0; i + want.length <= plain.length; i++) {
    for (let k = 0; k < want.length; k++) if (plain[i + k] !== want[k]) continue outer;
    return true;
  }
  return false;
}
