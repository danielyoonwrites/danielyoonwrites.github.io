// Things the person writes: a request and standing instructions, which are kept in this browser, and an answer
// in their own words, which isn't kept at all.
import { h, fill, rich, button, copy } from '../dom.js?v=1';
import { store } from '../store.js?v=1';
import { openApp } from './start.js?v=1';
import { lesson } from '../lessons/index.js?v=1';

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

// Explain it to a friend first, out loud or in the box. Then see which points you made, and where the others are.
export function retell(spec, ctx = {}) {
  const area = h('textarea', { rows: 4, 'aria-label': 'Your answer', placeholder: 'It’s a program that' });
  const after = h('div', { class: 'answer' });
  const compare = () => {
    const said = new Set();
    const tally = h('p', { class: 'after', 'aria-live': 'polite' });
    const count = () => {
      const left = [...new Set(spec.points.filter((p) => !said.has(p)).map((p) => p.at))];
      fill(tally, left.length ? [`You said ${said.size} of ${spec.points.length}. The rest is in `, left.map((id, i) => [i ? (i === left.length - 1 ? ' and ' : ', ') : '', h('a', { href: `#/lesson/${id}/1` }, `lesson ${lesson(id).n}`)]), '.'] : 'You said all of it. That’s part 1, in your own words.');
    };
    const list = h('ul', { class: 'choices' }, spec.points.map((p) => {
      const b = button(rich(p.t), () => { said.has(p) ? said.delete(p) : said.add(p); b.setAttribute('aria-pressed', String(said.has(p))); count(); }, { class: 'slip choice', 'aria-pressed': 'false' });
      return h('li', null, b);
    }));
    const one = button('Show me one way to say it', () => { const said1 = h('p', { class: 'after', tabindex: '-1' }, rich(spec.one)); one.replaceWith(said1); said1.focus({ preventScroll: true }); }, { class: 'quiet' });
    const ask = h('p', { class: 'ask', tabindex: '-1' }, 'Which of these did you say? Tap them.');
    count();
    fill(after, ask, list, tally, one);
    ask.focus({ preventScroll: true });
    ctx.done?.();
  };
  fill(after, button('I’ve said it', compare, { class: 'main' }));
  return h('div', { class: 'retell' }, area, after);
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
