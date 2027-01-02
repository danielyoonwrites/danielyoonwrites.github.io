// The simple hands-on parts that many lessons share.
import { h, fill, rich, paras, button, phrase, shuffle, tell, copy, number } from '../dom.js?v=1';

// The label on every answer that was written for a lesson. No AI is running here, so it doesn't pretend to be one.
export const WRITTEN = 'An AI might write';

// A few lines of text, each its own paragraph.
export const lines = (text) => [text].flat().flatMap((t) => t.split('\n').filter((x) => x.trim())).map((t) => h('p', null, rich(t)));

// Something to look at before you decide: a notice, a letter, a few entries in a log.
export function panel(show) {
  if (!show) return null;
  return h('div', { class: 'slip panel' }, h('span', { class: 'who' }, show.label),
    show.lines && lines(show.lines),
    show.pairs && h('dl', null, show.pairs.map(([note, entry]) => h('div', null, h('dt', null, note), h('dd', { class: entry ? null : 'blank' }, entry || h('span', { class: 'unseen' }, 'not filled in yet'))))));
}

const mark = (ok) => h('span', { class: `mark ${ok ? 'yes' : 'no'}` }, ok ? 'Yes' : 'Not quite');
export const say = (ok, text) => h('p', { class: `because ${ok ? 'good' : 'bad'}`, tabindex: '-1' }, mark(ok), ' ', rich(text));

// One question, a few answers. Every answer explains itself; a wrong one leaves the others open.
export function pick(spec, ctx = {}) {
  const box = h('div', { class: 'pick' });
  const list = spec.inOrder ? spec.options : shuffle(spec.options);
  let first = true;
  const rows = list.map((o) => {
    const b = button(rich(o.text), () => {
      if (b.getAttribute('aria-disabled') === 'true') return;
      const ok = Boolean(o.right);
      if (first) { first = false; ctx.answered?.(ok); }
      b.classList.add(ok ? 'right' : 'wrong');
      b.setAttribute('aria-disabled', 'true');
      if (ok) rows.forEach((r) => r.querySelector('button').setAttribute('aria-disabled', 'true'));
      const why = say(ok, o.because);
      row.append(why);
      tell(`${ok ? 'Yes' : 'Not quite'}. ${o.because.replace(/\*/g, '')}`);
      if (ok) ctx.done?.();
    }, { class: 'slip choice' });
    const row = h('li', null, b);
    return row;
  });
  const shown = panel(spec.show);
  if (shown) box.append(shown);
  if (spec.ask) box.append(h('p', { class: 'ask' }, rich(spec.ask)));
  box.append(h('ul', { class: 'choices' }, rows));
  return box;
}

// Things to put in two or three groups, one at a time.
export function sort(spec, ctx = {}) {
  const box = h('div', { class: 'sort' });
  const items = spec.inOrder ? spec.items : shuffle(spec.items);
  const name = (id) => spec.bins.find((b) => b.id === id).label;
  const chosen = [];
  let at = 0;

  function one() {
    const it = items[at];
    const answer = h('div', { class: 'answer' });
    const bins = spec.bins.map((b) => button(b.label, () => {
      const ok = [it.bin].flat().includes(b.id);
      chosen.push({ it, ok });
      const why = say(ok, `${ok ? '' : `**${name([it.bin].flat()[0])}.** `}${it.because}`);
      const next = button(at + 1 < items.length ? 'Next one' : 'See them all', () => { at++; at < items.length ? one() : end(); box.querySelector('.slip, .sorted')?.focus?.(); }, { class: 'main' });
      fill(answer, why, next);
      tell(`${ok ? 'Yes' : 'Not quite'}. ${it.because.replace(/\*/g, '')}`);
      next.focus({ preventScroll: true });
    }, { class: 'bin' }));
    fill(answer, h('div', { class: 'bins' }, bins));
    fill(box, spec.ask && h('p', { class: 'ask' }, rich(spec.ask)),
      h('p', { class: 'count' }, `${at + 1} of ${items.length}`),
      h('div', { class: `slip big${it.quote ? ' claim' : ''}`, tabindex: '-1' }, h('p', null, rich(it.text)),
        it.quote && h('blockquote', null, h('p', null, `“${it.quote}”`), h('cite', null, it.by))), answer);
  }

  function end() {
    ctx.done?.();
    fill(box, h('div', { class: 'sorted', tabindex: '-1' }, spec.bins.map((b) => h('div', null, h('h2', { class: 'head' }, b.label),
      h('ul', null, items.filter((i) => [i.bin].flat()[0] === b.id).map((i) => h('li', null, rich(i.text))))))),
    spec.end && h('p', { class: 'after' }, rich(spec.end)),
    button('Do it again', () => { at = 0; chosen.length = 0; one(); }, { class: 'quiet' }));
  }
  one();
  return box;
}

// A piece of writing where some parts matter. Tap them. `mode: 'cover'` blacks them out.
export function spot(spec, ctx = {}) {
  const hits = spec.text.flat().filter((t) => t.hit).length;
  const found = new Set();
  const note = h('p', { class: 'after', 'aria-live': 'polite' }, rich(spec.start || `Find ${hits}.`));
  const tally = h('p', { class: 'count', hidden: hits === 1 }, `0 of ${hits} found`);
  const all = [];

  const make = (t, i) => {
    if (typeof t === 'string') return t;
    const b = phrase(t.t, () => act(false), { class: 'tap', 'aria-pressed': 'false' });
    const act = (shown) => {
      const before = found.size;
      if (t.hit) {
        found.add(t);
        b.classList.add('hit', spec.mode === 'cover' ? 'cover' : 'ring');
        b.setAttribute('aria-pressed', 'true');
        if (spec.mode === 'cover') { b.textContent = t.to || '[removed]'; }
      } else b.classList.add('miss');
      tally.textContent = `${found.size} of ${hits} found`;
      if (found.size) rest.textContent = 'Show me the rest';
      if (!shown) fill(note, rich(t.note));
      if (found.size === hits) { rest.hidden = true; ctx.done?.(); if (!shown && before < hits) fill(note, rich(t.note), ' ', rich(spec.end || '')); }
    };
    all.push({ t, act });
    return b;
  };
  const text = h('div', { class: spec.look === 'answer' ? 'bubble it text' : 'slip text' }, spec.look === 'answer' && h('span', { class: 'who' }, WRITTEN), (Array.isArray(spec.text[0]) ? spec.text : [spec.text]).map((line) => h('p', null, line.map(make))));
  const rest = button('Show me', () => {
    all.filter((x) => x.t.hit && !found.has(x.t)).forEach((x) => x.act(true));
    fill(note, rich(spec.end || ''));
    rest.hidden = true;
  }, { class: 'quiet' });
  return h('div', { class: 'spot' }, panel(spec.show), spec.ask && h('p', { class: 'ask' }, rich(spec.ask)), text, tally, note, rest);
}

// The same request written in different ways, with the answer each one gets.
export function compare(spec, ctx = {}) {
  const box = h('div', { class: 'compare' });
  const seen = new Set();
  const show = (i) => {
    seen.add(i);
    const r = spec.rows[i];
    fill(tabs, spec.rows.map((x, k) => button(x.label, () => { show(k); tabs.children[k].focus(); }, { class: 'tab', 'aria-pressed': String(k === i) })));
    fill(body,
      r.ask && h('div', { class: 'bubble you' }, h('span', { class: 'who' }, 'You'), lines(r.ask)),
      h('div', { class: 'bubble it' }, h('span', { class: 'who' }, WRITTEN), lines(r.answer)),
      r.note && h('p', { class: 'after' }, rich(r.note)));
    if (seen.size === spec.rows.length) ctx.done?.();
  };
  const tabs = h('div', { class: 'tabs', role: 'group', 'aria-label': 'Versions' });
  const body = h('div', { class: 'body', 'aria-live': 'polite' });
  fill(box, panel(spec.show), tabs, body);
  show(0);
  return box;
}

// Switches that add something to a request. The answer changes with each.
export function build(spec, ctx = {}) {
  const on = new Set();
  const ask = h('div', { class: 'bubble you' });
  const answer = h('div', { class: 'bubble it', 'aria-live': 'polite' });
  const draw = () => {
    fill(ask, h('span', { class: 'who' }, 'You'), h('p', null, rich(spec.base), spec.parts.filter((p) => on.has(p.id)).map((p) => [' ', h('mark', null, p.adds)])));
    fill(answer, h('span', { class: 'who' }, WRITTEN), lines(spec.answer(on)));
    if (on.size === spec.parts.length) ctx.done?.();
  };
  const chips = h('div', { class: 'chips' }, spec.parts.map((p) => {
    const b = button(p.label, () => { on.has(p.id) ? on.delete(p.id) : on.add(p.id); b.setAttribute('aria-pressed', String(on.has(p.id))); draw(); }, { class: 'chip', 'aria-pressed': 'false' });
    return b;
  }));
  draw();
  return h('div', { class: 'build' }, chips, ask, answer);
}

// Guess a number first, then see the real one.
export function guess(spec, ctx = {}) {
  const shown = (v) => (spec.show ? spec.show(v) : `${number(v)}${spec.unit || ''}`);
  const out = h('output', { class: 'huge' }, shown(spec.start));
  const slider = h('input', { type: 'range', min: spec.min, max: spec.max, step: spec.step || 1, value: spec.start, 'aria-label': spec.label || spec.ask, oninput: () => { out.textContent = shown(+slider.value); slider.setAttribute('aria-valuetext', shown(+slider.value)); } });
  slider.value = spec.start;
  const after = h('div', { class: 'answer', 'aria-live': 'polite' });
  const go = button('That’s my guess', () => {
    slider.disabled = true;
    go.remove();
    const span = spec.max - spec.min;
    const track = h('div', { class: 'track' },
      h('span', { class: 'pin yours', style: { left: `${((+slider.value - spec.min) / span) * 100}%` } }, h('i', null, 'You')),
      h('span', { class: 'pin real', style: { left: `${((spec.truth - spec.min) / span) * 100}%` } }, h('i', null, 'Real')));
    fill(after, track, h('p', { class: 'huge real' }, shown(spec.truth)), h('p', { class: 'after' }, rich(spec.after)));
    ctx.done?.();
  }, { class: 'main' });
  return h('div', { class: 'guess' }, spec.ask && h('p', { class: 'ask' }, rich(spec.ask)), out, slider, go, after);
}

// A few numbers side by side. The label and the number are always written out.
export function bars(spec) {
  const top = spec.max || Math.max(...spec.rows.map((r) => r.value));
  // On a phone, a long label and its number don't fit on one line. Then every row puts the number underneath.
  const long = spec.rows.some((r) => r.label.length + String(r.shown ?? r.value).length > 32);
  return h('div', { class: `bars${long ? ' long' : ''}` }, spec.ask && h('p', { class: 'ask' }, rich(spec.ask)),
    h('ul', null, spec.rows.map((r) => h('li', { class: r.tone || null },
      h('span', { class: 'label' }, rich(r.label)), h('span', { class: 'value' }, r.shown ?? number(r.value)),
      h('span', { class: 'bar' }, h('i', { style: { width: `${Math.max(0.6, (r.value / top) * 100)}%` } }))))),
    paras(spec.note, 'after'));
}

// Lines to keep or cut, like tidying a list of instructions.
export function trim(spec, ctx = {}) {
  const cuts = spec.lines.filter((l) => l.cut).length;
  const gone = new Set();
  const note = h('p', { class: 'after', 'aria-live': 'polite' }, rich(spec.start || ''));
  const tally = h('p', { class: 'count' });
  const rows = spec.lines.map((l) => {
    const b = h('button', { type: 'button', class: 'slip line', 'aria-pressed': 'false' }, rich(l.t));
    b.addEventListener('click', () => {
      if (!l.cut) { b.classList.add('stay'); fill(note, h('strong', null, 'Keep this one. '), rich(l.because)); return; }
      gone.add(l);
      b.classList.add('gone');
      b.setAttribute('aria-pressed', 'true');
      fill(note, h('strong', null, 'Cut. '), rich(l.because));
      count();
    });
    return h('li', null, b);
  });
  const count = () => {
    tally.textContent = `${spec.lines.length - gone.size} lines left`;
    if (gone.size === cuts) { fill(note, note.textContent, ' ', rich(spec.end || '')); ctx.done?.(); }
  };
  count();
  return h('div', { class: 'trim' }, spec.ask && h('p', { class: 'ask' }, rich(spec.ask)), h('ul', { class: 'lines' }, rows), tally, note);
}

// How to paste, for somebody who has never done it. A phone and a computer each get their own way.
export const howToPaste = () => (matchMedia('(hover: hover) and (pointer: fine)').matches
  ? 'Now click in the box where you type in your chat, and press Ctrl and V together. On a Mac, it’s Command and V.'
  : 'Now go to your chat. Touch and hold the box where you type, and tap Paste. If you don’t see Paste, tap the box once more.');

// Text to take away: a request to copy into a real AI chat. Words in [brackets] are for the person to fill in.
// `beside` is anything that belongs next to the copy button, like a link to the AI they use.
export function take(spec, ctx = {}) {
  const blanks = /\[[^\]]+\]/.test(spec.text);
  const next = h('p', { class: 'after', hidden: true });
  const b = button(spec.label || 'Copy this', () => { copy(spec.text, b); next.hidden = false; next.textContent = `${howToPaste()}${blanks ? ' Put your own words where the brackets are, and then send it.' : ''}`; ctx.done?.(); }, { class: 'main' });
  const line = (l) => l.split(/(\[[^\]]+\])/).filter(Boolean).map((x) => (x.startsWith('[') ? h('span', { class: 'fill-in' }, x) : x));
  return h('div', { class: 'take' }, h('div', { class: 'slip prompt' }, spec.text.split('\n').filter((l) => l.trim()).map((l) => h('p', null, line(l)))), blanks && h('p', { class: 'count' }, 'The brackets are for your own words.'), h('div', { class: 'row' }, b, spec.beside), next);
}
