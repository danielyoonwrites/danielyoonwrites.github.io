// Turns a typed or pasted list into tasks, writes the request for an AI chat, and writes the plan out again
// (as text to send, and as a calendar file). No page code here, so it can be tested on its own.

import { addDays, isDate, today, day as dayText, daysText, DAY } from './engine.js?v=1';
import { uid, cleanTask, cleanLinks, cleanDays } from './store.js?v=1';

// ---------- Reading a list ----------

const NUMBER = { half: 0.5, quarter: 0.25, a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, '½': 0.5, '¼': 0.25, '¾': 0.75 };
const FIGURE = String.raw`(?:\d+(?:[.,]\d+)?(?:\s*[½¼¾]|\s+[13]\/[24])?|[13]\/[24]|[½¼¾])`, WORD = 'an?|one|two|three|four|five|six|seven|eight|nine|ten';
const AMOUNT = String.raw`(?:(?:${FIGURE}|${WORD})(?:\s+and\s+(?:a\s+)?(?:half|quarter))?|half an?|a quarter of an?|quarter|half)`;
// “2-3 days” and “two or three days” count as the longer one, because most guesses are too short.
const LENGTH = String.raw`(?:${FIGURE}[-–—]|(?:${FIGURE}|${WORD})\s+(?:to|or)\s+)?(${AMOUNT})[\s-]*(?:(?:work|working|business|full|whole)[\s-]+)?(d|days?|w|wks?|weeks?|h|hrs?|hours?|mins?|minutes?|months?)`;
const GAP = String.raw`([\s,;:(\[–—-]+)`;
// “5 days waiting,” “5 days of waiting,” “wait 5 days”
const waitAtEnd = new RegExp(`^(.*?\\S)${GAP}(?:${LENGTH}\\s+(?:of\\s+)?wait(?:ing)?(?:\\s+time)?|wait(?:ing)?\\s+${LENGTH})\\.?[)\\]]?$`, 'i');
const lengthOnly = new RegExp(`^(?:about|around|~|≈)?\\s*${LENGTH}\\.?$`, 'i');
const lengthAtEnd = new RegExp(`^(.*?\\S)${GAP}(?:about |around |~|≈)?${LENGTH}\\.?[)\\]]?$`, 'i');
const afterAtEnd = new RegExp(`^(.*?\\S)${GAP}(?:after|needs|waits for)\\s*#?((?:\\d+(?:\\s*(?:,|and|&|\\+|-|–)\\s*#?)?)+)[)\\]]?$`, 'i');

// Is what stands before a length the whole name? After a comma, a dash, a colon or a bracket, it is. After a plain space,
// “a day” and “one day” don't count (“Pick a day”), and neither does a number the words run on to (“Plan the next 3 days”).
const marked = gap => /\S/.test(gap);
const RUNS_ON = /(?:^|\s)(?:the|an?|next|first|last|past|previous|final|other|another|these|those|all|every|each|any|some|my|our|your|his|her|its|their|for|of|in|within|during|over|after|before|until|till|by|from|to|at|with|than|and|or|under|off|take|spend|block)$|[’']s?$/i;
const isLength = (name, gap, amount, unit) => {
  const figure = /[\d½¼¾]/.test(amount);
  if (unit.length < 2 && !figure) return false;                             // “the ad” isn't “the, a d”
  return marked(gap) || !RUNS_ON.test(name) && (figure || !/^(?:an?|one|half|quarter)$/i.test(amount) && /\s/.test(name));
};
const findLength = s => { const m = s.match(lengthAtEnd); return m && isLength(m[1], m[2], m[3], m[4]) ? m : null; };

function toNumber(amount) {
  const a = amount.toLowerCase().trim(), two = a.match(/^(.+?)\s+and\s+(?:a\s+)?(half|quarter)$/) || a.match(/^([\d.,]+)\s*([½¼¾])$/) || a.match(/^([\d.,]+)\s+(\d\/\d)$/), part = a.match(/^(\d)\/(\d)$/);
  return two ? toNumber(two[1]) + toNumber(two[2]) : part ? part[1] / part[2] : /quarter/.test(a) ? 0.25 : /half/.test(a) ? 0.5 : a in NUMBER ? NUMBER[a] : parseFloat(a.replace(',', '.'));
}
function toDays(amount, unit, perWeek) {
  const n = toNumber(amount), u = unit.toLowerCase(), hours = u[0] === 'h' ? n : /^mi/.test(u) ? n / 60 : null;
  return cleanDays(hours !== null ? Math.max(0.25, Math.ceil(hours / 8 * 4 - 1e-9) / 4) : u[0] === 'w' ? n * perWeek : /^mo/.test(u) ? Math.round(n * perWeek * 52 / 12) : n);
}

// A day, the way people and AIs write it: 2027-04-17, April 17, Sat, Apr 17, 2027. Without a year it's the next one there is.
// Whole names and the usual short ones only: “Work on Marketing 2” isn't March 2.
const MONTH = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const MONTHS = 'jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?', WEEKDAYS = 'sun(?:day)?|mon(?:day)?|tues?(?:day)?|wed(?:nesday)?|thu(?:rs?)?(?:day)?|fri(?:day)?|sat(?:urday)?';
const DATE = String.raw`(?:(?:${WEEKDAYS})\.?,?\s+)?(?:\d{4}-\d{2}-\d{2}|(?:${MONTHS})\.?\s+\d{1,2}(?:st|nd|rd|th)?\b(?:,?\s+\d{4})?)`;
const anyDate = new RegExp(DATE, 'gi'), dayInCell = new RegExp(`(?:^|[\\s,;(])(on|not before|no earlier than|not earlier than)\\s+(${DATE})[)\\]]?`, 'i');
const dayAtEnd = new RegExp(`^(.*?\\S)[\\s,;(\\[–—-]+(on|not before|no earlier than|not earlier than)\\s+(${DATE})[)\\]]?$`, 'i');
const eventDay = new RegExp(`^(event\\s*:.*?\\S)[\\s,;:(\\[–—-]+()(${DATE})[)\\]]?$`, 'i');          // “Event: Easter service, March 28”
function toDate(text, from) {
  const iso = text.match(/\d{4}-\d{2}-\d{2}/), m = text.match(/([a-z]{3})[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s+(\d{4}))?$/i);
  const make = year => `${year}-${String(MONTH.indexOf(m[1].toLowerCase()) + 1).padStart(2, '0')}-${m[2].padStart(2, '0')}`;
  const d = iso ? iso[0] : !m ? '' : m[3] ? make(m[3]) : make(+from.slice(0, 4)) >= from ? make(+from.slice(0, 4)) : make(+from.slice(0, 4) + 1);
  return isDate(d) ? d : null;
}
const numbersIn = s => (s.replace(anyDate, ' ').match(/\d+/g) || []).map(Number);
// “after 2, 5” and “after 1-3,” which is 1, 2 and 3
const needsIn = s => [...new Set(numbersIn(s.replace(anyDate, ' ').replace(/(\d+)\s*[-–]\s*(\d+)/g, (_, a, b) => +a < +b && b - a < 100 ? Array.from({ length: b - a + 1 }, (_, i) => +a + i).join(' ') : `${a} ${b}`)))];
const HOW_MUCH = { low: 1, medium: 2, moderate: 2, high: 3 };
const level = s => /\d/.test(s) ? numbersIn(s)[0] : HOW_MUCH[s.toLowerCase().match(/low|medium|moderate|high/)?.[0]];

// Gives { tasks: [{ n, name, days, kind, on, notBefore, group, after, who, priority, note }], risks, assumptions }.
// `from` is the day a date without a year is counted from.
export function readList(text, { perWeek = 5, from = today() } = {}) {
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
        // “chance 2 | impact 3,” or only “2 | 3,” or “high | low”
        const about = rest.slice(1), named = word => about.find(x => word.test(x)), bare = about.filter(x => /^([1-3]|low|medium|moderate|high)$/i.test(x));
        const chance = named(/^(chance|likelihood|probability)\b/i) ?? bare.shift(), impact = named(/^(impact|severity)\b/i) ?? bare.shift();
        out.risks.push({ text: rest[0], chance: chance && level(chance), impact: impact && level(impact), plan: about.filter(x => x !== chance && x !== impact).join(' ') });
      } else out.assumptions.push(rest.join(' '));
      continue;
    }

    const t = { n: null, name: '', days: null, kind: 'work', on: null, notBefore: null, group, after: null, who: '', priority: null, note: '' };
    const setDay = (word, text) => { t[/^(on)?$/i.test(word) ? 'on' : 'notBefore'] = toDate(text, from); };
    if (cells.length > 1 && /^#?\d{1,3}[.)]?$/.test(cells[0])) { t.n = numbersIn(cells[0])[0]; cells = cells.slice(1); }
    let name = cells.shift();
    const lead = name.replace(/^[\s>*•·–—+-]+/, '').replace(/^\[[ xX]?\]\s*/, '').match(/^\(?(\d{1,3})[.):\]]\s+(.*)$/);
    if (lead) { t.n ??= +lead[1]; name = lead[2]; }
    name = name.replace(/^[\s>*•·–—+-]+(?=\S)/, '').replace(/^\[[ xX]?\]\s*/, '');

    for (let c of cells.filter(Boolean)) {
      const d = c.match(dayInCell); if (d) { setDay(d[1], d[2]); c = c.replace(d[0], ' ').trim(); if (!c) continue; }
      const l = c.match(lengthOnly);
      if (l && t.days === null) t.days = toDays(l[1], l[2], perWeek);
      else if (/^(after|needs|waits for|depends on)\b/i.test(c)) t.after = needsIn(c);
      else if (/^(none|-|–|—|n\/a|nothing)$/i.test(c)) t.after ??= [];
      else if (/^(must|should|could)\b/i.test(c)) t.priority = c.match(/^\w+/)[0].toLowerCase();
      else if (/^(\d+(\.\d+)?\s*[-–]\s*)?\d+(\.\d+)?$/.test(c) && t.days === null) t.days = cleanDays(+c.match(/[\d.]+$/)[0]);
      else if (/^[\d\s,&–-]+$/.test(c)) t.after = needsIn(c);
      else if (/^(who|by|owner)\s*:?\s+/i.test(c)) t.who = c.replace(/^(who|by|owner)\s*:?\s+/i, '');
      else if (!t.who && c.split(/\s+/).length <= 3 && t.priority) t.who = c;
      else t.note = t.note ? `${t.note} ${c}` : c;
    }
    // A plain line can end with its length, "after 2", a day, or all of them.
    for (let i = 0; i < 4; i++) {
      const e = !t.on && !t.notBefore && (name.match(dayAtEnd) || name.match(eventDay)); if (e) { name = e[1]; setDay(e[2], e[3]); }
      // “after 5” after a plain space is only another task when the lines have numbers or a length comes first. “Call Mom after 5” is a time.
      const a = t.after === null && name.match(afterAtEnd); if (a && (marked(a[2]) || t.n !== null || findLength(a[1]))) { name = a[1]; t.after = needsIn(a[3]); }
      const w = t.days === null && name.match(waitAtEnd); if (w && (w[3] ? isLength(w[1], w[2], w[3], w[4]) : marked(w[2]))) { name = w[1]; t.kind = 'wait'; t.days = toDays(w[3] || w[5], w[4] || w[6], perWeek); }
      const long = t.days === null && name.match(lengthAtEnd), waits = long && /^wait(ing)?(\b.*\sfor)?$/i.test(long[1]);         // “Wait a day,” “Wait for the paint to dry for 2 days”
      if (long && (waits || findLength(name))) { name = waits ? long[1].replace(/\s+for$/i, '') : long[1]; t.days = toDays(long[3], long[4], perWeek); }
    }
    const kind = name.match(/^(wait|waiting|milestone|event)\s*:\s*(.+)$/i) || name.match(/^(.+?)\s*\((wait|waiting|milestone|event)\)$/i);
    if (kind) { const word = /^(wait|waiting|milestone|event)$/i.test(kind[1]) ? 1 : 2; t.kind = /^mile/i.test(kind[word]) ? 'milestone' : /^event/i.test(kind[word]) ? 'event' : 'wait'; name = t.kind === 'wait' && !/^wait/i.test(kind[3 - word]) ? `Wait: ${kind[3 - word]}` : kind[3 - word]; }
    name = name.replace(/[\s,;:(\[–—-]+$/, '').trim();
    if (!name) continue;
    if (t.kind === 'work' && /^wait(ing)?( (for|until|on)\b|$)/i.test(name)) t.kind = 'wait';
    t.name = name[0].toUpperCase() + name.slice(1);
    if (t.on) t.kind = 'event';                       // “on April 17”: it happens on a set day
    if (t.kind === 'milestone') t.days = 0; else if (t.kind === 'event') t.days ||= 1;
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
- Something that happens on a set day (a wedding, a class, an inspection) is an event. Everything it needs comes before it.
- After “after,” list only the tasks that truly have to finish first. If two could happen at the same time, don’t link them.
- Mark each task must, should or could.
- End with one milestone that waits for the last tasks.
- Give lengths, not dates. Only events, and tasks that can’t start until a set day, get a date.
- Don’t make up facts about me or the project. If you have to guess something, put it on an “Assume” line.
- Use between 8 and 30 tasks.

Answer with one code block and nothing else, in exactly this format:
# Name of a deliverable
1 | Name of a task | 2 days | none | must
2 | Name of another task | 0.5 days | after 1 | should
3 | Wait for something | 3 days | after 2 | must
# Finish
4 | Milestone: what’s true at the end | 0 | after 2, 3 | must
Risk | What may happen, so what would follow | chance 2 | impact 3 | If that happens, then what to do
Assume | Something you had to guess

Chance and impact go from 1 (low) to 3 (high).
Only if this project needs them, two more kinds of line:
5 | Event: something that happens on a set day | 1 day | after 3 | must | on ${p.due || '2027-04-17'}
6 | Task that can’t start until a set day | 0.5 days | after 3 | must | not before ${addDays(p.due || '2027-04-17', -1)}`;
}

// ---------- Writing the plan out ----------

export function planAsText(p, plan, now) {
  const day = iso => dayText(iso, +now.slice(0, 4)), at = id => plan.tasks.get(id), out = [], g = plan.goal, name = g && `“${p.tasks.find(t => t.id === g.id).name}”`;
  const room = plan.margin === null ? 0 : Math.floor(Math.abs(plan.margin) / DAY), spare = room ? `${room} work ${room === 1 ? 'day' : 'days'} to spare` : 'nothing to spare';
  const but = plan.held ? `, not counting ${plan.held} ${plan.held === 1 ? 'task' : 'tasks'} on hold` : '';
  const finish = plan.allDone ? `Finished ${day(plan.finishDate)}.` : plan.finishDate ? `Finishes ${day(plan.finishDate)}${but}.` : plan.paused ? 'Everything left is on hold.' : 'Nothing planned yet.';
  const met = plan.met && p.tasks.find(t => t.id === plan.met);
  const due = met ? ` “${met.name}” was ${day(met.on)}.` : p.due ? ` Due ${day(p.due)}${plan.allDone || plan.margin === null ? '' : plan.margin < 0 ? `, so it’s late` : `, with ${spare}`}.` : '';
  const bigDay = g && (g.passed ? `${name} was ${day(g.on)}.` : g.short ? `${name} is ${day(g.on)}, and ${g.left ? 'the work before it' : 'what has to come first'} ends ${day(g.readyDate)}, so it’s late.` : g.left ? `${name} is ${day(g.on)}, with ${spare}${but}.` : g.held ? `${name} is ${day(g.on)}, and what’s left before it is on hold.` : `${name} is ${day(g.on)}, and ${g.others ? 'the work' : 'everything'} before it is done.`);
  // The other dates that won't be made
  const missed = p.tasks.filter(t => t.id !== g?.id && at(t.id).short > 0).map(t => `The work for “${t.name}” on ${day(t.on)} ends ${daysText(at(t.id).short)} too late.`);
  const firm = p.tasks.filter(t => at(t.id).late).map(t => `“${t.name}” has to happen by ${day(t.target)}, and the plan has it on ${day(at(t.id).endDate)}.`);
  out.push(p.name, `${day(now)}. ${bigDay || finish + due}`, ...missed, ...firm);
  const list = (title, tasks, tail) => { if (tasks.length) out.push('', title, ...tasks.map(t => `- ${t.name}${tail(t)}`)); };
  const weekAgo = addDays(now, -7), who = t => t.who && t.who !== 'Me' ? `, ${t.who}` : '';
  list('Done in the last week', p.tasks.filter(t => t.status === 'done' && t.doneOn > weekAgo && t.doneOn <= now), t => ` (${day(t.doneOn)})`);
  list('Going now', p.tasks.filter(t => t.status === 'doing'), t => ` (ends ${day(at(t.id).endDate)}${who(t)})`);
  const next = plan.order.map(id => p.tasks.find(t => t.id === id)).filter(t => t.status === 'todo');
  list('Next', next.slice(0, 8), t => t.kind === 'milestone' || at(t.id).startDate === at(t.id).endDate && t.kind === 'event' ? ` (${day(at(t.id).endDate)})` : ` (${day(at(t.id).startDate)}${at(t.id).startDate === at(t.id).endDate ? '' : ` to ${day(at(t.id).endDate)}`}${who(t)})`);
  if (next.length > 8) out.push(`- and ${next.length - 8} more`);
  list('On hold', p.tasks.filter(t => at(t.id).hold), t => t.status === 'hold' ? who(t) : ` (waits for “${p.tasks.find(x => x.id === at(t.id).by).name}”)`);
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
  if (p.due && !plan.goal && !plan.met) events.push(...event(`${p.id}-due`, `${p.name} is due`, p.due, p.due));
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//danielyoonwrites.github.io//Project planner//EN', 'CALSCALE:GREGORIAN', `X-WR-CALNAME:${safe(p.name)}`, ...events, 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
}
