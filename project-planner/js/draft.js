// “Let AI draft it”: asking, watching it being written, and looking it over before anything is added.
// Also the two ways without the button: an answer that's copied from any AI chat, and a list that's typed or pasted.

import { DAY, planFor, addDays, workDaysBetween, withoutTask, daysText, quoted } from './engine.js?v=10';
import { h, fill, button, link, rich, fold, unfold, sheet, day, standing, count, toast, hideToast, closeAll, copyText, remember, announce } from './ui.js?v=10';
import { cleanProject, isMine } from './store.js?v=10';
import { readList, makeTasks, addTasks, keepAll } from './read.js?v=10';
import { aiRequest, withoutRequest, MOST, whatFits } from './ask.js?v=10';
import { getDraft, look, lastLook, passcode, passTrouble } from './ai.js?v=10';
import { tell, full } from './actions.js?v=10';
import { openSent } from './sent.js?v=10';
import { piecesOf, listOf } from './charter.js?v=10';
import * as state from './state.js?v=10';

// Where the tasks of a new project go: the last step of the short way (home.js), or that step for somebody who's being walked through it (guide.js)
const SHORT = '#/new/4', WALK = '#/new/guide/9', onListStep = () => [SHORT, WALK].includes(location.hash), listStepOf = d => d.guide?.on ? WALK : SHORT;

// ---------- From words to tasks ----------
const notesFrom = read => [...read.risks.map(r => ({ type: 'risk', ...r })), ...read.assumptions.map(a => ({ type: 'note', text: `We’re assuming: ${a}` }))];
const made = read => ({ ...makeTasks(read), notes: notesFrom(read) });
// A list that somebody typed or pasted
export const fromList = (text, how) => made(readBox('list', text, how));
// What to say when some links in a list couldn't be made
export const aboutLinks = made => [made.broken > 0 && `The list went round in a circle, so ${count(made.broken, 'link')} had to go.`, made.lost > 0 && `${count(made.lost, 'link')} pointed at a task that isn’t there.`, made.broken + made.lost > 0 && 'Check the order.'].filter(Boolean).join(' ');

// ---------- What there is to look over ----------
// What the AI wrote for the button is saved (state.answer), because there are only a few drafts a day. What somebody pasted is still in its box,
// so it's here only while it's looked over: { from: the box, text, end, out, add, on }. In both, `out` are the tasks that were left out, and `add`
// is what somebody had typed, once that was added to the draft.
const pasted = new Map(), onLook = key => pasted.get(key) || state.answer(key);
const setLook = (key, change) => { const a = { ...onLook(key), ...change }; if (pasted.has(key)) pasted.set(key, a); else state.setAnswer(key, a); };
// How they're read. What the button's AI wrote has to be in the form it was asked for, so “Sorry, I need to know more” never becomes a task.
const readAnswer = (text, how) => readList(text, { ...how, form: 'only' });
const readBox = (from, text, how) => readList(withoutRequest(text), { ...how, form: from === 'answer' ? 'answer' : '' });
// The draft, with what somebody had typed before: about a task of theirs, that counts more than what the AI says. For a new project, that's its
// list. If the draft was pasted right into the list, it's the lines around it. One screen asks for this several times, and with two long lists it
// takes a while, so the last one is kept.
let last = {};
function readDraft(key, how) {
  const { from, text, add } = onLook(key), list = isNew(key) && from !== 'list' ? state.box(key, 'list') : '', is = JSON.stringify([from, text, add, list, how]); if (last.is === is) return last.read;
  const its = from ? readBox(from, text, how) : { ...readAnswer(text, how), unread: [], bare: [] }, typed = from === 'list' ? its.rest.join('\n') : list;
  last = { is, read: { ...keepAll(typed, its, { ...how, add: !!typed && add === typed, under: from === 'list' ? '' : 'What you typed' }), typed } }; return last.read;
}
// As tasks, without the ones that were left out
export function fromDraft(key, how) { const { out } = onLook(key), all = made(readDraft(key, how)); return { ...all, tasks: out.map(i => all.tasks[i]?.id).filter(Boolean).reduce((list, id) => withoutTask(list, id), all.tasks) }; }

// An answer that's still in its box when the plan is made from something else wasn't used, so it goes along with the project.
export const unused = key => { const answer = state.box(key, 'answer'); return onLook(key)?.from !== 'answer' && withoutRequest(answer).trim() ? { list: '', answer } : null; };

// ---------- One draft at a time for each project ----------
// The key is the project's id; the one that's still being typed in has an id, too. The AI goes on writing while somebody looks at
// another screen. What it wrote is kept (state.answer) until it's used or thrown away, so a reload doesn't cost anybody a draft.
const writing = new Map(), trouble = new Map(); let open = null;          // open: a project's sheet, { key, s, ai }. ai: “Let AI draft it,” and otherwise “Paste a list”
const isNew = key => state.draft()?.id === key, gone = key => !isNew(key) && !state.project(key);
// ask, write (in this tab), elsewhere (another tab is writing it), or look
export function stage(key) {
  const p = pasted.get(key); if (p && p.text !== state.box(key, p.from)) pasted.delete(key);          // another tab has changed or used it
  if (pasted.has(key)) return 'look'; if (writing.has(key)) return 'write';
  const a = state.answer(key); if (a?.end === 'writing') { waitFor(key); return 'elsewhere'; }
  return a?.text ? 'look' : 'ask';
}
const whole = text => text.slice(0, text.lastIndexOf('\n') + 1);          // only the lines that are finished

// A new draft puts the last message away: its “Undo” would bring an older one back.
const begin = key => { hideToast(); trouble.delete(key); };
// `about` gives what the AI gets to see.
function start(key, { about, how }) {
  const job = { key, how, on: Date.now(), text: '', title: '', began: performance.now(), stop: new AbortController(), show() {}, tick() {} };
  begin(key); writing.set(key, job); job.clock = setInterval(() => job.tick(), 1000); stayAwake(); redraw(key, { begins: true });
  holding(key, job, async free => {
    if (!free) { over(job); if (!state.answer(key) && !job.stop.signal.aborted) trouble.set(key, 'held'); redraw(key); return; }          // another tab was a moment quicker, or it doesn't let go
    keepSoFar(job); const p = about();
    finish(job, await getDraft({ ...p, have: whatFits(p.have) }, { stop: job.stop, onTitle: t => { job.title = t; job.show(); }, onText: t => { job.text += t; if (t.includes('\n')) job.show(); } }));
  });
}
const over = job => { clearInterval(job.clock); writing.delete(job.key); stayAwake(); };
function finish(job, { end, why, seconds, cents }) {
  const { key, how, on } = job, text = end === 'done' ? job.text : end === 'declined' ? '' : whole(job.text), read = readAnswer(text, how), { tasks } = read, got = tasks.length ? { text, end, seconds, cents, out: [], add: '', on } : null;
  over(job); state.setAnswer(key, end === 'stopped' ? null : got);
  if (!got && end !== 'stopped') trouble.set(key, end === 'none' ? why : end !== 'done' ? end : nothingNew(key, read) ? 'nothing' : 'empty');
  if (end === 'stopped') { redraw(key); return toast(why ? 'Stopped before the AI began. It may still count as one of today’s drafts.' : 'Stopped. It still counts as one of today’s drafts.', got && ['Keep what came', () => putBack(key, got)]); }
  if (open?.key === key && !open.ai || !redraw(key, { say: got && `${TITLE.look}, ${count(tasks.length, 'task')}.` })) news(key);          // under “Paste a list,” nobody sees it yet
}

// One that was thrown away or stopped comes back, but never over a newer one.
function putBack(key, a) { if (state.answer(key)) return toast('There’s a newer draft now, so this one can’t come back.'); state.setAnswer(key, a); redraw(key, { up: true }); }

// Draws again where this draft is shown. False: it isn't on the screen right now. Whoever was at the top of the draft goes on at the top of
// what's there now, and so does anybody whose button is gone (`up`), or goes on at another one (`to`). Everybody else stays where they are, and
// hears about it (`say`).
function redraw(key, { begins, up, to, say } = {}) {
  const inSheet = open?.key === key, inStep = isNew(key) && onListStep(), nowhere = () => !document.activeElement || document.activeElement.matches('body, dialog, .toast *');
  const top = begins || up || nowhere() || !!document.activeElement.closest('.draft-head');
  if (inSheet) open.s.draw(); else if (inStep || location.hash === `#/p/${key}/tasks`) dispatchEvent(new Event('redraw'));
  if (!inSheet && !inStep) return false;
  const title = (inSheet ? open.s.box : document).querySelector(to ? `[data-key=${to}]` : inSheet ? 'h2' : '.draft-title, [data-key=draft-it], .ask-ai summary'); if (begins && inSheet) open.s.box.querySelector('.sheet-in').scrollTop = 0;
  if ((to || top || nowhere()) && title !== document.activeElement) title?.focus({ preventScroll: !begins && !to }); else if (say) announce(say);
  return true;
}
// Finished while somebody was on another screen, or in another app
function news(key) {
  if (document.hidden) return document.addEventListener('visibilitychange', () => news(key), { once: true });
  const step = isNew(key), p = step ? state.draft() : state.project(key), its = state.answer(key), ready = !!its?.text && its.end !== 'writing'; if (!p || !ready && !trouble.has(key)) return;          // it's gone, or another tab has used it already
  toast(ready ? `The draft for “${p.name}” is ready.` : `The draft for “${p.name}” didn’t work out.`, [ready ? 'Look at it' : 'See why', () => closeAll(() => {
    const there = step ? listStepOf(p) : `#/p/${key}/tasks`, then = () => { if (!step) openAdd(key, true); };
    if (location.hash === there) return then(); addEventListener('hashchange', () => setTimeout(then), { once: true }); location.hash = there; })]);
}

// The screen stays on while the AI is writing: when a phone falls asleep, the connection can break.
let lamp = null;
async function stayAwake() { try { if (writing.size && !lamp && !document.hidden) { lamp = await navigator.wakeLock.request('screen'); lamp.addEventListener('release', () => { lamp = null; }); } if (!writing.size) await lamp?.release(); } catch { /* this browser can't */ } }
// What has come so far is saved as it begins, and again when somebody goes to another app: the browser may close the page there.
const keepSoFar = ({ key, how, on, text }) => state.setAnswer(key, { text: readAnswer(whole(text), how).tasks.length ? whole(text) : '', end: 'writing', seconds: 0, cents: null, out: [], add: '', on });
document.addEventListener('visibilitychange', () => { if (document.hidden) writing.forEach(keepSoFar); else stayAwake(); });
addEventListener('pagehide', () => writing.forEach(keepSoFar));

// ---------- The same app in two tabs ----------
// The tab that's writing holds a lock with the project's id in its name. The browser takes it back even when that tab is closed or
// crashes, so another tab knows whether a draft is still coming or broke off. (Where there are no locks, each tab goes by itself.)
// Does the work while this tab holds the lock: work(true). Somebody who only waits for a draft holds it for a moment as that one ends, so this
// tries for about a second. work(false): another tab has it, or somebody has tapped Stop by now.
const lockOf = key => `project-planner:draft:${key}`;
async function holding(key, { stop }, work) {
  for (let tries = 0; navigator.locks && tries < 6; tries++) {
    let mine = false;
    try { await navigator.locks.request(lockOf(key), { ifAvailable: true }, lock => { if (lock) { mine = true; return work(true); } }); } catch (e) { if (mine) throw e; return work(true); }          // a browser that has locks, but doesn't allow them here
    if (mine) return; await new Promise(yes => setTimeout(yes, 200)); if (state.answer(key) || stop.signal.aborted) break;
  }
  return work(!navigator.locks);
}
const waiting = new Set();
function waitFor(key) {
  if (waiting.has(key)) return; waiting.add(key); const { on } = state.answer(key);
  // The other tab saves its draft just before it lets go, and that can take a moment to get here.
  const free = () => state.answer(key) ? setTimeout(look, 300) : waiting.delete(key);          // Deleted here in the meantime? Then this starts over if that's undone.
  const look = () => {
    waiting.delete(key); const a = state.answer(key); if (writing.has(key) || a?.end !== 'writing') return;
    if (a.on === on) { state.setAnswer(key, a.text ? { ...a, end: 'lost' } : null); if (!a.text) trouble.set(key, 'lost'); }
    redraw(key);
  };
  (navigator.locks?.request(lockOf(key), { mode: 'shared' }, () => {}) || Promise.resolve()).then(free, free);
}
// Something was saved in the other tab: the draft in the open sheet may be used by now, or its project gone. (state.js has read it already.)
addEventListener('storage', e => { if (!open || !isMine(e)) return; if (gone(open.key)) closeAll(); else open.s.draw(); });

// ---------- Asking ----------
// What an AI gets to see of a project, and nothing else (js/ask.js puts it into words)
export const forAI = (p, from, typed = '') => ({ name: p.name, goal: p.goal, start: from, due: p.due || null, workdays: p.workdays, room: p.due ? workDaysBetween(p, from, addDays(p.due, 1)) : 0, typed: typed.trim(), have: (p.tasks || []).map(t => t.name) });

const NONE_LEFT = {
  you: () => passcode() ? 'You’ve used all of today’s drafts. There are more tomorrow.' : 'Today’s two free AI drafts are used up. There are two more tomorrow.',
  everyone: () => 'Today’s free AI drafts are used up. There are more tomorrow.',
  month: () => 'This month’s AI drafts are used up. There are more next month.',
  credit: () => 'The AI drafts are used up for now.',
};
// Only for Dan: the passcode this browser had kept doesn't work right now, so he gets what any visitor gets.
const PASSCODE = {
  changed: () => ['Your passcode has changed. ', link('Type the new one', '#/owner'), '.'],
  'too-many-tries': () => 'Too many wrong passcodes today. Yours works again tomorrow.',
};
const WENT_WRONG = {
  held: 'Another tab with this app is still busy with this project. Close that tab, then try again. This one didn’t count.',
  off: 'The connection broke before the AI could answer, so this one may still count. Check it, then try again.',
  busy: 'The AI has too much to do right now. Try again in a minute. This one didn’t count.',
  declined: 'The AI wouldn’t answer this one. Other words may help. It still counts as one of today’s drafts.',
  lost: 'It broke off before any tasks came. It still counts as one of today’s drafts.',
  cut: 'The AI ran out of room before it wrote any tasks. Describe a smaller piece of the project, then try again. This one still counts.',
  empty: 'There were no tasks in the AI’s answer. Say more about what done looks like, then try again. This one still counts.',
  other: 'The AI isn’t answering right now. This one didn’t count. Try again later, or use your own AI chat.',
};
const SAID_BELOW = new Set([...Object.keys(NONE_LEFT), 'passcode', 'too-many-tries']);          // these have their own words further down
const whatHappened = why => why === 'nothing' ? h('p', { class: 'state', role: 'status' }, 'The AI looked at your list and found nothing that’s missing.') : h('p', { class: 'trouble', role: 'alert' }, WENT_WRONG[why] || WENT_WRONG.other);

// The button, what it does, and how many are left. If the server is off or nothing is left, copy and paste is still there.
// `may` says whether the button makes sense right now. Gives back the block, and a way to draw it again.
function askBlock(key, { about, how, hint, own, may = () => true }) {
  const el = h('div', { class: 'ask-ai' }), draw = () => {
    const s = lastLook(), bad = trouble.get(key), again = bad === 'off' && s?.why === 'off', off = !again && (s?.why === 'off' || s?.why === 'setup'), none = !!s && !s.left && !again, find = remember(el);
    fill(el, passTrouble() && h('p', { class: 'trouble', role: 'alert' }, PASSCODE[passTrouble()]()), bad && !SAID_BELOW.has(bad) && whatHappened(bad),
      !none && [may() && button('Let AI draft it', () => start(key, { about, how }), { class: 'second', 'data-key': 'draft-it' }), hint, may() && h('p', { class: 'hint' }, s?.left > 0 && `${s.left}${passcode() ? '' : ' free'} ${s.left === 1 ? 'draft' : 'drafts'} left today. `, button('What’s sent?', () => openSent('draft'), { class: 'plain', 'data-key': 'sent' }))],
      none && !off && h('p', {}, NONE_LEFT[s.why]?.() || WENT_WRONG.other), own(off, none));
    find(el)?.focus({ preventScroll: true });
  };
  draw(); const was = lastLook(), typing = () => el.contains(document.activeElement) && document.activeElement.matches('textarea');
  look().then(s => { if (s !== was && el.isConnected && !typing()) draw(); });
  return { el, draw };
}

// ---------- Without the button: any AI chat, by copy and paste ----------
const ownChat = (key, { about, how, write, off, open: isOpen }) => { const box = textBox(key, 'answer', { label: 'The AI’s answer', example: '1 | Choose a menu | 1 day | none | must', how, write });
  return fold(off ? 'ai-draft' : 'own-chat', off ? ['Let AI draft it', h('small', {}, 'For when you don’t know where to start')] : ['Use your own AI chat', h('small', {}, 'Claude, ChatGPT, Gemini or another one')], [
    h('ol', { class: 'steps' },
      h('li', {}, h('span', {}, 'Copy the request. It has your project in it, and tells the AI how to answer.'), button('Copy the request', async e => { const b = e.currentTarget, ok = await copyText(aiRequest(about())); b.textContent = ok ? 'Copied' : 'It wouldn’t copy'; setTimeout(() => { b.textContent = 'Copy the request'; }, 3000); }, { class: 'second' })),
      h('li', {}, h('span', {}, 'Paste it into any AI chat, like ', link('Claude', 'https://claude.ai'), ', ', link('ChatGPT', 'https://chatgpt.com/'), ' or ', link('Gemini', 'https://gemini.google.com'), '. Send it, and copy the whole answer.')),
      h('li', {}, h('span', {}, 'Come back and paste the answer here. You look it over before anything is added.'), box.field, box.next)),
    h('p', { class: 'hint' }, 'This app never sees your AI account. An AI slips most often on what has to come first, so check the order it gives you.')], { open: isOpen || !!state.box(key, 'answer').trim() }); };

// ---------- The two boxes: a list of one's own, and an answer from an AI chat ----------
// What's in a box is saved with every letter (`write`) and stays there until it's used, so nothing that's done with it can lose anything. Its button
// says what comes next: `then`, or a look at it first. An AI's answer always gets that, and so does a list that has lines in it which don't fit in.
// `then.also`: the button takes what's in that box along, so an answer that's still waiting there isn't forgotten.
// `pieces`: a list with a box for each of its pieces, so nobody has to type the “#” lines. Together they're still one list.
function textBox(key, from, { label, hint, example, how, write, then, pieces }) {
  const read = (which = from) => readBox(which, state.box(key, which), how), lookFirst = r => then?.also && read(then.also).tasks.length ? then.also : r.drafted || r.rest.length || r.unread.length ? from : '';
  const tap = () => { const which = lookFirst(read()); if (!which) then.go(); else if (!lookAt(key, which, how)) now(box).focus(); };
  const area = (value, input, props) => h('textarea', { value, spellcheck: 'true', on: { input: e => { write({ [from]: input(e.target.value) }); say(); } }, ...props });
  const parts = pieces ? piecesOf(state.box(key, from)) : null, many = parts?.some(p => p.name); if (parts && !parts.length) parts.push({ name: '', text: '' });
  const boxes = parts ? parts.map((p, i) => area(p.text, v => { p.text = v; return listOf(parts); }, { rows: many ? 3 : 8, ...(many && { class: 'fits' }), 'data-key': i ? `${from}-${i}` : from })) : [area(state.box(key, from), v => v, { rows: then ? 8 : 5, 'data-key': from, placeholder: example })], [box] = boxes;
  const said = h('p', { class: 'hint read-count', role: 'status', 'data-key': `said-${from}` }), next = button('', tap, { class: then ? 'main' : 'second', 'data-key': `use-${from}` });
  const now = el => (box.closest('dialog, main') || next.closest('dialog, main'))?.querySelector(`[data-key=${el.dataset.key}]`) || el;          // drawn again while somebody types: the box stays, and what's around it is new
  const say = () => {
    const r = read(), n = r.tasks.length, none = r.tasks.filter(t => t.days === null).length, out = r.rest.length + r.unread.length, typed = parts ? parts.map(p => p.text).join('\n') : box.value;
    now(next).textContent = lookFirst(r) ? 'Look it over' : then.label;
    fill(now(said), n ? [count(n, 'task'), n > none ? ` read, ${count(n - none, 'length')}` : ' read', r.risks.length > 0 && `, ${count(r.risks.length, 'risk')}`, '.', none > 0 && n > none && ` ${none} without a length.`, out > 0 && ` ${count(out, 'other line')} left out.`, r.bare.length > 0 && ` ${nothingUnder(r.bare)}`]
      : !typed.trim() ? ' ' : !withoutRequest(typed).trim() ? 'That’s the request. Paste it into an AI chat, and copy what the AI answers.' : from === 'answer' && nothingNew(key, r) ? 'No new tasks in it.' : 'No tasks in it yet.');
  };
  const field = (name, el, more) => h('label', { class: 'field' }, h('span', { class: 'field-name' }, name), more && h('span', { class: 'hint' }, more), el);
  say(); return { field: [many && hint && h('p', { class: 'hint gap' }, hint), boxes.map((el, i) => field(many ? parts[i].name || 'Everything else' : label, el, !many && hint)), said], next, say };
}
// About a list that has everything, an AI says just that, as something it assumes: “Assume | Nothing is missing.” (Or in another language, and then it's
// the only line.) Anything else it wrote is still worth reading, so then its box isn't emptied.
const SAYS_SO = /^nothing(?: else)?(?: is|['’]s) missing[^\p{L}\p{N}]*$/iu, onlyThat = r => r.assumptions.length === 1 && !r.risks.length && !r.rest.length && !r.unread.length;
const nothingNew = (key, r) => !isNew(key) && !r.tasks.length && (onlyThat(r) || r.assumptions.some(a => SAYS_SO.test(a)));
// From a box to the look-over. False: there's nothing in it to look at.
function lookAt(key, from, how) {
  const text = state.box(key, from), read = readBox(from, text, how);
  if (from === 'answer' && nothingNew(key, read)) { begin(key); trouble.set(key, 'nothing'); if (onlyThat(read) && SAYS_SO.test(read.assumptions[0])) state.setBox(key, { answer: '' }); return redraw(key, { up: true }); }
  if (!read.tasks.length) return false; if (noRoom(key, read.tasks.length)) return true;
  hideToast(); if (from === 'answer') trouble.delete(key); pasted.set(key, { from, text, end: 'done', seconds: 0, cents: null, out: [], add: '', on: Date.now() }); return redraw(key, { begins: true });
}
const noRoom = (key, more) => full(state.project(key) || { tasks: [] }, more);

// ---------- While it's being written ----------
// Its parts (the deliverables), in the order they come
const partsOf = tasks => { const parts = new Map(); tasks.forEach((t, i) => { if (!parts.has(t.group)) parts.set(t.group, []); parts.get(t.group).push({ t, i }); }); return [...parts]; };
const TITLE = { list: 'Paste a list', ask: 'Let AI draft it', write: 'Writing your draft', elsewhere: 'Writing your draft', look: 'Here’s a draft' };
// On a sheet, the sheet's own title says it already.
const heading = (key, about, more) => h('div', { class: 'draft-head' }, h('div', {}, isNew(key) && h('h2', { class: 'draft-title', tabindex: '-1' }, TITLE[stage(key)]), about), more);

function writingView(job) {
  const about = h('p', { class: 'hint' }), time = h('span', { 'aria-hidden': 'true' }), rows = h('div', { class: 'parts' }); let shown = -1;
  job.tick = () => { const s = Math.floor((performance.now() - job.began) / 1000); time.textContent = s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${s % 60} s`; };
  job.show = () => {
    const { tasks } = readAnswer(whole(job.text), job.how), n = tasks.length; about.textContent = n ? `${count(n, 'task')} so far` : job.title || 'Reading your project'; if (n === shown) return;
    shown = n; fill(rows, n ? partsOf(tasks).map(([name, list], k, all) => h('div', { class: 'part' }, h('span', { class: 'fold-name' }, name || 'Everything else', h('small', { class: 'cut' }, k < all.length - 1 ? list.map(x => x.t.name).join(', ') : list.at(-1).t.name)), h('span', { class: 'fold-extra' }, String(list.length)))) : h('div', { class: 'busy', 'aria-hidden': 'true' }, h('i'), h('i'), h('i')));
  };
  job.tick(); job.show();
  return h('section', { class: 'draft' }, heading(job.key, about, h('div', { class: 'draft-side' }, time, button('Stop', () => job.stop.abort(), { class: 'plain', 'data-key': 'stop' }))), rows);
}
const elsewhereView = key => h('section', { class: 'draft' }, heading(key, h('p', { class: 'hint' }, 'In another tab. It’ll be here, too, as soon as it’s finished.')));

// ---------- Looking it over ----------
const HOW_IT_ENDED = { cut: 'The AI ran out of room, so the end may be missing.', lost: 'It broke off, so the end may be missing.', stopped: 'You stopped it, so the end is missing.' };
const long = t => daysText(t.days * DAY);
const facts = t => [t.kind === 'milestone' ? 'Milestone' : t.kind === 'event' ? ['Event', t.on && day(t.on), t.days > 1 && long(t)].filter(Boolean).join(', ') : t.days === null ? 'No length' : t.kind === 'wait' ? `${long(t)} of waiting` : long(t), t.who && t.who !== 'Me' && t.who, t.priority && t.priority !== 'must' && t.priority, t.note && 'with a note'].filter(Boolean).join(', ');
const nothingUnder = titles => `${quoted(titles.map(brief))} ${titles.length > 1 ? 'have no tasks under them' : 'has no tasks under it'}.`;
// A line as it's shown in a sentence. Its cells had tabs or a | between them.
const brief = s => { const x = s.replace(/[\s|]+/g, ' ').trim(); return x.length > 80 ? `${x.slice(0, 70).replace(/\s+\S*$/, '')}…` : x.replace(/\.$/, ''); };
// The typed tasks it doesn't have. One that somebody typed twice can be in there once. In a pasted list, it's what's around the draft, and that
// can be anything: a task, or a sentence the AI wrote below its answer.
function whatIsMissing({ found, missing }, from) {
  const has = new Set(found.map(t => t.name)), names = list => [...new Set(list.map(t => brief(t.name)))], often = names(missing.filter(t => has.has(t.name))), not = names(missing.filter(t => !has.has(t.name))), many = (list, one, more) => list.length > 1 ? more : one;
  return (from === 'list' ? [not.length > 0 && `${quoted(not)} ${many(not, 'isn’t in the draft. It', 'aren’t in the draft. They')} looked different from the other lines.`, often.length > 0 && `${quoted(often)} ${many(often, 'is', 'are')} on your list more often than in the draft.`]
    : [not.length > 0 && `You typed ${quoted(not, { end: '.' })} The draft doesn’t have ${many(not, 'it', 'them')} in those words.`, often.length > 0 && `You typed ${quoted(often)} more often than the draft has ${many(often, 'it', 'them')}.`]).filter(Boolean).join(' ');
}

// `ends` says in a few words what kind of plan it makes.
function lookView(key, how, { ends } = {}) {
  const a = onLook(key), read = readDraft(key, how), { tasks, risks, assumptions, missing, unread, bare } = read, out = new Set(a.out), left = tasks.filter((t, i) => !out.has(i)).length, id = `${key}-${a.on}`;
  const set = (change, how) => { setLook(key, change); redraw(key, how); }, addBack = () => { if (!noRoom(key, left + missing.length)) set({ add: read.typed, out: a.out.filter(i => i < tasks.length) }, { up: true }); };
  const row = ({ t, i }) => h('li', {}, h('label', { class: `pick ${out.has(i) ? 'off' : ''}` }, h('input', { type: 'checkbox', checked: !out.has(i), 'data-key': `keep-${i}`, on: { change: () => set({ out: out.has(i) ? a.out.filter(x => x !== i) : [...a.out, i] }) } }), h('span', {}, t.name, h('small', {}, facts(t)))));
  const list = items => h('ul', { class: 'dots' }, items.map(x => h('li', {}, x)));
  return h('section', { class: 'draft' }, heading(key, [ends !== undefined && h('p', {}, `${count(left, 'task')}. `, ends), h('p', { class: 'hint' }, 'Open a part to leave something out.')]),
    HOW_IT_ENDED[a.end] && h('p', { class: 'trouble' }, HOW_IT_ENDED[a.end]),
    passcode() && a.cents !== null && h('p', { class: 'hint' }, `Only you see this: it took ${count(a.seconds, 'second')} and cost ${count(a.cents, 'cent')}.`),
    missing.length > 0 && h('div', { class: 'state' }, h('p', {}, whatIsMissing(read, a.from)), button(missing.length === 1 ? 'Add it' : 'Add them', addBack, { class: 'second' })),
    unread.length + bare.length > 0 && h('p', { class: 'hint' }, [unread.length > 0 && `${quoted([...new Set(unread.map(brief))])} ${unread.length > 1 ? 'aren’t tasks, so they’re' : 'isn’t a task, so it’s'} left out.`, bare.length > 0 && nothingUnder(bare)].filter(Boolean).join(' ')),
    assumptions.length > 0 && fold(`guess-${id}`, ['What it guessed', h('small', {}, 'Is any of this wrong?')], [list(assumptions), h('p', { class: 'hint' }, rich('Each guess is an [assumption|assumption]. They go into your notes, so you can check them.'))], { extra: String(assumptions.length) }),
    partsOf(tasks).map(([name, items]) => { const kept = items.filter(x => !out.has(x.i)); return fold(`part-${id}-${name}`, [name || 'Everything else', h('small', { class: 'cut' }, kept.map(x => x.t.name).join(', ') || 'Left out')], h('ul', { class: 'picks' }, items.map(row)), { extra: kept.length < items.length ? `${kept.length} of ${items.length}` : String(items.length) }); }),
    risks.length > 0 && fold(`risks-${id}`, ['What could go wrong', h('small', {}, 'With a plan for each')], [list(risks.map(r => r.text)), h('p', { class: 'hint' }, 'These go into your notes, too.')], { extra: String(risks.length) }));
}
// Away from it: one from the button is thrown away, with an undo, and what was pasted is still in its box.
const leave = key => { const { from } = onLook(key);
  if (from) return button(`Back to the ${from}`, () => { pasted.delete(key); if (from === 'answer') ['own-chat', 'ai-draft'].forEach(unfold); redraw(key, { to: `use-${from}` }); }, { class: 'plain', 'data-key': 'back-to-box' });
  return button('Throw it away', () => { const a = state.answer(key); trouble.delete(key); state.setAnswer(key, null); redraw(key); toast('The draft is gone.', ['Undo', () => putBack(key, a)]); }, { class: 'plain', 'data-key': 'throw-away' }); };

// ---------- Where it's used ----------
// The step of a new project where its tasks go. d: what's been typed in so far. `keep` saves a change to it, `then` is what its button says and does, and
// `goalAt` is the step that asks what done looks like. `walk`: for somebody who's being walked through it. Then there's a box for each piece, and the AI
// comes after them.
export function listStep(d, how, { keep, then, goalAt, walk }) {
  const key = d.id, at = stage(key), about = () => forAI(d, d.start, d.list);
  if (at === 'write') return writingView(writing.get(key));
  if (at === 'elsewhere') return elsewhereView(key);
  if (at === 'look') {
    const { tasks } = fromDraft(key, how), is = onLook(key).end === 'done' && tasks.length > 0 && planFor(cleanProject({ ...d, due: d.due || null, tasks }), state.now()), m = is && !is.goal && is.margin !== null ? is.margin : null;
    const late = is && is.margin !== null && is.margin < 0, ends = is && is.finishDate ? h('b', { class: late ? 'late' : null }, standing(is), m !== null && (late ? `, ${daysText(m)} late` : m >= DAY && `, ${count(Math.floor(m / DAY), 'day')} to spare`), '.') : '';
    return [lookView(key, how, { ends }), h('div', { class: 'row-buttons' }, button(then.label, then.go, { class: 'main' }), leave(key))];
  }
  // Writing a long list out again would take the AI all the room it has. What's missing from it fits, so that's the way for one.
  const typed = () => piecesOf(d.list).some(p => p.text.trim()), tooLong = () => d.list.trim().length > MOST.typed, hint = h('p', { class: 'hint' }), say = () => fill(hint, tooLong() ? 'Your list is too long for the AI to write out again. Make the plan first. Then tap “Let AI draft it” on Tasks, and it adds what’s missing.'
    : [typed() ? 'It keeps what you’ve typed and adds what’s missing.' : 'It writes a first list for you to look over.', !d.goal.trim() ? [' You haven’t said what done looks like, so it will have to guess. ', link('Say it now', goalAt)] : typed() ? ' You look it over before anything is added.' : '']); say();
  const ask = askBlock(key, { about, how, hint, may: () => !tooLong(), own: off => ownChat(key, { about, how, write: v => { keep(v); list.say(); }, off }) });
  const list = textBox(key, 'list', { label: walk ? 'One task on each line' : 'Or type it in, one task on each line', hint: walk || HOW_TO_TYPE, example: EXAMPLE, pieces: !!walk, how, write: v => { const was = tooLong(); keep(v); say(); if (tooLong() !== was) ask.draw(); }, then: { ...then, also: 'answer' } });
  const next = h('div', { class: 'row-buttons' }, list.next);
  return walk ? [list.field, next, h('section', { class: 'stuck' }, h('h2', { class: 'small-title' }, 'Don’t know what goes in here?'), ask.el)] : [ask.el, list.field, next];
}
const HOW_TO_TYPE = 'Add how long it takes if you know, like “2 days.” Rows copied from a spreadsheet work, too, titles and all.', EXAMPLE = 'Write the guest list, half a day\nChoose a menu, 1 day\nSend the invitations, 2 days';

// For a project that has a list already: “Let AI draft it” (`ai`), or “Paste a list”
export function openAdd(pid, ai) {
  const p = state.project(pid), now = state.now(), how = { perWeek: p.workdays.length, from: now }, write = change => state.setBox(pid, change); let list = null;
  const about = () => { const x = state.project(pid); return forAI(x, x.start > now ? x.start : now); }, at = () => { const is = stage(pid); return ai || pasted.has(pid) ? is : 'list'; };
  // `over`: the draft that was looked over. Without it, what's in the list box.
  const add = over => {
    if (over && at() !== 'look') return s.draw();          // another tab has used it already
    const was = over ? onLook(pid) : { from: 'list', text: state.box(pid, 'list') }, { from, text } = was, made = over ? fromDraft(pid, how) : fromList(text, how), n = made.tasks.length;
    if (!n) return s.box.querySelector('textarea')?.focus(); if (full(state.project(pid), n)) return;
    closeAll(() => { if (from) write({ [from]: '' }); else state.setAnswer(pid, null); const r = state.change(pid, x => ({ ...x, tasks: addTasks(x, made), notes: [...x.notes, ...made.notes], unsure: x.unsure || made.unsure }));
      const back = () => from ? write({ [from]: [text, state.box(pid, from)].filter(x => x.trim()).join('\n') }) : putBack(pid, was);
      tell({ ...r, undo: () => { if (r.undo()) back(); } }, [`Added ${count(n, 'task')}.`, aboutLinks(made)].filter(Boolean).join(' ')); });
  };
  const asking = () => {
    const { have } = about(), fits = whatFits(have).length, hint = h('p', { class: 'hint' }, 'It reads what you’ve told the app about this project and writes what’s missing from the list. You look it over before anything is added.', fits < have.length && ` Your list is long. The AI only reads the first ${fits} of your ${have.length} tasks, so look out for doubles.`);
    return askBlock(pid, { about, how, hint, own: (off, only) => ownChat(pid, { about, how, write, off, open: only }) }).el;
  };
  const BODY = { ask: asking, write: () => writingView(writing.get(pid)), elsewhere: () => elsewhereView(pid), look: () => [lookView(pid, how), h('div', { class: 'row-buttons' }, leave(pid))],
    list: () => { list = textBox(pid, 'list', { label: 'One task on each line', hint: HOW_TO_TYPE, example: EXAMPLE, how, write, then: { label: 'Add these', go: () => add() } }); return list.field; } };
  const s = sheet({ title: () => TITLE[at()], onClose: () => { if (open?.s !== s) return; open = null; if (ai) trouble.delete(pid); pasted.delete(pid); dispatchEvent(new Event('redraw')); },
    body: () => BODY[at()](),
    foot: () => { if (at() === 'list') return h('p', {}, h('span', {}, ''), list.next); if (at() !== 'look') return null; const n = fromDraft(pid, how).tasks.length; return h('p', {}, h('span', {}, n ? count(n, 'task') : 'Everything is left out.'), n > 0 && button('Add these', () => add(true), { class: 'main' })); } });
  open = { key: pid, s, ai }; return s;
}
