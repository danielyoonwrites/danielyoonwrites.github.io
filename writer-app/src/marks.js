// The marks on the page: words that were crossed out, and words that are new since the last draft.
//
// The page itself only ever holds the clean text. A crossed-out word isn't in the text any more: it's
// kept beside it, with its place, and drawn there. So a phone's keyboard, undo and saving all work on
// plain text, and hiding the marks changes nothing.
import { StateField, StateEffect, Annotation } from '@codemirror/state';
import { Decoration, WidgetType, EditorView, ViewPlugin } from '@codemirror/view';
import { invertedEffects, deleteCharBackward } from '@codemirror/commands';
import { countWords } from './words.js';

export const nothing = { ghosts: [], added: [], count: { typed: 0, pasted: 0, cut: 0 }, run: null };

export const setMarks = StateEffect.define({ map: (m, changes) => move(m, changes) });
export const showMarks = StateEffect.define();
// For changes the app makes itself (bringing an old version back): marked on the page, not counted as typing.
export const broughtBack = Annotation.define();

// What the page needs to know from outside: whether the record is on, and the last words copied here.
export const outside = { recording: true, copied: '' };

const move = (m, changes) => ({
  ...m,
  ghosts: m.ghosts.map(g => ({ ...g, pos: changes.mapPos(g.pos, -1) })),
  added: tidy(m.added.map(([a, b]) => [changes.mapPos(a, 1), changes.mapPos(b, -1)])),
  run: null,
});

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
  const app = tr.annotation(broughtBack), pasted = tr.isUserEvent('input.paste') || tr.isUserEvent('input.drop');
  const count = { ...m.count }, added = [], cuts = [];
  let run = m.run, finished = null;

  tr.changes.iterChanges((fromA, toA, fromB, toB, inserted) => {
    const gone = before.sliceString(fromA, toA), came = inserted.toString();
    const typing = !app && !pasted && run && fromA >= run.from && toA <= run.to;
    // A phone's keyboard changes letters by itself: it corrects a word, or guesses again while you glide or dictate.
    // Nobody pressed Backspace, so that leaves no mark. When it takes a whole word away at once, somebody did.
    const guessing = tr.isUserEvent('input.type.compose'), inside = typing && gone && !tr.isUserEvent('delete') && (guessing || fromA >= run.word);
    const corrected = inside && (came || toA !== caret || (guessing && fromA > run.word && toA - fromA > 1));
    const whole = typing && run.whole && run.whole.at === fromA && toA === fromA + 1 ? run.whole.text : gone;
    if (gone && !corrected) cuts.push({ fromA, toA, at: fromB, whole: whole !== gone && whole, goesOn: run && run.ahead === fromA });

    if (!app && outside.recording) {
      const left = edge(before.sliceString(Math.max(0, fromA - 80), fromA), true), right = edge(before.sliceString(toA, toA + 80), false);
      const middle = countWords(left + right);
      const lost = countWords(left + gone + right) - middle, won = countWords(left + came + right) - middle;
      if (corrected) count.typed -= lost; else count.cut += lost;
      const own = outside.copied && came.trim() === outside.copied.trim();
      if (pasted || countWords(came) >= 8) { if (!own) count.pasted += won; } else count.typed += won;
    }

    const lastWord = (from, to) => from + /\S*\s*$/.exec(after.sliceString(from, to)).index;
    if (came) {
      added.push([fromB, toB]);
      const goesOn = typing && (!gone || corrected);
      if (goesOn && FINISHED.test(came)) finished = { ...run, to: fromB };
      const from = goesOn ? run.from : fromB, to = goesOn ? Math.max(toB, tr.changes.mapPos(run.to, 1)) : toB, word = lastWord(from, to);
      run = app || pasted ? null : { from, word, to };
      if (goesOn && m.run.first === word) run.first = word;
      if (corrected && takenApart(gone, came)) run.whole = { at: fromB, text: whole };
    } else if (typing) {
      const to = run.to - (toA - fromA), alone = to === run.word && toA === to + 1 && !m.ghosts.some(g => g.pos === toA);
      run = { from: run.from, word: lastWord(run.from, to), to };
      if (alone) run.first = to;
    } else run = tr.isUserEvent('delete.forward') ? { ahead: fromB } : null;
  }, true);

  // A cut takes in the crossed-out words that were already inside it, in reading order.
  let ghosts = [], next = 0;
  const upTo = pos => { for (; next < m.ghosts.length && m.ghosts[next].pos <= pos; next++) ghosts.push({ text: m.ghosts[next].text, pos: tr.changes.mapPos(m.ghosts[next].pos, -1) }); };
  for (const c of cuts) {
    upTo(c.fromA);
    const pieces = [], cut = (a, b) => (b > a && c.whole) || before.sliceString(a, b);
    let at = c.fromA;
    for (; next < m.ghosts.length && m.ghosts[next].pos <= c.toA; next++) { pieces.push(cut(at, m.ghosts[next].pos) + m.ghosts[next].text); at = m.ghosts[next].pos; }
    pieces.push(cut(at, c.toA));
    if (c.goesOn && ghosts.length) pieces[0] = ghosts.pop().text + pieces[0];
    let last = null;
    for (const text of pieces) {
      if (!text) continue;
      if (last && !touch(last.text, text)) last.text += text; else ghosts.push(last = { pos: c.at, text });
    }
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
  return { ghosts, added: tidy([...kept, ...added]), count, run };
}

export const marks = StateField.define({
  create: () => nothing,
  update(m, tr) {
    let set = null;
    for (const e of tr.effects) if (e.is(setMarks)) set = e.value;
    if (set) return set;
    if (tr.docChanged) return step(m, tr);
    // Tapping somewhere else ends the word you were typing.
    if (tr.selection && m.run && tr.newSelection.main.head !== m.run.to) return { ...m, run: null };
    return m;
  },
});

// Undo gives the marks back exactly as they were.
const undoMarks = invertedEffects.of(tr =>
  tr.docChanged || tr.effects.some(e => e.is(setMarks)) ? [setMarks.of({ ...tr.startState.field(marks), run: null })] : []);

const LONG = 280;
export const ghostText = text => {
  if (text.length <= LONG) return text;
  const more = countWords(text.slice(200));
  return `${text.slice(0, 200).trimEnd()}… (${more} more ${more === 1 ? 'word' : 'words'})`;
};

class Ghost extends WidgetType {
  constructor(text) { super(); this.text = text; }
  eq(other) { return other.text === this.text; }
  toDOM() {
    const s = document.createElement('span');
    s.className = 'ghost';
    s.setAttribute('role', 'button');
    const text = ghostText(this.text.replace(/^\n+|\n+$/g, '')); // a crossed-out Enter at either end would only draw an empty line
    s.setAttribute('aria-label', `Crossed out: ${text}`);
    s.textContent = text;
    return s;
  }
  ignoreEvent() { return false; }
}

const draw = (m, show) => {
  if (!show.on) return Decoration.none;
  const all = m.ghosts.filter(g => g.text.trim()).map(g => Decoration.widget({ widget: new Ghost(g.text), side: -1 }).range(g.pos));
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

export function marksExtension(start, show) {
  return [
    marks.init(() => ({ ...nothing, ...start, run: null })),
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
  moved.ghosts = m.ghosts.flatMap((x, i) => (i === index ? [] : [{ ...x, pos: spec.mapPos(x.pos, i < index ? -1 : 1) }]));
  view.dispatch({ changes: spec, selection: { anchor: g.pos + text.length }, effects: setMarks.of(moved), annotations: broughtBack.of(true), userEvent: 'input.putback' });
}
export function takeOff(view, index) {
  const m = view.state.field(marks);
  view.dispatch({ effects: setMarks.of({ ...m, ghosts: m.ghosts.filter((_, i) => i !== index) }), userEvent: 'delete.mark' });
}
