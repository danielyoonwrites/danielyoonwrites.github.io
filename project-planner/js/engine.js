// The scheduling engine: every date in the app is worked out here, by plain arithmetic.
// No AI and no page code in this file, so it can be tested on its own (tests/engine-test.mjs).
//
// Words used here:
//   step      a quarter of a work day. A 1-day task is 4 steps. Whole numbers only, so nothing drifts.
//   needs     the tasks that must finish before this one can start ("finish-to-start" links)
//   levelled  one person never has two tasks at the same time
//   float     how long a task can wait before the finish moves, if its person does something else first
//   critical  no float at all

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

// What a task is still waiting for. A finished task holds nothing up; a task on hold passes its own needs along.
export function stillWaitingFor(tasks, task) {
  const by = new Map(tasks.map(t => [t.id, t])), out = new Set(), seen = new Set();
  const walk = list => { for (const id of list || []) {
    if (seen.has(id)) continue;
    seen.add(id);
    const t = by.get(id);
    if (!t || t.status === 'done') continue;
    if (t.status === 'hold') walk(t.needs); else out.add(id);
  } };
  walk(task.needs);
  return [...out];
}

// Take a task out. Whatever waited for it now waits for whatever it waited for.
export function withoutTask(tasks, id) {
  const gone = tasks.find(t => t.id === id);
  return tasks.filter(t => t.id !== id).map(t => (t.needs || []).includes(id)
    ? { ...t, needs: [...new Set([...t.needs.filter(n => n !== id), ...(gone?.needs || [])])] } : t);
}

// ---------- The plan ----------

const stepsOf = t => t.kind === 'milestone' ? 0 : Math.max(1, Math.round((Number(t.days) > 0 ? Number(t.days) : 1) * DAY));
const usesPerson = t => (t.kind || 'work') === 'work';
export const personOf = t => (t.who || '').trim();

// The date a task ends on. Ending exactly at the end of a day counts as that day, not the next one.
const endDate = (cal, end) => cal.dateOf(Math.max(0, Math.ceil(end / DAY) - 1));

// options: now (a date), sprintWeeks (tasks then can't run across the end of a sprint), order ('list' keeps the list's order)
export function makePlan(project, options = {}) {
  const now = options.now || today();
  const from = project.start && project.start > now ? project.start : now;
  const all = project.tasks || [];
  const loop = findLoop(all);
  if (loop) return { loop, tasks: new Map(), order: [], from };

  const cal = makeCalendar(project, from);
  const active = all.filter(t => t.status !== 'done' && t.status !== 'hold');

  const node = new Map();
  for (const t of active) {
    let steps = stepsOf(t), earliest = 0;
    if (t.status === 'doing' && t.kind !== 'milestone') {
      const spent = t.startedOn ? workDaysBetween(project, t.startedOn, from) * DAY : 0;
      steps = Math.max(1, steps - spent);
    } else if (t.notBefore) earliest = cal.indexOf(t.notBefore) * DAY;
    node.set(t.id, { id: t.id, task: t, steps, earliest, needs: t.status === 'doing' ? [] : stillWaitingFor(all, t), next: [] });
  }
  for (const n of node.values()) for (const p of n.needs) node.get(p).next.push(n.id);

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
    n.lf = Math.min(shortest, ...n.next.map(s => node.get(s).ls)); n.ls = n.lf - n.steps; }
  const tail = new Map();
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
  };
  const layOut = rule => {
    const place = new Map(), busy = new Map();
    const open = new Map([...node.values()].map(n => [n.id, n.needs.length]));
    const ready = [...node.values()].filter(n => !n.needs.length);
    const pick = (a, b) => (b.task.status === 'doing') - (a.task.status === 'doing')
      || (a.task.status === 'doing' ? (a.task.startedOn || '').localeCompare(b.task.startedOn || '') : 0)
      || rule(a) - rule(b) || listPlace.get(a.id) - listPlace.get(b.id);
    let finish = 0;
    while (ready.length) {
      ready.sort(pick);
      const n = ready.shift();
      let start = Math.max(n.earliest, 0, ...n.needs.map(p => place.get(p).end));
      const who = usesPerson(n.task) ? personOf(n.task) : '';
      const mine = who ? (busy.get(who) || busy.set(who, []).get(who)) : [];
      for (let moved = true; moved;) {
        moved = false;
        for (const [a, b] of mine) if (start < b && start + n.steps > a) { start = b; moved = true; }
        if (sprints && n.steps) { const fit = sprints.fit(start, n.steps); if (fit !== start) { start = fit; moved = true; } }
      }
      const end = start + n.steps;
      if (who && n.steps) { mine.push([start, end]); mine.sort((x, y) => x[0] - y[0]); }
      place.set(n.id, { start, end }); finish = Math.max(finish, end);
      for (const s of n.next) { open.set(s, open.get(s) - 1); if (!open.get(s)) ready.push(node.get(s)); }
    }
    return { place, finish };
  };
  // The same plan with everything pushed as late as it will go, without moving the finish ("right justified").
  // Goes from the last task to the first: each one moves right until it meets what waits for it, or its person's next task.
  const pushLate = ({ place, finish }) => {
    const late = new Map(), busy = new Map();
    const lastFirst = [...node.values()].sort((a, b) => place.get(b.id).end - place.get(a.id).end
      || place.get(b.id).start - place.get(a.id).start || sorted.indexOf(b.id) - sorted.indexOf(a.id));
    for (const n of lastFirst) {
      let end = Math.min(finish, ...n.next.map(s => late.get(s).start));
      const who = usesPerson(n.task) ? personOf(n.task) : '';
      if (who && n.steps) {
        const mine = busy.get(who) || busy.set(who, []).get(who);
        for (let moved = true; moved;) { moved = false; for (const [a, b] of mine) if (end - n.steps < b && end > a) { end = a; moved = true; } }
        mine.push([end - n.steps, end]);
      }
      late.set(n.id, { start: end - n.steps, end });
    }
    return late;
  };
  let best = null;
  const keep = tryOut => { if (!best || tryOut.finish < best.finish) best = tryOut; };      // on a tie, the person's own order wins
  for (const name of options.order === 'list' ? ['list'] : ['list', 'lateStart', 'lateFinish', 'longestTail']) {
    const first = layOut(rules[name]);
    keep(first);
    // Second try: whatever could least afford to wait goes first. This often finds a shorter plan.
    if (!sprints && options.order !== 'list') { const late = pushLate(first); keep(layOut(n => late.get(n.id).start)); }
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
    || best.place.get(a).end - best.place.get(b).end || sorted.indexOf(a) - sorted.indexOf(b));
  const latest = pushLate(best);

  const out = new Map();
  for (const t of all) {
    if (t.status === 'done') { out.set(t.id, { done: true, startDate: t.startedOn || t.doneOn || null, endDate: t.doneOn || null }); continue; }
    if (t.status === 'hold') { out.set(t.id, { hold: true }); continue; }
    const n = node.get(t.id), p = best.place.get(t.id), float = latest.get(t.id).end - p.end;
    const holds = after.get(t.id).filter(x => best.place.get(x.id).start === p.end && latest.get(x.id).start === latest.get(t.id).end);
    out.set(t.id, {
      start: p.start, end: p.end, lateStart: latest.get(t.id).start, lateEnd: latest.get(t.id).end, steps: n.steps, float, critical: float === 0,
      startDate: t.status === 'doing' && t.startedOn ? t.startedOn
        : t.kind === 'milestone' && p.start > 0 ? endDate(cal, p.start) : cal.dateOf(Math.floor(p.start / DAY)),
      endDate: endDate(cal, p.end),
      latestEndDate: endDate(cal, latest.get(t.id).end),
      holds,                                       // what this task is holding up, if it's critical
      textbook: { start: n.es, end: n.ef, float: n.ls - n.es, critical: n.ls === n.es },
      late: t.target ? endDate(cal, p.end) > t.target : false,
    });
  }

  const order = [...byStart];
  const lastDone = all.filter(t => t.status === 'done' && t.doneOn).map(t => t.doneOn).sort().pop() || null;
  const finishDate = active.length ? endDate(cal, best.finish) : lastDone;
  const dueSteps = project.due ? cal.indexOf(addDays(project.due, 1)) * DAY : null;
  const margin = project.due == null ? null
    : active.length ? (project.due < from ? -(workDaysBetween(project, addDays(project.due, 1), from) * DAY + best.finish) : dueSteps - best.finish)
      : lastDone && lastDone > project.due ? -workDaysBetween(project, project.due, lastDone) * DAY : 0;
  return {
    from, cal, tasks: out, order, loop: null,
    finish: best.finish, finishDate, workSteps: [...node.values()].reduce((s, n) => s + n.steps, 0),
    shortest,                                      // the textbook critical path: the least time it could take with any amount of help
    margin,                                        // steps between the finish and the due date; below 0 is late
    allDone: all.length > 0 && !active.length && all.some(t => t.status === 'done'),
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
    list(finish) { const out = []; for (let i = 0; i === 0 || get(i).begin < finish; i++) out.push(get(i)); return out; },
  };
}

// ---------- Scrum: what goes in each sprint ----------

export function sprintPlan(project, { now, weeks = 2 } = {}) {
  const plan = makePlan(project, { now, sprintWeeks: weeks });
  if (plan.loop) return { loop: plan.loop, sprints: [] };
  const people = peopleOf(project);
  const longest = Math.max(...plan.sprints.map(s => s.end - s.begin), weeks * (project.workdays?.length || 5) * DAY);
  const sprints = plan.sprints.map(s => {
    const items = plan.order.filter(id => { const p = plan.tasks.get(id); return p.steps === 0
      ? (p.end > s.begin || s.n === 0) && p.end <= s.end : p.start >= s.begin && p.start < s.end; });
    const load = new Map(people.map(w => [w, 0]));
    for (const id of items) { const t = project.tasks.find(x => x.id === id), who = personOf(t); if (usesPerson(t) && load.has(who)) load.set(who, load.get(who) + plan.tasks.get(id).steps); }
    return { ...s, items, load, capacity: s.end - s.begin, afterDue: !!project.due && items.length > 0 && items.some(id => plan.tasks.get(id).endDate > project.due) };
  });
  const tooBig = plan.order.filter(id => plan.tasks.get(id).steps > longest);
  return { plan, sprints, tooBig, late: project.due ? plan.order.filter(id => plan.tasks.get(id).endDate > project.due) : [] };
}

export const peopleOf = project => [...new Set((project.tasks || []).filter(t => usesPerson(t) && t.status !== 'done' && t.status !== 'hold').map(personOf).filter(Boolean))];

// ---------- Kanban: the four numbers the Kanban Guide asks for ----------

const ageInDays = (a, b) => toNum(b) - toNum(a) + 1;                    // counts both the first and the last day
export function flow(project, now = today()) {
  const tasks = (project.tasks || []).filter(t => t.kind !== 'milestone');
  const doing = tasks.filter(t => t.status === 'doing').map(t => ({ id: t.id, age: ageInDays(t.startedOn || now, now) })).sort((a, b) => b.age - a.age);
  const finished = tasks.filter(t => t.status === 'done' && t.startedOn && t.doneOn).map(t => ({ id: t.id, days: Math.max(1, ageInDays(t.startedOn, t.doneOn)), doneOn: t.doneOn }));
  const sorted = finished.map(f => f.days).sort((a, b) => a - b);
  const at = share => sorted.length ? sorted[Math.min(sorted.length - 1, Math.ceil(share * sorted.length) - 1)] : null;
  const since = addDays(now, -27);
  const left = tasks.filter(t => t.status !== 'done' && t.status !== 'hold');
  return {
    wip: doing.length, doing, finished,
    typical: at(0.5), expectation: at(0.85),
    lastWeek: finished.filter(f => f.doneOn > addDays(now, -7) && f.doneOn <= now).length,
    lastFourWeeks: finished.filter(f => f.doneOn >= since && f.doneOn <= now).length,
    ready: left.filter(t => t.status !== 'doing' && !stillWaitingFor(project.tasks, t).length).map(t => t.id),
    left: left.length,
  };
}

// ---------- What if? Ways to finish sooner, each one tried out for real ----------

export function waysToFinishSooner(project, now = today(), limit = 5) {
  const base = makePlan(project, { now });
  if (base.loop || !base.order.length) return [];
  const out = [];
  const attempt = (option, change) => {
    const p = makePlan({ ...project, ...change }, { now });
    if (p.loop) return;
    const finishDate = p.finishDate || base.from;
    if (finishDate < base.finishDate) out.push({ ...option, finishDate, change });
  };
  const tasks = project.tasks;
  const swap = (id, patch) => tasks.map(t => t.id === id ? { ...t, ...patch } : t);
  const coulds = tasks.filter(t => t.priority === 'could' && base.tasks.get(t.id) && !base.tasks.get(t.id).done && !base.tasks.get(t.id).hold);
  if (coulds.length > 1) attempt({ kind: 'coulds', ids: coulds.map(t => t.id), rank: 0 }, { tasks: coulds.reduce((list, t) => withoutTask(list, t.id), tasks) });
  for (const id of base.order) {
    const t = tasks.find(x => x.id === id);
    if (t.kind === 'milestone' || !base.tasks.get(id).critical) continue;
    if (t.priority === 'could' || t.priority === 'should') attempt({ kind: 'drop', id, rank: t.priority === 'could' ? 0 : 1 }, { tasks: withoutTask(tasks, id) });   // a must stays
    if (t.status === 'doing') continue;
    if (usesPerson(t) && personOf(t)) attempt({ kind: 'help', id, rank: 2 }, { tasks: swap(id, { who: HELPER }) });
    // Overlapping makes sense for two pieces of work, not for a wait and the thing it waits for.
    for (const other of stillWaitingFor(tasks, t)) if (usesPerson(t) && usesPerson(tasks.find(x => x.id === other)) && (t.needs || []).includes(other) && base.tasks.get(other)?.critical)
      attempt({ kind: 'overlap', id, other, rank: 2 }, { tasks: swap(id, { needs: t.needs.filter(n => n !== other) }) });
  }
  const days = project.workdays?.length ? project.workdays : [1, 2, 3, 4, 5];
  const extra = [6, 0].find(d => !days.includes(d));
  if (extra !== undefined) attempt({ kind: 'weekend', day: extra, rank: 2 }, { workdays: [...days, extra].sort() });
  const best = (kind, n) => out.filter(o => o.kind === kind).sort((a, b) => a.rank - b.rank || a.finishDate.localeCompare(b.finishDate)).slice(0, n);
  // The ones that make the date come first, and among those, the ones that cost the least.
  const late = o => project.due && o.finishDate > project.due ? 1 : 0;
  return [...best('coulds', 1), ...best('drop', 2), ...best('help', 1), ...best('overlap', 1), ...best('weekend', 1)]
    .sort((a, b) => late(a) - late(b) || a.rank - b.rank || a.finishDate.localeCompare(b.finishDate)).slice(0, limit);
}
export const HELPER = 'Someone else';

// ---------- Baseline: the plan as it was, to compare with ----------

export function takeBaseline(plan, on) {
  const tasks = {};
  for (const [id, p] of plan.tasks) if (p.endDate && !p.hold) tasks[id] = { start: p.startDate, end: p.endDate };
  return { on, finish: plan.finishDate, tasks };
}

// ---------- Words for lengths of time ----------

const PART = ['', '¼', '½', '¾'];
export function daysText(steps) {
  const s = Math.abs(Math.round(steps)), whole = Math.floor(s / DAY), part = PART[s % DAY];
  const n = whole ? `${whole}${part}` : part || '0';
  return `${n} ${s <= DAY && s > 0 ? 'day' : 'days'}`;
}
