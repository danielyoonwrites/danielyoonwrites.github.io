// Things the person writes and keeps: a request, and standing instructions. Saved in this browser only.
import { h, fill, button, copy } from '../dom.js?v=1';
import { store } from '../store.js?v=1';
import { openApp } from './start.js?v=1';

const REQUEST = [
  { id: 'need', label: 'What I need', hint: 'A two-minute toast for my brother’s wedding' },
  { id: 'know', label: 'What you should know', hint: 'His wife is named Priya. They met at a bus stop in the rain.' },
  { id: 'good', label: 'What good looks like', hint: 'Funny at first, then warm. Nothing that could be about anyone else.' },
  { id: 'like', label: 'An example to follow', hint: 'Paste one that you like' },
  { id: 'unsure', label: 'If you’re not sure', hint: 'Ask me before you write' },
];
const STANDING = [
  { id: 'me', label: 'About me', hint: 'I teach fourth grade, and half my students are learning English.' },
  { id: 'how', label: 'How I like my answers', hint: 'Plain words. Short paragraphs. Tell me when you’re not sure.' },
  { id: 'rules', label: 'Always, or never', hint: 'Never call the children “kiddos.”' },
];

const words = (t) => (t.match(/\S+/g) || []).length;

function boxes(name, list, { join, after, done }) {
  const text = { ...(store.kept(name) || {}) };
  const out = h('div', { class: 'slip prompt' });
  const note = h('p', { class: 'count', 'aria-live': 'polite' });
  const whole = () => join(list.filter((x) => (text[x.id] || '').trim()).map((x) => ({ ...x, text: text[x.id].trim() })));
  const copyIt = button('Copy it', () => { copy(whole(), copyIt); done?.(); }, { class: 'main' });
  const clear = button('Clear it', () => { list.forEach((x) => { delete text[x.id]; }); areas.forEach((a) => { a.value = ''; size(a); }); store.keep(name, undefined); draw(); areas[0].focus(); }, { class: 'quiet' });
  const foot = h('div', { class: 'written' });
  const size = (a) => { a.style.height = 'auto'; a.style.height = `${a.scrollHeight + 2}px`; };
  const draw = () => {
    const t = whole();
    fill(out, t.split('\n').filter((l) => l.trim()).map((l) => h('p', null, l)));
    note.textContent = t ? after(t) : 'Fill in one box to start.';
    fill(foot, t && out, note, t && h('div', { class: 'row' }, copyIt, openApp(), clear));
  };
  const areas = list.map((x) => {
    const a = h('textarea', { id: `${name}-${x.id}`, rows: 2, placeholder: x.hint, oninput: () => { text[x.id] = a.value; store.keep(name, text); size(a); draw(); if (list.filter((y) => (text[y.id] || '').trim()).length >= 2) done?.(); } });
    a.value = text[x.id] || '';
    return a;
  });
  draw();
  requestAnimationFrame(() => areas.forEach((a) => a.value && size(a)));
  return h('div', { class: 'boxes' }, list.map((x, i) => h('div', { class: 'field' }, h('label', { for: `${name}-${x.id}` }, x.label), areas[i])), foot);
}

export const request = (spec, ctx = {}) => boxes('request', REQUEST, {
  done: ctx.done,
  join: (got) => got.map((x) => (x.id === 'need' ? x.text : `${x.label}: ${x.text}`)).join('\n\n'),
  after: (t) => `${words(t)} words. Read it as if you were a stranger. Would you know what to do?`,
});

export const standing = (spec, ctx = {}) => boxes('standing', STANDING, {
  done: ctx.done,
  join: (got) => got.map((x) => x.text).join('\n\n'),
  after: (t) => { const n = words(t); return n > 120 ? `${n} words. That’s getting long, and all of it goes on the desk every time. What could go?` : `${n} words. Copy it into your app’s settings.`; },
});
