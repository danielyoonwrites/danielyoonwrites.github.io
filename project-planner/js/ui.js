// Building blocks for every screen: making elements, sheets, short messages, dates in words.
// Text always goes in as text, never as HTML, so nothing anyone types or pastes can run as code.

import { DAY, toNum, weekday, day, daysText } from './engine.js?v=10';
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
export const standing = plan => plan.paused ? 'Everything left is on hold' : plan.goal && plan.margin !== null ? room(plan.margin) : `Finishes ${day(plan.finishDate)}`;
// How much one task can move, in a few words.
export const slack = (p, plan, a) => a.critical ? 'Can’t slip' : a.past ? `Comes after “${p.tasks.find(t => t.id === plan.goal.id).name}”` : `Can ${a.wait ? 'take' : 'wait'} until ${day(a.latestEndDate)}`;
// What a change does: how the plan stands now, and how it stood before if that's different. `better` says which way it went.
export function moved(was, is) {
  const now = is.finishDate || is.paused ? standing(is) : '';
  if (!is.finishDate || !was.finishDate || !!was.goal !== !!is.goal || standing(was) === now) return { now, before: '', better: false };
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

export const unfold = id => folds.set(id, true);          // it's open the next time it's drawn

// ---------- Keeping the focus ----------
// Remembers what has the focus, to find it again once everything is drawn anew: by its key, or else by what it is and says.
// If it's gone, the button or link that came before it. (Never another field: that would bring up a phone's keyboard.)
export function remember(place, el = document.activeElement) {
  if (!el || el === place || !place.contains(el)) return () => null;
  const says = x => x.getAttribute('data-key') || [x.tagName, x.textContent, x.getAttribute('aria-label')].join('|'), PRESS = 'a[href], button, summary', tag = el.tagName, mine = says(el);
  const before = [...place.querySelectorAll(PRESS)].filter(x => x !== el && x.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING).map(says).reverse();
  return now => { const same = [...now.querySelectorAll(tag)].find(x => says(x) === mine); if (same) return same;
    const all = new Map([...now.querySelectorAll(PRESS)].map(x => [says(x), x])); return all.get(before.find(x => all.has(x))) || null; };
}

// ---------- For somebody who listens to the screen ----------
// Says what has changed, without showing or moving anything. Every sheet has its own place for it: what's behind an open sheet is silent.
const voice = () => h('p', { class: 'visually-hidden', role: 'status' }), pageVoice = document.body.appendChild(voice());
export function announce(text) { const el = sheets.at(-1)?.voice || pageVoice; el.textContent = ''; setTimeout(() => { el.textContent = text; }, 100); }       // emptied first, so the same words are said again

// ---------- A date, picked or typed ----------
// While somebody is still typing (no day yet, or a year like 2, 20, 202), nothing happens. A date left half typed goes back to the last whole one.
let inUse = null;          // the field being typed in: between its month and its day, the browser says for a moment that nothing has the focus
export function dateBox(label, value, pick, { required, ...props } = {}) {
  let last = value || ''; const good = el => el.value ? el.value >= el.min && el.value <= el.max : !required && !el.validity.badInput;
  const take = el => { if (good(el) && el.value !== last) { last = el.value; pick(last || null); } };
  return h('input', { type: 'date', min: '2000-01-01', max: '2099-12-31', required, value: last, 'aria-label': label, ...props, on: {
    change: e => { inUse = e.target; take(e.target); inUse = null; }, blur: e => { if (good(e.target)) take(e.target); else e.target.value = last; } } });
}

// ---------- One choice out of a few ----------
export function choices(label, options, value, pick, { cls = 'chips', key } = {}) {
  return h('div', { class: cls, role: 'group', 'aria-label': label }, options.map(([v, text, name]) =>
    button(text, () => pick(v), { 'aria-pressed': String(v === value), 'aria-label': name, 'data-key': key && `${key}-${v}` })));
}

// ---------- Sheets ----------
// A sheet slides over the screen. Each one is a step in the phone's history, so the phone's Back button closes it.
const sheets = [];
let afterClose = null, closing = false, named = 0;          // closing: already on the way back, so a second tap does nothing
export const sheetIsOpen = () => sheets.length > 0;

// While a finger or a mouse button is down, or Tab is moving on, a sheet holds still. Leaving a field can change what the sheet
// says, and a button that's replaced in the middle of a press loses the tap. The sheet is drawn again right after.
let still = false; const toDraw = new Set();
const letGo = () => { still = false; for (const s of [...toDraw]) s.draw(); };
addEventListener('mousedown', e => { if (!e.button) still = true; }, true);
for (const name of ['mouseup', 'dragend']) addEventListener(name, () => setTimeout(letGo), true);
addEventListener('click', () => { still = false; }, true);
addEventListener('keydown', e => { if (e.key === 'Tab') { still = true; setTimeout(letGo); } }, true);

// ---------- Where Back leads ----------
// Every address gets a number in the browser's history. So the Back arrow knows whether there's a screen of this app behind this one (then it goes
// there) or not, like after a link right to it. Then the screen above takes its place, so Back never leads around in a circle.
const number = () => history.state?.n || 0; if (history.state?.n === undefined) history.replaceState({ n: 0 }, '');          // the first one, or a reload with a sheet open
let latest = number(), instead = false; const screens = new Map([[latest, location.hash]]);          // number → address, for the ones since the last reload
export const countScreen = () => { if (history.state) latest = number(); else history.replaceState({ n: instead ? latest : ++latest }, ''); instead = false; screens.set(latest, location.hash); };
export const goInstead = href => { instead = location.hash !== href; location.replace(href); };          // another screen in place of this one
// `exact`: only to the screen above, like from one step to the step before it, even if another one is behind this one.
export const goBack = (above, exact) => { if (number() && !(exact && behind() !== undefined && behind() !== above)) history.back(); else goInstead(above); };
export const behind = () => screens.get(latest - 1);          // the address of the screen behind this one, if it's known (the first screen has an empty one)
// Goes back past every screen that `skip` says yes to
export const goBackPast = skip => { let n = 1; while (n < number() && skip(screens.get(number() - n) || '')) n++; history.go(-n); };

// ---------- Two quick taps ----------
// Some people tap twice out of habit, or once more when a slow phone doesn't answer right away. By then something else may be under the finger, and a
// second tap on the same button would take back what the first one did. So two quick taps on one spot count as one. Only the Back arrow takes two:
// it's on every screen, and “Back, Back” means two screens. (A tap that hit nothing isn't a first one. A label sends its tap on to its box right away.)
const QUICK = 500, SAME_SPOT = 24, AT_ONCE = 30;          // milliseconds, pixels (half a button), and milliseconds again: no finger is that quick
const isBack = el => !!el.closest('.head [aria-label=Back]'), isSomething = el => el.matches('dialog') || !!el.closest('a[href], button, summary, label, input, select, textarea, .toast span');
let tapped = null;
addEventListener('click', e => {
  const { target, timeStamp: at, clientX: x, clientY: y } = e, since = tapped ? at - tapped.at : Infinity; if (!e.detail || since < AT_ONCE) return;          // no detail: it's from a keyboard
  if (since < QUICK && Math.hypot(x - tapped.x, y - tapped.y) < SAME_SPOT && !(tapped.back && isBack(target))) { e.preventDefault(); e.stopImmediatePropagation(); }
  else tapped = isSomething(target) ? { at, x, y, back: isBack(target) } : null;
}, true);

// Puts new content into a sheet, except for the field somebody is typing in: that one stays, and everything around it changes.
// (A date field that's replaced after its month would send the day into the month again.) False means it couldn't be done.
function fillAround(was, now, field, twin) {
  const path = (el, top) => { const out = []; for (; el && el !== top; el = el.parentNode) out.unshift(el); return out; }, a = path(field, was), b = path(twin, now);
  if (a.length !== b.length || a.some((el, i) => el.tagName !== b[i].tagName)) return false;
  let from = was, to = now;
  a.forEach((el, i) => {
    while (from.firstChild !== el) from.firstChild.remove();
    while (el.nextSibling) el.nextSibling.remove();
    while (to.firstChild !== b[i]) from.insertBefore(to.firstChild, el);
    while (b[i].nextSibling) from.append(b[i].nextSibling);
    [from, to] = [el, b[i]];
  });
  if (field.type !== 'date' && field.value !== twin.value) field.value = twin.value;
  return true;
}

export function sheet({ title, body, foot, onClose, cls = '' }) {
  const changing = typeof title === 'function', words = changing ? title() : title, id = `sheet-${++named}`;          // a title that follows what's picked inside
  const box = h('dialog', { class: `sheet ${cls}`.trim(), 'aria-labelledby': id });
  const inside = h('div', { class: 'sheet-in' }), feet = foot && h('div', { class: 'sheet-foot' });
  const api = {
    box, onClose, voice: voice(),
    close() { if (!closing) { closing = true; history.back(); } },
    draw() {
      if (still) return void toDraw.add(api);
      toDraw.delete(api);
      const top = inside.scrollTop, at = inUse && box.contains(inUse) ? inUse : document.activeElement, below = !!feet?.contains(at), find = remember(inside, at);
      const next = h('div', {}, body(api)), twin = find(next);
      const typing = twin && twin !== at && at.matches('input:not([type=checkbox]), textarea');
      if (!typing || !fillAround(inside, next, at, twin)) { inside.replaceChildren(...next.childNodes); if (twin) twin.focus({ preventScroll: true }); }
      if (changing) head.firstChild.textContent = title();
      if (foot) { fill(feet, foot(api)); feet.hidden = !feet.childNodes.length; if (below) feet.querySelector('.main')?.focus({ preventScroll: true }); }
      inside.scrollTop = top;
    },
  };
  const head = h('div', { class: 'sheet-head' }, h('h2', { tabindex: '-1', id }, words), button(icon('close'), api.close, { class: 'icon-button', 'aria-label': 'Close' }));
  box.append(head, inside, ...(foot ? [feet] : []), api.voice);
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
  const depth = history.state?.sheet || 0, any = sheets.length > 0;
  while (sheets.length > depth) { const s = sheets.pop(); toDraw.delete(s); if (s.box.open) s.box.close(); s.box.remove(); s.onClose?.(); }
  if (any && !sheets.length) dispatchEvent(new Event('sheets-closed'));
  if (!sheets.length && afterClose) { const next = afterClose; afterClose = null; next(); }
});
// Do something once every sheet is closed (like opening another screen).
export function closeAll(then) {
  if (!sheets.length) return then?.();
  if (closing) return;
  closing = true; afterClose = then; history.go(-sheets.length);
}

// ---------- A short message at the bottom, with one thing you can do about it. A tap on its words puts it away. ----------
let gone, coming, shownAt = 0;
export const hideToast = () => { cancelAnimationFrame(coming); clearTimeout(gone); document.querySelectorAll('.toast').forEach(t => t.classList.remove('on')); };
export function toast(text, ...actions) {
  hideToast(); let used = false;          // two quick taps on “Undo” are one
  const place = sheets.at(-1)?.box || document.body; let el = place.querySelector(':scope > .toast');             // on top of an open sheet, never behind it
  if (!el) { el = h('div', { class: 'toast', role: 'status' }); place.append(el); }
  fill(el, h('span', { on: { click: hideToast } }, text), ...actions.filter(Boolean).map(([label, act]) => button(label, () => { if (used) return; used = true; hideToast(); act(); })));
  shownAt = performance.now();
  coming = requestAnimationFrame(() => el.classList.add('on'));
  gone = setTimeout(hideToast, actions.length ? 9000 : 4000);
}
// On the way to another screen, an old message goes. One that was shown a moment ago is about that move, so it stays.
export const hideOldToast = () => { if (performance.now() - shownAt > 900) hideToast(); };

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
