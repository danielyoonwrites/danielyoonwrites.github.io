// What the buttons do. Each one changes the project, then says what happened, with a way back.

import { planFor, isSet, lastDayOf, settle, onHold, quoted, takeBaseline, withoutTask } from './engine.js?v=10';
import { toast, closeAll, day, count, moved, download, copyText, fileName } from './ui.js?v=10';
import { planAsText, calendarFile } from './read.js?v=10';
import { openNote } from './notes.js?v=10';
import { openTask } from './tasks.js?v=10';
import { openWork } from './work.js?v=10';
import { uid, MOST_TASKS } from './store.js?v=10';
import * as state from './state.js?v=10';

const name = t => `“${t.name}”`;

// Says what was done and whether the finish moved. After a baseline, a moved finish also asks why. `ask` is a button that's more useful than that.
export function tell(r, text, ask) {
  if (!r) return;
  // With an event ahead, its day stays, and it's the room before it that changes.
  const was = r.before.goal, is = r.after.goal;
  if (was && is && r.after.margin !== null) {
    const m = moved(r.before, r.after), why = r.is.baseline && was.on !== is.on && ['Write why', () => openNote(r.is.id, { type: 'change', text: `${name(r.is.tasks.find(t => t.id === is.id))} moved from ${day(was.on)} to ${day(is.on)} because ` })];
    return toast([text, m.before && `${m.now} now.`].filter(Boolean).join(' '), ask || why, ['Undo', r.undo]);
  }
  const a = r.before.finishDate, b = r.after.finishDate, shifted = a && b && a !== b && !r.after.allDone && !is;
  const why = shifted && r.is.baseline && ['Write why', () => openNote(r.is.id, { type: 'change', text: `The finish moved from ${day(a)} to ${day(b)} because ` })];
  toast([text, shifted && (b < a ? `The finish moves up to ${day(b)}.` : `The finish moves to ${day(b)}.`)].filter(Boolean).join(' '), ask || why, ['Undo', r.undo]);
}

// Is there room for more tasks? If not, it says so, and nothing that was typed is lost.
export function full(p, more = 1) {
  const n = p.tasks.length + more; if (n <= MOST_TASKS) return false;
  toast(`That would make ${n} tasks, and the app can plan ${MOST_TASKS} in one project. Put the rest in another one.`); return true;
}

const patch = (p, id, change) => ({ ...p, tasks: p.tasks.map(t => t.id === id ? { ...t, ...change } : t) });

export function finishTask(pid, id) {
  const now = state.now(), t = state.project(pid).tasks.find(x => x.id === id); let more = null;
  const doneOn = isSet(t) && lastDayOf(t) < now ? lastDayOf(t) : now;            // an event was over on its own day, even if it's ticked off later
  // Without a start, nobody knows when it was done. Ticked off after noon, it was probably today's work, so the day is used up. In the morning, it was probably done before.
  const r = state.change(pid, p => { more = settle(patch(p, id, { status: 'done', doneOn, startedOn: t.startedOn || null, thatDay: state.isAfternoon() }), now, id); return more.p; });
  if (r.after.allDone) return toast(`${name(t)} is done, and so is the project.`, ['Undo', r.undo]);
  const extra = more.reached.length ? ` Milestone reached: ${quoted(more.reached.map(m => m.name), { end: '.' })}` : more.waiting.length ? ` The wait has started: ${quoted(more.waiting.map(m => m.name.replace(/^wait:\s*/i, '')), { end: '.' })}` : '';
  // Somebody may tick it off on Monday, though it was finished on Friday. That matters if the plan had it done by then, or if a wait begins with it: that's a whole weekend.
  tell(r, `Done: ${t.name}.${extra}${r.after.paused ? ' Everything left is on hold.' : ''}`, (more.waiting.length > 0 || t.kind === 'work' && r.before.tasks.get(id)?.ranOver) && ['Finished earlier?', () => openTask(pid, id)]);
}
export function startTask(pid, id) {
  const now = state.now(), p = state.project(pid), t = p.tasks.find(x => x.id === id), early = p.tasks.filter(x => t.needs.includes(x.id) && x.status !== 'done');
  const r = state.change(pid, x => patch(x, id, { status: 'doing', startedOn: now })), work = t.kind === 'work' && openWork(pid, id);          // the place to write down what you do
  if (work) return tell({ ...r, undo: () => closeAll(r.undo) }, early.length ? `Started, before ${count(early.length, 'task')} it was waiting for.` : 'Started.');          // the sheet has its name
  tell(r, early.length ? `Started: ${t.name}, before ${count(early.length, 'task')} it was waiting for.` : `Started: ${t.name}.`);
}
// It happens on the due date: the plan now leads up to it.
export function makeEvent(pid, id) {
  const p = state.project(pid), t = p.tasks.find(x => x.id === id);
  tell(state.change(pid, x => patch(x, id, { kind: 'event', on: p.due })), `${name(t)} is an event on ${day(p.due)} now.`);
}
export function deleteTask(pid, id) {
  const t = state.project(pid).tasks.find(x => x.id === id);
  tell(state.change(pid, p => ({ ...p, tasks: withoutTask(p.tasks, id) })), `Deleted ${name(t)}.`);
}
export function saveBaseline(pid) {
  const now = state.now(); if (!planFor(state.project(pid), now).order.length) return toast('Nothing is planned right now, so there’s nothing to save.');
  const r = state.change(pid, p => ({ ...p, baseline: takeBaseline(planFor(p, now), now) }));
  toast(`Saved. This plan finishes ${day(r.is.baseline.finish)}, ${r.is.method === 'waterfall' ? 'and you’ll see it as thin grey lines from now on.' : 'and if that moves, you’ll see both dates at the top.'}`, ['Undo', r.undo]);
}
// Ties loose ends to a milestone at the end. Makes one if there isn't any.
export function tieEnds(pid, looseIds, lastId) {
  if (!lastId && full(state.project(pid))) return;
  const r = state.change(pid, p => {
    if (lastId) return { ...p, tasks: p.tasks.map(t => t.id === lastId ? { ...t, needs: [...new Set([...t.needs, ...looseIds])] } : t) };
    const left = p.tasks.filter(t => t.status !== 'done'), waited = new Set(left.flatMap(t => t.needs)), hold = onHold(p.tasks);
    return { ...p, tasks: [...p.tasks, { id: uid('t'), name: `${p.name} is finished`, kind: 'milestone', status: 'todo', needs: left.filter(t => !waited.has(t.id) && !hold.has(t.id)).map(t => t.id) }] };
  });
  tell(r, lastId ? 'Linked.' : 'Added a milestone at the end, and tied every loose end to it.');
}

export async function copyPlan(pid) {
  const p = state.project(pid), now = state.now(), ok = await copyText(planAsText(p, planFor(p, now), now));
  toast(ok ? 'Copied. Paste it into a message or an email.' : 'This browser wouldn’t copy it.');
}
export function saveCalendar(pid) {
  const p = state.project(pid), plan = planFor(p, state.now());
  download(fileName(p.name, '.ics'), calendarFile(p, plan), 'text/calendar');
  toast('Saved a calendar file. Open it in your calendar app.');
}
