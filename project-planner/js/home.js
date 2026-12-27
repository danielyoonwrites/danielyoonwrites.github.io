// The first screen, making a project, its settings, and the backup file.

import { planFor, moveDue, daysText, quoted, today, DAY } from './engine.js?v=10';
import { h, button, icon, rich, fold, sheet, dateBox, day, dayWithName, standing, count, toast, closeAll, download, LONG_DAYS, goInstead, goBackPast } from './ui.js?v=10';
import { cleanProject, backupText, readBackup, compare, typedIn, uid } from './store.js?v=10';
import { LESSONS } from './lessons.js?v=10';
import { TERMS } from './terms.js?v=10';
import { timeline } from './plan.js?v=10';
import { learnRows } from './learn.js?v=10';
import { listStep, stage, fromList, fromDraft, unused, aboutLinks } from './draft.js?v=10';
import { openSent } from './sent.js?v=10';
import { wayList, openWhich } from './ways.js?v=10';
import { guideNotes } from './charter.js?v=10';
import { look } from './ai.js?v=10';
import { full } from './actions.js?v=10';
import { exampleProject } from './example.js?v=10';
import * as state from './state.js?v=10';

// ---------- The first screen ----------
function projectRow(p) {
  const plan = planFor(p, state.now()), open = p.tasks.filter(t => t.status !== 'done' && t.status !== 'hold'), doing = open.filter(t => t.status === 'doing');
  const when = !p.tasks.length ? 'No tasks yet' : plan.allDone ? `Finished ${day(plan.finishDate)}` : plan.goal ? `${plan.goal.passed ? 'It was ' : ''}${dayWithName(plan.goal.on)}` : plan.finishDate ? `Finishes ${dayWithName(plan.finishDate)}` : 'Everything left is on hold';
  const late = plan.margin !== null && plan.margin < 0 && !plan.allDone, next = doing[0] || plan.order.map(id => p.tasks.find(t => t.id === id)).find(t => t.status === 'todo');
  return h('li', {}, h('a', { class: 'line', href: `#/p/${p.id}` }, h('span', {}, h('strong', {}, p.name), h('small', {}, when, late && [', ', h('b', { class: 'late' }, `${daysText(plan.margin)} ${plan.goal ? 'short' : 'late'}`)], next && `. ${doing[0] ? 'Now' : 'Next'}: ${next.name}`)), icon('next', 20)));
}

// One plan that can't be shown doesn't take the others with it.
const rowFor = p => { try { return projectRow(p); } catch (e) { console.error(e); return h('li', {}, h('a', { class: 'line', href: `#/p/${p.id}` }, h('span', {}, h('strong', {}, p.name), h('small', {}, 'The app can’t show this one right now.')), icon('next', 20))); } };

// A small picture of a real plan, from the example.
function preview() {
  const p = exampleProject(state.now()), plan = planFor(p, state.now());
  const ids = plan.order.filter(id => ['crop', 'tall', 'text', 'clips', 'week', 'polish', 'done'].includes(id));
  return h('a', { class: 'preview', href: '#/p/example', 'aria-label': 'Look at a real plan, the video editor on this site' },
    h('span', { class: 'preview-head' }, h('span', {}, 'Video editor'), h('strong', {}, dayWithName(plan.finishDate))), timeline(p, plan, state.now(), { ids, ticks: 3 }),
    h('span', { class: 'preview-notes' }, h('span', {}, h('mark', {}, 'Red'), ' can’t slip.'), h('span', {}, h('mark', {}, 'Blue'), ' can wait, as far as the line.')));
}

export function homeScreen() {
  justMade = false;
  const list = state.projects(), any = list.length > 0, some = any || typedIn(state.draft());          // some: there's something to keep, even if it's only the project somebody has started
  const backup = fold('backup', 'Where your plans are kept', [
    h('p', {}, 'Only in this browser, on this device. Nothing you type is sent anywhere, unless you tap “Let AI draft it” or “Ask AI if it’s enough.” ', button('What’s sent then?', () => openSent(), { class: 'plain' })),
    h('p', {}, 'If you clear the browser’s data, your plans go with it, so save a backup file now and then.'),
    state.everything().backedUp && h('p', { class: 'hint' }, `Last backup: ${day(state.everything().backedUp)}.`),
    h('div', { class: 'row-buttons' }, some && button('Save a backup file', saveBackup, { class: 'second' }), button('Open a backup file', openBackup, { class: some ? 'plain' : 'second' }))]);
  const half = state.draft(), guided = half?.guide?.on, go = guided ? `${GUIDE}/${half.guide.at}` : '#/new';          // where the one that's been started goes on
  const learn = h('section', { class: 'home-learn' }, h('h2', {}, 'Learn as you go'), h('p', {}, `${LESSONS.length} tips on how to run a project and why, and ${TERMS.length} terms in plain English.`), learnRows());
  if (any) return { title: 'Your projects', home: true, body: [
    h('ul', { class: 'lines big-lines' }, list.map(rowFor)),
    h('div', { class: 'row-buttons' }, h('a', { class: 'main', href: go }, half ? 'Finish the one you started' : 'Plan another'), !guided && h('a', { class: 'plain', href: GUIDE }, 'Walk me through it'), h('a', { class: 'plain', href: '#/p/example' }, 'Look at a real one')), learn, backup] };
  return { title: 'Know what to do today, and when you’ll be done.', home: true, hero: true, body: [
    h('div', { class: 'hero' }, h('div', {}, h('p', { class: 'lead' }, 'Type what needs doing. The app works out the dates, shows you what can’t slip, and teaches you how project managers think along the way.'),
      h('div', { class: 'row-buttons' }, h('a', { class: 'main', href: go }, half ? 'Finish the plan you started' : 'Plan a project'), h('a', { class: 'second', href: '#/p/example' }, 'Look at a real one')),
      !guided && h('div', { class: 'first-time' }, h('h2', {}, 'First time running a project?'), h('p', {}, 'Answer one question at a time, and see why each one matters. You’ll end up with a plan, and your project on one page.'), h('a', { class: 'second', href: GUIDE }, 'Walk me through it'))), preview()),
    learn, backup] };
}

export function saveBackup() { download(`project-plans-backup-${state.now()}.json`, backupText(state.everything()), 'application/json'); state.backedUp(); toast('Saved a backup file. Keep it somewhere you’ll find it.'); }
function openBackup() {
  const pick = h('input', { type: 'file', accept: '.json,application/json', on: { change: async () => {
    const f = pick.files[0]; if (!f) return; const saved = f.size < 2e7 ? readBackup(await f.text()) : null;
    if (!saved) return toast('That isn’t a backup from this app.');
    const { missing, newer, older } = compare(saved, state.projects()), names = list => list.length > 1 ? count(list.length, 'project') : `“${list[0].name}”`;
    const take = more => {
      const took = [...missing, ...newer, ...more], kept = older.filter(p => !more.includes(p)), { undo, begun, boxes } = state.bringBack(saved, took, kept);
      toast([missing.length ? `${count(missing.length, 'project')} brought back${begun === 'back' ? ', and the one you’d started' : ''}.` : begun === 'back' && 'The project you’d started is back.',
        newer.length && `${names(newer)} ${newer.length > 1 ? 'were' : 'was'} newer in the file, so that’s what you have now.`, more.length && `${names(more)} ${more.length > 1 ? 'are' : 'is'} back to how the file has it.`,
        boxes.length && `What you’d typed for ${names(boxes)} is back, too.`, begun === 'waits' && 'The file has a project you’d started, too. Finish the one here, and then open the file again.',
        !took.length && !boxes.length && !begun && (kept.length ? 'Nothing changed.' : 'Everything in that file is already here.')].filter(Boolean).join(' '), (took.length || boxes.length || begun === 'back') && ['Undo', undo]); };
    if (older.length) whichOne(older, take); else take([]); } } });
  pick.click();
}
// Only asked when the file has an older copy of something that's here. Closing it keeps the ones here.
function whichOne(older, then) {
  const one = older.length === 1, mine = state.project(older[0].id), when = p => p.changed ? day(today(new Date(p.changed))) : ''; let picked = [];
  const dates = one && when(mine) && when(older[0]) && when(mine) !== when(older[0]) ? ` The one here was changed ${when(mine)}, and the one in the file ${when(older[0])}.` : ` The ${one ? 'one' : 'ones'} here ${one ? 'was' : 'were'} changed later.`;
  const s = sheet({ title: one ? 'Which one do you want?' : 'Which ones do you want?', body: () => [
    h('p', { class: 'reading' }, one ? `“${older[0].name}” is in that file, and it’s here, too.` : `${count(older.length, 'project')} in that file are here, too: ${quoted(older.map(p => p.name), { end: '.' })}`, dates),
    h('div', { class: 'row-buttons' }, button(one ? 'Keep the one here' : 'Keep the ones here', () => s.close(), { class: 'main' }), button(one ? 'Use the one from the file' : 'Use the ones from the file', () => { picked = older; s.close(); }, { class: 'second' }))],
    onClose: () => then(picked) });
}

// ---------- A new project, one thing on each screen ----------
// There are two ways through it: the four steps in here, and, for a first project, the longer way with a reason for every question (guide.js). They
// share one draft, so somebody can change from one to the other and keep what they've typed.
export const GUIDE = '#/new/guide';
const fresh = () => ({ id: uid('n'), name: '', goal: '', start: state.now(), due: '', workdays: [1, 2, 3, 4, 5], daysOff: [], method: 'waterfall', list: '' });          // the id says whose draft it is, while an AI writes one
const dayChips = (value, set) => h('div', { class: 'chips week' }, [1, 2, 3, 4, 5, 6, 0].map(d => button(LONG_DAYS[d].slice(0, 3), () => set(value.includes(d) ? value.filter(x => x !== d) : [...value, d].sort()), { 'aria-pressed': String(value.includes(d)), 'aria-label': LONG_DAYS[d], 'data-key': `weekday-${d}` })));
// `off` is a day that's been picked but not added yet. Going on without “Add” adds it, so it's never lost.
const withOff = ({ daysOff, off }) => off ? [...new Set([...daysOff, off])].sort() : daysOff;
const daysOffBox = ({ daysOff: value, off }, set) => h('div', { class: 'field' }, h('span', { class: 'hint' }, 'Holidays, trips, any day you won’t work on this.'), value.length > 0 && h('div', { class: 'chips' }, value.map(d => button([day(d), icon('close', 16)], () => set({ daysOff: value.filter(x => x !== d) }), { class: 'chip on', 'aria-label': `Remove ${day(d)}` }))),
    h('span', { class: 'date-row' }, dateBox('A day off', off, v => { off = v || ''; set({ off }, true); }, { 'data-key': 'day-off' }), button('Add', () => off && set({ daysOff: withOff({ daysOff: value, off }), off: '' }), { class: 'second', 'data-key': 'add-day-off' })));

// What's been typed so far, and two ways to save a change to it: `keep`, and `again`, which draws the screen again, too.
export function soFar() {
  const was = state.draft(), d = { ...fresh(), ...was }; if (was && !was.id) { d.id = uid('n'); state.setDraft(d); }          // from before they had one
  const keep = change => { Object.assign(d, change); state.setDraft(d); };
  return { d, keep, again: change => { keep(change); dispatchEvent(new Event('redraw')); } };
}

// A half-typed project can be dropped, to begin with another one or because one of its screens doesn't open. What an AI wrote for it goes along.
export function startOver() {
  const was = state.draft(), its = state.answer(was.id), first = location.hash.startsWith(GUIDE) ? GUIDE : '#/new'; state.setDraft(null); if (location.hash === first) dispatchEvent(new Event('redraw')); else goInstead(first);
  toast(was.name.trim() ? `“${was.name.trim()}” is gone.` : 'All of that is gone.', ['Undo', () => { state.setDraft(was); if (its) state.setAnswer(was.id, its); dispatchEvent(new Event('redraw')); }]);
}
export const startOverButton = d => typedIn(state.draft()) && ['ask', 'look'].includes(stage(d.id)) && button('Start over', startOver, { class: 'plain', 'data-key': 'start-over' });

// After a plan is made, the steps behind it are over: going back passes them by and ends on the first screen.
let justMade = false, wait = 0;
const passBy = () => { goBackPast(hash => hash.startsWith('#/new')); clearTimeout(wait); wait = setTimeout(() => { if (justMade && location.hash.startsWith('#/new')) { justMade = false; dispatchEvent(new Event('redraw')); } }, 500); };
const NOTHING = { title: 'New project', back: '#/', body: [] };
// What to show instead of a step: nothing, on the way past it, or on the way to the first step, because there's no name yet.
export function notThisStep(step, first) {
  if (justMade && !state.draft()) { queueMicrotask(passBy); return NOTHING; }
  if (step > 1 && !state.draft()?.name) { queueMicrotask(() => goInstead(first)); return NOTHING; }
  if (step > 1) look();                    // so the step with the tasks knows already whether there's an AI draft left
  return null;
}

export const howOf = d => ({ perWeek: d.workdays.length, from: d.start });          // how a list's lengths and dates are read
// What the plan will have in it: from the AI's draft that's being looked over, or from the list
export const madeOf = d => stage(d.id) === 'look' ? fromDraft(d.id, howOf(d)) : fromList(d.list, howOf(d));
export function makePlan(d) {
  if (state.draft()?.id !== d.id) return;          // made already: a second tap on a slow phone, or in another tab
  const made = madeOf(d), n = made.tasks.length;
  if (!n) { toast(stage(d.id) === 'look' ? 'Keep at least one task.' : 'Type at least one task.'); return document.querySelector('[data-key="list"]')?.focus(); }
  if (full({ tasks: [] }, n)) return;
  const p = cleanProject({ ...d, id: uid('p'), due: d.due || null, tasks: made.tasks, unsure: made.unsure, notes: [...guideNotes(d, made.tasks), ...made.notes] });
  state.put(p, { quiet: true, boxes: unused(d.id) }); state.setDraft(null); justMade = true; goInstead(`#/p/${p.id}`);
  if (made.broken || made.lost) toast(aboutLinks(made));
}

// Its dates and days, and what's wrong with them, if anything is
export const whenFields = (d, { keep, again }) => [
  h('div', { class: 'two' }, h('label', { class: 'field' }, h('span', { class: 'field-name' }, 'Starts'), dateBox('Starts', d.start, v => keep({ start: v }), { required: true })),
    h('label', { class: 'field' }, h('span', { class: 'field-name' }, 'Due'), dateBox('Due', d.due, v => keep({ due: v || '' })))),
  h('p', { class: 'hint' }, 'No due date? Leave it empty.'),
  h('div', { class: 'field' }, h('span', { class: 'field-name' }, 'Which days?'), h('span', { class: 'hint' }, 'Only the days you’ll really have for this project.'), dayChips(d.workdays, v => again({ workdays: v }))),
  fold('new-off', 'Days off', daysOffBox(d, (v, quiet) => (quiet ? keep : again)(v)), { extra: d.daysOff.length ? String(d.daysOff.length) : '' })];
export function whenDone(d, { keep }, then) {
  if (!d.workdays.length) return toast('Pick at least one day.'); if (d.due && d.due < d.start) return toast('It’s due before it starts. Check the two dates.');
  keep({ daysOff: withOff(d), off: '' }); then();
}

export function newScreen(step = 1) {
  const other = notThisStep(step, '#/new/1'); if (other) return other;
  const all = soFar(), { d, keep, again } = all, to = n => { location.hash = `#/new/${n}`; }, head = h('p', { class: 'kicker' }, `Step ${step} of 4`);
  if (step === 1) return { title: 'What’s the project?', back: '#/', body: [head, h('form', { on: { submit: e => { e.preventDefault(); if (!d.name.trim()) { toast('Give it a name first.'); return e.target.querySelector('input').focus(); } to(2); } } },
    h('label', { class: 'field' }, h('span', { class: 'field-name' }, 'Name'), h('input', { type: 'text', maxlength: 80, value: d.name, autocomplete: 'off', enterkeyhint: 'next', placeholder: 'Paint the spare room', on: { input: e => keep({ name: e.target.value }) } })),
    h('label', { class: 'field' }, h('span', { class: 'field-name' }, 'It’s done when…'), h('span', { class: 'hint' }, rich('Something a friend could check just by looking. You can skip this and come back.')), h('textarea', { rows: 3, maxlength: 600, value: d.goal, placeholder: 'the walls are blue and a guest can sleep in there', on: { input: e => keep({ goal: e.target.value }) } })),
    h('div', { class: 'row-buttons' }, h('button', { type: 'submit', class: 'main' }, 'Next'), startOverButton(d))),
    h('p', { class: 'aside' }, 'First time? ', button('Walk me through it', () => { if (state.draft()?.guide) keep({ guide: { ...d.guide, on: true } }); goInstead(GUIDE); }, { class: 'plain', 'data-key': 'walk' }), ', one question at a time, with the reasons.')] };
  if (step === 2) return { title: 'When can you work on it?', back: '#/new/1', body: [head, whenFields(d, all), h('div', { class: 'row-buttons' }, button('Next', () => whenDone(d, all, () => to(3)), { class: 'main' }))] };
  if (step === 3) {
    // What was open above the one that's tapped closes, so it's brought back into view.
    const pick = method => { again({ method }); document.querySelector(`[data-key=way-${method}]`)?.closest('li').scrollIntoView({ block: 'nearest' }); };
    return { title: 'How do you want to work?', back: '#/new/2', body: [head, h('p', { class: 'reading gap' }, 'Tap one to see what it is. Not sure? ', button('Which one fits?', () => openWhich(d.method, pick), { class: 'plain', 'data-key': 'which' })), wayList(d.method, pick),
      h('div', { class: 'row-buttons' }, button('Next', () => { keep({}); to(4); }, { class: 'main' }))] };
  }
  return { title: 'What needs doing?', back: '#/new/3', body: [head, listStep(d, howOf(d), { keep, then: { label: 'Make the plan', go: () => makePlan(d) }, goalAt: '#/new/1' })] };
}

// ---------- Settings of one project ----------
export function openSettings(pid) {
  const was = state.project(pid); let p = { ...was }, gone = false;
  const set = (change, quiet) => { p = { ...p, ...change }; if (!quiet) s.draw(); };
  const s = sheet({ title: 'About this project', body: () => [
    h('label', { class: 'field' }, h('span', { class: 'field-name' }, 'Name'), h('input', { type: 'text', maxlength: 80, value: p.name, 'data-key': 'name', on: { input: e => { p.name = e.target.value; } } })),
    h('label', { class: 'field' }, h('span', { class: 'field-name' }, 'It’s done when…'), h('span', { class: 'hint' }, 'Something a friend could check just by looking.'), h('textarea', { rows: 3, maxlength: 600, value: p.goal, 'data-key': 'goal', on: { input: e => { p.goal = e.target.value; } } })),
    h('div', { class: 'two' }, h('label', { class: 'field' }, h('span', { class: 'field-name' }, 'Starts'), dateBox('Starts', p.start, v => set({ start: v }), { required: true, 'data-key': 'start' })),
      h('label', { class: 'field' }, h('span', { class: 'field-name' }, 'Due'), dateBox('Due', p.due, due => set({ due, tasks: moveDue(was, due).tasks }), { 'data-key': 'due' }))),
    h('div', { class: 'field' }, h('span', { class: 'field-name' }, 'Which days?'), dayChips(p.workdays, v => { if (v.length) set({ workdays: v }); })),
    fold('settings-off', 'Days off', daysOffBox(p, set), { extra: p.daysOff.length ? String(p.daysOff.length) : '' }),
    p.baseline && h('div', { class: 'row-buttons' }, button('Remove the baseline', () => set({ baseline: null }), { class: 'plain' })),
    !p.example && h('div', { class: 'row-buttons' }, button('Delete this project', () => { gone = true; closeAll(() => { const undo = state.remove(pid); goInstead('#/'); toast(`Deleted “${was.name}.”`, ['Undo', undo]); }); }, { class: 'plain danger' }))],
    foot: () => { const plan = planFor(p, state.now()); return h('p', {}, h('span', {}, (plan.finishDate || plan.paused) && !plan.allDone ? [h('b', {}, standing(plan)), !plan.goal && plan.margin !== null && (plan.margin < 0 ? `, ${daysText(plan.margin)} late` : `, ${count(Math.floor(plan.margin / DAY), 'day')} to spare`)] : ''), button('Close', () => s.close(), { class: 'main' })); },
    onClose: () => { if (gone) return; const next = { ...p, daysOff: withOff(p), name: p.name.trim() || was.name }; if (JSON.stringify(cleanProject(next)) === JSON.stringify(cleanProject(was))) return;
      const r = state.change(pid, x => ({ ...moveDue(x, next.due), name: next.name, goal: next.goal, start: next.start, workdays: next.workdays, daysOff: next.daysOff, baseline: next.baseline })), along = r.is.tasks.find(t => was.tasks.some(o => o.id === t.id && o.on !== t.on));
      toast(along ? `Saved. “${along.name}” moved to ${day(along.on)}, too.` : 'Saved.', ['Undo', r.undo]); } });
  return s;
}
