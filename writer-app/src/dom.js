// Small pieces every screen uses. Text always goes in as text, never as HTML, so nothing typed can run.
export const $ = id => document.getElementById(id);
export function h(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'class') e.className = v;
    else if (k === 'value') e.value = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kids.flat(9).filter(x => x !== null && x !== undefined && x !== false));
  return e;
}
export const n = (count, one, many = one + 's') => `${count.toLocaleString('en-US')} ${count === 1 ? one : many}`;

const day = d => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
export function when(at) {
  const d = new Date(at), now = new Date(), days = Math.round((day(now) - day(d)) / 864e5);
  const time = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  if (days === 0) return `Today, ${time}`;
  if (days === 1) return `Yesterday, ${time}`;
  return `${longDate(d)}, ${time}`;
}
export const longDate = d => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', ...(d.getFullYear() === new Date().getFullYear() ? {} : { year: 'numeric' }) });
// "Tuesday, December 22, 2026", at the top of a diary page, and "Tue, Dec 22" where there's less room.
export const fullDate = d => d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
export const shortDate = d => `${d.toLocaleDateString('en-US', { weekday: 'short' })}, ${longDate(d)}`;
export const dateKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const fromKey = k => new Date(+k.slice(0, 4), k.slice(5, 7) - 1, +k.slice(8));

export function download(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = h('a', { href: url, download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
export const fileName = title => (title || 'Untitled book').replace(/[^\p{L}\p{N} _-]+/gu, '').trim().slice(0, 60) || 'book';

let timer;
export function toast(text, action, does) {
  const t = $('toast');
  clearTimeout(timer);
  t.replaceChildren(h('span', {}, text), action ? h('button', { onclick: () => { t.hidden = true; does(); } }, action) : '');
  t.hidden = false;
  timer = setTimeout(() => { t.hidden = true; }, action ? 9000 : 4500);
}
