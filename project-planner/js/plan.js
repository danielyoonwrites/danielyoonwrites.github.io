// The Plan screen: the same tasks, shown four ways.

import { DAY, makePlan, planFor, inSprints, sprintPlan, flow, waysToFinishSooner, daysText, quoted, toNum, toIso, addDays, personOf, isSet, moveEvent, weekday, daysWaited } from './engine.js?v=5';
import { h, button, icon, rich, fold, choices, sheet, dateBox, day, slack, dayWithName, range, count, toast, closeAll } from './ui.js?v=5';
import { tipFor, tipContext, nextUp } from './coach.js?v=5';
import { openLesson } from './learn.js?v=5';
import { openTask, openPriorities, openOrder } from './tasks.js?v=5';
import { openWork, lastWord } from './work.js?v=5';
import { openNote } from './notes.js?v=5';
import { openSettings } from './home.js?v=5';
import { REAL, NOT_REAL } from './example.js?v=5';
import { startTask, finishTask, makeEvent, saveBaseline, copyPlan, saveCalendar, tieEnds, tell } from './actions.js?v=5';
import * as state from './state.js?v=5';

export const METHODS = {
  waterfall: ['Waterfall', 'One plan from start to finish.'],
  scrum: ['Scrum', 'Short rounds, called sprints.'],
  kanban: ['Kanban', 'A board with a limit.'],
  hybrid: ['Hybrid', 'Sprints inside firm dates.'],
};

// ---------- The yellow strip: one tip at a time ----------
const quietNow = new Set();                       // screens where a tip was put away since the app was opened
export function tipStrip(pid, screen, context) {
  if (quietNow.has(screen + pid)) return null;
  const tip = tipFor(screen, context, state.got(pid)); if (!tip) return null;
  return h('aside', { class: 'tip', 'aria-label': 'Tip' }, h('p', {}, rich(tip.text)), h('div', { class: 'tip-buttons' },
    tip.act && button(tip.act.label, () => go(pid, tip.act), { class: 'plain strong' }),
    button('Why?', () => openLesson(tip.lesson), { class: 'plain' }),
    button(tip.no ? 'No' : 'Got it', e => { quietNow.add(screen + pid); e.target.closest('.tip').remove(); if (tip.no) state.change(pid, p => ({ ...p, fine: [...p.fine, tip.no] })); else state.putAway(pid, tip.id); }, { class: 'plain' })));
}

// Everything a tip or the plan check can send someone to.
export function go(pid, act) {
  const to = { tasks: `#/p/${pid}/tasks`, plan: `#/p/${pid}` }[act.go];
  if (to) return closeAll(() => { location.hash = to; });
  if (act.go === 'fit') return openFit(pid);
  if (act.go === 'baseline') return saveBaseline(pid);
  if (act.go === 'task') return openTask(pid, act.id);
  if (act.go === 'note') return openNote(pid, { id: act.id });
  if (act.go === 'risk') return openNote(pid, { type: 'risk' });
  if (act.go === 'settings') return openSettings(pid);
  if (act.go === 'priorities') return openPriorities(pid);
  if (act.go === 'order') return openOrder(pid);
  if (act.go === 'event') return makeEvent(pid, act.id);
  if (act.go === 'finish' || act.go === 'link') return tieEnds(pid, act.tasks, act.id);
}

// ---------- The big date ----------
// The other dates the plan won't make: an event whose work won't be done in time, and a milestone after its firm date.
// Hybrid has all of them in its own list right below.
const missed = (p, plan) => p.method === 'hybrid' ? null : p.tasks.filter(t => t.id !== plan.goal?.id && (plan.tasks.get(t.id).short > 0 || plan.tasks.get(t.id).late)).slice(0, 2).map(t => { const a = plan.tasks.get(t.id);
  return h('p', {}, button(`“${t.name}”`, () => openTask(p.id, t.id), { class: 'plain', 'data-key': `missed-${t.id}` }), a.late ? [` has to happen by ${day(t.target)}. The plan has it on `, h('b', { class: 'late' }, `${day(a.endDate)}.`)] : [` on ${day(t.on)} is `, h('b', { class: 'late' }, `${daysText(a.short)} short.`)]); });
const notCounted = plan => plan.held > 0 && `Not counting ${count(plan.held, 'task')} on hold.`;
// When everything leads up to an event, its day is the big date, and what counts is the room before it.
function bigDay(p, plan) {
  const g = plan.goal, t = p.tasks.find(x => x.id === g.id), was = p.baseline?.tasks[g.id]?.start, late = !g.passed && g.short > 0, spare = Math.floor(g.room / DAY);
  const how = g.passed ? 'That day has passed. Did it happen?' : late ? [h('b', { class: 'late' }, `${daysText(g.short)} short.`), ` ${g.left ? 'The work before it' : 'What has to come first'} ends ${day(g.readyDate)}.`]
    : !g.left ? (g.held ? 'What’s left before it is on hold.' : g.others ? 'The work before it is done.' : 'Everything before it is done.') : spare < 1 ? 'Nothing to spare.' : `${count(spare, 'work day')} to spare.`;
  const more = [(g.left > 0 || late) && !g.passed && notCounted(plan), g.lastDay > g.on && `It goes on until ${day(g.lastDay)}.`, was && was !== g.on && `The baseline said ${day(was)}.`, plan.finishDate > g.lastDay && !late && `The plan ends ${day(plan.finishDate)}.`].filter(Boolean).join(' ');
  return h('section', { class: 'finish' }, h('p', { class: 'finish-label' }, button(t.name, () => openTask(p.id, t.id), { class: 'plain', 'data-key': 'big-day' })),
    h('p', { class: 'finish-date' }, dayWithName(g.on)), h('p', {}, how), missed(p, plan), more && h('p', { class: 'hint' }, more),
    g.passed ? button('Yes, it’s done', () => finishTask(p.id, t.id), { class: 'main' }) : (late || g.left > 0 && spare < 2) && button('Make it fit', () => openFit(p.id), { class: late ? 'main' : 'second' }));
}
function finishBlock(p, plan, plain, now) {
  if (plan.goal) return bigDay(p, plan);
  const late = plan.margin !== null && plan.margin < 0, spare = plan.margin === null ? null : Math.floor(plan.margin / DAY);
  if (plan.paused) return h('section', { class: 'finish' }, h('p', { class: 'big-answer' }, 'Everything left is on hold.'), h('p', { class: 'reading' }, 'Pick a task up again, and there’ll be a date here.'));
  if (!plan.finishDate) return h('section', { class: 'finish' }, h('p', { class: 'finish-label' }, 'Nothing is planned yet'), h('a', { class: 'main', href: `#/p/${p.id}/tasks` }, 'Add the first task'));
  const met = plan.met && p.tasks.find(t => t.id === plan.met);
  const due = plan.allDone ? 'Every task is done.' : met ? `“${met.name}” was ${day(met.on)}. This comes after it.` : p.due === null ? [ 'No due date. ', button('Set one', () => openDue(p.id), { class: 'plain', 'data-key': 'set-due' }) ]
    : late ? [h('b', { class: 'late' }, `${daysText(plan.margin)} late.`), ' It’s due ', button(day(p.due), () => openDue(p.id), { class: 'plain' }), '.']
      : [spare < 1 ? 'Nothing to spare.' : `${count(spare, 'work day')} to spare.`, ' It’s due ', button(day(p.due), () => openDue(p.id), { class: 'plain' }), '.'];
  const b = p.baseline?.finish, slipped = b && (b !== plan.finishDate ? `The baseline said ${day(b)}.` : plan.allDone && 'Right on the baseline.');
  const sprinted = plain && plain.finishDate !== plan.finishDate && `Without sprints it would be ${day(plain.finishDate)}. Here, each task has to fit inside one sprint.`;
  const small = [notCounted(plan), slipped, sprinted].filter(Boolean).join(' ');
  return h('section', { class: 'finish' },
    h('p', { class: 'finish-label' }, plan.allDone ? 'Finished' : 'Finishes'),
    h('p', { class: 'finish-date' }, dayWithName(plan.finishDate)),
    h('p', {}, due), missed(p, plan), small && h('p', { class: 'hint' }, small),
    !plan.allDone && p.due && !met && (late || spare < 2) && button('Make it fit', () => openFit(p.id), { class: late ? 'main' : 'second' }),
    plan.allDone && button('Write down what you learned', () => openNote(p.id, { type: 'note', text: 'What worked: \nWhat didn’t: \nWhat I’d do differently: ' }), { class: 'main' }));
}

// ---------- What to do today ----------
const whose = t => t.kind === 'work' && personOf(t) && personOf(t) !== 'Me' ? personOf(t) : '';
export function taskButtons(pid, t, small) {
  const cls = small ? 'small' : 'second';
  if (t.kind === 'event' && !(t.on <= state.now())) return null;               // it hasn't happened yet
  return t.status === 'doing' || t.kind === 'milestone' || t.kind === 'event' ? button('Done', () => finishTask(pid, t.id), { class: cls, 'aria-label': `Done: ${t.name}` })
    : t.status === 'todo' ? button('Start', () => startTask(pid, t.id), { class: cls, 'aria-label': `Start: ${t.name}` }) : null;
}
// Work that's going on: its name and “Write it down” both lead to the place for that (work.js).
const isGoing = t => t.status === 'doing' && t.kind === 'work';
const goingButtons = (pid, t) => h('div', { class: 'going-buttons' }, button('Write it down', () => openWork(pid, t.id), { class: 'small', 'data-key': `write-${t.id}`, 'aria-label': `Write it down: ${t.name}` }), button('Done', () => finishTask(pid, t.id), { class: 'small', 'aria-label': `Done: ${t.name}` }));
const aiSaid = t => { const said = lastWord(t); return said && `The AI said “${said}”`; };
function todayBlock(p, plan, now) {
  const { doing, ready } = nextUp(p, plan, now); if (!doing.length && !ready.length) return null;
  const line = t => { const at = plan.tasks.get(t.id), begun = t.status === 'doing', days = begun && t.startedOn ? toNum(now) - toNum(t.startedOn) + 1 : 0;
    const about = [whose(t), begun ? (at.isUp ? 'Should be over by now' : t.kind === 'wait' ? `Waiting until ${day(at.endDate)}` : `Day ${days}, should end ${at.endDate === now ? 'today' : day(at.endDate)}`) : at.startDate > now ? `Planned for ${day(at.startDate)}` : t.kind === 'event' ? (t.on === now ? 'Today' : `It was ${day(t.on)}`) : slack(p, plan, at), isGoing(t) && aiSaid(t)].filter(Boolean).join('. ');
    return h('li', { class: isGoing(t) ? 'going' : '' }, button([h('strong', {}, t.name), h('small', {}, about)], () => (isGoing(t) ? openWork : openTask)(p.id, t.id), { class: 'today-name', 'data-key': `today-${t.id}` }), isGoing(t) ? goingButtons(p.id, t) : taskButtons(p.id, t, true)); };
  return h('section', { class: 'today' }, h('h2', { class: 'small-title' }, doing.length ? 'Going on now' : 'Start with this'), h('ul', {}, [...doing.slice(0, 4), ...ready].map(line)));
}

// ---------- Waterfall: the timeline ----------
export function timeline(p, plan, now, { ids = plan.order, tap, ticks = 4 } = {}) {
  const by = new Map(p.tasks.map(t => [t.id, t])), at = id => plan.tasks.get(id);
  const doing = plan.order.map(id => by.get(id)).filter(t => t.status === 'doing' && t.startedOn).map(t => toNum(t.startedOn));
  const from = Math.max(Math.min(toNum(plan.from), ...doing), toNum(plan.from) - 14);
  let to = Math.max(...plan.order.map(id => toNum(at(id).latestEndDate)), toNum(plan.finishDate)) + 1;
  const due = p.due && !plan.goal && toNum(p.due) >= from ? toNum(p.due) + 1 : null, far = due && due - from > (to - from) * 1.6;
  if (due) to = far ? to + Math.ceil((to - from) * .15) : Math.max(to, due);
  to = Math.max(to, from + 3);
  const x = n => Math.min(100, Math.max(0, (n - from) / (to - from) * 100));
  const starts = s => toNum(plan.cal.dateOf(Math.floor(s / DAY))) + (s % DAY) / DAY;
  const ends = e => { if (e <= 0) return toNum(plan.from); const k = Math.ceil(e / DAY) - 1; return toNum(plan.cal.dateOf(k)) + (e - k * DAY) / DAY; };
  // Marks every few days or weeks, or, on a longer plan, on the first of a month. One too close to the first date is left out.
  const gap = [1, 2, 3, 7, 14].find(g => (to - from) / g <= ticks), marks = [from], months = [1, 2, 3, 6, 12, 24].find(m => (to - from) / (m * 30.5) <= ticks) || 60;
  const firstOf = k => { const m = +toIso(from).slice(0, 4) * 12 + +toIso(from).slice(5, 7) - 1 + k; return toNum(`${Math.floor(m / 12)}-${String(m % 12 + 1).padStart(2, '0')}-01`); };
  if (gap) for (let n = from + gap; n < to; n += gap) marks.push(n);
  else for (let k = months; firstOf(k) < to; k += months) if (x(firstOf(k)) > 18) marks.push(firstOf(k));
  const lines = [...marks.slice(1).map(n => h('i', { class: 'tick', style: { left: `${x(n)}%` } })), due && !far && h('i', { class: 'due', style: { left: `${x(due)}%` } })];
  const row = id => {
    const t = by.get(id), a = at(id), begun = t.status === 'doing' && t.startedOn, set = isSet(t), was = p.baseline?.tasks[id];
    // Waits and milestones have their own moments, weekends included. Work goes by the work days.
    const s = set ? toNum(a.startDate) : begun ? Math.max(from, toNum(t.startedOn)) : a.from !== undefined ? a.from / DAY : starts(a.start), e = set ? toNum(a.endDate) + 1 : a.till !== undefined ? a.till / DAY : ends(a.end), late = set ? e : a.lateTill !== undefined ? a.lateTill / DAY : ends(a.lateEnd);
    const kind = set ? 'event' : `${a.critical ? 'red' : 'blue'} ${t.kind === 'event' ? 'work' : t.kind}`, dates = t.kind === 'milestone' ? day(a.endDate) : range(a.startDate, a.endDate);
    const say = a.short ? `the work before it runs ${daysText(a.short)} past that` : a.late ? `after its firm date, ${day(t.target)}` : set ? 'on its own day' : slack(p, plan, a).replace(/^C/, 'c');
    return h('li', {}, (tap ? button : (kids, _, props) => h('div', props, kids))([
      h('span', { class: 'bar-text' }, h('span', { class: 'bar-name' }, t.name), h('span', { class: 'bar-dates' }, whose(t) && h('span', { class: 'bar-who' }, whose(t)), dates, a.short > 0 && h('b', { class: 'late' }, `, ${daysText(a.short)} short`), a.late && h('b', { class: 'late' }, `, after ${day(t.target)}`))),
      h('span', { class: 'track', 'aria-hidden': 'true' },
        !a.critical && !a.past && t.kind !== 'milestone' && late > e && h('i', { class: 'tail', style: { left: `${x(e)}%`, width: `${x(late) - x(e)}%` } }),
        was && h('i', { class: 'was', style: { left: `${x(toNum(was.start))}%`, width: `${Math.max(.6, x(toNum(was.end) + 1) - x(toNum(was.start)))}%` } }),
        h('i', { class: `bar ${kind}`, style: t.kind === 'milestone' ? { left: `${x(e)}%` } : { left: `${x(s)}%`, width: `${x(Math.max(e, s + .1)) - x(s)}%` } })),
    ], tap && (() => tap(id)), { class: 'bar-row', 'data-key': `bar-${id}`, 'aria-label': tap && `${t.name}, ${dates}, ${say}`, title: tap && `${t.name}: ${dates}, ${say}` }));
  };
  // The dates above the chart. Near the right edge they end there instead of starting there, and one that would run into “Due” isn't written.
  // (A letter takes about 7½ pixels. The chart is as wide as a phone, and about 640 pixels on a computer.)
  const put = (n, text, edge, more = 0) => { const wide = (text.length * 7.5 + more) * 100 / (innerWidth < 900 ? innerWidth - 40 : 640), left = x(n) > edge ? 100 - wide : x(n); return { text, left, right: left + wide, style: x(n) > edge ? { right: '0' } : { left: `${x(n)}%` } }; };
  const flag = due && put(far ? to : due, far ? `Due ${day(p.due)} ›` : 'Due', 80, 12), dates = marks.map(n => put(n, day(toIso(n)), 86)).filter(d => !flag || d.right + 1 < flag.left || d.left > flag.right);
  return h('div', { class: 'timeline' },
    h('div', { class: 'axis', 'aria-hidden': 'true' }, h('span', {}), h('div', {}, dates.map(d => h('span', { style: d.style }, d.text)), flag && h('span', { class: 'due-label', style: flag.style }, flag.text))),
    h('div', { class: 'bars' }, h('div', { class: 'grid', 'aria-hidden': 'true' }, lines), h('ul', {}, ids.map(row))));
}
const legend = (p, plan, legendDue) => { const some = f => plan.order.some(id => f(p.tasks.find(t => t.id === id), plan.tasks.get(id)));
  return h('ul', { class: 'legend' },
    some((t, a) => a.critical && !isSet(t)) && h('li', {}, h('i', { class: 'key red' }), 'Can’t slip'), some((t, a) => !a.critical) && h('li', {}, h('i', { class: 'key blue' }), 'Can wait, as far as the thin line'),
    some(t => t.kind === 'wait') && h('li', {}, h('i', { class: 'key wait' }), 'Waiting time'), some(t => t.kind === 'milestone') && h('li', {}, h('i', { class: 'key milestone' }), 'Milestone'), some(isSet) && h('li', {}, h('i', { class: 'key event' }), 'Event, on its own day'),
    p.baseline && h('li', {}, h('i', { class: 'key was' }), `Baseline, ${day(p.baseline.on)}`), legendDue && h('li', {}, h('i', { class: 'key due' }), 'Due')); };

const doneTasks = p => p.tasks.filter(t => t.status === 'done').sort((a, b) => (b.doneOn || '').localeCompare(a.doneOn || ''));
const doneLines = (p, tasks) => { const real = realLengths(p); return tasks.map(t => doneLine(p, t, real)); };
function doneLine(p, t, realLength) {
  const about = () => { const real = t.startedOn && t.doneOn ? realLength(t) : null;
    return [t.kind === 'milestone' || t.kind === 'event' ? day(t.doneOn) : range(t.startedOn || t.doneOn, t.doneOn), t.kind !== 'milestone' && t.kind !== 'event' && t.days && real && `guess ${daysText(t.days * DAY)}, ${t.startedOn === t.doneOn ? 'done the same day' : `took ${count(real, 'day')}`}`, whose(t)].filter(Boolean).join(', '); };
  return h('li', {}, button([h('span', {}, t.name, h('small', {}, about())), icon('check', 20)], () => openTask(p.id, t.id), { class: 'line' }));
}
function finished(p) {
  const done = doneTasks(p);
  return done.length > 0 && fold(`done-${p.id}`, 'Finished', h('ul', { class: 'lines done-list' }, doneLines(p, done)), { extra: String(done.length) });
}
// How long each one really took: work in work days, a wait in days on the calendar. (What a wait needs is worked out once for all of them: there may be hundreds.)
const realLengths = p => { let waited = null; return t => { if (t.kind === 'wait') return (waited ??= daysWaited(p))(t); let n = 0; for (let d = t.startedOn; d <= t.doneOn; d = addDays(d, 1)) if (p.workdays.includes(weekday(d)) && !p.daysOff.includes(d)) n++; return Math.max(1, n); }; };

let allRows = new Set();
function waterfall(p, plan, now) {
  const SHOWN = innerWidth < 900 ? 12 : 24, all = plan.order.length <= SHOWN + 2 || allRows.has(p.id), ids = all ? plan.order : plan.order.slice(0, SHOWN);
  const chart = plan.order.length > 0 && timeline(p, plan, now, { ids, tap: id => openTask(p.id, id), ticks: innerWidth < 900 ? 4 : 8 });
  return [chart && h('section', { class: 'view' }, chart,
    !all && button(`Show all ${plan.order.length} tasks`, () => { allRows.add(p.id); state.project(p.id) && dispatchEvent(new Event('redraw')); }, { class: 'second wide' }),
    legend(p, plan, !!chart.querySelector('.due')),
    plan.soonestDate < plan.finishDate && h('p', { class: 'hint' }, `With any number of helpers, it could be done on ${day(plan.soonestDate)}. With the people on it now, it’s ${day(plan.finishDate)}.`),
    !p.baseline && h('div', { class: 'row-buttons' }, button('Save as the baseline', () => saveBaseline(p.id), { class: 'second' }))),
  heldList(p, plan), finished(p)];
}
// What's on hold, along with what can't go on until it's picked up again.
function heldList(p, plan) {
  const held = p.tasks.filter(t => plan.tasks.get(t.id).hold), behind = t => p.tasks.find(x => x.id === plan.tasks.get(t.id).by);
  return held.length > 0 && fold(`held-${p.id}`, 'On hold', h('ul', { class: 'lines' }, held.map(t => h('li', {}, button([h('span', {}, t.name, t.status !== 'hold' && h('small', {}, `Waits for “${behind(t).name}”`)), icon('next', 20)], () => openTask(p.id, t.id), { class: 'line' })))), { extra: String(held.length), open: plan.paused });
}

// ---------- Scrum: sprints ----------
const taskLine = (p, plan, id, buttons) => { const t = p.tasks.find(x => x.id === id), a = plan.tasks.get(id), going = t.status === 'doing', ready = going || !t.needs.some(n => plan.tasks.get(n) && !plan.tasks.get(n).done && !plan.tasks.get(n).hold);
  return h('li', {}, button([h('strong', {}, t.name), h('small', {}, [t.kind === 'milestone' ? 'Milestone' : isSet(t) ? `Event, ${day(t.on)}` : a.isUp ? 'Should be over by now' : a.wait ? going ? `Waiting until ${day(a.endDate)}` : `${daysText(a.steps)} of waiting` : daysText(a.steps), whose(t), t.priority !== 'must' && t.priority, going && !a.wait && 'going'].filter(Boolean).join(', '))], () => openTask(p.id, id), { class: 'today-name', 'data-key': `item-${id}` }), buttons && ready && taskButtons(p.id, t, true)); };

function sprintCard(p, sp, s, now) {
  const first = s.n === 0, goal = p.sprintGoals[s.startDate], name = first ? 'This sprint' : s.n === 1 ? 'Next sprint' : `Sprint ${s.n + 1}`;
  const loads = [...s.load].filter(([, n]) => n > 0).map(([who, n]) => { const share = s.capacity ? n / s.capacity : 0;
    return h('li', {}, h('span', {}, who === 'Me' ? 'You' : who), h('span', { class: 'load', 'aria-hidden': 'true' }, h('i', { style: { width: `${Math.min(100, share * 100)}%` } })), h('small', {}, `${daysText(n).replace(/ days?$/, '')} of ${daysText(s.capacity)}`)); });
  const items = s.items, SHOWN = 6;
  const goalLine = h('div', { class: 'goal' }, h('span', {}, h('small', {}, rich('[Sprint goal|sprint-goal]')), goal ? h('p', {}, goal) : h('p', { class: 'hint' }, 'After this sprint, we’ll be able to…')), button(goal ? 'Change' : 'Write it', () => openGoal(p.id, s), { class: 'small' }));
  const inside = [goalLine, loads.length > 0 && h('ul', { class: 'loads' }, loads),
    h('ul', { class: 'items' }, items.slice(0, SHOWN).map(id => taskLine(p, sp.plan, id, first))),
    items.length > SHOWN && fold(`more-${p.id}-${s.startDate}`, `${items.length - SHOWN} more`, h('ul', { class: 'items' }, items.slice(SHOWN).map(id => taskLine(p, sp.plan, id, first)))),
    s.afterDue && h('p', { class: 'late after' }, `Some of this lands after ${day(p.due)}, the due date.`)];
  return first ? h('section', { class: 'sprint' }, h('div', { class: 'sprint-head' }, h('h2', {}, name), h('span', {}, range(s.startDate, s.endDate))), inside)
    : fold(`sprint-${p.id}-${s.n}`, [h('strong', {}, name), h('small', {}, range(s.startDate, s.endDate))], inside, { extra: count(items.length, 'task'), cls: 'wide' });
}
function rhythm(p, s) {
  const last = [6, 5, 4, 3, 2, 1, 0].map(n => addDays(s.endDate, -n)).filter(d => p.workdays.includes(weekday(d)) && !p.daysOff.includes(d)).pop() || s.endDate;
  const line = (words, text) => h('li', {}, h('strong', {}, rich(words)), h('span', {}, text));
  return fold(`rhythm-${p.id}`, 'The meetings around a sprint', h('ul', { class: 'rhythm' },
    line('[Sprint Planning|sprint-planning]', `First day. Pick the goal, then the tasks that get you there.`),
    line('[Daily Scrum|daily-scrum]', 'Every work day, 15 minutes at most. Are we still on track for the goal?'),
    line('[Sprint Review|sprint-review]', `${dayWithName(last)}. Show what’s finished, and ask what people think.`),
    line('[Sprint Retrospective|retrospective]', 'Right after. What helped, what didn’t, and one thing to change.')));
}
const doneRule = p => h('div', { class: 'goal' }, h('span', {}, h('small', {}, rich('[Definition of Done|definition-of-done]')), p.doneRule ? h('p', { class: 'pre' }, p.doneRule) : h('p', { class: 'hint' }, 'A task counts as done when…')), button(p.doneRule ? 'Change' : 'Write it', () => openDoneRule(p.id), { class: 'small' }));

function scrum(p, sp, now) {
  if (!sp.sprints[0]?.items.length && sp.sprints.length < 2) return [heldList(p, sp.plan), finished(p)];
  const [first, ...later] = sp.sprints, rest = later.filter(s => s.items.length);
  return [h('section', { class: 'view sprint-view' },
    sprintCard(p, sp, first, now), h('div', { class: 'sprint-side' }, doneRule(p),
    h('div', { class: 'goal' }, h('span', {}, 'Weeks in a sprint'), choices('Weeks in a sprint', [1, 2, 3, 4].map(n => [n, `${n}`, count(n, 'week')]), p.sprintWeeks, n => state.change(p.id, x => ({ ...x, sprintWeeks: n })), { cls: 'chips tight', key: 'weeks' })),
    rhythm(p, first))),
  rest.length > 0 && h('section', { class: 'view' }, h('h2', { class: 'small-title' }, rich('Later, from the [Product Backlog|product-backlog]')), h('p', { class: 'hint' }, 'A forecast. It changes with every sprint you finish.'), rest.map(s => sprintCard(p, sp, s, now))),
  heldList(p, sp.plan), finished(p)];
}

// ---------- Kanban: the board ----------
export function tryToStart(pid, id) {
  const p = state.project(pid), f = flow(p, state.now());
  if (p.method !== 'kanban' || f.wip < p.wipLimit) return startTask(pid, id);
  const s = sheet({ title: `You already have ${f.wip} going`, body: () => [
    h('p', { class: 'reading' }, `Your limit is ${p.wipLimit}. Finish one of these first, or find out what it’s stuck on.`),
    h('ul', { class: 'items' }, f.doing.map(d => { const t = p.tasks.find(x => x.id === d.id); return h('li', {}, h('span', { class: 'today-name' }, h('strong', {}, t.name), h('small', {}, `Day ${d.age}`)), button('Done', () => closeAll(() => finishTask(pid, t.id)), { class: 'small', 'aria-label': `Done: ${t.name}` })); })),
    h('div', { class: 'row-buttons' }, button('Start it anyway', () => closeAll(() => startTask(pid, id)), { class: 'second' }), button('Why have a limit?', () => openLesson('finish-first'), { class: 'plain' }))] });
  return s;
}
function kanban(p, plan, now) {
  const f = flow(p, now), by = id => p.tasks.find(t => t.id === id), done = doneTasks(p);
  const ready = plan.order.filter(id => f.ready.includes(id) && !(by(id).notBefore > now)), blocked = plan.order.filter(id => by(id).status === 'todo' && !ready.includes(id) && by(id).kind !== 'milestone' && by(id).kind !== 'event');
  const card = (id, extra, action) => { const t = by(id); return h('li', { class: isGoing(t) ? 'card going' : 'card' }, button([h('strong', {}, t.name), h('small', {}, [extra, whose(t), isGoing(t) && aiSaid(t)].filter(Boolean).join('. '))], () => (isGoing(t) ? openWork : openTask)(p.id, id), { class: 'today-name', 'data-key': `card-${id}` }), action); };
  const needs = id => { const names = by(id).needs.map(by).filter(t => t && t.status !== 'done').map(t => t.name); return names.length ? `After ${names[0]}${names.length > 1 ? ` and ${names.length - 1} more` : ''}` : by(id).notBefore ? `Not before ${day(by(id).notBefore)}` : ''; };
  const list = (ids, make, empty, key, n = 4) => ids.length ? [h('ul', { class: 'cards' }, ids.slice(0, n).map(make)), ids.length > n && fold(`${key}-${p.id}`, `${ids.length - n} more`, h('ul', { class: 'cards' }, ids.slice(n).map(make)))] : h('p', { class: 'empty' }, empty);
  const stat = (number, word, plain) => h('li', {}, h('strong', {}, number), h('span', {}, rich(word)), h('small', {}, plain));
  return [h('div', { class: 'board' },
    h('section', { class: 'column doing' }, h('div', { class: 'column-head' }, h('h2', {}, 'Doing'), h('span', { class: f.wip > p.wipLimit ? 'late' : '' }, `${f.wip} of `, button(`${p.wipLimit} at most`, () => openLimit(p.id), { class: 'plain', 'data-key': 'limit' }))),
      list(f.doing.map(d => d.id), id => { const age = f.doing.find(d => d.id === id).age; return card(id, by(id).kind === 'wait' ? `Waiting, day ${age}${plan.tasks.get(id).isUp ? '. Should be over by now' : ''}` : `Day ${age}`, isGoing(by(id)) ? goingButtons(p.id, by(id)) : button('Done', () => finishTask(p.id, id), { class: 'small', 'aria-label': `Done: ${by(id).name}` })); }, ready.length ? 'Nothing yet. Pull in the first one.' : 'Nothing going on.', 'doing', 8)),
    h('section', { class: 'column' }, h('div', { class: 'column-head' }, h('h2', {}, 'Ready'), h('span', {}, String(ready.length))),
      list(ready, id => card(id, slack(p, plan, plan.tasks.get(id)), button('Start', () => tryToStart(p.id, id), { class: 'small', 'aria-label': `Start: ${by(id).name}` })), 'Nothing is ready to start.', 'ready'),
      blocked.length > 0 && fold(`blocked-${p.id}`, 'Not yet, waiting for something', h('ul', { class: 'cards' }, blocked.map(id => card(id, needs(id)))), { extra: String(blocked.length) })),
    h('section', { class: 'column' }, h('div', { class: 'column-head' }, h('h2', {}, 'Done'), h('span', {}, String(done.length))), done.length ? [h('ul', { class: 'lines done-list' }, doneLines(p, done.slice(0, 3))), done.length > 3 && fold(`done-${p.id}`, `${done.length - 3} more`, h('ul', { class: 'lines done-list' }, doneLines(p, done.slice(3))))] : h('p', { class: 'empty' }, 'Nothing yet.'))),
  h('section', { class: 'view' }, h('h2', { class: 'small-title' }, 'How the work is flowing'),
    h('ul', { class: 'stats' }, stat(String(f.wip), '[Work in progress|wip]', 'going on right now'), stat(String(f.lastFourWeeks), '[Throughput|throughput]', 'finished in the last 4 weeks'), stat(f.typical ? count(f.typical, 'day') : 'None yet', '[Cycle time|cycle-time]', 'from start to finish, typically'), stat(f.doing[0] ? count(f.doing[0].age, 'day') : 'None', '[Item age|item-age]', 'the oldest one going')),
    h('p', { class: 'reading' }, rich(f.finished.length >= 5 ? `[85 in 100|sle] of your finished tasks took ${count(f.expectation, 'day')} or less, counted from ${f.finished.length} of them.` : `Finish ${5 - f.finished.length} more, and the board can give a [forecast|sle] from your own numbers. For now, any date is a guess.`))),
  heldList(p, plan)];
}

// ---------- Hybrid: firm dates outside, sprints inside ----------
function hybrid(p, sp, now) {
  const stones = p.tasks.filter(t => t.kind === 'milestone' || t.kind === 'event'), when = t => sp.plan.tasks.get(t.id).endDate || '9';
  const line = t => { const a = sp.plan.tasks.get(t.id), late = a.late;
    return h('li', {}, button([h('strong', {}, t.name), h('small', {}, t.status === 'done' ? `Reached ${day(t.doneOn)}` : a.hold ? ['On hold for now', t.target && `firm date ${day(t.target)}`].filter(Boolean).join(', ') : isSet(t) ? [`Event, ${day(t.on)}`, a.short > 0 && h('b', { class: 'late' }, `, ${daysText(a.short)} short`)] : [`Forecast ${day(a.endDate)}`, t.target ? (late ? '' : `firm date ${day(t.target)}`) : 'no firm date yet'].filter(Boolean).join(', '), late && h('b', { class: 'late' }, `, after its firm date, ${day(t.target)}`))], () => openTask(p.id, t.id), { class: 'today-name' })); };
  return [h('section', { class: 'view' }, h('h2', { class: 'small-title' }, rich('[Milestones|milestone]')),
    stones.length ? h('ul', { class: 'items stones' }, [...stones].sort((a, b) => when(a).localeCompare(when(b))).map(line)) : h('p', { class: 'empty' }, 'No milestones yet. Add the moments that have to happen by a date.'),
    h('div', { class: 'row-buttons' }, button('Add a milestone', () => openTask(p.id, null, { kind: 'milestone' }), { class: 'second' }))), ...scrum(p, sp, now)];
}

// ---------- The screen ----------
export function planScreen(id) {
  const p = state.project(id), now = state.now(), sp = inSprints(p) ? sprintPlan(p, { now, weeks: p.sprintWeeks }) : null, plan = sp ? sp.plan : planFor(p, now);
  const context = tipContext(p, plan, now, sp?.sprints[0]);
  return { title: p.name, back: '#/', project: p, tab: 'plan', body: [
    p.example && h('p', { class: 'example-note' }, 'A real project: the video editor on this site. Change anything, nothing is saved. ', button('What’s real here?', openReal, { class: 'plain' })),
    h('div', { class: 'method' }, choices('Way of working', Object.entries(METHODS).map(([k, [name]]) => [k, name]), p.method, m => { state.change(id, x => ({ ...x, method: m })); }, { cls: 'segments', key: 'method' }),
      h('p', {}, `${METHODS[p.method][1]} `, button('Which one fits?', () => openWhich(id), { class: 'plain' }))),
    h('div', { class: 'top' }, finishBlock(p, plan, sp && makePlan(p, { now }), now), h('div', { class: 'margin' }, plan.order.length > 0 && tipStrip(id, p.method, context), !plan.allDone && ['waterfall'].includes(p.method) && todayBlock(p, plan, now))),
    p.method === 'waterfall' ? waterfall(p, plan, now) : p.method === 'kanban' ? kanban(p, plan, now) : p.method === 'scrum' ? scrum(p, sp, now) : hybrid(p, sp, now)] };
}

// ---------- Sheets ----------
export function openFit(pid) {
  const p = state.project(pid), now = state.now(), plan = planFor(p, now), by = id => p.tasks.find(t => t.id === id), n = id => `“${by(id).name}”`;
  const words = { coulds: w => [`Drop the ${count(w.ids.length, 'could-have')}`, `You give up ${quoted(w.ids.map(id => by(id).name), { most: 5, end: '.' })}`], drop: w => [`Leave out ${n(w.id)}`, `You marked it as a ${by(w.id).priority}.`],
    help: w => [`Give ${n(w.id)} to someone else`, 'It costs somebody’s time, or money.'], overlap: w => [`Start ${n(w.id)} before ${n(w.other)} is finished`, 'Only if it really can. It’s called [fast tracking|fast-tracking], and if the first one changes, you may do the second one twice.'],
    weekend: w => [`Work ${w.day ? 'Saturdays' : 'Sundays'}, too`, 'It costs your rest.'] };
  const work = plan.order.filter(id => ['work', 'wait'].includes(by(id).kind)), allMust = work.length > 1 && work.every(id => by(id).priority === 'must');
  const ways = waysToFinishSooner(p, now), late = plan.margin !== null && plan.margin < 0, g = plan.goal, onlyDays = late && g && !g.left;          // nothing to do any sooner: it waits for another event
  // What a way out gets you: a finish date, or, before an event, the room it leaves.
  const gets = w => g ? (w.margin < 0 ? `Still ${daysText(w.margin)} short` : w.margin < 1 ? 'Ready in time, with nothing to spare' : `Ready in time, ${daysText(w.margin)} to spare`) : [`Finishes ${dayWithName(w.finishDate)}`, p.due && (w.finishDate <= p.due ? ', on time' : ', still late')];
  const later = g ? g.couldBe : plan.finishDate, putOff = x => g ? moveEvent(x, g.id, later) : { ...x, due: later };
  sheet({ title: 'Make it fit', body: () => [
    h('p', { class: 'reading' }, g ? (late ? `${n(g.id)} is ${day(g.on)}, and ${onlyDays ? 'what has to come first' : 'the work before it'} ends ${day(g.readyDate)}. ${onlyDays ? 'One of the two days has to move.' : 'Each way out has a price.'}` : `${n(g.id)} is ${day(g.on)}. Here’s how to get more room before it.`) : plan.margin === null ? `It finishes ${day(plan.finishDate)}. Here’s what would move that up.` : late ? `It finishes ${day(plan.finishDate)}, and it’s due ${day(p.due)}. Each way out has a price.` : `It finishes ${day(plan.finishDate)}, and it’s due ${day(p.due)}. Here’s how to get more room.`),
    h('ul', { class: 'ways' }, ways.map(w => { const [what, price] = words[w.kind](w); return h('li', {}, h('strong', {}, what), h('p', {}, rich(price)), h('div', {}, h('p', { class: 'gets' }, gets(w)),
      button('Use this', () => closeAll(() => tell(state.change(pid, x => ({ ...x, ...w.change })), 'Changed.')), { class: 'small', 'aria-label': `Use this: ${what}` }))); }),
    late && h('li', {}, h('strong', {}, g ? `Move ${n(g.id)} to ${dayWithName(later)}` : `Move the due date to ${day(later)}`), h('p', {}, 'Somebody may be counting on the old one. Ask before you promise.'), h('div', {}, h('p', { class: 'gets' }, 'The plan stays as it is'), button('Use this', () => closeAll(() => tell(state.change(pid, putOff), g ? `${n(g.id)} is ${day(later)} now.` : `Due ${day(later)} now.`)), { class: 'small', 'aria-label': g ? 'Use this: move the event' : 'Use this: move the due date' })))),
    !ways.length && !onlyDays && h('p', { class: 'reading gap' }, `Nothing small would ${g ? 'get it ready sooner' : 'move it up'}. Look at the longest red tasks. Could one be shorter, or split?`),
    allMust && !onlyDays && h('p', { class: 'reading gap' }, 'Every task is marked as a must. ', button('Mark what could go', () => closeAll(() => openPriorities(pid)), { class: 'plain strong' }), ', and it’ll show up here.'),
    !onlyDays && h('p', { class: 'aside' }, `Each of these was tried on your whole plan. What wouldn’t ${g ? 'get you more room' : 'move the finish up'} isn’t on the list. `, button('Why?', () => openLesson('price'), { class: 'plain' }))] });
}

// One question: when is it due? The answer shows right away.
export function openDue(pid) {
  const was = state.project(pid), now = state.now(), finish = planFor(was, now).finishDate; let due = was.due;
  const s = sheet({ title: 'When is it due?', body: () => { const plan = planFor({ ...was, due }, now), over = plan.met || plan.goal?.passed && plan.goal.id;           // no room to count: that day belongs to something that's over
    return [finish && h('p', { class: 'reading' }, `The plan finishes ${dayWithName(finish)}.`), h('span', { class: 'date-row' }, dateBox('Due date', due, v => { due = v; s.draw(); }, { 'data-key': 'due' }), due && button('Clear', () => { due = null; s.draw(); }, { class: 'plain' })),
      due && (plan.margin !== null || over) && h('p', { class: 'reading' }, plan.margin === null ? `“${was.tasks.find(t => t.id === over).name}” was that day, so nothing that’s left can be late for it.` : plan.margin < 0 ? [h('b', { class: 'late' }, `${daysText(plan.margin)} late.`), ' You’ll see what could give, and what each one costs.'] : plan.margin < DAY ? 'It fits, with nothing to spare. One bad day, and it’s late.' : [h('b', {}, `${count(Math.floor(plan.margin / DAY), 'work day')} to spare.`), ' Spare time at the end has a name: ', ...rich('[margin|margin].')]),
      h('div', { class: 'row-buttons' }, button('Use this date', () => s.close(), { class: 'main' }))]; },
    onClose: () => { if (due !== was.due) { const r = state.change(pid, x => ({ ...x, due })); toast(due ? `Due ${day(due)}.` : 'No due date now.', ['Undo', r.undo]); } } });
}

function openWhich(pid) {
  const answers = {};
  const QUESTIONS = [['arrive', 'How does the work come in?', [['one', 'It’s one project with an end'], ['stream', 'New requests keep arriving']]], ['steps', 'Do you know the steps already?', [['yes', 'Yes, most of them'], ['no', 'No, I’ll learn as I go']]], ['date', 'Is there a date you can’t move?', [['yes', 'Yes'], ['no', 'No']]]];
  const result = () => answers.arrive === 'stream' ? ['kanban', 'When work keeps arriving, a long plan is out of date by lunch. Keep a board, limit what’s going on at once, and pull the next thing when there’s room.']
    : answers.steps === 'yes' ? ['waterfall', 'You know the steps, so lay them all out, find the chain that decides the date, and watch it.']
      : answers.date === 'yes' ? ['hybrid', 'The date is firm and the way there isn’t. Hold the date with milestones, and work toward it in short rounds.']
        : answers.date === 'no' ? ['scrum', 'You’ll learn as you go, so work in short rounds and change course at the end of each one.'] : null;
  sheet({ title: 'Which one fits?', body: s => { const r = result(), next = !r && QUESTIONS.find(([k]) => !answers[k]);
    return [next && [h('p', { class: 'reading' }, next[1]), h('ul', { class: 'answers' }, next[2].map(([v, text]) => h('li', {}, button(text, () => { answers[next[0]] = v; s.draw(); }))))],
      r && [h('p', { class: 'big-answer' }, METHODS[r[0]][0]), h('p', { class: 'reading' }, r[1]), h('p', { class: 'aside' }, 'It’s a rule of thumb. Your tasks stay the same whichever one you use, so you can switch whenever you like.'),
        h('div', { class: 'row-buttons' }, button(state.project(pid).method === r[0] ? 'You’re using it' : `Use ${METHODS[r[0]][0]}`, () => closeAll(() => state.change(pid, x => ({ ...x, method: r[0] }))), { class: 'main' }), button('Why?', () => openLesson('fit'), { class: 'plain' }))]]; } });
}

const writer = (title, hint, value, save, label = 'Save', rows = 3) => { let text = value || '';
  const s = sheet({ title, body: () => [h('label', { class: 'field' }, h('span', { class: 'hint' }, hint), h('textarea', { rows, value: text, maxlength: 600, on: { input: e => { text = e.target.value; } } })), h('div', { class: 'row-buttons' }, button(label, () => closeAll(() => save(text.trim())), { class: 'main' }))] });
  s.box.querySelector('textarea').focus(); return s; };
const openGoal = (pid, sprint) => writer('Sprint goal', 'Finish the sentence: after this sprint, we’ll be able to…', state.project(pid).sprintGoals[sprint.startDate], text => state.change(pid, p => { const g = { ...p.sprintGoals }; if (text) g[sprint.startDate] = text; else delete g[sprint.startDate]; return { ...p, sprintGoals: g }; }), 'Save', 2);
const openDoneRule = pid => writer('Definition of Done', 'What has to be true of every task before you call it done? One thing per line.', state.project(pid).doneRule, text => state.change(pid, p => ({ ...p, doneRule: text })), 'Save', 4);
const openLimit = pid => sheet({ title: 'How many at once?', body: () => [
  h('p', { class: 'reading' }, 'Two is a fair place to start for one person. For a team, try one or two for each of you. If you’re always waiting, raise it. If everything takes forever, lower it.'),
  choices('Limit', [1, 2, 3, 4, 5, 6].map(n => [n, String(n)]), state.project(pid).wipLimit, n => closeAll(() => state.change(pid, p => ({ ...p, wipLimit: n }))), { key: 'limit' }),
  h('p', { class: 'aside' }, 'These numbers are this app’s suggestion. '), button('What the evidence says', () => openLesson('finish-first'), { class: 'plain' })] });

function openReal() {
  sheet({ title: 'What’s real here?', body: () => [h('p', { class: 'reading' }, 'This is how the video editor on this site was really built.'),
    h('h3', { class: 'small-title' }, 'Real'), h('ul', { class: 'dots' }, REAL.map(x => h('li', {}, rich(x)))), h('h3', { class: 'small-title' }, 'Filled in for this example'), h('ul', { class: 'dots' }, NOT_REAL.map(x => h('li', {}, rich(x)))),
    h('div', { class: 'row-buttons' }, h('a', { class: 'second', href: '../video-editor/' }, 'Open the video editor'))] });
}

export function openMenu(pid) {
  const p = state.project(pid), item = (text, about, act) => h('li', {}, button([h('span', {}, h('strong', {}, text), about && h('small', {}, about)), icon('next', 20)], () => closeAll(act), { class: 'line' }));
  sheet({ title: p.name, body: () => h('ul', { class: 'lines big-lines' },
    item('Copy the plan as text', 'To send to someone, or to keep', () => copyPlan(pid)),
    item('Save it as a calendar file', 'Every open task as an all-day event', () => saveCalendar(pid)),
    planFor(p, state.now()).order.length > 0 && item(p.baseline ? 'Save a new baseline' : 'Save as the baseline', p.baseline ? `The last one is from ${day(p.baseline.on)}` : 'A copy of the plan as it is now', () => saveBaseline(pid)),
    item('Name, dates and days off', null, () => openSettings(pid))) });
}
