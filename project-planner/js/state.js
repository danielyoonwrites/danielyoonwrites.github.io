// What's open right now, and the one way to change it: change(id, fn). Everything saves by itself.

import { load, save, cleanProject, isMine } from './store.js?v=1';
import { exampleProject } from './example.js?v=1';
import { makePlan, today } from './engine.js?v=1';
import { toast, sheetIsOpen } from './ui.js?v=1';

export const now = () => today();
let db = load(), example = null, example_got = {}, stale = false;
let redraw = () => {};
export const onChange = fn => { redraw = fn; };

function keep(next) {
  db = next;
  if (!save(db)) toast('This browser won’t let the app save. Keep a backup file from the first screen.');
}
// Another tab may have saved something since: always start from what's on the disk.
const fresh = () => { const saved = load(); return saved.projects.length || !db.projects.length ? saved : db; };

export const projects = () => db.projects;
export const project = id => id === 'example' ? (example ??= exampleProject(now())) : db.projects.find(p => p.id === id);
export const forgetExample = () => { example = null; example_got = {}; };

// fn gets the project and gives back the changed one. Returns { before, after } plans, to see what the change did.
export function change(id, fn, { quiet } = {}) {
  const was = project(id); if (!was) return null;
  let is;
  if (id === 'example') { is = example = { ...cleanProject({ ...fn(was), example: true }), asOf: was.asOf }; }
  else {
    const all = fresh(), mine = all.projects.find(p => p.id === id) || was;
    is = cleanProject(fn(mine));
    keep({ ...all, projects: all.projects.map(p => p.id === id ? is : p) });
  }
  if (!quiet) redraw();
  return { was, is, before: makePlan(was, { now: now() }), after: makePlan(is, { now: now() }), undo: () => put(was) };
}
export function put(p, { quiet } = {}) {
  if (p.id === 'example') example = p;
  else { const all = fresh(); keep({ ...all, projects: all.projects.some(x => x.id === p.id) ? all.projects.map(x => x.id === p.id ? p : x) : [p, ...all.projects] }); }
  if (!quiet) redraw();
}
export function remove(id) { const all = fresh(); keep({ ...all, projects: all.projects.filter(p => p.id !== id) }); }

export const got = id => id === 'example' ? example_got : db.got;
export function putAway(id, tip) { if (id === 'example') example_got = { ...example_got, [tip]: 1 }; else { const all = fresh(); keep({ ...all, got: { ...all.got, [tip]: 1 } }); } }

export const readLessons = () => db.read;
export function markRead(id) { if (!db.read[id]) { const all = fresh(); keep({ ...all, read: { ...all.read, [id]: 1 } }); } }
export const practice = () => db.practice;
export function setPractice(id, value) { const all = fresh(); keep({ ...all, practice: { ...all.practice, [id]: value } }); }

export const draft = () => db.draft;
export function setDraft(value) { const all = fresh(); keep({ ...all, draft: value }); }

export const everything = () => db;
export function bringBack(saved) {
  const all = fresh(), have = new Set(saved.projects.map(p => p.id));
  keep({ ...all, projects: [...saved.projects, ...all.projects.filter(p => !have.has(p.id))], practice: { ...all.practice, ...saved.practice }, read: { ...all.read, ...saved.read } });
  redraw();
}
export function backedUp() { keep({ ...fresh(), backedUp: now() }); }

// The same app open in two tabs: take over what the other one saved, but never under an open sheet.
addEventListener('storage', e => { if (!isMine(e)) return; db = load(); if (sheetIsOpen()) stale = true; else redraw(); });
export const catchUp = () => { if (stale) { stale = false; redraw(); } };
