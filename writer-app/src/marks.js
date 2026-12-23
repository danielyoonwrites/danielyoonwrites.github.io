// The marks on the page: words that were crossed out, and words that are new since the last draft.
//
// The page itself only ever holds the clean text. A crossed-out word isn't in the text any more: it's
// kept beside it, with its place, and drawn there. So a phone's keyboard, undo and saving all work on
// plain text, and hiding the marks changes nothing.
import { StateField, StateEffect, Annotation } from '@codemirror/state';
import { Decoration, WidgetType, EditorView } from '@codemirror/view';
import { invertedEffects } from '@codemirror/commands';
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

function step(m, tr) {
  const before = tr.startState.doc, after = tr.newDoc;
  const app = tr.annotation(broughtBack), pasted = tr.isUserEvent('input.paste') || tr.isUserEvent('input.drop');
  const count = { ...m.count }, added = [], cuts = [];
  let run = m.run;

  tr.changes.iterChanges((fromA, toA, fromB, toB, inserted) => {
    const gone = before.sliceString(fromA, toA), came = inserted.toString();
    // Fixing the word you're typing leaves no mark. Going back any further crosses words out.
    const typo = !app && run && gone && fromA >= run.word && toA <= run.to;
    if (gone && !typo) cuts.push({ fromA, toA, gone, at: fromB });

    if (!app && outside.recording) {
      const left = edge(before.sliceString(Math.max(0, fromA - 80), fromA), true), right = edge(before.sliceString(toA, toA + 80), false);
      const middle = countWords(left + right);
      const lost = countWords(left + gone + right) - middle, won = countWords(left + came + right) - middle;
      if (typo) count.typed -= lost; else count.cut += lost;
      const own = outside.copied && came.trim() === outside.copied.trim();
      if (pasted || countWords(came) >= 8) { if (!own) count.pasted += won; } else count.typed += won;
    }

    if (came) {
      added.push([fromB, toB]);
      const goesOn = run && !cuts.some(c => c.at === fromB) && fromA >= run.word && toA <= run.to;
      const start = goesOn ? run.from : fromB, end = goesOn ? Math.max(toB, tr.changes.mapPos(run.to, 1)) : toB;
      const typed = after.sliceString(start, end);
      run = app || pasted ? null : { from: start, word: start + /\S*\s*$/.exec(typed).index, to: end };
    } else if (typo) run = { ...run, to: run.to - (toA - fromA) };
    else run = null;
  }, true);

  // A cut takes in the crossed-out words that were already there, in reading order.
  let ghosts = [];
  const used = new Set();
  for (const c of cuts) {
    let text = '', at = c.fromA;
    m.ghosts.forEach((g, i) => {
      if (used.has(i) || g.pos < c.fromA || g.pos > c.toA) return;
      text += before.sliceString(at, g.pos) + g.text; at = g.pos; used.add(i);
    });
    ghosts.push({ pos: c.at, text: text + before.sliceString(at, c.toA) });
  }
  m.ghosts.forEach((g, i) => { if (!used.has(i)) ghosts.push({ ...g, pos: tr.changes.mapPos(g.pos, -1) }); });
  ghosts.sort((a, b) => a.pos - b.pos);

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
    s.setAttribute('aria-label', `Crossed out: ${ghostText(this.text)}`);
    s.textContent = ghostText(this.text);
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

export function marksExtension(start, show) {
  return [
    marks.init(() => ({ ...nothing, ...start, run: null })),
    shown.init(state => ({ ...show, deco: draw(state.field(marks), show) })),
    undoMarks,
  ];
}

// Tapping a crossed-out word offers two things: put it back, or take it off the page.
export function putBack(view, index) {
  const m = view.state.field(marks), g = m.ghosts[index];
  if (!g) return;
  const end = g.pos + g.text.length, ghosts = m.ghosts.filter((_, i) => i !== index);
  const spec = view.state.changes({ from: g.pos, insert: g.text });
  const moved = move({ ...m, ghosts }, spec);
  view.dispatch({ changes: spec, selection: { anchor: end }, effects: setMarks.of(moved), annotations: broughtBack.of(true), userEvent: 'input.putback' });
}
export function takeOff(view, index) {
  const m = view.state.field(marks);
  view.dispatch({ effects: setMarks.of({ ...m, ghosts: m.ghosts.filter((_, i) => i !== index) }), userEvent: 'delete.mark' });
}
