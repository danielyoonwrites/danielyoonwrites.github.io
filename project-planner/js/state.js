// What's open right now, and the one way to change it: change(id, fn). Everything saves by itself.

import { load, save, cleanProject, cleanTask, cleanOrder, typedIn, sameWords, isMine } from './store.js?v=10';
import { exampleProject } from './example.js?v=10';
import { planFor, today } from './engine.js?v=10';
import { toast, hideToast, sheetIsOpen } from './ui.js?v=10';

export const now = () => today();
export const isAfternoon = () => new Date().getHours() >= 12;
let db = load(), example = null, example_got = {}, example_boxes = {}, stale = false, unsaved = false;
let redraw = () => {};
export const onChange = fn => { redraw = () => { stale = false; fn(); }; };

// The browser may refuse to save (it's full, or it doesn't let pages save). Until it does again, everything lives in this open page.
let onTrouble = () => {};
export const onSaving = fn => { onTrouble = fn; };
export const notSaving = () => unsaved;
function keep(next) { const was = unsaved; db = next; unsaved = !save(db); if (unsaved !== was) onTrouble(); }
// Another tab may have saved something since: always start from what's on the disk, unless this page knows more than the disk.
const fresh = () => { const saved = load(); return unsaved || !saved.projects.length && db.projects.length ? db : saved; };
const stamp = p => Math.max(Date.now(), (p?.changed || 0) + 1);           // when a project was changed last, always later than the time before

export const projects = () => db.projects;
export const project = id => id === 'example' ? (example ??= exampleProject(now())) : db.projects.find(p => p.id === id);
export const typed = new Map();              // project → what's in its “Add a task” box, so that drawing the screen again keeps it
export const forgetExample = () => { example = null; example_got = {}; example_boxes = {}; typed.delete('example'); };

// fn gets the project and gives back the changed one. Returns { before, after } plans, to see what the change did, and an undo that says
// whether it worked. Any change puts an older message away: its Undo would take this change back, too.
export function change(id, fn, { quiet } = {}) {
  if (!project(id)) return null;
  hideToast();
  const all = fresh(), was = id !== 'example' && all.projects.find(p => p.id === id) || project(id), next = fn(was), sameTasks = next.tasks === was.tasks;
  // If the plan can't be worked out, that's a mistake in the app, and the change is saved all the same.
  const planOf = p => { try { return planFor(p, now()); } catch (mistake) { return { order: p.order, mistake }; } }, before = planOf(was);
  // The plan goes on in the order somebody saw last, unless another one is better (engine.js). Only looking at it in another way, like in sprints, leaves that as it is.
  let is = cleanProject({ ...next, changed: stamp(was), order: sameTasks ? was.order : before.order });
  const after = planOf(is); if (!sameTasks) is.order = cleanOrder(after.order, is.tasks);
  if (id === 'example') example = is = { ...is, asOf: was.asOf };
  else keep({ ...all, projects: all.projects.map(p => p.id === id ? is : p) });
  if (!quiet) redraw();
  const undo = () => { const here = id === 'example' ? example : fresh().projects.find(p => p.id === id); if (here?.changed === is.changed) { put(was); return true; } toast('It has changed again since, so that can’t be undone.'); return false; };
  if (before.mistake || after.mistake) throw before.mistake || after.mistake;
  return { was, is, before, after, undo };
}
// For what's written about working on one task (work.js). It's saved while somebody types, and it never moves a date, so the plan isn't worked out again
// and nothing on the screen changes. `fn` gets the task and gives back what's new about it. False: the task is gone.
export function write(id, task, fn) {
  const patch = p => ({ ...p, tasks: p.tasks.map(t => t.id === task ? cleanTask({ ...t, ...fn(t) }) : t) });
  if (id === 'example') { example = patch(project(id)); return true; }
  const all = fresh(), was = all.projects.find(p => p.id === id); if (!was?.tasks.some(t => t.id === task)) return false;
  keep({ ...all, projects: all.projects.map(p => p.id === id ? { ...patch(p), changed: stamp(p) } : p) }); return true;
}
export function put(p, { quiet, its, boxes } = {}) {          // `its`: what an AI wrote for it, and `boxes`: what's in its boxes, if that comes back, too
  hideToast();
  if (p.id === 'example') example = p;
  else { const all = fresh(), here = all.projects.find(x => x.id === p.id), is = { ...p, changed: stamp(here || p) }; keep({ ...all, projects: here ? all.projects.map(x => x.id === p.id ? is : x) : [is, ...all.projects], answers: its ? { ...all.answers, [p.id]: its } : all.answers, boxes: boxes ? { ...all.boxes, [p.id]: boxes } : all.boxes }); }
  if (!quiet) redraw();
}
// Deleting a project takes along what an AI wrote for it and what's in its boxes. Gives back an undo that returns it all, even if the AI
// finished in the meantime.
const bin = new Map();                       // project → what an AI wrote for it, once it's deleted
export function remove(id) {
  hideToast(); const all = fresh(), was = all.projects.find(p => p.id === id) || project(id), boxes = all.boxes[id]; bin.set(id, all.answers[id] || null);
  keep({ ...all, projects: all.projects.filter(p => p.id !== id), answers: without(all.answers, id), boxes: without(all.boxes, id) });
  return () => { const its = bin.get(id); bin.delete(id); put(was, { its, boxes }); };          // in one go: between two, another tab could put its own draft in, and lose it
}

export const got = id => id === 'example' ? example_got : db.got;
export function putAway(id, tip) { if (id === 'example') example_got = { ...example_got, [tip]: 1 }; else { const all = fresh(); keep({ ...all, got: { ...all.got, [tip]: 1 } }); } }

export const readLessons = () => db.read;
export function markRead(id) { if (!db.read[id]) { const all = fresh(); keep({ ...all, read: { ...all.read, [id]: 1 } }); } }
export const practice = () => db.practice;
export function setPractice(id, value) { const all = fresh(); keep({ ...all, practice: { ...all.practice, [id]: value } }); }

// The project that's still being typed in. Once it's made or gone, so is what an AI wrote for it.
export const draft = () => db.draft;
export function setDraft(value) { const all = fresh(), was = all.draft?.id; keep({ ...all, draft: value, answers: was && was !== value?.id ? without(all.answers, was) : all.answers }); }

// What's typed or pasted into a project's boxes and not used yet: { list, answer }. The one that's still being typed in keeps its own (home.js).
export const box = (key, which) => (key === 'example' ? example_boxes : db.draft?.id === key ? db.draft : db.boxes[key])?.[which] || '';
export function setBox(key, change) {
  if (key === 'example') { example_boxes = { ...example_boxes, ...change }; return; }
  const all = fresh(); if (all.projects.some(p => p.id === key)) keep({ ...all, boxes: { ...all.boxes, [key]: { ...all.boxes[key], ...change } } });          // empty ones go when it's loaded (store.js)
}

// What an AI wrote for a project and nobody has used yet. The key is the project's id; the one that's still being typed in has one, too.
const without = (all, key) => { const { [key]: gone, ...rest } = all; return rest; };
export const answer = key => db.answers[key] || null;
export function setAnswer(key, value) {
  const all = fresh();
  if (all.draft?.id === key || all.projects.some(p => p.id === key)) keep({ ...all, answers: { ...without(all.answers, key), ...(value ? { [key]: value } : {}) } });
  else if (bin.has(key)) bin.set(key, value); else if (value) homeless.set(key, value); else homeless.delete(key);
}
// One that was written here while its project was deleted in another tab. If that's undone over there, the project gets its draft.
const homeless = new Map();
const bringHome = () => { for (const [key, a] of [...homeless]) if (db.projects.some(p => p.id === key)) { homeless.delete(key); if ((answer(key) || a).on === a.on) setAnswer(key, a); } };

export const everything = () => db;
// Takes these projects from a backup file (compare() in store.js says which ones differ), along with the tips that were read and the practice. What the
// file has in their boxes, and what an AI wrote for them, comes back wherever there's nothing here. So does the project that was still being typed in.
// If another one is being typed in here, that one stays. `kept` are the projects that somebody wants as they are here.
// Gives back an undo, `begun`: 'back' or 'waits', and `boxes`: the projects that got nothing else back.
export function bringBack(saved, projects, kept = []) {
  const all = fresh(), here = new Map(all.projects.map(p => [p.id, p])), taken = new Map(projects.map(p => [p.id, p])), practice = { ...all.practice };
  for (const [id, x] of Object.entries(saved.practice)) if (!practice[id] || x.due > practice[id].due) practice[id] = x;
  const swap = p => { const x = taken.get(p.id); return !x ? p : { ...x, changed: x.changed > p.changed ? x.changed : stamp(p) }; };          // an older one that was picked on purpose counts as changed today
  const begun = !typedIn(saved.draft) || sameWords(saved.draft, all.draft) ? '' : typedIn(all.draft) ? 'waits' : 'back', draft = begun === 'back' ? saved.draft : all.draft;
  const open = id => (taken.has(id) || here.has(id) || draft?.id === id) && !kept.some(p => p.id === id), came = which => Object.keys(saved[which]).filter(id => open(id) && !all[which][id]);
  const boxes = came('boxes'), answers = came('answers'), some = (from, ids) => Object.fromEntries(ids.map(id => [id, from[id]]));
  hideToast(); keep({ ...all, projects: [...projects.filter(p => !here.has(p.id)), ...all.projects.map(swap)], practice, read: { ...all.read, ...saved.read }, draft, boxes: { ...all.boxes, ...some(saved.boxes, boxes) }, answers: { ...all.answers, ...some(saved.answers, answers) } }); redraw();
  const but = (now, ids) => some(now, Object.keys(now).filter(id => !ids.includes(id)));
  const undo = () => { const now_ = fresh(); keep({ ...now_, projects: now_.projects.filter(p => !taken.has(p.id) || here.has(p.id)).map(p => taken.has(p.id) ? here.get(p.id) : p), draft: begun === 'back' && now_.draft?.id === draft.id ? all.draft : now_.draft, boxes: but(now_.boxes, boxes), answers: but(now_.answers, answers) }); redraw(); };
  return { undo, begun, boxes: all.projects.filter(p => !taken.has(p.id) && (boxes.includes(p.id) || answers.includes(p.id))) };
}
export function backedUp() { keep({ ...fresh(), backedUp: now() }); }

// The same app open in two tabs: take over what the other one saved. Under an open sheet nothing moves until the last one is closed.
addEventListener('storage', e => { if (!isMine(e) || unsaved) return; db = load(); bringHome(); if (sheetIsOpen()) stale = true; else redraw(); });
addEventListener('sheets-closed', () => { if (stale) redraw(); });
