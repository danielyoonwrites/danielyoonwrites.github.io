// Everything the app remembers, kept in this browser only (localStorage). Nothing in this file sends anything.
// clean…() makes sure that whatever comes in (an old save, a backup file, a pasted list) is safe to use.

import { findLoop, isDate, today } from './engine.js?v=10';

const KEY = 'project-planner:v1';
export const KINDS = ['work', 'wait', 'milestone', 'event'];
export const STATUSES = ['todo', 'doing', 'done', 'hold'];
export const PRIORITIES = ['must', 'should', 'could'];
export const METHODS = ['waterfall', 'scrum', 'kanban', 'hybrid'];
export const MOST_TASKS = 500;             // in one project. Adding more is refused, never cut off without a word (full() in actions.js).
export const NOTE_TYPES = ['note', 'decision', 'risk', 'issue', 'change'];
export const LONGEST = 20000;              // letters in one note. A pasted line that's longer than that is no task, and the app says it was left out (read.js).

export const uid = (letter = 'x') => letter + Array.from(crypto.getRandomValues(new Uint8Array(5)), b => b.toString(36).padStart(2, '0')).join('');

const line = (v, max) => typeof v === 'string' || typeof v === 'number' ? String(v).replace(/\s+/g, ' ').trim().slice(0, max) : '';
const block = (v, max) => typeof v === 'string' ? v.replace(/\r\n?/g, '\n').trim().slice(0, max) : '';
const date = v => isDate(v) && v >= '2000-01-01' && v <= '2099-12-31' ? v : null;
const oneOf = (v, list, other) => list.includes(v) ? v : other;
const whole = (v, low, high, other) => { const n = Math.round(Number(v)); return n >= low && n <= high ? n : other; };
const items = (v, most = 1e4) => (Array.isArray(v) ? v : []).filter(x => x && typeof x === 'object').slice(0, most);   // a list of things, without the broken ones
const weekdays = v => [...new Set((Array.isArray(v) ? v : []).map(Number).filter(d => d >= 0 && d <= 6 && Number.isInteger(d)))].sort();
const dates = v => [...new Set((Array.isArray(v) ? v : []).filter(date))].sort().slice(0, 2000);
const web = v => typeof v === 'string' && /^https:\/\/[^\s"'<>]+$/.test(v) ? v.slice(0, 400) : '';

// Days are kept in quarters. No number at all means nobody has guessed yet (the plan then counts one day).
export const cleanDays = v => { const n = Number(v); return v !== null && v !== '' && n > 0 && n <= 400 ? Math.max(0.25, Math.round(n * 4) / 4) : null; };

export function cleanTask(t = {}) {
  const kind = oneOf(t.kind, KINDS, 'work'), said = oneOf(t.status, STATUSES, 'todo'), status = said === 'doing' && (kind === 'event' || kind === 'milestone') ? 'todo' : said;      // an event happens and a milestone is reached: neither is ever “going”
  const begun = status === 'doing' || status === 'done' ? date(t.startedOn) : null, doneOn = status === 'done' ? date(t.doneOn) || begun || today() : null;
  const startedOn = kind === 'milestone' || begun && doneOn && begun > doneOn ? doneOn : begun;      // nothing is finished before it starts, and a milestone takes no time
  return {
    id: line(t.id, 40) || uid('t'),
    name: line(t.name, 140) || 'Untitled task',
    kind,
    days: kind === 'milestone' ? 0 : cleanDays(t.days),
    who: kind === 'work' ? line(t.who, 40) : '',
    needs: Array.isArray(t.needs) ? [...new Set(t.needs.map(String))] : [],
    notBefore: kind === 'event' ? null : date(t.notBefore),
    on: kind === 'event' ? date(t.on) : null,          // the day it happens
    target: kind === 'milestone' ? date(t.target) : null,      // the day it has to be reached by
    status,
    startedOn,
    doneOn,
    ...(doneOn && !startedOn && kind === 'work' && t.thatDay === true && { thatDay: true }),      // nobody said when it was started, but it was ticked off after noon: so it was that day's work
    priority: oneOf(t.priority, PRIORITIES, 'must'),
    group: line(t.group, 140),
    note: block(t.note, LONGEST),
    link: web(t.link),
    ...workOf(t),
  };
}
// What somebody wrote about working on it, each only if it's there:
//   doneWhen   what has to be true before it's enough
//   log        what they did, one entry for each day: [{ on, text }], the oldest first
//   look       what the AI said about it last: { on, of: a mark of what it had read, text: its lines (check.js), whole }
export const A_DAY = 6000;                // letters
function workOf(t) {
  const days = new Map(); for (const d of items(t.log, 1000)) { const on = date(d.on), text = typeof d.text === 'string' ? d.text.slice(0, A_DAY) : ''; if (on && text.trim()) days.set(on, days.has(on) ? `${days.get(on)}\n${text}`.slice(0, A_DAY) : text); }
  const log = [...days].map(([on, text]) => ({ on, text })).sort((a, b) => a.on.localeCompare(b.on)), doneWhen = typeof t.doneWhen === 'string' ? t.doneWhen.slice(0, 600) : '', l = t.look;
  return { ...(doneWhen.trim() && { doneWhen }), ...(log.length && { log }), ...(l && typeof l === 'object' && date(l.on) && block(l.text) && { look: { on: l.on, of: line(l.of, 40), text: block(l.text, 4000), whole: l.whole !== false } }) };
}

// Takes out links to tasks that aren't there and links that go round in a circle. Says how many circles it broke.
export function cleanLinks(tasks) {
  const ids = new Set(tasks.map(t => t.id));
  let list = tasks.map(t => ({ ...t, needs: t.needs.filter(n => n !== t.id && ids.has(n)) })), broken = 0;
  for (let loop = findLoop(list); loop; loop = findLoop(list)) {
    // loop[0] needs loop[1], and so on; the last one needs the first. Cut that last link.
    const from = loop[loop.length - 1], to = loop[0];
    list = list.map(t => t.id === from ? { ...t, needs: t.needs.filter(n => n !== to) } : t); broken++;
  }
  return { tasks: list, broken };
}

export function cleanNote(n = {}) {
  const type = oneOf(n.type, NOTE_TYPES, 'note');
  return {
    id: line(n.id, 40) || uid('n'), type, text: block(n.text, LONGEST), on: date(n.on) || today(),
    who: line(n.who, 40), closed: !!n.closed, link: web(n.link),
    ...(type === 'risk' ? { chance: whole(n.chance, 1, 3, 2), impact: whole(n.impact, 1, 3, 2) } : {}),
    ...(type === 'risk' || type === 'issue' && block(n.plan) ? { plan: block(n.plan, LONGEST) } : {}),      // a risk that came true keeps its plan: that's what it was for
  };
}

// The order the plan had last, for the tasks that are left. It's kept once somebody has begun something: before that, the same list always makes the same plan.
export function cleanOrder(order, tasks) {
  const left = new Set(tasks.filter(t => t.status !== 'done').map(t => t.id)), ids = (Array.isArray(order) ? order : []).filter(id => left.delete(id));
  return ids.length && tasks.some(t => t.startedOn || t.doneOn) ? ids : undefined;
}

export function cleanProject(p = {}) {
  const seen = new Set();
  const tasks = items(p.tasks, MOST_TASKS).map(cleanTask).map(t => { if (seen.has(t.id)) t = { ...t, id: uid('t') }; seen.add(t.id); return t; });
  const days = weekdays(p.workdays);
  const b = p.baseline, goals = {};
  if (p.sprintGoals && typeof p.sprintGoals === 'object') for (const [k, v] of Object.entries(p.sprintGoals)) if (date(k) && line(v, 600)) goals[k] = line(v, 600);
  const start = date(p.start) || today();
  return {
    id: line(p.id, 40) || uid('p'), name: line(p.name, 80) || 'Untitled project', goal: block(p.goal, 600),
    start, due: date(p.due), workdays: days.length ? days : [1, 2, 3, 4, 5],
    daysOff: dates(p.daysOff),
    method: oneOf(p.method, METHODS, 'waterfall'), sprintStart: date(p.sprintStart), sprintWeeks: whole(p.sprintWeeks, 1, 4, 2),
    sprintGoals: goals, doneRule: block(p.doneRule, 600), wipLimit: whole(p.wipLimit, 1, 20, 2),
    tasks: cleanLinks(tasks).tasks, order: cleanOrder(p.order, tasks),
    notes: items(p.notes).map(cleanNote).filter(n => n.text),
    baseline: b && typeof b === 'object' && date(b.on) && b.tasks && typeof b.tasks === 'object'
      ? { on: b.on, finish: date(b.finish), tasks: Object.fromEntries(Object.entries(b.tasks).filter(([, v]) => v && date(v.start) && date(v.end)).map(([k, v]) => [k, { start: v.start, end: v.end }])) } : null,
    unsure: oneOf(p.unsure, ['app', 'draft'], undefined),   // nobody has checked the order yet: the app made each task wait for the one above, or it came with a draft
    fine: (Array.isArray(p.fine) ? p.fine : []).filter(x => typeof x === 'string').slice(-400).map(x => x.slice(0, 60)),   // plan-check questions answered "it's fine"
    changed: Number.isSafeInteger(p.changed) && p.changed > 0 ? p.changed : 0,       // when it was changed last, to know which copy is newer
    example: p.example === true || undefined,
  };
}

const cleanCounts = v => {
  const out = {};
  if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) if (x && typeof x === 'object' && date(x.due)) out[k.slice(0, 40)] = { step: whole(x.step, 0, 20, 0), due: x.due };
  return out;
};
const text = v => typeof v === 'string' ? v : '';
// What an AI wrote for a project, before anybody used it: the words as they came, how the answer ended, which tasks were left out, and what
// somebody had typed, once that was added to it. “writing” isn't an end: it's still coming, in this tab or in another one.
export const ENDS = ['writing', 'done', 'cut', 'lost', 'stopped'];
const cleanAnswers = v => {
  const out = {};
  if (v && typeof v === 'object') for (const [k, a] of Object.entries(v)) if (a && typeof a === 'object' && typeof a.text === 'string')
    out[k.slice(0, 40)] = { text: a.text, add: text(a.add), end: oneOf(a.end, ENDS, 'lost'), out: [...new Set((Array.isArray(a.out) ? a.out : []).filter(n => Number.isInteger(n) && n >= 0))].slice(0, MOST_TASKS), seconds: whole(a.seconds, 0, 1e5, 0), cents: Number.isFinite(a.cents) ? a.cents : null, on: whole(a.on, 0, 1e15, 0) };
  return out;
};
// What's typed or pasted into a project's two boxes, and not used yet: a list of one's own, and an answer from an AI chat
const cleanBoxes = v => {
  const out = {};
  if (v && typeof v === 'object') for (const [k, b] of Object.entries(v)) if (text(b?.list) || text(b?.answer)) out[k.slice(0, 40)] = { list: text(b.list), answer: text(b.answer) };
  return out;
};
// A project that's still being typed in. Its words stay as they are, even half a name with a space at the end.
// `guide` is only there for somebody who's being walked through it (guide.js): what they said along the way, and
//   on, at               whether they're still on that way, and at which step
//   arrive, steps, firm  their answers to “Which one fits?” (ways.js)
const cleanGuide = g => ({ on: g.on === true, at: whole(g.at, 1, 11, 1), why: text(g.why), out: text(g.out), say: text(g.say), touches: text(g.touches), gives: oneOf(g.gives, ['date', 'money', 'work'], ''),
  arrive: oneOf(g.arrive, ['one', 'stream'], ''), steps: oneOf(g.steps, ['yes', 'no'], ''), firm: oneOf(g.firm, ['yes', 'no'], ''), risks: items(g.risks, 50).map(r => ({ text: text(r.text), plan: text(r.plan) })) });
const cleanDraft = d => !d || typeof d !== 'object' ? null : { id: line(d.id, 40), name: text(d.name), goal: text(d.goal), start: date(d.start) || today(), due: date(d.due) || '', workdays: weekdays(d.workdays), daysOff: dates(d.daysOff), off: date(d.off) || '', method: oneOf(d.method, METHODS, 'waterfall'), list: text(d.list), answer: text(d.answer), ...(d.guide && typeof d.guide === 'object' && { guide: cleanGuide(d.guide) }) };
const wordsIn = d => [d?.name, d?.goal, d?.list, d?.answer, ...['why', 'out', 'say', 'touches'].map(k => d?.guide?.[k]), ...(d?.guide?.risks || []).flatMap(r => [r.text, r.plan])].map(x => (x || '').trim());
export const typedIn = d => wordsIn(d).some(Boolean), sameWords = (a, b) => wordsIn(a).join('\n').trim() === wordsIn(b).join('\n').trim();
const cleanFlags = v => { const out = {}; if (v && typeof v === 'object') for (const k of Object.keys(v)) if (v[k]) out[k.slice(0, 60)] = 1; return out; };

// The first version (it saved with v: 1) counted waiting in work days: a week of it was kept as 5 of them, or as many as a longer work week has, and a month
// as 22. Now a wait's days are days on the calendar. So weeks and months of waiting stay weeks and months. Any other number stays the way it was typed.
const MONTH = 52 / 12;      // how many weeks it has: read.js counts the same
function waitsByCalendar(p) {
  const week = Math.max(5, weekdays(p.workdays).length), most = 400;
  const days = n => { const months = Math.round(n / week / MONTH); return n % week === 0 ? n / week * 7 : Math.round(months * week * MONTH) === n ? Math.round(months * 7 * MONTH) : n; };
  return { ...p, tasks: items(p.tasks).map(t => t.kind === 'wait' ? { ...t, days: Math.min(most, days(Number(t.days))) } : t) };
}
export function cleanAll(raw = {}) {
  return {
    projects: items(raw.projects).map(p => cleanProject(raw.v === 1 ? waitsByCalendar(p) : p)),
    practice: cleanCounts(raw.practice),      // which questions come back when
    read: cleanFlags(raw.read),               // lessons already opened
    got: cleanFlags(raw.got),                 // yellow tips already put away
    draft: cleanDraft(raw.draft),             // a project that's still being typed in
    answers: cleanAnswers(raw.answers),
    boxes: cleanBoxes(raw.boxes),
    backedUp: date(raw.backedUp),
  };
}

// The second version (v: 2) didn't know what somebody wrote about working on a task, and leaves it out when it saves. A tab that's been open since then
// is still that version. So what was written is kept a second time, where that version doesn't look, and comes back once it has saved over it.
const WROTE = `${KEY}:wrote`, KEPT = ['doneWhen', 'log', 'look'];
const written = projects => Object.fromEntries(projects.flatMap(p => p.tasks).filter(t => KEPT.some(k => t[k])).map(t => [t.id, Object.fromEntries(KEPT.filter(k => t[k]).map(k => [k, t[k]]))]));
function keepTwice(db) { try { localStorage.setItem(WROTE, JSON.stringify(written(db.projects))); } catch { try { localStorage.removeItem(WROTE); } catch { /* it doesn't matter then */ } } }
function bringBackWritten(raw) {
  let was = null; try { was = JSON.parse(localStorage.getItem(WROTE)); } catch { /* there's none */ } if (!was) return raw;
  return { ...raw, projects: items(raw.projects).map(p => ({ ...p, tasks: items(p.tasks).map(t => KEPT.some(k => t[k]) ? t : { ...t, ...was[t.id] }) })) };
}

// The same for what somebody said on the way through a new project: a tab from before there was one leaves it out when it saves.
const SAID = `${KEY}:guide`;
function keepSaid({ draft }) { try { if (draft?.guide) localStorage.setItem(SAID, JSON.stringify({ id: draft.id, guide: draft.guide })); else localStorage.removeItem(SAID); } catch { /* the draft itself is saved */ } }
function bringBackSaid(raw) {
  if (!raw.draft?.id || raw.draft.guide) return raw; let was = null; try { was = JSON.parse(localStorage.getItem(SAID)); } catch { /* there's none */ }
  return was?.id === raw.draft.id ? { ...raw, draft: { ...raw.draft, guide: was.guide } } : raw;
}

export function load() {
  let raw = null;
  try { raw = JSON.parse(localStorage.getItem(KEY)); } catch { /* nothing saved, or it can't be read */ }
  return cleanAll(!raw || typeof raw !== 'object' ? {} : bringBackSaid(raw.v === 2 ? bringBackWritten(raw) : raw));
}
export function save(db) {
  try { localStorage.setItem(KEY, JSON.stringify({ v: 3, ...db })); } catch { return false; }
  keepTwice(db); keepSaid(db); return true;
}
export const isMine = event => event.key === KEY || event.key === null;

// ---------- Backup ----------
// Everything that somebody typed, made or learned, even if it isn't used yet: the project that's still being typed in, what's in the boxes, and a draft
// that nobody has looked over. (The passcode isn't in here at all: ai.js keeps it by itself.)
export const backupText = ({ projects, practice, read, draft, answers, boxes }) => JSON.stringify({ app: 'project-planner', v: 2, savedOn: today(), projects, practice, read, draft, answers, boxes }, null, 1);
export function readBackup(text) {
  let raw; try { raw = JSON.parse(text); } catch { return null; }
  if (!raw || raw.app !== 'project-planner' || !Array.isArray(raw.projects)) return null;
  return cleanAll(raw);
}
// What's in the file, next to the projects that are here. One that's in both, but not the same, is newer or older by when it was changed last.
export function compare(saved, projects) {
  const here = new Map(projects.map(p => [p.id, p])), out = { missing: [], newer: [], older: [] }, plain = p => JSON.stringify({ ...p, changed: 0, order: 0 });
  for (const p of saved.projects) { const mine = here.get(p.id); if (!mine) out.missing.push(p); else if (plain(p) !== plain(mine)) out[p.changed > mine.changed ? 'newer' : 'older'].push(p); }
  return out;
}
