// The Tasks screen, the sheet for one task, and adding many at once.

import { DAY, planFor, daysText, quoted, wouldLoop, reopen, personOf, peopleOf, isSet, moveEvent } from './engine.js?v=2';
import { h, fill, button, link, icon, rich, fold, choices, sheet, dateBox, day, dayWithName, range, slack, standing, moved, count, toast, closeAll, copyText } from './ui.js?v=2';
import { cleanTask, uid } from './store.js?v=2';
import { readList, makeTasks, addTasks, aiRequest } from './read.js?v=2';
import { tipContext, checkPlan } from './coach.js?v=2';
import { tipStrip, tryToStart, go } from './plan.js?v=2';
import { openLesson } from './learn.js?v=2';
import { finishTask, deleteTask, tell, full } from './actions.js?v=2';
import * as state from './state.js?v=2';

const LENGTHS = [[0.25, '¼', 'a quarter of a day'], [0.5, '½', 'half a day'], [1, '1', '1 day'], [2, '2', '2 days'], [3, '3', '3 days'], [5, '5', '5 days']];
const days = n => daysText(n * DAY);
const isOpen = t => t.status !== 'done' && t.status !== 'hold';

// ---------- The list ----------
const afterText = (p, t, plan) => { const a = plan.tasks.get(t.id), names = t.needs.map(id => p.tasks.find(x => x.id === id)).filter(x => x && x.status !== 'done').map(x => x.name);
  return a.hold && a.by !== t.id ? `waits for “${p.tasks.find(x => x.id === a.by).name},” which is on hold` : names.length ? `after “${names[0]}”${names.length > 1 ? ` and ${names.length - 1} more` : ''}` : ''; };
function taskRow(p, t, plan) {
  const about = [t.kind === 'milestone' ? 'Milestone' : t.kind === 'event' ? (t.on ? `Event, ${day(t.on)}` : 'Event, no day yet') : t.days !== null && (t.kind === 'wait' ? `${days(t.days)} of waiting` : days(t.days)), t.kind === 'work' && personOf(t) !== 'Me' && personOf(t), t.priority !== 'must' && t.priority, t.status === 'doing' && 'going', afterText(p, t, plan)].filter(Boolean).join(', ');
  return h('li', { class: 'task' }, button([h('span', {}, h('strong', {}, t.name), about && h('small', {}, about)), icon('next', 20)], () => openTask(p.id, t.id), { class: 'line', 'data-key': `task-${t.id}` }),
    t.days === null && t.kind !== 'milestone' && t.kind !== 'event' && h('div', { class: 'ask-length' }, h('span', {}, 'How many days?'), choices(`Length of ${t.name}`, LENGTHS, null, n => tell(state.change(p.id, x => ({ ...x, tasks: x.tasks.map(y => y.id === t.id ? { ...y, days: n } : y) })), `${t.name}: ${days(n)}.`), { cls: 'chips tight' })));
}

// What to say when some links in a list couldn't be made.
export const aboutLinks = made => [made.broken > 0 && `The list went round in a circle, so ${count(made.broken, 'link')} had to go.`, made.lost > 0 && `${count(made.lost, 'link')} pointed at a task that isn’t there.`, made.broken + made.lost > 0 && 'Check the order.'].filter(Boolean).join(' ');

export function tasksScreen(id) {
  const p = state.project(id), now = state.now(), plan = planFor(p, now);
  const open = p.tasks.filter(isOpen), held = p.tasks.filter(t => t.status === 'hold'), done = p.tasks.filter(t => t.status === 'done');
  const groups = [...new Set(open.map(t => t.group))], many = groups.length > 1;
  const input = h('input', { type: 'text', value: state.typed.get(id) || '', placeholder: 'Call the hall, half a day', enterkeyhint: 'done', autocomplete: 'off', 'aria-label': 'A new task', 'data-key': 'quick-add', on: { input: e => { state.typed.set(id, e.target.value); } } });
  const add = e => { e.preventDefault(); const text = (state.typed.get(id) || '').trim(); if (!text) return input.focus(); if (full(p)) return;
    const read = readList(text, { perWeek: p.workdays.length, from: now }), made = makeTasks(read.tasks.length ? read : { tasks: [{ name: text, days: null, after: null }] }), first = made.tasks[0]; state.typed.delete(id);
    const r = state.change(id, x => ({ ...x, tasks: addTasks(x, made) })); toast([`Added “${first.name}.”`, aboutLinks(made)].filter(Boolean).join(' '), ['Set the order', () => openTask(id, first.id)], ['Undo', r.undo]); document.querySelector('[data-key="quick-add"]')?.focus(); };
  return { title: p.name, back: '#/', project: p, tab: 'tasks', body: [
    tipStrip(id, 'tasks', tipContext(p, plan, now)),
    h('form', { class: 'quick-add', on: { submit: add } }, h('span', { class: 'field-name' }, 'Add a task'), h('div', {}, input, h('button', { type: 'submit', class: 'main' }, 'Add'))),
    h('p', { class: 'row-buttons' }, button('Paste a list', () => openAdd(id), { class: 'plain' }), button('Let AI draft it', () => openAdd(id, true), { class: 'plain' }), open.length > 1 && button('Check the order', () => openOrder(id), { class: 'plain' })),
    !open.length ? h('p', { class: 'empty' }, done.length ? 'Everything on the list is done.' : 'Nothing on the list yet.')
      : many ? groups.map(g => { const list = open.filter(t => t.group === g); return fold(`group-${id}-${g}`, h('strong', {}, g || 'Everything else'), h('ul', { class: 'lines' }, list.map(t => taskRow(p, t, plan))), { open: groups.length < 4 || g === groups[0], extra: count(list.length, 'task'), cls: 'wide' }); })
        : [groups[0] && h('h2', { class: 'small-title' }, groups[0]), h('ul', { class: 'lines' }, open.map(t => taskRow(p, t, plan)))],
    held.length > 0 && fold(`held-${id}`, 'On hold', h('ul', { class: 'lines' }, held.map(t => taskRow(p, t, plan))), { extra: String(held.length) }),
    done.length > 0 && fold(`done-${id}`, 'Finished', h('ul', { class: 'lines done-list' }, [...done].sort((a, b) => (b.doneOn || '').localeCompare(a.doneOn || '')).map(t => h('li', {}, button([h('span', {}, t.name, h('small', {}, range(t.startedOn || t.doneOn, t.doneOn))), icon('check', 20)], () => openTask(id, t.id), { class: 'line' })))), { extra: String(done.length) })] };
}

// ---------- One task ----------
// Everything saves when the sheet closes. No Save button to forget.
export function openTask(pid, id, preset = {}) {
  const p = state.project(pid), now = state.now(), was = p.tasks.find(t => t.id === id);
  if (id ? !was : full(p)) return;
  let t = was ? { ...was } : { ...cleanTask({ id: uid('t'), name: 'x', who: 'Me', ...preset }), name: '' }, gone = false;
  const others = p.tasks.filter(x => x.id !== t.id), put = (list, x) => { const next = was ? list.map(y => y.id === t.id ? x : y) : [...list, x]; return was?.status === 'done' && x.status !== 'done' ? reopen(next, t.id) : next; }, with_ = x => put(p.tasks, x);
  const dueOf = x => was && isSet(was) && isSet(x) ? moveEvent(p, was.id, x.on).due : p.due;          // the due date goes along with the event that's on it
  const planOf = x => planFor({ ...p, due: dueOf(x), tasks: with_({ ...x, name: x.name || 'New' }) }, now), before = planFor(p, now);
  const set = (change, quiet) => { t = { ...t, ...change }; if (!quiet) s.draw(); };
  const name = h('textarea', { rows: 2, class: 'task-name', maxlength: 140, value: t.name, placeholder: t.kind === 'milestone' ? 'The invitations are sent' : t.kind === 'event' ? 'The party' : 'Send the invitations', 'aria-label': 'Name', on: { input: e => { t.name = e.target.value.replace(/\n/g, ' '); }, keydown: e => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } } } });

  const status = () => { if (!was) return null;
    if (t.status === 'done') return h('div', { class: 'state' }, h('p', {}, t.doneOn ? `Finished ${day(t.doneOn)}.` : 'Finished.', t.startedOn && t.startedOn !== t.doneOn ? ` Started ${day(t.startedOn)}.` : ''), t.link && link('What was done', t.link));
    const plan = planOf(t), a = plan.tasks.get(t.id); if (!a) return null;
    if (t.status === 'hold') return h('div', { class: 'state' }, h('p', {}, [...plan.tasks.values()].some(x => x !== a && x.by === t.id) ? 'On hold, and so is what waits for it.' : 'On hold. The plan goes on without it.'), button('Pick it up again', () => set({ status: 'todo' }), { class: 'second' }));
    if (a.hold) return h('div', { class: 'state' }, h('p', {}, `It waits for “${others.find(x => x.id === a.by).name},” which is on hold, so it’s out of the plan for now.`), button('Open that one', () => closeAll(() => openTask(pid, a.by)), { class: 'second' }));
    const ready = plan.goal?.id === t.id ? plan.goal.readyDate : t.needs.map(n => plan.tasks.get(n)).filter(x => x && !x.done && !x.hold).map(x => x.endDate).sort().pop();
    if (isSet(t)) return h('div', { class: 'state event' }, h('p', {}, h('b', {}, a.startDate === a.endDate ? dayWithName(a.startDate) : range(a.startDate, a.endDate)), '. ', a.short > 0 && h('b', { class: 'late' }, `${daysText(a.short)} short. `), ready ? `${plan.goal?.id === t.id && !plan.goal.left ? 'What has to come first' : 'The work before it'} ends ${day(ready)}.` : 'It stays on this day, whatever else moves.'),
      t.on <= now && h('div', { class: 'row-buttons' }, button('Done', () => closeAll(() => finishTask(pid, t.id)), { class: 'second' })));
    if (t.kind === 'event') return h('div', { class: 'state event' }, h('p', {}, h('b', {}, 'No day yet. '), `The plan has it on ${day(a.startDate)}, as soon as it can be.`));
    const holding = a.holds.map(x => p.tasks.find(y => y.id === x.id)?.name).filter(Boolean);
    return h('div', { class: `state ${a.critical ? 'red' : 'blue'} ${t.kind}` }, h('p', {}, h('b', {}, t.kind === 'milestone' ? day(a.endDate) : range(a.startDate, a.endDate)), '. ', a.late && h('b', { class: 'late' }, `That’s after its firm date, ${day(t.target)}. `),
      a.critical ? rich(`It can’t slip: it’s on the [critical path|critical-path].${holding.length ? ` “${holding[0]}” comes right after it.` : ''}`) : a.past ? `${slack(p, plan, a)}, so it can’t make you late for it.` : rich(`It can wait until ${day(a.latestEndDate)}. That’s ${daysText(a.float)} of [float|float].`)),
      h('div', { class: 'row-buttons' }, t.status === 'todo' && t.kind !== 'milestone' && button('Start', () => closeAll(() => tryToStart(pid, t.id)), { class: 'second' }), button('Done', () => closeAll(() => finishTask(pid, t.id)), { class: 'second' }))); };

  const length = () => t.kind === 'milestone' || t.status === 'done' ? null : h('div', { class: 'field' }, h('span', { class: 'field-name' }, t.kind === 'wait' ? 'How long is the wait?' : t.kind === 'event' ? 'How long does it last?' : 'How long will it take?'), h('span', { class: 'hint' }, t.kind === 'event' ? 'In days, weekends too.' : 'In work days. Think of the last time.'),
    choices('Length', LENGTHS, t.days, n => set({ days: n }), { key: 'len' }),
    h('label', { class: 'inline' }, 'or ', h('input', { type: 'number', inputmode: 'decimal', min: .25, max: 400, step: .25, value: t.days !== null && !LENGTHS.some(([n]) => n === t.days) ? t.days : '', 'aria-label': 'Another number of days', 'data-key': 'len-other', on: { change: e => set({ days: cleanTask({ days: e.target.value }).days }) } }), ' days'));

  const needs = () => t.status === 'done' ? null : h('div', { class: 'field' }, h('span', { class: 'field-name' }, 'What has to finish first?'), h('span', { class: 'hint' }, rich('Its [predecessors|predecessor]. Only the ones that would really stop you.')),
    h('div', { class: 'chips' }, t.needs.map(n => others.find(x => x.id === n)).filter(Boolean).map(x => button([x.name, icon('close', 16)], () => set({ needs: t.needs.filter(n => n !== x.id) }), { class: 'chip on', 'aria-label': `Remove ${x.name}` })),
      others.length > 0 && button([icon('plus', 18), t.needs.length ? 'Add' : 'Nothing. Add one'], () => pickNeeds(p, t, with_, list => set({ needs: list })), { class: 'chip', 'data-key': 'add-need' })));

  const who = () => { const known = [...new Set(['Me', ...peopleOf(p), ...p.tasks.map(personOf).filter(Boolean)])].slice(0, 6);
    return t.kind !== 'work' ? null : h('div', { class: 'field' }, h('span', { class: 'field-name' }, 'Who’s doing it?'), choices('Who', known.map(n => [n, n]), t.who, n => set({ who: n }), { key: 'who' }), h('label', { class: 'inline' }, 'or ', h('input', { type: 'text', maxlength: 40, value: known.includes(t.who) ? '' : t.who, 'aria-label': 'Someone else’s name', placeholder: 'a name', 'data-key': 'who-other', on: { change: e => { if (e.target.value.trim()) set({ who: e.target.value.trim() }); } } }))); };
  const date = (label, key, hint, more = {}) => h('div', { class: 'field' }, h('label', {}, h('span', { class: 'field-name' }, label), hint && h('span', { class: 'hint' }, rich(hint)), h('span', { class: 'date-row' }, dateBox(label, t[key], v => set({ [key]: v }), { 'data-key': `date-${key}`, ...more }), t[key] && !more.required && button('Clear', e => { e.preventDefault(); set({ [key]: null }); }, { class: 'plain' }))));

  const s = sheet({ title: () => was ? { work: 'Task', wait: 'Waiting time', milestone: 'Milestone', event: 'Event' }[t.kind] : { work: 'New task', wait: 'New waiting time', milestone: 'New milestone', event: 'New event' }[t.kind], cls: 'task-sheet',
    body: () => [name, status(),
      t.kind === 'milestone' && t.status !== 'done' && date('Firm date', 'target', 'If it has to happen by a certain day. The app says so when the plan runs past it.'),
      t.kind === 'event' && t.status !== 'done' && date('What day is it?', 'on', 'It can be a weekend or a day off. The plan leads up to it.'),
      length(), needs(), t.status !== 'done' && who(),
      t.status === 'done' && [date('Started', 'startedOn'), date('Finished', 'doneOn', '', { required: true })],
      fold('task-more', 'More', [
        t.status !== 'done' && h('div', { class: 'field' }, h('span', { class: 'field-name' }, 'What kind is it?'), choices('Kind', [['work', 'Work'], ['wait', 'Waiting'], ['milestone', 'Milestone'], ['event', 'Event']], t.kind, k => set({ kind: k, days: k === 'milestone' ? 0 : t.days || (k === 'event' ? 1 : null), who: k === 'work' ? t.who || 'Me' : '', on: k === 'event' ? t.on || t.notBefore || p.due : t.on }), { key: 'kind' }),
          h('p', { class: 'hint' }, { work: 'Somebody has to do it.', wait: 'Time passes, and nobody’s working.', milestone: 'A moment to reach. It takes no time.', event: 'It happens on its own day, ready or not, like a party or a class.' }[t.kind])),
        t.status !== 'done' && h('div', { class: 'field' }, h('span', { class: 'field-name' }, 'Could it go if time runs short?'), h('span', { class: 'hint' }, rich('This sorting is called [MoSCoW|moscow].')), choices('Priority', [['must', 'Must have'], ['should', 'Should have'], ['could', 'Could have']], t.priority, v => set({ priority: v }), { key: 'pri' })),
        h('label', { class: 'field' }, h('span', { class: 'field-name' }, 'Part of'), h('span', { class: 'hint' }, rich('The [deliverable|deliverable] it belongs to, like “Guest list.”')), h('input', { type: 'text', list: 'groups', maxlength: 60, value: t.group, 'data-key': 'group', on: { input: e => { t.group = e.target.value; } } }), h('datalist', { id: 'groups' }, [...new Set(p.tasks.map(x => x.group).filter(Boolean))].map(g => h('option', { value: g })))),
        t.status === 'todo' && t.kind !== 'event' && date('Not before', 'notBefore', 'Only if something outside the project picks the day. It’s a [constraint|constraint].'),
        h('label', { class: 'field' }, h('span', { class: 'field-name' }, 'Notes'), h('textarea', { rows: 3, value: t.note, maxlength: 1000, 'data-key': 'note', on: { input: e => { t.note = e.target.value; } } })),
        was && h('div', { class: 'row-buttons' }, t.status === 'done' ? button('It isn’t done after all', () => set({ status: 'todo', doneOn: null, startedOn: null }), { class: 'plain' }) : t.status === 'doing' ? button('It hasn’t started', () => set({ status: 'todo', startedOn: null }), { class: 'plain' }) : null,
          isOpen(t) && t.kind !== 'milestone' && t.kind !== 'event' && button('Put it on hold', () => set({ status: 'hold' }), { class: 'plain' }), button('Delete', () => { gone = true; closeAll(() => deleteTask(pid, t.id)); }, { class: 'plain danger' }))])],
    foot: () => { const next = planOf(t); if (t.status === 'done' || next.loop || !next.finishDate && !next.paused) return null; const m = moved(before, next);
      return h('p', {}, h('span', {}, m.before ? [h('b', {}, m.now), `, ${m.before}`] : [m.now, was && m.now === standing(before) ? ', no change' : '']), button(was ? 'Close' : 'Add it', () => { if (!was && !t.name.trim()) return name.focus(); s.close(); }, { class: 'main' })); },
    onClose: () => {
      if (gone) return;
      const kept = { ...t, name: t.name.trim() || was?.name || '' }; if (!kept.name) return state.catchUp();
      if (was && JSON.stringify(cleanTask(kept)) === JSON.stringify(cleanTask(was))) return state.catchUp();
      const r = state.change(pid, x => ({ ...x, due: dueOf(kept), tasks: put(x.tasks, kept) })), along = was && was.status !== 'hold' && kept.status === 'hold' ? r.after.held - r.before.held - 1 : 0;
      const back = was?.status === 'done' ? r.is.tasks.filter(x => x.id !== t.id && x.status === 'todo' && r.was.tasks.some(y => y.id === x.id && y.status !== 'todo')).map(x => x.name) : [];
      tell(r, !was ? `Added “${kept.name}.”` : back.length ? `Saved. ${quoted(back)} ${back.length > 1 ? 'aren’t' : 'isn’t'} done either.` : along > 0 ? `Saved. ${count(along, 'task')} that ${along > 1 ? 'wait' : 'waits'} for it can’t go on either.` : 'Saved.');
    } });
  if (!was) name.focus();
  return s;
}

function pickNeeds(p, t, with_, done) {
  let picked = [...t.needs]; const tasks = with_({ ...t, name: t.name || 'New', needs: [] });
  const row = x => { const on = picked.includes(x.id);
    return h('li', {}, h('label', { class: 'pick' }, h('input', { type: 'checkbox', checked: on, 'data-key': `need-${x.id}`, on: { change: () => { picked = on ? picked.filter(n => n !== x.id) : [...picked, x.id]; s.draw(); } } }), h('span', {}, x.name))); };
  const loops = x => wouldLoop(tasks, t.id, x.id), all = p.tasks.filter(x => x.id !== t.id);
  const open = all.filter(x => x.status !== 'done' && !loops(x)), circle = all.filter(x => x.status !== 'done' && loops(x)), old = all.filter(x => x.status === 'done');
  const s = sheet({ title: 'What has to finish first?', body: () => [h('p', { class: 'reading' }, t.name ? `What would stop you from starting “${t.name.trim()}” today?` : 'What would stop you from starting this today?'), h('ul', { class: 'picks' }, open.map(row)),
      circle.length > 0 && fold('circle-needs', 'Can’t come first', [h('p', {}, 'These are already waiting for this one, so they’d go round in a circle.'), h('ul', { class: 'dots' }, circle.map(x => h('li', {}, x.name)))], { extra: String(circle.length) }), old.length > 0 && fold('old-needs', 'Finished tasks', h('ul', { class: 'picks' }, old.map(row)), { extra: String(old.length) })],
    foot: () => h('p', {}, picked.length ? count(picked.length, 'task') : 'Nothing', button('Use these', () => s.close(), { class: 'main' })), onClose: () => done(picked) });
}

// ---------- Checking the order, one task at a time ----------
// For each task: what has to be finished before you can start it? The finish date moves as you answer.
const stoppedAt = new Map();                      // project → the task where someone left off
export function openOrder(pid) {
  const p = state.project(pid), now = state.now(), before = planFor(p, now);
  const list = p.tasks.filter(t => t.status === 'todo' || t.status === 'doing'), ask = list.filter((t, i) => i && t.status === 'todo');
  let tasks = p.tasks, i = Math.max(0, ask.findIndex(t => t.id === stoppedAt.get(pid))), others = false;
  if (!ask.length) return toast('There’s nothing to put in order yet.');
  const set = (id, needs) => { tasks = tasks.map(t => t.id === id ? { ...t, needs } : t); s.draw(); };
  const change = () => moved(before, planFor({ ...p, tasks }, now)), sofar = () => { const m = change(); return m.before ? [h('b', {}, m.now), `, ${m.before}`] : m.now; };
  const step = n => { i += n; others = false; s.draw(); s.box.querySelector('.sheet-in').scrollTop = 0; s.box.querySelector('h3')?.focus({ preventScroll: true }); };
  const s = sheet({ title: 'Check the order', body: () => {
    if (i >= ask.length) {
      const m = change(), waited = new Set(tasks.flatMap(t => t.needs)), loose = list.filter(t => !waited.has(t.id)).length;
      return [h('p', { class: 'big-answer' }, m.better ? m.now : 'That’s the order.'), h('p', { class: 'reading' }, m.better ? `That’s ${m.before}, just from letting things happen at the same time.` : m.before ? `${m.now}, ${m.before}. That’s closer to the truth.` : `${m.now}, the same as before, and now you know why.`),
        loose > 1 && [h('p', { class: 'reading gap' }, `${loose} tasks have nothing after them, so they could slide for weeks and the date wouldn’t notice.`), h('div', { class: 'row-buttons' }, button('Tie them to a finish line', () => closeAll(() => {
          const now_ = state.project(pid), f = checkPlan(now_, planFor(now_, now), now).find(x => x.rule === 'loose'); if (f) go(pid, { ...f.fix, tasks: f.tasks }); }), { class: 'second' }), button('Why?', () => openLesson('ends'), { class: 'plain' }))]];
    }
    const t = tasks.find(x => x.id === ask[i].id), above = list.slice(0, list.findIndex(x => x.id === t.id)), taken = new Set(tasks.filter(x => isOpen(x) && x.id !== t.id).flatMap(x => x.needs)),
      // the closest ones above it, whatever it already waits for, and anything that nothing waits for yet
      near = above.filter((x, k) => k >= above.length - 4 || t.needs.includes(x.id) || !taken.has(x.id)), rest = p.tasks.filter(x => x.id !== t.id && !near.includes(x) && (x.status !== 'done' || t.needs.includes(x.id)));
    const row = x => { const on = t.needs.includes(x.id), loop = !on && wouldLoop(tasks, t.id, x.id);
      return h('li', {}, h('label', { class: `pick ${loop ? 'off' : ''}` }, h('input', { type: 'checkbox', checked: on, disabled: loop, 'data-key': `order-${x.id}`, on: { change: () => set(t.id, on ? t.needs.filter(n => n !== x.id) : [...t.needs, x.id]) } }), h('span', {}, x.name, loop && h('small', {}, 'It’s already waiting for this one.')))); };
    return [h('p', { class: 'kicker' }, `${i + 1} of ${ask.length}`), h('h3', { class: 'ask', tabindex: '-1' }, `What has to be finished before you can start “${t.name}”?`),
      h('ul', { class: 'picks' }, near.map(row)), rest.length > 0 && (others ? h('ul', { class: 'picks' }, rest.map(row)) : button('Show the other tasks', () => { others = true; s.draw(); }, { class: 'plain', 'data-key': 'others' })),
      !t.needs.length && h('p', { class: 'hint' }, 'Nothing picked, so it can start any time.')];
  },
  foot: () => h('p', {}, h('span', {}, i < ask.length && sofar()), h('span', { class: 'pair' }, i > 0 && i < ask.length && button('Back', () => step(-1), { class: 'plain' }), i < ask.length ? button('Next', () => step(1), { class: 'main', 'data-key': 'next' }) : button('Done', () => s.close(), { class: 'main', 'data-key': 'next' }))),
  onClose: () => {
    const finished = i >= ask.length, same = JSON.stringify(tasks) === JSON.stringify(p.tasks);
    if (finished) stoppedAt.delete(pid); else stoppedAt.set(pid, ask[i].id);
    if (same && !(finished && p.unsure)) return state.catchUp();
    const needs = new Map(tasks.map(t => [t.id, t.needs])), r = state.change(pid, x => ({ ...x, unsure: finished ? undefined : x.unsure, tasks: x.tasks.map(t => needs.has(t.id) ? { ...t, needs: needs.get(t.id) } : t) }));
    tell(r, finished ? 'The order is checked.' : 'Saved so far. You can pick it up where you left off.');
  } });
}

// ---------- Must, should, could for the whole list ----------
export function openPriorities(pid) {
  let marks = new Map(state.project(pid).tasks.filter(t => isOpen(t) && t.kind !== 'milestone').map(t => [t.id, t.priority]));
  const names = new Map(state.project(pid).tasks.map(t => [t.id, t.name])), start = JSON.stringify([...marks]);
  const s = sheet({ title: 'What could go?', body: () => [h('p', { class: 'reading' }, rich('Would the project still work without it? Then it isn’t a must. Sorting work this way is called [MoSCoW|moscow].')),
    h('ul', { class: 'marks' }, [...marks].map(([id, v]) => h('li', {}, h('span', {}, names.get(id)), choices(names.get(id), [['must', 'Must'], ['should', 'Should'], ['could', 'Could']], v, x => { marks.set(id, x); s.draw(); }, { cls: 'chips tight', key: `mark-${id}` }))))],
    foot: () => h('p', {}, count([...marks.values()].filter(v => v !== 'must').length, 'task') + ' could go', button('Close', () => s.close(), { class: 'main' })),
    onClose: () => { if (JSON.stringify([...marks]) !== start) tell(state.change(pid, p => ({ ...p, tasks: p.tasks.map(t => marks.has(t.id) ? { ...t, priority: marks.get(t.id) } : t) })), 'Saved.'); } });
}

// ---------- Many at once: typed, pasted, or drafted by an AI ----------
// The same box is used here and when a project is made.
export function listBox({ about, text = '', onInput, ai = false, perWeek = 5, from }) {
  const said = h('p', { class: 'hint read-count', role: 'status' });
  const say = () => { const r = readList(text, { perWeek, from }), n = r.tasks.length, none = r.tasks.filter(t => t.days === null).length;
    fill(said, n ? [count(n, 'task'), n > none ? ` read, ${count(n - none, 'length')}` : ' read', r.risks.length > 0 && `, ${count(r.risks.length, 'risk')}`, '.', none > 0 && n > none && ` ${none} without a length.`] : ' '); };
  const box = h('textarea', { rows: 8, value: text, spellcheck: 'true', 'data-key': 'list', placeholder: 'Write the guest list, half a day\nChoose a menu, 1 day\nSend the invitations, 2 days', on: { input: e => { text = e.target.value; say(); onInput(text); } } });
  say();
  const steps = h('ol', { class: 'steps' },
    h('li', {}, h('span', {}, 'Copy the request. It has your project in it, and tells the AI how to answer.'), button('Copy the request', async e => { const b = e.currentTarget, ok = await copyText(aiRequest(about())); b.textContent = ok ? 'Copied' : 'It wouldn’t copy'; setTimeout(() => { b.textContent = 'Copy the request'; }, 3000); }, { class: 'second' })),
    h('li', {}, h('span', {}, 'Paste it into any AI chat, like ', link('Claude', 'https://claude.ai'), ', ', link('ChatGPT', 'https://chatgpt.com/'), ' or ', link('Gemini', 'https://gemini.google.com'), '. Send it, and copy the whole answer.')),
    h('li', {}, h('span', {}, 'Come back and paste the answer in the box below.')));
  return [fold('ai-draft', ['Let AI draft it', h('small', {}, 'For when you don’t know where to start')], [steps, h('p', { class: 'hint' }, 'This app never sees your AI account. An AI slips most often on what has to come first, so check the order it gives you.')], { open: ai }),
    h('label', { class: 'field' }, h('span', { class: 'field-name' }, 'One task on each line'), h('span', { class: 'hint' }, 'Add how long it takes if you know, like “2 days.” Rows copied from a spreadsheet work, too, titles and all.'), box), said];
}
export function notesFrom(read) {
  return [...read.risks.map(r => ({ type: 'risk', ...r })), ...read.assumptions.map(a => ({ type: 'note', text: `We’re assuming: ${a}` }))];
}
function openAdd(pid, ai) {
  let text = ''; const p = state.project(pid), how = { perWeek: p.workdays.length, from: state.now() };
  const s = sheet({ title: ai ? 'Let AI draft it' : 'Paste a list', body: () => [listBox({ about: () => state.project(pid), onInput: v => { text = v; }, ai: !!ai, ...how })],
    foot: () => h('p', {}, h('span', {}, ''), button('Add these', () => { const read = readList(text, how); if (!read.tasks.length) return s.box.querySelector('textarea').focus(); if (full(state.project(pid), read.tasks.length)) return;
      closeAll(() => { const made = makeTasks(read), r = state.change(pid, x => ({ ...x, tasks: addTasks(x, made), notes: [...x.notes, ...notesFrom(read)], unsure: x.unsure || made.unsure })); tell(r, [`Added ${count(made.tasks.length, 'task')}.`, aboutLinks(made)].filter(Boolean).join(' ')); }); }, { class: 'main' })) });
  return s;
}
