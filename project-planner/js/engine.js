// The scheduling engine: every date in the app is worked out here, by plain arithmetic.
// No AI and no page code in this file, so it can be tested on its own (tests/engine-test.mjs).
//
// Words used here:
//   step      a quarter of a work day. A 1-day task is 4 steps. Whole numbers only, so nothing drifts.
//   needs     the tasks that must finish before this one can start ("finish-to-start" links)
//   levelled  one person never has two tasks at the same time
//   float     how long a task can wait before the finish moves, if its person does something else first
//   critical  no float at all
//   event     something on a set day (a wedding, a class). It stays there, ready or not, even on a weekend
//   goal      the event everything leads up to. The plan is then judged by the room before it, not by its finish date

export const DAY = 4;

// ---------- Dates. Always text like "2026-12-21", so time zones can't move them. ----------

export const toNum = iso => { const [y, m, d] = iso.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5); };
export const toIso = num => new Date(num * 864e5).toISOString().slice(0, 10);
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
  const list = [];
  let next = toNum(from);
  const grow = n => { while (list.length <= n) { const iso = toIso(next++); if (isWork(iso)) list.push(iso); } };
  return {
    isWork,
    dateOf(n) { grow(Math.max(0, n)); return list[Math.max(0, n)]; },
    // How many work days come before this date (so also the number of its own work day).
    indexOf(iso) {
      let n = 0;
      if (iso <= from) return 0;
      grow(0);
      while (list[n] < iso) { n++; grow(n); }
      return n;
    },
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
// What a task is still waiting for. A finished task holds nothing up. One that isn't moving passes its own needs along.
// `stillWaiting` gives the question for many tasks at once, `stillWaitingFor` the answer for one.
export function stillWaiting(tasks, hold = onHold(tasks)) {
  const by = new Map(tasks.map(t => [t.id, t]));
  return task => {
    const out = new Set(), seen = new Set();
    const walk = needs => { for (const id of needs || []) { const t = by.get(id);
      if (!t || t.status === 'done' || seen.has(id)) continue; seen.add(id);
      if (hold.has(id)) walk(t.needs); else out.add(id); } };
    walk(task.needs); return [...out];
  };
}
export const stillWaitingFor = (tasks, task, hold) => stillWaiting(tasks, hold)(task);

// Take a task out. Whatever waited for it now waits for whatever it waited for.
export function withoutTask(tasks, id) {
  const gone = tasks.find(t => t.id === id);
  return tasks.filter(t => t.id !== id).map(t => (t.needs || []).includes(id)
    ? { ...t, needs: [...new Set([...t.needs.filter(n => n !== id), ...(gone?.needs || [])])] } : t);
}

// Once the task `id` is done: a wait that was behind it starts by itself, and a milestone with nothing left before it is reached.
// Something on hold isn't done, so what waits for it stays where it is.
export function settle(p, now, id) {
  let tasks = p.tasks; const reached = [], waiting = [], done = new Set([id]);
  const next = t => ['wait', 'milestone'].includes(t.kind) && t.status === 'todo' && !(t.notBefore && t.notBefore > now) && t.needs.some(n => done.has(n))
    && t.needs.every(n => (tasks.find(x => x.id === n)?.status ?? 'done') === 'done');
  for (let t; (t = tasks.find(next));) {
    const milestone = t.kind === 'milestone';
    (milestone ? reached : waiting).push(t); if (milestone) done.add(t.id);
    tasks = tasks.map(x => x.id !== t.id ? x : milestone ? { ...x, status: 'done', startedOn: now, doneOn: now } : { ...x, status: 'doing', startedOn: now });
  }
  return { p: { ...p, tasks }, reached, waiting };
}

// The other way around: `id` isn't done after all. So no milestone behind it is reached, and a wait behind it hasn't begun.
export function reopen(tasks, id) {
  const back = new Set([id]), undone = t => !back.has(t.id) && (t.kind === 'milestone' && t.status === 'done' || t.kind === 'wait' && t.status === 'doing') && t.needs.some(n => back.has(n));
  for (let t; (t = tasks.find(undone));) back.add(t.id);
  return tasks.map(t => t.id !== id && back.has(t.id) ? { ...t, status: 'todo', startedOn: null, doneOn: null } : t);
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

// The event everything leads up to: the one on the due date, or, without a due date, one that every other task comes before or after.
// `node` is the plan being made. Returns { id, after }: what only happens once the event is over (like cleaning up).
function findGoal(project, node) {
  const events = [...node.values()].filter(n => n.fixed), next = id => node.get(id).next, needs = id => node.get(id).needs;
  const fits = events.filter(n => project.due ? isOn(n.task, project.due)
    : reach([n.id], needs).size + reach([n.id], next).size === node.size - 1);
  const goal = fits.find(n => { const before = reach([n.id], needs); return !fits.some(m => before.has(m.id)); });
  return goal ? { id: goal.id, after: reach([goal.id], next) } : null;
}

// An event on a day off moves to the same day of a later week: a Saturday wedding doesn't become a Wednesday one.
const sameKindOfDay = (cal, was, first) => { let d = first; if (!cal.isWork(was)) while (weekday(d) !== weekday(was)) d = addDays(d, 1); return d; };

// The date a task ends on. Ending exactly at the end of a day counts as that day, not the next one.
const endDate = (cal, end) => cal.dateOf(Math.max(0, Math.ceil(end / DAY) - 1));

// The plan the way a person sees it: in Scrum and Hybrid it's cut into sprints. Every screen asks here, so they all give the same dates.
export const inSprints = project => project.method === 'scrum' || project.method === 'hybrid';
export const planFor = (project, now = today()) => makePlan(project, { now, sprintWeeks: inSprints(project) ? project.sprintWeeks || 2 : 0 });

// options: now (a date), sprintWeeks (tasks then can't run across the end of a sprint), order ('list' keeps the list's order)
export function makePlan(project, options = {}) {
  const now = options.now || today();
  const from = project.start && project.start > now ? project.start : now;
  const all = project.tasks || [];
  const loop = findLoop(all);
  if (loop) return { loop, tasks: new Map(), order: [], from };

  const cal = makeCalendar(project, from);
  const hold = onHold(all), active = all.filter(t => t.status !== 'done' && !hold.has(t.id)), waitsFor = stillWaiting(all, hold);

  const node = new Map();
  for (const t of active) {
    let steps = stepsOf(t), earliest = 0; const fixed = isSet(t);
    if (fixed) {
      const first = cal.indexOf(t.on), after = cal.indexOf(addDays(lastDayOf(t), 1));        // the work days it takes up: none, on a weekend
      earliest = first * DAY; steps = after === first ? 0 : t.days < 1 && t.days > 0 ? Math.max(1, Math.round(t.days * DAY)) : (after - first) * DAY;
    } else if (t.status === 'doing' && t.kind !== 'milestone') {
      const spent = t.startedOn ? workDaysBetween(project, t.startedOn, from) * DAY : 0;
      steps = Math.max(1, steps - spent);
    } else if (t.notBefore) earliest = cal.indexOf(t.notBefore) * DAY;
    node.set(t.id, { id: t.id, task: t, steps, earliest, fixed, needs: t.status === 'doing' ? [] : waitsFor(t), next: [] });
  }
  for (const n of node.values()) for (const p of n.needs) node.get(p).next.push(n.id);

  // Before the big day, everything has to be ready, linked or not. Only what comes after it, or has a later day of its own, can wait.
  const goal = findGoal(project, node);
  if (goal) {
    const g = node.get(goal.id), before = reach([g.id], id => node.get(id).needs);
    const later = [...node.values()].filter(n => n !== g && !before.has(n.id) && (n.fixed ? n.task.on >= g.task.on : n.earliest > 0 && n.earliest >= g.earliest)).map(n => n.id);
    for (const id of [...later, ...reach(later, id => node.get(id).next)]) if (!before.has(id) && id !== g.id) goal.after.add(id);
    for (const n of node.values()) if (n !== g && !goal.after.has(n.id) && !g.needs.includes(n.id)) { g.needs.push(n.id); n.next.push(g.id); }
  }

  // Put the tasks in an order where everything comes after what it needs.
  const sorted = [], waiting = new Map([...node.values()].map(n => [n.id, n.needs.length]));
  const queue = active.filter(t => !waiting.get(t.id)).map(t => t.id);
  while (queue.length) { const id = queue.shift(); sorted.push(id);
    for (const s of node.get(id).next) { waiting.set(s, waiting.get(s) - 1); if (!waiting.get(s)) queue.push(s); } }

  // 1. The textbook critical path method: forward pass, then backward pass, as if any number of people could help.
  let shortest = 0;
  for (const id of sorted) { const n = node.get(id);
    n.es = Math.max(n.earliest, 0, ...n.needs.map(p => node.get(p).ef)); n.ef = n.es + n.steps; shortest = Math.max(shortest, n.ef); }
  for (const id of [...sorted].reverse()) { const n = node.get(id);
    n.lf = n.fixed ? n.ef : Math.min(shortest, ...n.next.map(s => node.get(s).ls)); n.ls = n.lf - n.steps; }
  const nth = new Map(sorted.map((id, i) => [id, i])), tail = new Map();
  for (const id of [...sorted].reverse()) { const n = node.get(id); tail.set(id, n.steps + Math.max(0, ...n.next.map(s => tail.get(s)))); }

  // Sprints: the step where each one ends.
  const sprints = options.sprintWeeks ? sprintWindows(project, cal, from, options.sprintWeeks) : null;

  // 2. Lay the tasks out so that nobody has two at once.
  const listPlace = new Map(all.map((t, i) => [t.id, i]));
  const rules = {
    list: () => 0,
    lateStart: n => n.ls,
    lateFinish: n => n.lf,
    longestTail: n => -tail.get(n.id),
    biggest: n => -n.steps,                        // for sprints: like packing a box, the big things first
  };
  // Each person's busy stretches, in order. Work that touches becomes one stretch, so there's little to look through.
  const book = (mine, k, start, end) => { const before = k && mine[k - 1][1] === start, after = k < mine.length && mine[k][0] === end;
    if (before && after) { mine[k - 1][1] = mine[k][1]; mine.splice(k, 1); } else if (before) mine[k - 1][1] = end; else if (after) mine[k][0] = start; else mine.splice(k, 0, [start, end]); };
  const layOut = rule => {
    const place = new Map(), busy = new Map();
    const open = new Map([...node.values()].map(n => [n.id, n.needs.length]));
    const ready = [...node.values()].filter(n => !n.needs.length);
    const pick = (a, b) => (b.task.status === 'doing') - (a.task.status === 'doing')
      || (a.task.status === 'doing' ? (a.task.startedOn || '').localeCompare(b.task.startedOn || '') : 0)
      || rule(a) - rule(b) || listPlace.get(a.id) - listPlace.get(b.id);
    let finish = 0;
    while (ready.length) {
      let first = 0; for (let i = 1; i < ready.length; i++) if (pick(ready[i], ready[first]) < 0) first = i;
      const [n] = ready.splice(first, 1);
      let start = Math.max(n.earliest, 0, ...n.needs.map(p => place.get(p).end));
      const who = usesPerson(n.task) ? personOf(n.task) : '', mine = who ? busy.get(who) || busy.set(who, []).get(who) : [];
      let k = mine.length; while (k && mine[k - 1][1] > start) k--;                    // the first busy stretch that isn't over by then
      for (;;) {
        while (k < mine.length && mine[k][0] < start + n.steps) start = mine[k++][1];
        const fit = sprints && n.steps && !n.fixed ? sprints.fit(start, n.steps) : start; if (fit === start) break;
        start = fit; while (k < mine.length && mine[k][1] <= start) k++;
      }
      const end = start + n.steps;
      if (who && n.steps) book(mine, k, start, end);
      place.set(n.id, { start, end }); finish = Math.max(finish, end);
      for (const s of n.next) { open.set(s, open.get(s) - 1); if (!open.get(s)) ready.push(node.get(s)); }
    }
    return { place, finish };
  };
  // The same plan with everything pushed as late as it will go, without moving the finish ("right justified").
  // Goes from the last task to the first: each one moves right until it meets what waits for it, its person's next task or the end of a sprint.
  // `only` is the one event whose day counts: the others then move along like any other task.
  const pushLate = ({ place, finish }, only) => {
    const late = new Map(), busy = new Map();
    const lastFirst = [...node.values()].sort((a, b) => place.get(b.id).end - place.get(a.id).end
      || place.get(b.id).start - place.get(a.id).start || nth.get(b.id) - nth.get(a.id));
    for (const n of lastFirst) {
      let end = n.fixed && (!only || n.id === only) ? place.get(n.id).end : Math.min(finish, ...n.next.map(s => late.get(s).start));
      const who = usesPerson(n.task) && n.steps ? personOf(n.task) : '', mine = who ? busy.get(who) || busy.set(who, []).get(who) : [];
      let k = mine.length; while (k && mine[k - 1][0] >= end) k--;                      // how many busy stretches begin before that
      for (;;) {
        while (k && mine[k - 1][1] > end - n.steps) end = mine[--k][0];
        const fit = sprints && n.steps && !n.fixed ? Math.min(end, sprints.fitBack(end, n.steps)) : end; if (fit === end) break;
        end = fit; while (k && mine[k - 1][0] >= end) k--;
      }
      if (who) book(mine, k, end - n.steps, end);
      late.set(n.id, { start: end - n.steps, end });
    }
    return late;
  };
  // Which of two plans is better? First, no event still ahead with its work unfinished; then ready sooner for the big day; then an earlier finish.
  const readyAt = place => Math.max(0, ...node.get(goal.id).needs.map(id => place.get(id).end));
  const events = [...node.values()].filter(n => n.fixed && lastDayOf(n.task) >= now);
  const marks = ({ place, finish }) => [events.reduce((sum, n) => sum + place.get(n.id).start - n.earliest, 0), goal ? readyAt(place) : 0, finish];
  const better = (a, b) => { const x = marks(a), y = marks(b), i = x.findIndex((v, k) => v !== y[k]); return i >= 0 && x[i] < y[i]; };
  let best = null;
  const keep = tryOut => { if (!best || better(tryOut, best)) best = tryOut; };      // on a tie, the person's own order wins
  for (const name of options.order === 'list' ? ['list'] : ['list', 'lateStart', 'lateFinish', 'longestTail', ...(sprints ? ['biggest'] : [])]) {
    const first = layOut(rules[name]);
    keep(first);
    // Second try: whatever could least afford to wait goes first. This often finds a shorter plan.
    if (options.order !== 'list') { const late = pushLate(first); keep(layOut(n => late.get(n.id).start)); }
  }

  // 3. Float and critical path on the real layout: how far each task could move right before the finish has to move.
  // People may do their own tasks in another order, so a small check that can wait isn't "critical" just because it's next.
  const after = new Map([...node.values()].map(n => [n.id, n.next.map(id => ({ id, why: 'needs' }))]));
  const people = new Map();
  for (const n of node.values()) if (usesPerson(n.task) && personOf(n.task)) {
    const who = personOf(n.task); (people.get(who) || people.set(who, []).get(who)).push(n.id); }
  for (const list of people.values()) {
    list.sort((a, b) => best.place.get(a).start - best.place.get(b).start || best.place.get(a).end - best.place.get(b).end);
    for (let i = 0; i + 1 < list.length; i++) if (!after.get(list[i]).some(x => x.id === list[i + 1])) after.get(list[i]).push({ id: list[i + 1], why: 'person' });
  }
  const byStart = [...node.keys()].sort((a, b) => best.place.get(a).start - best.place.get(b).start
    || best.place.get(a).end - best.place.get(b).end || nth.get(a) - nth.get(b));
  const late = pushLate(best);

  // The day each one ends. A milestone can't come before the last day of what it waited for, even if that was a weekend.
  const lastDate = new Map();
  for (const id of byStart) { const n = node.get(id), p = best.place.get(id);
    lastDate.set(id, n.fixed ? lastDayOf(n.task) : n.steps ? endDate(cal, p.end) : latest(endDate(cal, p.end), ...n.needs.map(x => lastDate.get(x)))); }

  const out = new Map();
  for (const t of all) {
    if (t.status === 'done') { out.set(t.id, { done: true, startDate: t.startedOn || t.doneOn || null, endDate: t.doneOn || null }); continue; }
    if (hold.has(t.id)) { out.set(t.id, { hold: true, by: hold.get(t.id) }); continue; }
    const n = node.get(t.id), p = best.place.get(t.id), l = late.get(t.id), float = l.end - p.end, end = lastDate.get(t.id);
    // After the big day, a task only can't slip if it holds up another event.
    const past = !!goal?.after.has(t.id) && !n.fixed && ![...reach([t.id], id => node.get(id).next)].some(id => node.get(id).fixed);
    const holds = after.get(t.id).filter(x => best.place.get(x.id).start === p.end && late.get(x.id).start === l.end);
    out.set(t.id, {
      start: p.start, end: p.end, lateStart: l.start, lateEnd: l.end, steps: n.steps, float, critical: float === 0 && !past, past,
      startDate: n.fixed ? t.on : t.status === 'doing' && t.startedOn ? t.startedOn : t.kind === 'milestone' ? end : cal.dateOf(Math.floor(p.start / DAY)),
      endDate: end,
      latestEndDate: float ? endDate(cal, l.end) : end,
      short: n.fixed && lastDayOf(t) >= now ? p.start - n.earliest : 0,   // how far the work before an event runs past its day
      holds,                                       // what this task is holding up, if it's critical
      textbook: { start: n.es, end: n.ef, float: n.ls - n.es, critical: n.ls === n.es },
      late: t.kind === 'milestone' && !!t.target && end > t.target,
    });
  }

  const order = [...byStart];
  const lastDone = all.filter(t => t.status === 'done' && t.doneOn).map(t => t.doneOn).sort().pop() || null;
  const paused = !active.length && hold.size > 0;      // everything left is on hold: no date to give, and not finished either
  const finishDate = active.length ? latest(endDate(cal, best.finish), ...lastDate.values()) : paused ? null : lastDone;
  const dueSteps = project.due ? cal.indexOf(addDays(project.due, 1)) * DAY : null;
  // With a big day ahead, the room is how long everybody could stand still, starting now, and still be ready for it.
  // Another event on the way there has its own day and its own `short`, so it doesn't count here.
  if (goal) { const g = node.get(goal.id), t = g.task, before = g.needs.filter(id => !node.get(id).fixed), short = out.get(g.id).short;
    const idle = pushLate(best, g.id), room = Math.min(g.earliest, ...before.map(id => idle.get(id).start)), wait = short ? g.needs : before;      // what makes it late can be another event
    const later = reach([g.id], id => all.filter(x => (x.needs || []).includes(id)).map(x => x.id));
    Object.assign(goal, { on: t.on, lastDay: lastDayOf(t), passed: lastDayOf(t) < now, left: before.length, others: g.needs.length - before.length, held: [...hold.keys()].filter(id => !later.has(id)).length, short, room: short ? 0 : room, start: g.earliest,
      readyDate: wait.length ? latest(...wait.map(id => lastDate.get(id))) : null, couldBe: short ? sameKindOfDay(cal, t.on, cal.dateOf(Math.ceil(best.place.get(g.id).start / DAY))) : t.on }); }
  const met = project.due ? all.find(t => t.status === 'done' && isOn(t, project.due))?.id || null : null;
  const spare = met || paused ? null : goal ? (goal.passed ? null : goal.short ? -goal.short : goal.room) : project.due == null ? null
    : active.length ? (project.due < from ? -(workDaysBetween(project, addDays(project.due, 1), from) * DAY + best.finish) : dueSteps - best.finish)
      : lastDone && lastDone > project.due ? -workDaysBetween(project, project.due, lastDone) * DAY : 0;
  // What takes no work can still come after the due date: something on a Saturday, or a milestone nobody has reached. That's late, too.
  const margin = !goal && spare !== null && spare >= 0 && finishDate > project.due ? -Math.max(1, workDaysBetween(project, addDays(project.due, 1), addDays(finishDate, 1))) * DAY : spare;
  return {
    from, cal, tasks: out, order, loop: null,
    finish: best.finish, finishDate, workSteps: [...node.values()].reduce((s, n) => s + n.steps, 0),
    shortest,                                      // the textbook critical path: the least time it could take with any amount of help
    margin,                                        // steps between the finish and the due date, or the room before the big day; below 0 is late
    goal,
    met,                                           // the event on the due date, once it's over: nothing left can be late for it
    allDone: all.length > 0 && !active.length && !paused,
    paused,
    held: hold.size,                               // how many tasks these dates leave out
    net: node,                                     // the tasks and their links, the way the plan saw them
    sprints: sprints ? sprints.list(best.finish) : null,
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
    return { n: i, startDate, endDate: endDay, begin: i === 0 ? 0 : cal.indexOf(startDate) * DAY, end: cal.indexOf(addDays(endDay, 1)) * DAY };
  };
  const get = i => { while (list.length <= i) list.push(make(list.length)); return list[i]; };
  return {
    // The first step, from `start` on, where this much work fits inside one sprint. Work too big for any
    // of the next eight sprints starts at the beginning of one and runs over (the app then says to split it).
    fit(start, steps) {
      let i = 0;
      while (get(i).end <= start) i++;                     // also skips a sprint with no work days in it
      if (start + steps <= get(i).end) return start;
      for (let j = i + 1; j <= i + 8; j++) if (get(j).end - get(j).begin >= steps) return get(j).begin;
      return start === get(i).begin ? start : get(i).end;
    },
    // The same going back: the last place ending by `end` where this much work fits inside one sprint, or, if it's too big
    // for any of them, starts with one.
    fitBack(end, steps) {
      const fits = j => get(j).end - get(j).begin >= steps, tooBig = j => { for (let k = j; k <= j + 8; k++) if (fits(k)) return false; return true; };
      let i = 0;
      while (get(i).end < end) i++;
      for (; i >= 0; i--) {
        const last = Math.min(end, get(i).end);
        if (last - steps >= get(i).begin) return last;
        if (get(i).begin + steps <= end && tooBig(i)) return get(i).begin + steps;
      }
      return end;
    },
    list(finish) { const out = []; for (let i = 0; i === 0 || get(i).begin < finish; i++) out.push(get(i)); return out; },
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
    const items = plan.order.filter(id => { const p = plan.tasks.get(id); return p.steps === 0
      ? (p.end > s.begin || s.n === 0) && p.end <= s.end : p.start >= s.begin && p.start < s.end; });
    const load = new Map(people.map(w => [w, 0]));
    for (const id of items) { const t = project.tasks.find(x => x.id === id), who = personOf(t); if (usesPerson(t) && load.has(who)) load.set(who, load.get(who) + plan.tasks.get(id).steps); }
    return { ...s, items, load, capacity: s.end - s.begin, afterDue: !!project.due && items.some(isLate) };
  });
  const tooBig = plan.order.filter(id => plan.tasks.get(id).steps > longest && !isSet(project.tasks.find(t => t.id === id)));
  return { plan, sprints, tooBig, late: project.due ? plan.order.filter(isLate) : [] };
}

export const peopleOf = project => [...new Set((project.tasks || []).filter(t => usesPerson(t) && t.status !== 'done' && t.status !== 'hold').map(personOf).filter(Boolean))];

// ---------- Kanban: the four numbers the Kanban Guide asks for ----------

const ageInDays = (a, b) => toNum(b) - toNum(a) + 1;                    // counts both the first and the last day
export function flow(project, now = today()) {
  const tasks = (project.tasks || []).filter(t => t.kind !== 'milestone' && t.kind !== 'event');
  const doing = tasks.filter(t => t.status === 'doing').map(t => ({ id: t.id, age: ageInDays(t.startedOn || now, now) })).sort((a, b) => b.age - a.age);
  const finished = tasks.filter(t => t.status === 'done' && t.startedOn && t.doneOn).map(t => ({ id: t.id, days: Math.max(1, ageInDays(t.startedOn, t.doneOn)), doneOn: t.doneOn }));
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

// The soonest a change could make it, worked out without planning it: nothing beats the longest chain of tasks, or all the work
// of the busiest person. Most changes can't help, so only the promising ones are tried for real. Lower is better, as in `score`.
function atBest(plan, { without, helped, cut = [] }) {
  const { net, goal, cal } = plan, ends = new Map(), chain = new Map(), load = new Map(); let ready = 0, work = 0, lastDay = '';
  for (const id of plan.order) { const n = net.get(id), gone = id === without, steps = gone ? 0 : n.steps, needs = id === cut[0] ? n.needs.filter(x => x !== cut[1]) : n.needs;
    ends.set(id, Math.max(0, gone ? 0 : n.earliest, ...needs.map(x => ends.get(x))) + steps); chain.set(id, Math.max(0, ...needs.map(x => chain.get(x))) + (n.fixed ? 0 : steps));
    if (goal && (id === goal.id || goal.after.has(id))) continue;
    ready = Math.max(ready, ends.get(id)); work = Math.max(work, chain.get(id)); if (n.fixed && !gone) lastDay = latest(lastDay, lastDayOf(n.task));
    const who = steps && usesPerson(n.task) && id !== helped && personOf(n.task); if (who) { const l = load.get(who) || load.set(who, { from: Infinity, steps: 0 }).get(who); l.from = Math.min(l.from, n.earliest); l.steps += steps; } }
  for (const l of load.values()) { ready = Math.max(ready, l.from + l.steps); work = Math.max(work, l.steps); }
  return goal ? (ready > goal.start ? ready : work) - goal.start : toNum(latest(endDate(cal, ready), lastDay));
}

// `id` starts before `other` is finished. Whatever comes after `id` still needs both.
export const startEarly = (tasks, id, other) => tasks.map(t => t.id === id ? { ...t, needs: t.needs.filter(n => n !== other) } : t.needs.includes(id) && !t.needs.includes(other) ? { ...t, needs: [...t.needs, other] } : t);

export function waysToFinishSooner(project, now = today(), limit = 5) {
  const base = planFor(project, now), tasks = project.tasks, goal = base.goal;
  if (base.loop || !base.order.length || goal && base.margin === null) return [];
  // The day it finishes, or the room before the big day, as one number: lower is better.
  const score = p => goal ? (p.goal ? -p.margin : Infinity) : toNum(p.finishDate || base.from), was = score(base);
  const attempt = ({ change, best, ...option }) => { const what = change(), p = planFor({ ...project, ...what }, now), got = p.loop ? Infinity : score(p);
    return got < was ? { ...option, score: got, finishDate: p.finishDate || base.from, margin: p.margin, change: what } : null; };
  const ideas = [], idea = (option, hint, change) => { const best = atBest(base, hint); if (best < was) ideas.push({ ...option, best, change }); };
  const swap = (id, patch) => ({ tasks: tasks.map(t => t.id === id ? { ...t, ...patch } : t) }), by = new Map(tasks.map(t => [t.id, t])), waitsFor = stillWaiting(tasks);
  // Only what decides the date: the critical path, or whatever has the least room before the big day.
  const decides = id => base.tasks.get(id)?.float <= (goal?.room || 0) && !goal?.after.has(id);
  for (const id of base.order) {
    const t = by.get(id); if (t.kind === 'milestone' || t.kind === 'event' || !decides(id)) continue;
    if (t.priority !== 'must') idea({ kind: 'drop', id, rank: t.priority === 'could' ? 0 : 1 }, { without: id }, () => ({ tasks: withoutTask(tasks, id) }));      // a must stays
    if (t.status === 'doing') continue;
    if (usesPerson(t) && personOf(t)) idea({ kind: 'help', id, rank: 2 }, { helped: id }, () => swap(id, { who: HELPER }));
    // Overlapping makes sense for two pieces of work, not for a wait and the thing it waits for.
    if (usesPerson(t)) for (const other of waitsFor(t)) if (usesPerson(by.get(other)) && t.needs.includes(other) && decides(other))
      idea({ kind: 'overlap', id, other, rank: 2 }, { cut: [id, other] }, () => ({ tasks: startEarly(tasks, id, other) }));
  }
  const coulds = tasks.filter(t => t.priority === 'could' && base.tasks.get(t.id).steps), days = project.workdays?.length ? project.workdays : [1, 2, 3, 4, 5], extra = [6, 0].find(d => !days.includes(d));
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
