// A project on one page (a project charter), put together from what somebody said on the way through a new project (guide.js).
// And the pieces of a list: “# Blue walls,” with its tasks under it. There are no screens in here, so the checks can run it by itself.

import { day } from './engine.js?v=10';
import { cleanNote } from './store.js?v=10';

// ---------- The pieces of a list ----------
// [{ name, text }], in their order. What's above the first piece has no name. Putting them together again gives the same list.
export function piecesOf(list) {
  const out = [{ name: '', lines: [] }];
  for (const line of String(list || '').split('\n')) { const is = line.match(/^\s*#+\s*(\S.*)$/); if (is) out.push({ name: is[1].trim(), lines: [] }); else out.at(-1).lines.push(line); }
  return out.map(({ name, lines }) => ({ name, text: lines.join('\n') })).filter(p => p.name || p.text.trim());
}
// A piece that has lost its name leaves its tasks behind: they go to the top, so nothing that somebody typed is gone.
const asName = name => name.replace(/^[\s#]+/, '').replace(/\s*\|\s*/g, ' / ').trim();          // a | would make cells out of it
export function listOf(pieces) {
  const named = pieces.filter(p => asName(p.name)), loose = pieces.filter(p => !asName(p.name) && p.text.trim());
  return [...loose.map(p => p.text), ...named.map(p => `# ${asName(p.name)}\n${p.text}`)].join('\n');
}

// ---------- What somebody said ----------
export const GIVES = { date: ['The date', 'It can be finished later.'], money: ['The money', 'I can spend more, or pay for help.'], work: ['How much gets done', 'I can leave something out.'] };
const lines = text => String(text || '').split('\n').map(x => x.replace(/^[\s•*–-]+/, '').trim()).filter(Boolean), start = s => s.charAt(0).toUpperCase() + s.slice(1);
const flat = text => lines(text).join(' ');
const wont = text => lines(text).map(x => x.replace(/^we\s+(?:won[’']?t|will not)\s+/i, '').replace(/[.;,]+$/, ''));          // the question starts with “We won’t…” already
export const isMe = who => !who?.trim() || /^(?:just )?(?:me|myself|i|i do|i am)[.!]?$/i.test(who.trim());
const risksOf = guide => (guide?.risks || []).map(r => ({ text: r.text.trim() || r.plan.trim(), plan: r.text.trim() ? r.plan.trim() : '' })).filter(r => r.text);
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const and = list => list.length < 2 ? list.join('') : list.length === 2 ? list.join(' and ') : `${list.slice(0, -1).join(', ')}, and ${list.at(-1)}`;
export function whichDays(workdays) {
  const has = d => workdays.includes(d), week = [1, 2, 3, 4, 5].every(has);
  if (workdays.length === 7) return 'Every day'; if (week && workdays.length === 5) return 'Monday to Friday'; if (week && has(6)) return 'Monday to Saturday';
  return and([1, 2, 3, 4, 5, 6, 0].filter(has).map(d => DAYS[d]));
}

// The page, line by line: [what it is, what somebody said, which step asks for it]. A line without an answer is still in here, so the last step can say
// what's been left empty. `tasks` are the ones the plan will have.
export function pageOf(d, tasks = []) {
  const g = d.guide || {}, pieces = [...new Set(tasks.map(t => t.group).filter(Boolean))], n = tasks.length;
  return [
    ['Why', flat(g.why), 1],
    ['It’s done when', flat(d.goal), 2],
    ['We won’t', start(wont(g.out).join('; ')), 3],
    ['Who has the final say', isMe(g.say) ? g.say?.trim() ? 'Me' : '' : g.say.trim(), 4],
    ['Who else it touches', start(lines(g.touches).join('; ')), 4],
    ['When', `Starts ${day(d.start)}${d.due ? `, due ${day(d.due)}` : ', no due date'}. ${whichDays(d.workdays)}.`, 5],
    ['What gives first', g.gives ? GIVES[g.gives][0] : '', 6],
    [pieces.length ? 'The pieces' : 'The work', n ? `${pieces.length ? `${pieces.join('; ')} ` : ''}${pieces.length ? `(${n} ${n === 1 ? 'task' : 'tasks'})` : `${n} ${n === 1 ? 'task' : 'tasks'}`}` : '', 9],
    ['What could go wrong', risksOf(g).map(r => r.plan ? `${/[.!?]$/.test(r.text) ? r.text : `${r.text}.`} If so: ${r.plan}` : r.text), 10],
  ];
}
// The same page as text, to send to somebody or to keep
export function pageText(d, tasks, { risks = true } = {}) {
  const say = v => Array.isArray(v) ? v.map(x => `\n- ${x}`).join('') : ` ${v}`;
  return [flat(d.name), '', ...pageOf(d, tasks).filter(([, v, step]) => v.length && (risks || step !== 10)).map(([k, v]) => `${k}:${say(v)}`)].join('\n');
}
// What goes into the plan's notes: the page as a decision, by whoever has the final say, and each thing that could go wrong as a risk. Somebody who
// didn't say anything along the way gets no page: the plan knows the rest already.
export function guideNotes(d, tasks) {
  const g = d.guide; if (!g) return []; const page = [g.why, g.out, g.say, g.touches, g.gives].some(x => x?.trim());
  return [...(page ? [cleanNote({ type: 'decision', text: `The project on one page: ${pageText(d, tasks, { risks: false }).replace(/\n\n/, '\n')}`, who: isMe(g.say) ? g.say?.trim() ? 'Me' : '' : g.say })] : []), ...risksOf(g).map(r => cleanNote({ type: 'risk', ...r }))];
}
