// The sheet for working on a task. “Start” opens it: what would be enough, what you did today and on the days before, and an AI that says whether
// that's enough. Everything is saved while it's typed. The AI gets it only after a tap on “Ask AI if it’s enough.”

import { planFor, toNum } from './engine.js?v=7';
import { h, button, link, rich, sheet, day, dayWithName, toast, hideToast, closeAll, copyText, announce } from './ui.js?v=7';
import { LONGEST, A_DAY } from './store.js?v=7';
import { checkRequest } from './ask.js?v=7';
import { getCheck, look, lastLook, passcode, passTrouble } from './ai.js?v=7';
import { hasWritten, markOf, forCheck, readCheck } from './check.js?v=7';
import { openTask } from './tasks.js?v=7';
import { tryToStart } from './plan.js?v=7';
import { finishTask } from './actions.js?v=7';
import * as state from './state.js?v=7';

const taskOf = (pid, id) => state.project(pid)?.tasks.find(t => t.id === id);
let open = null;          // the sheet that's open now: { pid, id, s, save }
const isOpen = (pid, id) => open?.pid === pid && open.id === id;

// ---------- The sheet ----------
const TITLE = t => t.status === 'done' ? 'What you did' : t.status === 'hold' ? 'On hold' : t.status === 'todo' ? 'Before you start' : t.kind === 'wait' ? 'Waiting' : 'Working on it';
export function openWork(pid, id) {
  if (!taskOf(pid, id)) return;
  const hadNote = !!taskOf(pid, id).note, mine = new Map(); let today = state.now(), typed = {}, clock = 0, touched = false;          // mine: what's in each box since it was typed in, down to a space at the end
  // Half a second after the last letter it's saved, and also before anything else happens with it. Then “Ask again” may be there.
  const save = () => { clearTimeout(clock); const { days, ...rest } = typed; if (!days && !Object.keys(rest).length) return; typed = {};
    state.write(pid, id, t => ({ ...rest, ...(days && { log: [...(t.log || []).filter(d => !(d.on in days)), ...Object.entries(days).map(([on, text]) => ({ on, text }))] }) })); };
  const type = change => { typed = { ...typed, ...change, ...(change.days && { days: { ...typed.days, ...change.days } }) }; touched = true; clearTimeout(clock); clock = setTimeout(() => { save(); s.draw(); }, 500); };
  const box = (key, value, rows, more, set) => h('textarea', { rows, value: mine.get(key) ?? value, spellcheck: 'true', 'data-key': key, ...more, on: { focus: hideToast, input: e => { mine.set(key, e.target.value); set(e.target.value); } } });
  const field = (label, hint, area) => h('label', { class: 'field' }, h('span', { class: 'field-name' }, label), hint && h('span', { class: 'hint' }, hint), area);
  const s = sheet({ title: () => { const t = taskOf(pid, id); return t ? TITLE(t) : ''; }, cls: 'work-sheet',
    body: () => {
      save(); const p = state.project(pid), t = taskOf(pid, id); if (!t) return [];
      if (today !== state.now()) { today = state.now(); mine.clear(); }          // left open overnight: what was in “Today” is under “Earlier” now
      const log = t.log || [], before = log.filter(d => d.on !== today).reverse();
      return [
        h('p', { class: 'work-name' }, t.name),
        h('p', { class: 'hint' }, when(p, t, today), ' ', button('Change the task', () => closeAll(() => openTask(pid, id)), { class: 'plain', 'data-key': 'change' })),
        t.kind === 'work' && field('What would be enough?', rich('Its [acceptance criteria|acceptance-criteria]. Say it so that somebody else could check it.'), box('done-when', t.doneWhen || '', 2, { maxlength: 600, class: 'grows', placeholder: 'Everybody on the list has answered' }, v => type({ doneWhen: v }))),
        (hadNote || t.note) && field('Note', '', box('note', t.note, 2, { maxlength: LONGEST, class: 'grows' }, v => type({ note: v }))),
        field(['Today', h('small', {}, `, ${dayWithName(today)}`)], t.kind === 'work' ? 'What did you do, and what came of it?' : 'What happened?', box('today', log.find(d => d.on === today)?.text || '', 5, { maxlength: A_DAY, class: 'grows' }, v => type({ days: { [today]: v } }))),
        t.kind === 'work' && askBlock(p, t, save),
        before.length > 0 && h('section', { class: 'earlier' }, h('h3', { class: 'small-title' }, 'Earlier'), before.map(d => h('label', { class: 'field' }, h('span', { class: 'field-name' }, dayWithName(d.on)), box(`day-${d.on}`, d.text, 2, { maxlength: A_DAY, class: 'grows' }, v => type({ days: { [d.on]: v } }))))),
      ];
    },
    foot: () => { const t = taskOf(pid, id); if (!t) return null; const isWork = t.kind === 'work' || t.kind === 'wait';
      return h('p', {}, h('span', { class: 'hint' }, 'Saved as you type'), t.status === 'todo' && isWork ? button('Start', () => { save(); closeAll(() => tryToStart(pid, id)); }, { class: 'main' }) : t.status === 'doing' ? button('Done', () => { save(); closeAll(() => finishTask(pid, id)); }, { class: 'main' }) : button('Close', () => s.close(), { class: 'main' })); },
    onClose: () => { save(); if (open?.s === s) open = null; if (touched) dispatchEvent(new Event('redraw')); } });
  open = { pid, id, s, save, mine };
  if (taskOf(pid, id).kind === 'work' && pid !== 'example') { const was = lastLook(); look().then(now => { if (now !== was && open?.s === s) s.draw(); }); }
  return s;
}
// When it should be done, in a few words
function when(p, t, now) {
  if (t.status === 'done') return `Finished ${day(t.doneOn)}.`; if (t.status === 'hold') return 'The plan goes on without it.';
  const a = planFor(p, now).tasks.get(t.id); if (!a || a.hold) return '';
  if (t.status === 'doing') return a.isUp ? 'It should be over by now.' : `Day ${toNum(now) - toNum(t.startedOn || now) + 1}, should end ${a.endDate === now ? 'today' : day(a.endDate)}.`;
  return `Planned for ${day(a.startDate)}.`;
}
// The phone may close the page while somebody is in another app. And when they come back, it may be another day.
for (const [where, name] of [[document, 'visibilitychange'], [window, 'pagehide']]) where.addEventListener(name, () => { open?.save(); if (open && !document.hidden) open.s.draw(); });

// ---------- Asking ----------
const asking = new Map(), trouble = new Map();          // task → what's coming in, and what went wrong
const NONE_LEFT = {
  you: () => passcode() ? 'You’ve used all of today’s checks. There are more tomorrow.' : 'Today’s free checks are used up. There are more tomorrow.',
  everyone: () => 'Today’s free checks are used up. There are more tomorrow.',
  month: () => 'This month’s AI is used up. There’s more next month.',
  credit: () => 'The AI is used up for now.',
};
const WENT_WRONG = {
  off: 'The connection broke before the AI could answer, so this one may still count. Check it, then try again.',
  busy: 'The AI has too much to do right now. Try again in a minute. This one didn’t count.',
  declined: 'The AI wouldn’t answer this one. Other words may help. It still counts as one of today’s checks.',
  lost: 'It broke off before there was an answer. It still counts as one of today’s checks.',
  empty: 'The AI’s answer didn’t make sense. Try again. This one still counts.',
  passcode: 'Your passcode has changed.', 'too-many-tries': 'Too many wrong passcodes today. Yours works again tomorrow.',
  other: 'The AI isn’t answering right now. This one didn’t count. Try again later, or use your own AI chat.',
};
WENT_WRONG.cut = WENT_WRONG.lost;

function askBlock(p, t, save) {
  if (p.example) return h('p', { class: 'hint gap' }, 'In a project of your own, an AI can tell you here if it’s enough.');
  const job = asking.get(t.id); if (job) return h('section', { class: 'verdict', 'data-key': 'verdict' }, h('h3', {}, 'The AI is reading it'), answerLines(readCheck(whole(job.text)), t) || h('div', { class: 'busy', 'aria-hidden': 'true' }, h('i'), h('i'), h('i')));
  const c = lastLook()?.checks, known = !!lastLook(), bad = trouble.get(t.id), off = known && !c, none = known && !c?.left && !(bad === 'off' && off), old = t.look && t.look.of !== markOf(t);
  const may = !none && (!t.look || old || bad), said = t.look && !bad && answer(p, t, old), more = !may && !none && c && !['enough', 'help'].includes(readCheck(t.look.text)?.answer);          // more: writing on brings “Ask again” back
  return h('div', { class: 'ask-ai' },
    passTrouble() && h('p', { class: 'trouble', role: 'alert' }, WENT_WRONG[passTrouble() === 'changed' ? 'passcode' : passTrouble()], ' ', link('Type the new one', '#/owner')),
    bad && !NONE_LEFT[bad] && h('p', { class: 'trouble', role: 'alert' }, WENT_WRONG[bad] || WENT_WRONG.other),
    !old && said,
    may && button(t.look ? 'Ask again' : 'Ask AI if it’s enough', () => { save(); ask(p.id, t.id); }, { class: 'second', 'data-key': 'ask' }),
    none && h('p', {}, NONE_LEFT[c?.why]?.() || 'The AI isn’t answering right now.'),
    h('p', { class: 'hint' }, more && 'Write more above, and you can ask again. ', (may || more) && c?.left > 0 && `${c.left}${passcode() ? '' : ' free'} ${c.left === 1 ? 'check' : 'checks'} left today. `, button('What’s sent?', openSent, { class: 'plain', 'data-key': 'sent' }), none && [' ', copyButton(p.id, t.id, save)]),
    old && said);
}
const copyButton = (pid, id, save) => button('Copy it for your own AI chat', async e => { const b = e.currentTarget; save(); const t = taskOf(pid, id); if (!hasWritten(t)) return writeFirst(); const ok = await copyText(checkRequest(forCheck(state.project(pid), t))); b.textContent = ok ? 'Copied. Paste it into any AI chat' : 'It wouldn’t copy'; }, { class: 'plain', 'data-key': 'copy-check' });
const writeFirst = () => { open?.s.box.querySelector('[data-key=today]')?.focus(); toast('Write down what you did first. That’s all the AI gets to see.'); };
const whole = text => text.slice(0, text.lastIndexOf('\n') + 1);          // only the lines that are finished

async function ask(pid, id) {
  const t = taskOf(pid, id), p = state.project(pid); if (!hasWritten(t)) return writeFirst(); if (asking.has(id)) return;
  const job = { text: '', lines: 0 }, of = markOf(t), on = state.now(); trouble.delete(id); asking.set(id, job); draw(pid, id);
  const { end, why } = await getCheck(forCheck(p, t), { stop: new AbortController(), onText: more => { job.text += more; const n = job.text.split('\n').length; if (n !== job.lines) { job.lines = n; draw(pid, id); } } });
  asking.delete(id); const text = end === 'done' ? job.text : end === 'declined' ? '' : whole(job.text), a = readCheck(text);
  if (a) { if (!state.write(pid, id, () => ({ look: { on, of, text, whole: end === 'done' } }))) return; } else trouble.set(id, end === 'none' ? why : end === 'done' ? 'empty' : end);
  look().then(() => draw(pid, id));          // how many are left now
  if (isOpen(pid, id)) { draw(pid, id); show(); announce(a ? `${SAYS[a.answer]}. ${a.why}` : WENT_WRONG[trouble.get(id)] || WENT_WRONG.other); }
  else toast(a ? `The AI looked at “${t.name}.”` : `The AI couldn’t look at “${t.name}.”`, [a ? 'Read it' : 'See why', () => closeAll(() => openWork(pid, id))]);
}
const draw = (pid, id) => { if (isOpen(pid, id)) open.s.draw(); };
// The answer moves to the top of the sheet, unless somebody is writing on.
const show = () => { const box = open.s.box; if (!document.activeElement?.matches('textarea')) box.querySelector('.verdict, .ask-ai')?.scrollIntoView({ block: 'start' }); };          // at once: a slow slide would stop halfway when the sheet is drawn again

// ---------- Its answer ----------
const SAYS = { enough: 'It’s enough', almost: 'Almost', not: 'Not yet', unsure: 'Can’t tell yet', other: 'This looks like another task', help: 'Please talk to somebody now' };
export const lastWord = t => { const a = t.look && readCheck(t.look.text); return a && a.answer !== 'help' ? SAYS[a.answer] : ''; };
const list = (title, lines) => lines.length > 0 && [h('h4', {}, title), h('ul', { class: 'dots' }, lines.map(x => h('li', {}, x)))];
// 988 and its hours: https://www.usa.gov/features/the-988-lifeline-and-other-mental-health-services (opened December 24, 2026). It says “call,” not “text.”
const call = n => link(n, `tel:${n}`);
const helpLines = a => [h('h3', {}, SAYS.help), a.why && h('p', {}, a.why), h('p', { class: 'reading gap' }, 'In the United States, call ', call('988'), ', day or night. If a life is in danger right now, call ', call('911'), '.'), h('p', { class: 'reading gap' }, 'Anywhere else, call your local emergency number.')];
function answerLines(a, t, use) {
  if (a?.answer === 'help') return helpLines(a);
  return a && [h('h3', { class: `says ${a.answer}` }, SAYS[a.answer]), a.why && h('p', {}, a.why), list('Do this next', a.missing), list('Ideas that could help', a.idea), list('What’s good', a.good), a.fits && [h('h4', {}, 'Is it the right work?'), h('p', {}, a.fits)], list('Check this yourself', a.check),
    a.doneWhen && !t.doneWhen?.trim() && [h('h4', {}, 'What would be enough'), h('p', {}, a.doneWhen), use && button('Use this', () => use(a.doneWhen), { class: 'small', 'data-key': 'use-done-when' })]];
}
function answer(p, t, old) {
  const a = readCheck(t.look.text); if (!a) return null;
  const use = words => { open?.save(); open?.mine.delete('done-when'); state.write(p.id, t.id, x => { const next = { ...x, doneWhen: words }; return { doneWhen: words, ...(!old && { look: { ...x.look, of: markOf(next) } }) }; }); draw(p.id, t.id); };
  return h('section', { class: 'verdict' }, (old || t.look.on !== state.now()) && h('p', { class: 'hint' }, `From ${t.look.on === state.now() ? 'earlier today' : day(t.look.on)}${old ? ', before you wrote more' : ''}.`), answerLines(a, t, use), !t.look.whole && h('p', { class: 'hint' }, 'It broke off here.'),
    a.answer !== 'help' && h('p', { class: 'hint' }, 'That’s an AI’s opinion. It only knows what you wrote here, and it can be wrong.'));
}
const openSent = () => sheet({ title: 'What’s sent?', body: () => [
  h('p', { class: 'reading' }, 'Nothing, until you tap “Ask AI if it’s enough.” Then only this:'),
  h('ul', { class: 'dots' }, ['The project’s name, and what done looks like', 'This task, what would be enough, and its note', 'What you wrote down for it, the newest 8,000 letters', 'The names of the tasks right before and after it', 'The AI’s last answer about it'].map(x => h('li', {}, x))),
  h('p', { class: 'reading gap' }, 'It goes to this app’s own server, and from there to Claude, an AI made by Anthropic.'),
  h('p', { class: 'reading gap' }, 'This app doesn’t keep any of it. It only counts the checks, with a scrambled code of your internet connection that changes every day.'),
  h('p', { class: 'reading gap' }, 'Anthropic keeps it for 30 days, or longer if its safety checks flag something, and says it won’t train an AI on it without permission. ', link('Read that on Anthropic’s page', 'https://platform.claude.com/docs/en/manage-claude/api-and-data-retention'), '.'),
  h('p', { class: 'reading gap' }, h('b', {}, 'So leave out anything private,'), ' like a password or somebody’s health.')] });
