// Turns a typed or pasted list into tasks, and writes the plan out again (as text to send, and as a calendar file).
// No page code here, so it can be tested on its own.

import { addDays, isDate, today, day as dayText, daysText, wouldLoop, DAY } from './engine.js?v=3';
import { uid, cleanTask, cleanLinks, cleanDays } from './store.js?v=3';

// ---------- Reading a list ----------

const NUMBER = { half: 0.5, quarter: 0.25, a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, '½': 0.5, '¼': 0.25, '¾': 0.75 };
const FIGURE = String.raw`(?:\d+(?:[.,]\d+)?(?:\s*[½¼¾]|\s+[13]\/[24])?|[13]\/[24]|[½¼¾])`, WORD = 'an?|one|two|three|four|five|six|seven|eight|nine|ten';
const AMOUNT = String.raw`(?:(?:${FIGURE}|${WORD})(?:\s+and\s+(?:a\s+)?(?:half|quarter))?|half an?|a quarter of an?|quarter|half)`;
// “2-3 days” and “two or three days” count as the longer one, because most guesses are too short.
const LENGTH = String.raw`(?:${FIGURE}[-–—]|(?:${FIGURE}|${WORD})\s+(?:to|or)\s+)?(${AMOUNT})[\s-]*(?:(?:work|working|business|full|whole)[\s-]+)?(d|days?|w|wks?|weeks?|h|hrs?|hours?|mins?|minutes?|months?)`;
const GAP = String.raw`([\s,;:(\[–—-]+)`;
// “5 days waiting,” “5 days of waiting,” “wait 5 days”
const waitAtEnd = new RegExp(`^(.*?\\S)${GAP}(?:${LENGTH}\\s+(?:of\\s+)?wait(?:ing)?(?:\\s+time)?|wait(?:ing)?\\s+${LENGTH})\\.?[)\\]]?$`, 'i');
const lengthOnly = new RegExp(`^(?:about|around|~|≈)?\\s*${LENGTH}[.?]?$`, 'i');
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
const onlyWeekday = new RegExp(`^(?:a )?(?:${WEEKDAYS})\\.?$`, 'i');
const numbersIn = s => (s.replace(anyDate, ' ').match(/\d+/g) || []).map(Number);
// “after 2, 5” and “after 1-3,” which is 1, 2 and 3
const needsIn = s => [...new Set(numbersIn(s.replace(anyDate, ' ').replace(/(\d+)\s*[-–]\s*(\d+)/g, (_, a, b) => +a < +b && b - a < 100 ? Array.from({ length: b - a + 1 }, (_, i) => +a + i).join(' ') : `${a} ${b}`)))];

// What a cell of a table can say. Anything else is a note, and stays whole: “Needs 2 people,” “Ask Bob about the sale on March 3.”
const NUMBERS = String.raw`(?:\s*(?:tasks?|steps?|lines?|and|or|#|&|\+|,|;|–|—|-|\d{1,3}(?!\d)))+`;
const afterCell = new RegExp(`^(after|needs|waits for|depends on|predecessors?)\\s*:?(${NUMBERS})\\s*(.*)$`, 'i'), noneCell = /^(?:(?:after|needs|depends on)\s+)?(?:none|nothing|n\/a|-|–|—)$/i;
const linksIn = c => { const m = c.match(afterCell); if (!m || !/\d/.test(m[2])) return null;                        // “after 3 (once it’s dry)” is a link, “after 5 pm” and “after 2 days” aren't
  return !m[3] || /^[(.]/.test(m[3]) || /^after$/i.test(m[1]) && !/^(?:[ap]\.?m\b|o['’]clock|:\d|\.\d|(?:d|h|w|m)(?:ays?|ours?|rs?|eeks?|ks?|in|onths?)\w*\b)/i.test(m[3]) ? needsIn(m[2]) : null; };
const mostCell = /^(must|should|could)(?:[\s-]+(?:have|do))?(?:\s*[(,;:–—-]\s*(.*?)\)?)?$/i;
// Somebody: Sam, Ana Lee, Sam and Ana, mom, the caterer. Other small words are more likely a note (“urgent,” “see the folder”).
const NAME = /^[\p{Lu}\p{Lo}][\p{L}\p{M}'’.-]*(?:\s+(?:(?:and|&)\s+)?[\p{Lu}\p{Lo}][\p{L}\p{M}'’.-]*){0,3}$/u, SOMEBODY = /^(?:(?:my|our|the)\s+)?(?:mom|mum|dad|parents|wife|husband|sister|brother|son|daughter|grand(?:ma|pa|parents)|friends?|neighbors?|boss|team|volunteers?)$|^(?:the|my|our)\s+\p{Ll}+(?:er|or|ist|ian|lord|lady)$/iu;
const isWho = c => NAME.test(c) || SOMEBODY.test(c);
const isPlain = c => !c || lengthOnly.test(c) || noneCell.test(c) || mostCell.test(c) || linksIn(c) !== null;
// Only numbers: “3,” “3, 5,” “2-4,” or “3FS+2 days,” the way planning programs write “after 3.” A date or “1.2” isn't one.
const onlyLinks = c => { const bare = c.replace(/\b(\d{1,3})\s*fs\b(?:\s*[+-]\s*\d+(?:\.\d+)?\s*(?:%|[a-z]+)?)?/gi, '$1'); return /^#?\d{1,3}(?:\s*(?:[,;&+]|and|[–-](?!\s*\d+\s*-))\s*#?\d{1,3})*$/i.test(bare) ? needsIn(bare) : null; };

// A table's row of titles says what each column holds: “# | Task | Days | After” or “Task Name | Duration | Start | Finish | Predecessors.”
const TITLES = {
  n: /^(?:#|n|id|no\.?|nr\.?|numbers?|steps?|rows?|lines?|task (?:id|#|no\.?|numbers?))$/i,
  name: /^(?:tasks?|names?|task names?|activit(?:y|ies)|action items?|items?|deliverables?|milestones?|to[ -]?dos?|what|descriptions?|task descriptions?)$/i,
  days: /^(?:(?:work|estimated )?(?:days?|hours?|hrs?|weeks?|time|duration|effort)|work days|lengths?|durations?|estimates?|how long|time needed)$/i,
  after: /^(?:after|needs|waits for|depends on|dependenc(?:y|ies)|predecessors?)$/i,
  who: /^(?:who|owners?|task owners?|assigned to|assignees?|resources?|resource names?|responsible|persons?)$/i,
  most: /^priorit(?:y|ies)$/i,
  group: /^(?:groups?|phases?|stages?|sections?|categor(?:y|ies))$/i,
  status: /^(?:status|state|progress|% ?(?:complete|done))$/i,
  note: /^(?:notes?|comments?|remarks?)$/i,
  skip: /^(?:wbs|outline (?:number|level)|(?:task )?mode)$/i,
  notBefore: /^(?:not before|not earlier than|no earlier than|earliest(?: start| date)?)$/i,
  other: /^(?:on|when|starts?|finish|ends?|due|dates?|(?:start|finish|end|due|target) dates?)$/i,
};
function titlesIn(cells) {
  const kinds = cells.map(c => Object.keys(TITLES).find(k => TITLES[k].test(c.replace(/\s*\(.*\)$/, '')))), known = kinds.filter(Boolean).length, first = kinds.includes('name') ? kinds.indexOf('name') : kinds[0] === 'n' ? kinds.indexOf(undefined) : -1;
  if (known < 2 || first < 0 || cells.some(c => /^#?\d/.test(c)) || known < 3 && known < cells.filter(Boolean).length && !['n', 'name'].includes(kinds[0])) return null;
  const unit = title => /\b(?:hours?|hrs?|h)\b/i.test(title) ? 'h' : /\b(?:weeks?|wks?)\b/i.test(title) ? 'w' : 'd';
  return cells.map((title, i) => ({ title, unit: unit(title), kind: i === first ? 'name' : kinds[i] === 'name' ? 'note' : kinds[i] || 'any' }));
}
const STATUS = { done: /^(?:done|completed?|finished|closed|100 ?%)$/i, doing: /^(?:in progress|started|doing|ongoing|under ?way|[1-9]\d? ?%)$/i, hold: /^(?:on hold|paused)$/i, todo: /^(?:not (?:yet )?started|to[ -]?do|open|new|planned|0 ?%)$/i };

const HOW_MUCH = { low: 1, medium: 2, moderate: 2, high: 3 };
const level = s => /\d/.test(s) ? numbersIn(s)[0] : HOW_MUCH[s.toLowerCase().match(/low|medium|moderate|high/)?.[0]];

// Gives { tasks: [{ n, name, days, kind, on, notBefore, group, after, who, priority, note }], risks, assumptions }.
// `from` is the day a date without a year is counted from.
export function readList(text, { perWeek = 5, from = today() } = {}) {
  const out = { tasks: [], risks: [], assumptions: [], drafted: false };
  let group = '', columns = null;                     // columns: what the table's titles say
  // An AI’s answer often has a sentence before and after the list. If there’s a code block, only that counts;
  // if the lines are “1 | name | …”, the ones without a | are only talk (headings stay).
  const all = String(text || ''), blocks = [...all.matchAll(/```[^\n]*\n([\s\S]*?)(?:```|$)/g)].map(m => m[1]).filter(b => b.trim());
  const lines = (blocks.length ? blocks.join('\n') : all).split(/\r?\n/);
  const inColumns = out.drafted = lines.filter(l => /^\s*\|?\s*#?\d+\s*\|/.test(l)).length > 1;
  for (const raw of lines) {
    let s = raw.replace(/[\u200b\ufeff]/g, '').replace(/\*\*|__/g, '').trim();
    if (!s || /^```/.test(s) || /^[-=_*|:\s]+$/.test(s)) continue;
    if (inColumns && !s.includes('|') && !s.startsWith('#')) continue;
    const piped = /^\|/.test(s); if (piped && columns?.piped !== false) s = s.slice(1);           // a | on the outside isn't a column
    s = s.replace(/\|$/, '').trim();

    // “# The food” is a heading. “#1 Buy plates” and “# | Task | Days” aren't.
    const heading = !/^#+\s*\|/.test(s) && s.match(/^#+(?!#|\d)\s*(.+)$/) || (!s.includes('|') && s.match(/^([^:]{1,60}):$/));
    if (heading) { group = heading[1].replace(/^\d+[.)]\s*/, '').replace(/:$/, '').trim(); continue; }

    let cells = (s.includes('|') ? s.split('|') : raw.includes('\t') ? raw.replace(/\s+$/, '').split('\t') : [s]).map(c => c.replace(/\*\*|__/g, '').trim());
    if (!s.includes('|') && !columns) while (cells.length > 1 && !cells[0]) cells.shift();         // a line that's only pushed in
    const titles = cells.length > 1 && titlesIn(cells); if (titles) { columns = titles; columns.piped = piped; continue; }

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

    const t = { n: null, name: '', days: null, kind: 'work', on: null, notBefore: null, group, status: null, after: null, who: '', priority: null, note: '' };
    const setDay = (word, text) => { t[/^(on)?$/i.test(word) ? 'on' : 'notBefore'] = toDate(text, from); };
    const note = text => { t.note = t.note ? `${t.note}\n${text}` : text; }, me = who => who.replace(/^(?:me|myself|i|you)$/i, 'Me');        // to an AI, “you” is the person who asked
    // A cell says what it is by itself, and in a table the title above it settles the rest. `may` asks: could this cell be that?
    const spare = [];                                 // dates and other things under a title: they go into the note, unless an event needs its day
    const readCell = (c, { kind, title, unit = 'd' } = {}) => {
      const may = what => !kind || kind === what || kind === 'any' && !columns.some(x => x.kind === what);
      if (kind === 'skip') return;
      if (noneCell.test(c)) { if (!kind || kind === 'after') t.after ??= []; return; }
      if (kind === 'n') { const n = c.match(/^#?(\d{1,3})[.)]?$/); if (n) t.n = +n[1]; return; }
      if (kind === 'who') { t.who = me(c); return; }
      if (kind === 'group') { t.group = group = c; return; }
      if (kind === 'status' && (t.status = Object.keys(STATUS).find(k => STATUS[k].test(c)) || null)) return;
      if (kind === 'note') return note(c);
      if (kind === 'status') return note(`${title}: ${c}`);
      // “on April 17,” “after 1, not before April 3,” “on April 17 (Saturday), 3 pm.” But “Ask him about the sale on March 3” is a note, and so is “On March 3 Bob is away.”
      const d = c.match(dayInCell), rest = d && c.replace(d[0], ' ').replace(/^[\s,;(]+|[\s,;)]+$/g, ''), plain = d && isPlain(rest);
      if (d && (plain || d.index === 0 && (!/^on$/i.test(d[1]) || /^event\b/i.test(name) || kind === 'other' || /^(?:at\b|from\b|all day|\d)/i.test(rest) || onlyWeekday.test(rest)))) { setDay(d[1], d[2]); return !rest || onlyWeekday.test(rest) ? undefined : plain ? readCell(rest, { kind, title, unit }) : note(rest); }
      if (kind === 'notBefore' && toDate(c, from)) { t.notBefore = toDate(c, from); return; }
      if (kind === 'other' || kind === 'notBefore') { spare.push([title, c]); return; }
      const long = may('days') && t.days === null && c.match(lengthOnly), number = (!kind || kind === 'days') && t.days === null && c.match(/^(?:\d+(?:\.\d+)?\s*[-–]\s*)?(\d+(?:\.\d+)?)$/);
      const links = may('after') && (linksIn(c) || (kind === 'after' || !kind && !number) && onlyLinks(c)), most = may('most') && !t.priority && c.match(mostCell), who = c.match(/^(?:who|owner|assigned to|by)\s*:?\s+(.+)$/i);
      if (long) t.days = toDays(long[1], long[2], perWeek);
      else if (number) t.days = toDays(number[1], unit, perWeek);
      else if (links) t.after = links;
      else if (most) { t.priority = most[1].toLowerCase(); if (most[2]) note(most[2]); }
      else if (!kind && !t.who && (who && !/^by\b.*\d/i.test(c) || t.priority && isWho(c))) t.who = me(who ? who[1] : c);
      else note(title ? `${title}: ${c}` : c);
    };
    let name = '';
    if (columns && cells.length > 1) { const at = columns.findIndex(x => x.kind === 'name'); name = cells[at] || ''; cells.forEach((c, i) => { if (c && i !== at) readCell(c, columns[i]); }); cells = []; }
    else { if (cells.length > 1 && /^#?\d{1,3}[.)]?$/.test(cells[0])) t.n = numbersIn(cells.shift())[0]; name = cells.shift(); }
    const lead = name.replace(/^[\s>*•·–—+-]+/, '').replace(/^\[[ xX]?\]\s*/, '').match(/^(?:\(?(\d{1,3})[.):\]]|#(\d{1,3})[.):\]]?)\s+(.*)$/);
    if (lead) { t.n ??= +(lead[1] || lead[2]); name = lead[3]; }
    name = name.replace(/^[\s>*•·–—+-]+(?=\S)/, '').replace(/^\[[ xX]?\]\s*/, '');

    for (const c of cells) if (c) readCell(c);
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
    const its = t.kind === 'event' && !t.on ? spare.findIndex(([, c]) => toDate(c, from)) : -1; if (its >= 0) t.on = toDate(spare.splice(its, 1)[0][1], from);
    for (const [title, c] of spare) note(`${title}: ${c}`);
    if (t.on) t.kind = 'event';                       // “on April 17”: it happens on a set day
    if (t.kind === 'milestone') t.days = 0; else if (t.kind === 'event') t.days ||= 1;
    out.tasks.push(t);
  }
  return out;
}

// The number each task goes by (“after 2”): the one in the list first, then its place in it.
const byNumber = tasks => { const at = new Map(), put = (n, i) => { if (!at.has(n)) at.set(n, i); }; tasks.forEach((t, i) => { if (Number.isInteger(t.n)) put(t.n, i); }); tasks.forEach((t, i) => { if (!Number.isInteger(t.n)) put(i + 1, i); }); return at; };

// Turns what was read into real tasks. If the list says nothing about order, each task waits for the one above it.
// “unsure” says who set the order, until somebody has checked it: the app, or a draft that came in columns.
export function makeTasks(read, { who = 'Me' } = {}) {
  const chained = !read.tasks.some(t => t.after !== null);
  // A name that's too long to be one keeps its beginning, and all of it goes into the task's note.
  const short = t => t.name.length <= 140 ? {} : { name: `${t.name.slice(0, 120).replace(/\s+\S*$/, '')}…`, note: [t.name, t.note].filter(Boolean).join('\n') };
  const made = read.tasks.map(t => cleanTask({ ...t, ...short(t), id: uid('t'), who: t.who || who, priority: t.priority || 'must', needs: [] }));
  const at = byNumber(read.tasks); let lost = 0;
  const linked = made.map((t, i) => {
    if (chained) return { ...t, needs: i ? [made[i - 1].id] : [] };
    const needs = (read.tasks[i].after || []).map(n => made[at.get(n)]?.id).filter(id => id && id !== t.id || !++lost);
    return { ...t, needs };
  });
  const { tasks, broken } = cleanLinks(linked);
  return { tasks, unsure: tasks.length < 2 ? undefined : chained ? 'app' : read.drafted ? 'draft' : undefined, lost, broken };
}

// ---------- What somebody typed, and what an AI made of it ----------
// Where each typed task is in an AI's list, or -1. It's there when a single task has most of its words, so “Ana puts up the shelves”
// is found in “Put up the shelves,” for Ana. What was reworded more than that, or split in two, counts as not there.
const SMALL = /^(?:a|an|the|to|for|of|and|in|on|at|with|from|my|our)$/, plain = s => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim(), wordsOf = s => plain(s).split(' ').filter(w => !SMALL.test(w));
const alike = (a, b) => { let i = 0; while (i < a.length && a[i] === b[i]) i++; const short = Math.min(a.length, b.length); return a === b || i >= Math.max(i === short ? 2 : 4, short * .7); };      // “puts” is like “put,” and “invites” like “invitations”
export function findTyped(typed, list) {
  const has = list.map(t => [plain(t.name), wordsOf(`${t.name} ${t.who || ''}`)]);
  return typed.map(t => {
    const n = plain(t.name), words = wordsOf(t.name); if (!n) return -1;
    const same = has.findIndex(([name]) => name === n), holds = has.findIndex(([name]) => name.includes(n)), hits = has.map(([, its]) => words.filter(w => its.some(i => alike(w, i))).length), most = Math.max(...hits);
    return same >= 0 ? same : holds >= 0 ? holds : most > 0 && most >= words.length * .7 ? hits.indexOf(most) : -1;
  });
}
export const notThere = (typed, list) => { const at = findTyped(typed, list); return typed.filter((t, i) => at[i] < 0 && plain(t.name)); };
// What an AI wrote, with everything back in it that somebody typed about a task: the AI's form has no place for a note, and an AI may
// change a length or forget who does it. A task that was reworded only gets its note back. (Both are what readList gives.)
export function keepTyped(typed, drafted) {
  const at = findTyped(typed.tasks, drafted.tasks), tasks = drafted.tasks.map(t => ({ ...t })), risk = r => plain(r.text);
  typed.tasks.forEach((t, i) => {
    const to = tasks[at[i]]; if (!to) return;
    if (t.note) to.note = [to.note, t.note].filter(Boolean).join('\n');
    if (plain(to.name) !== plain(t.name)) return;
    if (t.kind !== 'work') to.kind = t.kind;
    for (const what of ['days', 'who', 'on', 'notBefore', 'priority', 'status']) if (t[what] || t[what] === 0) to[what] = t[what];
  });
  const more = (its, mine, says) => [...its, ...mine.filter(x => !its.some(y => says(y) === says(x)))];
  return { ...drafted, tasks, risks: more(drafted.risks, typed.risks, risk), assumptions: more(drafted.assumptions, typed.assumptions, plain) };
}
// Lines with the typed tasks an AI's list doesn't have, to go at its end. If somebody typed what comes first, that's said in the list's own numbers.
export function linesFor(typed, list) {
  const at = findTyped(typed, list), places = byNumber(typed), number = (t, i) => t.n ?? i + 1; let last = Math.max(0, ...list.map(number));
  const mine = typed.map((t, i) => at[i] >= 0 ? number(list[at[i]], at[i]) : plain(t.name) ? ++last : null);
  return typed.flatMap((t, i) => {
    if (at[i] >= 0 || !mine[i]) return []; const after = (t.after || []).map(n => mine[places.get(n)]).filter(n => n && n !== mine[i]);
    return [[mine[i], `${{ milestone: 'Milestone: ', event: 'Event: ' }[t.kind] || ''}${t.name}`, t.days === null ? '' : `${t.days} days`, after.length ? `after ${after.join(', ')}` : 'none', t.priority || 'must', t.who || null, t.on && `on ${t.on}`, t.notBefore && `not before ${t.notBefore}`].filter(x => x || x === '').join(' | ')];
  });
}

// Where new tasks go in a project that has some already: above the finish line, if the list ends with a milestone or an event.
// While the order is still the app's guess (each task waits for the one above it), the guess goes on for them, too.
export function addTasks(p, made) {
  const open = p.tasks.filter(t => t.status === 'todo' || t.status === 'doing'), last = open.at(-1), end = last && (last.kind === 'milestone' || last.kind === 'event') ? last : null, above = end ? open.at(-2) : last;
  const guess = p.unsure === 'app' && (made.unsure === 'app' || made.tasks.length < 2), i = end ? p.tasks.indexOf(end) : p.tasks.length;
  const tasks = [...p.tasks.slice(0, i), ...made.tasks.map((t, k) => guess && above && !k && !t.needs.length ? { ...t, needs: [above.id] } : t), ...p.tasks.slice(i)], newest = made.tasks.at(-1)?.id;
  return guess && end && newest && !wouldLoop(tasks, end.id, newest) ? tasks.map(t => t.id === end.id ? { ...t, needs: [...t.needs, newest] } : t) : tasks;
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
