// The Plan screen: the same tasks, shown four ways.

import { DAY, makePlan, sprintPlan, flow, waysToFinishSooner, daysText, toNum, toIso, addDays, personOf, weekday } from './engine.js?v=1';
import { h, button, icon, rich, fold, choices, sheet, day, dayWithName, range, count, toast, closeAll } from './ui.js?v=1';
import { tipFor, tipContext, nextUp } from './coach.js?v=1';
import { openLesson } from './learn.js?v=1';
import { openTask, openPriorities, openOrder } from './tasks.js?v=1';
import { openNote } from './notes.js?v=1';
import { openSettings } from './home.js?v=1';
import { REAL, NOT_REAL } from './example.js?v=1';
import { startTask, finishTask, saveBaseline, copyPlan, saveCalendar, tieEnds, tell } from './actions.js?v=1';
import * as state from './state.js?v=1';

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
    button('Got it', e => { state.putAway(pid, tip.id); quietNow.add(screen + pid); e.target.closest('.tip').remove(); }, { class: 'plain' })));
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
  if (act.go === 'finish' || act.go === 'link') return tieEnds(pid, act.tasks, act.id);
}

// ---------- The big date ----------
function finishBlock(p, plan, plain, now) {
  const late = plan.margin !== null && plan.margin < 0, spare = plan.margin === null ? null : Math.floor(plan.margin / DAY);
  if (!plan.finishDate) return h('section', { class: 'finish' }, h('p', { class: 'finish-label' }, 'Nothing is planned yet'), h('a', { class: 'main', href: `#/p/${p.id}/tasks` }, 'Add the first task'));
  const due = plan.allDone ? 'Every task is done.' : p.due === null ? [ 'No due date. ', button('Set one', () => openDue(p.id), { class: 'plain', 'data-key': 'set-due' }) ]
    : late ? [h('b', { class: 'late' }, `${daysText(plan.margin)} late.`), ' It’s due ', button(day(p.due), () => openDue(p.id), { class: 'plain' }), '.']
      : [spare < 1 ? 'Nothing to spare.' : `${count(spare, 'work day')} to spare.`, ' It’s due ', button(day(p.due), () => openDue(p.id), { class: 'plain' }), '.'];
  const b = p.baseline?.finish, slipped = b && (b !== plan.finishDate ? `The baseline said ${day(b)}.` : plan.allDone && 'Right on the baseline.');
  const sprinted = plain && plain.finishDate !== plan.finishDate && `Without sprints it would be ${day(plain.finishDate)}. Here, each task has to fit inside one sprint.`;
  return h('section', { class: 'finish' },
    h('p', { class: 'finish-label' }, plan.allDone ? 'Finished' : 'Finishes'),
    h('p', { class: 'finish-date' }, dayWithName(plan.finishDate)),
    h('p', {}, due), (slipped || sprinted) && h('p', { class: 'hint' }, [slipped, sprinted].filter(Boolean).join(' ')),
    !plan.allDone && p.due && (late || spare < 2) && button('Make it fit', () => openFit(p.id), { class: late ? 'main' : 'second' }),
    plan.allDone && button('Write down what you learned', () => openNote(p.id, { type: 'note', text: 'What worked: \nWhat didn’t: \nWhat I’d do differently: ' }), { class: 'main' }));
}

// ---------- What to do today ----------
const whose = t => t.kind === 'work' && personOf(t) && personOf(t) !== 'Me' ? personOf(t) : '';
export function taskButtons(pid, t, small) {
  const cls = small ? 'small' : 'second';
  return t.status === 'doing' || t.kind === 'milestone' ? button('Done', () => finishTask(pid, t.id), { class: cls, 'aria-label': `Done: ${t.name}` })
    : t.status === 'todo' ? button('Start', () => startTask(pid, t.id), { class: cls, 'aria-label': `Start: ${t.name}` }) : null;
}
function todayBlock(p, plan, now) {
  const { doing, ready } = nextUp(p, plan, now); if (!doing.length && !ready.length) return null;
  const line = t => { const at = plan.tasks.get(t.id), begun = t.status === 'doing', days = begun && t.startedOn ? toNum(now) - toNum(t.startedOn) + 1 : 0;
    const about = [whose(t), begun ? (t.kind === 'wait' ? `Waiting until ${day(at.endDate)}` : `Day ${days}, should end ${at.endDate === now ? 'today' : day(at.endDate)}`) : at.startDate > now ? `Planned for ${day(at.startDate)}` : at.critical ? 'Can’t slip' : `Can wait until ${day(at.latestEndDate)}`].filter(Boolean).join('. ');
    return h('li', {}, button([h('strong', {}, t.name), h('small', {}, about)], () => openTask(p.id, t.id), { class: 'today-name', 'data-key': `today-${t.id}` }), taskButtons(p.id, t, true)); };
  return h('section', { class: 'today' }, h('h2', { class: 'small-title' }, doing.length ? 'Going on now' : 'Start with this'), h('ul', {}, [...doing.slice(0, 4), ...ready].map(line)));
}

// ---------- Waterfall: the timeline ----------
export function timeline(p, plan, now, { ids = plan.order, tap, ticks = 4 } = {}) {
  const by = new Map(p.tasks.map(t => [t.id, t])), at = id => plan.tasks.get(id);
  const doing = plan.order.map(id => by.get(id)).filter(t => t.status === 'doing' && t.startedOn).map(t => toNum(t.startedOn));
  const from = Math.max(Math.min(toNum(plan.from), ...doing), toNum(plan.from) - 14);
  let to = Math.max(...plan.order.map(id => toNum(at(id).latestEndDate)), toNum(plan.finishDate)) + 1;
  const due = p.due && toNum(p.due) >= from ? toNum(p.due) + 1 : null, far = due && due - from > (to - from) * 1.6;
  if (due) to = far ? to + Math.ceil((to - from) * .15) : Math.max(to, due);
  to = Math.max(to, from + 3);
  const x = n => Math.min(100, Math.max(0, (n - from) / (to - from) * 100));
  const starts = s => toNum(plan.cal.dateOf(Math.floor(s / DAY))) + (s % DAY) / DAY;
  const ends = e => { if (e <= 0) return toNum(plan.from); const k = Math.ceil(e / DAY) - 1; return toNum(plan.cal.dateOf(k)) + (e - k * DAY) / DAY; };
  const gap = [1, 2, 3, 7, 14, 28, 61, 91, 182, 365].find(g => (to - from) / g <= ticks) || 365, marks = [];
  for (let n = from; n < to; n += gap) marks.push(n);
  const lines = [...marks.slice(1).map(n => h('i', { class: 'tick', style: { left: `${x(n)}%` } })), due && !far && h('i', { class: 'due', style: { left: `${x(due)}%` } })];
  const row = id => {
    const t = by.get(id), a = at(id), begun = t.status === 'doing' && t.startedOn, s = begun ? Math.max(from, toNum(t.startedOn)) : starts(a.start), e = ends(a.end), late = ends(a.lateEnd), was = p.baseline?.tasks[id];
    const kind = `${a.critical ? 'red' : 'blue'} ${t.kind}`, dates = t.kind === 'milestone' ? day(a.endDate) : range(a.startDate, a.endDate);
    const say = a.critical ? 'can’t slip' : `can wait until ${day(a.latestEndDate)}`;
    return h('li', {}, (tap ? button : (kids, _, props) => h('div', props, kids))([
      h('span', { class: 'bar-text' }, h('span', { class: 'bar-name' }, t.name), h('span', { class: 'bar-dates' }, whose(t) && h('span', { class: 'bar-who' }, whose(t)), dates)),
      h('span', { class: 'track', 'aria-hidden': 'true' },
        !a.critical && t.kind !== 'milestone' && late > e && h('i', { class: 'tail', style: { left: `${x(e)}%`, width: `${x(late) - x(e)}%` } }),
        was && h('i', { class: 'was', style: { left: `${x(toNum(was.start))}%`, width: `${Math.max(.6, x(toNum(was.end) + 1) - x(toNum(was.start)))}%` } }),
        h('i', { class: `bar ${kind}`, style: t.kind === 'milestone' ? { left: `${x(e)}%` } : { left: `${x(s)}%`, width: `${x(Math.max(e, s + .1)) - x(s)}%` } })),
    ], tap && (() => tap(id)), { class: 'bar-row', 'data-key': `bar-${id}`, 'aria-label': tap && `${t.name}, ${dates}, ${say}`, title: tap && `${t.name}: ${dates}, ${say}` }));
  };
  return h('div', { class: 'timeline' },
    h('div', { class: 'axis', 'aria-hidden': 'true' }, h('span', {}), h('div', {}, marks.map(n => x(n) > 86 ? !due && h('span', { style: { right: '0' } }, day(toIso(n))) : h('span', { style: { left: `${x(n)}%` } }, day(toIso(n)))), due && h('span', { class: 'due-label', style: far || x(due) > 80 ? { right: '0' } : { left: `${x(due)}%` } }, far ? `Due ${day(p.due)} ›` : 'Due'))),
    h('div', { class: 'bars' }, h('div', { class: 'grid', 'aria-hidden': 'true' }, lines), h('ul', {}, ids.map(row))));
}
const legend = (p, plan, legendDue) => { const some = f => plan.order.some(id => f(p.tasks.find(t => t.id === id), plan.tasks.get(id)));
  return h('ul', { class: 'legend' },
    h('li', {}, h('i', { class: 'key red' }), 'Can’t slip'), some((t, a) => !a.critical) && h('li', {}, h('i', { class: 'key blue' }), 'Can wait, as far as the thin line'),
    some(t => t.kind === 'wait') && h('li', {}, h('i', { class: 'key wait' }), 'Waiting time'), some(t => t.kind === 'milestone') && h('li', {}, h('i', { class: 'key milestone' }), 'Milestone'),
    p.baseline && h('li', {}, h('i', { class: 'key was' }), `Baseline, ${day(p.baseline.on)}`), legendDue && h('li', {}, h('i', { class: 'key due' }), 'Due')); };

const doneTasks = p => p.tasks.filter(t => t.status === 'done').sort((a, b) => (b.doneOn || '').localeCompare(a.doneOn || ''));
function doneLine(p, t) {
  const about = () => { const real = t.startedOn && t.doneOn ? workLength(p, t) : null;
    return [t.kind === 'milestone' ? day(t.doneOn) : range(t.startedOn || t.doneOn, t.doneOn), t.kind !== 'milestone' && t.days && real && `guess ${daysText(t.days * DAY)}, ${t.startedOn === t.doneOn ? 'done the same day' : `took ${count(real, 'day')}`}`, whose(t)].filter(Boolean).join(', '); };
  return h('li', {}, button([h('span', {}, t.name, h('small', {}, about())), icon('check', 20)], () => openTask(p.id, t.id), { class: 'line' }));
}
function finished(p) {
  const done = doneTasks(p);
  return done.length > 0 && fold(`done-${p.id}`, 'Finished', h('ul', { class: 'lines done-list' }, done.map(t => doneLine(p, t))), { extra: String(done.length) });
}
const workLength = (p, t) => { let n = 0; for (let d = t.startedOn; d <= t.doneOn; d = addDays(d, 1)) if (p.workdays.includes(weekday(d)) && !p.daysOff.includes(d)) n++; return Math.max(1, n); };

let allRows = new Set();
function waterfall(p, plan, now) {
  const SHOWN = innerWidth > 900 ? 24 : 12, all = plan.order.length <= SHOWN + 2 || allRows.has(p.id), ids = all ? plan.order : plan.order.slice(0, SHOWN);
  const held = p.tasks.filter(t => t.status === 'hold');
  const chart = plan.order.length > 0 && timeline(p, plan, now, { ids, tap: id => openTask(p.id, id), ticks: innerWidth > 900 ? 8 : 4 });
  return [chart && h('section', { class: 'view' }, chart,
    !all && button(`Show all ${plan.order.length} tasks`, () => { allRows.add(p.id); state.project(p.id) && dispatchEvent(new Event('redraw')); }, { class: 'second wide' }),
    legend(p, plan, !!chart.querySelector('.due')),
    plan.finish - plan.shortest >= DAY && h('p', { class: 'hint' }, `With any number of helpers, it would still take ${daysText(plan.shortest)}. With the people on it now, it takes ${daysText(plan.finish)}.`),
    !p.baseline && h('div', { class: 'row-buttons' }, button('Save as the baseline', () => saveBaseline(p.id), { class: 'second' }))),
  heldList(p, held), finished(p)];
}
const heldList = (p, held) => held.length > 0 && fold(`held-${p.id}`, 'On hold', h('ul', { class: 'lines' }, held.map(t => h('li', {}, button([t.name, icon('next', 20)], () => openTask(p.id, t.id), { class: 'line' })))), { extra: String(held.length) });

// ---------- Scrum: sprints ----------
const taskLine = (p, plan, id, buttons) => { const t = p.tasks.find(x => x.id === id), a = plan.tasks.get(id), ready = t.status === 'doing' || !t.needs.some(n => plan.tasks.get(n) && !plan.tasks.get(n).done && !plan.tasks.get(n).hold);
  return h('li', {}, button([h('strong', {}, t.name), h('small', {}, [t.kind === 'milestone' ? 'Milestone' : daysText(a.steps), whose(t), t.priority !== 'must' && t.priority, t.status === 'doing' && 'going'].filter(Boolean).join(', '))], () => openTask(p.id, id), { class: 'today-name', 'data-key': `item-${id}` }), buttons && ready && taskButtons(p.id, t, true)); };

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
  if (!sp.sprints[0]?.items.length && sp.sprints.length < 2) return [finished(p)];
  const [first, ...later] = sp.sprints, rest = later.filter(s => s.items.length);
  return [h('section', { class: 'view sprint-view' },
    sprintCard(p, sp, first, now), h('div', { class: 'sprint-side' }, doneRule(p),
    h('div', { class: 'goal' }, h('span', {}, 'Weeks in a sprint'), choices('Weeks in a sprint', [1, 2, 3, 4].map(n => [n, `${n}`, count(n, 'week')]), p.sprintWeeks, n => state.change(p.id, x => ({ ...x, sprintWeeks: n })), { cls: 'chips tight', key: 'weeks' })),
    rhythm(p, first))),
  rest.length > 0 && h('section', { class: 'view' }, h('h2', { class: 'small-title' }, rich('Later, from the [Product Backlog|product-backlog]')), h('p', { class: 'hint' }, 'A forecast. It changes with every sprint you finish.'), rest.map(s => sprintCard(p, sp, s, now))),
  heldList(p, p.tasks.filter(t => t.status === 'hold')), finished(p)];
}

// ---------- Kanban: the board ----------
export function tryToStart(pid, id) {
  const p = state.project(pid), f = flow(p, state.now());
  if (p.method !== 'kanban' || f.wip < p.wipLimit) return startTask(pid, id);
  const s = sheet({ title: `You already have ${f.wip} going`, body: () => [
    h('p', { class: 'reading' }, `Your limit is ${p.wipLimit}. Finish one of these first, or find out what it’s stuck on.`),
    h('ul', { class: 'items' }, f.doing.map(d => { const t = p.tasks.find(x => x.id === d.id); return h('li', {}, h('span', { class: 'today-name' }, h('strong', {}, t.name), h('small', {}, `Day ${d.age}`)), button('Done', () => closeAll(() => finishTask(pid, t.id)), { class: 'small' })); })),
    h('div', { class: 'row-buttons' }, button('Start it anyway', () => closeAll(() => startTask(pid, id)), { class: 'second' }), button('Why have a limit?', () => openLesson('finish-first'), { class: 'plain' }))] });
  return s;
}
function kanban(p, plan, now) {
  const f = flow(p, now), by = id => p.tasks.find(t => t.id === id), done = doneTasks(p);
  const ready = plan.order.filter(id => f.ready.includes(id) && !(by(id).notBefore > now)), blocked = plan.order.filter(id => by(id).status === 'todo' && !ready.includes(id) && by(id).kind !== 'milestone');
  const card = (id, extra, action) => { const t = by(id); return h('li', { class: 'card' }, button([h('strong', {}, t.name), h('small', {}, [extra, whose(t)].filter(Boolean).join('. '))], () => openTask(p.id, id), { class: 'today-name', 'data-key': `card-${id}` }), action); };
  const needs = id => { const names = by(id).needs.map(by).filter(t => t && t.status !== 'done').map(t => t.name); return names.length ? `After ${names[0]}${names.length > 1 ? ` and ${names.length - 1} more` : ''}` : by(id).notBefore ? `Not before ${day(by(id).notBefore)}` : ''; };
  const list = (ids, make, empty, key, n = 4) => ids.length ? [h('ul', { class: 'cards' }, ids.slice(0, n).map(make)), ids.length > n && fold(`${key}-${p.id}`, `${ids.length - n} more`, h('ul', { class: 'cards' }, ids.slice(n).map(make)))] : h('p', { class: 'empty' }, empty);
  const stat = (number, word, plain) => h('li', {}, h('strong', {}, number), h('span', {}, rich(word)), h('small', {}, plain));
  return [h('div', { class: 'board' },
    h('section', { class: 'column doing' }, h('div', { class: 'column-head' }, h('h2', {}, 'Doing'), h('span', { class: f.wip > p.wipLimit ? 'late' : '' }, `${f.wip} of `, button(`${p.wipLimit} at most`, () => openLimit(p.id), { class: 'plain', 'data-key': 'limit' }))),
      list(f.doing.map(d => d.id), id => { const age = f.doing.find(d => d.id === id).age; return card(id, by(id).kind === 'wait' ? `Waiting, day ${age}` : `Day ${age}`, button('Done', () => finishTask(p.id, id), { class: 'small', 'aria-label': `Done: ${by(id).name}` })); }, ready.length ? 'Nothing yet. Pull in the first one.' : 'Nothing going on.', 'doing', 8)),
    h('section', { class: 'column' }, h('div', { class: 'column-head' }, h('h2', {}, 'Ready'), h('span', {}, String(ready.length))),
      list(ready, id => card(id, plan.tasks.get(id).critical ? 'Can’t slip' : `Can wait until ${day(plan.tasks.get(id).latestEndDate)}`, button('Start', () => tryToStart(p.id, id), { class: 'small', 'aria-label': `Start: ${by(id).name}` })), 'Nothing is ready to start.', 'ready'),
      blocked.length > 0 && fold(`blocked-${p.id}`, 'Not yet, waiting for something', h('ul', { class: 'cards' }, blocked.map(id => card(id, needs(id)))), { extra: String(blocked.length) })),
    h('section', { class: 'column' }, h('div', { class: 'column-head' }, h('h2', {}, 'Done'), h('span', {}, String(done.length))), done.length ? [h('ul', { class: 'lines done-list' }, done.slice(0, 3).map(t => doneLine(p, t))), done.length > 3 && fold(`done-${p.id}`, `${done.length - 3} more`, h('ul', { class: 'lines done-list' }, done.slice(3).map(t => doneLine(p, t))))] : h('p', { class: 'empty' }, 'Nothing yet.'))),
  h('section', { class: 'view' }, h('h2', { class: 'small-title' }, 'How the work is flowing'),
    h('ul', { class: 'stats' }, stat(String(f.wip), '[Work in progress|wip]', 'going on right now'), stat(String(f.lastFourWeeks), '[Throughput|throughput]', 'finished in the last 4 weeks'), stat(f.typical ? count(f.typical, 'day') : 'None yet', '[Cycle time|cycle-time]', 'from start to finish, typically'), stat(f.doing[0] ? count(f.doing[0].age, 'day') : 'None', '[Item age|item-age]', 'the oldest one going')),
    h('p', { class: 'reading' }, rich(f.finished.length >= 5 ? `[85 in 100|sle] of your finished tasks took ${count(f.expectation, 'day')} or less, counted from ${f.finished.length} of them.` : `Finish ${5 - f.finished.length} more, and the board can give a [forecast|sle] from your own numbers. For now, any date is a guess.`))),
  heldList(p, p.tasks.filter(t => t.status === 'hold'))];
}

// ---------- Hybrid: firm dates outside, sprints inside ----------
function hybrid(p, sp, now) {
  const stones = p.tasks.filter(t => t.kind === 'milestone' && t.status !== 'hold');
  const line = t => { const a = sp.plan.tasks.get(t.id), late = a.late;
    return h('li', {}, button([h('strong', {}, t.name), h('small', {}, t.status === 'done' ? `Reached ${day(t.doneOn)}` : [`Forecast ${day(a.endDate)}`, t.target ? (late ? '' : `firm date ${day(t.target)}`) : 'no firm date yet'].filter(Boolean).join(', '), late && h('b', { class: 'late' }, `, after its firm date, ${day(t.target)}`))], () => openTask(p.id, t.id), { class: 'today-name' })); };
  return [h('section', { class: 'view' }, h('h2', { class: 'small-title' }, rich('[Milestones|milestone]')),
    stones.length ? h('ul', { class: 'items stones' }, stones.map(line)) : h('p', { class: 'empty' }, 'No milestones yet. Add the moments that have to happen by a date.'),
    h('div', { class: 'row-buttons' }, button('Add a milestone', () => openTask(p.id, null, { kind: 'milestone' }), { class: 'second' }))), ...scrum(p, sp, now)];
}

// ---------- The screen ----------
export function planScreen(id) {
  const p = state.project(id), now = state.now(), plan = makePlan(p, { now }), sprints = ['scrum', 'hybrid'].includes(p.method);
  const sp = sprints ? sprintPlan(p, { now, weeks: p.sprintWeeks }) : null, shown = sp ? sp.plan : plan;
  const context = tipContext(p, shown, now, sp?.sprints[0]);
  return { title: p.name, back: '#/', project: p, tab: 'plan', body: [
    p.example && h('p', { class: 'example-note' }, 'A real project: the video editor on this site. Change anything, nothing is saved. ', button('What’s real here?', openReal, { class: 'plain' })),
    h('div', { class: 'method' }, choices('Way of working', Object.entries(METHODS).map(([k, [name]]) => [k, name]), p.method, m => { state.change(id, x => ({ ...x, method: m })); }, { cls: 'segments', key: 'method' }),
      h('p', {}, `${METHODS[p.method][1]} `, button('Which one fits?', () => openWhich(id), { class: 'plain' }))),
    h('div', { class: 'top' }, finishBlock(p, shown, sprints && plan, now), h('div', { class: 'margin' }, plan.order.length > 0 && tipStrip(id, p.method, context), !plan.allDone && ['waterfall'].includes(p.method) && todayBlock(p, plan, now))),
    p.method === 'waterfall' ? waterfall(p, plan, now) : p.method === 'kanban' ? kanban(p, plan, now) : p.method === 'scrum' ? scrum(p, sp, now) : hybrid(p, sp, now)] };
}

// ---------- Sheets ----------
export function openFit(pid) {
  const p = state.project(pid), now = state.now(), plan = makePlan(p, { now }), by = id => p.tasks.find(t => t.id === id), n = id => `“${by(id).name}”`;
  const words = { coulds: w => [`Drop the ${count(w.ids.length, 'could-have')}`, `You give up ${w.ids.map(n).join(', ')}.`], drop: w => [`Leave out ${n(w.id)}`, `You marked it as a ${by(w.id).priority}.`],
    help: w => [`Give ${n(w.id)} to someone else`, 'It costs somebody’s time, or money.'], overlap: w => [`Start ${n(w.id)} before ${n(w.other)} is finished`, 'Only if it really can. It’s called [fast tracking|fast-tracking], and if the first one changes, you may do the second one twice.'],
    weekend: w => [`Work ${w.day ? 'Saturdays' : 'Sundays'}, too`, 'It costs your rest.'] };
  const allMust = plan.order.length > 2 && plan.order.every(id => by(id).priority === 'must' || by(id).kind === 'milestone');
  const ways = waysToFinishSooner(p, now), late = plan.margin !== null && plan.margin < 0;
  sheet({ title: 'Make it fit', body: () => [
    h('p', { class: 'reading' }, plan.margin === null ? `It finishes ${day(plan.finishDate)}. Here’s what would move that up.` : late ? `It finishes ${day(plan.finishDate)}, and it’s due ${day(p.due)}. Each way out has a price.` : `It finishes ${day(plan.finishDate)}, and it’s due ${day(p.due)}. Here’s how to get more room.`),
    h('ul', { class: 'ways' }, ways.map(w => { const [what, price] = words[w.kind](w); return h('li', {}, h('strong', {}, what), h('p', {}, rich(price)), h('div', {}, h('p', { class: 'gets' }, `Finishes ${dayWithName(w.finishDate)}`, p.due && (w.finishDate <= p.due ? ', on time' : ', still late')),
      button('Use this', () => closeAll(() => tell(state.change(pid, x => ({ ...x, ...w.change })), 'Changed.')), { class: 'small', 'aria-label': `Use this: ${what}` }))); }),
    late && h('li', {}, h('strong', {}, `Move the due date to ${day(plan.finishDate)}`), h('p', {}, 'Somebody may be counting on the old one. Ask before you promise.'), h('div', {}, h('p', { class: 'gets' }, 'The plan stays as it is'), button('Use this', () => closeAll(() => tell(state.change(pid, x => ({ ...x, due: plan.finishDate })), `Due ${day(plan.finishDate)} now.`)), { class: 'small', 'aria-label': 'Use this: move the due date' })))),
    !ways.length && h('p', { class: 'reading gap' }, 'Nothing small would move it up. Look at the longest red tasks. Could one be shorter, or split?'),
    allMust && h('p', { class: 'reading gap' }, 'Every task is marked as a must. ', button('Mark what could go', () => closeAll(() => openPriorities(pid)), { class: 'plain strong' }), ', and it’ll show up here.'),
    h('p', { class: 'aside' }, rich('Only the [critical path|critical-path] can move the finish, so nothing else is on this list. '), button('Why?', () => openLesson('price'), { class: 'plain' }))] });
}

// One question: when is it due? The answer shows right away.
export function openDue(pid) {
  const was = state.project(pid), now = state.now(), finish = makePlan(was, { now }).finishDate; let due = was.due;
  const s = sheet({ title: 'When is it due?', body: () => { const plan = makePlan({ ...was, due }, { now });
    return [h('p', { class: 'reading' }, `The plan finishes ${dayWithName(finish)}.`), h('span', { class: 'date-row' }, h('input', { type: 'date', value: due || '', 'aria-label': 'Due date', 'data-key': 'due', on: { change: e => { due = e.target.value || null; s.draw(); } } }), due && button('Clear', () => { due = null; s.draw(); }, { class: 'plain' })),
      due && h('p', { class: 'reading' }, plan.margin < 0 ? [h('b', { class: 'late' }, `${daysText(plan.margin)} late.`), ' You’ll see what could give, and what each one costs.'] : plan.margin < DAY ? 'It fits, with nothing to spare. One bad day, and it’s late.' : [h('b', {}, `${count(Math.floor(plan.margin / DAY), 'work day')} to spare.`), ' Spare time at the end has a name: ', ...rich('[margin|margin].')]),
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
  const s = sheet({ title, body: () => [h('label', { class: 'field' }, h('span', { class: 'hint' }, hint), h('textarea', { rows, value: text, on: { input: e => { text = e.target.value; } } })), h('div', { class: 'row-buttons' }, button(label, () => closeAll(() => save(text.trim())), { class: 'main' }))] });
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
    item(p.baseline ? 'Save a new baseline' : 'Save as the baseline', p.baseline ? `The last one is from ${day(p.baseline.on)}` : 'A copy of the plan as it is now', () => saveBaseline(pid)),
    item('Name, dates and days off', null, () => openSettings(pid))) });
}
