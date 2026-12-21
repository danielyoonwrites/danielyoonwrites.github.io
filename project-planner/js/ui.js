// Building blocks for every screen: making elements, sheets, short messages, dates in words.
// Text always goes in as text, never as HTML, so nothing anyone types or pastes can run as code.

import { DAY, toNum, weekday, day, daysText } from './engine.js?v=1';
export { day };

// h('button', { class: 'main', on: { click: … } }, 'Save') makes one element.
export function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'on') for (const [name, fn] of Object.entries(v)) el.addEventListener(name, fn);
    else if (k === 'style') for (const [name, value] of Object.entries(v)) el.style.setProperty(name, value);
    else if (k === 'value') el.value = v;
    else if (k === 'checked' || k === 'disabled' || k === 'open' || k === 'selected') el[k] = !!v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  return add(el, kids);
}
const add = (el, kids) => { el.append(...kids.flat(9).filter(k => k || k === 0)); return el; };
// Empty an element and fill it again. Anything false or missing is left out.
export const fill = (el, ...kids) => { el.replaceChildren(); return add(el, kids); };
export const button = (label, click, props = {}) => h('button', { type: 'button', ...props, on: { click } }, label);
export const link = (label, href, props = {}) => h('a', { href, ...(href.startsWith('http') ? { target: '_blank', rel: 'noopener' } : {}), ...props }, label);

// ---------- Icons: plain lines, 24 by 24 ----------
const SHAPES = {
  back: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7', close: 'M6 6l12 12M18 6L6 18', plus: 'M12 5v14M5 12h14', check: 'M5 12.5l4.5 4.5L19 7.5',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  plan: 'M4 6h9M4 12h12M9 18h11', tasks: 'M4 6.5l1.5 1.5L8 5M4 13.5l1.5 1.5L8 12M12 7h8M12 14h8M12 20h8M4.5 20h.01', notes: 'M6 4h9l4 4v12H6zM9 12h7M9 16h5', coach: 'M12 6.5C10 5 7 4.5 4 5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5c-3-.5-6 0-8 1.5zM12 6.5v13',
};
export function icon(name, size = 24) {
  const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg'), path = document.createElementNS(ns, 'path');
  for (const [k, v] of Object.entries({ viewBox: '0 0 24 24', width: size, height: size, fill: 'none', stroke: 'currentColor', 'stroke-width': name === 'more' ? 3 : 1.75, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' })) svg.setAttribute(k, v);
  path.setAttribute('d', SHAPES[name]); svg.append(path);
  return svg;
}

// ---------- Highlighted words: "the [critical path|critical-path]" ----------
let openTerm = () => {};
export const onTerm = fn => { openTerm = fn; };
// A link and not a button, because a button can't wrap onto a second line.
export function term(label, id) {
  const show = e => { e.preventDefault(); e.stopPropagation(); openTerm(id); };
  return h('a', { class: 'term', href: '#/words', role: 'button', on: { click: show, keydown: e => { if (e.key === ' ') show(e); } } }, label);
}
export function rich(text) {
  const out = []; let last = 0;
  for (const m of text.matchAll(/\[([^|\]]+)\|([a-z-]+)\]/g)) { out.push(text.slice(last, m.index), term(m[1], m[2])); last = m.index + m[0].length; }
  return [...out, text.slice(last)].filter(Boolean);
}

// ---------- Dates and counts in words ----------
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const LONG_DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const dayWithName = iso => `${DAYS[weekday(iso)]}, ${day(iso)}`;
export function range(a, b) {
  if (!b || a === b) return day(a);
  if (a.slice(0, 7) === b.slice(0, 7) && day(a).length < 7) return `${day(a)}–${+b.slice(8)}`;
  return `${day(a)} – ${day(b)}`;
}
export function howLongAgo(iso, now) { const n = toNum(now) - toNum(iso); return n === 0 ? 'today' : n === 1 ? 'yesterday' : n > 0 ? `${n} days ago` : n === -1 ? 'tomorrow' : `in ${-n} days`; }
export const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

// How a plan stands, in a few words: when it finishes, or, when everything leads up to an event, the room before it.
// Whole days only: half a day over is nothing to promise, but half a day short is still short.
const whole = m => count(Math.floor(m / DAY), 'day'), room = m => m < 0 ? `${daysText(m)} short` : m < DAY ? 'Nothing to spare' : `${whole(m)} to spare`;
export const standing = plan => plan.goal && plan.margin !== null ? room(plan.margin) : `Finishes ${day(plan.finishDate)}`;
// How much one task can move, in a few words.
export const slack = (p, plan, a) => a.critical ? 'Can’t slip' : a.past ? `Comes after “${p.tasks.find(t => t.id === plan.goal.id).name}”` : `Can wait until ${day(a.latestEndDate)}`;
// What a change does: how the plan stands now, and how it stood before if that's different. `better` says which way it went.
export function moved(was, is) {
  const now = is.finishDate ? standing(is) : '';
  if (!now || !was.finishDate || !!was.goal !== !!is.goal || standing(was) === now) return { now, before: '', better: false };
  const better = is.goal ? is.margin > was.margin : is.finishDate < was.finishDate, m = was.margin;
  return { now, better, before: is.goal ? `${better ? 'up' : 'down'} from ${m < 0 ? room(m) : m < DAY ? 'nothing' : is.margin < 0 ? room(m) : whole(m)}` : `${better ? 'up from' : 'moved from'} ${day(was.finishDate)}` };
}

// ---------- Fold-outs. They remember if they were open when the screen is drawn again. ----------
const folds = new Map();
export function fold(id, label, content, { open = false, extra, cls = '' } = {}) {
  const isOpen = folds.has(id) ? folds.get(id) : open;
  const el = h('details', { class: `fold ${cls}`.trim(), open: isOpen, 'data-key': `fold-${id}` }, h('summary', {}, h('span', { class: 'fold-name' }, label), extra && h('span', { class: 'fold-extra' }, extra), icon('next', 20)), h('div', { class: 'fold-in' }, content));
  el.addEventListener('toggle', () => folds.set(id, el.open));
  return el;
}

// ---------- One choice out of a few ----------
export function choices(label, options, value, pick, { cls = 'chips', key } = {}) {
  return h('div', { class: cls, role: 'group', 'aria-label': label }, options.map(([v, text, name]) =>
    button(text, () => pick(v), { 'aria-pressed': String(v === value), 'aria-label': name, 'data-key': key && `${key}-${v}` })));
}

// ---------- Sheets ----------
// A sheet slides over the screen. Each one is a step in the phone's history, so the phone's Back button closes it.
const sheets = [];
let afterClose = null, closing = false;          // closing: already on the way back, so a second tap does nothing
export const sheetIsOpen = () => sheets.length > 0;

export function sheet({ title, body, foot, onClose, cls = '' }) {
  const changing = typeof title === 'function', words = changing ? title() : title;          // a title that follows what's picked inside
  const box = h('dialog', { class: `sheet ${cls}`.trim(), 'aria-label': typeof words === 'string' ? words : 'Details' });
  const inside = h('div', { class: 'sheet-in' }), feet = foot && h('div', { class: 'sheet-foot' });
  const api = {
    box, onClose,
    close() { if (!closing) { closing = true; history.back(); } },
    draw() {
      const top = inside.scrollTop, key = box.contains(document.activeElement) ? document.activeElement.closest('[data-key]')?.getAttribute('data-key') : null;
      fill(inside, body(api)); if (changing) head.firstChild.textContent = title();
      if (foot) { fill(feet, foot(api)); feet.hidden = !feet.childNodes.length; }
      inside.scrollTop = top;
      if (key) inside.querySelector(`[data-key="${CSS.escape(key)}"]`)?.focus({ preventScroll: true });
    },
  };
  const head = h('div', { class: 'sheet-head' }, h('h2', { tabindex: '-1' }, words), button(icon('close'), api.close, { class: 'icon-button', 'aria-label': 'Close' }));
  box.append(head, inside, ...(foot ? [feet] : []));
  box.addEventListener('cancel', e => { if (e.target !== box) return; e.preventDefault(); api.close(); });      // the Escape key, and Back on newer phones
  box.addEventListener('close', () => { if (sheets.includes(api)) api.close(); });                               // closed by the browser itself
  box.addEventListener('pointerdown', e => { api.outside = e.target === box; });
  box.addEventListener('click', e => { if (e.target === box && api.outside) api.close(); });                     // a tap beside the sheet
  api.draw();
  document.body.append(box);
  box.showModal();
  head.firstChild.focus({ preventScroll: true });
  sheets.push(api);
  history.pushState({ sheet: sheets.length }, '');
  return api;
}
addEventListener('popstate', () => {
  closing = false;
  const depth = history.state?.sheet || 0;
  while (sheets.length > depth) { const s = sheets.pop(); if (s.box.open) s.box.close(); s.box.remove(); s.onClose?.(); }
  if (!sheets.length && afterClose) { const next = afterClose; afterClose = null; next(); }
});
// Do something once every sheet is closed (like opening another screen).
export function closeAll(then) {
  if (!sheets.length) return then?.();
  if (closing) return;
  closing = true; afterClose = then; history.go(-sheets.length);
}

// ---------- A short message at the bottom, with one thing you can do about it. A tap on its words puts it away. ----------
let gone, shownAt = 0;
export function toast(text, ...actions) {
  let el = document.querySelector('.toast');
  if (!el) { el = h('div', { class: 'toast', role: 'status' }); document.body.append(el); }
  clearTimeout(gone);
  const hide = () => { el.classList.remove('on'); clearTimeout(gone); };
  fill(el, h('span', { on: { click: hide } }, text), ...actions.filter(Boolean).map(([label, act]) => button(label, () => { hide(); act(); })));
  shownAt = performance.now();
  requestAnimationFrame(() => el.classList.add('on'));
  gone = setTimeout(hide, actions.length ? 9000 : 4000);
}
// On the way to another screen, an old message goes. One that was shown a moment ago is about that move, so it stays.
export const hideOldToast = () => { if (performance.now() - shownAt > 900) document.querySelector('.toast')?.classList.remove('on'); };

export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* older browsers, and some in-app ones */ }
  const box = h('textarea', { class: 'offscreen', readonly: true, value: text });
  (document.querySelector('dialog[open]:last-of-type') || document.body).append(box);
  box.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { /* no way to copy */ }
  box.remove(); return ok;
}
export function download(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type })), a = h('a', { href: url, download: name });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 30000);
}
export const fileName = (name, end) => `${name.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 50) || 'plan'}${end}`;
