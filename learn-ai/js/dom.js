// Small helpers for building the page. Everything typed or loaded goes in as plain text, never as HTML.

const SVG = 'http://www.w3.org/2000/svg';

function dress(el, props) {
  for (const [k, v] of Object.entries(props || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') el.setAttribute('class', v);
    else if (k === 'style') Object.entries(v).forEach(([p, x]) => el.style.setProperty(p, x));
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'value' || k === 'checked' || k === 'disabled' || k === 'hidden') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  return el;
}

function add(el, kids) {
  for (const kid of kids.flat(Infinity)) if (kid !== null && kid !== undefined && kid !== false) el.append(kid);
  return el;
}

export const h = (tag, props, ...kids) => add(dress(document.createElement(tag), props), kids);
export const s = (tag, props, ...kids) => add(dress(document.createElementNS(SVG, tag), props), kids);
export const fill = (el, ...kids) => { el.replaceChildren(); return add(el, kids); };

// Lesson text can hold **a term** and *a title*. Nothing else is special.
export function rich(text) {
  return String(text).split(/(\*\*[^*]+\*\*|\*[^*]+\*)/).filter(Boolean).map((part) => {
    if (part.startsWith('**')) return h('strong', null, part.slice(2, -2));
    if (part.startsWith('*')) return h('em', null, part.slice(1, -1));
    return part;
  });
}
export const paras = (list, cls) => [list].flat().filter(Boolean).map((t) => h('p', cls ? { class: cls } : null, rich(t)));

export const button = (label, act, props = {}) => h('button', { type: 'button', ...props, onclick: act }, label);

// A phrase you can press inside a sentence. A real button can't break across lines, so this is a span that acts like one.
export function phrase(text, act, props = {}) {
  const el = h('span', { role: 'button', tabindex: '0', ...props }, text);
  el.addEventListener('click', act);
  el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(e); } });
  return el;
}

// Says something out loud to people using a screen reader, without moving anything on screen.
let voice;
export function tell(text) {
  if (!voice) { voice = h('div', { class: 'unseen', role: 'status', 'aria-live': 'polite' }); document.body.append(voice); }
  voice.textContent = '';
  setTimeout(() => { voice.textContent = text; }, 60);
}

export const percent = (share) => {
  const n = share * 100;
  if (n > 0 && n < 1) return 'under 1%';
  if (n > 99 && n < 100) return 'over 99%';
  return `${Math.round(n)}%`;
};

// The app's one bold idea: the heavier the word, the likelier. 200 is the thinnest letter, 800 the heaviest.
export const heavy = (share) => Math.round(200 + 600 * Math.min(1, share / 0.5) ** 0.6);
export const weigh = (el, share) => { el.style.setProperty('font-weight', heavy(share)); el.style.setProperty('--share', Math.max(0.004, share)); return el; };

export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const wait = (ms) => new Promise((done) => setTimeout(done, ms));
export const number = (n) => Math.round(n).toLocaleString('en-US');

export function shuffle(list, random = Math.random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export async function copy(text, btn, said = 'Copied') {
  let ok = true;
  try { await navigator.clipboard.writeText(text); } catch {
    const box = h('textarea', { class: 'unseen', readonly: true }, text);
    document.body.append(box);
    box.select();
    ok = document.execCommand('copy');
    box.remove();
  }
  const was = btn.dataset.label || btn.textContent;
  btn.dataset.label = was;
  btn.textContent = ok ? said : 'Couldn’t copy. Press and hold the text instead.';
  tell(btn.textContent);
  clearTimeout(btn.timer);
  btn.timer = setTimeout(() => { btn.textContent = was; }, 2400);
}
