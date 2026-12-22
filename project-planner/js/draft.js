// “Let AI draft it”: asking, watching it being written, and looking it over before anything is added.
// Also the two ways without the button: a list that's typed or pasted, and copy and paste with any AI chat.

import { DAY, planFor, addDays, workDaysBetween, withoutTask, daysText, quoted } from './engine.js?v=3';
import { h, fill, button, link, rich, fold, sheet, day, standing, count, toast, closeAll, copyText } from './ui.js?v=3';
import { cleanProject } from './store.js?v=3';
import { readList, makeTasks, addTasks } from './read.js?v=3';
import { aiRequest, MOST } from './ask.js?v=3';
import { getDraft, look, lastLook, passcode } from './ai.js?v=3';
import { tell, full } from './actions.js?v=3';
import * as state from './state.js?v=3';

// ---------- From words to tasks ----------
const notesFrom = read => [...read.risks.map(r => ({ type: 'risk', ...r })), ...read.assumptions.map(a => ({ type: 'note', text: `We’re assuming: ${a}` }))];
const made = read => ({ ...makeTasks(read), notes: notesFrom(read) });
// A list that somebody typed or pasted
export const fromList = (text, how) => made(readList(text, how));
// What the AI wrote. Only lines in the agreed form count, so a sentence like “Sorry, I need to know more” never becomes a task.
const readDraft = (text, how) => readList(text.split('\n').filter(l => l.includes('|') || /^\s*#/.test(l)).join('\n'), how);
// The same as tasks, without the ones that were left out
export function fromDraft(key, how) { const { text, out } = state.answer(key), all = made(readDraft(text, how)); return { ...all, tasks: out.map(i => all.tasks[i]?.id).filter(Boolean).reduce((list, id) => withoutTask(list, id), all.tasks) }; }
// What to say when some links in a list couldn't be made
export const aboutLinks = made => [made.broken > 0 && `The list went round in a circle, so ${count(made.broken, 'link')} had to go.`, made.lost > 0 && `${count(made.lost, 'link')} pointed at a task that isn’t there.`, made.broken + made.lost > 0 && 'Check the order.'].filter(Boolean).join(' ');

// ---------- One draft at a time for each project ----------
// The key is a project's id, or 'new' for the one that's still being typed in. The AI goes on writing while somebody looks at another
// screen. What it wrote is kept (state.answer) until it's used or thrown away, so a reload doesn't cost anybody a draft.
const writing = new Map(), trouble = new Map(); let open = null;          // open: the sheet of a project's draft, { key, s }
const gone = key => key === 'new' ? !state.draft() : !state.project(key);
export const stage = key => writing.has(key) ? 'write' : state.answer(key)?.text ? 'look' : 'ask';
const whole = text => text.slice(0, text.lastIndexOf('\n') + 1);          // only the lines that are finished

function start(key, about, how) {
  const job = { key, how, text: '', title: '', began: performance.now(), stop: new AbortController(), show() {}, tick() {} };
  trouble.delete(key); writing.set(key, job); job.clock = setInterval(() => job.tick(), 1000); stayAwake(); redraw(key, true);
  getDraft(about(), { stop: job.stop, onTitle: t => { job.title = t; job.show(); }, onText: t => { job.text += t; if (t.includes('\n')) job.show(); } }).then(r => finish(job, r));
}
function finish(job, { end, why, seconds, cents }) {
  const { key, how } = job, text = end === 'done' ? job.text : end === 'declined' ? '' : whole(job.text), some = readDraft(text, how).tasks.length > 0, got = some ? { text, end, seconds, cents, out: [], on: Date.now() } : null;
  clearInterval(job.clock); writing.delete(key); stayAwake();
  if (gone(key)) return;
  state.setAnswer(key, end === 'stopped' ? null : got);
  if (end === 'stopped') { redraw(key); return toast('Stopped. It still counts as one of today’s drafts.', got && ['Keep what came', () => { state.setAnswer(key, got); redraw(key); }]); }
  if (!got) trouble.set(key, end === 'none' ? why : end === 'done' ? 'empty' : end);
  if (!redraw(key)) news(key);
}

// Draws again where this draft is shown. False: it isn't on the screen right now.
function redraw(key, begins) {
  const here = key === 'new' ? location.hash === '#/new/3' : open?.key === key, at = document.activeElement, free = begins || !at || at === document.body || at.closest('.draft-head');
  if (key !== 'new' && here) open.s.draw(); else if (here || location.hash === `#/p/${key}/tasks`) dispatchEvent(new Event('redraw'));
  if (here && free) (key === 'new' ? document.querySelector('.draft-title') : open.s.box.querySelector('h2'))?.focus({ preventScroll: !begins });
  return here;
}
// Finished while somebody was on another screen, or in another app
function news(key) {
  if (document.hidden) return document.addEventListener('visibilitychange', () => news(key), { once: true });
  const p = key === 'new' ? state.draft() : state.project(key), ready = stage(key) === 'look'; if (!p) return;
  toast(ready ? `The draft for “${p.name}” is ready.` : `The draft for “${p.name}” didn’t work out.`, [ready ? 'Look at it' : 'See why', () => closeAll(() => {
    const there = key === 'new' ? '#/new/3' : `#/p/${key}/tasks`, then = () => { if (key !== 'new') openAdd(key, true); };
    if (location.hash === there) return then(); addEventListener('hashchange', () => setTimeout(then), { once: true }); location.hash = there; })]);
}

// The screen stays on while the AI is writing: when a phone falls asleep, the connection can break.
let lamp = null;
async function stayAwake() { try { if (writing.size && !lamp && !document.hidden) { lamp = await navigator.wakeLock.request('screen'); lamp.addEventListener('release', () => { lamp = null; }); } if (!writing.size) await lamp?.release(); } catch { /* this browser can't */ } }
// And if the browser closes the page while somebody is in another app, what has come so far is still there afterwards.
const keepSoFar = () => { for (const { key, how, text } of writing.values()) if (!gone(key)) state.setAnswer(key, { text: readDraft(whole(text), how).tasks.length ? whole(text) : '', end: 'lost', seconds: 0, cents: null, out: [], on: Date.now() }); };
document.addEventListener('visibilitychange', () => { if (document.hidden) keepSoFar(); else stayAwake(); });
addEventListener('pagehide', keepSoFar);

// ---------- Asking ----------
// What the AI gets to see of a project, and nothing else (js/ask.js puts it into words)
export const forAI = (p, from, typed = '') => ({ name: p.name, goal: p.goal, start: from, due: p.due || null, workdays: p.workdays, room: p.due ? workDaysBetween(p, from, addDays(p.due, 1)) : 0, typed: typed.trim().slice(0, MOST.typed), have: (p.tasks || []).map(t => t.name) });

const NONE_LEFT = {
  you: () => passcode() ? 'You’ve used all of today’s drafts. There are more tomorrow.' : 'Today’s two free AI drafts are used up. There are two more tomorrow.',
  everyone: () => 'Today’s free AI drafts are used up. There are more tomorrow.',
  month: () => 'This month’s AI drafts are used up. There are more next month.',
  credit: () => 'The AI drafts are used up for now.',
  passcode: () => ['Your passcode has changed. ', link('Type the new one', '#/owner'), '.'],
  'too-many-tries': () => 'Too many wrong passcodes today. The right one works again tomorrow.',
};
const WENT_WRONG = {
  off: 'The app couldn’t reach its server. Check your connection, then try again.',
  busy: 'The AI has too much to do right now. Try again in a minute. This one didn’t count.',
  declined: 'The AI wouldn’t answer this one. Other words may help. It still counts as one of today’s drafts.',
  lost: 'The connection broke off before any tasks came. It still counts as one of today’s drafts.',
  cut: 'The AI ran out of room before it wrote any tasks. Describe a smaller piece of the project, then try again.',
  empty: 'There were no tasks in the AI’s answer. Say more about what done looks like, then try again.',
  other: 'The AI isn’t answering right now. This one didn’t count. Try again later, or use your own AI chat.',
};
const whatHappened = (key, why) => why === 'empty' && key !== 'new' ? 'The AI looked at your list and found nothing that’s missing.' : WENT_WRONG[why] || WENT_WRONG.other;

// The button, what it does, and how many are left. If the server is off or nothing is left, copy and paste is still there.
function askBlock(key, { about, how, hint, own }) {
  const before = state.answer(key); if (before && !before.text) { state.setAnswer(key, null); trouble.set(key, 'lost'); }           // the page was closed before anything came
  const el = h('div', { class: 'ask-ai' }), draw = () => {
    const s = lastLook(), off = s?.why === 'off' || s?.why === 'setup', can = !s || s.left > 0, bad = trouble.get(key);
    fill(el, bad && !NONE_LEFT[bad] && h('p', { class: 'trouble', role: 'alert' }, whatHappened(key, bad)),
      can && [button('Let AI draft it', () => start(key, about, how), { class: 'second', 'data-key': 'draft-it' }), hint, h('p', { class: 'hint' }, s && `${s.left}${passcode() ? '' : ' free'} ${s.left === 1 ? 'draft' : 'drafts'} left today. `, button('What’s sent?', openSent, { class: 'plain', 'data-key': 'sent' }))],
      !can && !off && h('p', {}, NONE_LEFT[s.why]?.() || WENT_WRONG.other), own(off));
  };
  draw(); const was = lastLook(); look().then(s => { if (s !== was && el.isConnected) draw(); });
  return el;
}
export const openSent = () => sheet({ title: 'What’s sent?', body: () => [
  h('p', { class: 'reading' }, 'Nothing, until you tap “Let AI draft it.” Then only this:'),
  h('ul', { class: 'dots' }, ['The project’s name, and what done looks like', 'Its dates and work days', 'What you’ve typed into the box', 'The names of the tasks that are on its list already'].map(x => h('li', {}, x))),
  h('p', { class: 'reading gap' }, 'It goes to this app’s own server, and from there to Claude, an AI made by Anthropic.'),
  h('p', { class: 'reading gap' }, 'This app doesn’t keep any of it. It only counts the drafts, with a scrambled code of your internet connection that changes every day.'),
  h('p', { class: 'reading gap' }, 'Anthropic keeps it for 30 days, or longer if its safety checks flag something, and says it won’t train an AI on it without permission. ', link('Read that on Anthropic’s page', 'https://platform.claude.com/docs/en/manage-claude/api-and-data-retention'), '.'),
  h('p', { class: 'reading gap' }, h('b', {}, 'So leave out anything private,'), ' like a password or somebody’s health.')] });

// ---------- Without the button: any AI chat, by copy and paste ----------
const ownChat = ({ about, off, open: isOpen, more }) => fold(off ? 'ai-draft' : 'own-chat', off ? ['Let AI draft it', h('small', {}, 'For when you don’t know where to start')] : ['Use your own AI chat', h('small', {}, 'Claude, ChatGPT, Gemini or another one')], [
  h('ol', { class: 'steps' },
    h('li', {}, h('span', {}, 'Copy the request. It has your project in it, and tells the AI how to answer.'), button('Copy the request', async e => { const b = e.currentTarget, ok = await copyText(aiRequest(about())); b.textContent = ok ? 'Copied' : 'It wouldn’t copy'; setTimeout(() => { b.textContent = 'Copy the request'; }, 3000); }, { class: 'second' })),
    h('li', {}, h('span', {}, 'Paste it into any AI chat, like ', link('Claude', 'https://claude.ai'), ', ', link('ChatGPT', 'https://chatgpt.com/'), ' or ', link('Gemini', 'https://gemini.google.com'), '. Send it, and copy the whole answer.')),
    h('li', {}, h('span', {}, 'Come back and paste the answer in the box below.'))),
  h('p', { class: 'hint' }, 'This app never sees your AI account. An AI slips most often on what has to come first, so check the order it gives you.'), more], { open: isOpen });

// ---------- Without any AI: one task on each line ----------
function listField({ label = 'One task on each line', text = '', how, onInput }) {
  const said = h('p', { class: 'hint read-count', role: 'status' });
  const say = () => { const r = readList(text, how), n = r.tasks.length, none = r.tasks.filter(t => t.days === null).length;
    fill(said, n ? [count(n, 'task'), n > none ? ` read, ${count(n - none, 'length')}` : ' read', r.risks.length > 0 && `, ${count(r.risks.length, 'risk')}`, '.', none > 0 && n > none && ` ${none} without a length.`] : ' '); };
  const box = h('textarea', { rows: 8, value: text, spellcheck: 'true', 'data-key': 'list', placeholder: 'Write the guest list, half a day\nChoose a menu, 1 day\nSend the invitations, 2 days', on: { input: e => { text = e.target.value; say(); onInput(text); } } });
  say();
  return [h('label', { class: 'field' }, h('span', { class: 'field-name' }, label), h('span', { class: 'hint' }, 'Add how long it takes if you know, like “2 days.” Rows copied from a spreadsheet work, too, titles and all.'), box), said];
}

// ---------- While it's being written ----------
// Its parts (the deliverables), in the order they come
const partsOf = tasks => { const parts = new Map(); tasks.forEach((t, i) => { if (!parts.has(t.group)) parts.set(t.group, []); parts.get(t.group).push({ t, i }); }); return [...parts]; };
const TITLE = { ask: 'Let AI draft it', write: 'Writing your draft', look: 'Here’s a draft' };
// On a sheet, the sheet's own title says it already.
const heading = (key, about, more) => h('div', { class: 'draft-head' }, h('div', {}, key === 'new' && h('h2', { class: 'draft-title', tabindex: '-1' }, TITLE[stage(key)]), about), more);

function writingView(job) {
  const about = h('p', { class: 'hint' }), time = h('span', { 'aria-hidden': 'true' }), rows = h('div', { class: 'parts' }); let shown = -1;
  job.tick = () => { const s = Math.floor((performance.now() - job.began) / 1000); time.textContent = s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${s % 60} s`; };
  job.show = () => {
    const { tasks } = readDraft(whole(job.text), job.how), n = tasks.length; about.textContent = n ? `${count(n, 'task')} so far` : job.title || 'Reading your project'; if (n === shown) return;
    shown = n; fill(rows, n ? partsOf(tasks).map(([name, list], k, all) => h('div', { class: 'part' }, h('span', { class: 'fold-name' }, name || 'Everything else', h('small', { class: 'cut' }, k < all.length - 1 ? list.map(x => x.t.name).join(', ') : list.at(-1).t.name)), h('span', { class: 'fold-extra' }, String(list.length)))) : h('div', { class: 'busy', 'aria-hidden': 'true' }, h('i'), h('i'), h('i')));
  };
  job.tick(); job.show();
  return h('section', { class: 'draft' }, heading(job.key, about, h('div', { class: 'draft-side' }, time, button('Stop', () => job.stop.abort(), { class: 'plain', 'data-key': 'stop' }))), rows);
}

// ---------- Looking it over ----------
const HOW_IT_ENDED = { cut: 'The AI ran out of room, so the end may be missing.', lost: 'The connection broke off, so the end may be missing.', stopped: 'You stopped it, so the end is missing.' };
const facts = t => [t.kind === 'milestone' ? 'Milestone' : t.kind === 'event' ? (t.on ? `Event, ${day(t.on)}` : 'Event') : t.days === null ? 'No length' : t.kind === 'wait' ? `${daysText(t.days * DAY)} of waiting` : daysText(t.days * DAY), t.who && t.who !== 'Me' && t.who, t.priority && t.priority !== 'must' && t.priority].filter(Boolean).join(', ');
// Did the AI drop something that was typed? It compares the words, so a task that was reworded or split shows up here, too.
const plain = s => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const dropped = (typed, tasks, how) => { const has = tasks.map(t => plain(t.name)).filter(Boolean); return readList(typed, how).tasks.filter(t => { const n = plain(t.name); return n && !has.some(x => x.includes(n) || n.includes(x)); }); };
const asLine = (t, n) => [n, `${{ milestone: 'Milestone: ', event: 'Event: ' }[t.kind] || ''}${t.name}`, t.days === null ? '' : `${t.days} days`, 'none', t.priority || 'must', t.who, t.on && `on ${t.on}`, t.notBefore && `not before ${t.notBefore}`].filter(x => x || x === '').join(' | ');

// `ends` says in a few words what kind of plan it makes. `typed` is what was in the box before.
function lookView(key, how, { ends, typed = '' } = {}) {
  const a = state.answer(key), { tasks, risks, assumptions } = readDraft(a.text, how), out = new Set(a.out), left = tasks.filter((t, i) => !out.has(i)).length, id = `${key}-${a.on}`;
  const set = change => { state.setAnswer(key, { ...a, ...change }); redraw(key); }, gone = dropped(typed, tasks, how), one = gone.length === 1;
  const addBack = () => { const n = Math.max(tasks.length, ...tasks.map(t => t.n || 0)); set({ text: `${a.text.trimEnd()}\n# What you typed\n${gone.map((t, i) => asLine(t, n + 1 + i)).join('\n')}\n` }); };
  const row = ({ t, i }) => h('li', {}, h('label', { class: `pick ${out.has(i) ? 'off' : ''}` }, h('input', { type: 'checkbox', checked: !out.has(i), 'data-key': `keep-${i}`, on: { change: () => set({ out: out.has(i) ? a.out.filter(x => x !== i) : [...a.out, i] }) } }), h('span', {}, t.name, h('small', {}, facts(t)))));
  const list = items => h('ul', { class: 'dots' }, items.map(x => h('li', {}, x)));
  return h('section', { class: 'draft' }, heading(key, [ends !== undefined && h('p', {}, `${count(left, 'task')}. `, ends), h('p', { class: 'hint' }, 'Open a part to leave something out.')]),
    HOW_IT_ENDED[a.end] && h('p', { class: 'trouble' }, HOW_IT_ENDED[a.end]),
    passcode() && a.cents !== null && h('p', { class: 'hint' }, `Only you see this: it took ${count(a.seconds, 'second')} and cost ${count(a.cents, 'cent')}.`),
    gone.length > 0 && h('div', { class: 'state' }, h('p', {}, `You typed ${quoted(gone.map(t => t.name), { end: '.' })} The draft doesn’t have ${one ? 'it' : 'them'} in those words.`), button(one ? 'Add it' : 'Add them', addBack, { class: 'second' })),
    assumptions.length > 0 && fold(`guess-${id}`, ['What it guessed', h('small', {}, 'Is any of this wrong?')], [list(assumptions), h('p', { class: 'hint' }, rich('Each guess is an [assumption|assumption]. They go into your notes, so you can check them.'))], { extra: String(assumptions.length) }),
    partsOf(tasks).map(([name, items]) => { const kept = items.filter(x => !out.has(x.i)); return fold(`part-${id}-${name}`, [name || 'Everything else', h('small', { class: 'cut' }, kept.map(x => x.t.name).join(', ') || 'Left out')], h('ul', { class: 'picks' }, items.map(row)), { extra: kept.length < items.length ? `${kept.length} of ${items.length}` : String(items.length) }); }),
    risks.length > 0 && fold(`risks-${id}`, ['What could go wrong', h('small', {}, 'With a plan for each')], [list(risks.map(r => r.text)), h('p', { class: 'hint' }, 'These go into your notes, too.')], { extra: String(risks.length) }));
}
const throwAway = key => button('Throw it away', () => { const a = state.answer(key); state.setAnswer(key, null); redraw(key); toast('The draft is gone.', ['Undo', () => { state.setAnswer(key, a); redraw(key); }]); }, { class: 'plain', 'data-key': 'throw-away' });

// ---------- Where it's used ----------
// The last step of a new project. d: what's been typed in so far.
export function listStep(d, how, { keep, make }) {
  const at = stage('new'), about = () => forAI(d, d.start, d.list), plan = button('Make the plan', make, { class: 'main' });
  if (at === 'write') return writingView(writing.get('new'));
  if (at === 'look') {
    const { tasks } = fromDraft('new', how), is = state.answer('new').end === 'done' && tasks.length > 0 && planFor(cleanProject({ ...d, id: 'new', due: d.due || null, tasks }), state.now()), m = is && !is.goal && is.margin !== null ? is.margin : null;
    const late = is && is.margin !== null && is.margin < 0, ends = is && is.finishDate ? h('b', { class: late ? 'late' : null }, standing(is), m !== null && (late ? `, ${daysText(m)} late` : m >= DAY && `, ${count(Math.floor(m / DAY), 'day')} to spare`), '.') : '';
    return [lookView('new', how, { ends, typed: d.list }), h('div', { class: 'row-buttons' }, plan, throwAway('new'))];
  }
  const hint = h('p', { class: 'hint' }), say = () => fill(hint, d.list.trim() ? 'It keeps what you’ve typed and adds what’s missing.' : 'It writes a first list for you to look over.', !d.goal.trim() ? [' You haven’t said what done looks like, so it will have to guess. ', link('Say it now', '#/new/1')] : d.list.trim() ? ' You look it over before anything is added.' : ''); say();
  return [askBlock('new', { about, how, hint, own: off => ownChat({ about, off }) }), listField({ label: 'Or type it in, one task on each line', text: d.list, how, onInput: v => { keep({ list: v }); say(); } }), h('div', { class: 'row-buttons' }, plan)];
}

// For a project that has a list already: more tasks, pasted or drafted
export function openAdd(pid, ai) {
  const p = state.project(pid), now = state.now(), how = { perWeek: p.workdays.length, from: now }, about = () => { const x = state.project(pid); return forAI(x, x.start > now ? x.start : now); }; let text = '';
  const add = drafted => {
    const made = drafted ? fromDraft(pid, how) : fromList(text, how), n = made.tasks.length, was = state.answer(pid);
    if (!n) return drafted ? toast('Keep at least one task.') : s.box.querySelector('textarea').focus(); if (full(state.project(pid), n)) return;
    closeAll(() => { if (drafted) state.setAnswer(pid, null); const r = state.change(pid, x => ({ ...x, tasks: addTasks(x, made), notes: [...x.notes, ...made.notes], unsure: x.unsure || made.unsure }));
      tell({ ...r, undo: () => { if (drafted) state.setAnswer(pid, was); r.undo(); } }, [`Added ${count(n, 'task')}.`, aboutLinks(made)].filter(Boolean).join(' ')); });
  };
  const typeIt = () => listField({ text, how, onInput: v => { text = v; } });
  const s = ai ? sheet({ title: () => TITLE[stage(pid)], onClose: () => { open = null; dispatchEvent(new Event('redraw')); },
    body: () => ({ write: () => writingView(writing.get(pid)), look: () => [lookView(pid, how), h('div', { class: 'row-buttons' }, throwAway(pid))],
      ask: () => askBlock(pid, { about, how, hint: h('p', { class: 'hint' }, 'It reads what you’ve told the app about this project and writes what’s missing from the list. You look it over before anything is added.'), own: off => ownChat({ about, off, open: off, more: [typeIt(), h('div', { class: 'row-buttons' }, button('Add these', () => add(false), { class: 'main' }))] }) }) })[stage(pid)](),
    foot: () => stage(pid) === 'look' ? h('p', {}, h('span', {}, count(fromDraft(pid, how).tasks.length, 'task')), button('Add these', () => add(true), { class: 'main' })) : null })
    : sheet({ title: 'Paste a list', body: typeIt, foot: () => h('p', {}, h('span', {}, ''), button('Add these', () => add(false), { class: 'main' })) });
  if (ai) open = { key: pid, s };
  return s;
}
