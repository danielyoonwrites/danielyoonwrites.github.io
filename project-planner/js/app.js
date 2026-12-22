// Starts the app: reads the address, draws the right screen, and draws it again when something changes.
//
//   #/            the first screen            #/learn, #/tips, #/words, #/practice, #/sources   the trainer
//   #/new/1…3     a new project               #/p/<id>, …/tasks, …/notes, …/coach               one project
//   #/owner       only Dan's: his passcode for AI drafts, and what they've cost

import { planFor } from './engine.js?v=3';
import { h, fill, button, icon, sheetIsOpen, hideOldToast, toast, remember, fold } from './ui.js?v=3';
import { homeScreen, newScreen, saveBackup, startOver } from './home.js?v=3';
import { planScreen, openMenu, go } from './plan.js?v=3';
import { tasksScreen } from './tasks.js?v=3';
import { notesScreen } from './notes.js?v=3';
import { learnScreen, tipsScreen, wordsScreen, practiceScreen, sourcesScreen, learnRows, openLesson } from './learn.js?v=3';
import { ownerScreen } from './owner.js?v=3';
import { checkPlan, STAYS } from './coach.js?v=3';
import * as state from './state.js?v=3';

const app = document.getElementById('app');

// ---------- The Coach screen: the plan check, then the trainer ----------
function coachScreen(id) {
  const p = state.project(id), plan = planFor(p, state.now()), found = checkPlan(p, plan, state.now());
  const fine = f => state.change(id, x => ({ ...x, fine: [...x.fine, ...(f.tasks.length ? f.tasks.map(t => `${f.rule}:${t}`) : [f.rule])], ...(f.rule === 'order' ? { unsure: undefined } : {}) }));
  const row = f => h('li', {}, h('h3', {}, f.title), h('p', {}, f.text), h('div', { class: 'row-buttons' }, button(f.fix.label, () => go(id, { ...f.fix, tasks: f.tasks }), { class: 'second' }), button('Why?', () => openLesson(f.lesson), { class: 'plain' }), !STAYS.has(f.rule) && button(f.no || 'It’s fine', () => fine(f), { class: 'plain' })));
  const SHOWN = 3;
  return { title: p.name, back: '#/', project: p, tab: 'coach', body: [
    h('section', { class: 'check' }, h('h2', {}, 'Plan check'), found.length ? [h('p', { class: 'hint' }, found.length > 1 ? `${found.length} things worth a look, the most urgent first.` : 'One thing worth a look.'), h('ul', { class: 'findings' }, found.slice(0, SHOWN).map(row)), found.length > SHOWN && fold(`check-${id}`, `${found.length - SHOWN} more`, h('ul', { class: 'findings' }, found.slice(SHOWN).map(row)))]
      : h('p', { class: 'reading' }, plan.allDone ? 'The project is finished. Nothing left to check.' : plan.paused ? 'Everything left is on hold, so there’s nothing to check right now.' : p.tasks.length ? 'Nothing stands out. The links, the lengths and the names all hold up.' : 'Add some tasks, and this will look them over.')),
    h('section', { class: 'home-learn' }, h('h2', {}, 'Learn as you go'), learnRows())] };
}

// ---------- From the address to a screen ----------
function screen() {
  const [, first, second, third] = (location.hash || '#/').split('/');
  if (first === 'p' && second && state.project(second)) return ({ tasks: tasksScreen, notes: notesScreen, coach: coachScreen }[third] || planScreen)(second);
  if (first === 'new') return newScreen(Math.min(3, Math.max(1, +second || 1)));
  if (first === 'learn') return learnScreen();
  if (first === 'tips') return tipsScreen(second);
  if (first === 'words') return wordsScreen();
  if (first === 'practice') return practiceScreen();
  if (first === 'sources') return sourcesScreen();
  if (first === 'owner') return ownerScreen();
  if (first !== undefined && first !== '') queueMicrotask(() => location.replace('#/'));
  return homeScreen();
}
// If a screen can't be drawn, it says so and leaves the ways out open. Never a blank page.
const stillSaved = () => state.notSaving() ? '' : ' Your plans are still saved.';
function screenThatFailed(e) {
  console.error(e); const [, first, id, tab] = location.hash.split('/'), p = first === 'p' && state.project(id), words = 'This screen didn’t open';
  return { title: words, back: '#/', ...(p ? { project: p, tab: TABS.some(t => t[0] === tab) ? tab : 'plan' } : {}), body: [p && h('h2', { class: 'big-answer' }, words),
    h('p', { class: 'reading' }, `The app made a mistake here.${stillSaved()}${p ? ' The other tabs may still work.' : ''}`), h('div', { class: 'row-buttons' }, button('Save a backup file', saveBackup, { class: 'main' }), h('a', { class: 'second', href: '#/' }, 'Your projects'), first === 'new' && state.draft() && button('Start over', startOver, { class: 'plain' }))] };
}
// Shown on every screen for as long as the browser won't save. Only the first time, a screen reader reads it out.
function savingStrip(news) {
  app.querySelector('.not-saving')?.remove(); if (!state.notSaving()) return;
  app.querySelector('.head').after(h('aside', { class: 'not-saving', role: news ? 'alert' : null }, h('p', {}, h('b', {}, 'This browser isn’t saving your changes.'), ' They’ll be gone when you close the page, so keep them in a file.'), button('Save a backup file', saveBackup, { class: 'small' })));
}
state.onSaving(() => savingStrip(true));

const TABS = [['plan', 'Plan', ''], ['tasks', 'Tasks', '/tasks'], ['notes', 'Notes', '/notes'], ['coach', 'Coach', '/coach']];

function draw() {
  let s; try { s = screen(); } catch (e) { s = screenThatFailed(e); }
  const p = s.project;
  const tabs = p && h('nav', { class: 'tabs', 'aria-label': 'This project' }, TABS.map(([key, name, path]) => h('a', { href: `#/p/${p.id}${path}`, 'aria-current': key === s.tab ? 'page' : null, 'data-key': `tab-${key}` }, icon(key), h('span', {}, name))));
  const head = h('header', { class: `head ${s.home ? 'home-head' : ''}` },
    s.home ? h('span', { class: 'brand' }, h('i'), 'Project planner') : h('a', { class: 'icon-button', href: s.back, 'aria-label': 'Back', on: { click: e => { if (!p && cameFromHere()) { e.preventDefault(); history.back(); } } } }, icon('back')),
    p && h('span', { class: 'head-name' }, p.name), p && tabs, p && button(icon('more'), () => openMenu(p.id), { class: 'icon-button menu', 'aria-label': 'More for this project' }));
  document.title = s.home ? 'Project planner' : `${s.title}, Project planner`;
  document.body.className = p ? 'in-project' : s.hero ? 'is-hero' : '';
  fill(app, head, h('main', { id: 'main', class: `screen ${s.tab || (s.home ? 'home' : 'page')}` }, h('h1', { tabindex: '-1', class: p ? 'visually-hidden' : '' }, p ? `${p.name}: ${TABS.find(t => t[0] === s.tab)[1]}` : s.title), s.body),
    s.home && h('footer', {}, h('a', { href: '../' }, 'Made by Daniel Yoon'), ', with AI'));
  savingStrip();
}

// Drawing again keeps the place on the page and whatever had the focus.
function redraw() {
  const y = scrollY, find = sheetIsOpen() ? () => null : remember(app);
  draw(); scrollTo(0, y); find(app)?.focus({ preventScroll: true });
}
state.onChange(redraw);
addEventListener('redraw', redraw);

// Every address gets a number in the browser's history, so the Back arrow knows whether there's a screen of this app
// behind it (then it goes there) or not (then it goes to the screen above).
const number = () => history.state?.n || 0, cameFromHere = () => number() > 0;
let count = number();
const countIt = () => { if (history.state) count = number(); else history.replaceState({ n: ++count }, ''); };

// Going somewhere new starts at the top. Going back returns to where you were.
const places = new Map(); let here = location.hash, forward = false;
addEventListener('click', e => { if (!e.defaultPrevented && e.target.closest?.('a[href^="#"]')) forward = true; });
addEventListener('hashchange', () => {
  countIt();
  places.set(here, lastY); const isNew = forward || !places.has(location.hash); forward = false; here = location.hash;
  if (here === '' || here === '#/') state.forgetExample();                          // back on the first screen: the example starts over
  hideOldToast(); draw(); scrollTo(0, isNew ? 0 : places.get(here)); app.querySelector('h1')?.focus({ preventScroll: true });
});
let lastY = 0; addEventListener('scroll', () => { lastY = scrollY; }, { passive: true });
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
if (history.state?.sheet) history.replaceState({ n: 0 }, '');

// Something in the app broke while a button was doing its work: say so, instead of nothing at all. Other pages' scripts don't count.
const HERE = new URL('.', import.meta.url).href, sayBroken = () => toast(`That didn’t work.${stillSaved()}`);
addEventListener('error', e => { if (e.filename?.startsWith(HERE)) sayBroken(); });
addEventListener('unhandledrejection', e => { if (e.reason?.stack?.includes(HERE)) sayBroken(); });

// A new day, or a turned phone: draw again (unless a sheet is open).
let drawnOn = state.now();
document.addEventListener('visibilitychange', () => { if (!document.hidden && drawnOn !== state.now() && !sheetIsOpen()) { drawnOn = state.now(); redraw(); } });
matchMedia('(min-width: 900px)').addEventListener('change', () => { if (!sheetIsOpen()) redraw(); });

draw();
