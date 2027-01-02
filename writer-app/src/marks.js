// The marks on the page: words that were crossed out, words that are new since the last draft, and which words are
// italic or bold.
//
// The page itself only ever holds the clean text. A crossed-out word isn't in the text any more: it's
// kept beside it, with its place, and drawn there. So a phone's keyboard, undo and saving all work on
// plain text, and hiding the marks changes nothing.
import { StateField, StateEffect, Annotation } from '@codemirror/state';
import { Decoration, WidgetType, EditorView, ViewPlugin } from '@codemirror/view';
import { invertedEffects, deleteCharBackward } from '@codemirror/commands';
import { countWords } from './words.js';
import { ITALIC, BOLD, lookAt, cutOut, layOver, follow, pieces, toLetters, fromLetters } from './looks.js';

// ghosts: the crossed-out words, each { pos, text, look } (the look is one number for each letter, if any isn't 0).
// added: what's new since the last draft. looks: what's italic or bold (looks.js).
// run and pen only matter while somebody types: what they're in the middle of, and the look of the next letter.
export const nothing = { ghosts: [], added: [], looks: [], count: { typed: 0, pasted: 0, cut: 0 }, run: null, pen: null };
// The part that gets saved.
export const toKeep = m => ({ ghosts: m.ghosts, added: m.added, looks: m.looks || [], count: m.count });

export const setMarks = StateEffect.define({ map: (m, changes) => move(m, changes) });
export const showMarks = StateEffect.define();
// Makes one stretch of the page look a certain way: { from, to, looks }, counted from the start of that stretch.
export const setLooks = StateEffect.define();
// The look of the next letter that's typed.
export const setPen = StateEffect.define();
// For changes the app makes itself (bringing an old version back): marked on the page, not counted as typing.
export const broughtBack = Annotation.define();
// For a list's dashes, and the spaces around a scene break: they come and go without being crossed out.
export const quietly = Annotation.define();

// What the page needs to know from outside: whether the record is on, and the last words copied here.
export const outside = { recording: true, copied: '', looks: [] };

const move = (m, changes) => ({
  ...m,
  ghosts: m.ghosts.map(g => ({ ...g, pos: changes.mapPos(g.pos, -1) })),
  added: tidy(m.added.map(([a, b]) => [changes.mapPos(a, 1), changes.mapPos(b, -1)])),
  looks: follow(m.looks, changes),
  run: null, pen: null,
});

// A crossed-out word keeps its look, one number for each letter, and nothing when it's all plain.
const ghost = (pos, text, look) => (/[1-9]/.test(look) ? { pos, text, look } : { pos, text });
const lettersOf = g => g.look || '0'.repeat(g.text.length);

function tidy(ranges) {
  const out = [];
  for (const [a, b] of ranges.filter(r => r[1] > r[0]).sort((x, y) => x[0] - y[0])) {
    const last = out[out.length - 1];
    if (last && a <= last[1]) last[1] = Math.max(last[1], b);
    else out.push([a, b]);
  }
  return out;
}

const edge = (text, end) => (end ? /\S*$/ : /^\S*/).exec(text)[0];
// Two crossed-out words with nothing between them: "home" and then "out" must never turn into "homeout".
const touch = (one, two) => /\S$/.test(one) && /^\S/.test(two);

// Backspace always crosses out, at once. When you finish the word you're typing, the typos inside it go away: up to
// three letters, or more when the word comes out nearly the same ("abaord", "aboard"). A whole word always stays.
// One wrong first letter is a typo too.
const FINISHED = /[\s.,!?;:)”"]/;
function typo(start, cut, word) {
  const letters = cut.trimEnd();
  return !/\s/.test(letters) && (letters.length <= 3 || nearly(start + letters, word));
}
// No more than two letters have to change, come or go to turn one word into the other.
function nearly(one, two) {
  if (Math.abs(one.length - two.length) > 2 || two.length > 60) return false;
  let row = Array.from({ length: two.length + 1 }, (_, i) => i);
  for (let i = 1; i <= one.length; i++) {
    const now = [i];
    for (let j = 1; j <= two.length; j++) now[j] = Math.min(now[j - 1] + 1, row[j] + 1, row[j - 1] + (one[i - 1] !== two[j - 1]));
    row = now;
  }
  return row[two.length] <= 2;
}

// A Korean keyboard takes the syllable you're typing apart one letter at a time: 한, 하, ㅎ. The whole syllable gets
// crossed out, so it's remembered when the first letter goes.
const KOREAN = /^[\u3131-\u318e\uac00-\ud7a3]$/;
const takenApart = (gone, came) => KOREAN.test(gone) && KOREAN.test(came) && came < gone;

// `run` is what you're in the middle of: typing that goes from `from` to `to`, with its last word starting at `word`.
// `first` is where a wrong first letter was crossed out, and `whole` is a Korean syllable being taken apart.
// With the Delete key it's only `ahead`, the place where it's crossing out the words in front of it.
function step(m, tr) {
  const before = tr.startState.doc, after = tr.newDoc, caret = tr.startState.selection.main.head;
  const app = tr.annotation(broughtBack), quiet = tr.annotation(quietly), pasted = tr.isUserEvent('input.paste') || tr.isUserEvent('input.drop');
  const count = { ...m.count }, added = [], cuts = [], looked = [];
  let run = m.run, finished = null, pen = m.pen;

  tr.changes.iterChanges((fromA, toA, fromB, toB, inserted) => {
    const gone = before.sliceString(fromA, toA), came = inserted.toString();
    const typing = !app && !pasted && !quiet && run && fromA >= run.from && toA <= run.to;
    // A phone's keyboard changes letters by itself: it corrects a word, or guesses again while you glide or dictate.
    // Nobody pressed Backspace, so that leaves no mark. When it takes a whole word away at once, somebody did.
    const guessing = tr.isUserEvent('input.type.compose'), inside = typing && gone && !tr.isUserEvent('delete') && (guessing || fromA >= run.word);
    const corrected = inside && (came || toA !== caret || (guessing && fromA > run.word && toA - fromA > 1));
    const whole = typing && run.whole && run.whole.at === fromA && toA === fromA + 1 ? run.whole.text : gone;
    if (gone && !corrected && !quiet) cuts.push({ fromA, toA, at: fromB, whole: whole !== gone && whole, goesOn: run && run.ahead === fromA });

    if (!app && outside.recording) {
      const left = edge(before.sliceString(Math.max(0, fromA - 80), fromA), true), right = edge(before.sliceString(toA, toA + 80), false);
      const middle = countWords(left + right);
      const lost = countWords(left + gone + right) - middle, won = countWords(left + came + right) - middle;
      if (corrected) count.typed -= lost; else count.cut += lost;
      const own = outside.copied && came.trim() === outside.copied.trim();
      if (pasted || countWords(came) >= 8) { if (!own) count.pasted += won; } else count.typed += won;
    }

    // New letters look like what they replace, or like the one before them, unless the pen says something else. A phone's
    // keyboard may send a whole word again to change one letter of it: the letters that stay keep their look.
    if (came && pasted && came === outside.copied) looked.push([fromB, toB, outside.looks]);
    else if (came && !app && !quiet) {
      const most = Math.min(gone.length, came.length);
      let start = 0, end = 0;
      while (start < most && gone[start] === came[start]) start++;
      while (end < most - start && gone[gone.length - 1 - end] === came[came.length - 1 - end]) end++;
      const at = fromA + start, look = pen ?? (at < toA - end ? lookAt(m.looks, at) : at ? lookAt(m.looks, at - 1) : 0);
      looked.push([fromB, fromB + start, cutOut(m.looks, fromA, at)], [fromB + start, toB - end, [[0, came.length, look]]], [toB - end, toB, cutOut(m.looks, toA - end, toA)]);
    }
    pen = came || quiet ? null : lookAt(m.looks, fromA);

    const lastWord = (from, to) => from + /\S*\s*$/.exec(after.sliceString(from, to)).index;
    if (came) {
      added.push([fromB, toB]);
      const goesOn = typing && (!gone || corrected), first = goesOn ? run.first : undefined;
      if (goesOn && FINISHED.test(came)) finished = { ...run, to: fromB };
      const from = goesOn ? run.from : fromB, to = goesOn ? Math.max(toB, tr.changes.mapPos(run.to, 1)) : toB, word = lastWord(from, to);
      run = app || pasted || quiet ? null : { from, word, to };
      if (first === word) run.first = word;
      if (corrected && takenApart(gone, came)) run.whole = { at: fromB, text: whole };
    } else if (typing) {
      const to = run.to - (toA - fromA), alone = to === run.word && toA === to + 1 && !m.ghosts.some(g => g.pos === toA);
      run = { from: run.from, word: lastWord(run.from, to), to };
      if (alone) run.first = to;
    } else run = tr.isUserEvent('delete.forward') ? { ahead: fromB } : null;
  }, true);

  // A cut takes in the crossed-out words that were already inside it, in reading order.
  let ghosts = [], next = 0;
  const upTo = pos => { for (; next < m.ghosts.length && m.ghosts[next].pos <= pos; next++) ghosts.push({ ...m.ghosts[next], pos: tr.changes.mapPos(m.ghosts[next].pos, -1) }); };
  for (const c of cuts) {
    upTo(c.fromA);
    const parts = [], cut = (a, b) => [(b > a && c.whole) || before.sliceString(a, b), toLetters(m.looks, a, b)];
    let at = c.fromA;
    for (; next < m.ghosts.length && m.ghosts[next].pos <= c.toA; next++) { const g = m.ghosts[next], [text, look] = cut(at, g.pos); parts.push([text + g.text, look + lettersOf(g)]); at = g.pos; }
    parts.push(cut(at, c.toA));
    if (c.goesOn && ghosts.length) { const g = ghosts.pop(); parts[0] = [g.text + parts[0][0], lettersOf(g) + parts[0][1]]; }
    const joined = [];
    for (const [text, look] of parts) {
      const last = joined[joined.length - 1];
      if (!text) continue;
      if (last && !touch(last[0], text)) { last[0] += text; last[1] += look; } else joined.push([text, look]);
    }
    for (const [text, look] of joined) ghosts.push(ghost(c.at, text, look));
  }
  upTo(before.length);

  if (finished) {
    const first = finished.first === undefined ? -1 : ghosts.findLastIndex(g => g.pos === finished.first && g.text.length === 1);
    if (first >= 0) { ghosts.splice(first, 1); if (outside.recording) { count.typed--; count.cut--; } }
    const word = after.sliceString(finished.word, finished.to);
    ghosts = ghosts.filter(g => {
      const start = word.slice(0, Math.max(0, g.pos - finished.word));
      return g.pos > finished.to || !/\S$/.test(start) || !typo(start, g.text, word);
    });
  }

  const kept = m.added.map(([a, b]) => [tr.changes.mapPos(a, 1), tr.changes.mapPos(b, -1)]);
  const looks = looked.reduce((l, [from, to, piece]) => layOver(l, from, to, piece), follow(m.looks, tr.changes));
  return { ghosts, added: tidy([...kept, ...added]), looks, count, run, pen };
}

export const marks = StateField.define({
  create: () => nothing,
  update(m, tr) {
    let set = null;
    for (const e of tr.effects) if (e.is(setMarks)) set = e.value;
    if (set) return set;
    let next = tr.docChanged ? step(m, tr) : m;
    // Tapping somewhere else ends the word you were typing, and puts the pen down.
    if (!tr.docChanged && tr.selection && !tr.newSelection.eq(tr.startState.selection)) next = { ...m, pen: null, run: m.run && tr.newSelection.main.head === m.run.to ? m.run : null };
    for (const e of tr.effects) {
      if (e.is(setLooks)) next = { ...next, looks: layOver(next.looks, e.value.from, e.value.to, e.value.looks), pen: null };
      if (e.is(setPen)) next = { ...next, pen: e.value };
    }
    return next;
  },
});

// Undo gives the marks back exactly as they were.
const undoMarks = invertedEffects.of(tr =>
  tr.docChanged || tr.effects.some(e => e.is(setMarks) || e.is(setLooks)) ? [setMarks.of({ ...tr.startState.field(marks), run: null, pen: null })] : []);

const LONG = 280;
export const ghostText = text => {
  if (text.length <= LONG) return text;
  const more = countWords(text.slice(200));
  return `${text.slice(0, 200).trimEnd()}… (${more} more ${more === 1 ? 'word' : 'words'})`;
};

export const lookClass = look => [look & ITALIC && 'italic', look & BOLD && 'bold'].filter(Boolean).join(' ');

class Ghost extends WidgetType {
  constructor({ text, look }) { super(); this.text = text; this.look = look; }
  eq(other) { return other.text === this.text && other.look === this.look; }
  toDOM() {
    const s = document.createElement('span');
    s.className = 'ghost';
    s.setAttribute('role', 'button');
    const start = /^\n*/.exec(this.text)[0].length, text = ghostText(this.text.replace(/^\n+|\n+$/g, '')); // a crossed-out Enter at either end would only draw an empty line
    s.setAttribute('aria-label', `Crossed out: ${text}`);
    if (!this.look) s.textContent = text;
    else for (const [words, look] of pieces(text, fromLetters(this.look.slice(start, start + text.length)))) { const e = s.appendChild(document.createElement('span')); e.className = lookClass(look); e.textContent = words; }
    return s;
  }
  ignoreEvent() { return false; }
}

const draw = (m, show) => {
  if (!show.on) return Decoration.none;
  const all = m.ghosts.filter(g => g.text.trim()).map(g => Decoration.widget({ widget: new Ghost(g), side: -1 }).range(g.pos));
  if (show.fresh) for (const [a, b] of m.added) all.push(Decoration.mark({ class: 'fresh' }).range(a, b));
  return Decoration.set(all, true);
};

// Which marks to draw: { on, fresh }. In a first draft every word is new, so "fresh" waits for the second.
export const shown = StateField.define({
  create: () => ({ on: true, fresh: false, deco: Decoration.none }),
  update(v, tr) {
    let next = v;
    for (const e of tr.effects) if (e.is(showMarks)) next = { ...next, ...e.value };
    const m = tr.state.field(marks);
    if (next === v && m.ghosts === tr.startState.field(marks).ghosts && m.added === tr.startState.field(marks).added && !tr.docChanged) return v;
    return { ...next, deco: draw(m, next) };
  },
  provide: f => EditorView.decorations.from(f, v => v.deco),
});

// Chrome on Android before version 126: holding Backspace down right after a crossed-out word skipped letters, because
// the browser spent every other press on the crossed-out word itself. So there, the app does that press.
const heldDown = ViewPlugin.define(view => {
  const press = e => {
    const { empty, head } = view.state.selection.main;
    if (e.keyCode !== 8 || e.isComposing || e.ctrlKey || e.altKey || e.metaKey || view.contentDOM.editContext || !/Android.*Chrome/.test(navigator.userAgent)) return;
    if (!empty || !view.state.field(marks).ghosts.some(g => g.pos === head)) return;
    e.preventDefault(); e.stopImmediatePropagation(); deleteCharBackward(view);
  };
  view.contentDOM.addEventListener('keydown', press, true);
  return { destroy() { view.contentDOM.removeEventListener('keydown', press, true); } };
});

// Italic and bold are drawn whether the marks are hidden or not.
const drawLooks = looks => Decoration.set(looks.map(([a, b, look]) => Decoration.mark({ class: lookClass(look) }).range(a, b)));

export function marksExtension(start, show) {
  return [
    // Opened right after an italic word, the page goes on plain: a pen that was put down isn't saved.
    marks.init(({ selection: { main: { head } } }) => { const looks = (start && start.looks) || []; return { ...nothing, ...start, looks, run: null, pen: looks.some(l => l[1] === head) ? 0 : null }; }),
    EditorView.decorations.compute([marks], state => drawLooks(state.field(marks).looks)),
    shown.init(state => ({ ...show, deco: draw(state.field(marks), show) })),
    undoMarks,
    heldDown,
  ];
}

// Tapping a crossed-out word offers two things: put it back, or take it off the page.
export function putBack(view, index) {
  const m = view.state.field(marks), g = m.ghosts[index], { doc } = view.state;
  if (!g) return;
  // A whole word gets a space after it, when another word comes next.
  const starts = /^\s/.test(g.text) || !/\S/.test(doc.sliceString(Math.max(0, g.pos - 1), g.pos));
  const text = starts && /\S$/.test(g.text) && /[\p{L}\p{N}]/u.test(doc.sliceString(g.pos, g.pos + 1)) ? `${g.text} ` : g.text;
  const spec = view.state.changes({ from: g.pos, insert: text }), moved = move(m, spec);
  moved.looks = layOver(moved.looks, g.pos, g.pos + text.length, fromLetters(g.look || ''));
  moved.ghosts = m.ghosts.flatMap((x, i) => (i === index ? [] : [{ ...x, pos: spec.mapPos(x.pos, i < index ? -1 : 1) }]));
  view.dispatch({ changes: spec, selection: { anchor: g.pos + text.length }, effects: setMarks.of(moved), annotations: broughtBack.of(true), userEvent: 'input.putback' });
}
export function takeOff(view, index) {
  const m = view.state.field(marks);
  view.dispatch({ effects: setMarks.of({ ...m, ghosts: m.ghosts.filter((_, i) => i !== index) }), userEvent: 'delete.mark' });
}
