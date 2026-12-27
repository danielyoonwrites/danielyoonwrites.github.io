// The piece reader: cuts text into the same pieces (called tokens) that real AI models read.
//
// The list in data/pieces.gz is the one OpenAI publishes for GPT-4o and GPT-5 ("o200k_base", 199,998 pieces).
// A model never sees letters. It sees one number for each piece.
//
// How the cutting works: split the text into words, start each word as single bytes, then keep
// joining the pair that comes earliest in the list, until nothing more can be joined.

const L = '\\p{L}', N = '\\p{N}';
const UP = '\\p{Lu}\\p{Lt}\\p{Lm}\\p{Lo}\\p{M}', LOW = '\\p{Ll}\\p{Lm}\\p{Lo}\\p{M}', GAP = '\\p{White_Space}';
const TAIL = "(?:'(?:[sS\u017F]|[dD]|[mM]|[tT]|[lL][lL]|[vV][eE]|[rR][eE]))?";
const WORDS = new RegExp([
  `[^\\r\\n${L}${N}]?[${UP}]*[${LOW}]+${TAIL}`,
  `[^\\r\\n${L}${N}]?[${UP}]+[${LOW}]*${TAIL}`,
  `[${N}]{1,3}`,
  ` ?[^${GAP}${L}${N}]+[\\r\\n\\/]*`,
  `${GAP}*[\\r\\n]+`,
  `${GAP}+(?!\\P{White_Space})`,
  `${GAP}+`,
].join('|'), 'gu');

const toBytes = new TextEncoder();
const asKey = (bytes) => { let s = ''; for (const b of bytes) s += String.fromCharCode(b); return s; };

// The file is a plain run of pieces in order: one byte for how long the piece is, then the piece.
export function readList(buffer) {
  const bytes = new Uint8Array(buffer);
  const list = [];
  const place = new Map();
  for (let at = 0; at < bytes.length;) {
    const n = bytes[at];
    const key = asKey(bytes.subarray(at + 1, at + 1 + n));
    place.set(key, list.length);
    list.push(key);
    at += 1 + n;
  }
  return { list, place };
}

function cutWord(place, key) {
  if (place.has(key)) return [key];
  let parts = [...key];
  while (parts.length > 1) {
    let best = Infinity, where = -1;
    for (let i = 0; i < parts.length - 1; i++) {
      const rank = place.get(parts[i] + parts[i + 1]);
      if (rank !== undefined && rank < best) { best = rank; where = i; }
    }
    if (where < 0) break;
    const pair = parts[where] + parts[where + 1];
    const next = [];
    for (let i = 0; i < parts.length; i++) {
      if (i < parts.length - 1 && parts[i] + parts[i + 1] === pair) { next.push(pair); i++; } else next.push(parts[i]);
    }
    parts = next;
  }
  return parts;
}

// Text in, pieces out: each with its number in the list and the text it stands for.
// Some letters (in Korean, or an emoji) can be split across pieces; those show as a part of a letter.
export function cutUp({ place }, text) {
  const out = [];
  for (const [word] of String(text).matchAll(WORDS)) {
    for (const key of cutWord(place, asKey(toBytes.encode(word)))) out.push({ id: place.get(key), key });
  }
  const decoder = new TextDecoder('utf-8', { fatal: true });
  for (const p of out) {
    try { p.text = decoder.decode(Uint8Array.from(p.key, (c) => c.charCodeAt(0))); p.whole = true; } catch { p.text = ''; p.whole = false; }
  }
  return out;
}

export async function loadList(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`The list of pieces didn't load (${res.status}).`);
  const stream = res.body.pipeThrough(new DecompressionStream('gzip'));
  return readList(await new Response(stream).arrayBuffer());
}
