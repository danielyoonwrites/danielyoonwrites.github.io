// “Is it enough?” without the screen: what the AI gets to see of a task, and how its answer is read. (work.js shows it, ask.js has the words.)

import { newestDays, WORK } from './ask.js?v=10';

export const hasWritten = t => !!t.log?.length;
// A short mark of everything the AI judges. Once it's another one, the last answer is about something older.
export function markOf(t) { let n = 5381; for (const c of JSON.stringify([t.name, t.doneWhen || '', t.note || '', t.log || []])) n = (n * 33 ^ c.codePointAt(0)) >>> 0; return n.toString(36); }

// What an AI gets to see of a task, and nothing else
export function forCheck(p, t) {
  const by = id => p.tasks.find(x => x.id === id);
  return {
    project: p.name, goal: p.goal, task: t.name, part: t.group, doneWhen: (t.doneWhen || '').trim(), note: (t.note || '').slice(0, WORK.note), days: newestDays((t.log || []).map(d => ({ on: d.on, text: d.text.trim() }))),
    before: t.needs.map(by).filter(Boolean).slice(0, WORK.near).map(x => ({ name: x.name, done: x.status === 'done' })), after: p.tasks.filter(x => x.needs.includes(t.id)).slice(0, WORK.near).map(x => x.name),
    last: t.look ? { on: t.look.on, text: t.look.text.slice(0, WORK.last) } : null,
  };
}

// ---------- Its answer ----------
const ANSWERS = [['enough', /^enough\b/], ['almost', /^almost\b/], ['not', /^not (yet|enough)\b/], ['unsure', /^can(['’]?t|not) tell\b/], ['other', /^another task\b/], ['help', /^get help\b/]];          // help: somebody wrote that they're in danger
const MOST = { good: 2, missing: 3, idea: 2, check: 2 };
// Gives back { answer, why, good: [], missing: [], idea: [], fits, check: [], doneWhen }, or null as long as there's no answer in it that the app knows.
export function readCheck(text) {
  const out = { answer: '', why: '', good: [], missing: [], idea: [], fits: '', check: [], doneWhen: '' };
  for (const l of text.split('\n')) {
    const m = /^[\s>*_`-]*(answer|why|good|missing|idea|right work|check|done when)[\s*_`]*\|\s*(.+?)[\s|`]*$/i.exec(l); if (!m) continue;
    const what = m[1].toLowerCase(), words = m[2].replace(/\*\*/g, '').trim(); if (!words || /^(none|nothing|n\/a|-|–|—)\.?$/i.test(words)) continue;
    if (what === 'answer') out.answer ||= ANSWERS.find(([, say]) => say.test(words.toLowerCase().replace(/^[“"']/, '')))?.[0] || '';
    else if (what === 'why') out.why ||= words; else if (what === 'right work') out.fits ||= words; else if (what === 'done when') out.doneWhen ||= words;
    else if (out[what].length < MOST[what]) out[what].push(words);
  }
  return out.answer ? out : null;
}
