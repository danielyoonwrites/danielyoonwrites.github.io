// The Next Word: starts the app and shows the screen for the address.
// Plain JavaScript, no build step. The screens are in screens.js, the lessons in lessons/, and the hands-on
// parts in widgets/. When any file changes, run tests/new-version.mjs, so phones don't keep an old copy.
import { h, fill, tell } from './dom.js?v=1';
import { saving } from './store.js?v=1';
import { arrived, here } from './path.js?v=1';
import * as S from './screens.js?v=1';

const NAME = 'The Next Word';
const screen = document.querySelector('#screen');

// What the address after the # stands for.
function find() {
  const [, name, a, b] = location.hash.split('/').map(decodeURIComponent);
  if (name === 'part') return S.part(+a);
  if (name === 'lesson') return S.lessonAt(a, +b);
  if (name === 'practice') return S.practice();
  if (name === 'tools') return a ? S.tool(a) : S.tools();
  if (name === 'words') return S.words(a);
  if (name === 'about') return S.about(redraw);
  return S.learn();
}

function show() {
  let x;
  try { x = find() || S.learn(); } catch (e) {
    console.error(e);
    x = { title: 'Something went wrong', tab: 'learn', el: h('div', { class: 'text' }, h('h1', { tabindex: '-1' }, 'This screen didn’t open'), h('p', null, 'Your progress is safe. Load the page again, and if it happens again, go back to the lessons.'), h('div', { class: 'row' }, h('button', { type: 'button', class: 'main', onclick: () => location.reload() }, 'Load it again'), h('a', { class: 'second', href: '#/' }, 'All the lessons'))) };
  }
  document.title = x.title ? `${x.title} | ${NAME}` : NAME;
  document.body.classList.toggle('in-lesson', Boolean(x.lesson));
  for (const a of document.querySelectorAll('nav.main-nav a[data-tab]')) {
    if (a.dataset.tab === x.tab) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  }
  document.querySelector('#nosave').hidden = saving;
  fill(screen, x.el);
  return x;
}

// Somewhere new starts at the top. Going back returns to where you were.
const places = new Map();
let lastY = 0;
addEventListener('scroll', () => { lastY = scrollY; }, { passive: true });
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

addEventListener('hashchange', () => {
  places.set(here(), lastY);
  const how = arrived(location.hash.startsWith('#/lesson/'));
  const x = show();
  scrollTo(0, how === 'back' ? places.get(here()) || 0 : 0);
  (toSpot(x) || screen.querySelector('h1'))?.focus({ preventScroll: true });
});

// A word that a link asked for is brought into view.
function toSpot(x) {
  const spot = x.here && document.getElementById(x.here);
  if (spot) spot.scrollIntoView({ block: 'center' });
  return spot;
}

document.querySelector('.skip').addEventListener('click', () => screen.querySelector('h1')?.focus());

function redraw(said) { show(); scrollTo(0, 0); screen.querySelector('h1')?.focus({ preventScroll: true }); if (said) tell(said); }

// Two quick taps on one spot count as one. After a tap, another button often comes up in the same place,
// and a second tap out of habit would press it. The word machine's words are the exception: tap them as fast as you like.
const QUICK = 450, SAME_SPOT = 24;
let tapped = null;
addEventListener('click', (e) => {
  if (!e.detail || e.target.closest?.('.guess-row')) return; // no detail: it came from a keyboard
  const since = tapped ? e.timeStamp - tapped.at : Infinity;
  if (since > 30 && since < QUICK && Math.hypot(e.clientX - tapped.x, e.clientY - tapped.y) < SAME_SPOT) { e.preventDefault(); e.stopImmediatePropagation(); return; }
  tapped = e.target.closest?.('a[href], button, [role=button], summary, label, input, textarea') ? { at: e.timeStamp, x: e.clientX, y: e.clientY } : null;
}, true);

// Many parts draw themselves again when you press something, and the button you pressed is made new. Put the keyboard
// back on it, or on the part itself if that button is gone, so that the next Tab doesn't start over from the top.
addEventListener('click', (e) => {
  const path = e.composedPath().filter((x) => x.matches);
  const was = path.find((x) => x.matches('button, [role=button]')), part = path.find((x) => x.matches('.desk, .hero'));
  if (!was || !part || was.isConnected || document.activeElement !== document.body) return;
  const now = [...part.querySelectorAll('button, [role=button]')].find((x) => x.textContent === was.textContent && x.getAttribute('aria-label') === was.getAttribute('aria-label'));
  (now || part).focus({ preventScroll: true });
});

toSpot(show());
