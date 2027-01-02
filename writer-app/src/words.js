// Counting words, comparing two texts, and finding a paragraph's older versions.
// Plain arithmetic on text: nothing here touches the screen or the saved files.
import { diffArrays } from 'diff';

// A word is anything between spaces that has a letter or a number in it, so a lone dash isn't one.
export function countWords(text) {
  let n = 0;
  for (const piece of text.split(/\s+/)) if (/[\p{L}\p{N}]/u.test(piece)) n++;
  return n;
}

const pieces = text => text.match(/\n|[^\S\n]+|[\p{L}\p{N}\p{M}'’]+|[^\s\p{L}\p{N}]/gu) || [];

function join(parts) {
  const out = [];
  for (const p of parts) {
    if (!p.text) continue;
    const last = out[out.length - 1];
    if (last && last.kind === p.kind) last.text += p.text;
    else out.push({ ...p });
  }
  return out;
}

function compareWords(a, b) {
  if (a === b) return [{ kind: 'same', text: a }];
  const found = diffArrays(pieces(a), pieces(b), { maxEditLength: 3000 });
  if (!found) return [{ kind: 'cut', text: a }, { kind: 'new', text: b }];
  return found.map(c => ({ kind: c.removed ? 'cut' : c.added ? 'new' : 'same', text: c.value.join('') }));
}

// A lone space that stayed the same between two changes only chops the marks up, so it joins them.
function smooth(parts) {
  const out = [];
  let cut = '', fresh = '';
  const flush = () => { out.push({ kind: 'cut', text: cut }, { kind: 'new', text: fresh }); cut = fresh = ''; };
  parts.forEach((p, i) => {
    const between = p.kind === 'same' && /^[^\S\n]+$/.test(p.text) && cut && fresh && parts[i + 1] && parts[i + 1].kind !== 'same';
    if (between) { cut += p.text; fresh += p.text; }
    else if (p.kind === 'cut') cut += p.text;
    else if (p.kind === 'new') fresh += p.text;
    else { flush(); out.push(p); }
  });
  flush();
  return join(out);
}

// What changed from a to b: [{ kind: 'same' | 'cut' | 'new', text }].
// Paragraphs that didn't change are set aside first, so a long scene stays quick.
export function compare(a, b) {
  if (a === b) return a ? [{ kind: 'same', text: a }] : [];
  const lines = t => t.match(/[^\n]*\n|[^\n]+$/g) || [];
  const found = diffArrays(lines(a), lines(b), { maxEditLength: 4000 });
  if (!found) return join([{ kind: 'cut', text: a }, { kind: 'new', text: b }]);
  const out = [];
  let cut = '', fresh = '';
  const flush = () => { if (cut || fresh) out.push(...smooth(compareWords(cut, fresh))); cut = fresh = ''; };
  for (const c of found) {
    const text = c.value.join('');
    if (c.removed) cut += text;
    else if (c.added) fresh += text;
    else { flush(); out.push({ kind: 'same', text }); }
  }
  flush();
  return join(out);
}

// The same comparison as changes to make in the page: [{ from, to, insert }].
export function changesBetween(a, b, start = 0) {
  const out = [];
  let at = start, open = null;
  for (const p of compare(a, b)) {
    if (p.kind === 'same') { at += p.text.length; open = null; continue; }
    if (!open) out.push(open = { from: at, to: at, insert: '' });
    if (p.kind === 'cut') { at += p.text.length; open.to = at; } else open.insert += p.text;
  }
  return out;
}

const wordsOf = text => text.toLowerCase().match(/[\p{L}\p{N}'’]+/gu) || [];

// How much two paragraphs share, from 0 to 1. A paragraph that was split in two still counts as the same one.
export function likeness(a, b) {
  const x = wordsOf(a), y = wordsOf(b);
  if (!x.length || !y.length) return 0;
  const left = new Map();
  for (const w of x) left.set(w, (left.get(w) || 0) + 1);
  let shared = 0;
  for (const w of y) { const n = left.get(w) || 0; if (n) { shared++; left.set(w, n - 1); } }
  const both = 2 * shared / (x.length + y.length), smaller = Math.min(x.length, y.length);
  return smaller >= 6 ? Math.max(both, 0.85 * shared / smaller) : both;
}

export const paragraphs = text => text.split('\n').filter(p => p.trim());

// The older versions of one paragraph, newest first. Each draft is searched for the paragraph most
// like the version just after it, so a sentence can change a little every time and still be followed.
export function paragraphHistory(now, drafts) {
  const out = [];
  let last = now;
  for (const d of [...drafts].sort((a, b) => b.at - a.at)) {
    let best = null, score = 0.4, at = 0, from = 0;
    for (const p of d.text.split('\n')) {
      const s = !p.trim() ? 0 : p === last ? 2 : likeness(p, last);
      if (s >= score && (!best || s > score)) { best = p; score = s; from = at; }
      at += p.length + 1;
    }
    if (best === null) continue;
    if (best !== last && best !== now && !out.some(o => o.text === best)) out.push({ text: best, from, draft: d });
    last = best;
  }
  return out;
}
