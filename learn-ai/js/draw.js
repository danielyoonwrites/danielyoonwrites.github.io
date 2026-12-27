// Drawings of AI setups. The boxes hold real text, so they can be read aloud and enlarged.
import { h, s } from './dom.js?v=1';

// ---- A setup: what goes on the desk, the model, and what happens to the words ----
export function setup({ desk, shape, out, caption }) {
  return h('figure', { class: 'setup' },
    h('div', { class: 'd-desk' }, h('span', { class: 'label' }, 'On the desk'), h('ul', null, desk.map((t) => h('li', null, t)))),
    h('div', { class: 'd-model' }, h('strong', null, 'The model'), shape && h('span', null, shape)),
    h('ol', { class: 'd-out' }, out.map((o) => h('li', { class: o.lock ? 'lock' : null }, o.lock && h('span', { class: 'unseen' }, 'Lock: '), o.t))),
    caption && h('figcaption', null, caption));
}

// ---- Small maps of the six arrangements ----
// A box is [name, left, top, width]. Everything is drawn in a 320-wide space.
const HIGH = 36;
export const MAPS = {
  chain: { tall: 60, boxes: { a: ['Outline', 2, 12, 84], b: ['Check', 118, 12, 84, 'gate'], c: ['Write it', 234, 12, 84] }, lines: [['a', 'b'], ['b', 'c']] },
  route: { tall: 150, boxes: { a: ['Which kind?', 2, 57, 104], b: ['Refunds', 200, 6, 116], c: ['Broken items', 200, 57, 116], d: ['All the rest', 200, 108, 116] }, lines: [['a', 'b'], ['a', 'c'], ['a', 'd']] },
  side: { tall: 150, boxes: { a: ['Money', 104, 6, 92], b: ['Dates', 104, 57, 92], c: ['Ways out', 104, 108, 92], z: ['One report', 232, 57, 86], s: ['Contract', 2, 57, 74, 'paper'] }, lines: [['s', 'a'], ['s', 'b'], ['s', 'c'], ['a', 'z'], ['b', 'z'], ['c', 'z']] },
  lead: { tall: 150, boxes: { s: ['The lead', 2, 57, 78], a: ['Helper', 112, 6, 84, 'maybe'], b: ['Helper', 112, 57, 84, 'maybe'], c: ['Helper', 112, 108, 84, 'maybe'], z: ['The lead', 238, 57, 80] }, lines: [['s', 'a'], ['s', 'b'], ['s', 'c'], ['a', 'z'], ['b', 'z'], ['c', 'z']] },
  loop: { tall: 112, boxes: { a: ['Writer', 2, 38, 84], b: ['Checker', 134, 38, 84], c: ['Done', 254, 38, 64, 'paper'] }, lines: [['a', 'b', 'over'], ['b', 'a', 'under', 'not yet'], ['b', 'c']] },
  agent: { tall: 112, boxes: { a: ['Model', 2, 38, 84], b: ['The world', 134, 38, 92, 'paper'], c: ['Done', 258, 38, 60, 'paper'] }, lines: [['a', 'b', 'over', 'acts'], ['b', 'a', 'under', 'sees what happened'], ['a', 'c', 'far', '']] },
};
export function arrangement(id, words) {
  const m = MAPS[id];
  const mid = (k) => { const [, x, y, w] = m.boxes[k]; return { x, y, w, r: x + w, cx: x + w / 2, cy: y + HIGH / 2 }; };
  const path = ([from, to, how]) => {
    const a = mid(from), b = mid(to);
    if (how === 'over') return `M${a.cx + 14},${a.y} C${a.cx + 26},${a.y - 26} ${b.cx - 26},${b.y - 26} ${b.cx - 10},${b.y - 3}`;
    if (how === 'under') return `M${a.cx - 14},${a.y + HIGH} C${a.cx - 26},${a.y + HIGH + 26} ${b.cx + 26},${b.y + HIGH + 26} ${b.cx + 10},${b.y + HIGH + 3}`;
    if (how === 'far') return `M${a.cx - 18},${a.y} C${a.cx},${a.y - 48} ${b.cx - 30},${b.y - 48} ${b.cx},${b.y - 3}`;
    const x = a.r, X = b.x - 4;
    return a.cy === b.cy ? `M${x},${a.cy} L${X},${b.cy}` : `M${x},${a.cy} C${x + 18},${a.cy} ${X - 20},${b.cy} ${X},${b.cy}`;
  };
  const tag = `tip-${id}`;
  return h('figure', { class: 'arrangement' }, s('svg', { viewBox: `0 0 320 ${m.tall}`, role: 'img', 'aria-label': words },
    s('defs', null, s('marker', { id: tag, viewBox: '0 0 8 8', refX: 6, refY: 4, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' }, s('path', { d: 'M0,0 L8,4 L0,8 z', class: 'tip' }))),
    m.lines.map((l) => s('path', { d: path(l), class: 'wire', 'marker-end': `url(#${tag})` })),
    m.lines.filter((l) => l[3]).map((l) => { const a = mid(l[0]), b = mid(l[1]); const up = l[2] === 'over'; return s('text', { class: 'small', 'text-anchor': 'middle', x: (a.cx + b.cx) / 2, y: up ? a.y - 23 : a.y + HIGH + 34 }, l[3]); }),
    Object.values(m.boxes).map(([t, x, y, w, kind]) => s('g', { class: `node ${kind || ''}` }, s('rect', { x, y, width: w, height: HIGH, rx: 4 }), s('text', { x: x + w / 2, y: y + HIGH / 2 + 5, 'text-anchor': 'middle' }, t)))));
}
