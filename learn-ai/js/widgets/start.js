// Hands-on parts for getting started: choosing an app, a practice chat, and six first jobs.
import { h, fill, rich, button, calm } from '../dom.js?v=1';
import { icon } from '../draw.js?v=1';
import { store } from '../store.js?v=1';
import { take } from './basic.js?v=1';

// ---- Choosing an app ----
// The makers' names are the ones that the two stores show. Seen December 27, 2026.
// `web` is what the button opens. `maker` and `also` are for whoever wants the phone app later.
export const APPS = [
  { id: 'chatgpt', name: 'ChatGPT', by: 'OpenAI', web: 'https://chatgpt.com/', note: 'Rated 13 and up in Apple’s store. It may show ads.', maker: '**OpenAI** in Google’s store, and **OpenAI OpCo, LLC** in Apple’s' },
  { id: 'claude', name: 'Claude', by: 'Anthropic', web: 'https://claude.ai/', note: 'You have to be 18 or older.', maker: '**Anthropic PBC** in both stores' },
  { id: 'gemini', name: 'Gemini', by: 'Google', web: 'https://gemini.google.com/', note: 'You have to be 13, or older in some countries.', maker: '**Google LLC** in Google’s store, and **Google** in Apple’s', also: 'On an Android phone, this app takes the place of Google Assistant. You can switch back in the settings.' },
];
const mine = () => APPS.find((a) => a.id === store.kept('app'));
export const hasApp = () => Boolean(store.kept('app'));

// The link that sits beside "Copy this," once somebody has chosen an app.
export function openApp(cls = 'second') {
  const a = mine();
  return a ? h('a', { class: cls, href: a.web, target: '_blank', rel: 'noopener' }, `Open ${a.name}`) : null;
}

export function apps(spec, ctx = {}) {
  const after = h('div', { class: 'answer', 'aria-live': 'polite' });
  const rows = [...APPS, { id: 'other', name: 'I already use another one' }].map((a) => {
    const b = button([h('strong', null, a.name), a.by && ` by ${a.by}`, a.note && h('span', null, a.note)], () => { store.keep('app', a.id); draw(); ctx.done?.(); }, { class: 'slip choice' });
    b.dataset.app = a.id;
    return h('li', null, b);
  });
  const draw = () => {
    const id = store.kept('app'), a = mine();
    rows.forEach((r) => { const b = r.firstChild; b.setAttribute('aria-pressed', String(b.dataset.app === id)); });
    if (a) fill(after, h('p', { class: 'after' }, 'It’s a website, ', h('strong', null, new URL(a.web).host), ', so there’s nothing to install. If it asks you to sign in or make an account, that’s normal.'),
      h('div', { class: 'row' }, openApp()),
      h('p', { class: 'after' }, h('strong', null, 'If you’d like the phone app later: '), 'get it from your phone’s own store, and check the maker’s name first. It’s ', rich(a.maker), '.', a.also && ` ${a.also}`));
    else fill(after, id && h('p', { class: 'after' }, 'Then stay with it. The requests in these lessons are in plain words, so you can paste them there too.'));
  };
  draw();
  if (hasApp()) ctx.done?.();
  return h('div', { class: 'apps' }, h('ul', { class: 'choices' }, rows), after);
}

// ---- A practice chat ----
const GOLDFISH = 'Names for a goldfish';
const TURNS = [['Give me three names for a goldfish.', 'Bubbles, Finn and Sunny.'], ['Funnier, please.', 'Captain Soggy, Professor Bubbles and Kevin.']];
const STEPS = [
  { tap: 'send', ask: 'There’s a message waiting in the box. Send it.', look: 'Look for Send.' },
  { tap: 'send', said: 'You wrote, and it answered. That’s a chat.', ask: 'Not what you hoped for? Say so. Send the next one.', look: 'Look for Send.' },
  { tap: 'new', said: 'You didn’t have to say “goldfish” again. It can still see what’s above.', ask: 'Now you have a question about your phone bill. That’s a new subject, so start a new chat.', look: 'Look for New chat.' },
  { tap: 'menu', said: 'A clean page. The goldfish won’t be in the way of your phone bill.', ask: 'So where did the goldfish go? Your old chats are behind the three lines.', look: 'Look for the three lines, at the top.' },
  { tap: 'old', said: 'Here’s the list.', ask: 'Open the one about the goldfish.', look: 'Tap “Names for a goldfish.”' },
  { tap: 'plus', said: 'Nothing was lost.', ask: 'You’d like it to see a photo of the tank. That’s behind the plus sign.', look: 'Look for the plus sign, by the box.' },
];
const DOES = { send: 'Send is for what’s in the box.', new: 'That starts a new chat.', menu: 'That opens the list of your chats.', plus: 'That adds a photo or a file.', old: 'That’s the chat you had.' };

export function rehearse(spec, ctx = {}) {
  let at = 0;
  const count = h('p', { class: 'count' });
  const ask = h('div', { class: 'guide', tabindex: '-1', 'aria-live': 'polite' });
  const body = h('div', { class: 'chat-body' });
  const text = h('p', { class: 'chat-text' });
  const more = h('ul', { class: 'chat-more' }, h('li', null, 'Photos'), h('li', null, 'Files'));
  const end = h('div', { class: 'answer' });
  const say = (first, second) => fill(ask, first && h('p', { class: 'after' }, first), second && h('p', { class: 'ask' }, second));

  const press = (what) => {
    const now = STEPS[at];
    if (!now) return;
    if (what !== now.tap) { say(`${DOES[what]} ${now.look}`, now.ask); return; }
    at++;
    draw();
    chat.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' }); // it grows as you go
    if (what === 'old') ask.focus({ preventScroll: true }); // the button that was pressed is gone
  };
  const top = h('div', { class: 'chat-top' }, button(icon('menu'), () => press('menu'), { 'aria-label': 'Your chats' }), h('span', null, 'Practice chat'), button('New chat', () => press('new')));
  const plus = button(icon('plus'), () => press('plus'), { 'aria-label': 'Add a photo or a file' });
  const foot = h('div', { class: 'chat-box' }, text, more, h('div', null, plus, button('Send', () => press('send'), { class: 'chat-send' })));

  function draw() {
    const now = STEPS[at];
    const turns = at < 3 ? TURNS.slice(0, at) : at > 4 ? TURNS : [];
    count.textContent = now ? `${at + 1} of ${STEPS.length}` : 'Done';
    fill(body, at === 4
      ? [h('p', { class: 'label' }, 'Your chats'), button(GOLDFISH, () => press('old'), { class: 'slip chat-old' })]
      : turns.length ? turns.map(([you, it]) => [h('p', { class: 'bubble you' }, h('span', { class: 'who' }, 'You: '), you), h('p', { class: 'bubble it' }, h('span', { class: 'who' }, 'Practice answer: '), it)])
        : at === 3 ? h('p', { class: 'chat-empty' }, 'A new chat') : null);
    text.textContent = TURNS[at]?.[0] || '';
    text.hidden = !text.textContent;
    more.hidden = Boolean(now);
    if (now) { say(now.said, now.ask); fill(end); return; }
    say('Photos and files go along with your message, so that it can see them too.', 'That’s all of it. The real ones look a little different, and put these buttons in other places.');
    fill(end, button('Do it again', () => { at = 0; draw(); ask.focus({ preventScroll: true }); }, { class: 'quiet' }));
    ctx.done?.();
  }
  const chat = h('div', { class: 'chat-window', role: 'group', 'aria-label': 'A practice chat' }, top, body, foot);
  draw();
  return h('div', { class: 'rehearse' }, count, ask, chat,
    h('p', { class: 'count' }, 'Nothing you tap in here leaves this page.'), end);
}

// ---- Six first jobs, each with a request to copy ----
export function jobs(spec, ctx = {}) {
  const box = h('div', { class: 'job', 'aria-live': 'polite' });
  const chips = spec.jobs.map((j) => {
    const b = button(j.label, () => {
      chips.forEach((c) => c.setAttribute('aria-pressed', String(c === b)));
      fill(box, take({ text: j.text, beside: openApp() }), h('p', { class: 'after' }, h('strong', null, 'Did it work? '), rich(j.tell)));
      ctx.done?.();
    }, { class: 'chip', 'aria-pressed': 'false' });
    return b;
  });
  return h('div', { class: 'jobs' }, h('div', { class: 'chips', role: 'group', 'aria-label': 'Jobs' }, chips), box);
}
