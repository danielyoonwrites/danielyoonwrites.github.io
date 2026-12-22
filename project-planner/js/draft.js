// “Let AI draft it”: asking, watching it being written, and looking it over before anything is added.
// Also the two ways without the button: a list that's typed or pasted, and copy and paste with any AI chat.

import { DAY, planFor, addDays, workDaysBetween, withoutTask, daysText, quoted } from './engine.js?v=3';
import { h, fill, button, link, rich, fold, sheet, day, standing, count, toast, closeAll, copyText, remember, announce } from './ui.js?v=3';
import { cleanProject, isMine } from './store.js?v=3';
import { readList, makeTasks, addTasks, notThere, keepTyped, linesFor } from './read.js?v=3';
import { aiRequest, MOST, whatFits } from './ask.js?v=3';
import { getDraft, look, lastLook, passcode, passTrouble } from './ai.js?v=3';
import { tell, full } from './actions.js?v=3';
import * as state from './state.js?v=3';

// ---------- From words to tasks ----------
const notesFrom = read => [...read.risks.map(r => ({ type: 'risk', ...r })), ...read.assumptions.map(a => ({ type: 'note', text: `We’re assuming: ${a}` }))];
const made = read => ({ ...makeTasks(read), notes: notesFrom(read) });
// A list that somebody typed or pasted
export const fromList = (text, how) => made(readList(text, how));
// What the AI wrote. Only lines in the agreed form count, so a sentence like “Sorry, I need to know more” never becomes a task.
// `typed` is what was in the box before: what somebody typed about a task counts more than what the AI says about it.
const readDraft = (text, how, typed = '') => { const drafted = readList(text.split('\n').filter(l => l.includes('|') || /^\s*#/.test(l)).join('\n'), how); return typed.trim() ? keepTyped(readList(typed, how), drafted) : drafted; };
// The same as tasks, without the ones that were left out
export function fromDraft(key, how, typed) { const { text, out } = state.answer(key), all = made(readDraft(text, how, typed)); return { ...all, tasks: out.map(i => all.tasks[i]?.id).filter(Boolean).reduce((list, id) => withoutTask(list, id), all.tasks) }; }
// What to say when some links in a list couldn't be made
export const aboutLinks = made => [made.broken > 0 && `The list went round in a circle, so ${count(made.broken, 'link')} had to go.`, made.lost > 0 && `${count(made.lost, 'link')} pointed at a task that isn’t there.`, made.broken + made.lost > 0 && 'Check the order.'].filter(Boolean).join(' ');

// ---------- One draft at a time for each project ----------
// The key is the project's id; the one that's still being typed in has an id, too. The AI goes on writing while somebody looks at
// another screen. What it wrote is kept (state.answer) until it's used or thrown away, so a reload doesn't cost anybody a draft.
const writing = new Map(), trouble = new Map(); let open = null;          // open: the sheet of a project's draft, { key, s }
const isNew = key => state.draft()?.id === key, gone = key => !isNew(key) && !state.project(key);
// ask, write (in this tab), elsewhere (another tab is writing it), or look
export function stage(key) {
  if (writing.has(key)) return 'write';
  const a = state.answer(key); if (a?.end === 'writing') { waitFor(key); return 'elsewhere'; }
  return a?.text ? 'look' : 'ask';
}
const whole = text => text.slice(0, text.lastIndexOf('\n') + 1);          // only the lines that are finished

function start(key, about, how) {
  const job = { key, how, on: Date.now(), text: '', title: '', began: performance.now(), stop: new AbortController(), show() {}, tick() {} };
  trouble.delete(key); writing.set(key, job); job.clock = setInterval(() => job.tick(), 1000); stayAwake(); redraw(key, { begins: true });
  holding(key, async free => {
    if (!free) { over(job); redraw(key); return; }                        // another tab was a moment quicker
    keepSoFar(job); const p = about();
    finish(job, await getDraft({ ...p, have: whatFits(p.have) }, { stop: job.stop, onTitle: t => { job.title = t; job.show(); }, onText: t => { job.text += t; if (t.includes('\n')) job.show(); } }));
  });
}
const over = job => { clearInterval(job.clock); writing.delete(job.key); stayAwake(); };
function finish(job, { end, why, seconds, cents }) {
  const { key, how, on } = job, text = end === 'done' ? job.text : end === 'declined' ? '' : whole(job.text), { tasks, assumptions } = readDraft(text, how), got = tasks.length ? { text, end, seconds, cents, out: [], on } : null;
  over(job); state.setAnswer(key, end === 'stopped' ? null : got);
  // An answer without any tasks can be the right one: about a list that has everything, the AI says just that, as something it assumes.
  if (!got && end !== 'stopped') trouble.set(key, end === 'none' ? why : end !== 'done' ? end : !isNew(key) && assumptions.length ? 'nothing' : 'empty');
  if (gone(key)) return;
  if (end === 'stopped') { redraw(key); return toast(why ? 'Stopped before the AI began. It may still count as one of today’s drafts.' : 'Stopped. It still counts as one of today’s drafts.', got && ['Keep what came', () => { state.setAnswer(key, got); redraw(key); }]); }
  if (!redraw(key, { say: got && `${TITLE.look}, ${count(tasks.length, 'task')}.` })) news(key);
}

// Draws again where this draft is shown. False: it isn't on the screen right now.
function redraw(key, { begins, say } = {}) {
  const inSheet = open?.key === key, inStep = isNew(key) && location.hash === '#/new/3', at = document.activeElement, free = begins || !at || at === document.body || !!at.closest('.draft-head');
  if (inSheet) open.s.draw(); else if (inStep || location.hash === `#/p/${key}/tasks`) dispatchEvent(new Event('redraw'));
  if (!inSheet && !inStep) return false;
  // Whoever was at the top of the draft goes on at the top of what's there now. Anybody else stays where they are, and hears about it.
  const top = inSheet ? open.s.box.querySelector('h2') : document.querySelector('.draft-title, [data-key=draft-it], .ask-ai summary');
  if (free && top !== document.activeElement) top?.focus({ preventScroll: !begins }); else if (say) announce(say);
  return true;
}
// Finished while somebody was on another screen, or in another app
function news(key) {
  if (document.hidden) return document.addEventListener('visibilitychange', () => news(key), { once: true });
  const step = isNew(key), p = step ? state.draft() : state.project(key), ready = stage(key) === 'look'; if (!p || !ready && !trouble.has(key)) return;          // it's gone, or another tab has used it already
  toast(ready ? `The draft for “${p.name}” is ready.` : `The draft for “${p.name}” didn’t work out.`, [ready ? 'Look at it' : 'See why', () => closeAll(() => {
    const there = step ? '#/new/3' : `#/p/${key}/tasks`, then = () => { if (!step) openAdd(key, true); };
    if (location.hash === there) return then(); addEventListener('hashchange', () => setTimeout(then), { once: true }); location.hash = there; })]);
}

// The screen stays on while the AI is writing: when a phone falls asleep, the connection can break.
let lamp = null;
async function stayAwake() { try { if (writing.size && !lamp && !document.hidden) { lamp = await navigator.wakeLock.request('screen'); lamp.addEventListener('release', () => { lamp = null; }); } if (!writing.size) await lamp?.release(); } catch { /* this browser can't */ } }
// What has come so far is saved as it begins, and again when somebody goes to another app: the browser may close the page there.
const keepSoFar = ({ key, how, on, text }) => state.setAnswer(key, { text: readDraft(whole(text), how).tasks.length ? whole(text) : '', end: 'writing', seconds: 0, cents: null, out: [], on });
document.addEventListener('visibilitychange', () => { if (document.hidden) writing.forEach(keepSoFar); else stayAwake(); });
addEventListener('pagehide', () => writing.forEach(keepSoFar));

// ---------- The same app in two tabs ----------
// The tab that's writing holds a lock with the project's id in its name. The browser takes it back even when that tab is closed or
// crashes, so another tab knows whether a draft is still coming or broke off. (Where there are no locks, each tab goes by itself.)
const lockOf = key => `project-planner:draft:${key}`;
function holding(key, work) {
  let begun = false; const go = lock => { begun = true; return work(!!lock); };
  if (navigator.locks) navigator.locks.request(lockOf(key), { ifAvailable: true }, go).catch(e => { if (begun) throw e; go(true); }); else go(true);
}
const waiting = new Set();
function waitFor(key) {
  if (waiting.has(key)) return; waiting.add(key); const { on } = state.answer(key);
  // The other tab saves its draft just before it lets go, and that can take a moment to get here.
  const free = () => setTimeout(() => {
    waiting.delete(key); const a = state.answer(key); if (writing.has(key) || a?.end !== 'writing') return;
    if (a.on === on) { state.setAnswer(key, a.text ? { ...a, end: 'lost' } : null); if (!a.text) trouble.set(key, 'lost'); }
    redraw(key);
  }, 300);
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
  off: 'The connection broke before the AI could answer, so this one may still count. Check it, then try again.',
  busy: 'The AI has too much to do right now. Try again in a minute. This one didn’t count.',
  declined: 'The AI wouldn’t answer this one. Other words may help. It still counts as one of today’s drafts.',
  lost: 'The connection broke off before any tasks came. It still counts as one of today’s drafts.',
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
      !none && [may() && button('Let AI draft it', () => start(key, about, how), { class: 'second', 'data-key': 'draft-it' }), hint, may() && h('p', { class: 'hint' }, s?.left > 0 && `${s.left}${passcode() ? '' : ' free'} ${s.left === 1 ? 'draft' : 'drafts'} left today. `, button('What’s sent?', openSent, { class: 'plain', 'data-key': 'sent' }))],
      none && !off && h('p', {}, NONE_LEFT[s.why]?.() || WENT_WRONG.other), own(off, none));
    find(el)?.focus({ preventScroll: true });
  };
  draw(); const was = lastLook(), typing = () => el.contains(document.activeElement) && document.activeElement.matches('textarea');
  look().then(s => { if (s !== was && el.isConnected && !typing()) draw(); });
  return { el, draw };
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
const TITLE = { ask: 'Let AI draft it', write: 'Writing your draft', elsewhere: 'Writing your draft', look: 'Here’s a draft' };
// On a sheet, the sheet's own title says it already.
const heading = (key, about, more) => h('div', { class: 'draft-head' }, h('div', {}, isNew(key) && h('h2', { class: 'draft-title', tabindex: '-1' }, TITLE[stage(key)]), about), more);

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
const elsewhereView = key => h('section', { class: 'draft' }, heading(key, h('p', { class: 'hint' }, 'In another tab. It’ll be here, too, as soon as it’s finished.')));

// ---------- Looking it over ----------
const HOW_IT_ENDED = { cut: 'The AI ran out of room, so the end may be missing.', lost: 'The connection broke off, so the end may be missing.', stopped: 'You stopped it, so the end is missing.' };
const facts = t => [t.kind === 'milestone' ? 'Milestone' : t.kind === 'event' ? (t.on ? `Event, ${day(t.on)}` : 'Event') : t.days === null ? 'No length' : t.kind === 'wait' ? `${daysText(t.days * DAY)} of waiting` : daysText(t.days * DAY), t.who && t.who !== 'Me' && t.who, t.priority && t.priority !== 'must' && t.priority, t.note && 'with a note'].filter(Boolean).join(', ');

// `ends` says in a few words what kind of plan it makes. `typed` is what was in the box before.
function lookView(key, how, { ends, typed = '' } = {}) {
  const a = state.answer(key), mine = readList(typed, how).tasks, { tasks, risks, assumptions } = readDraft(a.text, how, typed), out = new Set(a.out), left = tasks.filter((t, i) => !out.has(i)).length, id = `${key}-${a.on}`;
  const set = change => { state.setAnswer(key, { ...a, ...change }); redraw(key); }, missing = notThere(mine, tasks), one = missing.length === 1;
  const addBack = () => set({ text: `${a.text.trimEnd()}\n# What you typed\n${linesFor(mine, tasks).join('\n')}\n` });
  const row = ({ t, i }) => h('li', {}, h('label', { class: `pick ${out.has(i) ? 'off' : ''}` }, h('input', { type: 'checkbox', checked: !out.has(i), 'data-key': `keep-${i}`, on: { change: () => set({ out: out.has(i) ? a.out.filter(x => x !== i) : [...a.out, i] }) } }), h('span', {}, t.name, h('small', {}, facts(t)))));
  const list = items => h('ul', { class: 'dots' }, items.map(x => h('li', {}, x)));
  return h('section', { class: 'draft' }, heading(key, [ends !== undefined && h('p', {}, `${count(left, 'task')}. `, ends), h('p', { class: 'hint' }, 'Open a part to leave something out.')]),
    HOW_IT_ENDED[a.end] && h('p', { class: 'trouble' }, HOW_IT_ENDED[a.end]),
    passcode() && a.cents !== null && h('p', { class: 'hint' }, `Only you see this: it took ${count(a.seconds, 'second')} and cost ${count(a.cents, 'cent')}.`),
    missing.length > 0 && h('div', { class: 'state' }, h('p', {}, `You typed ${quoted(missing.map(t => t.name), { end: '.' })} The draft doesn’t have ${one ? 'it' : 'them'} in those words.`), button(one ? 'Add it' : 'Add them', addBack, { class: 'second' })),
    assumptions.length > 0 && fold(`guess-${id}`, ['What it guessed', h('small', {}, 'Is any of this wrong?')], [list(assumptions), h('p', { class: 'hint' }, rich('Each guess is an [assumption|assumption]. They go into your notes, so you can check them.'))], { extra: String(assumptions.length) }),
    partsOf(tasks).map(([name, items]) => { const kept = items.filter(x => !out.has(x.i)); return fold(`part-${id}-${name}`, [name || 'Everything else', h('small', { class: 'cut' }, kept.map(x => x.t.name).join(', ') || 'Left out')], h('ul', { class: 'picks' }, items.map(row)), { extra: kept.length < items.length ? `${kept.length} of ${items.length}` : String(items.length) }); }),
    risks.length > 0 && fold(`risks-${id}`, ['What could go wrong', h('small', {}, 'With a plan for each')], [list(risks.map(r => r.text)), h('p', { class: 'hint' }, 'These go into your notes, too.')], { extra: String(risks.length) }));
}
const throwAway = key => button('Throw it away', () => { const a = state.answer(key); state.setAnswer(key, null); redraw(key); toast('The draft is gone.', ['Undo', () => { state.setAnswer(key, a); redraw(key); }]); }, { class: 'plain', 'data-key': 'throw-away' });

// ---------- Where it's used ----------
// The last step of a new project. d: what's been typed in so far.
export function listStep(d, how, { keep, make }) {
  const key = d.id, at = stage(key), about = () => forAI(d, d.start, d.list), plan = button('Make the plan', make, { class: 'main' });
  if (at === 'write') return writingView(writing.get(key));
  if (at === 'elsewhere') return elsewhereView(key);
  if (at === 'look') {
    const { tasks } = fromDraft(key, how, d.list), is = state.answer(key).end === 'done' && tasks.length > 0 && planFor(cleanProject({ ...d, due: d.due || null, tasks }), state.now()), m = is && !is.goal && is.margin !== null ? is.margin : null;
    const late = is && is.margin !== null && is.margin < 0, ends = is && is.finishDate ? h('b', { class: late ? 'late' : null }, standing(is), m !== null && (late ? `, ${daysText(m)} late` : m >= DAY && `, ${count(Math.floor(m / DAY), 'day')} to spare`), '.') : '';
    return [lookView(key, how, { ends, typed: d.list }), h('div', { class: 'row-buttons' }, plan, throwAway(key))];
  }
  // Writing a long list out again would take the AI all the room it has. What's missing from it fits, so that's the way for one.
  const long = () => d.list.trim().length > MOST.typed, hint = h('p', { class: 'hint' }), say = () => fill(hint, long() ? 'Your list is too long for the AI to write out again. Make the plan first. Then tap “Let AI draft it” on Tasks, and it adds what’s missing.'
    : [d.list.trim() ? 'It keeps what you’ve typed and adds what’s missing.' : 'It writes a first list for you to look over.', !d.goal.trim() ? [' You haven’t said what done looks like, so it will have to guess. ', link('Say it now', '#/new/1')] : d.list.trim() ? ' You look it over before anything is added.' : '']); say();
  const ask = askBlock(key, { about, how, hint, may: () => !long(), own: off => ownChat({ about, off }) }), type = v => { const was = long(); keep({ list: v }); say(); if (long() !== was) ask.draw(); };
  return [ask.el, listField({ label: 'Or type it in, one task on each line', text: d.list, how, onInput: type }), h('div', { class: 'row-buttons' }, plan)];
}

// For a project that has a list already: more tasks, pasted or drafted
export function openAdd(pid, ai) {
  const p = state.project(pid), now = state.now(), how = { perWeek: p.workdays.length, from: now }, about = () => { const x = state.project(pid); return forAI(x, x.start > now ? x.start : now); }; let text = '';
  const add = drafted => {
    const was = state.answer(pid); if (drafted && !was?.text) return s.draw();
    const made = drafted ? fromDraft(pid, how) : fromList(text, how), n = made.tasks.length;
    if (!n) return s.box.querySelector('textarea')?.focus(); if (full(state.project(pid), n)) return;
    closeAll(() => { if (drafted) state.setAnswer(pid, null); const r = state.change(pid, x => ({ ...x, tasks: addTasks(x, made), notes: [...x.notes, ...made.notes], unsure: x.unsure || made.unsure }));
      tell({ ...r, undo: () => { if (drafted) state.setAnswer(pid, was); r.undo(); } }, [`Added ${count(n, 'task')}.`, aboutLinks(made)].filter(Boolean).join(' ')); });
  };
  const typeIt = () => listField({ text, how, onInput: v => { text = v; } });
  const asking = () => {
    const { have } = about(), fits = whatFits(have).length, hint = h('p', { class: 'hint' }, 'It reads what you’ve told the app about this project and writes what’s missing from the list. You look it over before anything is added.', fits < have.length && ` Your list is long. The AI only reads the first ${fits} of your ${have.length} tasks, so look out for doubles.`);
    return askBlock(pid, { about, how, hint, own: (off, only) => ownChat({ about, off, open: only, more: [typeIt(), h('div', { class: 'row-buttons' }, button('Add these', () => add(false), { class: 'main' }))] }) }).el;
  };
  const s = ai ? sheet({ title: () => TITLE[stage(pid)], onClose: () => { open = null; trouble.delete(pid); dispatchEvent(new Event('redraw')); },
    body: () => ({ ask: asking, write: () => writingView(writing.get(pid)), elsewhere: () => elsewhereView(pid), look: () => [lookView(pid, how), h('div', { class: 'row-buttons' }, throwAway(pid))] })[stage(pid)](),
    foot: () => { const n = stage(pid) === 'look' && fromDraft(pid, how).tasks.length; return n === false ? null : h('p', {}, h('span', {}, n ? count(n, 'task') : 'Everything is left out.'), n > 0 && button('Add these', () => add(true), { class: 'main' })); } })
    : sheet({ title: 'Paste a list', body: typeIt, foot: () => h('p', {}, h('span', {}, ''), button('Add these', () => add(false), { class: 'main' })) });
  if (ai) open = { key: pid, s };
  return s;
}
