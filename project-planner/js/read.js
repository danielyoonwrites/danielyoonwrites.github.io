// Turns a typed or pasted list into tasks, and writes the plan out again (as text to send, and as a calendar file).
// No page code here, so it can be tested on its own.

import { addDays, isDate, today, day as dayText, daysText, wouldLoop, DAY } from './engine.js?v=10';
import { uid, cleanTask, cleanLinks, cleanDays, LONGEST } from './store.js?v=10';

// ---------- Reading a list ----------
// One rule stands over all of this: nothing goes missing without a word. What can't be read as a length, a day, a link or a person stays in the
// name or goes into the task's note. A line that gives no task at all is in `rest` or `unread`, and whoever asks for the list shows that.

const NUMBER = { half: 0.5, quarter: 0.25, a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, '½': 0.5, '¼': 0.25, '¾': 0.75 };
const FIGURE = String.raw`(?:\d+(?:[.,]\d+)?(?:\s*[½¼¾]|\s+[13]\/[24])?|[13]\/[24]|[½¼¾])`, WORD = 'an?|one|two|three|four|five|six|seven|eight|nine|ten';
const AMOUNT = String.raw`(?:(?:${FIGURE}|${WORD})(?:\s+and\s+(?:a\s+)?(?:half|quarter))?|half an?|a quarter of an?|quarter|half)`;
// “2-3 days” and “two or three days” count as the longer one, because most guesses are too short.
const LENGTH = String.raw`(?:${FIGURE}[-–—]|(?:${FIGURE}|${WORD})\s+(?:to|or)\s+)?(${AMOUNT})[\s-]*(?:(?:work|working|business|week|calendar|elapsed|full|whole|more)[\s-]*)?(d|days?|w|wks?|weeks?|h|hrs?|hours?|mins?|minutes?|months?)`;
const ABOUT = String.raw`(?:about |around |roughly |approx(?:\.|imately)? |ca\.? |~ ?|≈ ?|at least |at most |up to |no more than )?`;
// “after 2, 5,” “after 1, 2, and 3,” “after tasks 1-3.” But 7,521 isn't 7 and 521.
const TASKS = String.raw`#?\d{1,3}(?!\d)(?:(?:\s*(?:,\s*and|,(?!\d{3}(?!\d))|and|&|\+|[-–])\s*|\s+)#?\d{1,3}(?!\d))*`;

// The end of a line: a name, a gap, what's read, and maybe a bracket that closes. The name never ends with something that belongs to the gap, so
// there's only one way to split a line. (With more than one, a long row of dashes would keep a phone busy for seconds.)
const atEnd = (what, start = '') => new RegExp(String.raw`^(${start}.*?[^\s,;:(\[–—-])([\s,;:(\[–—-]+)${what}[)\]]?$`, 'i');
// “5 days waiting,” “5 days of waiting,” “wait 5 days”
const waitAtEnd = atEnd(String.raw`(?:${ABOUT}${LENGTH}\s+(?:of\s+)?wait(?:ing)?(?:\s+time)?|wait(?:ing)?\s+${ABOUT}${LENGTH})\.?`);
// “Wait 3 days for the glue,” “Let it dry for 24 hours before the second coat,” “Allow a day for it to dry”
const lengthInside = new RegExp(String.raw`^(.*?\S)\s+(?:for\s+)?((?:another\s+)?${ABOUT}${LENGTH})(?![\p{L}\p{N}])(\s*\S.*)$`, 'iu');
const lengthAtEnd = atEnd(String.raw`${ABOUT}${LENGTH}\.?`), lengthOnly = new RegExp(`^${ABOUT}${LENGTH}[.?]?$`, 'i');
const afterAtEnd = atEnd(String.raw`(?:after|needs|waits for|depends on)\s*(?:(?:tasks?|steps?|lines?|numbers?)\s*)?(${TASKS})\.?`);
// What's left of the name then. “Paint (Sam, 2 days)” leaves “Paint (Sam,” so the bracket is closed again.
const closed = name => name.replace(/\(([^()]*)$/, '($1)').replace(/\[([^[\]]*)$/, '[$1]');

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
  return two ? toNumber(two[1]) + toNumber(two[2]) : part ? part[1] / part[2] : /quarter/.test(a) ? 0.25 : /half/.test(a) ? 0.5 : a in NUMBER ? NUMBER[a] : parseFloat(a.replace(/,(?=\d{3}(?!\d))/g, '').replace(',', '.'));          // “1,200” is a lot, and “1,5” is one and a half
}
// How long something takes, in days, for each kind of task. Which kind this one is, is often clear only later (settleKind).
//   work    goes by the work days: a week is as many as the project has in one, a day has eight hours, and “7 calendar days” are a week's work days
//   wait    goes on around the clock, weekends too: a week is 7 days, and so are “5 business days”
//   event   takes the days it's on: a week is 7 of them, “6 business days” have a weekend in between, and it fills its day after eight hours
// `said` is where the length was read, with the word that says which days they are: “5 business days,” or “Days (business)” in a title. `named` is the number
// somebody meant, if the app may count another one: with such a word, and from 24 hours on, because that can be a day or three days of work.
// 0 is a length, too: that's a milestone. A kind the app has no room for (“500 days”) gets null, and if none of them has room, there's no length.
function toDays(amount, unit, said, perWeek) {
  const n = toNumber(amount), u = unit.toLowerCase(), hours = u[0] === 'h' ? n : /^mi/.test(u) ? n / 60 : null;
  const which = said.match(/\b(work(?:ing)?|business|week|calendar|elapsed)[\s-]*d(?:ays?)?\b/i) || said.match(/\((?:in )?(work(?:ing)?|business|week|calendar|elapsed)(?:[\s-]*days?)?\)/i), calendar = /^[ce]/i.test(which?.[1]), business = which && !calendar;
  const inDays = (perWeek, byHours, byDays) => cleanDays(hours !== null ? Math.max(0.25, Math.ceil(byHours * 4 - 1e-9) / 4) : u[0] === 'w' ? n * perWeek : /^mo/.test(u) ? Math.round(n * perWeek * 52 / 12) : byDays);
  const as = n === 0 ? { work: 0, wait: 0, event: 0 } : {
    work: inDays(perWeek, hours / 8, calendar ? Math.ceil(n * perWeek / 7) : n),
    wait: inDays(7, hours / 24, business ? Math.ceil(n * 7 / 5) : n),
    event: inDays(7, Math.max(Math.min(1, hours / 8), hours / 24), business ? n + 2 * (Math.ceil(n / 5) - 1) : n) };
  return Object.values(as).some(x => x !== null) ? { ...as, named: which && u[0] === 'd' ? n : hours >= 24 ? as.wait : null } : null;
}

// A day, the way people and AIs write it: 2027-04-17, April 17, Sat, Apr 17, 2027. Without a year it's the next one there is. (“April 17, 1800” is a time.)
// Whole names and the usual short ones only: “Work on Marketing 2” isn't March 2.
const MONTH = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const MONTHS = 'jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?', WEEKDAYS = 'sun(?:day)?|mon(?:day)?|tues?(?:day)?|wed(?:nesday)?|thu(?:rs?)?(?:day)?|fri(?:day)?|sat(?:urday)?';
const DATE = String.raw`(?:(?:${WEEKDAYS})\.?,?\s+)?(?:20\d{2}-\d{2}-\d{2}|(?:${MONTHS})\.?\s+\d{1,2}(?:st|nd|rd|th)?\b(?:,?\s+20\d{2}\b)?)`, ON = 'on|not before|no earlier than|not earlier than';
const anyDate = new RegExp(DATE, 'gi'), onlyDate = new RegExp(`^(?:(?:${ON}|by|due)\\s+)?${DATE}$`, 'i'), dayInCell = new RegExp(`(?:^|[\\s,;(])(${ON})\\s+(${DATE})[)\\]]?`, 'i');
const dayAtEnd = atEnd(String.raw`(${ON})\s+(${DATE})\.?`), eventDay = atEnd(`()(${DATE})`, String.raw`event\s*:`);          // “Event: Easter service, March 28”
function toDate(text, from) {
  const iso = text.match(/\b20\d{2}-\d{2}-\d{2}/), m = text.match(/([a-z]{3})[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s+(20\d{2}))?$/i);
  const make = year => `${year}-${String(MONTH.indexOf(m[1].toLowerCase()) + 1).padStart(2, '0')}-${m[2].padStart(2, '0')}`;
  const d = iso ? iso[0] : !m ? '' : m[3] ? make(m[3]) : make(+from.slice(0, 4)) >= from ? make(+from.slice(0, 4)) : make(+from.slice(0, 4) + 1);
  return isDate(d) ? d : null;
}
const onlyWeekday = new RegExp(`^(?:a )?(?:${WEEKDAYS})\\.?$`, 'i');
const numbersIn = s => (s.replace(anyDate, ' ').match(/\d+/g) || []).map(Number);
// “after 2, 5” and “after 1-3,” which is 1, 2 and 3
const needsIn = s => [...new Set(numbersIn(s.replace(anyDate, ' ').replace(/(\d+)\s*[-–]\s*(\d+)/g, (_, a, b) => +a < +b && b - a < 100 ? Array.from({ length: b - a + 1 }, (_, i) => +a + i).join(' ') : `${a} ${b}`)))];

// ---------- What a cell of a table can say ----------
// Anything else is a note, and stays whole: “Needs 2 people,” “Ask Bob about the sale on March 3.”
const NUMBERS = String.raw`(?:\s*(?:tasks?|steps?|lines?|and|or|#|&|\+|,|;|–|—|-|\d{1,3}(?!\d)))+`;
const afterCell = new RegExp(`^(after|needs|waits for|depends on|predecessors?)\\s*:?(${NUMBERS})\\s*(.*)$`, 'i'), noneCell = /^(?:(?:after|needs|depends on)\s+)?(?:none|nothing|n\/a|-|–|—)$/i;
const linksIn = c => { const m = c.match(afterCell); if (!m || !/\d/.test(m[2])) return null;                        // “after 3 (once it’s dry)” is a link, “after 5 pm” and “after 2 days” aren't
  return !m[3] || /^[(.]/.test(m[3]) || /^after$/i.test(m[1]) && !/^(?:[ap]\.?m\b|o['’]clock|:\d|\.\d|(?:d|h|w|m)(?:ays?|ours?|rs?|eeks?|ks?|in|onths?)\w*\b)/i.test(m[3]) ? needsIn(m[2]) : null; };
// What's behind the numbers belongs in the note, unless it only says that they have to be finished: “after 3 (once it's dry),” “after 3 is done”
const besideLinks = c => c.match(afterCell)[3].replace(/^[\s(.,;]+|[\s).]+$/g, '').replace(/^(?:(?:is|are|has been|have been|gets?)\s+)?(?:done|finished|completed?|ready|over)$/i, '');
const mostCell = /^(must|should|could)(?:[\s-]+(?:have|do))?(?:\s*[(,;:–—-]\s*(.*?)\)?)?$/i;
// Somebody: Sam, Ana Lee, Sam and Ana, mom, the caterer. Other small words are more likely a note (“urgent,” “see the folder”).
const NAME = /^[\p{Lu}\p{Lo}][\p{L}\p{M}'’.-]*(?:\s+(?:(?:and|&)\s+)?[\p{Lu}\p{Lo}][\p{L}\p{M}'’.-]*){0,3}$/u, SOMEBODY = /^(?:(?:my|our|the)\s+)?(?:mom|mum|dad|parents|wife|husband|sister|brother|son|daughter|grand(?:ma|pa|parents)|friends?|neighbors?|boss|team|volunteers?)$|^(?:the|my|our)\s+\p{Ll}+(?:er|or|ist|ian|lord|lady)$/iu;
const isWho = c => NAME.test(c) || SOMEBODY.test(c), whoCell = /^(?:(?:who|owner|assigned to)\s*:\s*|(?:who|owner|assigned to|by)\s+)(.+)$/i;
const isPlain = c => !c || lengthOnly.test(c) || noneCell.test(c) || mostCell.test(c) || linksIn(c) !== null;
// Only numbers: “3,” “3, 5,” “2-4,” or “3FS+2 days,” the way planning programs write “after 3.” A date or “1.2” isn't one.
const onlyLinks = c => { const bare = c.replace(/\b(\d{1,3})\s*fs\b(?:\s*[+-]\s*\d+(?:\.\d+)?\s*(?:%|[a-z]+)?)?/gi, '$1'); return /^#?\d{1,3}(?:\s*(?:[,;&+]|and|[–-](?!\s*\d+\s*-))\s*#?\d{1,3})*$/i.test(bare) ? needsIn(bare) : null; };
const bareNumber = /^(?:\d+(?:\.\d+)?\s*[-–]\s*)?(\d+(?:\.\d+)?)$/, bareLength = new RegExp(`^${ABOUT}(?:${FIGURE}\\s*[-–]\\s*)?(${FIGURE})$`, 'i');          // the second one is for a cell that has “Days” above it
const STATUS = { done: /^(?:done|completed?|finished|closed|100 ?%|yes|true|x|[✓✔☑☒✅]\ufe0f?)$/i, doing: /^(?:in progress|started|doing|ongoing|under ?way|[1-9]\d? ?%)$/i, hold: /^(?:on hold|paused)$/i, todo: /^(?:not (?:yet )?(?:started|done)|to[ -]?do|open|new|planned|0 ?%|no|false|☐)$/i };
const statusOf = c => Object.keys(STATUS).find(k => STATUS[k].test(c)) || null, statusCell = /^(?:done|completed?|finished|in progress|not (?:yet )?started|on hold|to[ -]?do)$/i;          // the second one is sure enough without a title
// Nobody's task, but a title for the lines below: “Week 1,” “Monday,” “January 9,” “6 months before,” “Day of the wedding.” In a table, so is a row that only shouts (“DECORATIONS”).
const SECTION = new RegExp(String.raw`^(?:(?:week|day|month|phase|stage|part|section|sprint)\s*#?(?:\d{1,2}|[a-d]|[ivx]{1,4}|${WORD})|(?:${FIGURE}(?:\s*[-–]\s*${FIGURE})?|${WORD})\s+(?:days?|weeks?|months?)\s+(?:before|after|out|to go|ahead|prior)\b.{0,30}|(?:the )?(?:day|week|month|night|morning) (?:of|before|after)\b.{0,30}|(?:${WEEKDAYS})s?|${DATE})$`, 'i');
// “3.” and nothing else. (Letters of any language count: “2. 물 사기” is a task.)
const onlyNumber = /^[^\p{L}\p{N}]*\d{1,3}[^\p{L}\p{N}]*$/u;
// Words that can be what to do. A day, a time, “Week 1” and “2 days” aren't. One letter is a word in some languages (물).
const onlyTime = /^\d{1,2}(?:[:.]\d{2})?\s*(?:[ap]\.?m\.?)?(?:\s*[-–]\s*\d{1,2}(?:[:.]\d{2})?\s*(?:[ap]\.?m\.?)?)?$/i, isTime = c => onlyTime.test(c) && /\d:\d|[ap]\.?m/i.test(c);
const isWords = c => /^\P{N}*(?:\p{L}{2}|\p{Lo})/u.test(c) && !isPlain(c) && !onlyDate.test(c) && !SECTION.test(c) && !isTime(c);
const shouts = c => !/\p{Ll}/u.test(c) && (c.match(/\p{Lu}/gu) || []).length > 3;
// What can stand in front of a task: bullets, and a box that may be ticked. (Word puts a tab after a bullet, and a spreadsheet writes its boxes as TRUE and FALSE.)
const BULLET = '[>*•·‣⁃◦▪▫●○■□➢►▶§–—-]', front = new RegExp(`^(?:\\s|${BULLET}|\\+(?!\\d))*(?:(?:\\[([ x✓]?)\\]|([☐☑☒]))\\s*)?`, 'i'), onlyBullet = new RegExp(`^(?:${BULLET}+|\\+|o)$`, 'i'), box = /^(?:true|false|x|\[[ x✓]?\]|[☐☑☒])$/i, ticked = /^(?:true|x|\[[x✓]\]|[☑☒])$/i;

const HOW_MUCH = { low: 1, medium: 2, moderate: 2, high: 3 };
const levelCell = /^(?:(?:chance|likelihood|probability|impact|severity)\s*:?\s*)?(?:[1-3]|low|medium|moderate|high)?$/i;          // it says how likely or how bad, and nothing else
const level = s => /\d/.test(s) ? numbersIn(s)[0] : HOW_MUCH[s.toLowerCase().match(/low|medium|moderate|high/)?.[0]];

// ---------- A table's titles ----------
// “# | Task | Days | After” or “Task Name | Duration | Start | Finish | Predecessors”: the row of titles says what each column holds.
const TITLES = Object.entries({
  n: String.raw`#|n|id|nos?\.?|nr\.?|num(?:ber)?s?|(?:task|item|step|s|sr)\.? ?(?:id|#|no\.?|numbers?)`,
  step: 'steps?|rows?|lines?|order',                                         // numbers, or what to do
  part: 'sub-? ?tasks?(?: names?)?',
  name: String.raw`(?:my )?tasks?(?: names?| titles?)?|activit(?:y|ies)|actions?|action (?:items?|steps?)|work items?|to[ -]?dos?|things to do|what(?: to do| needs (?:to be done|doing))?|jobs?|chores?`,
  thing: 'items?|titles?|deliverables?|milestones?|events?|subjects?|goals?|topics?|assignments?',
  called: 'names?',
  about: '(?:task )?descriptions?|summary',
  days: String.raw`(?:(?:work(?:ing)?|business|week|calendar|elapsed|planned|est(?:\.|imated)?|# of|nos?\.? of|number of) ?)*(?:days|hours|hrs?|minutes|mins?|weeks|duration|effort|length)(?: needed| required)?|(?:est(?:\.|imated)? )?time needed|estimated time|lengths?|durations?|estimates?|est\.?|how long(?: it takes)?`,
  when: 'day|week|month|hour|times?',                                        // “2 hours” under it is a length, and “9:00” isn't
  after: String.raw`after|needs|waits for|waiting (?:for|on)|depends on|dependenc(?:y|ies)|dependent on|predecessors?|blocked by|prerequisites?`,
  who: String.raw`who|(?:task )?owners?|assigned(?: to)?|assignees?|resources?|resource names?|responsible(?: person| party)?|persons?(?: responsible)?|people|lead|who(?:['’]s| is) (?:doing it|on it|responsible)|volunteers?`,
  most: 'priorit(?:y|ies)|importance',
  group: 'groups?|phases?|stages?|sections?|categor(?:y|ies)|workstreams?|areas?|parts?|part of',
  status: String.raw`status|state|progress|% ?(?:complete|done)|percent complete`,
  ticks: 'done|completed?|finished',                                         // a title only above boxes to tick: “Report | Done” is a task
  type: 'types?|kinds?',
  note: 'notes?|comments?|remarks?|details?',
  skip: String.raw`wbs|outline (?:number|level)|(?:task )?mode`,             // a planning program's own columns
  notBefore: 'not before|not earlier than|no earlier than|earliest(?: start| date)?',
  other: String.raw`on|when|starts?|finish|ends?|due|by|deadlines?|dates?|(?:start|finish|end|due|target|completion) dates?|costs?|prices?|budgets?|amounts?|totals?|actuals?|spent|paid|qty|quantit(?:y|ies)|units?|locations?|places?|where|rooms?|links?|urls?|websites?|e-?mails?|phones?(?: numbers?)?|contacts?|teams?|departments?|vendors?|suppliers?|stores?|reasons?|why|how|tags?|labels?`,
}).map(([kind, words]) => [kind, new RegExp(`^(?:${words})$`, 'i')]);
const titleOf = c => { const bare = c.replace(/\s*\(.*\)$/, '').replace(/[\s:?*]+$/, ''); return bare && TITLES.find(([, words]) => words.test(bare))?.[0]; };
const NAMES = ['part', 'name', 'thing', 'called', 'about'];          // which one of them has the tasks: “Subtask” rather than “Task,” and “Task” rather than “Name”

// Gives the columns, [{ title, kind, unit }], or null if this row is a task. `first`: nothing with columns stands right above it. In the middle of a table,
// only a row in which every title is known starts a new one. `rows`: gives the rows below.
function titlesIn(cells, first, rows) {
  const kinds = cells.map(titleOf); if (!kinds.some(Boolean) || cells.some(c => /^#?\d/.test(c))) return null;                 // “1 | Paint” is a task
  const under = rows().map(r => cells.map((c, i) => r[i] || '')), has = (i, test) => under.some(r => r[i] && test(r[i])), only = (i, test) => under.every(r => !r[i] || test(r[i])), tick = c => box.test(c) || /^(?:yes|no|[✓✔✅]\ufe0f?)$/i.test(c);
  kinds.forEach((k, i) => {
    if (k === 'step') kinds[i] = under.filter(r => /\p{L}{2}|\p{Lo}/u.test(r[i])).length > under.length / 2 ? 'thing' : 'n'; else if (k === 'when') kinds[i] = has(i, c => lengthOnly.test(c)) || /\((?:in )?(?:days?|hours?|hrs?|h|weeks?|min(?:ute)?s?)\)/i.test(cells[i]) ? 'days' : 'other';
    else if (k === 'ticks') kinds[i] = has(i, tick) && only(i, tick) ? 'status' : undefined; else if (!cells[i] && !i && under.length && only(i, c => /^#?\d{1,3}[.)]?$/.test(c))) kinds[i] = 'n';
  });
  const filled = cells.flatMap((c, i) => c ? [i] : []), known = filled.filter(i => kinds[i]), others = known.length > 1 && known.length === filled.length - 1 && !kinds[filled[0]];
  // Which column has the names? If no title says it, it's the first one with a title that isn't known (“# | Chapter | Days”). If all of them are known
  // (“Phase | Who | Days,” “Day | Notes”), it's the first one that has a task's words below it.
  const every = known.length > 1 && known.length === filled.length, like = kind => filled.find(i => kind.test(kinds[i]) && has(i, isWords));
  let at = NAMES.map(k => kinds.indexOf(k)).find(i => i >= 0) ?? -1; if (at < 0 && (kinds[0] === 'n' || others)) at = filled.find(i => !kinds[i]) ?? -1;
  if (at < 0 && first && every) at = like(/^(?:group|other)$/) ?? like(/^note$/) ?? -1; if (at < 0) return null;
  // Two titles that are known are enough, if there's nothing else or the first one is about the task. So is “Task” by itself, above other rows, if the rest could be titles, too.
  const sure = known.length > 2 || known.length > 1 && (others || ['n', ...NAMES].includes(kinds[filled[0]]));
  const alone = under.length > 0 && /^(?:part|name)$/.test(kinds[at]) && filled.length > 1 && filled.every(i => kinds[i] || cells[i].split(/\s+/).length < 4 && !/[\d.!]/.test(cells[i]) && !isPlain(cells[i]));
  if (!every && (!first || !sure && !alone || has(at, c => /^(?:tasks?|milestone|event|wait(?:ing)?)$/i.test(c)))) return null;          // “Task | Paint” above “Wait | It dries” is no title
  // The other ones that could have been the name: what stands before it is what the task is part of, and “Name” is somebody.
  const isIn = new Set(kinds), taken = new Set();
  return cells.map((title, i) => {
    let kind = i === at ? 'name' : kinds[i];
    if (i !== at && NAMES.includes(kind)) kind = kind === 'about' ? 'note' : kind === 'called' ? isIn.has('who') ? 'other' : 'who' : i < at && !isIn.has('group') ? 'group' : 'other';
    if (kind && !/^(?:other|note|skip)$/.test(kind)) { if (taken.has(kind)) kind = 'other'; taken.add(kind); }          // two of a kind: the first one counts, and the second one goes into the note
    return { title: title.replace(/[\s:]+$/, ''), kind: kind || 'any', named: NAMES.includes(kinds[i]), unit: /\b(?:hours?|hrs?|h)\b/i.test(title) ? 'h' : /\b(?:weeks?|wks?)\b/i.test(title) ? 'w' : /\b(?:minutes?|mins?)\b/i.test(title) ? 'min' : 'd' };
  });
}

// ---------- Which lines are the list ----------
// The form an AI is asked for: “1 | name | …”, and “Risk | …” or “Assume | …”. One line can be enough to know it, if everything is in it.
const ROW = /^\s*\|?\s*#?\d+\s*\|/, WHOLE_ROW = new RegExp(String.raw`^\s*\|?\s*#?\d+\s*\|[^|]*\|\s*(?:0|${ABOUT}${LENGTH})\s*\|\s*(?:none|after\b[^|]*?)\s*\|\s*(?:must|should|could)\b`, 'i'), SIDE = /^\s*\|?\s*(?:risk|assume|assumption)s?\s*\|/i, HEADING = /^\s*#/;
const ITEM = new RegExp(`^\\s*(?:${BULLET}|\\(?\\d{1,3}[.)]|\\[[ x✓]?\\]|[☐☑☒✅✔✓]\ufe0f?)\\s+\\S`, 'i');
// In rows from a spreadsheet, a cell that has a line break in it comes in quotes. It's still one cell.
const inOneLine = text => text.includes('\t') ? text.replace(/(^|[\t\n])"((?:[^"]|"")*)"(?=[\t\r\n]|$)/g, (_, before, cell) => before + cell.replace(/""/g, '"').replace(/\s*\n\s*/g, ' ')) : text;
// Every line that says something, without bold and invisible letters, and whether it's in a code block. The ``` around a block isn't always on
// its own line, and a long answer can come in two parts: a block that never ends, and then another one.
function linesOf(text) {
  const said = inOneLine(String(text || '')).replace(/[\u200b\ufeff]/g, '').split(/\r?\n/).filter(l => l.trim()), pushedIn = l => l === undefined ? 0 : l.search(/\S/);
  // “**Food**” is a heading, and so is “1. **Food**” if its list is pushed in below it.
  const raws = said.map((l, i) => { const m = l.match(/^\s*((?:[-*•]|\d{1,3}[.)])\s+)?(?:\*\*|__)([^*_|]{1,140}?):?(?:\*\*|__):?\s*$/); return m && (!m[1] || pushedIn(said[i + 1]) > pushedIn(l)) ? `# ${m[2].replace(/^\d{1,3}[.)]\s*/, '')}` : l.replace(/\*\*|__/g, ''); }), all = []; let inside = false;
  const add = line => { if (/[\p{L}\p{N}\p{Extended_Pictographic}]/u.test(line)) all.push({ line, inside }); };          // “-----” says nothing
  raws.forEach((raw, i) => {
    const starts = raw.match(/^\s*```(?!.*```)(.*)$/), ends = !starts && inside && raw.match(/^((?:(?!```).)+)```\s*$/); if (!starts && !ends) return add(raw);
    if (ends) add(ends[1]); const word = starts && /^\s*[\w-]*\s*$/.test(starts[1]), [next = '', after = ''] = [...(starts && !word ? [starts[1]] : []), raws[i + 1], raws[i + 2]];
    inside = !inside || !!starts && (word && !!starts[1].trim() || ROW.test(next) || HEADING.test(next) && ROW.test(after)); if (starts && !word) add(starts[1]);
  });
  return all;
}
// An AI's answer often has a sentence before and after the list. If the list is in a code block, only the block counts; a block with something else
// in it doesn't. `form` says where the text comes from:
//   ''        a list that may be anybody's. It's in the AI's form (`drafted`) from two such lines on, or with one whole one.
//   'answer'  copied from an AI chat. Any line in that form is enough, and if there's none, it's read like any other list.
//   'only'    from the button. Nothing but that form counts, so “Sorry, I need to know more” never becomes a task.
// If an AI writes its tasks with bullets or numbers instead, those count, and not the sentences around them.
function sortOut(text, form, blocks) {
  const all = linesOf(text), rows = all.filter(x => ROW.test(x.line)), sides = all.some(x => SIDE.test(x.line)), drafted = form === 'only' || rows.length > 1 || rows.some(x => WHOLE_ROW.test(x.line)) || form === 'answer' && (rows.length > 0 || sides);
  const items = !rows.length && (sides || form === 'answer') && all.some(x => ITEM.test(x.line)), short = /^\s*(?:[^\s:]+\s+){0,2}[^\s:]+:\s*$/;          // “Food and drinks:” is a heading there, and “Here’s what’s still missing:” isn't
  const theList = rows.length ? ROW : items ? ITEM : drafted ? SIDE : /./, block = blocks && all.some(x => x.inside && theList.test(x.line)), counts = x => (!block || x.inside) && (!drafted && !items || x.line.includes('|') || HEADING.test(x.line) || items && (ITEM.test(x.line) || short.test(x.line)));
  return { all: all.map(x => ({ line: x.line, counts: counts(x) })), drafted };
}
// A line's cells. In “| 1 | Paint |” the | on the outside isn't a column, unless the row of titles had none there (“Who | Task” above “Ana | ” or “ | Paint”).
function cellsOf(line, columns) {
  const s = line.trim(), piped = /^\|/.test(s), inner = columns?.piped === false; if (!s.includes('|')) return { piped, cells: line.split('\t').map(c => c.trim()) };
  return { piped, cells: (inner ? s : s.replace(/^\|/, '').replace(/\|$/, '')).split('|').map(c => c.trim()) };
}

// ---------- One line ----------
// “Risk | The baker may be full | chance 2 | impact 3 | Bake one” gives { risk }, and “Assume | About 12 people are coming” gives { assumption }. A row
// without any words of its own, like “Risks” in a table, gives { title }. Null: it's something else.
function asideIn(cells) {
  const first = cells[0].replace(/^[\s>*•·–—-]+/, ''), tag = first.match(/^(risk|assume|assumption)s?\s*(?::\s*(.*))?$/i); if (!tag) return null;
  const said = [tag[2], ...cells.slice(1)].filter(Boolean), isRisk = /^risk/i.test(tag[1]), at = isRisk ? said.findIndex(x => !levelCell.test(x)) : said.length - 1;
  if (at < 0) return { title: first }; if (!isRisk) return { assumption: said.join(' ') };
  // “chance 2 | impact 3,” or only “2 | 3,” or “high | low”
  const about = said.filter((x, i) => i !== at), named = word => about.find(x => word.test(x)), bare = about.filter(x => /^([1-3]|low|medium|moderate|high)$/i.test(x));
  const chance = named(/^(chance|likelihood|probability)\b/i) ?? bare.shift(), impact = named(/^(impact|severity)\b/i) ?? bare.shift();
  return { risk: { text: said[at], chance: chance && level(chance), impact: impact && level(impact), plan: about.filter(x => x !== chance && x !== impact).join(' ') } };
}

const setDay = (t, word, day) => { t[/^(on)?$/i.test(word) ? 'on' : 'notBefore'] = day; };
// `as` is what toDays() gives, and `said` are the words it came from. If it isn't the same for every kind, the task keeps all of it, because its kind may
// still change (settleKind, keepTyped).
const lengthFor = (kind, as) => as[kind === 'wait' || kind === 'event' ? kind : 'work'];
// The app counts them another way than somebody wrote them (“2 business days” of waiting are 3 on the calendar), or has no room for that many?
// Then the words go into the task's note.
const keepsWords = (as, days) => days === null || as.named !== null && days !== as.named;
function setLength(t, as, said) {
  t.days = lengthFor(t.kind, as); if (as.work !== as.wait || as.work !== as.event) t.as = { ...as, said };
}
// “Cost: 200,” but only once: “Cost 200” under “Cost” stays the way it is.
const titled = (text, title) => title && !text.toLowerCase().startsWith(title.toLowerCase()) ? `${title}: ${text}` : text;

// A cell says what it is by itself, and in a table the title above it settles the rest. What it says goes into the task (t), or into its notes:
// note(text, title, due). `list` is what readList knows about the whole list.
function readCell(t, c, { kind, title, unit = 'd' } = {}, place, note, list) {
  const { columns, drafted, own, many, from, perWeek } = list, me = who => who.replace(/^(?:me|myself|i|you)$/i, 'Me');          // to an AI, “you” is the person who asked
  const may = what => !kind || kind === what || kind === 'any' && !columns.some(x => x.kind === what), say = text => note(text, title);          // could this cell be that?
  if (kind === 'skip') return;
  if (noneCell.test(c)) { if (kind === 'after' || !kind && (drafted || /none/i.test(c))) t.after ??= []; return; }
  if (kind === 'n') { const n = c.match(/^#?(\d{1,3})[.)]?$/); if (n) t.n = +n[1]; else if (/\p{L}/u.test(c)) say(c); return; }
  if (kind === 'who') { t.who = me(c); if (c.length > 40) say(c); return; }
  if (kind === 'group') { t.group = list.inColumn(c); return; }
  if (kind === 'type') { if (/^(?:milestone|event|wait(?:ing)?)s?$/i.test(c)) t.name = `${c.replace(/s$/i, '')}: ${t.name}`; else if (!/^(?:tasks?|work)$/i.test(c)) say(c); return; }
  if (kind === 'status') { t.status = statusOf(c); if (!t.status) say(c); return; }
  if (kind === 'note') return note(c);
  // “on April 17,” “after 1, not before April 3,” “on April 17 (Saturday), 3 pm.” But “Ask him about the sale on March 3” is a note, and so is “On March 3 Bob is away.”
  const d = c.match(dayInCell), day = d && !t.on && !t.notBefore && toDate(d[2], from), more = day && c.replace(d[0], ' ').replace(/^[\s,;(]+|[\s,;)]+$/g, ''), plain = day && isPlain(more);
  if (day && (plain || d.index === 0 && (!/^on$/i.test(d[1]) || /^event\b/i.test(t.name) || kind === 'other' || /^(?:at\b|from\b|all day|\d)/i.test(more) || onlyWeekday.test(more)))) {
    setDay(t, d[1], day); return !more || onlyWeekday.test(more) ? undefined : plain ? readCell(t, more, { kind, title, unit }, place, note, list) : note(more); }
  if (kind === 'notBefore' && toDate(c, from)) { t.notBefore = toDate(c, from); return; }
  if (kind === 'other' || kind === 'notBefore') return note(c, title, toDate(c, from));          // an event may need this day
  const long = may('days') && t.days === null && c.match(lengthOnly), number = t.days === null && (kind === 'days' ? c.match(bareLength) : !kind && (drafted || !many.has(place) && c !== '0') && c.match(bareNumber));
  const said = `${c} ${title || ''}`, length = long ? toDays(long[1], long[2], said, perWeek) : number ? toDays(number[1], unit, said, perWeek) : null, bare = (kind === 'after' || !kind && !number && !/\d,\d{3}(?!\d)/.test(c)) && onlyLinks(c);
  const links = may('after') && !t.after?.length && (linksIn(c) || bare && (kind || drafted || bare.every(n => own.has(n) && n !== t.n)) && bare), most = may('most') && !t.priority && c.match(mostCell), who = c.match(whoCell);
  if (length) setLength(t, number && unit === 'h' ? { ...length, named: null } : length, titled(c, title));          // a number under “Hours” is hours of work
  else if (links) { t.after = links; const more = linksIn(c) && besideLinks(c); if (more) note(more); }
  else if (most) { t.priority = most[1].toLowerCase(); if (most[2]) note(most[2]); }
  else if (!kind && !t.status && statusCell.test(c)) t.status = statusOf(c);
  else if (!kind && !t.who && (who && !/^by\b.*\d/i.test(c) || t.priority && isWho(c) && !statusOf(c))) { t.who = me(who ? who[1] : c); if (t.who.length > 40) note(t.who); }
  else say(c);
}

// What says by its name that it's waiting: “Wait for the permit,” “Waiting time,” “Wait a few days.” But not “Wait tables” or “Waiting list.” And what dries
// or rests while nobody works: “Let the paint dry,” “Allow time for it to set,” “Paint drying,” “Dry overnight.” But not “Let Ana do the rest,” “Look up the
// drying time” or “Buy a drying rack.” And “Rest” by itself is somebody's day off, so nothing else belongs on it.
const DRIES = 'dry|cure|cool(?: down| off)?|soak|harden|marinate|thaw|rise', FULLY = String.raw`(?:\s+(?:completely|fully|well|out|overnight))?$`;
const rests = new RegExp(String.raw`^(?:let\b(?!.*\bknow\b|.*\bthe\s+\S+$).*|(?:allow|leave|wait)\b.*\bto)\s(?:${DRIES}|set|rest|chill|settle|sit|stand)${FULLY}|^(?:${DRIES})${FULLY}`
  + String.raw`|^(?!.*\bthe\s+(?:drying|curing)\b).*\b(?:dries|drying|cures|curing)(?:[\s-]+time)?$|^(?:dry|cure|cool)[\s-]+time$`, 'i');
const waitsFor = /^wait(?:ing)?(?:\s+(?:time|period))?(?:\s+(?:for|until|till|on|to|before|after|while|overnight|an?|another|some|several|at least|about|up to|\d+)\b|\s*[(,;:]|\s+[–—-]\s|\s*[–—]|$)/i, isWait = name => waitsFor.test(name) || rests.test(name);

// A plain line can end with its length, “after 2,” a day, or all of them, in any order: each of them goes from the end of the name into the task.
// `earlier` says whether a number belongs to a task that's further up in the list.
function readEnd(t, { from, perWeek }, earlier) {
  const words = m => m[0].slice(m[1].length + m[2].length).replace(/[)\]]$/, '');          // what stands there, without the gap and the bracket: “60 weeks”
  for (let k = 0; k < 4; k++) {
    // “Run day on April 24.” An AI may say the day here and in its own cell, too: then once is enough.
    const e = t.name.match(dayAtEnd) || t.name.match(eventDay), day = e && toDate(e[4], from); if (day && (!t.on && !t.notBefore || day === (/^(on)?$/i.test(e[3]) ? t.on : t.notBefore))) { t.name = closed(e[1]); setDay(t, e[3], day); }
    // “after 5” after a plain space is only another task if a length comes first, or if the lines have numbers and 5 is one that came before. “Call Mom after 5” is a time.
    const a = t.after === null && t.name.match(afterAtEnd), its = a ? needsIn(a[3]) : []; if (a && (marked(a[2]) || findLength(a[1]) || t.n !== null && its.every(earlier))) { t.name = closed(a[1]); t.after = its; }
    const w = t.days === null && t.name.match(waitAtEnd), waiting = w && toDays(w[3] || w[5], w[4] || w[6], words(w), perWeek); if (waiting?.wait && (w[3] ? isLength(w[1], w[2], w[3], w[4]) : marked(w[2]))) { t.name = closed(w[1]); t.kind = 'wait'; setLength(t, waiting, words(w)); }
    // “Wait a day,” “Wait another 2 days,” “Let it dry for 2 days,” “Let it sit a day”: these words belong to the length. But “Rent a van for 2 days” stays whole.
    const long = t.days === null && t.name.match(lengthAtEnd), length = long ? toDays(long[3], long[4], words(long), perWeek) : null, bare = long && long[1].replace(/(?:\s+for)?(?:\s+another)?$/i, ''), waits = long && (rests.test(bare) || (bare !== long[1] || /^wait(ing)?$/i.test(bare)) && isWait(bare));
    const rest = long && (waits ? bare : closed(long[1])); if (length && (waits || findLength(t.name)) && lengthFor(kindIn(t, rest).kind, length) !== null) { t.name = rest; setLength(t, length, words(long)); }
  }
  // The length can stand inside, too. “Allow 24 hours to dry” becomes “Allow time to dry.”
  const m = t.days === null && t.kind === 'work' && t.name.match(lengthInside), name = m && (/^(?:allow|leave)$/i.test(m[1]) ? `${m[1]} time${m[5]}` : `${m[1]}${m[5]}`);
  if (m && (/^wait(ing)?$/i.test(m[1]) || rests.test(/^(?:allow|leave)$/i.test(m[1]) ? name : m[1]))) { const length = toDays(m[3], m[4], m[2], perWeek); if (length?.wait) { t.name = name; t.kind = 'wait'; setLength(t, length, m[2]); } }
}

// Waiting gets a line of its own. “Paint the wall, 1 day, then wait 2 days” and “Wait a day, then paint” are two tasks each, and so is “Order the tiles and wait
// for them, 5 days.” But in “Permit, wait 2 weeks,” the wait says how long it takes, and “Bake it and let it cool, 3 hours” is one piece of work.
function inSteps(line, how) {
  if (line.length > 500 || !/\b(?:wait|let|allow|leave)\b/i.test(line) || /[|\t]|^\s*#|:\s*$/.test(line) || asideIn([line])) return [line];          // a table's row, a title, or a risk
  const upToGap = s => s.replace(/[\s,;:.(–—-]+$/, ''), hasWords = s => { const own = s.replace(front, ''); return /\p{L}{2}|\p{Lo}/u.test(own) && !isPlain(own); };
  const asWait = s => { const t = { n: null, name: s.replace(front, '').replace(/^\(?\d{1,3}[.)]\s+/, ''), days: null, kind: 'work', on: null, notBefore: null, after: null }; readEnd(t, how, () => false); return kindIn(t, t.name).kind === 'wait' && t; };
  for (const { 0: found, index } of line.matchAll(/\b(?:wait|let|allow|leave|(?:and\s+)?then)\b/gi)) {
    const [, before, joint] = line.slice(0, index).match(/^(.*?)((?:\b(?:and\s+)?then|\band)?\s*)$/is), first = upToGap(before);
    let second = line.slice(index), cut;
    if (/then$/i.test(found)) { second = second.slice(found.length).replace(/^[\s,]+/, ''); cut = asWait(first); }
    else {
      const wait = (joint.trim() || marked(before.slice(first.length))) && asWait(upToGap(second.split(/\bthen\b/i)[0]).replace(/\s+and$/i, ''));
      cut = wait && (findLength(first) || /then/i.test(joint) || wait.days >= 1 && (joint.trim() || !/^wait(ing)?$/i.test(wait.name)));
    }
    if (cut && hasWords(first) && /\p{L}/u.test(second)) return [first, ...inSteps(second, how)];
  }
  return [line];
}

// What kind of task it is: “Wait: the bank,” “The party (event),” “Let the paint dry,” or anything that happens on a set day.
function kindIn({ kind, on }, name) {
  const said = name.match(/^(wait|waiting|milestone|event)\s*:\s*(.+)$/i) || name.match(/^(.+?)\s*\((wait|waiting|milestone|event)\)$/i);
  if (said) { const word = /^(wait|waiting|milestone|event)$/i.test(said[1]) ? 1 : 2; name = said[3 - word]; kind = /^mile/i.test(said[word]) ? 'milestone' : /^event/i.test(said[word]) ? 'event' : 'wait'; if (kind === 'wait' && !/^wait/i.test(name)) name = `Wait: ${name}`; }
  name = name.replace(/[\s,;:(\[–—-]+$/, '').trim(); if (kind === 'work' && isWait(name)) kind = 'wait';
  return { kind: on ? 'event' : kind, name };
}
// Everything about the line is read, so now it's settled. What this kind has no place for goes into its notes: [{ text, due }]. False: there's no name.
function settleKind(t, notes, from) {
  const { kind: by, name } = kindIn(t, t.name), kind = by === 'work' && t.days === 0 ? 'milestone' : by; if (!name) return false;          // no time at all: that's what a milestone is
  t.kind = kind; t.name = /^\p{Ll}\p{Lu}/u.test(name) ? name : name[0].toUpperCase() + name.slice(1);          // “iPhone” stays the way it is
  const due = kind === 'event' && !t.on ? notes.findIndex(x => x.due) : -1; if (due >= 0) t.on = notes.splice(due, 1)[0].due;
  if (t.as) { t.days = lengthFor(kind, t.as); if (kind === 'milestone' || keepsWords(t.as, t.days)) notes.push({ text: t.as.said }); }          // only now is it clear whether weekends count
  if (kind === 'event' && t.notBefore) { notes.push({ text: `Not before ${dayText(t.notBefore, +from.slice(0, 4))}` }); t.notBefore = null; }
  if (kind !== 'work' && t.who && t.who !== 'Me') { notes.push({ text: `Who: ${t.who}` }); t.who = ''; }
  if (kind === 'milestone') { if (t.days && !t.as) notes.push({ text: `Length: ${daysText(t.days * DAY)}` }); t.days = 0; } else if (kind === 'event' && !t.days) { t.days = 1; t.noLength = true; }          // nobody said how long, so it's one day
  return true;
}

// ---------- The whole list ----------
// Gives { tasks: [{ n, name, days, as, kind, on, notBefore, group, after, who, priority, status, note }], risks, assumptions, drafted, rest, unread, bare }.
//   drafted  an AI made it
//   rest     the lines that aren't part of the list (sortOut). They may be tasks by themselves.
//   unread   the lines of the list that can't be a task, like the total of a table
//   bare     headings that have nothing under them
// `from` is the day a date without a year is counted from.
export function readList(text, { perWeek = 5, from = today(), form = '', blocks = true } = {}) {
  const { all, drafted } = sortOut(text, form, blocks), lines = [], more = new Set(), out = { tasks: [], risks: [], assumptions: [], drafted: drafted || form !== '', rest: all.filter(x => !x.counts).map(x => x.line), unread: [], bare: [] };
  for (const x of all) if (x.counts) inSteps(x.line, { from, perWeek }).forEach((step, k) => { if (k) more.add(lines.length); lines.push(step); });          // `more` are the lines that were part of the one above
  // What a number by itself can be, in rows without titles. In a column that has one over 60 in it, none of them is a length (that's money, or how
  // many), and one that isn't a task's own number is no link.
  const own = new Set(), many = new Set();
  for (const line of lines) { const { cells } = cellsOf(line); if (cells.length > 1) cells.forEach((c, i) => { const n = c.match(/^#?(\d{1,3})[.)]?$/); if (!i && n) own.add(+n[1]); if (i && /^\d[\d.,]*$/.test(c) && !(toNumber(c) <= 60)) many.add(i); }); }

  // columns: what the table's titles say. section: the last title that stood by itself. group: what the next task is part of, which is the section,
  // or what a table's own column says. open: a title that has nothing under it yet
  let columns = null, section = '', group = '', open = null, unused = null; const madeBy = [], steps = new Set();          // unused: a row of titles that nothing was read under yet. madeBy: the task each line gave. steps: the tasks that were part of the line above
  const under = (name, level = 9) => { closes(level); section = group = name; open = { name, level }; };
  const inColumn = (name, alone) => { if (open?.column && open.name !== name) closes(); group = section ? `${section}: ${name}` : name; if (alone) open ??= { name, level: 9, column: true }; return group; };
  const closes = (level = 0) => { if (open && level <= open.level && (!drafted || columns)) out.bare.push(open.name); open = null; };          // “# Party” with “## Food” right below it is fine, and so is an AI's own “## Notes”
  const rowsBelow = (i, piped) => lines.slice(i + 1, i + 60).map(x => cellsOf(x, { piped }).cells).filter(c => c.length > 1);

  lines.forEach((raw, i) => {
    const s = raw.trim(), leaveOut = () => { out.unread.push(s); }, newTable = row => { if (unused) out.unread.push(unused); unused = row; }; if (raw.length > LONGEST) return leaveOut();
    // 1. Titles. “# The food” is one, and “#1 Buy plates” and “# | Task | Days” aren't. (From a spreadsheet, there's a tab between them.)
    if (!i && lines.length > 1 && /^(?:my )?(?:tasks?|to[ -]?dos?|(?:task|to[ -]?do|check) ?-?lists?):?$/i.test(s)) return;          // over a list that has only one column
    const heading = !/^#+ *[|\t]/.test(s) && s.match(/^(#+)(?!#|\d)\s*(.{1,140})$/) || !s.includes('|') && s.match(/^()([^:\t]{1,60}):$/);
    if (heading) return under(heading[2].replace(/^\d+[.)]\s*/, '').replace(/:$/, '').trim(), heading[1].length || 9);
    const { cells: row, piped } = cellsOf(raw, columns), above = i ? cellsOf(lines[i - 1]).cells.filter(c => c && !onlyBullet.test(c) && !box.test(c)) : [];
    const titles = row.length > 1 && titlesIn(row, above.length < 2, () => rowsBelow(i, piped)); if (titles) { newTable(s); columns = titles; columns.piped = piped; return; }
    if (columns && columns[0].kind !== 'n' && WHOLE_ROW.test(s)) columns = null;          // an AI's own line under somebody's table
    const filled = row.filter(Boolean), next = () => cellsOf(lines[i + 1] || '', columns).cells;
    if (filled.length === 1 && (SECTION.test(filled[0]) || columns && row.length > 1 && shouts(filled[0]) && rowsBelow(i, piped).some(r => /\p{Ll}/u.test(r[row.indexOf(filled[0])] || '')))) return under(filled[0]);
    if (filled.length === 1 && row.length > 1 && !i && titlesIn(next(), true, () => rowsBelow(1, piped))) return leaveOut();          // the name of the whole table, above its titles

    // 2. Lines without a task. “3.” or a row that has only its number or an empty box in it says nothing that anybody would miss.
    if (row.every((c, k) => !c || noneCell.test(c) || box.test(c) || onlyNumber.test(c) && (columns && row.length > 1 ? columns[k]?.kind === 'n' : !k)) && !(row.length < 2 && /\p{L}/u.test(s))) return;
    const t = { n: null, name: '', days: null, kind: 'work', on: null, notBefore: null, group, status: null, after: null, who: '', priority: null, note: '' };
    let cells = row.map((c, place) => ({ c, place }));
    // In front of the first word, there can be a bullet or a box in a cell of its own, or nothing: a line that's only pushed in.
    const skipFront = () => { while (cells.length > 1 && (!cells[0].c || onlyBullet.test(cells[0].c) || box.test(cells[0].c))) if (ticked.test(cells.shift().c)) t.status = 'done'; }; if (!columns) skipFront();
    const aside = asideIn(cells.map(x => x.c));
    if (aside?.title) { if (!drafted) under(aside.title); return; }
    if (aside) { open = null; if (aside.risk) out.risks.push(aside.risk); else out.assumptions.push(aside.assumption); return; }
    // “2 days” on a line of its own belongs to the task above it. Anything else that only says something about a task isn't one.
    if (row.length < 2 && isPlain(s)) { const last = !open && out.tasks.at(-1), long = last && last.days === null && s.match(lengthOnly), length = long && toDays(long[1], long[2], s, perWeek); if (!length || !lengthFor(last.kind, length)) return leaveOut();
      setLength(last, length, s); if (keepsWords(length, last.days)) last.note = withNote(last.note, s); return; }

    // 3. Which cell is the name?
    const notes = [], note = (text, title, due) => { notes.push({ text: titled(text, title), due }); }, list = { columns, drafted, own, many, from, perWeek, inColumn };
    if (columns && cells.length > 1) {
      const at = columns.findIndex(x => x.kind === 'name'), real = c => !c || noneCell.test(c) ? '' : c, its = k => real(row[k]), g = columns.findIndex(x => x.kind === 'group'), below = !its(at) && its(g) && next();
      // “Food” in a row of its own, and its tasks in the rows below. What else is in that row (often how long all of it takes) has no place, so that's said.
      if (below && !real(below[g]) && real(below[at])) { inColumn(its(g), true); if (row.some((c, k) => k !== g && c && !noneCell.test(c))) leaveOut(); return; }
      // A row that has nothing but words in front is a title for the rows below. If it has a length, too, that's said. But below “Who,” it's somebody without a task.
      if (at && g && columns[0].kind !== 'who' && /\p{L}/u.test(row[0]) && !isPlain(row[0]) && row.every((c, k) => !k || isPlain(c) || bareLength.test(c))) { under(row[0]); if (row.some((c, k) => k && c && !noneCell.test(c))) leaveOut(); return; }
      // Without a name, what the task would be part of is the name, or what stands in another column that could have been the one with the names.
      const named = its(at) ? at : its(g) ? g : columns.findIndex((x, k) => x.named && its(k)); t.name = its(named); if (named === g) t.group = group = section; if (/^(?:(?:grand |sub-? ?)?totals?|sum)\s*:?$/i.test(t.name)) return leaveOut();
      cells.forEach(({ c, place }) => { if (c && place !== at && place !== named) readCell(t, c, columns[place], place, note, list); }); cells = [];
    } else {
      if (cells.length > 1 && /^#?\d{1,3}[.)]?$/.test(cells[0].c)) { t.n = numbersIn(cells.shift().c)[0]; skipFront(); }
      // “Week 1 | Choose a topic,” “Monday | Buy ice”: the first cell is a title, and it stands for the rows below as well if they have nothing there.
      if (!drafted && SECTION.test(cells[0].c) && !onlyDate.test(cells[0].c) && cells.some(({ c }) => isWords(c) && !whoCell.test(c) && !statusCell.test(c))) t.group = inColumn(cells.shift().c);
      // The first cell that isn't clearly something else is the name: “2 days | Paint the wall,” “9:00 am | Set up.” And “Milestone | The plan is done” says what kind it is.
      const take = () => { const at = cells.findIndex(({ c }) => !isPlain(c) && !onlyDate.test(c) && !isTime(c)); return at < 0 ? '' : cells.splice(at, 1)[0].c; }, first = cells[0].c;
      t.name = take() || cells.splice(Math.max(0, cells.findIndex(x => x.c)), 1)[0].c;
      if (t.name === first && /^(?:tasks?|milestone|event|wait(?:ing)?)$/i.test(first)) { const real = take(); if (real) t.name = /^task/i.test(first) ? real : `${first}: ${real}`; }
    }

    // 4. What the name and the other cells say
    const takeFront = () => { const m = t.name.match(front); if (/[x✓]/i.test(m[1] || '') || /[☑☒]/.test(m[2] || '')) t.status = 'done'; t.name = t.name.slice(m[0].length).replace(/^(?:and\s+)?then[\s,]+(?!and\b)(?=\S)/i, ''); }; takeFront();
    const lead = t.name.match(/^(?:\(?(\d{1,3})[.):\]]|#(\d{1,3})[.):\]]?)\s+(.*)$/); if (lead) { t.n ??= +(lead[1] || lead[2]); t.name = lead[3]; takeFront(); }
    for (const { c, place } of cells) if (c) readCell(t, c, undefined, place, note, list);
    readEnd(t, list, n => n <= out.tasks.length || out.tasks.some(x => x.n === n));
    if (!settleKind(t, notes, from)) return leaveOut();
    t.note = notes.map(x => x.text).join('\n'); out.tasks.push(t); open = null; if (row.length > 1) unused = null; madeBy[i] = t; if (more.has(i) && madeBy[i - 1]) steps.add(t);
  });
  closes(); if (unused) out.unread.push(unused); if (steps.size) renumber(out.tasks, steps);
  // Nothing could be read, and there are other lines: then the code block (sortOut) wasn't the list, and everything counts.
  return blocks && out.rest.length && !out.tasks.length && !out.risks.length && !out.assumptions.length ? readList(text, { perWeek, from, form, blocks: false }) : out;
}

// Somebody who writes “after 3” means the third line, even if a line above it turned into two tasks (`steps` are the ones that came out of the line of the task
// above them). And what comes after such a line comes after all of it.
function renumber(tasks, steps) {
  const linked = tasks.some(t => t.after !== null), own = new Set(tasks.map(t => t.n)), last = new Map(); let place = 0, first = null;
  tasks.forEach((t, i) => {
    if (!steps.has(t)) { place++; t.n ??= own.has(place) ? 2000 + i : place; first = t; return; }
    const above = tasks[i - 1]; t.n = 1000 + i; if (t.after) first.after = [...(first.after || []), ...t.after];
    if (linked) { t.after = [above.n]; last.set(above.n, t.n); }
  });
  for (const t of tasks) if (!steps.has(t) && t.after) t.after = t.after.map(n => { while (last.has(n)) n = last.get(n); return n; });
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
// An AI may reword a task, put two into one, or leave one out. So names are compared word by word: “puts” is like “put,” and “invites” like
// “invitations,” but “ice” isn't in “prices,” and a number has to be the same number.
const SMALL = /^(?:a|an|the|to|for|of|and|in|on|at|with|from|my|our)$/, KOREAN = /\p{Script=Hangul}/u, NO_SPACES = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u;
const plain = s => s.normalize('NFKC').toLowerCase().replace(/['’]s(?![\p{L}\p{N}])|['’]/gu, '').replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
const noWait = name => name.replace(/^wait:\s*/i, ''), bare = name => plain(noWait(name)) || (name.match(/\p{Extended_Pictographic}/gu) || []).join('');          // the app writes “Wait:” in front by itself. A name can be only an emoji.
// A word without its ending: puts → put, making → mak, parties → parti. In Korean, small words are attached to the one before: 물을 → 물.
const stem = w => KOREAN.test(w) ? w.replace(/^(.+?)(?:에서|에게|한테|으로|까지|부터|하고|이랑|을|를|이|가|은|는|에|께|로|와|과|도|의|만|랑)$/, '$1')
  : w.replace(/^(.{2,}[^su])s$/, '$1').replace(/^(.{3,})ing$/, '$1').replace(/^(.{2,}[^e])ed$/, '$1').replace(/^(.{2,})e$/, '$1').replace(/^(.+)(.)\2$/, '$1$2').replace(/y$/, 'i');
const wordsOf = s => plain(s).split(' ').filter(w => w && !SMALL.test(w)).map(w => ({ w, stem: stem(w), exact: /\d/.test(w), korean: KOREAN.test(w), joined: NO_SPACES.test(w) }));
// What can be added to a word that stays the same word: invit-ation, clean-up, deliver-y. But a watermelon isn't water.
const ENDING = /^(?:(?:[ai]t|cat)?ion|e?ment|[aeo]r|al|li|en|[ae]n[ct]|nes|[ai]bl|ful|iv|ur|ist|iti|eri|up)$/;
const alike = (mine, its) => {
  if (mine.w === its.w) return true; if (mine.exact || its.exact) return false;
  if (mine.joined) return mine.w.length > 1 && its.w.includes(mine.w);
  if (mine.stem === its.stem) return true;
  const [a, b] = mine.korean ? [mine.w, its.w] : [mine.stem, its.stem], short = Math.min(a.length, b.length); let i = 0; while (i < short && a[i] === b[i]) i++;
  if (mine.korean) return i >= Math.max(2, short * .6); if (i < Math.max(4, short * .7)) return false;
  const rest = i === short && (a.length > short ? a : b).slice(i); return !rest || ENDING.test(rest) || rest === 'i' && i > 4;
};
// Where each typed task is in an AI's list: { at, same }. It goes from the surest pairs to the least sure ones, and a task that is one typed
// task can't be another one, too. `at` is -1 if it isn't there, or not for sure: then the app asks, because a false alarm is better than a
// task that goes missing without a word. `same` means it's the same task, and not one with more in it or in other words.
export function pairUp(typed, list) {
  const about = t => ({ name: bare(t.name), group: plain(t.group || ''), words: wordsOf(noWait(t.name)) });
  const mine = typed.map(t => ({ ...about(t), heading: wordsOf(t.group || '') })), its = list.map(t => ({ ...about(t), who: wordsOf(t.who || '') }));
  const pairs = typed.map(() => ({ at: -1, same: false })), taken = new Set(), shared = new Map(), sameGroup = (m, d) => !!m.group && m.group === d.group;
  const has = (d, w) => d.words.some(x => alike(w, x)) || d.who.some(x => alike(w, x)), share = mine.map(m => its.map(d => m.words.length ? m.words.filter(w => has(d, w)).length / m.words.length : 0));
  const more = (m, d) => d.words.filter(x => !m.words.some(w => alike(w, x)) && !m.heading.some(w => alike(w, x))).length;          // “Paint the kitchen walls” has nothing new in it for “Paint the walls” under “Kitchen”
  const nameless = m => /^wait(?:ing)?(?: time)?$/.test(m.name), left = fn => mine.forEach((m, i) => { if (pairs[i].at < 0 && !nameless(m)) fn(m, i); });
  // 1. The same name, or the same words. If there are two of them, the one under the same heading, and then the first one that's free.
  for (const is of [(m, d) => m.name !== '' && m.name === d.name, (m, d, i, j) => share[i][j] === 1 && !more(m, d)]) for (const fits of [(m, d, i, j) => sameGroup(m, d) && is(m, d, i, j), is])
    left((m, i) => { const at = its.findIndex((d, j) => !taken.has(j) && fits(m, d, i, j)); if (at >= 0) { pairs[i] = { at, same: true }; taken.add(at); } });
  // 2. All of its words are in there, and more: “Buy balloons” in “Buy balloons and streamers.” Two typed ones can be in there together, unless they say the same.
  // If it could be two of them: the one with fewer other words, then the one under the same heading, and an event rather than the work for it.
  const says = m => m.words.map(w => w.stem).sort().join(' ');
  left((m, i) => {
    let at = -1, least = Infinity;
    its.forEach((d, j) => { if (taken.has(j) || share[i][j] < 1 || shared.get(j)?.includes(says(m))) return; const cost = more(m, d) * 2 + !sameGroup(m, d) + (typed[i].kind !== list[j].kind); if (cost < least) { at = j; least = cost; } });
    if (at >= 0) { pairs[i] = { at, same: false }; shared.set(at, [...(shared.get(at) || []), says(m)]); }
  });
  // 3. Most of its words are, with every number, and no other typed one is in there: “Call the youth group parents” and “Phone the youth group parents.”
  const close = []; left((m, i) => its.forEach((d, j) => { if (share[i][j] >= .7 && m.words.every(w => !w.exact || has(d, w))) close.push({ i, j, fit: share[i][j] + sameGroup(m, d) / 100 }); }));
  for (const { i, j } of close.sort((a, b) => b.fit - a.fit)) if (pairs[i].at < 0 && !taken.has(j) && !shared.has(j)) { pairs[i] = { at: j, same: false }; taken.add(j); }
  // 4. A wait without a name of its own (“Wait 2 days”) is the one that comes after the same task: “Wait: the paint dries.” Or else it's another one without a name.
  const place = byNumber(list), free = j => !taken.has(j) && !shared.has(j), follows = (j, at) => list[j].after ? list[j].after.some(n => place.get(n) === at) : j === at + 1;
  mine.forEach((m, i) => { if (!nameless(m)) return; const above = i ? pairs[i - 1].at : -1, behind = list.findIndex((d, j) => above >= 0 && d.kind === 'wait' && free(j) && follows(j, above)), at = behind < 0 ? its.findIndex((d, j) => free(j) && nameless(d)) : behind;
    if (at >= 0) { pairs[i] = { at, same: true }; taken.add(at); } });
  return pairs;
}
// What an AI wrote, with everything back in it that somebody typed about a task: the AI's form has no place for a note, and an AI may
// change a length or forget who does it. If it isn't quite the same task, only the note goes along. (Both lists are what readList gives.)
// `missing` are the typed tasks the AI's list doesn't have. With `add`, they're at its end, under the heading they were typed under, or `under`.
const saysSame = (a, b) => a.trim() === b.trim() || plain(a) !== '' && plain(a) === plain(b);
const withNote = (its, mine) => [its, ...mine.split('\n').filter(x => !its.split('\n').some(y => saysSame(x, y)))].filter(Boolean).join('\n');
export function keepTyped(typed, drafted, { add = false, under = '' } = {}) {
  const tasks = drafted.tasks.map(t => ({ ...t })), pairs = pairUp(typed.tasks, drafted.tasks), missing = typed.tasks.filter((t, i) => pairs[i].at < 0 && bare(t.name));
  pairs.forEach(({ at, same }, i) => {
    const t = typed.tasks[i], to = tasks[at]; if (!to) return;
    to.note = withNote(to.note, t.note);
    if (!same) return;
    if (t.kind !== 'work') to.kind = t.kind; else if (t.days && to.kind === 'milestone') to.kind = 'work';          // somebody said how long it takes, so it's work
    const long = t.as ? lengthFor(to.kind, t.as) : t.days;          // “The visa, 1 week” is 5 days of work, but 7 days if it's a wait
    if (long !== null && !t.noLength) to.days = long; if (t.as && keepsWords(t.as, long)) to.note = withNote(to.note, t.as.said);
    for (const what of ['who', 'on', 'notBefore', 'priority', 'status']) if (t[what]) to[what] = t[what];
  });
  const risks = drafted.risks.map(r => ({ ...r, ...Object.fromEntries(Object.entries(typed.risks.find(x => saysSame(x.text, r.text)) || {}).filter(([, v]) => v)) }));
  return { ...drafted, tasks: add && missing.length ? withMissing(tasks, typed.tasks, pairs, under) : tasks, missing: add ? [] : missing, found: typed.tasks.filter(t => !missing.includes(t)),
    risks: [...risks, ...typed.risks.filter(x => !risks.some(r => saysSame(r.text, x.text)))], assumptions: [...drafted.assumptions, ...typed.assumptions.filter(x => !drafted.assumptions.some(y => saysSame(x, y)))] };
}
// The same with somebody's own list as text. If only some of its lines count as the list (sortOut), the others are read after that, by themselves.
// `unread` and `bare` say what of it isn't a task. A title with nothing under it is fine if the other list has something for it.
export function keepAll(text, its, { add, under, ...how } = {}) {
  const mine = readList(text, how), { missing = [], found = [], unread = [], bare = [] } = its, r = keepTyped(mine, its, { add, under }), used = new Set(r.tasks.map(t => plain(t.group)));
  const all = { ...r, missing: [...missing, ...r.missing], found: [...found, ...r.found], unread: [...unread, ...mine.unread], bare: [...bare, ...mine.bare.filter(x => !used.has(plain(x)))] };
  return mine.rest.length ? keepAll(mine.rest.join('\n'), all, { add, under, ...how }) : all;
}
// If somebody typed what comes first, that still holds, in the list's own numbers. And if the list says nothing about order, each of its tasks
// waits for the one above it (makeTasks). That's written down here once a typed one says something else.
function withMissing(list, typed, pairs, under) {
  const places = byNumber(typed), number = (t, i) => t.n ?? i + 1, chain = !list.some(t => t.after !== null) && typed.some(t => t.after !== null); let last = Math.max(0, ...list.map(number));
  const mine = typed.map((t, i) => pairs[i].at >= 0 ? number(list[pairs[i].at], pairs[i].at) : bare(t.name) ? ++last : null), free = chain || list.some(t => t.after !== null);
  return [...list.map((t, i) => chain ? { ...t, after: i ? [number(list[i - 1], i - 1)] : [] } : t),
    ...typed.flatMap((t, i) => pairs[i].at >= 0 || !mine[i] ? [] : [{ ...t, n: mine[i], group: t.group || under, after: free ? (t.after || []).map(n => mine[places.get(n)]).filter(n => n && n !== mine[i]) : null }])];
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
  list('Going now', p.tasks.filter(t => t.status === 'doing'), t => ` (${at(t.id).isUp ? 'should be over by now' : `ends ${day(at(t.id).endDate)}`}${who(t)})`);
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
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//danielyoonwrites.github.io//Assistant to the Project Manager//EN', 'CALSCALE:GREGORIAN', `X-WR-CALNAME:${safe(p.name)}`, ...events, 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
}
