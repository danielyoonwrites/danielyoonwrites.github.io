// The scheduling engine: every date in the app is worked out here, by plain arithmetic.
// No AI and no page code in this file, so it can be tested on its own (tests/engine-test.mjs).
//
// Words used here:
//   step      a quarter of a work day. A 1-day task is 4 steps. Whole numbers only, so nothing drifts.
//   moment    a quarter of a day on the calendar, weekends included. Waiting is counted in moments: paint dries on a Sunday, too
//   needs     the tasks that must finish before this one can start ("finish-to-start" links)
//   levelled  one person never has two tasks at the same time
//   float     how long a task can wait before the finish moves, if its person does something else first
//   critical  no float at all
//   event     something on a set day (a wedding, a class). It stays there, ready or not, even on a weekend
//   goal      the event everything leads up to. The plan is then judged by the room before it, not by its finish date

export const DAY = 4;

// ---------- Dates. Always text like "2026-12-21", so time zones can't move them. ----------

// One plan asks for the same few hundred dates thousands of times, so each is worked out once.
const once = ask => { const known = new Map(); return x => { let is = known.get(x); if (is === undefined) known.set(x, is = ask(x)); return is; }; };
export const toNum = once(iso => { const [y, m, d] = iso.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5); });
export const toIso = once(num => new Date(num * 864e5).toISOString().slice(0, 10));
export const addDays = (iso, n) => toIso(toNum(iso) + n);
export const weekday = iso => (((toNum(iso) + 4) % 7) + 7) % 7;            // 0 is Sunday
export const isDate = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && toIso(toNum(s)) === s;
export const today = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// The work days from one date on. Day 0 is the first work day on or after `from`.
export function makeCalendar(project, from) {
  const days = new Set(project.workdays?.length ? project.workdays : [1, 2, 3, 4, 5]);
  const off = new Set(project.daysOff || []);
  const isWork = iso => days.has(weekday(iso)) && !off.has(iso);
  const list = [], nums = [];                    // the dates, and the same as day numbers
  let next = toNum(from);
  const grow = n => { while (list.length <= n) { const iso = toIso(next); if (isWork(iso)) { list.push(iso); nums.push(next); } next++; } };
  const before = num => { if (num <= nums[0]) return 0; while (!nums.length || nums.at(-1) < num) grow(list.length); let a = 0, b = nums.length - 1; while (a < b) { const m = (a + b) >> 1; if (nums[m] < num) a = m + 1; else b = m; } return a; };
  const numOf = n => { grow(n); return nums[n]; }, first = toNum(from) * DAY;
  return {
    isWork,
    dateOf(n) { grow(Math.max(0, n)); return list[Math.max(0, n)]; },
    // How many work days come before this date (so also the number of its own work day).
    indexOf: iso => iso <= from ? 0 : before(toNum(iso)),
    // From steps to moments and back. Between a Friday and a Monday, one place on the line of steps stands for the whole weekend.
    // `over` is when work that ends there is done (Friday evening), `begins` when work that starts there does (Monday morning),
    // and `stepAt` is how much work fits in before a moment.
    over: step => step <= 0 ? first : step % DAY ? numOf(Math.floor(step / DAY)) * DAY + step % DAY : (numOf(step / DAY - 1) + 1) * DAY,
    begins: step => numOf(Math.floor(step / DAY)) * DAY + step % DAY,
    stepAt(moment) { const num = Math.floor(moment / DAY), n = before(num); return n * DAY + (numOf(n) === num ? moment % DAY : 0); },
  };
}

// Work days from a to b, not counting b. Both are dates.
export function workDaysBetween(project, a, b) {
  if (b <= a) return 0;
  const cal = makeCalendar(project, a);
  return cal.indexOf(b);
}

// ---------- Links ----------

// Returns the ids of the tasks that go round in a circle, or null.
export function findLoop(tasks) {
  const by = new Map(tasks.map(t => [t.id, t]));
  const state = new Map();
  const path = [];
  const visit = id => {
    if (state.get(id) === 2 || !by.has(id)) return null;
    if (state.get(id) === 1) return path.slice(path.indexOf(id));
    state.set(id, 1); path.push(id);
    for (const n of by.get(id).needs || []) { const loop = visit(n); if (loop) return loop; }
    path.pop(); state.set(id, 2);
    return null;
  };
  for (const t of tasks) { const loop = visit(t.id); if (loop) return loop; }
  return null;
}

// Would making `id` wait for `needId` create a circle?
export const wouldLoop = (tasks, id, needId) =>
  id === needId || !!findLoop(tasks.map(t => t.id === id ? { ...t, needs: [...(t.needs || []), needId] } : t));

// What isn't moving right now: tasks on hold, and whatever can't start until one of them is done, however far down the line.
// Work that has already started goes on, and an event keeps its day whatever happens. Gives id → the task on hold behind it.
export function onHold(tasks) {
  const out = new Map(tasks.filter(t => t.status === 'hold').map(t => [t.id, t.id]));
  const stop = t => t.status === 'todo' && !isSet(t) && !out.has(t.id) ? (t.needs || []).find(n => out.has(n)) : undefined;
  for (let t; (t = tasks.find(x => stop(x) !== undefined));) out.set(t.id, out.get(stop(t)));
  return out;
}
// The tasks one task needs. One that `passes` hands its own needs on instead.
function needsOf(tasks, passes) {
  const by = new Map(tasks.map(t => [t.id, t]));
  return task => {
    const out = new Set(), seen = new Set();
    const walk = needs => { for (const id of needs || []) { const t = by.get(id);
      if (!t || seen.has(id)) continue; seen.add(id);
      if (passes(t)) walk(t.needs); else out.add(t); } };
    walk(task.needs); return [...out];
  };
}
// What a task is still waiting for. A finished task holds nothing up. One that isn't moving hands its own needs on.
// `stillWaiting` gives the question for many tasks at once, `stillWaitingFor` the answer for one.
export const stillWaiting = (tasks, hold = onHold(tasks)) => { const needs = needsOf(tasks, t => hold.has(t.id)); return task => needs(task).filter(t => t.status !== 'done').map(t => t.id); };
export const stillWaitingFor = (tasks, task, hold) => stillWaiting(tasks, hold)(task);

// These ids in an order where everything comes after what it needs. `needs` and `next` give the ids right before and right behind one.
function inOrder(ids, needs, next) {
  const out = [], left = new Map(ids.map(id => [id, needs(id).length])), ready = ids.filter(id => !left.get(id));
  while (ready.length) { const id = ready.shift(); out.push(id); for (const s of next(id)) { left.set(s, left.get(s) - 1); if (!left.get(s)) ready.push(s); } }
  return out;
}

// Take a task out. Whatever waited for it now waits for whatever it waited for.
export function withoutTask(tasks, id) {
  const gone = tasks.find(t => t.id === id);
  return tasks.filter(t => t.id !== id).map(t => (t.needs || []).includes(id)
    ? { ...t, needs: [...new Set([...t.needs.filter(n => n !== id), ...(gone?.needs || [])])] } : t);
}

// The day a wait began or a milestone was reached by itself: when the last thing before it was finished, which may be earlier than today.
const beganOn = (tasks, t) => latest(t.notBefore, ...t.needs.map(n => tasks.find(x => x.id === n)?.doneOn));

// Once the task `id` is done: a wait that was behind it starts by itself, and a milestone with nothing left before it is reached.
// Something on hold isn't done, so what waits for it stays where it is.
export function settle(p, now, id) {
  let tasks = p.tasks; const reached = [], waiting = [], done = new Set([id]);
  const next = t => ['wait', 'milestone'].includes(t.kind) && t.status === 'todo' && !(t.notBefore && t.notBefore > now) && t.needs.some(n => done.has(n))
    && t.needs.every(n => (tasks.find(x => x.id === n)?.status ?? 'done') === 'done');
  for (let t; (t = tasks.find(next));) {
    const milestone = t.kind === 'milestone', on = beganOn(tasks, t) || now;
    (milestone ? reached : waiting).push(t); if (milestone) done.add(t.id);
    tasks = tasks.map(x => x.id !== t.id ? x : milestone ? { ...x, status: 'done', startedOn: on, doneOn: on } : { ...x, status: 'doing', startedOn: on });
  }
  return { p: { ...p, tasks }, reached, waiting };
}

// The other way around: `id` isn't done after all. So no milestone behind it is reached, and a wait behind it hasn't begun.
export function reopen(tasks, id) {
  const back = new Set([id]), undone = t => !back.has(t.id) && (t.kind === 'milestone' && t.status === 'done' || t.kind === 'wait' && t.status === 'doing') && t.needs.some(n => back.has(n));
  for (let t; (t = tasks.find(undone));) back.add(t.id);
  return tasks.map(t => t.id !== id && back.has(t.id) ? { ...t, status: 'todo', startedOn: null, doneOn: null } : t);
}

// It was finished on another day than the app was told first (`was`). A wait that began with it that day has been going on since then,
// and a milestone was reached then, too.
export function redate(tasks, id, was) {
  const moved = new Set([id]), along = t => !moved.has(t.id) && t.startedOn && t.startedOn === was && ['wait', 'milestone'].includes(t.kind) && t.needs.some(n => moved.has(n));
  for (let t; (t = tasks.find(along));) { moved.add(t.id);
    const on = beganOn(tasks, t); tasks = tasks.map(x => x.id !== t.id ? x : { ...x, startedOn: on, ...(t.kind === 'milestone' && { doneOn: on }) }); }
  return tasks;
}

// ---------- The plan ----------

const stepsOf = t => t.kind === 'milestone' ? 0 : Math.max(1, Math.round((Number(t.days) > 0 ? Number(t.days) : 1) * DAY));
const usesPerson = t => (t.kind || 'work') === 'work';
export const personOf = t => (t.who || '').trim();

// An event nobody has given a day yet is planned like anything else, as soon as it can be.
export const isSet = t => t.kind === 'event' && !!t.on;
const isOn = (t, date) => isSet(t) && t.on <= date && lastDayOf(t) >= date;
export const lastDayOf = t => addDays(t.on, Math.max(1, Math.ceil(t.days || 1)) - 1);      // its length is in calendar days
const latest = (...dates) => dates.filter(Boolean).sort().pop();
const groupBy = (list, key) => { const out = new Map(); for (const x of list) { const k = key(x); if (!out.has(k)) out.set(k, []); out.get(k).push(x); } return out; };

// ---------- Two clocks ----------
// A place in the plan is { start, end } in steps. What doesn't follow the work days has its moments, too, { from, till }: a wait goes on
// over a weekend, an event has its own day, and a milestone is reached the moment the last thing before it is over.
const tillOf = (cal, p) => p.till ??= cal.over(p.end), fromOf = (cal, p) => p.from ?? cal.begins(p.start);
const waiting = (cal, n, from) => ({ start: cal.stepAt(from), end: cal.stepAt(from + n.length), from, till: from + n.length });
const dateBefore = moment => toIso(Math.ceil(moment / DAY) - 1);         // the last day of something that's over at this moment
// Two events on the same day can follow each other: whoever gave them that day knows they fit. `day` is the last day of an event that's ready in time.
const fitsIn = (n, p) => n.fixed && p.day <= n.soonest;
const startOf = (n, needs) => Math.max(n.earliest, 0, ...needs.map(p => fitsIn(n, p) ? 0 : p.end));
// Where something goes once the places of what it needs are known. `start` is the first step it could be at (startOf), or later, when its person is free.
// `idle` is how much of the time before it nobody can use, because it, or what it needs, only waits for a day that somebody has set.
function lay(cal, n, needs, start) {
  const from = n.moments ? Math.max(n.soonest, n.since, ...needs.map(p => fitsIn(n, p) ? 0 : tillOf(cal, p))) : undefined, p = n.wait ? waiting(cal, n, from) : { start, end: start + n.steps };
  p.idle = Math.max(0, Math.min(p.start, Math.max(n.day, n.gone, ...needs.map(x => x.end))) - Math.max(n.gone, ...needs.map(x => x.end - x.idle)));
  if (n.wait || !n.moments) return p;
  p.from = from; p.till = !n.fixed ? from : from > n.soonest ? Math.max(n.over, cal.over(p.end), from) : n.over;
  if (n.fixed && start === n.earliest && from === n.soonest) p.day = toNum(lastDayOf(n.task)) * DAY;
  return p;
}
// The same going back: as late as it can be, for what comes after it.
function pull(cal, n, nexts, end, done) {
  const till = n.wait || !n.steps ? Math.min(done, ...nexts.map(p => fromOf(cal, p))) : undefined; if (n.wait) return waiting(cal, n, till - n.length);
  const p = { start: end - n.steps, end }; if (!n.steps) p.from = p.till = till; return p;
}

// For comparing long and short, a wait counts for as many steps of work as an ordinary week would have in that time.
const lineOf = (project, t, steps = stepsOf(t)) => t.kind === 'wait' ? Math.round(steps * (project.workdays?.length || 5) / 7) : steps;

// ---------- What was finished on a day took its part of that day ----------
// Somebody who ticks off a day's work in the evening isn't a day ahead: the day is over. So their next task goes on from there, and so does whatever
// waited for it. Otherwise the finish would move up every evening, and back again every morning. It's all worked out from the dates, in steps:
//   left    how much of the day it was finished on went into a task
//   over    how much of that day was gone by then
//   free    how much of a day was gone when the person who does a task had time for it
//   after   how much of a day was gone when the last thing a task needs was finished
//   spent   how much of a day was gone when the last thing that was finished that day was over
//   behind  how much of its work a task that's going had behind it, on the morning of a day
//   began   the moment a wait began
// One person does one thing after the other. What was going already that morning came first (`early`). In which order they did the rest, nobody knows.
// Nobody knows either when work was done that was ticked off without being started. If it was ticked off after noon (`thatDay`), it was that day's work.
// Before noon it takes nothing of the day, because it was done before. `guess` is for a wait behind it: that begins once a day's work is done, so in the evening.
function dayParts(project, now = '', hold = onHold(project.tasks)) {
  const { isWork } = makeCalendar(project, '2000-01-01'), tasks = project.tasks.map(t => t.thatDay && t.doneOn && !t.startedOn ? { ...t, startedOn: t.doneOn } : t), most = list => Math.max(0, ...list), cut = n => Math.min(DAY, Math.max(0, n));
  const endOf = x => x.doneOn || (isSet(x) && lastDayOf(x) < now ? lastDayOf(x) : null);          // an event was over on its own day, whether or not somebody has said so
  const needs = needsOf(tasks, t => hold.has(t.id) || t.kind === 'milestone'), sameDay = (t, day) => needs(t).filter(x => endOf(x) === day);
  const named = x => usesPerson(x) && !!personOf(x), done = tasks.filter(x => x.doneOn), on = groupBy(done, x => x.doneOn), did = groupBy(done.filter(x => x.startedOn && named(x)), x => `${x.doneOn} ${personOf(x)}`);
  const by = (t, day) => named(t) && did.get(`${day} ${personOf(t)}`) || [], fresh = x => x.startedOn === x.doneOn;
  // The answer for one task takes the answers for others, so each is worked out once.
  const oncePer = ask => { const known = [new Map(), new Map()]; return (x, guess) => { const at = known[guess ? 1 : 0]; if (!at.has(x.id)) at.set(x.id, ask(x, guess)); return at.get(x.id); }; };
  const left = oncePer((x, guess) => isSet(x) ? Math.min(DAY, stepsOf(x)) : !x.startedOn ? (guess ? Math.min(DAY, stepsOf(x)) : 0)
    : cut(x.kind === 'wait' ? began(x) + stepsOf(x) - toNum(x.doneOn) * DAY : workLeft(x, x.doneOn)));
  const sum = list => list.reduce((all, x) => all + left(x), 0), early = x => fresh(x) ? sum(by(x, x.doneOn).filter(y => !fresh(y))) : 0;
  const over = oncePer((x, guess) => isSet(x) || x.kind === 'wait' && x.startedOn || x.startedOn && !fresh(x) ? left(x, guess) : cut(left(x, guess) + Math.max(early(x), most(sameDay(x, x.doneOn).map(y => over(y, guess))))));
  const free = (t, day) => { const mine = by(t, day).filter(x => x.id !== t.id); return cut(Math.max(sum(mine), most(mine.map(x => over(x))))); };
  const after = (t, day, guess) => { const all = sameDay(t, day), each = [...groupBy(all.filter(x => by(x, day).includes(x)), personOf).values()];
    return cut(most([...all.map(x => over(x, guess)), ...each.map(xs => most(xs.map(early)) + sum(xs.some(fresh) ? xs.filter(fresh) : xs))])); };
  const spent = day => cut(most((on.get(day) || []).map(x => Math.max(over(x), sum(by(x, day))))));
  const mornings = new Map(), behind = (t, day) => mornings.get(`${t.id} ${day}`) || 0;
  const workLeft = (t, day) => stepsOf(t) && Math.max(1, stepsOf(t) - behind(t, day));          // work that's still going has a quarter of a day left, however long it's been
  const began = (t, day = t.startedOn) => toNum(day) * DAY + (needs(t).some(x => !endOf(x) || endOf(x) > day) ? DAY : after(t, day, true));
  // `chain` is the longest way from a task to the end of the plan, without the task itself, and `first` says which of two things somebody has begun is first:
  // what was finished first, then what was begun first, and on the same day what has the longer way to go, or comes first on the list.
  const by_ = new Map(tasks.map(t => [t.id, t])), listed = new Map(tasks.map((t, i) => [t.id, i])), links = new Map(tasks.map(t => [t.id, hold.has(t.id) ? [] : needs(t).map(x => x.id)])), next = new Map(tasks.map(t => [t.id, []]));
  for (const [id, before] of links) for (const n of before) next.get(n).push(id);
  const sorted = inOrder([...next.keys()], id => links.get(id), id => next.get(id)), nth = new Map(sorted.map((id, i) => [id, i])), chain = new Map();
  for (const id of [...sorted].reverse()) chain.set(id, Math.max(0, ...next.get(id).map(x => chain.get(x) + lineOf(project, by_.get(x)))));
  const first = (a, b) => (a.doneOn || '9').localeCompare(b.doneOn || '9') || (a.startedOn || '').localeCompare(b.startedOn || '') || chain.get(b.id) - chain.get(a.id) || listed.get(a.id) - listed.get(b.id);
  // So go through the days, from the oldest one on, and give each one to what its person had going. Whoever has two things going does one after the other,
  // and so a day counts for one of them only. On each day, what the others needed is asked first. (Asking the last task first would go back through a whole year.)
  const got = new Map(), begun = groupBy(tasks.filter(t => t.startedOn && usesPerson(t)), t => t.startedOn), days = [...new Set([...on.keys(), ...begun.keys(), now, latest(now, project.start)])].filter(Boolean).sort();
  const cal = makeCalendar(project, days[0] || '2000-01-01'), had = t => got.get(t.id) || 0, rest = t => stepsOf(t) - had(t); let going = [], tomorrow = null;
  const give = (time, most) => { const left = new Map(); for (const t of going) { const who = personOf(t) || t, has = left.get(who) ?? time, n = Math.max(0, Math.min(has, most(t))); left.set(who, has - n); got.set(t.id, had(t) + n); } };
  for (const day of days) {
    if (tomorrow) give((cal.indexOf(day) - cal.indexOf(tomorrow)) * DAY, rest);
    for (const t of going) mornings.set(`${t.id} ${day}`, had(t));
    for (const x of [...on.get(day) || []].sort((a, b) => nth.get(a.id) - nth.get(b.id))) { over(x); over(x, true); }
    going = [...going, ...begun.get(day) || []].sort(first); tomorrow = addDays(day, 1);
    give(isWork(day) ? DAY : 0, t => t.doneOn === day ? left(t) : Math.min(rest(t), t.startedOn === day ? DAY - Math.max(free(t, day), after(t, day)) : DAY));
    going = going.filter(t => t.doneOn !== day);
  }
  return { free, after, spent, behind, workLeft, began, endOf, first };
}
// Which day of waiting a day is. What begins in the evening has its first day tomorrow.
const waitDay = (parts, t, day) => Math.max(1, Math.floor(toNum(day) + 1 - parts.began(t, t.startedOn || day) / DAY));
export const daysWaited = project => { const parts = dayParts(project); return t => waitDay(parts, t, t.doneOn); };          // how long a finished wait took

// ---------- The room before a big day ----------
// It's the least room that anything before the big day has, in work days: how much later it can be (`late`) than it is in the plan (`place`). So it doesn't
// shrink while somebody follows the plan, not even over a weekend that a wait used up. If it only waits for a day that somebody has set, the work days until
// then come on top (`idle`): tables that can only come the day before the party are no reason for an alarm two weeks ahead.
// A wait that somebody has to begin counts from that morning: if it has to be on its way by a Sunday, the last chance is the work day before. What comes by
// itself, right behind something else, has no such chance. For a wait it's how much later it could begin or could be over, whichever is more. (It may have begun
// before today, and `cal` counts from today, so that's what `past` is for.) A milestone with nothing before it takes no time, but it has to be reached on a work
// day: on the day the work behind it begins, or, if only the big day is behind it, before that day (`day`).
const lastChance = (cal, step, moment) => Math.floor(step / DAY) * DAY - (moment < cal.begins(step) ? DAY : 0);
function roomBefore({ cal, past, day }, n, late, place) {
  const goes = n.goes || n.wait && n.needs.length > 0 && (!n.own || place.from !== n.soonest) && place;
  if (!goes) return place.idle - place.start + (n.wait ? lastChance(cal, late.start, late.from) : late.start - (!n.steps && (late.from < cal.begins(late.start) || late.from >= day) ? 1 : 0));
  const latest = late.till - (goes.till - goes.from), step = past.stepAt(latest);
  return place.idle + Math.max((goes.alone ? lastChance(past, step, latest) : step) - past.stepAt(goes.from), cal.stepAt(late.till) - cal.stepAt(goes.till));
}
// Nobody has to do anything for these, so they have no room of their own: another event has its day, and a milestone is reached with the last thing before it.
const isGiven = n => n.fixed || n.task.kind === 'milestone' && n.needs.length > 0 && !n.own;

// Everything that can be reached from one task by going from step to step (like what it needs, and what they need).
const reach = (from, step) => { const seen = new Set(), left = [...from]; while (left.length) for (const id of step(left.pop())) if (!seen.has(id)) { seen.add(id); left.push(id); } return seen; };

// The due date and an event on it move together, whichever one is changed.
export function moveEvent(project, id, on) {
  const t = project.tasks.find(x => x.id === id);
  return { ...project, due: project.due && isOn(t, project.due) ? addDays(project.due, toNum(on) - toNum(t.on)) : project.due, tasks: project.tasks.map(x => x.id === id ? { ...x, on } : x) };
}
export function moveDue(project, due) {
  const by = due && project.due ? toNum(due) - toNum(project.due) : 0;
  return { ...project, due, tasks: by ? project.tasks.map(t => t.status !== 'done' && isOn(t, project.due) ? { ...t, on: addDays(t.on, by) } : t) : project.tasks };
}

// The event everything leads up to: the one on the due date (of several, the one that begins first), or, without a due date, one that every other task comes
// before or after. (Not a kickoff, though: what nothing ever came before is only the start.) `node` is the plan being made. Returns { id, after }: what only
// happens once the event is over (like cleaning up). If it's known already which one it is, that's `known`.
function findGoal(project, node, known) {
  const next = id => node.get(id).next, needs = id => node.get(id).needs, leadsUpTo = n => (n.task.needs.length || !n.next.length) && reach([n.id], needs).size + reach([n.id], next).size === node.size - 1;
  const fits = [...node.values()].filter(n => n.fixed && (known ? n.id === known : project.due ? isOn(n.task, project.due) : leadsUpTo(n)));
  const [goal] = fits.filter(n => { const before = reach([n.id], needs); return !fits.some(m => before.has(m.id)); }).sort((a, b) => toNum(a.task.on) - toNum(b.task.on));
  return goal ? { id: goal.id, after: reach([goal.id], next) } : null;
}

// The first day an event could be, if it moves. One on a day off moves to the same day of a later week: a Saturday wedding doesn't become a Wednesday one.
const firstDayFor = (cal, was, p) => { if (cal.isWork(was)) return cal.dateOf(Math.ceil(p.start / DAY)); let d = toIso(Math.ceil(p.from / DAY)); while (weekday(d) !== weekday(was)) d = addDays(d, 1); return d; };

// The date a task ends on. Ending exactly at the end of a day counts as that day, not the next one.
const endDate = (cal, end) => cal.dateOf(Math.max(0, Math.ceil(end / DAY) - 1));

// The plan the way a person sees it: in Scrum and Hybrid it's cut into sprints. Every screen asks here, so they all give the same dates.
export const inSprints = project => project.method === 'scrum' || project.method === 'hybrid';
export const planFor = (project, now = today(), goal) => makePlan(project, { now, goal, sprintWeeks: inSprints(project) ? project.sprintWeeks || 2 : 0 });

// options: now (a date), sprintWeeks (tasks then can't run across the end of a sprint), goal (the event to judge the plan by), order ('list' keeps the list's order)
export function makePlan(project, options = {}) {
  const now = options.now || today();
  const from = project.start && project.start > now ? project.start : now;
  const all = project.tasks || [];
  const loop = findLoop(all);
  if (loop) return { loop, tasks: new Map(), order: [], from };

  const cal = makeCalendar(project, from);
  const hold = onHold(all), active = all.filter(t => t.status !== 'done' && !hold.has(t.id)), waitsFor = stillWaiting(all, hold), needsNow = needsOf(all, t => hold.has(t.id));
  const parts = dayParts(project, now, hold), started = from === now, atWork = started && cal.isWork(now);

  const node = new Map();
  for (const t of active) {
    let steps = stepsOf(t), earliest = 0; const fixed = isSet(t), wait = t.kind === 'wait', going = t.status === 'doing', part = t.days < 1 && t.days > 0;
    const n = { id: t.id, task: t, who: usesPerson(t) ? personOf(t) : '', fixed, wait, moments: fixed || wait || !steps, soonest: cal.over(0), since: 0, needs: going ? [] : waitsFor(t), next: [], free: 0, gone: 0, day: 0, own: !fixed && !going && !!t.notBefore && t.notBefore > from };
    if (fixed) {
      const first = cal.indexOf(t.on), after = cal.indexOf(addDays(lastDayOf(t), 1));        // the work days it takes up: none, on a weekend
      n.day = first * DAY; if (atWork) n.gone = parts.after(t, now);
      n.soonest = toNum(t.on) * DAY; n.over = part ? n.soonest + steps : (toNum(lastDayOf(t)) + 1) * DAY;
      earliest = first * DAY; steps = after === first ? 0 : part ? steps : (after - first) * DAY;
    } else if (wait && going) {
      // Its time is up? Then it's in nobody's way this morning, so a plan that's on time doesn't move just because nobody has said so yet.
      const on = t.startedOn || from, first = parts.began(t, on), till = Math.max(first + steps, toNum(now) * DAY);
      n.ranOver = first + steps <= toNum(now) * DAY; n.goes = { from: till - steps, till, alone: !needsNow(t).some(x => x.doneOn === on) };
      n.soonest = Math.min(n.soonest, till); steps = till - n.soonest;
    } else {
      if (going && steps) { n.ranOver = !!t.startedOn && parts.behind(t, now) >= steps; steps = parts.workLeft(t, from); }
      else if (t.notBefore) { n.day = earliest = cal.indexOf(t.notBefore) * DAY; n.soonest = Math.max(n.soonest, toNum(t.notBefore) * DAY); }
      // What was finished today: a task goes on after that, and so does its person.
      const linked = started && (!going || t.startedOn === now) ? parts.after(t, now, wait) : 0; n.since = linked && toNum(now) * DAY + linked;
      if (atWork) { n.gone = linked; earliest = Math.max(earliest, linked); n.free = parts.free(t, now); }
      // A wait behind an event begins by itself. If the event is over, it has begun, even if nobody has ticked the event off yet. (What isn't over yet holds it up anyway.)
      const before = wait ? needsNow(t) : [];
      if (before.some(x => x.status !== 'done' && parts.endOf(x))) n.soonest = Math.min(n.soonest, parts.began(t, latest(t.notBefore, ...before.map(x => parts.endOf(x)))));
    }
    // A wait takes up no steps of anybody's, only moments.
    node.set(t.id, Object.assign(n, { earliest, line: lineOf(project, t, steps) }, wait ? { length: steps, steps: 0 } : { steps }));
  }
  for (const n of node.values()) for (const p of n.needs) node.get(p).next.push(n.id);
  // The same work days, counted from the day the oldest of these waits began.
  const oldest = Math.min(...[...node.values()].filter(n => n.wait).map(n => n.goes ? n.goes.from : n.soonest)), past = oldest < toNum(from) * DAY ? makeCalendar(project, toIso(Math.floor(oldest / DAY))) : cal;

  // Before the big day, everything has to be ready, linked or not. Only what comes after it, or has a later day of its own, can wait.
  const goal = findGoal(project, node, options.goal);
  if (goal) {
    const g = node.get(goal.id), before = reach([g.id], id => node.get(id).needs);
    const notBefore = n => n.moments ? toNum(n.task.notBefore) * DAY >= g.soonest : workDaysBetween(project, n.task.notBefore, g.task.on) <= 0;
    const later = [...node.values()].filter(n => n !== g && !before.has(n.id) && (n.fixed ? n.task.on >= g.task.on : n.task.notBefore && notBefore(n))).map(n => n.id);
    for (const id of [...later, ...reach(later, id => node.get(id).next)]) if (!before.has(id) && id !== g.id) goal.after.add(id);
    for (const n of node.values()) if (n !== g && !goal.after.has(n.id) && !g.needs.includes(n.id)) { g.needs.push(n.id); n.next.push(g.id); }
  }

  // 1. The textbook critical path method: forward pass, then backward pass, as if any number of people could help.
  const sorted = inOrder([...node.keys()], id => node.get(id).needs, id => node.get(id).next); let shortest = 0, soonest = cal.over(0);
  for (const id of sorted) { const n = node.get(id), needs = n.needs.map(p => node.get(p).early);
    n.early = lay(cal, n, needs, startOf(n, needs));
    shortest = Math.max(shortest, n.early.end); soonest = Math.max(soonest, tillOf(cal, n.early)); }
  for (const id of [...sorted].reverse()) { const n = node.get(id), nexts = n.next.map(s => node.get(s).late);
    n.late = n.fixed ? n.early : pull(cal, n, nexts, Math.min(shortest, ...nexts.map(p => p.start)), soonest); }
  const nth = new Map(sorted.map((id, i) => [id, i])), tail = new Map();
  for (const id of [...sorted].reverse()) { const n = node.get(id); tail.set(id, n.line + Math.max(0, ...n.next.map(s => tail.get(s)))); }

  // Sprints: the step where each one ends. A task has to fit into one, but what somebody has begun goes on.
  const sprints = options.sprintWeeks ? sprintWindows(project, cal, from, options.sprintWeeks) : null, isCut = n => sprints && n.steps && !n.fixed && n.task.status !== 'doing';

  // 2. Lay the tasks out so that nobody has two at once.
  // The order of the list. Once somebody works on the plan, it's the order the plan had last (state.js), and then what's new: so tasks don't trade places for no reason.
  const listPlace = new Map(); for (const id of [...project.order || [], ...all.map(t => t.id)]) if (!listPlace.has(id)) listPlace.set(id, listPlace.size);
  // Which one goes first, if somebody has more than one thing to do? No rule is best for every plan, so a few are tried. Lower goes first.
  const rules = {
    list: n => listPlace.get(n.id),
    earlyStart: n => n.early.start,
    longestTail: n => -tail.get(n.id),
    longestAfter: n => n.line - tail.get(n.id),    // the paint that has to dry goes before the errand nothing waits for
    biggest: n => -n.steps,                        // for sprints: like packing a box, the big things first,
    smallest: n => n.steps,                        // or last, so that they're the ones with a whole sprint to go into
  };
  // Each person's busy stretches, in order. Work that touches becomes one stretch, so there's little to look through.
  const book = (mine, k, start, end) => { const before = k && mine[k - 1][1] === start, after = k < mine.length && mine[k][0] === end;
    if (before && after) { mine[k - 1][1] = mine[k][1]; mine.splice(k, 1); } else if (before) mine[k - 1][1] = end; else if (after) mine[k][0] = start; else mine.splice(k, 0, [start, end]); };
  // `busyHands`: nobody sits idle while there's something they could do, so what can start first goes first, and the rule only settles a tie.
  // Whatever somebody has begun goes before all of it, either way.
  const layOut = (rule, busyHands) => {
    const place = new Map(), busy = new Map(), open = new Map([...node.values()].map(n => [n.id, n.needs.length])), ready = [];
    [...node.values()].sort((a, b) => (b.task.status === 'doing') - (a.task.status === 'doing') || (a.task.status === 'doing' ? parts.first(a.task, b.task) : 0)
      || rule(a) - rule(b) || a.early.start - b.early.start || listPlace.get(a.id) - listPlace.get(b.id)).forEach((n, i) => { n.turn = i; });
    const add = n => { n.ready = Math.max(startOf(n, n.needs.map(p => place.get(p))), n.free); ready.push(n); };
    const couldStart = n => { if (n.task.status === 'doing') return -1; const at = Math.max(n.ready, busy.get(n.who)?.at(-1)?.[1] || 0); return isCut(n) ? sprints.fit(at, n.steps) : at; };
    for (const n of node.values()) if (!n.needs.length) add(n);
    let finish = 0, done = 0;                      // the last step, and the last moment
    while (ready.length) {
      let first = 0, soonest = busyHands ? couldStart(ready[0]) : 0;
      for (let i = 1; i < ready.length; i++) { const at = busyHands ? couldStart(ready[i]) : 0; if ((at - soonest || ready[i].turn - ready[first].turn) < 0) { first = i; soonest = at; } }
      const [n] = ready.splice(first, 1), { who } = n, needs = n.needs.map(p => place.get(p)), mine = who ? busy.get(who) || busy.set(who, []).get(who) : [];
      let start = n.ready, k = mine.length; while (k && mine[k - 1][1] > start) k--;                    // the first busy stretch that isn't over by then
      for (;;) {
        while (k < mine.length && mine[k][0] < start + n.steps) start = mine[k++][1];
        const fit = isCut(n) ? sprints.fit(start, n.steps) : start; if (fit === start) break;
        start = fit; while (k < mine.length && mine[k][1] <= start) k++;
      }
      const p = lay(cal, n, needs, start);
      if (who && n.steps) book(mine, k, p.start, p.end);
      place.set(n.id, p); finish = Math.max(finish, p.end); done = Math.max(done, tillOf(cal, p));
      for (const s of n.next) { open.set(s, open.get(s) - 1); if (!open.get(s)) add(node.get(s)); }
    }
    return { place, finish, done };
  };
  // The same plan with everything pushed as late as it will go, without moving the finish ("right justified").
  // Goes from the last task to the first: each one moves right until it meets what waits for it, its person's next task or the end of a sprint.
  // `only` is the one event whose day counts: the others then move along like any other task.
  const pushLate = ({ place, finish, done }, only) => {
    const late = new Map(), busy = new Map(), ends = new Map();
    // An event can be over later than one that follows it on the same day. What follows still goes first here.
    for (const id of [...sorted].reverse()) ends.set(id, Math.min(place.get(id).end, ...node.get(id).next.map(s => ends.get(s))));
    const lastFirst = [...node.values()].sort((a, b) => ends.get(b.id) - ends.get(a.id)
      || place.get(b.id).start - place.get(a.id).start || nth.get(b.id) - nth.get(a.id));
    for (const n of lastFirst) {
      if (n.fixed && (!only || n.id === only)) { late.set(n.id, place.get(n.id)); continue; }
      const nexts = n.next.map(s => late.get(s)); let end = Math.min(finish, ...nexts.map(p => p.start));
      const { who } = n, mine = who ? busy.get(who) || busy.set(who, []).get(who) : [];
      let k = mine.length; while (k && mine[k - 1][0] >= end) k--;                      // how many busy stretches begin before that
      for (;;) {
        while (k && mine[k - 1][1] > end - n.steps) end = mine[--k][0];
        const fit = isCut(n) ? Math.min(end, sprints.fitBack(end, n.steps)) : end; if (fit === end) break;
        end = fit; while (k && mine[k - 1][0] >= end) k--;
      }
      if (who) book(mine, k, end - n.steps, end);
      late.set(n.id, pull(cal, n, nexts, end, done));
    }
    return late;
  };
  // The room before the big day: each task's, and the least of them.
  const forGoal = goal ? node.get(goal.id).needs.filter(id => !isGiven(node.get(id))) : [];
  const clocks = { cal, past, day: goal && node.get(goal.id).soonest };
  const roomsOf = tryOut => tryOut.rooms ??= (late => new Map(forGoal.map(id => [id, roomBefore(clocks, node.get(id), late.get(id), tryOut.place.get(id))])))(pushLate(tryOut, goal.id));
  const roomOf = tryOut => Math.min(...roomsOf(tryOut).values()), readyAt = place => Math.max(0, ...node.get(goal.id).needs.map(id => place.get(id).end));
  // Which of two plans is better? First, no event still ahead with its work unfinished; then more room before the big day, and ready for it sooner; then an earlier finish.
  const events = [...node.values()].filter(n => n.fixed && lastDayOf(n.task) >= now);
  const marks = [x => events.reduce((sum, n) => sum + x.place.get(n.id).from - n.soonest, 0),
    ...(goal ? [x => -roomOf(x), x => readyAt(x.place)] : []), x => x.finish, x => x.done];
  const better = (a, b) => { for (const mark of marks) { const x = mark(a), y = mark(b); if (x !== y) return x < y; } return false; };
  let best = null;
  const keep = tryOut => { if (!best || better(tryOut, best)) best = tryOut; };      // on a tie, the order of the list wins
  if (options.order === 'list') keep(layOut(rules.list));
  else {
    for (const busyHands of [false, true]) for (const name of ['list', 'earlyStart', 'longestTail', 'longestAfter', ...(sprints ? ['biggest', 'smallest'] : [])]) {
      const first = layOut(rules[name], busyHands), late = pushLate(first); keep(first);
      keep(layOut(n => late.get(n.id).start, busyHands));      // once more: whatever could least afford to wait goes first. This often finds a shorter plan
    }
    // What's left at the end of a sprint is lost, and no rule knows how much that will be. So for a big day in a plan that isn't long: would there be more room before
    // it if one of the tasks went first, or last? If so, the same again from there.
    if (sprints && goal && node.size <= 40) for (let k = 0, was = null; best !== was && k < 3; k++) {
      was = best; const { place } = best;
      for (const moved of node.values()) if (moved.steps && !moved.fixed) for (const to of [-1, Infinity]) keep(layOut(n => n === moved ? to : place.get(n.id).start));
    }
  }

  // 3. Float and critical path on the real layout: how far each task could move right before the finish has to move.
  // People may do their own tasks in another order, so a small check that can wait isn't "critical" just because it's next.
  const after = new Map([...node.values()].map(n => [n.id, n.next.map(id => ({ id, why: 'needs' }))]));
  const people = new Map();
  for (const n of node.values()) if (n.who) (people.get(n.who) || people.set(n.who, []).get(n.who)).push(n.id);
  for (const list of people.values()) {
    list.sort((a, b) => best.place.get(a).start - best.place.get(b).start || best.place.get(a).end - best.place.get(b).end);
    for (let i = 0; i + 1 < list.length; i++) if (!after.get(list[i]).some(x => x.id === list[i + 1])) after.get(list[i]).push({ id: list[i + 1], why: 'person' });
  }
  const late = pushLate(best);

  // The rows of the timeline: by when each one starts. Of those that start together, first what's going on already, the older one first, then what takes no time, then the
  // waits, then the work; but always behind what it needs. So the rows stay where they are while somebody follows the plan.
  const at = id => best.place.get(id), since = id => { const t = node.get(id).task; return t.status === 'doing' && t.startedOn ? toNum(t.startedOn) : 1e9; }, kind = id => since(id) < 1e9 ? 0 : at(id).end === at(id).start ? 1 : node.get(id).wait ? 2 : 3;
  const rows = new Set(), add = id => { if (rows.has(id)) return; node.get(id).needs.filter(x => at(x).start === at(id).start).forEach(add); rows.add(id); };
  [...node.keys()].sort((a, b) => at(a).start - at(b).start || kind(a) - kind(b) || since(a) - since(b) || listPlace.get(a) - listPlace.get(b)).forEach(add);

  // The day each one ends. A milestone is reached on the last day of what it waited for, even on a weekend, or on the first day it can be.
  const datesOf = placeOf => { const ends = new Map();
    for (const id of sorted) { const n = node.get(id), p = placeOf(n);
      ends.set(id, n.fixed ? lastDayOf(n.task) : n.steps ? endDate(cal, p.end) : n.wait ? dateBefore(p.till) : latest(p.till > n.soonest ? dateBefore(p.till) : toIso(Math.floor(p.till / DAY)), ...n.needs.map(x => ends.get(x)))); }
    return ends; };
  const lastDate = datesOf(n => best.place.get(n.id)), lastOf = (finish, ends) => latest(now, finish && endDate(cal, finish), ...ends.values());      // whatever isn't done yet can't be over before today

  const out = new Map();
  for (const t of all) {
    if (t.status === 'done') { out.set(t.id, { done: true, startDate: t.startedOn || t.doneOn || null, endDate: t.doneOn || null }); continue; }
    if (hold.has(t.id)) { out.set(t.id, { hold: true, by: hold.get(t.id) }); continue; }
    const n = node.get(t.id), p = best.place.get(t.id), l = late.get(t.id), float = n.wait ? l.till - p.till : l.end - p.end, end = lastDate.get(t.id);
    // After the big day, a task only can't slip if it holds up another event.
    const past = !!goal?.after.has(t.id) && !n.fixed && ![...reach([t.id], id => node.get(id).next)].some(id => node.get(id).fixed);
    const holds = after.get(t.id).filter(x => best.place.get(x.id).start === p.end && late.get(x.id).start === l.end);
    out.set(t.id, {
      start: p.start, end: p.end, lateStart: l.start, lateEnd: l.end, steps: n.wait ? n.length : n.steps, float, critical: float === 0 && !past, past,
      ...(n.moments && !n.fixed && { from: p.from, till: p.till, lateFrom: l.from, lateTill: l.till }),      // a wait's length and float are in days on the calendar
      wait: n.wait, ranOver: !!n.ranOver, isUp: n.wait && !!n.ranOver,          // ranOver: it began, and its time is up. isUp: that, for a wait, which is probably over
      startDate: n.fixed ? t.on : t.status === 'doing' && t.startedOn ? t.startedOn : t.kind === 'milestone' ? end : n.wait ? toIso(Math.floor(p.from / DAY)) : cal.dateOf(Math.floor(p.start / DAY)),
      endDate: end,
      latestEndDate: !float ? end : n.wait ? dateBefore(l.till) : endDate(cal, l.end),
      short: !n.fixed || lastDayOf(t) < now ? 0 : p.start - n.earliest || (p.from > n.soonest ? DAY : 0),   // how far the work before an event runs past its day: at least a day, if what's late only goes on over a weekend
      holds,                                       // what this task is holding up, if it's critical
      textbook: { start: n.early.start, end: n.early.end, float: n.late.start - n.early.start, critical: n.late.start === n.early.start },
      late: t.kind === 'milestone' && !!t.target && end > t.target,
    });
  }

  const lastDone = all.filter(t => t.status === 'done' && t.doneOn).map(t => t.doneOn).sort().pop() || null;
  const paused = !active.length && hold.size > 0;      // everything left is on hold: no date to give, and not finished either
  const finishDate = active.length ? lastOf(best.finish, lastDate) : paused ? null : lastDone;
  const dueSteps = project.due ? cal.indexOf(addDays(project.due, 1)) * DAY : null, ends = Math.max(best.finish, atWork ? parts.spent(now) : 0);      // what's left may be over at noon, but what's already done took the whole day
  // With a big day ahead, what counts is the room before it. Another event on the way there has its own day and its own `short`, so it doesn't count here.
  if (goal) { const g = node.get(goal.id), t = g.task, short = out.get(g.id).short, wait = short ? g.needs : forGoal;      // what makes it late can be another event
    for (const [id, room] of roomsOf(best)) node.get(id).room = room;
    const later = reach([g.id], id => all.filter(x => (x.needs || []).includes(id)).map(x => x.id));
    Object.assign(goal, { on: t.on, lastDay: lastDayOf(t), passed: lastDayOf(t) < now, left: forGoal.length, others: g.needs.length - forGoal.length, held: [...hold.keys()].filter(id => !later.has(id)).length, short, room: short ? 0 : forGoal.length ? Math.max(0, roomOf(best)) : g.earliest, start: g.earliest, ready: readyAt(best.place),
      readyDate: wait.length ? latest(...wait.map(id => lastDate.get(id))) : null, couldBe: short ? firstDayFor(cal, t.on, best.place.get(g.id)) : t.on }); }
  const met = project.due ? all.find(t => t.status === 'done' && isOn(t, project.due))?.id || null : null;
  const spare = met || paused ? null : goal ? (goal.passed ? null : goal.short ? -goal.short : goal.room) : project.due == null ? null
    : active.length ? (project.due < from ? -(workDaysBetween(project, addDays(project.due, 1), from) * DAY + ends) : dueSteps - ends)
      : lastDone && lastDone > project.due ? -workDaysBetween(project, project.due, lastDone) * DAY : 0;
  // What takes no work can still come after the due date: something on a Saturday, or a milestone nobody has reached. That's late, too.
  const margin = !goal && spare !== null && spare >= 0 && finishDate > project.due ? -Math.max(1, workDaysBetween(project, addDays(project.due, 1), addDays(finishDate, 1))) * DAY : spare;
  return {
    from, cal, clocks, tasks: out, order: [...rows], loop: null,
    finish: best.finish, finishDate, workSteps: [...node.values()].reduce((s, n) => s + n.steps, 0),
    shortest,                                      // the textbook critical path: the least time it could take with any amount of help
    soonestDate: active.length ? lastOf(shortest, datesOf(n => n.early)) : null,          // and the day it would be done
    margin,                                        // steps between the finish and the due date, or the room before the big day; below 0 is late
    goal,
    met,                                           // the event on the due date, once it's over: nothing left can be late for it
    allDone: all.length > 0 && !active.length && !paused,
    paused,
    held: hold.size,                               // how many tasks these dates leave out
    net: node,                                     // the tasks and their links, the way the plan saw them
    sprints: sprints ? sprints.list(finishDate) : null,
  };
}

// Sprints are cut by the calendar (every 1 to 4 weeks from the day the project's sprints began), not by work days.
function sprintWindows(project, cal, from, weeks) {
  const length = Math.min(4, Math.max(1, weeks)) * 7;
  const anchor = project.sprintStart || project.start || from;
  const first = Math.floor((toNum(from) - toNum(anchor)) / length);
  const list = [];
  const make = i => {
    const startDate = toIso(toNum(anchor) + (first + i) * length), endDay = addDays(startDate, length - 1);
    return { n: i, startDate, endDate: endDay, begin: i === 0 ? 0 : cal.indexOf(startDate) * DAY, end: cal.indexOf(addDays(endDay, 1)) * DAY, whole: !workDaysBetween(project, startDate, from) };      // whole: none of its work days is over
  };
  const get = i => { while (list.length <= i) list.push(make(list.length)); return list[i]; };
  let last = 0; const at = isOver => { if (last && !isOver(last - 1)) last = 0; while (isOver(last)) last++; return last; };      // the first sprint that isn't over by then. Most often it's the same one as the last time
  return {
    // The first step, from `start` on, where this much work fits inside one sprint. Work too big for any
    // of the next eight sprints starts at the beginning of one and runs over (the app then says to split it).
    fit(start, steps) {
      const i = at(j => get(j).end <= start);              // also skips a sprint with no work days in it
      if (start + steps <= get(i).end) return start;
      for (let j = i + 1; j <= i + 8; j++) if (get(j).end - get(j).begin >= steps) return get(j).begin;
      return start === get(i).begin && get(i).whole ? start : get(i).end;
    },
    // The same going back: the last place ending by `end` where this much work fits inside one sprint, or, if it's too big
    // for any of them, starts with one.
    fitBack(end, steps) {
      const fits = j => get(j).end - get(j).begin >= steps, tooBig = j => { for (let k = j; k <= j + 8; k++) if (fits(k)) return false; return true; };
      for (let i = at(j => get(j).end < end); i >= 0; i--) {
        const stop = Math.min(end, get(i).end);
        if (stop - steps >= get(i).begin) return stop;
        if (get(i).whole && get(i).begin + steps <= end && tooBig(i)) return get(i).begin + steps;
      }
      return end;
    },
    list(last) { const out = []; for (let i = 0; i === 0 || get(i).startDate <= last; i++) out.push(get(i)); return out; },      // up to the one with the last day in it
  };
}

// ---------- Scrum: what goes in each sprint ----------

export function sprintPlan(project, { now, weeks = 2 } = {}) {
  const plan = makePlan(project, { now, sprintWeeks: weeks });
  if (plan.loop) return { loop: plan.loop, sprints: [] };
  const people = peopleOf(project);
  const longest = Math.max(...plan.sprints.map(s => s.end - s.begin), weeks * (project.workdays?.length || 5) * DAY);
  const isLate = id => !plan.met && plan.tasks.get(id).endDate > project.due && !(plan.goal && (id === plan.goal.id || plan.goal.after.has(id)));      // cleaning up after the big day isn't late
  const sprints = plan.sprints.map(s => {
    // Everything belongs to the sprint its first day falls in, and what began before all of them to the first one.
    const items = plan.order.filter(id => { const on = plan.tasks.get(id).startDate; return on <= s.endDate && (s.n === 0 || on >= s.startDate); });
    const load = new Map(people.map(w => [w, 0]));
    for (const id of items) { const t = project.tasks.find(x => x.id === id), who = personOf(t); if (usesPerson(t) && load.has(who)) load.set(who, load.get(who) + plan.tasks.get(id).steps); }
    return { ...s, items, load, capacity: s.end - s.begin, afterDue: !!project.due && items.some(isLate) };
  });
  const tooBig = plan.order.filter(id => plan.tasks.get(id).steps > longest && !(t => t.kind === 'wait' || isSet(t))(project.tasks.find(t => t.id === id)));      // a wait goes on across the end of a sprint
  return { plan, sprints, tooBig, late: project.due ? plan.order.filter(isLate) : [] };
}

export const peopleOf = project => [...new Set((project.tasks || []).filter(t => usesPerson(t) && t.status !== 'done' && t.status !== 'hold').map(personOf).filter(Boolean))];

// ---------- Kanban: the four numbers the Kanban Guide asks for ----------

const ageInDays = (a, b) => toNum(b) - toNum(a) + 1;                    // counts both the first and the last day
export function flow(project, now = today()) {
  const tasks = (project.tasks || []).filter(t => t.kind !== 'milestone' && t.kind !== 'event');
  const parts = dayParts(project), days = (t, from, to) => t.kind === 'wait' ? waitDay(parts, t, to) : Math.max(1, ageInDays(from, to));
  const doing = tasks.filter(t => t.status === 'doing').map(t => ({ id: t.id, age: days(t, t.startedOn || now, now) })).sort((a, b) => b.age - a.age);
  const finished = tasks.filter(t => t.status === 'done' && t.startedOn && t.doneOn).map(t => ({ id: t.id, days: days(t, t.startedOn, t.doneOn), doneOn: t.doneOn }));
  const sorted = finished.map(f => f.days).sort((a, b) => a - b);
  const at = share => sorted.length ? sorted[Math.min(sorted.length - 1, Math.ceil(share * sorted.length) - 1)] : null;
  const since = addDays(now, -27);
  const hold = onHold(project.tasks || []), left = tasks.filter(t => t.status !== 'done' && !hold.has(t.id));
  return {
    wip: doing.length, doing, finished,
    typical: at(0.5), expectation: at(0.85),
    lastWeek: finished.filter(f => f.doneOn > addDays(now, -7) && f.doneOn <= now).length,
    lastFourWeeks: finished.filter(f => f.doneOn >= since && f.doneOn <= now).length,
    ready: left.filter(t => t.status !== 'doing' && !stillWaitingFor(project.tasks, t, hold).length).map(t => t.id),
    left: left.length,
  };
}

// ---------- What if? Ways to finish sooner, each one tried out for real ----------

// The best a change could do, worked out without making a whole plan: nothing beats the longest chain of tasks, or all the work of the
// busiest person. Most changes can't help, so only the promising ones are tried for real. Lower is better, as in `score`.
export function atBest(plan, { without, helped, cut = [] }) {
  const { net, goal, clocks } = plan, { cal } = clocks, tried = new Map(), soon = new Map(), late = new Map(), load = new Map(), counts = id => !goal || id !== goal.id && !goal.after.has(id);
  // A task as it is with the change. Whatever waited for the one that's left out waits for what that one waited for. And a wait gets the most room it could have, as if
  // it came by itself.
  const gone = net.get(without), relink = (list, links) => list.includes(without) ? [...new Set([...list.filter(x => x !== without), ...links])] : list;
  const change = n => { const needs = gone ? relink(n.needs, gone.needs) : n.id === cut[0] ? n.needs.filter(x => x !== cut[1]) : n.needs, next = gone ? relink(n.next, gone.next) : n.id === cut[1] ? n.next.filter(x => x !== cut[0]) : n.next;
    return { ...n, needs, next, own: n.own && !n.wait, free: n.id === helped ? 0 : n.free }; };
  let ready = 0, work = 0, till = 0, lastDay = '';
  for (const id of plan.order) { if (id === without) continue; const n = change(net.get(id)), before = n.needs.map(x => soon.get(x)), p = lay(cal, n, before, Math.max(startOf(n, before), n.free)); tried.set(id, n); soon.set(id, p);
    if (!counts(id)) continue;
    if (!goal || !fitsIn(net.get(goal.id), p)) ready = Math.max(ready, p.end); if (n.wait) till = Math.max(till, p.till); if (n.fixed) lastDay = latest(lastDay, lastDayOf(n.task));
    const who = n.steps && id !== helped && n.who; if (who) { const l = load.get(who) || load.set(who, { from: Infinity, steps: 0 }).get(who); l.from = Math.min(l.from, Math.max(n.earliest, n.free)); l.steps += n.steps; } }
  for (const l of load.values()) { ready = Math.max(ready, l.from + l.steps); work = Math.max(work, l.steps); }
  if (!goal) return toNum(latest(ready && endDate(cal, ready), till && dateBefore(till), lastDay) || plan.from);
  if (ready > goal.start) return ready - goal.start;
  // Ready in time: how much later could each of them be, going back from the big day?
  let room = work ? goal.start - work : Infinity;
  for (const id of [...tried.keys()].reverse()) { if (!counts(id) && id !== goal.id) continue; const n = tried.get(id);
    if (id === goal.id) { late.set(id, { start: goal.start, end: goal.start, from: n.soonest }); continue; }
    const after = n.next.filter(x => late.has(x)).map(x => late.get(x)), p = pull(cal, n, after, Math.min(...after.map(x => x.start)), Infinity); late.set(id, p); if (!isGiven(n)) room = Math.min(room, roomBefore(clocks, n, p, soon.get(id))); }
  return -(room === Infinity ? goal.start : Math.max(0, room));
}

// `id` starts before `other` is finished. Whatever comes after `id` still needs both.
export const startEarly = (tasks, id, other) => tasks.map(t => t.id === id ? { ...t, needs: t.needs.filter(n => n !== other) } : t.needs.includes(id) && !t.needs.includes(other) ? { ...t, needs: [...t.needs, other] } : t);

export function waysToFinishSooner(project, now = today(), limit = 5) {
  const base = planFor(project, now), tasks = project.tasks, goal = base.goal, order = project.order && base.order;      // each change starts from this plan's order, as it will when it's made (state.js)
  if (base.loop || !base.order.length || goal && base.margin === null) return [];
  // The day it finishes, or the room before the big day, as one number: lower is better. (Always the same big day: without a due date, leaving something out
  // could make another event the one that everything leads up to.)
  const score = p => goal ? -p.margin : toNum(p.finishDate || base.from), was = score(base);
  const attempt = ({ change, best, ...option }) => { const what = change(), p = planFor({ ...project, order, ...what }, now, goal?.id), got = p.loop ? Infinity : score(p);
    return got < was ? { ...option, score: got, finishDate: p.finishDate || base.from, margin: p.margin, change: what } : null; };
  const ideas = [], idea = (option, hint, change) => { const best = atBest(base, hint); if (best < was) ideas.push({ ...option, best, change }); };
  const swap = (id, patch) => ({ tasks: tasks.map(t => t.id === id ? { ...t, ...patch } : t) }), by = new Map(tasks.map(t => [t.id, t])), waitsFor = stillWaiting(tasks);
  // What decides the date is the critical path, or whatever has the least room before the big day. (In work days: a wait that could take a Sunday longer is
  // still in the way of Monday's work.) Taking something else off somebody's hands can help, too, so unless the plan is very long, everything is looked at.
  // Only what comes after the big day can't help it.
  const few = base.order.length <= 60, counts = id => !goal?.after.has(id), decides = id => { if (!counts(id)) return false; if (few) return true;
    const a = base.tasks.get(id); return Math.min(a.lateStart - a.start, a.lateEnd - a.end, goal ? base.net.get(id).room ?? Infinity : Infinity) <= (goal?.room || 0); };
  for (const id of base.order) {
    const t = by.get(id); if (t.kind === 'milestone' || t.kind === 'event' || !decides(id)) continue;
    if (t.priority !== 'must') idea({ kind: 'drop', id, rank: t.priority === 'could' ? 0 : 1 }, { without: id }, () => ({ tasks: withoutTask(tasks, id) }));      // a must stays
    if (t.status === 'doing') continue;
    if (usesPerson(t) && personOf(t)) idea({ kind: 'help', id, rank: 2 }, { helped: id }, () => swap(id, { who: HELPER }));
    // Overlapping makes sense for two pieces of work, not for a wait and the thing it waits for.
    if (usesPerson(t)) for (const other of waitsFor(t)) if (usesPerson(by.get(other)) && t.needs.includes(other) && decides(other))
      idea({ kind: 'overlap', id, other, rank: 2 }, { cut: [id, other] }, () => ({ tasks: startEarly(tasks, id, other) }));
  }
  const coulds = tasks.filter(t => t.priority === 'could' && counts(t.id) && base.tasks.get(t.id).steps), days = project.workdays?.length ? project.workdays : [1, 2, 3, 4, 5], extra = [6, 0].find(d => !days.includes(d));
  const found = [coulds.length > 1 && attempt({ kind: 'coulds', ids: coulds.map(t => t.id), rank: 0, change: () => ({ tasks: coulds.reduce((list, t) => withoutTask(list, t.id), tasks) }) }),
    extra !== undefined && attempt({ kind: 'weekend', day: extra, rank: 2, change: () => ({ workdays: [...days, extra].sort() }) })];
  // The best few of each kind. The most promising go first, and once nothing left could beat them, that's it. In a very long plan it stops sooner.
  const better = (a, b) => a.rank - b.rank || a.score - b.score, most = Math.min(40, Math.max(8, Math.round(2400 / base.order.length)));
  for (const [kind, n] of [['drop', 2], ['help', 1], ['overlap', 1]]) { let good = [];
    for (const x of ideas.filter(o => o.kind === kind).sort((a, b) => a.rank - b.rank || a.best - b.best).slice(0, most)) {
      const last = good[n - 1]; if (last && (last.rank < x.rank || last.score <= x.best)) break;
      const got = attempt(x); if (got) good = [...good, got].sort(better).slice(0, n);
    }
    found.push(...good); }
  // The ones that make the date come first, and among those, the ones that cost the least.
  const late = o => o.margin !== null && o.margin < 0 ? 1 : 0;
  return found.filter(Boolean).sort((a, b) => late(a) - late(b) || better(a, b)).slice(0, limit);
}
export const HELPER = 'Someone else';

// ---------- Baseline: the plan as it was, to compare with ----------

export function takeBaseline(plan, on) {
  const tasks = {};
  for (const [id, p] of plan.tasks) if (p.endDate && !p.hold) tasks[id] = { start: p.startDate, end: p.endDate };
  return { on, finish: plan.finishDate, tasks };
}

// ---------- Words for days and lengths of time ----------

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
// The year is only written when it's more than a year away.
export const day = (iso, year = new Date().getFullYear()) => `${MONTHS[+iso.slice(5, 7) - 1]} ${+iso.slice(8)}${Math.abs(+iso.slice(0, 4) - year) > 1 ? `, ${iso.slice(0, 4)}` : ''}`;

// Names in quotation marks, with the commas (and the `end` of the sentence) inside them: “A,” “B” and 2 more.
export function quoted(names, { most = 3, end = '' } = {}) {
  const many = names.length > most, shown = many ? names.slice(0, most - 1) : names.slice(0, -1), last = many ? `${names.length - most + 1} more${end}` : names.length ? `“${names.at(-1)}${end}”` : '';
  return shown.length ? `${shown.map((n, i) => `“${n}${i < shown.length - 1 ? ',' : ''}”`).join(' ')} and ${last}` : last;
}

const PART = ['', '¼', '½', '¾'];
export function daysText(steps) {
  const s = Math.abs(Math.round(steps)), whole = Math.floor(s / DAY), part = PART[s % DAY];
  const n = whole ? `${whole}${part}` : part || '0';
  return `${n} ${s <= DAY && s > 0 ? 'day' : 'days'}`;
}
