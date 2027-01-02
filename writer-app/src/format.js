// The formatting, all of it: italic, bold, a scene break and a simple list.
//
// Italic and bold are kept beside the text (looks.js). The other two are ordinary characters, so they're in every draft,
// backup and text file as they are: a scene break is a line with only "#", the way manuscripts mark one, and a line in a
// list starts with a dash and a space, the way a typewriter makes one.
import { EditorView, ViewPlugin, Decoration, keymap } from '@codemirror/view';
import { marks, setLooks, setPen, quietly, lookClass, outside } from './marks.js';
import { ITALIC, BOLD, lookAt, turn, cutOut, pieces } from './looks.js';

const DASH = '- ', BREAK = /^\s*(?:#|\*\s?\*\s?\*)\s*$/;

// ---- Italic and bold ----
// A button changes the words you selected, or the word your cursor is inside of. Anywhere else, it changes the pen: how
// the next letters look.
function reach(state) {
  const { from, to, empty, head } = state.selection.main;
  if (!empty) return { from, to };
  const line = state.doc.lineAt(head), at = head - line.from;
  const left = /[\p{L}\p{M}\p{N}'’]*$/u.exec(line.text.slice(0, at))[0].length, right = /^[\p{L}\p{M}\p{N}'’]*/u.exec(line.text.slice(at))[0].length;
  return left && right ? { from: head - left, to: head + right } : null;
}
const penNow = state => { const m = state.field(marks), { head } = state.selection.main; return m.pen ?? (head ? lookAt(m.looks, head - 1) : 0); };
export function isOn(state, bit) {
  const at = reach(state);
  if (!at) return (penNow(state) & bit) > 0;
  const words = pieces(state.sliceDoc(at.from, at.to), cutOut(state.field(marks).looks, at.from, at.to)).filter(([text]) => text.trim());
  return words.length > 0 && words.every(([, look]) => look & bit);
}
export function toggle(view, bit) {
  const { state } = view, at = reach(state), on = !isOn(state, bit);
  if (!at) view.dispatch({ effects: setPen.of(on ? penNow(state) | bit : penNow(state) & ~bit) });
  else view.dispatch({ effects: setLooks.of({ ...at, looks: turn(cutOut(state.field(marks).looks, at.from, at.to), 0, at.to - at.from, bit, on) }), userEvent: 'look' });
  return true;
}

// A phone's keyboard holds on to the word it's underlining, and would write it in the wrong place once the text around
// it changes. Leaving the page and coming right back makes it finish that word first.
function settle(view) { if (view.composing) { view.contentDOM.blur(); view.focus(); } }

// A dash or a # is never italic or bold itself.
const plain = (from, text) => setLooks.of({ from, to: from + text.length, looks: [] });

// ---- A scene break ----
// Goes where the cursor is, on a line of its own, and the next scene starts on the line after it.
export function sceneBreak(view) {
  settle(view);
  const { doc, selection } = view.state, { head } = selection.main, line = doc.lineAt(head);
  const before = line.text.slice(0, head - line.from).trimEnd(), after = line.text.slice(head - line.from).trimStart();
  if (!before && !after) { // one is enough
    let n = line.number - 1; while (n > 0 && !doc.line(n).text.trim()) n--;
    if (n > 0 && BREAK.test(doc.line(n).text)) return true;
  }
  const from = line.from + before.length, more = after || line.number === doc.lines; // otherwise the next line is already there
  const insert = `${before ? '\n' : ''}#${more ? '\n' : ''}`;
  view.dispatch({ changes: { from, to: line.to - after.length, insert }, selection: { anchor: from + insert.length + (more ? 0 : 1) }, effects: plain(from, insert), annotations: quietly.of(from < line.to - after.length), userEvent: 'input.type', scrollIntoView: true });
  return true;
}

// ---- A list ----
// The button turns the lines you're on into a list, or back. Enter starts the next one, and Enter on an empty one ends it.
const linesOf = state => { const { from, to } = state.selection.main, out = []; for (let n = state.doc.lineAt(from).number; n <= state.doc.lineAt(to).number; n++) out.push(state.doc.line(n)); return out.length > 1 ? out.filter(l => l.text.trim()) : out; };
export const inList = state => { const lines = linesOf(state); return lines.length > 0 && lines.every(l => l.text.startsWith(DASH)); };
export function list(view) {
  settle(view);
  const { state } = view, on = !inList(state), lines = linesOf(state).filter(l => l.text.startsWith(DASH) !== on);
  const changes = state.changes(lines.map(l => (on ? { from: l.from, insert: DASH } : { from: l.from, to: l.from + DASH.length })));
  view.dispatch({ changes, selection: state.selection.map(changes, 1), annotations: quietly.of(true), userEvent: 'input.list' });
  return true;
}
const atLine = state => { const { empty, head } = state.selection.main, line = state.doc.lineAt(head); return empty && line.text.startsWith(DASH) && head >= line.from + DASH.length ? { line, head } : null; };
const offDash = (view, line) => { view.dispatch({ changes: { from: line.from, to: line.from + DASH.length }, annotations: quietly.of(true), userEvent: 'input.list' }); return true; };
function enter(view) {
  const at = atLine(view.state);
  if (!at) return false;
  if (!at.line.text.slice(DASH.length).trim()) return offDash(view, at.line);
  view.dispatch({ changes: { from: at.head, insert: `\n${DASH}` }, selection: { anchor: at.head + 1 + DASH.length }, effects: [plain(at.head, `\n${DASH}`), setPen.of(penNow(view.state))], userEvent: 'input.type', scrollIntoView: true });
  return true;
}
function backspace(view) {
  const at = atLine(view.state);
  return at && at.head === at.line.from + DASH.length ? offDash(view, at.line) : false;
}

// ---- On the page ----
// A scene break sits in the middle of its line. In a list, the lines sit close together, and the second line of an item
// starts under the first one's words.
const lineLook = chapter => ViewPlugin.define(view => {
  const draw = ({ state, visibleRanges }) => {
    const out = [];
    for (const { from, to } of visibleRanges) for (let at = from; at <= to;) {
      const line = state.doc.lineAt(at), name = chapter ? BREAK.test(line.text) && 'scene' : line.text.startsWith(DASH) && (line.number < state.doc.lines && state.doc.line(line.number + 1).text.startsWith(DASH) ? 'item tight' : 'item');
      if (name) out.push(Decoration.line({ class: name }).range(line.from));
      at = line.to + 1;
    }
    return Decoration.set(out);
  };
  return { deco: draw(view), update(u) { if (u.docChanged || u.viewportChanged) this.deco = draw(u.view); } };
}, { decorations: v => v.deco });

// Copied words keep their italic and bold, here and in apps that can show them, like Google Docs or an email.
export function remember(state) {
  const { from, to } = state.selection.main;
  if (to > from) { outside.copied = state.sliceDoc(from, to); outside.looks = cutOut(state.field(marks).looks, from, to); }
}
const copy = cut => (e, view) => {
  const { from, to } = view.state.selection.main;
  remember(view.state);
  if (from === to || !e.clipboardData || !outside.looks.length) return false;
  const box = document.createElement('div');
  let start = 0;
  for (const line of outside.copied.split('\n')) {
    const p = box.appendChild(document.createElement('p'));
    for (const [words, look] of pieces(outside.copied, outside.looks, start, start + line.length)) {
      let e = p;
      for (const [bit, tag] of [[ITALIC, 'i'], [BOLD, 'b']]) if (look & bit) e = e.appendChild(document.createElement(tag));
      e.append(words);
    }
    start += line.length + 1;
  }
  e.clipboardData.setData('text/plain', outside.copied); e.clipboardData.setData('text/html', box.innerHTML);
  if (cut) view.dispatch({ changes: { from, to }, selection: { anchor: from }, userEvent: 'delete.cut', scrollIntoView: true });
  return true;
};

export const formatExtension = chapter => [
  keymap.of([
    { key: 'Mod-i', run: v => toggle(v, ITALIC), preventDefault: true }, { key: 'Mod-b', run: v => toggle(v, BOLD), preventDefault: true },
    ...(chapter ? [] : [{ key: 'Enter', run: enter }, { key: 'Backspace', run: backspace }]),
  ]),
  lineLook(chapter),
  EditorView.domEventHandlers({ copy: copy(false), cut: copy(true) }),
];
// The same pieces for the screens that show a draft: [words, class].
export const shownPieces = (text, looks, from, to) => pieces(text, looks || [], from, to).map(([words, look]) => [words, lookClass(look)]);
export { ITALIC, BOLD };
