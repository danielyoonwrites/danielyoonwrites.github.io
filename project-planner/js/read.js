// Turns a typed or pasted list into tasks, writes the request for an AI chat, and writes the plan out again
// (as text to send, and as a calendar file). No page code here, so it can be tested on its own.

import { addDays, DAY } from './engine.js?v=1';
import { uid, cleanTask, cleanLinks, cleanDays } from './store.js?v=1';

// ---------- Reading a list ----------

const NUMBER = { half: 0.5, quarter: 0.25, a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, '½': 0.5, '¼': 0.25, '¾': 0.75 };
const AMOUNT = String.raw`(?:\d+(?:[.,]\d+)?(?:\s*[½¼¾])?|[½¼¾]|half an?|a quarter of an?|quarter|half|an?|one|two|three|four|five|six|seven|eight|nine|ten)`;
const LENGTH = String.raw`(${AMOUNT})[\s-]*(d|days?|w|wks?|weeks?|h|hrs?|hours?)`;
// “5 days waiting,” “5 days of waiting,” “wait 5 days”
const waitAtEnd = new RegExp(`^(.*?\\S)[\\s,;:(\\[–—-]+(?:${LENGTH}\\s+(?:of\\s+)?wait(?:ing)?(?:\\s+time)?|wait(?:ing)?\\s+${LENGTH})\\.?[)\\]]?$`, 'i');
const lengthOnly = new RegExp(`^(?:about|around|~|≈)?\\s*${LENGTH}\\.?$`, 'i');
const lengthAtEnd = new RegExp(`^(.*?\\S)[\\s,;:(\\[–—-]+(?:about |around |~|≈)?${LENGTH}\\.?[)\\]]?$`, 'i');
const afterAtEnd = /^(.*?\S)[\s,;(\[–—-]+(?:after|needs|waits for)\s*#?((?:\d+(?:\s*(?:,|and|&|\+)\s*#?)?)+)[)\]]?$/i;

function toDays(amount, unit, perWeek) {
  const a = amount.toLowerCase().trim();
  const extra = a.match(/^(\d+)\s*([½¼¾])$/);
  const n = extra ? +extra[1] + NUMBER[extra[2]] : /quarter/.test(a) ? 0.25 : /half/.test(a) ? 0.5 : a in NUMBER ? NUMBER[a] : parseFloat(a.replace(',', '.'));
  const u = unit.toLowerCase()[0];
  return cleanDays(u === 'w' ? n * perWeek : u === 'h' ? Math.max(0.25, Math.ceil(n / 8 * 4 - 1e-9) / 4) : n);
}
const numbersIn = s => (s.match(/\d+/g) || []).map(Number);

// Gives { tasks: [{ n, name, days, kind, group, after, who, priority, note }], risks, assumptions }.
export function readList(text, { perWeek = 5 } = {}) {
  const out = { tasks: [], risks: [], assumptions: [], drafted: false };
  let group = '';
  // An AI’s answer often has a sentence before and after the list. If there’s a code block, only that counts;
  // if the lines are “1 | name | …”, the ones without a | are only talk (headings stay).
  const all = String(text || ''), blocks = [...all.matchAll(/```[^\n]*\n([\s\S]*?)(?:```|$)/g)].map(m => m[1]).filter(b => b.trim());
  const lines = (blocks.length ? blocks.join('\n') : all).split(/\r?\n/);
  const inColumns = out.drafted = lines.filter(l => /^\s*\|?\s*\d+\s*\|/.test(l)).length > 1;
  for (const raw of lines) {
    let s = raw.replace(/[\u200b\ufeff]/g, '').replace(/\*\*|__/g, '').trim();
    if (!s || /^```/.test(s) || /^[-=_*|:\s]+$/.test(s)) continue;
    if (inColumns && !s.includes('|') && !s.startsWith('#')) continue;
    if (/^\|.*\|$/.test(s)) s = s.slice(1, -1).trim();

    const heading = s.match(/^#+\s*(.+)$/) || (!s.includes('|') && s.match(/^([^:]{1,60}):$/));
    if (heading) { group = heading[1].replace(/^\d+[.)]\s*/, '').replace(/:$/, '').trim(); continue; }

    let cells = s.includes('|') ? s.split('|').map(c => c.trim()) : s.includes('\t') ? s.split('\t').map(c => c.trim()) : [s];
    if (cells.length > 1 && /^(#|no\.?|number|n|task|id)$/i.test(cells[0]) && cells.some(c => /^(task|days|length|after)/i.test(c))) continue;   // a table's heading row

    // Risks and assumptions
    const tag = cells[0].replace(/^[\s>*•·–—-]+/, '').match(/^(risk|assume|assumption)s?\s*(?::\s*(.*))?$/i);
    if (tag && (tag[2] || cells.length > 1)) {
      const rest = [tag[2], ...cells.slice(1)].filter(Boolean);
      if (/^risk/i.test(tag[1])) {
        const find = word => { const c = rest.find(x => new RegExp(`^${word}`, 'i').test(x)); return c ? numbersIn(c)[0] : undefined; };
        const others = rest.slice(1).filter(x => !/^(chance|impact)/i.test(x));
        out.risks.push({ text: rest[0], chance: find('chance'), impact: find('impact'), plan: others.join(' ') });
      } else out.assumptions.push(rest.join(' '));
      continue;
    }

    const t = { n: null, name: '', days: null, kind: 'work', group, after: null, who: '', priority: null, note: '' };
    if (cells.length > 1 && /^#?\d{1,3}[.)]?$/.test(cells[0])) { t.n = numbersIn(cells[0])[0]; cells = cells.slice(1); }
    let name = cells.shift();
    const lead = name.replace(/^[\s>*•·–—+-]+/, '').replace(/^\[[ xX]?\]\s*/, '').match(/^\(?(\d{1,3})[.):\]]\s+(.*)$/);
    if (lead) { t.n ??= +lead[1]; name = lead[2]; }
    name = name.replace(/^[\s>*•·–—+-]+(?=\S)/, '').replace(/^\[[ xX]?\]\s*/, '');

    for (const c of cells.filter(Boolean)) {
      const l = c.match(lengthOnly);
      if (l && t.days === null) t.days = toDays(l[1], l[2], perWeek);
      else if (/^(after|needs|waits for|depends on)\b/i.test(c)) t.after = numbersIn(c);
      else if (/^(none|-|–|—|n\/a|nothing)$/i.test(c)) t.after ??= [];
      else if (/^(must|should|could)\b/i.test(c)) t.priority = c.match(/^\w+/)[0].toLowerCase();
      else if (/^\d+(\.\d+)?$/.test(c) && t.days === null) t.days = cleanDays(+c);
      else if (/^[\d\s,&]+$/.test(c)) t.after = numbersIn(c);
      else if (/^(who|by|owner)\s*:?\s+/i.test(c)) t.who = c.replace(/^(who|by|owner)\s*:?\s+/i, '');
      else if (!t.who && c.split(/\s+/).length <= 3 && t.priority) t.who = c;
      else t.note = t.note ? `${t.note} ${c}` : c;
    }
    // A plain line can end with its length, "after 2", or both.
    for (let i = 0; i < 2; i++) {
      const a = t.after === null && name.match(afterAtEnd); if (a) { name = a[1]; t.after = numbersIn(a[2]); }
      const w = t.days === null && name.match(waitAtEnd); if (w) { name = w[1]; t.kind = 'wait'; t.days = toDays(w[2] || w[4], w[3] || w[5], perWeek); }
      const d = t.days === null && name.match(lengthAtEnd); if (d) { name = d[1]; t.days = toDays(d[2], d[3], perWeek); }
    }
    const kind = name.match(/^(wait|waiting|milestone)\s*:\s*(.+)$/i) || name.match(/^(.+?)\s*\((wait|waiting|milestone)\)$/i);
    if (kind) { const word = /^(wait|waiting|milestone)$/i.test(kind[1]) ? 1 : 2; t.kind = /^mile/i.test(kind[word]) ? 'milestone' : 'wait'; name = t.kind === 'wait' && !/^wait/i.test(kind[3 - word]) ? `Wait: ${kind[3 - word]}` : kind[3 - word]; }
    name = name.replace(/[\s,;:(\[–—-]+$/, '').trim();
    if (!name) continue;
    if (t.kind === 'work' && /^wait(ing)? (for|until|on)\b/i.test(name)) t.kind = 'wait';
    t.name = name[0].toUpperCase() + name.slice(1);
    if (t.kind === 'milestone') t.days = 0;
    out.tasks.push(t);
  }
  return out;
}

// Turns what was read into real tasks. If the list says nothing about order, each task waits for the one above it.
// “unsure” says who set the order, until somebody has checked it: the app, or a draft that came in columns.
export function makeTasks(read, { who = 'Me' } = {}) {
  const chained = !read.tasks.some(t => t.after !== null);
  const made = read.tasks.map(t => cleanTask({ ...t, id: uid('t'), who: t.who || who, priority: t.priority || 'must', needs: [] }));
  const byNumber = new Map();
  read.tasks.forEach((t, i) => { const n = t.n ?? i + 1; if (!byNumber.has(n)) byNumber.set(n, made[i].id); });
  let lost = 0;
  const linked = made.map((t, i) => {
    if (chained) return { ...t, needs: i ? [made[i - 1].id] : [] };
    const needs = (read.tasks[i].after || []).map(n => byNumber.get(n)).filter(id => id || !++lost);
    return { ...t, needs };
  });
  const { tasks, broken } = cleanLinks(linked);
  return { tasks, unsure: tasks.length < 2 ? undefined : chained ? 'app' : read.drafted ? 'draft' : undefined, lost, broken };
}

// ---------- Asking an AI chat ----------

const DAYNAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export function aiRequest(p) {
  return `Help me break a project into tasks. I’ll paste your answer into a planning app, and the app works out the dates.

Project: ${p.name}
It’s done when: ${p.goal || '(I haven’t said yet. Write what you’d assume.)'}
Starts: ${p.start}. Due: ${p.due || 'no due date'}.
Work days: ${(p.workdays || [1, 2, 3, 4, 5]).map(d => DAYNAMES[d]).join(', ')}.

How to break it down:
- Start from the deliverables, the things that will exist at the end. Split each one into tasks.
- Start every task with a verb. Each name has to make sense on its own.
- Keep tasks between a quarter of a day and 5 days. Split anything bigger.
- Waiting (an approval, a delivery, paint drying) gets its own line that starts with “Wait for.”
- After “after,” list only the tasks that truly have to finish first. If two could happen at the same time, don’t link them.
- Mark each task must, should or could.
- End with one milestone that waits for the last tasks.
- Give lengths, not dates.
- Don’t make up facts about me or the project. If you have to guess something, put it on an “Assume” line.
- Use between 8 and 30 tasks.

Answer with one code block and nothing else, in exactly this format:
# Name of a deliverable
1 | Name of a task | 2 days | none | must
2 | Name of another task | 0.5 days | after 1 | should
3 | Wait for something | 3 days | after 2 | must
# Finish
4 | Milestone: what’s true at the end | 0 | after 2, 3 | must
Risk | What may happen, so what would follow | chance 1 to 3 | impact 1 to 3 | If that happens, then what to do
Assume | Something you had to guess`;
}

// ---------- Writing the plan out ----------

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const day = iso => `${MONTHS[+iso.slice(5, 7) - 1]} ${+iso.slice(8)}`;

export function planAsText(p, plan, now) {
  const at = id => plan.tasks.get(id), out = [];
  const finish = plan.allDone ? `Finished ${day(plan.finishDate)}.` : plan.finishDate ? `Finishes ${day(plan.finishDate)}.` : 'Nothing planned yet.';
  const days = plan.margin === null ? '' : Math.floor(Math.abs(plan.margin) / DAY);
  const due = p.due ? ` Due ${day(p.due)}${plan.allDone || plan.margin === null ? '' : plan.margin < 0 ? `, so it’s late` : days ? `, with ${days} work ${days === 1 ? 'day' : 'days'} to spare` : ', with nothing to spare'}.` : '';
  out.push(p.name, `${day(now)}. ${finish}${due}`);
  const list = (title, tasks, tail) => { if (tasks.length) out.push('', title, ...tasks.map(t => `- ${t.name}${tail(t)}`)); };
  const weekAgo = addDays(now, -7), who = t => t.who && t.who !== 'Me' ? `, ${t.who}` : '';
  list('Done in the last week', p.tasks.filter(t => t.status === 'done' && t.doneOn > weekAgo && t.doneOn <= now), t => ` (${day(t.doneOn)})`);
  list('Going now', p.tasks.filter(t => t.status === 'doing'), t => ` (ends ${day(at(t.id).endDate)}${who(t)})`);
  const next = plan.order.map(id => p.tasks.find(t => t.id === id)).filter(t => t.status === 'todo');
  list('Next', next.slice(0, 8), t => t.kind === 'milestone' ? ` (${day(at(t.id).endDate)})` : ` (${day(at(t.id).startDate)}${at(t.id).startDate === at(t.id).endDate ? '' : ` to ${day(at(t.id).endDate)}`}${who(t)})`);
  if (next.length > 8) out.push(`- and ${next.length - 8} more`);
  const open = type => p.notes.filter(n => n.type === type && !n.closed);
  list('Problems right now', open('issue').map(n => ({ name: n.text.split('\n')[0], who: n.who })), who);
  list('Biggest risks', open('risk').filter(n => n.chance * n.impact >= 4).sort((a, b) => b.chance * b.impact - a.chance * a.impact).slice(0, 3).map(n => ({ name: n.text.split('\n')[0] })), () => '');
  return out.join('\n');
}

// A calendar file with one all-day event per task that isn't finished, plus the due date (the iCalendar format, RFC 5545).
export function calendarFile(p, plan, stamp = new Date()) {
  const safe = s => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  const bytes = s => new TextEncoder().encode(s).length;
  const fold = s => { const lines = []; let cur = ''; for (const c of s) { if (bytes(cur + c) > (lines.length ? 74 : 75)) { lines.push(cur); cur = ''; } cur += c; } lines.push(cur); return lines.join('\r\n '); };
  const when = stamp.toISOString().replace(/[-:]|\.\d+/g, ''), compact = iso => iso.replace(/-/g, '');
  const event = (id, title, start, end) => ['BEGIN:VEVENT', `UID:${id}@project-planner`, `DTSTAMP:${when}`, `DTSTART;VALUE=DATE:${compact(start)}`, `DTEND;VALUE=DATE:${compact(addDays(end, 1))}`, `SUMMARY:${safe(title)}`, 'TRANSP:TRANSPARENT', 'END:VEVENT'];
  const events = plan.order.flatMap(id => { const t = p.tasks.find(x => x.id === id), at = plan.tasks.get(id);
    return event(`${p.id}-${id}`, `${t.name}${t.who && t.who !== 'Me' ? ` (${t.who})` : ''}`, t.kind === 'milestone' ? at.endDate : at.startDate, at.endDate); });
  if (p.due) events.push(...event(`${p.id}-due`, `${p.name} is due`, p.due, p.due));
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//danielyoonwrites.github.io//Project planner//EN', 'CALSCALE:GREGORIAN', `X-WR-CALNAME:${safe(p.name)}`, ...events, 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
}
