// What the buttons do. Each one changes the project, then says what happened, with a way back.

import { DAY, makePlan, stillWaitingFor, takeBaseline, withoutTask } from './engine.js?v=1';
import { toast, day, count, download, copyText, fileName } from './ui.js?v=1';
import { planAsText, calendarFile } from './read.js?v=1';
import { openNote } from './notes.js?v=1';
import { uid } from './store.js?v=1';
import * as state from './state.js?v=1';

const name = t => `“${t.name}”`;

// Says what was done and whether the finish moved. After a baseline, a moved finish also asks why.
export function tell(r, text) {
  if (!r) return;
  const a = r.before.finishDate, b = r.after.finishDate, moved = a && b && a !== b && !r.after.allDone;
  const why = moved && r.is.baseline && ['Write why', () => openNote(r.is.id, { type: 'change', text: `The finish moved from ${day(a)} to ${day(b)} because ` })];
  toast([text, moved && (b < a ? `The finish moves up to ${day(b)}.` : `The finish moves to ${day(b)}.`)].filter(Boolean).join(' '), why, ['Undo', r.undo]);
}

// Once a task is done: a wait that was behind it starts by itself, and a milestone with nothing left before it is reached.
export function settle(p, now) {
  let tasks = p.tasks; const reached = [], waiting = [];
  for (let again = true; again;) {
    again = false;
    for (const t of tasks) {
      if (t.status !== 'todo' || !t.needs.length || t.kind === 'work' || stillWaitingFor(tasks, t).length || (t.notBefore && t.notBefore > now)) continue;
      if (t.kind === 'milestone') { reached.push(t); tasks = tasks.map(x => x.id === t.id ? { ...x, status: 'done', startedOn: now, doneOn: now } : x); again = true; break; }
      waiting.push(t); tasks = tasks.map(x => x.id === t.id ? { ...x, status: 'doing', startedOn: now } : x);
    }
  }
  return { p: { ...p, tasks }, reached, waiting };
}

const patch = (p, id, change) => ({ ...p, tasks: p.tasks.map(t => t.id === id ? { ...t, ...change } : t) });

export function finishTask(pid, id) {
  const now = state.now(), t = state.project(pid).tasks.find(x => x.id === id); let more = null;
  const r = state.change(pid, p => { more = settle(patch(p, id, { status: 'done', doneOn: now, startedOn: t.startedOn || null }), now); return more.p; });
  if (r.after.allDone) return toast(`${name(t)} is done, and so is the project.`, ['Undo', r.undo]);
  const extra = more.reached.length ? ` Milestone reached: ${more.reached.map(m => m.name).join(', ')}.` : more.waiting.length ? ` The wait has started: ${more.waiting.map(m => m.name).join(', ')}.` : '';
  tell(r, `Done: ${t.name}.${extra}`);
}
export function startTask(pid, id) {
  const now = state.now(), p = state.project(pid), t = p.tasks.find(x => x.id === id), early = stillWaitingFor(p.tasks, t);
  const r = state.change(pid, x => patch(x, id, { status: 'doing', startedOn: now }));
  tell(r, early.length ? `Started: ${t.name}, before ${count(early.length, 'task')} it was waiting for.` : `Started: ${t.name}.`);
}
export function deleteTask(pid, id) {
  const t = state.project(pid).tasks.find(x => x.id === id);
  tell(state.change(pid, p => ({ ...p, tasks: withoutTask(p.tasks, id) })), `Deleted ${name(t)}.`);
}
export function saveBaseline(pid) {
  const now = state.now(), r = state.change(pid, p => ({ ...p, baseline: takeBaseline(makePlan(p, { now }), now) }));
  toast(`Saved. This plan finishes ${day(r.is.baseline.finish)}, and you’ll see it as thin grey lines from now on.`, ['Undo', r.undo]);
}
// Ties loose ends to a milestone at the end. Makes one if there isn't any.
export function tieEnds(pid, looseIds, lastId) {
  const r = state.change(pid, p => {
    if (lastId) return { ...p, tasks: p.tasks.map(t => t.id === lastId ? { ...t, needs: [...new Set([...t.needs, ...looseIds])] } : t) };
    const active = p.tasks.filter(t => t.status !== 'done' && t.status !== 'hold'), waited = new Set(active.flatMap(t => stillWaitingFor(p.tasks, t)));
    return { ...p, tasks: [...p.tasks, { id: uid('t'), name: `${p.name} is finished`, kind: 'milestone', status: 'todo', needs: active.filter(t => !waited.has(t.id)).map(t => t.id) }] };
  });
  tell(r, lastId ? 'Linked.' : 'Added a milestone at the end, and tied every loose end to it.');
}

export async function copyPlan(pid) {
  const p = state.project(pid), now = state.now(), ok = await copyText(planAsText(p, makePlan(p, { now }), now));
  toast(ok ? 'Copied. Paste it into a message or an email.' : 'This browser wouldn’t copy it.');
}
export function saveCalendar(pid) {
  const p = state.project(pid), plan = makePlan(p, { now: state.now() });
  download(fileName(p.name, '.ics'), calendarFile(p, plan), 'text/calendar');
  toast('Saved a calendar file. Open it in your calendar app.');
}
export const spareDays = steps => Math.floor(steps / DAY);
