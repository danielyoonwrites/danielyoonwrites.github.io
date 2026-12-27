// Tests for the parts without screens: saving, reading a list, the plan as text, the calendar file, the coach.
//   node project-planner/tests/parts-test.mjs

import { readFileSync } from 'node:fs';
import { cleanAll, cleanProject, cleanTask, cleanNote, cleanDays, backupText, readBackup, compare } from '../js/store.js?v=1';
import { readList, makeTasks, addTasks, pairUp, keepTyped, keepAll, planAsText, calendarFile } from '../js/read.js?v=1';
import { aiRequest, withoutRequest, rules, question, centsFor, whatFits, MOST, WORK, newestDays, checkRules, checkQuestion, checkRequest } from '../js/ask.js?v=1';
import { hasWritten, markOf, forCheck, readCheck } from '../js/check.js?v=1';
import { listener } from '../js/ai.js?v=1';
import { makePlan, planFor, sprintPlan, inSprints, flow, waysToFinishSooner, takeBaseline, settle, reopen, addDays, findLoop, moveDue, moveEvent } from '../js/engine.js?v=1';
import { checkPlan, nextUp, saysWhatToDo, hasItsDay, tipContext, tipFor, STAYS } from '../js/coach.js?v=1';
import { LESSONS } from '../js/lessons.js?v=1';
import { piecesOf, listOf, pageOf, pageText, guideNotes, isMe, whichDays } from '../js/charter.js?v=1';

let passed = 0; const failed = [];
const same = (name, got, want) => { const a = JSON.stringify(got), b = JSON.stringify(want); if (a === b) passed++; else failed.push(`${name}\n      got  ${a}\n      want ${b}`); };
const ok = (name, value, more = '') => { if (value) passed++; else failed.push(`${name} ${more}`); };
const NOW = '2026-12-21';   // a Monday

// ---------- Reading a list ----------
const names = r => r.tasks.map(t => t.name), days = r => r.tasks.map(t => t.days), after = r => r.tasks.map(t => t.after);
{
  const r = readList('Call the hall\n- Send the invitations 2 days\n* Buy food (half a day)\n3. Cook, 1 day\n• Clean up - 2h\n\n[ ] Pay the hall 1 week');
  same('a typed list: names', names(r), ['Call the hall', 'Send the invitations', 'Buy food', 'Cook', 'Clean up', 'Pay the hall']);
  same('a typed list: lengths', days(r), [null, 2, 0.5, 1, 0.25, 5]);
  same('the numbers in front don’t matter unless something is “after” them', after(r), [null, null, null, null, null, null]);
}
// Each line, and the name, length and kind it should give. A length is only cut off when it's clearly one: a cut name is worse than one more question.
const reads = (what, lines) => same(what, Object.entries(lines).map(([line, want]) => { const t = readList(line, { from: NOW }).tasks[0], got = [t.name, t.days, ...(t.kind === 'work' ? [] : [t.kind])]; return JSON.stringify(got) === JSON.stringify(want) ? null : [line, got, want]; }).filter(Boolean), []);
reads('a length in many spellings', { 'Paint 1d': ['Paint', 1], 'Paint 1.5 days': ['Paint', 1.5], 'Paint 1½ days': ['Paint', 1.5], 'Paint, 1 1/2 days': ['Paint', 1.5], 'Paint, one and a half days': ['Paint', 1.5], 'Paint, 1/2 day': ['Paint', .5], 'Paint ~3 days': ['Paint', 3], 'Paint 4 hrs': ['Paint', .5], 'Paint 9 hours': ['Paint', 1.25],
  'Paint, a day': ['Paint', 1], 'Paint ½ day': ['Paint', .5], 'Paint - half an hour': ['Paint', .25], 'Call the hall, 30 min': ['Call the hall', .25], 'Paint, 3 business days': ['Paint', 3], 'Paint (2 full days)': ['Paint', 2], 'Wait for the visa, 2 months': ['Wait for the visa', 61, 'wait'],
  'Paint the wall two weeks': ['Paint the wall', 10], 'Paint the wall half a day': ['Paint the wall', .5], 'Paint the wall a quarter of a day': ['Paint the wall', .25] });
reads('two numbers: the longer one', { 'Paint, 2-3 days': ['Paint', 3], 'Paint 2–3 days': ['Paint', 3], 'Paint, 2 to 3 days': ['Paint', 3], 'Paint, two or three days': ['Paint', 3], 'Order chairs, 5-7 business days': ['Order chairs', 7], 'Clean room 2 - 3 days': ['Clean room 2', 3], '1 | Paint | 1-2 days | none': ['Paint', 2] });
reads('words that only look like a length stay in the name', Object.fromEntries(['Design the ad', 'Watch the ad', 'Pick a day', 'Clean one day', 'Take off half a day', 'Take two weeks', 'Compare two days', 'Plan the next 3 days', 'Plan the first two weeks', 'Rent a van for 2 days', 'Review the last 30 days', 'Plan the retreat’s 3 days', 'Sort the photos by day', 'Read Acts 1-3', 'Plan the 2-day trip', 'Let them wait a day'].map(x => [x, [x, null]])));
reads('waiting, with its length', { 'Wait 3 days': ['Wait', 3, 'wait'], 'Wait for a week': ['Wait', 7, 'wait'], 'Wait for the paint to dry for 2 days': ['Wait for the paint to dry', 2, 'wait'], 'Wait for the paint to dry 2 days': ['Wait for the paint to dry', 2, 'wait'] });
same('a week is as long as this project’s week', days(readList('Paint 1 week', { perWeek: 2 })), [2]);
same('numbers that aren’t lengths stay in the name', names(readList('Send the 40 invitations\nBook room 12\nRead chapter 3\nPlan for 2 people\nBuy 3 day passes')), ['Send the 40 invitations', 'Book room 12', 'Read chapter 3', 'Plan for 2 people', 'Buy 3 day passes']);
same('a name that is only a length word survives', names(readList('Weekend\nDay care')), ['Weekend', 'Day care']);
{
  const r = readList('Guest list:\nWrite the list 1 day\n# Food\nPick a menu\n## 2. Drinks\nBuy juice');
  same('headings become groups', r.tasks.map(t => t.group), ['Guest list', 'Food', 'Drinks']);
}
{
  const r = readList('Write the list\nSend invitations 2 days after 1\nCook (after 1 and 2)\nServe, 1 day, after 2, 3\nLook after the kids\nCall Mom after 5\n7. Clean up after 4\nRest, after 2-4');
  same('“after 2” at the end of a line', after(r), [null, [1], [1, 2], [2, 3], null, null, [4], [2, 3, 4]]);
  same('and the names stay clean', names(r), ['Write the list', 'Send invitations', 'Cook', 'Serve', 'Look after the kids', 'Call Mom after 5', 'Clean up', 'Rest']);
  same('with the length too', days(r)[3], 1);
}
{
  const answer = 'Sure! Here’s a plan for you.\n```\n# Guest list\n1 | Write the guest list | 0.5 days | none | must\n2 | Send the invitations | 1 day | after 1 | must\n3 | Wait: replies | 5 days | after 2 | must\n# Food\n4 | Choose a menu | 0.5 days | none | should\n5 | Order the food | 1 day | after 3, 4 | must\n# Finish\n6 | Milestone: everyone has eaten | 0 | after 5 | must\nRisk | The caterer may cancel, so there’d be no food | chance 1 | impact 3 | If they cancel, then order pizza\nAssume | The hall is free that day\n```\nLet me know if you’d like changes.';
  const r = readList(answer);
  same('an AI’s answer: names', names(r), ['Write the guest list', 'Send the invitations', 'Wait: replies', 'Choose a menu', 'Order the food', 'Everyone has eaten']);
  same('kinds', r.tasks.map(t => t.kind), ['work', 'work', 'wait', 'work', 'work', 'milestone']);
  same('lengths', days(r), [0.5, 1, 5, 0.5, 1, 0]);
  same('order', after(r), [[], [1], [2], [], [3, 4], [5]]);
  same('must, should, could', r.tasks.map(t => t.priority), ['must', 'must', 'must', 'should', 'must', 'must']);
  same('a risk', r.risks, [{ text: 'The caterer may cancel, so there’d be no food', chance: 1, impact: 3, plan: 'If they cancel, then order pizza' }]);
  same('an assumption', r.assumptions, ['The hall is free that day']);
}
{
  const table = '| # | Task | Days | After | Priority |\n|---|------|------|-------|----------|\n| 1 | **Write the plan** | 2 | - | Must |\n| 2 | Show it to Sam | 1 | 1 | Should |';
  const r = readList(table);
  same('a table with a heading row', names(r), ['Write the plan', 'Show it to Sam']);
  same('a table’s lengths', days(r), [2, 1]); same('a table’s order', after(r), [[], [1]]);
}
// What a list says about each task, without the parts it says nothing about.
const said = (text, from = NOW) => readList(text, { from }).tasks.map(t => Object.fromEntries(Object.entries(t).filter(([k, v]) => v !== null && v !== '' && !(k === 'kind' && v === 'work'))));
same('a “#” column is a number and never a heading', said('# | Task | Days | After\n#1 | Paint walls | 2 days | none\n#2 | Hang shelves | 1 day | after #1'), [{ n: 1, name: 'Paint walls', days: 2, after: [] }, { n: 2, name: 'Hang shelves', days: 1, after: [1] }]);
same('the same in a plain list', said('#1 Paint walls, 2 days\n#2 Hang shelves, 1 day, after 1\n#Fun\nPlay, 1 day'), [{ n: 1, name: 'Paint walls', days: 2 }, { n: 2, name: 'Hang shelves', days: 1, after: [1] }, { name: 'Play', days: 1, group: 'Fun' }]);
same('a | on the outside, on one side, or in front of an empty number', [said('| 1 | Paint | 2 days\n| 2 | Hang | 1 day'), said('| ID | Task | Days |\n|---|---|---|\n| | Paint | 2 |\n| 2 | Hang | 1 |'), said('ID | Task | Days\n | Paint | 2\n2 | Hang | 1')].map(l => l.map(t => [t.n ?? 0, t.name, t.days])), [[[1, 'Paint', 2], [2, 'Hang', 1]], [[0, 'Paint', 2], [2, 'Hang', 1]], [[0, 'Paint', 2], [2, 'Hang', 1]]]);
same('a table copied out of a planning program', said('ID\tWBS\tTask Name\tDuration\tStart\tFinish\tPredecessors\tResource Names\n1\t1\tWrite the brief\t2 days\t12/21/26\t12/22/26\t\tana\n2\t1.1\tGet approval\t3 days?\t12/23/26\t12/28/26\t1FS+2 days\tMe\n3\t2\tSend it\t1 day\t\t\t2SS\t'),
  [{ n: 1, name: 'Write the brief', days: 2, who: 'ana', note: 'Start: 12/21/26\nFinish: 12/22/26' }, { n: 2, name: 'Get approval', days: 3, after: [1], who: 'Me', note: 'Start: 12/23/26\nFinish: 12/28/26' }, { n: 3, name: 'Send it', days: 1, note: 'Predecessors: 2SS' }]);
same('a list from a spreadsheet: whose it is, how far along, and what the app has no place for', said('Phase\tAction item\tOwner\tStatus\tPriority\tQty\tDays\tComments\nPlan\tWrite the brief\tSam\tDone\tHigh\t3\t2\tsee the folder\n\tCall Bob\t\tIn progress\tmust\t-\t1\t\nBuild\tMake it\tana lee\tNot started\tcould\t\t3\t'),
  [{ name: 'Write the brief', days: 2, group: 'Plan', status: 'done', who: 'Sam', note: 'Priority: High\nQty: 3\nsee the folder' }, { name: 'Call Bob', days: 1, group: 'Plan', status: 'doing', priority: 'must' }, { name: 'Make it', days: 3, group: 'Build', status: 'todo', who: 'ana lee', priority: 'could' }]);
same('and the tasks keep that', makeTasks(readList('Task | Status | Days\nA | Done | 1\nB | On hold | 1\nC | 50% | 1\nD | | 1')).tasks.map(t => t.status), ['done', 'hold', 'doing', 'todo']);
same('a length in hours or weeks, if the title says so', [said('Task | Estimate (hours)\nPaint | 16\nCall | 2'), said('Task | Weeks\nPaint | 2')].map(l => l.map(t => t.days)), [[2, .25], [10]]);
same('another column that talks about time isn’t the length', said('Task | Lead time | Days\nPaint | 3 days | 2'), [{ name: 'Paint', days: 2, note: 'Lead time: 3 days' }]);
same('a row that only looks like titles is a task', names(readList('Notes | 2 days\nTask list for Sam | 1 day\nDescription | 1 day | Needs work')), ['Notes', 'Task list for Sam', 'Description']);
same('what a cell says stays a note, unless it’s clearly something else', said('Call Bob | 1 day | must | Ask him about the sale on March 3\nRent a truck | 1 day | must | Needs 2 people\nBuy paint | 1 day | none | must | 2 gallons\nCall the hall | 1 day | after 5 pm\nMeet Ann | 1 day | must | Must ask about parking\nPay | 1 day | must | by March 3\nSand it | 1 day | 2026-12-21').map(t => [t.kind ?? 'work', t.who ?? '', t.after ?? null, t.note ?? '']),
  [['work', '', null, 'Ask him about the sale on March 3'], ['work', '', null, 'Needs 2 people'], ['work', '', [], '2 gallons'], ['work', '', null, 'after 5 pm'], ['work', '', null, 'Must ask about parking'], ['work', '', null, 'by March 3'], ['work', '', null, '2026-12-21']]);
same('a day with something behind it: the day counts, and the rest is a note', said('Event: The wedding | 1 day | after 1 | must | on April 17 (Saturday)\nEvent: The lunch | 1 day | must | on April 18 at 3 pm\nGet the chairs | 1 day | must | not before April 3 (rental pickup)\nEvent: The talk | 1 day | must | on May 2 in the big hall\nCall Ann | 1 day | must | On March 3 Bob is away').map(t => [t.on ?? t.notBefore ?? null, t.who ?? '', t.note ?? '']),
  [['2027-04-17', '', ''], ['2027-04-18', '', 'at 3 pm'], ['2027-04-03', '', 'rental pickup'], ['2027-05-02', '', 'in the big hall'], [null, '', 'On March 3 Bob is away']]);
same('in a table, an event finds its day under Date, Due or Start, and anything else keeps that as a note', said('# | Task | Days | After | Date | Not before\n1 | Bake | 1 | none | Dec 28 | 2026-12-24\n2 | Event: The wedding | 1 | 1 | on April 17 | \n3 | Event: The lunch | 1 | 1 | 2027-04-18 | \n4 | Event: The talk | 1 | 1 | soon | '),
  [{ n: 1, name: 'Bake', days: 1, notBefore: '2026-12-24', after: [], note: 'Date: Dec 28' }, { n: 2, name: 'The wedding', days: 1, kind: 'event', on: '2027-04-17', after: [1] }, { n: 3, name: 'The lunch', days: 1, kind: 'event', on: '2027-04-18', after: [1] }, { n: 4, name: 'The talk', days: 1, kind: 'event', after: [1], note: 'Date: soon' }]);
same('people, with and without a capital', said(['mom', 'the caterer', 'Sam', 'my wife', 'our landlord', 'urgent', 'see the folder', 'the usual place', 'Needs paint', '3 pm'].map(x => `Bake | 1 day | must | ${x}`).join('\n')).map(t => t.who ?? `(${t.note})`), ['mom', 'the caterer', 'Sam', 'my wife', 'our landlord', '(urgent)', '(see the folder)', '(the usual place)', '(Needs paint)', '(3 pm)']);
same('and what is clearly something else is read', said('Rent a truck | 1 day | after 3 (once it’s dry) | must (required by law) | Sam and Ana Lee\nPaint | 1 day | after 9, not before March 3 | should-have | You'),
  [{ name: 'Rent a truck', days: 1, after: [3], who: 'Sam and Ana Lee', priority: 'must', note: 'once it’s dry\nrequired by law' }, { name: 'Paint', days: 1, notBefore: '2027-03-03', after: [9], who: 'Me', priority: 'should' }]);
same('a table copied from a spreadsheet can have “#” for its first title', said('#\tTask\tDays\tOwner\tStatus\n1\tBook the room\t2\tSam\tDone\n2\tPrint invitations\t1\tAna\tNot started'), said('No.\tTask\tDays\tOwner\tStatus\n1\tBook the room\t2\tSam\tDone\n2\tPrint invitations\t1\tAna\tNot started'));
same('and its columns are read', said('#\tTask\tDays\tOwner\n1\tBook the room\t2\tSam').map(t => [t.name, t.days, t.who]), [['Book the room', 2, 'Sam']]);

// ---------- Which lines are the list ----------
// The tasks a text gives, the lines that were left out, and whether it counts as an AI's. No line may ever go missing without being told.
const T = '```', cut = (text, form) => { const r = readList(text, { from: NOW, form }); return [names(r), r.rest, r.drafted]; }, AB = '1 | A | 1 day | none | must\n2 | B | 1 day | after 1 | must';
same('what stands around an AI’s list is left out, line by line', cut(`Here is the plan:\nBake bread\n${AB}\nHope that helps`), [['A', 'B'], ['Here is the plan:', 'Bake bread', 'Hope that helps'], true]);
same('headings aren’t', cut(`# Food\n${AB}`), [['A', 'B'], [], true]); same('somebody’s own list keeps every line', cut('Bake bread\nBuy ice\nCall Sam: 2 days'), [['Bake bread', 'Buy ice', 'Call Sam'], [], false]);
same('one line of an AI’s is enough if everything is in it', cut('1 | Buy tape | 1 day | none | must\nLet me know if you need more!'), [['Buy tape'], ['Let me know if you need more!'], true]);
same('and one that has less in it is a task like the others', cut('1 | Buy tape | 1 day\nCall Sam'), [['Buy tape', 'Call Sam'], [], false]);
same('from an AI chat, any line in its form is enough', [cut('1 | Buy tape | 1 day\nGood luck!', 'answer'), cut('All good!\nAssume | Nothing is missing', 'answer')], [[['Buy tape'], ['Good luck!'], true], [[], ['All good!'], true]]);
same('and if there’s none, it’s read like any other list', cut('- Buy tape, 1 day\n- Call Sam', 'answer'), [['Buy tape', 'Call Sam'], [], true]);
same('from the button, only that form counts', [cut('I need to know more first.\nWhat is it for?', 'only'), cut('1 | A | 1 day', 'only'), cut('- Buy tape, 1 day', 'only')], [[[], ['I need to know more first.', 'What is it for?'], true], [['A'], [], true], [[], ['- Buy tape, 1 day'], true]]);
same('of a code block, only what’s in it counts', cut(`Bake bread\n\n${T}\n${AB}\n${T}\nGood luck\n\n| Part | Tasks |\n|---|---|\n| 1 | 2 |`), [['A', 'B'], ['Bake bread', 'Good luck', '| Part | Tasks |', '| 1 | 2 |'], true]);
same('a block without any tasks in it doesn’t hide the ones outside', cut(`${AB}\n${T}\nThe budget\n${T}`), [['A', 'B'], ['The budget'], true]);
same('wherever its marks are', [`${T}${AB}${T}\nBye`, `${T}text\n${AB}${T}\nBye`, `${T}\n${AB}\n${T} \nBye`, `${T} \n${AB}\nBye`].map(x => cut(x)), Array(4).fill([['A', 'B'], ['Bye'], true]));
same('one that was cut off counts, and so does one in two parts', [cut(`Okay\n${T}text\n${AB}\n3 | C | 1`), cut(`${T}\n${AB}\nHere’s the rest:\n${T}\n# More\n3 | C | 1 day | after 2 | must\n${T}\nDone!`), cut(`${T}\n${AB}\n${T}\nand\n${T}\n3 | C | 1 day | after 2 | must\n${T}`)], [[['A', 'B', 'C'], ['Okay'], true], [['A', 'B', 'C'], ['Here’s the rest:', 'Done!'], true], [['A', 'B', 'C'], ['and'], true]]);
same('a block around somebody’s own list is no reason to leave out what’s in it', cut(`${T}\nBuy tape, 1 day\nCall Sam\n${T}`), [['Buy tape', 'Call Sam'], [], false]);
same('an AI’s lines under a table of somebody’s own', said(`Task | Days | Who\nBook the band | 1 | Ana\n${AB}`).map(t => [t.name, t.days, t.who ?? '', t.after ?? null]), [['Book the band', 1, 'Ana', null], ['A', 1, '', []], ['B', 1, '', [1]]]);
same('a row without any words of its own, like “Risks,” is only a title', ['Task | Days\nBook the band | 1\nRisks | \nPay the band | 1', 'Task | Days\nBook the band | 1\nRisks\nPay the band | 1', `${AB}\nRisk | | |\nRisks:\nAssume |\n3 | C | 1 day | after 2 | must`, 'Risk | 2 | 3\nRisk | high |'].map(x => { const r = readList(x); return [r.tasks.map(t => [t.name, t.group]), r.risks.length, r.assumptions.length]; }),
  [[[['Book the band', ''], ['Pay the band', 'Risks']], 0, 0], [[['Book the band', ''], ['Pay the band', 'Risks']], 0, 0], [[['A', ''], ['B', ''], ['C', '']], 0, 0], [[], 0, 0]]);
same('what a risk says is found wherever it stands', readList('Risk | high | It rains | 2 | Rent a tent\nRisk | chance 1 | impact 3 | Nobody comes\nAssume | Impact on traffic is small').risks.map(x => [x.text, x.chance, x.impact, x.plan]), [['It rains', 3, 2, 'Rent a tent'], ['Nobody comes', 1, 3, '']]);
same('an empty paste', readList('').tasks, []); same('only lines and dashes', readList('---\n***\n\n   ').tasks, []);

// ---------- Nothing goes missing without a word ----------
// What one text gives, a line for each: the tasks, and then what isn't one.
const told = (text, form) => { const r = readList(text, { from: NOW, form }); return [...r.tasks.map(t => [t.name, ...Object.entries(t).filter(([k, v]) => !['name', 'noLength', 'as'].includes(k) && v !== null && v !== '' && v !== 'work').map(([k, v]) => `${k}: ${v}`)].join(' | ')), ...['risks', 'assumptions', 'rest', 'unread', 'bare'].flatMap(k => r[k].map(x => `(${k}) ${x.text ?? x}`))]; };
same('in a table, “Food” counts for the empty rows below it', told('Task\tSubtask\tWho\tDays\nFood\tPick a caterer\tAna\t2\n\tOrder the cake\tSam\t1\nInvitations\tPrint them\tSam\t1'), ['Pick a caterer | days: 2 | group: Food | who: Ana', 'Order the cake | days: 1 | group: Food | who: Sam', 'Print them | days: 1 | group: Invitations | who: Sam']);
same('a row above its subtasks is their heading, and its own length is told', told('Task\tSubtask\tDays\nFood\t\t4\n\tPick a caterer\t2\nBuy plates\t\t1'), ['Pick a caterer | days: 2 | group: Food', 'Buy plates | days: 1', '(unread) Food\t\t4']);
same('no time at all: work is a milestone then, and a wait has no length yet, so the app asks', told('Text is done, 0 days\nWait: Glue dries, 0 days\nWait for the glue, 0 days\nParty, 0 days, on April 17'), ['Text is done | days: 0 | kind: milestone', 'Wait: Glue dries | days: 0 | kind: wait', 'Wait for the glue | days: 0 | kind: wait', 'Party | days: 1 | kind: event | on: 2027-04-17']);
same('“then” makes two tasks only next to a wait', [told('Sand, then paint the wall, 2 days'), told('Sand, then paint the wall, 2 days, then wait 1 day'), told('Wait a day, then paint the wall, 2 days')], [['Sand, then paint the wall | days: 2'], ['Sand, then paint the wall | n: 1 | days: 2', 'Wait | n: 1001 | days: 1 | kind: wait'], ['Wait | n: 1 | days: 1 | kind: wait', 'Paint the wall | n: 1001 | days: 2']]);
same('at the start of a line, “then” isn’t part of the name', told('- Paint it again, 1 day\n- Then clean up, 1 day\n3. And then eat, 1 day\nThen and now, 1 day'), ['Paint it again | days: 1', 'Clean up | days: 1', 'Eat | n: 3 | days: 1', 'Then and now | days: 1']);
same('40 under “Hours” is five days of work, and nobody has to be told', told('Task\tHours\nPaint the wall\t40\nSand the door\t4'), ['Paint the wall | days: 5', 'Sand the door | days: 0.5']);
same('a row without a name, and a total, are told', told('Task | Who | Days\nBook the hall | Ana | 1\n | Sam | 2\nTotal | | 3'), ['Book the hall | days: 1 | who: Ana', '(unread) | Sam | 2', '(unread) Total | | 3']);
same('a bullet with a tab behind it is a bullet', told('•\tBook the hall, 1 day\no\tSend the invitations, 2 days\n-\tCall Sam'), ['Book the hall | days: 1', 'Send the invitations | days: 2', 'Call Sam']);
same('a column the app has no place for goes into the note, with its title', told('Task\tCost\tRoom\nBook the band\t300\tHall\nBook the van\t1,200\t'), ['Book the band | note: Cost: 300\nRoom: Hall', 'Book the van | note: Cost: 1,200']);
same('and without titles, a column with money in it has no lengths', [told('Book the band\t300\nBuy cups\t2'), told('Buy tape\t3\nBuy cups\t2')], [['Book the band | note: 300', 'Buy cups | note: 2'], ['Buy tape | days: 3', 'Buy cups | days: 2']]);
same('“Name” next to “Task” is who does it', told('Name\tTask\tDate\nSam\tBring ice\tJan 9'), ['Bring ice | who: Sam | note: Date: Jan 9']);
same('“Name” by itself is the task', told('Name\tDays\nBring ice\t1'), ['Bring ice | days: 1']);
same('numbers under a title that’s empty', told('\tTask\tDays\n1\tBook the band\t2\n2\tBook the hall\t1'), ['Book the band | n: 1 | days: 2', 'Book the hall | n: 2 | days: 1']);
same('“Step” is a number, or what to do', [told('Step\tDescription\tOwner\n1\tPick a date\tAna'), told('Step\tWho\tDays\nPick a date\tAna\t1')], [['Pick a date | n: 1 | who: Ana'], ['Pick a date | days: 1 | who: Ana']]);
same('“Time” is a length, or a time', [told('Activity\tTime\nPaint the wall\t4 hours'), told('Activity\tTime\nSet up chairs\t9:00')], [['Paint the wall | days: 0.5'], ['Set up chairs | note: Time: 9:00']]);
same('what kind it is, in a column of its own', told('Type\tName\tDays\nTask\tWrite the page\t2\nMilestone\tThe page is up\t'), ['Write the page | days: 2', 'The page is up | days: 0 | kind: milestone']);
same('two groups: the first one counts', told('Phase\tCategory\tTask\nPlan\tFood\tPick a menu'), ['Pick a menu | group: Plan | note: Category: Food']);
// Titles that never say “task”
same('the first column with a title the app doesn’t know has the tasks', [told('# | Chapter | Days\n1 | Kings | 3\n2 | Ruth | 1'), told('Chapter | Who | Days\nKings | Sam | 3')], [['Kings | n: 1 | days: 3', 'Ruth | n: 2 | days: 1'], ['Kings | days: 3 | who: Sam']]);
same('if all of them are known, it’s the first one with words below', ['Phase | Who | Days\nDesign | Sam | 5', 'Vendor | Cost | Due\nFlorist | 300 | Jan 9', 'Day | Room | Who\nMonday | Kitchen | Sam', 'Who | Notes\nSam | Bring ice', '# | Room | Days\n1 | Kitchen | 2', 'Week | Goal\nWeek 1 | Choose a topic'].map(x => told(x)),
  [['Design | days: 5 | who: Sam'], ['Florist | note: Cost: 300\nDue: Jan 9'], ['Kitchen | who: Sam | note: Day: Monday'], ['Bring ice | who: Sam'], ['Kitchen | n: 1 | days: 2'], ['Choose a topic | note: Week 1']]);
same('in the middle of a table, such a row is a task', told('Task | Who\nClean | Sam\nRooms | Team\nPaint | Ana'), ['Clean | who: Sam', 'Rooms | who: Team', 'Paint | who: Ana']);
same('and so is one in the middle of a list', told('Paint | Sam\nItem | blue\nClean | Ana'), ['Paint | note: Sam', 'Item | note: blue', 'Clean | note: Ana']);
same('one with a number in front is a task, whatever its words', told('1 | Team | Notes\n2 | Paint | Sam'), ['Team | n: 1 | note: Notes', 'Paint | n: 2 | note: Sam']);
same('“Task” in front of a task is no title', [told('Task | Paint the wall'), told('Task | Paint the wall\nWait | It dries')], [['Paint the wall'], ['Paint the wall', 'Wait: It dries | kind: wait']]);
same('two known titles are enough if the first one is about the task', told('Task | Days | Cost in 2026\nBook the hall | 2 | 300'), ['Book the hall | days: 2 | note: Cost in 2026: 300']);
same('below a title the app doesn’t know, a length counts if no other column has them', [told('Task | Colour | Size\nPaint the door | red | 2 days'), told('Task | Days | Setup\nPaint |  | 1 day')], [['Paint the door | days: 2 | note: Colour: red'], ['Paint | note: Setup: 1 day']]);
same('“Done” above boxes, ticked or empty', told('Done | Task\n | Paint\nx | Clean'), ['Paint', 'Clean | status: done']);
// Rows that aren't like the others
same('a row that only has words in front is a title, and what else it says is told', told('# | Task | Days\nThe kitchen |  | \n1 | Paint | 2\nThe hall |  | 3\n2 | Clean | 1'), ['Paint | n: 1 | days: 2 | group: The kitchen', 'Clean | n: 2 | days: 1 | group: The hall', '(unread) The hall |  | 3']);
same('a title above a table counts for all of it, until a row in the table is one', [told('# The house\nTask | Days\nPaint | 2'), told('# The house\nTask | Days\nClean | 1\nTHE KITCHEN | \nPaint | 2')], [['Paint | days: 2 | group: The house'], ['Clean | days: 1 | group: The house', 'Paint | days: 2 | group: THE KITCHEN']]);
same('a row that’s only a heading isn’t told', told('Phase | Task | Days\nFood |  | \n | Buy ice | 1'), ['Buy ice | days: 1 | group: Food']);
same('somebody without a task is told, and is no title', told('Who | Task\nSam | Bring ice\nAna | \nBob | Bring chairs'), ['Bring ice | who: Sam', 'Bring chairs | who: Bob', '(unread) Ana |']);
same('a total without a word is told, too', told('Task | Days\nPaint | 2\nClean | 1\n | 3'), ['Paint | days: 2', 'Clean | days: 1', '(unread) | 3']);
same('a line without columns, right under a table', told('# | Task | Days\n1 | Paint | 2\nBuy ice, 1 day'), ['Paint | n: 1 | days: 2', 'Buy ice | days: 1']);
same('no name, but a description', told('Task | Description | Days\n | Paint the wall | 2\nClean | Sweep first | 1'), ['Paint the wall | days: 2', 'Clean | days: 1 | note: Sweep first']);
same('big letters inside a name don’t make it a title', told('Task | Days\nPaint the DOOR RED | \nClean | 1'), ['Paint the DOOR RED', 'Clean | days: 1']);
same('something that takes no time is a milestone', told('The plan is done, 0 days\nThe hall is ours | 0 days'), ['The plan is done | days: 0 | kind: milestone', 'The hall is ours | days: 0 | kind: milestone']);
same('“To do” above a list isn’t on it', told('To do\nBuy ice\nCall Sam'), ['Buy ice', 'Call Sam']);
same('a week or a day in front of a task is its heading, also for the empty rows below', told('Week 1 | Choose a topic\nWeek 2 | Write the outline | 2 days\n | Find three sources\nMonday | Buy ice'), ['Choose a topic | group: Week 1', 'Write the outline | days: 2 | group: Week 2', 'Find three sources | group: Week 2', 'Buy ice | group: Monday']);
same('a time, a date or a length in front of it isn’t its name', told('9:00 am | Set up\n10:00-11:30 | Rehearse\nApril 17 | Host the dinner\n2 days | Paint the wall'), ['Set up | note: 9:00 am', 'Rehearse | note: 10:00-11:30', 'Host the dinner | note: April 17', 'Paint the wall | days: 2']);
same('unless that’s all there is', told('Week 1 | 2 days\nDay 1 | done'), ['Week 1 | days: 2', 'Day 1 | status: done']);
// Cells
same('“none” and “-” change nothing about the order', [told('Paint | - | 2 days\nClean | - | 1 day'), told('Task | Who | Days\nPaint | none | 2\nClean | none | 1'), told('1 | Buy | 1 day\n2 | Mix | 1 day | after 1 | none')], [['Paint | days: 2', 'Clean | days: 1'], ['Paint | days: 2', 'Clean | days: 1'], ['Buy | n: 1 | days: 1', 'Mix | n: 2 | days: 1 | after: 1']]);
same('numbers by themselves are links if they’re other tasks’ numbers', told('1\tBuy\t1 day\n2\tMix\t1 day\t1\n3\tPaint\t2 days\t1, 2\n4\tDry\t1 day\t4\n5\tCount\t1 day\t2,500'), ['Buy | n: 1 | days: 1', 'Mix | n: 2 | days: 1 | after: 1', 'Paint | n: 3 | days: 2 | after: 1,2', 'Dry | n: 4 | days: 1 | kind: wait | note: 4', 'Count | n: 5 | days: 1 | note: 2,500']);
same('what’s behind a link goes into the note', told('1 | Buy | needs 3\n2 | Mix | depends on 1 (once it’s here)\n3 | Paint | after 1 and 2 are done\n4 | Dry | after 3 (Sam has the key)'), ['Buy | n: 1 | after: 3', 'Mix | n: 2 | after: 1 | note: once it’s here', 'Paint | n: 3 | after: 1,2', 'Dry | n: 4 | kind: wait | after: 3 | note: Sam has the key']);
same('a day in a cell, and what else is there', told('The party | on April 17 at 3 pm\nThe talk | on April 18 (Sunday)\nThe walk | on April 19, all day\nThe start | on December 21'), ['The party | days: 1 | kind: event | on: 2027-04-17 | note: at 3 pm', 'The talk | days: 1 | kind: event | on: 2027-04-18', 'The walk | days: 1 | kind: event | on: 2027-04-19 | note: all day', 'The start | days: 1 | kind: event | on: 2026-12-21']);
same('how far a task is, without a title above it', told('Paint | 2 days | done\nClean | 1 day | in progress'), ['Paint | days: 2 | status: done', 'Clean | days: 1 | status: doing']);
same('“after 5” in a list with numbers, if there’s no task 5 before it', [told('1. Cook\n2. Eat\n3. Call Mom after 5').at(-1), told('10. Cook\n11. Eat\n12. Call Mom after 5').at(-1), told('1. Cook\n2. Eat after 1').at(-1), told('5. Cook\n6. Eat\n3. Rest after 5').at(-1)], ['Call Mom after 5 | n: 3', 'Call Mom after 5 | n: 12', 'Eat | n: 2 | after: 1', 'Rest | n: 3 | after: 5']);
// From an AI chat
same('bold titles, with a number in front if their list is pushed in', [told('**Food**\n- Buy ice, 1 day\n**Music**\n- Find a band'), told('1. **Food**\n   - Buy ice, 1 day\n2. **Music**\n   - Find a band'), told('1. **Buy ice**\n2. **Call Sam**')], [['Buy ice | days: 1 | group: Food', 'Find a band | group: Music'], ['Buy ice | days: 1 | group: Food', 'Find a band | group: Music'], ['Buy ice | n: 1', 'Call Sam | n: 2']]);
same('a block that ends on its last line', told('```\n1 | Paint | 1 day | none | must\n2 | Clean | 1 day | after 1 | must```'), ['Paint | n: 1 | days: 1 | after:  | priority: must', 'Clean | n: 2 | days: 1 | after: 1 | priority: must']);
same('an answer that’s only a plain list', told('Buy ice, 1 day\nCall Sam', 'answer'), ['Buy ice | days: 1', 'Call Sam']);
same('a cell with a line break in it is still one cell', told('Task\tDays\tNotes\nBuy ice\t1\t"Two bags\nfrom ""Main"""\nCall Sam\t2\t'), ['Buy ice | days: 1 | note: Two bags from "Main"', 'Call Sam | days: 2']);
same('ticked is done: in a list, and in a spreadsheet’s boxes', [told('[x] Book the hall\n[ ] Order the cake\n- [x] Call Sam, 1 day\n☑ Buy ice\n☐ Buy plates'), told('Done\tTask\nTRUE\tBook the hall\nFALSE\tOrder the cake\nFALSE\t'), told('TRUE\tBook the hall\nFALSE\tOrder the cake')],
  [['Book the hall | status: done', 'Order the cake', 'Call Sam | days: 1 | status: done', 'Buy ice | status: done', 'Buy plates'], ['Book the hall | status: done', 'Order the cake | status: todo'], ['Book the hall | status: done', 'Order the cake']]);
same('titles for the lines below them: weeks, days, and how long before', told('Week 1\nBuy ice\nMonday\nEat\nDay of the wedding\nRest\n2 weeks before the trip\nPack\nWeek 1 review\nDay care'), ['Buy ice | group: Week 1', 'Eat | group: Monday', 'Rest | group: Day of the wedding', ...['Pack', 'Week 1 review', 'Day care'].map(x => `${x} | group: 2 weeks before the trip`)]);
same('in a table, a row in capitals is one, too. In a list, it’s only loud', [told('Task\tDays\nFOOD\t\nPick a menu\t1'), told('BUY ICE\nCALL SAM')], [['Pick a menu | days: 1 | group: FOOD'], ['BUY ICE', 'CALL SAM']]);
same('the name of a whole table, above its titles, is told, and rows that have only their first cell are titles', told('WEDDING CHECKLIST\t\t\nTask\tDeadline\tDone?\n12 months before\t\t\nPick a date\t1/5\tx\n6 months before\t\t\nOrder the dress\t6/1\t'), ['Pick a date | group: 12 months before | status: done | note: Deadline: 1/5', 'Order the dress | group: 6 months before | note: Deadline: 6/1', '(unread) WEDDING CHECKLIST']);
same('a task with a number in front, in any language', [told('1. 물 사기\n2. 의자 빌리기, 2 days\n3) Купить торт\n4. 買い物\n5. שולחן'), told('1. 물 사기\t\n2. 의자 빌리기\t2 days')], [['물 사기 | n: 1', '의자 빌리기 | n: 2 | days: 2', 'Купить торт | n: 3', '買い物 | n: 4', 'שולחן | n: 5'], ['물 사기 | n: 1', '의자 빌리기 | n: 2 | days: 2']]);
same('a line without a letter, a number or a picture says nothing', told('🎂\n#\n…\n***\nBuy ice'), ['🎂', 'Buy ice']);
same('titles without any rows are told, too', [told('Task | Days'), told('Task | Days\nTask | Who\nBuy ice | Sam'), told('Task | Days\nBuy ice')], [['(unread) Task | Days'], ['Buy ice | who: Sam', '(unread) Task | Days'], ['Buy ice', '(unread) Task | Days']]);
same('the kind in front, and nobody mistakes that for titles', told('Task | Write the page | Team\nMilestone | The page is up | Team'), ['Write the page | note: Team', 'The page is up | days: 0 | kind: milestone | note: Team']);
same('a row in the middle that has only some words of a title is a task', told('Book the hall | Ana | 2 days\nDescription | Ben | Team\nEat | Sam | 1 day'), ['Book the hall | days: 2 | note: Ana', 'Description | note: Ben\nTeam', 'Eat | days: 1 | note: Sam']);
same('and a new table can start there, or right below a list', [told('Task | Days\nPaint | 2\nTask | Who\nEat | Ana'), told('•\tBuy ice\nChapter\tTask\tDays\nOne\tRead\t2')], [['Paint | days: 2', 'Eat | who: Ana'], ['Buy ice', 'Read | days: 2 | note: Chapter: One']]);
same('a title with nothing under it is told, but not one with another title right below it', [told('Food:\n- Buy ice\nParty supplies:'), told('# Party\n## Food\nBuy ice\n# Music\n# After\nClean up')], [['Buy ice | group: Food', '(bare) Party supplies'], ['Buy ice | group: Food', 'Clean up | group: After', '(bare) Music']]);
same('a length on its own line belongs to the task above. Anything else there is told', told('Paint the wall\n2 days\nBuy ice\nmust\nafter 2'), ['Paint the wall | days: 2', 'Buy ice', '(unread) must', '(unread) after 2']);
same('the end of a name is cut off in the right place, or not at all', told('Paint the wall (Sam, 2 days)\nBuild a house, 500 days\nMeet Ana (at the hall, after 1)\nParty on April 31\nPaint, 1/2 day, after 1, 2, and 3'), ['Paint the wall (Sam) | days: 2', 'Build a house, 500 days', 'Meet Ana (at the hall) | after: 1', 'Party on April 31', 'Paint | days: 0.5 | after: 1,2,3']);
same('“after 5” is another task only if that comes first in the list', told('1. Buy groceries\n2. Call Mom after 5\n3. Cook after 1\n4. Eat after tasks 2 and 3'), ['Buy groceries | n: 1', 'Call Mom after 5 | n: 2', 'Cook | n: 3 | after: 1', 'Eat | n: 4 | after: 2,3']);
same('7,521 isn’t task 7 and task 521', told('Book the hall | 7,521'), ['Book the hall | note: 7,521']);
{
  const long = 'word '.repeat(700).trim(), endless = 'x'.repeat(20001), [t] = makeTasks(readList(`Task\tNotes\nCall Sam\t${long}`)).tasks;
  same('a long note isn’t cut', [t.name, t.note === long], ['Call Sam', true]); same('a line that’s longer than the app can keep is told', told(`Buy ice\n${endless}`), ['Buy ice', `(unread) ${endless}`]);
}
same('an AI’s bullets are the list, whatever they look like, and not the sentences around them', [told('Here’s what’s still missing:\n- Buy cups\nAssume | Nothing else is missing', 'answer'), told('Sure!\n☐ Buy plates\n[ ] Buy cups\n1. Call Sam\nGood luck!', 'answer')],
  [['Buy cups', '(assumptions) Nothing else is missing', '(rest) Here’s what’s still missing:'], ['Buy plates', 'Buy cups', 'Call Sam | n: 1', '(rest) Sure!', '(rest) Good luck!']]);
same('and one with nothing in it that can be read doesn’t either', [told(`Buy ice\nCall Sam\n${T}\n40\n${T}`), told(`Buy ice\n${T}\nx | none\n${T}`)], [['Buy ice', 'Call Sam'], ['Buy ice']]);
same('a row with a group and no name is a task if the one below it has no name either', told('Phase | Task | Days\nFood | | 2\n | n/a | 1\nMusic | Find a band | 1'), ['Food | days: 2', 'Find a band | days: 1 | group: Music', '(unread) | n/a | 1']);
same('a code block with something else in it hides nothing', [told(`- Buy ice\n${T}\nSome words\n${T}\nAssume | We have cups`, 'answer'), told(`${T}\nSome words\n${T}\nAssume | We have cups`, 'answer'), told(`Risk | Rain | 2 | 3\n- Buy ice\n${T}\nSome words\n${T}`)],
  [['Buy ice', '(assumptions) We have cups', '(rest) Some words'], ['(assumptions) We have cups', '(rest) Some words'], ['Buy ice', '(risks) Rain', '(rest) Some words']]);

// Made-up lists and tables in which every word is one of a kind: each has to be somewhere in the tasks, or in what's told. And a list next to a
// draft always comes to an end, with every line in the plan or told. (Random numbers that are the same every time.)
{
  let seed = 5; const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, pick = a => a[Math.floor(rnd() * a.length)], some = (n, f) => Array.from({ length: n }, f);
  const used = new Set(), word = () => { let w; do w = some(4, () => pick('bcdfglmnprtvz') + pick('aeiou')).join(''); while (used.has(w)); used.add(w); return w; }, korean = () => { let w; do w = some(3, () => String.fromCharCode(0xac00 + Math.floor(rnd() * 11172))).join(''); while (used.has(w)); used.add(w); return w; }, Word = () => { const w = word(); return w[0].toUpperCase() + w.slice(1); };
  const TITLES = ['#', 'Task', 'Subtask', 'Name', 'Item', 'Days', 'Time', 'After', 'Who', 'Priority', 'Phase', 'Category', 'Status', 'Done', 'Type', 'Notes', 'Start', 'Cost', 'Step', 'Room', ''], cell = () => pick([Word, Word, korean, () => `Buy ${word()} ${word()}`, () => `${word()} ${word()}`, () => pick(['', '', '-', 'none', '2 days', '3', '40', 'after 1', 'must', 'x', 'TRUE', 'Done', 'Total', 'on March 9', 'Milestone'])])();
  let title = '';          // each text has one kind of title: with two, “# Party” right above “## Food” isn't told. (For the same reason, no “#” stands right above a table: a row in it can be a title.)
  const end = () => pick(['', '', ', 2 days', ' (3 days)', ', after 1', ' on March 9', ', must', () => ` (${word()}, 1 day)`, () => ` - ${word()}`, () => `, ${word()} after 5`]), front = () => pick(['', '', '- ', '•\t', '[x] ', '1. ', '\t']), say = x => typeof x === 'function' ? x() : x;
  const plainOnes = () => some(1 + Math.floor(rnd() * 6), () => rnd() < .15 ? title ? `# ${Word()}` : `${Word()}:` : `${front()}${rnd() < .2 ? korean() : `Ask ${word()}`}${say(end())}`), table = () => { const by = pick(['\t', '\t', ' | ']), wide = 1 + Math.floor(rnd() * 5); return [...(rnd() < .8 ? [some(wide, () => pick(TITLES)).join(by)] : []), ...some(1 + Math.floor(rnd() * 5), () => some(wide, cell).join(by))]; };
  const words = text => (text.match(/\b(?:[bcdfglmnprtvz][aeiou]){4}\b|[가-힣]{3}/gi) || []).map(w => w.toLowerCase()), lost = [], gone = [], wrong = [];
  for (let round = 0; round < 3000; round++) {
    title = pick(['', '#']); const above = () => { const l = plainOnes(); while (/^#/.test(l.at(-1) || '')) l.pop(); return l; }, lines = pick([plainOnes, table, () => [...above(), ...table()], () => [...above(), T, ...table(), T, ...plainOnes()], () => [...plainOnes().filter(l => !/^#|:$/.test(l)), `1 | ${word()} | 1 day | none | must`]])(), text = lines.join('\n'), all = r => JSON.stringify([makeTasks(r).tasks, r.risks, r.assumptions, r.rest, r.unread, r.bare]).toLowerCase();
    const r = readList(text, { from: NOW }), alone = all(r); if (words(text).some(w => !alone.includes(w))) lost.push(text);
    if (text.trim() && r.rest.length && !r.tasks.length && !r.risks.length && !r.assumptions.length && !r.unread.length && !r.bare.length) gone.push(text);
    const both = all(keepAll(text, readList('1 | Paint | 1 day | none | must\n2 | Clean | 1 day | after 1 | must', { from: NOW, form: 'answer' }), { from: NOW, add: true, under: 'What you typed' })); if (words(text).some(w => !both.includes(w))) wrong.push(text);
  }
  same('in 3,000 made-up lists and tables, no word goes missing', [lost.length, lost.sort((a, b) => a.length - b.length)[0]], [0, undefined]); same('some line always counts', gone, []); same('and next to a draft, none does either', [wrong.length, wrong.sort((a, b) => a.length - b.length)[0]], [0, undefined]);
}

// ---------- Making tasks ----------
{
  const { tasks, unsure } = makeTasks(readList('A\nB\nC'));
  ok('no order given: each waits for the one above', unsure === 'app' && !tasks[0].needs.length && tasks[1].needs[0] === tasks[0].id && tasks[2].needs[0] === tasks[1].id);
  same('they’re mine unless someone else is named', tasks.map(t => t.who), ['Me', 'Me', 'Me']);
}
{
  const { tasks, unsure, lost } = makeTasks(readList('1 | A | 1 day | none\n2 | B | 1 day | after 1, 9\n3 | C | 1 day | none'));
  ok('an order given: nothing else is linked', unsure === 'draft' && !tasks[2].needs.length && tasks[1].needs[0] === tasks[0].id);
  same('a link to a task that isn’t there is dropped and counted', lost, 1);
}
{
  const { tasks, broken } = makeTasks(readList('1 | A | 1 day | after 3\n2 | B | 1 day | after 1\n3 | C | 1 day | after 2'));
  ok('a circle is broken and reported', broken === 1 && !findLoop(tasks));
}
same('a task that would wait for itself is a link that can’t be made', [makeTasks(readList('Hang shelves, 1 day, after 1'))].map(m => [m.lost, m.broken, m.tasks[0].needs.length])[0], [1, 0, 0]);
{ const { tasks } = makeTasks(readList('Buy, 1 day\n2. Paint, 1 day\n1. Sand, 1 day\nHang, 1 day, after 1')); same('a number in the list counts before a place in it', tasks[3].needs, [tasks[2].id]); }
{ const long = `Ask ${'every neighbor on the street '.repeat(7)}whether they can come`, [t] = makeTasks(readList(`${long}, 1 day`)).tasks; ok('a name that’s too long to be one is whole in the note', t.name.length < 125 && t.name.endsWith('…') && long.startsWith(t.name.slice(0, -1)) && t.note === long && t.days === 1, JSON.stringify(t)); }

// New tasks in a project that has some: above the finish line, and in the order the app assumed as long as nobody has checked it.
{
  const start = makeTasks(readList('Sand, 1 day\nPaint, 1 day\nMilestone: The room is ready')), p = cleanProject({ name: 'Room', start: NOW, tasks: start.tasks, unsure: start.unsure }), id = n => p.tasks.find(t => t.name === n).id;
  const add = (project, text) => { const list = addTasks(project, makeTasks(readList(text))); return list.map(t => [t.name, t.needs.map(x => list.find(y => y.id === x).name)]); };
  same('one more: before the finish line, which now waits for it, too', add(p, 'Hang shelves, 1 day'), [['Sand', []], ['Paint', ['Sand']], ['Hang shelves', ['Paint']], ['The room is ready', ['Paint', 'Hang shelves']]]);
  same('a whole list goes on one after the other', add(p, 'Hang shelves\nClean').slice(2), [['Hang shelves', ['Paint']], ['Clean', ['Hang shelves']], ['The room is ready', ['Paint', 'Clean']]]);
  same('once the order is checked, nothing is linked by guessing', add({ ...p, unsure: undefined }, 'Hang shelves').slice(2), [['Hang shelves', []], ['The room is ready', ['Paint']]]);
  same('a list with its own order keeps it', add(p, 'Buy shelves, 1 day\nHang them, 1 day, after 1').slice(2), [['Buy shelves', []], ['Hang them', ['Buy shelves']], ['The room is ready', ['Paint']]]);
  same('no finish line: at the end', add({ ...p, tasks: p.tasks.slice(0, 2) }, 'Clean').slice(1), [['Paint', ['Sand']], ['Clean', ['Paint']]]);
  same('a finish line that’s been reached isn’t the end of the list any more', add({ ...p, tasks: p.tasks.map(t => ({ ...t, status: 'done' })) }, 'Clean').slice(2), [['The room is ready', ['Paint']], ['Clean', []]]);
  same('into an empty project', add({ ...p, tasks: [], unsure: undefined }, 'Clean'), [['Clean', []]]);
  same('and nothing ever goes round in a circle', add({ ...p, tasks: [{ ...p.tasks[0], needs: [id('The room is ready')] }, { ...p.tasks[2], needs: [] }] }, 'Clean'), [['Sand', ['The room is ready']], ['Clean', ['Sand']], ['The room is ready', []]]);
}
same('one task has no order to check', makeTasks(readList('A')).unsure, undefined);
same('an order somebody typed needs no check', makeTasks(readList('Buy paint, 1 day\nPaint, 2 days, after 1')).unsure, undefined);
same('a table says in its titles what kind of days it counts', ['Business days', 'Work days', 'Workdays', 'Duration (business days)', 'Calendar days', 'Elapsed days', 'Days', 'Work duration'].map(title => readList(`Task\t${title}\nWait for the permit\t5\nPaint\t7`).tasks.map(t => t.days)), [[7, 7], [7, 7], [7, 7], [7, 7], [5, 5], [5, 5], [5, 7], [5, 7]]);
same('“5 days” under “Business days” are business days. But what a cell says itself comes first', readList('Task\tBusiness days\nWait for the permit\t5 days\nWait for the bank\t5 calendar days\nWait for the lamp\t1 week').tasks.map(t => t.days), [7, 5, 7]);
same('only what stands with the length says what kind of days they are', readList('Wait for the calendar, day by day, 7 days\nPrint the calendar days, 7 days\nWait for a business day, 3 days\nOrder the business day planner, wait 3 days').tasks.map(t => t.days), [7, 7, 3, 3]);
same('calendar days of work are fewer work days, and never too few', readList('Paint, 7 calendar days\nSand, 3 calendar days\nOrder the lamp, wait 5 business days\nOrder the bulb (5 working days of waiting)\nWait for the bank, 7 calendar days').tasks.map(t => [t.kind, t.days]), [['work', 5], ['work', 3], ['wait', 7], ['wait', 7], ['wait', 7]]);
same('a week of work is as long as the project’s week. Waiting and events have their weekends in them', readList('Paint, 2 weeks\nWait for the permit, 2 weeks\nEvent: Camp, 1 week, on 2027-07-05\nWait for the paint to dry, 24 hours\nWait for the glue, 2 hours\nPaint again, 24 hours\nWait for the bank, 5 business days\nWait for the bank again, 3 working days\nCall the bank, 5 business days', { perWeek: 2, from: '2027-01-04' }).tasks.map(t => [t.kind, t.days]), [['work', 4], ['wait', 14], ['event', 7], ['wait', 1], ['wait', .25], ['work', 3], ['wait', 7], ['wait', 5], ['work', 5]]);
same('in columns, too', readList('Task | Length (weeks)\nPaint | 2\nWait for the permit | 2\n\n1 | Wait for the paint | 1 week | after 1 | must\n2 | Paint | 1 week | none | must').tasks.map(t => [t.kind, t.days]).slice(0, 2), [['work', 10], ['wait', 14]]);
same('the kind of a task is often clear only later, and then its length is right, too', readList('Wait for the permit\n1 week\nWait for the bank\n5 business days\nPaint\n1 week\nType\tTask\tDuration\nWait\tThe glue dries\t1 week\nTask\tGlue it\t1 week\nMilestone\tIt’s glued\t1 week', { from: NOW }).tasks.map(t => [t.kind, t.days, t.note]), [['wait', 7, ''], ['wait', 7, '5 business days'], ['work', 5, ''], ['wait', 7, ''], ['work', 5, ''], ['milestone', 0, 'Duration: 1 week']]);
same('if the app counts the days another way than somebody wrote them, the words stay in the note', readList('Wait for the permit, 2 business days\nWait for the lamp\n5 business days\nOrder the bulb, wait 5 working days\nPaint, 7 calendar days\nEvent: Conference, 6 business days\n\nTask\tBusiness days\tNotes\nWait for the bank\t5\tAsk Kim').tasks.map(t => [t.days, t.note]),
  [[3, '2 business days'], [7, '5 business days'], [7, 'wait 5 working days'], [5, '7 calendar days'], [8, '6 business days'], [7, 'Ask Kim\nBusiness days: 5']]);
{ // Every kind of task, every way to write it: either it's still the same number of days, or the words are there.
  const gone = [], kinds = new Set();
  for (const which of ['business', 'working', 'calendar', 'elapsed']) for (const n of [.5, 1, 2, 3, 5, 6, 7, 10, 60, 300, 500]) for (const name of ['Paint', 'Wait for the bank', 'Wait: Paint dries', 'Event: Camp'])
    for (const list of [`${name}, ${n} ${which} days`, `${name} (${n} ${which} days)`, `${name}\n${n} ${which} days`, `1 | ${name} | ${n} ${which} days | none | must`, `Task\t${which} days\n${name}\t${n}`, `Task\tDuration (${which} days)\n${name}\t${n}`, `Task\tDays\n${name}\t${n} ${which} days`]) {
      const { tasks: [t], rest, unread } = readList(list, { from: NOW }); kinds.add(`${t.kind} ${t.days === n}`);
      if (t.days !== n && !new RegExp(`(^|[^.\\d])${n} ${which} days|${which} days\\)?: ${n}$`, 'im').test([t.name, t.note, ...rest, ...unread].join('\n'))) gone.push(`${list} → ${t.days}`); }
  same('and whichever way it’s written, either the number is the same or the words are there', [gone.length, gone[0], [...kinds].sort()], [0, undefined, ['event false', 'event true', 'wait false', 'wait true', 'work false', 'work true']]);
}
same('a milestone takes no time, so its length goes into the note once, the way it was written', readList('Milestone: It’s dry, 14 calendar days\nMilestone: It’s glued, 5 business days\nMilestone: It’s up, 2 weeks\nMilestone: It’s paid, 2 days\nMilestone: It’s printed, 90 weeks\nMilestone: It’s over').tasks.map(t => [t.name, t.kind, t.days, t.note]),
  [['It’s dry', 'milestone', 0, '14 calendar days'], ['It’s glued', 'milestone', 0, '5 business days'], ['It’s up', 'milestone', 0, '2 weeks'], ['It’s paid', 'milestone', 0, 'Length: 2 days'], ['It’s printed, 90 weeks', 'milestone', 0, ''], ['It’s over', 'milestone', 0, '']]);
same('and if it’s the same number, or a week, there’s nothing to keep', readList('Wait for the paint, 2 days\nWait for the visa, 2 weeks\nWait for the glue, 24 hours\nPaint, 5 business days\nSand, 2 calendar days\nWait for the lamp, 5 calendar days\nEvent: Conference, 3 business days\n\nTask\tBusiness days\nWait for the bank\t1 week\nPaint again\t7').tasks.map(t => [t.days, t.note]),
  [[2, ''], [14, ''], [1, ''], [5, ''], [2, ''], [5, ''], [3, ''], [7, ''], [7, '']]);
same('an event that has its day in another cell', readList('Task\tLength\tDate\nEvent: Camp\t1 week\t2027-07-05\nPack for camp\t1 week\t2027-07-02', { from: NOW }).tasks.map(t => [t.kind, t.days, t.on, t.note]), [['event', 7, '2027-07-05', ''], ['work', 5, null, 'Date: 2027-07-02']]);
same('a length there’s no room for isn’t lost, whichever way it’s counted', ['Wait for the visa, 60 weeks', 'Paint, 90 weeks', '1 | Wait for the visa | 60 weeks | none | must', 'Wait for the visa, 57 weeks', 'Paint, 57 weeks'].map(line => told(line)[0]), ['Wait for the visa, 60 weeks | kind: wait', 'Paint, 90 weeks', 'Wait for the visa | n: 1 | kind: wait | after:  | priority: must | note: 60 weeks', 'Wait for the visa | days: 399 | kind: wait', 'Paint | days: 285']);
same('a length that’s too long for waiting still counts for work', ['Write the book, 60 weeks', 'Do the taxes, 300 business days', 'Paint\n60 weeks', '1 | Paint | 60 weeks | none | must', 'Wait for the visa\n60 weeks', 'Wait for the bank, 300 business days'].map(line => { const { tasks: [t], rest, unread } = readList(line); return [t.name, t.days, t.note, rest.length + unread.length]; }),
  [['Write the book', 300, '', 0], ['Do the taxes', 300, '', 0], ['Paint', 300, '', 0], ['Paint', 300, '', 0], ['Wait for the visa', null, '', 1], ['Wait for the bank, 300 business days', null, '', 0]]);
same('and if it’s clear only later that it’s a wait or an event, the words go into the note', readList('Task\tLength (weeks)\tType\nThe visa comes\t60\tWait\nPaint\t60\tTask').tasks.map(t => [t.kind, t.days, t.note]).concat(readList('Camp on 2027-07-05, 60 weeks', { from: NOW }).tasks.map(t => [t.kind, t.days, t.note])), [['wait', null, 'Length (weeks): 60'], ['work', 300, ''], ['event', 1, '60 weeks']]);
same('an event fills its day after eight hours, and has a weekend in it only if it goes over one', readList(['Workshop, 4 hours', 'Race, 12 hours', 'Retreat, 48 hours', 'Conference, 3 business days', 'Conference, 5 business days', 'Conference, 6 business days', 'Fair, 1 week', 'Fair, 7 calendar days'].map(line => `Event: ${line}`).join('\n')).tasks.map(t => t.days), [.5, 1, 2, 3, 5, 8, 7, 7]);
same('waiting, written the way people write it', readList('Wait for the permit, 5 days waiting\nLet the paint dry, 1 day of waiting\nPermit, wait 2 weeks\nWait for Sam, 3 days\nWait tables at the fair, 1 day').tasks.map(t => [t.name, t.kind, t.days]), [['Wait for the permit', 'wait', 5], ['Let the paint dry', 'wait', 1], ['Permit', 'wait', 14], ['Wait for Sam', 'wait', 3], ['Wait tables at the fair', 'work', 1]]);
// What waits by its name alone. A name that only sounds like it is work: most tasks are, and a wait would count its weekends.
{ const kind = name => readList(name, { from: NOW }).tasks.map(t => `${t.name}: ${t.kind}`).join(), not = (what, list) => list.filter(name => kind(name) !== `${name}: ${what}`);
  same('what waits by its name', not('wait', ['Dry', 'Dry overnight', 'Let it dry', 'Let the glue set', 'Let the dough rise', 'Leave the cake to cool', 'Allow the paint to cure', 'Paint drying', 'Drying time', 'The glue dries', 'Wait', 'Waiting period', 'Wait overnight', 'Wait until it’s dry', 'Wait to hear from the bank', 'Waiting on Sam', 'Wait (paint)', 'Wait: paint', 'Wait – paint', 'Wait - paint']), []);
  same('and what only sounds like it', not('work', ['Rest', 'Rest day', 'Dry the dishes', 'Dry run', 'Let Sam know', 'Let the kids set the table', 'Let the dog out', 'Set the table', 'Soak the beans', 'Chill', 'Allow Sam to edit the file', 'Buy a drying rack', 'Compare drying times', 'Wait tables at the fair', 'Wait-list emails', 'Waiting list', 'Waiting-room chairs', 'Waiter training']), []); }
reads('a length inside the name of something that waits', { 'Wait 3 days for the glue': ['Wait for the glue', 3, 'wait'], 'Wait up to 3 weeks for the permit': ['Wait for the permit', 21, 'wait'], 'Let it dry for 24 hours before the second coat': ['Let it dry before the second coat', 1, 'wait'], 'Allow 24 hours to dry': ['Allow time to dry', 1, 'wait'], 'Allow at least 2 days for the glue to set': ['Allow time for the glue to set', 2, 'wait'], 'Wait 48 hours before you call again': ['Wait before you call again', 2, 'wait'],
  'Buy 3 day passes': ['Buy 3 day passes', null], 'Rent a van for 2 days': ['Rent a van for 2 days', null] });
reads('about how long', { 'Wait at least 24 hours': ['Wait', 1, 'wait'], 'Wait another 2 days': ['Wait', 2, 'wait'], 'Wait about a week': ['Wait', 7, 'wait'], 'Wait 2 more days': ['Wait', 2, 'wait'], 'Paint, up to 3 days': ['Paint', 3], 'Paint, roughly 5 weekdays': ['Paint', 5] });
// Work and waiting in one line are two tasks, one after the other. “After 2” still means the second line: its last step.
const steps = text => { const { tasks } = makeTasks(readList(text, { from: NOW })); return tasks.map(t => `${t.name} ${t.kind === 'wait' ? 'waits ' : ''}${t.days ?? '?'}${t.needs.length ? ` after ${t.needs.map(n => tasks.find(x => x.id === n).name).join(' + ')}` : ''}`); };
same('several steps in one line', ['Paint the wall, 1 day, then wait 2 days', 'Paint, 1 day, wait 2 days, then hang the pictures', 'Wait a day, then paint', 'Order the tiles and wait for them, 5 days', 'Prime it, 2 hours, let it dry overnight'].map(steps),
  [['Paint the wall 1', 'Wait waits 2 after Paint the wall'], ['Paint 1', 'Wait waits 2 after Paint', 'Hang the pictures ? after Wait'], ['Wait waits 1', 'Paint ? after Wait'], ['Order the tiles ?', 'Wait for them waits 5 after Order the tiles'], ['Prime it 0.25', 'Let it dry overnight waits ? after Prime it']]);
same('and what is still one task', ['Permit, wait 2 weeks', 'Bake it and let it cool, 3 hours', 'Sand it and then paint it, 1 day', 'Clean, then cook'].map(steps), [['Permit waits 14'], ['Bake it and let it cool 0.5'], ['Sand it and then paint it 1'], ['Clean, then cook ?']]);
same('a number means the line that has it, and what comes after that line comes after its last step', [steps('Buy paint, 1 day\nPaint, 1 day, after 1, then wait 2 days\nHang the pictures, 1 day, after 2\nClean up, 1 hour, after 1'), steps('1. Buy\n2. Paint, then wait 2 days\n3. Hang, after 2')],
  [['Buy paint 1', 'Paint 1 after Buy paint', 'Wait waits 2 after Paint', 'Hang the pictures 1 after Wait', 'Clean up 0.25 after Buy paint'], ['Buy ?', 'Paint ?', 'Wait waits 2 after Paint', 'Hang ? after Wait']]);
{ // Made-up lists, in which many lines have several steps: no word and no length goes missing, and a number still means its line. (The same every time.)
  let seed = 3, word = 0; const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, pick = a => a[Math.floor(rnd() * a.length)], own = () => { let n = ++word, w = 'z'; for (let k = 0; k < 4; k++) { w += ['ba', 'do', 'fi', 'gu', 'ka', 'le', 'mo', 'nu', 'pa', 'ri', 'so', 'tu'][n % 12]; n = Math.floor(n / 12); } return w; };
  const gone = [], astray = []; let split = 0;
  for (let round = 0; round < 1500; round++) {
    const lines = [], facts = [], numbered = rnd() < .3, count = 1 + Math.floor(rnd() * 5);
    for (let i = 0; i < count; i++) { const words = [], lengths = [], W = () => { words.push(own()); return words.at(-1); }, L = () => { const n = 1 + Math.floor(rnd() * 5), [text, days] = pick([[`${n} day${n > 1 ? 's' : ''}`, [n]], [`${n * 24} hours`, [n, n * 3]], [`${n} week${n > 1 ? 's' : ''}`, [n * 5, n * 7]], [`about ${n} days`, [n]], ['half a day', [.5]]]); lengths.push([text, days]); return text; };
      const work = () => `${pick(['Paint', 'Order', 'Glue'])} ${W()}`, wait = () => pick([() => `wait ${L()}`, () => `wait for ${W()}, ${L()}`, () => `let ${W()} dry`, () => `let it dry for ${L()}`, () => `wait ${L()} for ${W()}`, () => `allow ${L()} to dry`])(), joint = () => pick([', then ', ' and then ', ' and ', ', ', '; ', ' - ']);
      const line = pick([work, wait, () => `${work()}, ${L()}`, () => `${work()}${joint()}${wait()}`, () => `${work()}, ${L()}${joint()}${wait()}`, () => `${wait()}, then ${work()}, ${L()}`, () => `${work()}, ${L()}${joint()}${wait()}${joint()}${work()}, ${L()}`])(), after = i && rnd() < .4 ? 1 + Math.floor(rnd() * i) : 0;
      lines.push(`${numbered ? `${i + 1}. ` : ''}${line[0].toUpperCase()}${line.slice(1)}${after ? `, after ${after}` : ''}`); facts.push({ words, lengths, after }); }
    const text = lines.join('\n'), read = readList(text, { from: NOW }), { tasks, lost, broken } = makeTasks(read), all = [...tasks.flatMap(t => [t.name, t.note]), ...read.rest, ...read.unread].join('\n'), by = new Map(tasks.map(t => [t.id, t])), left = tasks.map(t => t.days); if (tasks.length > count) split++;
    for (const f of facts) { if (f.words.some(w => !new RegExp(w, 'i').test(all))) gone.push(text); for (const [said, days] of f.lengths.filter(l => !all.includes(l[0]))) { const at = left.findIndex(d => days.includes(d)); if (at >= 0) left.splice(at, 1); else gone.push(text); } }
    const inLine = f => tasks.filter(t => f.words.some(w => new RegExp(w, 'i').test(t.name))), reaches = (t, goal, seen = new Set()) => t.needs.some(n => n === goal.id || !seen.has(n) && seen.add(n) && reaches(by.get(n), goal, seen));
    if (lost || broken || facts.some(f => { const mine = f.after ? inLine(f) : [], its = f.after ? inLine(facts[f.after - 1]) : []; return mine.length && its.length && !mine.some(t => reaches(t, its.at(-1))); })) astray.push(text); }
  same('in 1,500 made-up lists with several steps in a line, no word and no length goes missing, and every number finds its line', [split > 900, gone.length, gone.sort((a, b) => a.length - b.length)[0], astray.length, astray.sort((a, b) => a.length - b.length)[0]], [true, 0, undefined, 0, undefined]);
}
same('24 hours of work and more could be working hours, or hours on the clock: the words stay', readList('Paint, 8 hours\nSand, 24 hours\nWrite, 40 hours\nWait for the glue, 40 hours').tasks.map(t => [t.days, t.note]), [[1, ''], [3, '24 hours'], [5, '40 hours'], [1.75, '']]);
same('a title can say what kind of days it counts in brackets, too', ['Days (business)', 'Duration (weekdays)', 'Duration (calendar)', 'Days (calendar)'].map(title => readList(`Task\t${title}\nWait for the permit\t5\nPaint\t7`).tasks.map(t => t.days)), [[7, 7], [7, 7], [5, 5], [5, 5]]);
// ---------- What somebody typed, and what an AI made of it ----------
// One typed task and one in the AI's list: are they about the same thing? “Marcus signs, by Marcus” means that Marcus does the drafted one.
const about = s => { const [name, who] = s.split(', by '); return { name, who }; }, found = (mine, its) => pairUp([about(mine)], [].concat(its).map(about))[0].at >= 0;
for (const [mine, its] of [
  ['Order the cake', 'Order the cake from the bakery'], ['Send invites', 'Send the invitations'], ['Put up shelves', 'Put up the shelf'], ['Parties', 'Plan the party'], ['Making the cake', 'Make the cake'], ['Shop for groceries', 'Grocery shopping'], ['Clean the hall', 'Hall cleanup'], ['Mia’s cake', 'Cake for Mia'], ['Call the DMV', 'Call the DMV at 10 am'], ['Buy 2 lamps', 'Buy 2 blue lamps'],
  ['Ana puts up the shelves', 'Put up the shelves, by Ana'], ['Marcus signs the contract', 'Sign the contract, by Marcus'], ['Call the youth group parents', 'Phone the youth group parents'], ['Paint drying', 'Wait: Paint drying'], ['Café', 'Cafe\u0301'], ['🎂', '🎂'],
  ['식당 예약', '식당 예약하기'], ['물', '물 사기'], ['교회 청소', '교회를 청소하기'], ['订餐厅', '预订餐厅'], ['ケーキを注文', '誕生日ケーキを注文する'], ['Llamar a mamá', 'Llamar a mamá por la mañana']]) ok(`“${mine}” is in “${its}”`, found(mine, its));
for (const [mine, its] of [
  ['Marcus signs the contract', 'Sign the contract'], ['Buy plates and rent chairs', ['Buy plates', 'Rent chairs']], ['Paint the kitchen wall', 'Paint the bathroom wall'], ['Call the hall', ['Call the baker', 'Clean the hall']], ['Go to the DMV', 'Go to the bank'], ['Buy food', 'Buy plates and drinks'],
  ['Ice', 'Compare prices'], ['Ring', 'Bring chairs'], ['Rent', 'Call the parents'], ['Buy water', 'Buy watermelon'], ['Order parts', 'Order party food'], ['Fix the door', 'Fix the doorbell'], ['Wash the car', 'Wash the carpet'], ['Read chapter 2', 'Read chapter 12'], ['Buy 10 chairs', 'Buy 100 chairs'], ['Set up the tables in room 3', 'Set up the tables in room 1'], ['🎂', 'Order the cake'],
  ['식당 예약', '초대장 보내기'], ['물', '선물 고르기']]) ok(`“${mine}” isn’t in ${[].concat(its).map(x => `“${x}”`).join(' or ')}`, !found(mine, its));

// Whole lists. For each typed task: where it is in the AI's list, = for the same task, ~ for one with more or other words in it, - for not there.
const pairs = (typed, drafted) => { const how = { from: NOW }; return pairUp(readList(typed, how).tasks, readList(drafted, how).tasks).map(p => p.at < 0 ? '-' : `${p.at + 1}${p.same ? '=' : '~'}`).join(' '); };
same('two that could be it: the one under the same heading', pairs('# Hall\nPaint walls', '# Kitchen\n1 | Paint the walls white | 1 day | none | must\n# Hall\n2 | Paint the walls blue | 1 day | none | must'), '2~');
same('a single letter in a longer word is nothing', [pairs('水', '1 | 水曜日に買う | 1 day | none | must'), pairs('植物に水', '1 | 植物に水をやる | 1 day | none | must')], ['-', '1=']);
const plain = (...names) => names.map((n, i) => n.startsWith('#') ? n : `${i + 1} | ${n} | 1 day | none | must`).join('\n');
same('the same name comes first, then one that holds it, then the closest one', pairs('Order the cake\nCall Ana\nSend the invites\nSing', plain('Order the cake stand', 'Order the cake', 'Call Ana’s baker', 'Send the bill', 'Send the invitations')), '2= 3~ 5= -');
same('two that are both close: the closest one, not the first one', pairs('Email the soccer team parents about weekend practice snacks\nEmail the soccer team parents about weekend practice rides', plain('Write to the soccer team parents about weekend practice rides', 'Write to the soccer team parents about weekend practice snacks')), '2~ 1~');
same('one name in two rooms: each finds the one in its own room', pairs('# Kitchen\nPaint the walls\n# Bathroom\nPaint the walls', '# Bathroom\n1 | Paint the walls | 1 day\n# Kitchen\n2 | Paint the walls | 1 day'), '2= 1=');
same('or the one that says its room', pairs('# Kitchen\nPaint the walls\n# Bathroom\nPaint the walls', plain('Paint the bathroom walls', 'Paint the kitchen walls')), '2= 1=');
same('without rooms, the first gets the first', pairs('Paint the walls\nPaint the walls', plain('Buy paint', 'Paint the walls', 'Paint the walls')), '2= 3=');
same('one of two is gone: the other room’s isn’t it', pairs('# Kitchen\nPaint the walls\n# Bathroom\nPaint the walls', '# Bathroom\n1 | Paint the walls | 1 day\n2 | Tile the floor | 1 day'), '- 1=');
same('one that sounds like another typed one doesn’t cover for it', [pairs('Call the youth group parents\nEmail the youth group parents', plain('Email the youth group parents', 'Book a room')), pairs('Team meeting\nTeam meeting', plain('Team meeting', 'Book a room')), pairs('Paint the kitchen\nPaint the kitchen ceiling', plain('Paint the kitchen ceiling', 'Clean'))], ['- 1=', '1= -', '- 1=']);
same('an event is the event, and not the work for it', [pairs('Run day on April 24', '1 | Arrange insurance for run day | 1 day\n2 | Event: Run day on April 24 | 1 day | after 1 | must | on 2027-04-24'), pairs('Party, on April 17', '1 | Plan the party | 1 day\n2 | Event: The big party | 1 day | after 1 | must | on 2027-04-17')], ['2=', '2~']);
same('a day that’s said twice is said once, but another day stays in the name', readList('1 | Event: Run day on April 24 | 1 day | none | must | on 2027-04-24\n2 | Event: Fair on April 24 | 1 day | none | must | on 2027-04-25\n3 | Mark the route on April 23 | 1 day | none | must | not before 2027-04-23', { from: NOW }).tasks.map(t => [t.name, t.on, t.notBefore]), [['Run day', '2027-04-24', null], ['Fair on April 24', '2027-04-25', null], ['Mark the route on April 23', null, '2027-04-23']]);
same('two typed ones can be in one together, but not twice the same', [pairs('Buy balloons\nBuy streamers', plain('Buy balloons and streamers', 'Hang them')), pairs('Buy balloons\nBuy balloons', plain('Buy balloons and streamers', 'Hang them'))], ['1~ 1~', '1~ -']);
same('a typed week is 5 days of work, but 7 days where the AI sees a wait', keepTyped(readList('Permit, 1 week\nPainting, 1 week\nWait: Glue drying, 1 week'), readList('1 | Wait: Permit | 3 days\n2 | Painting | 2 days\n3 | Glue drying | 2 days')).tasks.map(t => [t.kind, t.days]), [['wait', 7], ['work', 5], ['wait', 7]]);
same('with only other endings, or with the person in the name, it’s the same task', pairs('Order cake\nPlanning the party\nAna paints the wall', '1 | Order the cake | 1 day\n2 | Plan the party | 1 day\n3 | Paint the wall | 1 day | none | must | Ana'), '1= 2= 3=');
same('and where that changes the number of days, the words come along', keepTyped(readList('Permit, 5 business days\nPainting, 7 calendar days\nWait for the bank, 2 business days'), readList('1 | Wait: Permit | 14 days\n2 | Painting | 2 days\n3 | Wait for the bank | 1 day')).tasks.map(t => [t.kind, t.days, t.note]), [['wait', 7, '5 business days'], ['work', 5, '7 calendar days'], ['wait', 3, '2 business days']]);
same('a wait somebody typed without a name is the draft’s wait in the same place, and their length counts', [
  ['Paint the wall, 1 day, then wait 2 days', '1 | Buy paint | 0.5 days | none | must\n2 | Paint the wall | 2 days | after 1 | must\n3 | Wait: Paint dries | 1 day | after 2 | must\n4 | Wait: The frames arrive | 5 days | after 1 | must'],
  ['Glue it\nWait\nSand it\nWait 3 days', '1 | Glue it | 1 day | none | must\n2 | Wait: Glue dries | 1 day | after 1 | must\n3 | Sand it | 1 day | after 2 | must\n4 | Wait: Varnish dries | 1 day | after 3 | must']].map(([typed, its]) => { const { tasks, missing } = keepTyped(readList(typed), readList(its)); return [tasks.map(t => t.days), missing.length]; }), [[[.5, 1, 2, 5], 0], [[1, 1, 1, 3], 0]]);
same('a wait without a name isn’t any wait there is: if nothing says which one it is, it’s missing', (r => [r.tasks.map(t => [t.name, t.days]), r.missing.map(t => [t.name, t.days])])(keepTyped(readList('Wait 3 days\nGlue it'), readList('1 | Glue it | 1 day | none | must\n2 | Wait: Glue dries | 1 day | after 1 | must'))), [[['Glue it', 1], ['Wait: Glue dries', 1]], [['Wait', 3]]]);
same('what can’t be a task’s name isn’t missed, but an emoji is', [keepTyped(readList('…\n🎂'), readList(plain('Clean', 'Eat'))).missing.map(t => t.name)], [['🎂']]);
{
  // What somebody typed about a task stays, whatever the AI made of it
  const both = (typed, drafted) => keepTyped(readList(typed, { from: NOW }), readList(drafted, { from: NOW })), of = t => [t.name, t.kind, t.days, t.who, t.on, t.notBefore, t.priority, t.status || '', t.note], short = r => r.tasks.map(t => [t.name, t.days, t.who, t.note]);
  const r = both('Name | Days | Who | Priority | Status | Notes\nPaint the wall | 3 | Ana | should | In progress | Two coats\nBuy paint | | | | | Blue', '1 | Buy paint | 0.5 days | none | must\n2 | Paint the wall | 1 day | after 1 | must | Sam\n3 | Paint the door | 1 day | after 1 | could');
  same('the same task: all of it', r.tasks.map(of), [['Buy paint', 'work', .5, '', null, null, 'must', '', 'Blue'], ['Paint the wall', 'work', 3, 'Ana', null, null, 'should', 'doing', 'Two coats'], ['Paint the door', 'work', 1, '', null, null, 'could', '', '']]);
  same('two rooms: each keeps its own', short(both('Phase\tTask\tDays\tWho\tNotes\nKitchen\tPaint the walls\t3\tSam\tYellow\nBathroom\tPaint the walls\t1\tAna\tWhite', '# Kitchen\n1 | Paint the walls | 2 days | none | must\n# Bathroom\n2 | Paint the walls | 2 days | none | must')), [['Paint the walls', 3, 'Sam', 'Yellow'], ['Paint the walls', 1, 'Ana', 'White']]);
  same('one with more in it: only the note', short(both('Task | Days | Who | Status | Notes\nBuy balloons | 3 | Ana | Done | Blue', '1 | Buy balloons and streamers | 1 day | none | must | Sam\n2 | Hang them | 1 day | after 1 | must')), [['Buy balloons and streamers', 1, 'Sam', 'Blue'], ['Hang them', 1, '', '']]);
  same('a note goes to the right task: ice isn’t in prices', short(both('Task | Notes\nIce | Two bags', plain('Compare cake prices', 'Buy ice'))), [['Compare cake prices', 1, '', ''], ['Buy ice', 1, '', 'Two bags']]);
  same('a note the AI has repeated is there once', short(both('Task | Notes\nBuy ice | Two bags.', '1 | Buy ice | 1 day | none | must | two bags\n2 | Eat | 1 day')).map(x => x[3]), ['two bags', '']);
  same('a day somebody set', both('Party, on April 17\nSign, 1 day, not before April 2', '1 | Sign | 0.5 days | none | must\n2 | Party | 1 day | after 1 | must').tasks.map(t => [t.name, t.kind, t.days, t.on, t.notBefore]), [['Sign', 'work', 1, null, '2027-04-02'], ['Party', 'event', 1, '2027-04-17', null]]);
  same('an event: the AI’s length stays if nobody typed one', [both('Church retreat on March 5', '1 | Event: Church retreat | 3 days | none | must | on 2027-03-05\n2 | Rest | 1 day'), both('Church retreat, 2 days, on March 5', '1 | Event: Church retreat | 3 days | none | must | on 2027-03-05\n2 | Rest | 1 day')].map(x => x.tasks[0].days), [3, 2]);
  same('what takes two days isn’t a milestone, whatever the AI says', both('Hand in the report, 2 days', '1 | Milestone: Hand in the report | 0 | none | must\n2 | Rest | 1 day').tasks[0], { ...readList('1 | Hand in the report | 2 days | none | must').tasks[0], after: [] });
  const risks = both('Risk | It rains | 2 | 3 | Rent a tent\nAssume | We have chairs', 'Risk | it rains. | 1 | 1 | Stay home\nRisk | Nobody comes | 1 | 3 | Call them\nAssume | The hall is free'); same('typed risks and guesses are there once, the way somebody typed them', [risks.risks.map(x => [x.text, x.chance, x.impact, x.plan]), risks.assumptions], [[['It rains', 2, 3, 'Rent a tent'], ['Nobody comes', 1, 3, 'Call them']], ['The hall is free', 'We have chairs']]);
  same('a risk without a number typed keeps the AI’s', both('Risk: It rains', 'Risk | It rains | 3 | 1 | Stay home').risks.map(x => [x.chance, x.impact, x.plan]), [[3, 1, 'Stay home']]);
  same('nothing typed changes nothing', both('', '1 | Sign | 0.5 days | none | must').tasks.map(of), [['Sign', 'work', .5, '', null, null, 'must', '', '']]);

  // Added back at the end, in the draft's own numbers
  const add = (typed, drafted, under = 'What you typed') => { const its = readList(drafted, { from: NOW }), r = keepTyped(readList(typed, { from: NOW }), its, { add: true, under }); return { all: r.tasks, new: r.tasks.slice(its.tasks.length), missing: r.missing }; };
  same('what comes first is said in the draft’s numbers', add('1 | Sand | 1 day\n2 | Paint | 2 days | after 1\n3 | Hang the lamp | 0.25 days | after 1, 2', '5 | Paint | 1 day | none | must\n9 | Clean | 1 day | after 5 | must').new.map(t => [t.n, t.name, t.group, t.after]), [[10, 'Sand', 'What you typed', []], [11, 'Hang the lamp', 'What you typed', [10, 5]]]);
  same('each goes under its own heading, if it has one', add('# Kitchen\nPaint the walls\n# Bathroom\nPaint the walls\nTile', '# Bathroom\n1 | Paint the walls | 1 day\n2 | Clean | 1 day').new.map(t => [t.name, t.group]), [['Paint the walls', 'Kitchen'], ['Tile', 'Bathroom']]);
  same('after that, nothing is missing', [add('Sand\nPaint', '1 | Paint | 1 day | none | must').missing, add('Paint', '1 | Paint | 1 day | none | must').new], [[], []]);
  const odd = 'Wait for the permit, 2 weeks\nParty, on April 17\nMilestone: the room is ready\nCall Sam at 3 pm (twice)\nBuy 2 lamps - blue\nSign the lease, 1 day, not before April 2\nFix it, 1½ days\nClean room 2\n“Quote” the price\n植物に水をやる, 2 days\nPick a name\n🎂', facts = t => [t.name, t.kind, t.days, t.noLength, t.on, t.notBefore, t.who, t.note];
  same('and each is the way it was typed', add(odd, '1 | Something else | 1 day | none | must').new.map(facts), readList(odd, { from: NOW }).tasks.map(facts));
  same('with whoever does it, how far along it is, and its note', add('Task | Days | Who | Status | Notes\nBake bread | 1 | mary | Done | Two loaves\nCall the city | 1 | IT dept | In progress | ', '1 | Eat | 1 day | none | must').new.map(t => [t.name, t.who, t.status, t.note]), [['Bake bread', 'mary', 'done', 'Two loaves'], ['Call the city', 'IT dept', 'doing', '']]);

  // Somebody's own list can have an AI's lines in it, too, with other lines around them. None of it goes missing without being told.
  const whole = (typed, add) => { const r = keepAll(typed, readList('1 | Paint | 1 day | none | must\n2 | Clean | 1 day | after 1 | must', { from: NOW, form: 'answer' }), { from: NOW, add, under: 'What you typed' }); return [names(r), r.missing.map(t => t.name)]; };
  same('a list with an AI’s lines and others', [whole(`Buy ice\n${AB}\nClean, 2 days`), whole(`Buy ice\n${AB}\nClean, 2 days`, true)], [[['Paint', 'Clean'], ['A', 'B', 'Buy ice']], [['Paint', 'Clean', 'A', 'B', 'Buy ice'], []]]);
  same('a code block, rows around it, and more around them', [whole(`Buy ice\n1 | C | 1 day\n2 | D | 1 day\n${T}\n${AB}\n${T}\nSweep`), whole(`Buy ice\n1 | C | 1 day\n2 | D | 1 day\n${T}\n${AB}\n${T}\nSweep`, true)], [[['Paint', 'Clean'], ['A', 'B', 'C', 'D', 'Buy ice', 'Sweep']], [['Paint', 'Clean', 'A', 'B', 'C', 'D', 'Buy ice', 'Sweep'], []]]);
  same('one that’s typed twice and is in there once, and more lines after it', (r => [r.missing, r.found].map(x => x.map(t => t.name)))(keepAll('1 | Paint | 1 day\n2 | Paint | 1 day\nSweep', readList('1 | Paint | 1 day | none | must', { from: NOW, form: 'answer' }), { from: NOW })), [['Paint', 'Sweep'], ['Paint']]);
  same('a heading with nothing under it, unless the draft has it', keepAll('Food:\nGames:\nMusic:\nBook the band', readList('# Food\n1 | Buy ice | 1 day | none | must', { from: NOW, form: 'answer' }), { from: NOW }).bare, ['Games']);
  same('a length that’s typed for something to wait for: it’s still waiting', keepTyped(readList('Get the permit, 3 days', { from: NOW }), readList('1 | Wait: Get the permit | 5 days | none | must', { from: NOW, form: 'answer' })).tasks.map(t => [t.name, t.kind, t.days]), [['Wait: Get the permit', 'wait', 3]]);
  same('nothing typed', whole(''), [['Paint', 'Clean'], []]);

  // What waits for what, once both are in one list
  const order = (typed, drafted) => { const { tasks } = makeTasks({ tasks: add(typed, drafted).all }), name = id => tasks.find(t => t.id === id).name; return tasks.map(t => `${t.name}: ${t.needs.map(name).join(' + ')}`); };
  same('a list without any order stays one, and what’s added comes after it', order('Sand\nTile', '1 | Paint | 1 day\n2 | Clean | 1 day'), ['Paint: ', 'Clean: Paint', 'Sand: Clean', 'Tile: Sand']);
  same('it keeps its order if what’s added has one of its own', order('1 | Sand | 1 day | none\n2 | Tile | 1 day | after 1', '1 | Paint | 1 day\n2 | Clean | 1 day'), ['Paint: ', 'Clean: Paint', 'Sand: ', 'Tile: Sand']);
  same('and what’s added to a list with an order waits for nothing, unless it says so', order('Sand\nTile', '1 | Paint | 1 day | none | must\n2 | Clean | 1 day | after 1 | must'), ['Paint: ', 'Clean: Paint', 'Sand: ', 'Tile: ']);
}

// Made-up lists, and drafts that forgot some of it, put it in another order and gave it other lengths. Whatever somebody typed is in there in the
// end, once, and the way they typed it. (The random numbers are the same every time: “mulberry32,” like in engine-test.mjs.)
{
  let seed = 11; const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, pick = a => a[Math.floor(rnd() * a.length)];
  const DO = ['Book', 'Buy', 'Paint', 'Clean', 'Send', 'Write', 'Call', 'Order', 'Fix', 'Réserver', '준비하기'], IT = ['the hall', 'balloons', 'the fence', 'a cake (big)', 'name tags – 40', 'the “good” plates', 'rice & beans', 'room 3', 'room 13', '초대장', 'the kids’ songs', 'the A/C unit', 'photos, all of them', 'plan B', 'the next 3 days', 'milk; eggs', 'Dr. Lee’s form'];
  const WHO = ['', '', 'Sam', 'Ana Lee', '김민수', 'mom', 'J. P.', 'IT dept'], NOTE = ['', '', 'Ask Dad', 'Needs 2 people', '3', 'after 5 pm', 'on March 3 Bob is away'], LONG = ['', '1 day', '2 days', 'half a day', '1 week', '0.25 days'], DONE = ['', '', 'Done', 'In progress'], RANK = ['', 'must', 'should', 'could'], lists = new Set(), wrong = [];
  for (let round = 0; round < 1500; round++) {
    const names = [...new Set(Array.from({ length: 2 + Math.floor(rnd() * 5) }, () => `${pick(DO)} ${pick(IT)}`))], typed = `Task\tDays\tWho\tPriority\tStatus\tNotes\n${names.map(n => [n, pick(LONG), pick(WHO), pick(RANK), pick(DONE), pick(NOTE)].join('\t')).join('\n')}`, mine = readList(typed, { from: NOW }); lists.add(typed);
    const its = [...names.filter(() => rnd() < .65), 'Think about the budget', 'Make a map'].map(n => [rnd(), n]).sort((a, b) => a[0] - b[0]).map(([, n], i) => `${i + 1} | ${n} | ${pick(LONG)} | ${i && rnd() < .5 ? `after ${i}` : 'none'} | ${pick(RANK) || 'must'}${rnd() < .5 ? ` | who: ${pick(WHO) || 'Sam'}` : ''}`).join('\n');
    const first = keepTyped(mine, readList(its, { from: NOW })), all = keepTyped(mine, readList(its, { from: NOW }), { add: true });
    const is = t => [t.name, t.kind, t.days, t.who, t.note], fine = mine.tasks.every(t => { const same = all.tasks.filter(x => x.name === t.name), x = same[0]; return same.length === 1 && is(t).every((v, i) => v === is(x)[i] || v === null || v === '') && (!t.status || x.status === t.status) && (!t.priority || x.priority === t.priority); });
    if (!fine || all.missing.length || all.tasks.length !== first.tasks.length + first.missing.length || all.tasks.length !== names.length + 2) wrong.push(`${typed}\n--\n${its}`);
  }
  same('nothing that somebody typed gets lost or mixed up', [wrong.length, wrong[0]?.replace(/\t/g, ' | ')], [0, undefined]); ok('in 1,500 different lists', lists.size === 1500, lists.size);
}

// ---------- Asking an AI ----------
{
  const p = { name: 'X', goal: 'Y', start: NOW, due: '2027-04-17', workdays: [1, 2, 3, 4, 5] }, sample = words => readList(words.split('in exactly this format:\n')[1]);
  for (const [who, words] of [['the request', aiRequest(p)], ['the button', rules(p)]]) { const r = sample(words);
    same(`${who} asks for exactly the format the app can read`, [r.tasks.map(t => [t.kind, t.days, t.on, t.notBefore, t.after, t.who]), r.risks.map(x => [x.chance, x.impact, x.plan]), r.assumptions.length, makeTasks(r).lost],
      [[['work', 2, null, null, [], ''], ['work', .5, null, null, [1], ''], ['wait', 3, null, null, [2], ''], ['milestone', 0, null, null, [2, 3], ''], ['event', 1, '2027-04-17', null, [3], ''], ['work', .5, null, '2027-04-16', [3], ''], ['work', 1, null, null, [3], 'Sam']], [[2, 3, 'If that happens, then what to do']], 1, 0]); }
  same('both ask for “who:” in front of a person or a team: “IT dept” alone doesn’t look like a name', [rules(p), aiRequest(p)].map(x => [x.includes('end its line with “who:” and that name'), /\| must \| who: Sam$/m.test(x)]), [[true, true], [true, true]]);
  same('an AI hears that waiting counts weekends, too', [aiRequest(p), rules(p)].map(words => words.includes('Count its days on the calendar, weekends too.')), [true, true]);
  ok('without a due date the request still shows how a day is written', /on \d{4}-\d\d-\d\d\n/.test(aiRequest({ name: 'X', start: NOW, due: null })) && !aiRequest({ name: 'X', start: NOW, due: null }).includes('null'));
  const more = { ...p, room: 3, typed: 'Call Sam', have: ['Buy paint', 'Paint'] };
  same('a list that’s there already is named, and gets no second finish line', [question(more).includes('- Buy paint\n- Paint\n'), sample(rules(more)).tasks.map(t => t.kind).includes('milestone'), rules(more).includes('between 8 and 30'), rules(p).includes('between 8 and 30')], [true, false, false, true]);
  same('the button keeps the rules and what was typed apart', [question(more), rules(more).includes('Call Sam')], [`<project>\nProject: X\nIt’s done when: Y\nStarts: 2026-12-21. Due: 2027-04-17. That’s 3 work days.\nWork days: Monday, Tuesday, Wednesday, Thursday, Friday.\nThese tasks are on my list already. Leave them out, and write only what’s missing:\n- Buy paint\n- Paint\nWhat I’ve written down so far. Keep every task in it, in my words, and add what’s missing:\nCall Sam\n</project>`, false]);
  const asked = aiRequest({ ...more, typed: 'Call Sam | 1 day | who: Sam' }); same('a request that comes back isn’t an answer', [asked, `${asked}\n\n${AB}`, `Hi\n${asked}\n${asked}\nBye`, AB, '', 'Help me break a project into tasks'].map(withoutRequest), ['', `\n\n${AB}`, 'Hi\n\n\nBye', AB, '', 'Help me break a project into tasks']);
  same('what an answer costs', [centsFor({ input_tokens: 1400, output_tokens: 3000 }), centsFor({}), centsFor()], [6.56, 0, 0]);

  // How many names of a list it can read
  const list = (n, letters) => Array.from({ length: n }, () => 'x'.repeat(letters)), room = names => names.reduce((n, x) => n + x.length + 3, 0);
  same('a list that fits is sent whole', [whatFits([]).length, whatFits(['A', 'B']), whatFits(list(120, 97)).length], [0, ['A', 'B'], 120]);
  const long = [...list(119, 97), 'y'.repeat(98), 'z']; same('a longer one from the top, without a hole in it', [whatFits(long).length, whatFits(long).at(-1)[0], room(whatFits(long)) <= MOST.have && room(long.slice(0, 120)) > MOST.have], [119, 'x', true]);

  // The AI's events, cut into pieces anywhere, the way a network does it
  const events = [{ type: 'message_start', message: { usage: { input_tokens: 9, output_tokens: 1 } } }, { type: 'ping' }, { type: 'content_block_delta', delta: { type: 'thinking_delta', thinking: 'Looking at the dates\n' } }, { type: 'content_block_delta', delta: { type: 'thinking_delta', thinking: '' } }, { type: 'content_block_delta', delta: { type: 'text_delta', text: '# Café\n1 | ' } }, { type: 'content_block_delta', delta: { type: 'text_delta', text: 'Bake “bread”' } }, { type: 'message_delta', delta: { stop_reason: 'end_turn' }, usage: { output_tokens: 70 } }, { type: 'message_stop' }];
  const wire = events.map(e => `event: ${e.type}\ndata: ${JSON.stringify(e)}\n\n`).join('');
  const hear = (words, size) => { let text = ''; const titles = [], { take, got } = listener({ onTitle: t => titles.push(t), onText: t => { text += t; } }); for (let i = 0; i < words.length; i += size) take(words.slice(i, i + size)); return [text, titles, got]; }, all = ['# Café\n1 | Bake “bread”', ['Looking at the dates'], { stop: 'end_turn', usage: { input_tokens: 9, output_tokens: 70 } }];
  for (const size of [1, 7, 64, 1e5]) same(`the answer is read right in pieces of ${size}`, hear(wire, size), all);
  same('with Windows line ends, too', hear(wire.replaceAll('\n\n', '\r\n\r\n').replace(/^(event: \w+)\n/gm, '$1\r\n'), 5), all);
  same('an error in the middle, and a line that makes no sense', hear(`data: {oops\n\ndata: ${JSON.stringify({ type: 'error', error: { type: 'overloaded_error' } })}\n\n`, 9)[2], { stop: '', usage: {} });
}
{
  const kept = v => cleanAll({ answers: v }).answers;
  const draft = { text: 'A', add: 'Call Sam', end: 'cut', out: [2, 0], seconds: 41, cents: 6.5, on: 7 }, coming = { text: '', add: '', end: 'writing', out: [], seconds: 0, cents: null, on: 7 };
  same('a draft that isn’t used yet is kept as it came', kept({ new: draft }), { new: draft }); same('one that another tab is writing, too', kept({ p1: coming }), { p1: coming });
  same('and nothing odd gets in', kept({ a: 7, b: { text: 5 }, c: { text: 'A', add: 5, end: 'x', out: ['1', -1, 1.5, 3, 3], seconds: 'x', cents: 'x' } }), { c: { text: 'A', add: '', end: 'lost', out: [3], seconds: 0, cents: null, on: 0 } });
  const long = 'x'.repeat(2e5); same('what’s in a project’s boxes is kept to the last letter, and an empty one takes no room', cleanAll({ boxes: { a: { list: 'Buy ice\n', answer: long }, b: { list: '', answer: '' }, c: { list: 5 }, d: 7, e: null, f: { answer: 'A' } } }).boxes, { a: { list: 'Buy ice\n', answer: long }, f: { list: '', answer: 'A' } });
}

// ---------- Days, and things that happen on one ----------
{
  const r = readList(`Event: Easter service, March 28
Host the party on April 17, half a day
Set up the tables, 1 day, not before Friday, April 16
Event: Wedding (Sat, Apr 17, 2027)
Retreat on 2027-02-12, 3 days
Event: Moving day
Meet Ann on Dec 1
Call May about the hall, 1 day
March in the parade, 1 day
Pick a date on the calendar`, { from: NOW });
  same('things on a set day: their names', names(r), ['Easter service', 'Host the party', 'Set up the tables', 'Wedding', 'Retreat', 'Moving day', 'Meet Ann', 'Call May about the hall', 'March in the parade', 'Pick a date on the calendar']);
  same('events, and work that only can’t start sooner', r.tasks.map(t => t.kind), ['event', 'event', 'work', 'event', 'event', 'event', 'event', 'work', 'work', 'work']);
  same('a day without a year is the next one there is', r.tasks.map(t => t.on || t.notBefore), ['2027-03-28', '2027-04-17', '2027-04-16', '2027-04-17', '2027-02-12', null, '2027-12-01', null, null, null]);
  same('an event takes a day unless it says something else', days(r).slice(0, 6), [1, .5, 1, 1, 3, 1]);
  reads('only real names of months and days make a day', { 'Work on Marketing 2': ['Work on Marketing 2', null], 'Preach on Mark 2': ['Preach on Mark 2', null], 'Study on Augustine 4': ['Study on Augustine 4', null], 'Preach on Mar 2': ['Preach', 1, 'event'], 'Meet on Sept. 3rd': ['Meet', 1, 'event'], 'Meet on Tues, Jan 5': ['Meet', 1, 'event'] });
  same('a day that isn’t in the calendar stays in the name', readList('Host the party on February 30\nHost it on 2027-02-30', { from: NOW }).tasks.map(t => [t.name, t.on, t.kind]), [['Host the party on February 30', null, 'work'], ['Host it on 2027-02-30', null, 'work']]);
}
{
  const r = readList('1 | Book the hall | 1 day | none | must\n2 | Set up | 0.5 days | after 1, not before 2027-04-16 | must\n3 | Event: The wedding | 1 day | after 1, 2 | must | on 2027-04-17\n4 | Clean up | 1 day | after 3 on 2027-04-17 | must');
  same('a date next to “after 1” isn’t mistaken for more task numbers', after(r), [[], [1], [1, 2], [3]]);
  same('and it’s read', r.tasks.map(t => [t.on, t.notBefore]), [[null, null], [null, '2027-04-16'], ['2027-04-17', null], ['2027-04-17', null]]);
}
same('a risk’s numbers, with their names, without them, or as words', readList('Risk | Rain | 2 | 3 | If it rains, then move inside\nRisk | Late food | impact 1 | high\nRisk | Flu | chance 2/3 | medium | Ask a friend, 2 days early\nRisk | Nothing else').risks.map(x => [x.chance ?? 0, x.impact ?? 0, x.plan]),
  [[2, 3, 'If it rains, then move inside'], [3, 1, ''], [2, 2, 'Ask a friend, 2 days early'], [0, 0, '']]);

// ---------- Cleaning ----------
same('lengths are kept in quarters', [0.1, 0.3, 1.9, 400, 401, 0, -1, '2', 'x', null, ''].map(cleanDays), [0.25, 0.25, 2, 400, null, null, null, 2, null, null, null]);
same('a milestone has no length and no person', [cleanTask({ name: 'M', kind: 'milestone', days: 3, who: 'Me' })].map(t => [t.days, t.who])[0], [0, '']);
same('an event keeps its day, has nobody’s name on it, and can’t be half started', [cleanTask({ name: 'E', kind: 'event', on: NOW, notBefore: NOW, days: 2, who: 'Me', status: 'doing', startedOn: NOW })].map(t => [t.on, t.notBefore, t.days, t.who, t.status, t.startedOn])[0], [NOW, null, 2, '', 'todo', null]);
same('anything else has no day of its own', [cleanTask({ name: 'E', on: NOW }).on, cleanTask({ name: 'E', kind: 'event', on: '2026-02-31' }).on], [null, null]);
same('nothing is finished before it starts', [cleanTask({ name: 'A', status: 'done', startedOn: '2026-12-24', doneOn: NOW })].map(t => [t.startedOn, t.doneOn])[0], [NOW, NOW]);
same('a milestone is reached in one moment, so it has one day, and it’s never going', [{ status: 'done', startedOn: '2026-12-18', doneOn: '2026-12-19' }, { status: 'done', startedOn: null, doneOn: NOW }, { status: 'doing', startedOn: '2026-12-18' }].map(more => cleanTask({ name: 'M', kind: 'milestone', ...more })).map(t => [t.status, t.startedOn, t.doneOn]), [['done', '2026-12-19', '2026-12-19'], ['done', NOW, NOW], ['todo', null, null]]);
same('ticked off after noon without a start: that’s kept, as long as it means something', [{ status: 'done', doneOn: NOW }, { status: 'done', doneOn: NOW, startedOn: NOW }, { status: 'doing', startedOn: NOW }, { status: 'todo' }, { status: 'done', doneOn: NOW, kind: 'wait' }].map(more => 'thatDay' in cleanTask({ name: 'A', thatDay: true, ...more })).concat('thatDay' in cleanTask({ name: 'A', status: 'done', doneOn: NOW, thatDay: 'yes' })), [true, false, false, false, false, false]);
same('a task that isn’t done has no finish date', cleanTask({ name: 'A', status: 'doing', startedOn: NOW, doneOn: NOW }).doneOn, null);
same('only https links are kept', ['https://a.org/x', 'http://a.org', 'javascript:alert(1)', 'https://a.org/"><b>'].map(link => cleanTask({ name: 'A', link }).link), ['https://a.org/x', '', '', '']);
same('a risk keeps its numbers between 1 and 3', [cleanNote({ type: 'risk', text: 'x', chance: 9, impact: 1 })].map(n => [n.chance, n.impact])[0], [2, 1]);
{
  same('a risk that came true keeps its plan, and only then', [cleanNote({ type: 'issue', text: 'x', plan: 'Call Sam' }).plan, 'plan' in cleanNote({ type: 'issue', text: 'x' }), 'plan' in cleanNote({ type: 'note', text: 'x', plan: 'Call Sam' })], ['Call Sam', false, false]);
  same('a firm date is only for a milestone', [cleanTask({ name: 'M', kind: 'milestone', target: NOW }).target, cleanTask({ name: 'M', target: NOW }).target], [NOW, null]);
  const p = cleanProject({ name: '  My   project ', start: 'soon', due: '2026-02-31', workdays: [9, 1, 1, '2'], method: 'magic', wipLimit: 0, sprintWeeks: 9,
    tasks: [{ id: 'a', name: 'A', needs: ['b', 'gone', 'a'] }, { id: 'b', name: 'B', needs: ['a'] }, { id: 'a', name: 'Same id' }], notes: [{ text: '' }, { text: 'kept', type: 'odd' }], baseline: { on: 'x' } });
  same('odd input comes out safe', [p.name, p.due, p.workdays, p.method, p.wipLimit, p.sprintWeeks, p.baseline], ['My project', null, [1, 2], 'waterfall', 2, 2, null]);
  ok('no loops, no missing links, no repeated ids', !findLoop(p.tasks) && new Set(p.tasks.map(t => t.id)).size === 3 && p.tasks.every(t => t.needs.every(n => p.tasks.some(x => x.id === n))));
  same('notes', p.notes.map(n => [n.type, n.text]), [['note', 'kept']]);
}
// The order the plan had last goes along with a project, once somebody works on it
{ const its = (order, first = {}) => cleanProject({ name: 'Room', start: NOW, order, tasks: [{ id: 'a', name: 'A', ...first }, { id: 'b', name: 'B' }, { id: 'c', name: 'C' }] }), begun = { status: 'doing', startedOn: NOW }, over = { status: 'done', startedOn: NOW, doneOn: NOW };
  same('an order is kept once something has begun, without what’s done, gone or there twice', [its(['c', 'a', 'b'], begun).order, its(['c', 'a', 'gone', 'c', 'b'], over).order], [['c', 'a', 'b'], ['c', 'b']]);
  same('before that, there’s none to keep, and nonsense isn’t one', [its(['c', 'a', 'b']).order, its(undefined, begun).order, its('cab', begun).order, its({ length: 3 }, begun).order, its([null, 7, {}], begun).order], [undefined, undefined, undefined, undefined, undefined]);
  same('two copies that differ only in that order are the same', Object.values(compare({ projects: [{ ...its(['c', 'a', 'b'], begun), id: 'p' }] }, [{ ...its(['a', 'b', 'c'], begun), id: 'p' }])).flat().length, 0); }
same('500 tasks fit in a project', cleanProject({ name: 'Big', tasks: Array.from({ length: 500 }, (_, i) => ({ name: `Task ${i}` })) }).tasks.length, 500);
ok('nothing at all is fine', cleanAll().projects.length === 0 && cleanAll({ projects: 'x', practice: [], read: null }).projects.length === 0);
{
  const db = cleanAll({ projects: [{ id: 'p1', name: 'A', start: NOW, tasks: [{ id: 't', name: 'T', days: 2 }] }], practice: { 'q-x': { step: 2, due: NOW } }, read: { path: 1 } });
  const back = readBackup(backupText(db)), half = { ...cleanAll({ draft: { id: 'half', name: 'Bad', start: NOW, list: 'Buy ice', due: 'soon' }, answers: { p1: { text: '1 | Eat | 1 day', end: 'done', on: 1 } }, boxes: { p1: { list: 'Buy tape', answer: '' } } }), projects: [], practice: {}, read: {} }, typed = readBackup(backupText(half));
  same('and what’s only typed or drafted so far', [typed.draft, typed.answers, typed.boxes, [typed.draft.name, typed.draft.due, typed.answers.p1.text, typed.boxes.p1.list]], [half.draft, half.answers, half.boxes, ['Bad', '', '1 | Eat | 1 day', 'Buy tape']]);
  same('a backup file brings everything back', [back.projects, back.practice, back.read], [db.projects, db.practice, db.read]);
  const P = (id, changed, name = id) => cleanProject({ id, name, start: NOW, changed }), file = { projects: [P('gone', 5), P('same', 1), P('late', 9, 'Changed there'), P('early', 1, 'Changed here'), P('tie', 0, 'Differs')] };
  same('a backup next to what’s here: missing, newer in the file, newer here, or the same', Object.values(compare(file, [P('same', 7), P('late', 3), P('early', 4), P('tie', 0)])).map(l => l.map(p => p.id)), [['gone'], ['late'], ['early', 'tie']]);
  // What the first version saved: it counted waiting in work days
  const waits = (days, more) => ({ id: 'p', name: 'A', start: NOW, ...more, tasks: days.map((n, i) => ({ id: `t${i}`, name: 'Wait', kind: 'wait', days: n })) }), kept = (v, p) => cleanAll({ v, projects: [p] }).projects[0].tasks.map(t => t.days);
  same('from the first version: weeks and months of waiting stay that long, and any other number is still what was typed', kept(1, waits([5, 10, 22, 43, 65, 400, 0.5, 2, 7, 12, null])), [7, 14, 30, 61, 91, 400, 0.5, 2, 7, 12, null]);
  same('a week was longer in a longer work week', kept(1, waits([6, 12, 26, 5], { workdays: [1, 2, 3, 4, 5, 6] })), [7, 14, 30, 5]);
  same('in a short work week, 2 days are 2 days', kept(1, waits([1, 2, 5], { workdays: [6, 0] })), [1, 2, 7]);
  same('work and events stay as they are', kept(1, { ...waits([]), tasks: [{ name: 'Paint', days: 5 }, { name: 'Fair', kind: 'event', days: 5, on: NOW }] }), [5, 5]);
  same('and so does what this version saved', kept(2, waits([5, 10, 22])), [5, 10, 22]);
  same('a backup file from the first version, and one from this version', [JSON.stringify({ app: 'project-planner', v: 1, projects: [waits([5])] }), backupText(cleanAll({ v: 2, projects: [waits([5])] }))].map(f => readBackup(f).projects[0].tasks[0].days), [7, 5]);
  same('another file isn’t mistaken for a backup', [readBackup('{}'), readBackup('hello'), readBackup('{"app":"other","projects":[]}')], [null, null, null]);
}

// ---------- The plan as text, and the calendar file ----------
{
  const first = (due, tasks) => { const p = cleanProject({ name: 'Party', start: '2026-12-14', due, tasks }); return planAsText(p, makePlan(p, { now: NOW }), NOW).split('\n')[1]; }, two = [{ id: 'a', name: 'Cook', days: 1 }, { id: 'b', name: 'Eat', days: 1, needs: ['a'] }];
  same('the first line: in time, just in time, late, and after the party', [first('2026-12-23', two), first('2026-12-22', two), first(NOW, two), first('2026-12-18', [{ id: 'e', name: 'The party', kind: 'event', on: '2026-12-18', status: 'done', doneOn: '2026-12-18' }, { id: 'c', name: 'Clean up', days: 1, needs: ['e'] }])],
    ['Dec 21. Finishes Dec 22. Due Dec 23, with 1 work day to spare.', 'Dec 21. Finishes Dec 22. Due Dec 22, with nothing to spare.', 'Dec 21. Finishes Dec 22. Due Dec 21, so it’s late.', 'Dec 21. Finishes Dec 21. “The party” was Dec 18.']);
  const p = cleanProject({ id: 'p', name: 'Dinner, part; one', start: '2026-12-14', due: '2026-12-31', tasks: [
    { id: 'a', name: 'Write the list', days: 1, who: 'Me', status: 'done', startedOn: '2026-12-15', doneOn: '2026-12-16' },
    { id: 'b', name: 'Send invitations', days: 2, who: 'Me', status: 'doing', startedOn: NOW, needs: ['a'] },
    { id: 'c', name: 'Cook, then serve', days: 1, who: 'Sam', needs: ['b'] },
    { id: 'm', name: 'Everyone has eaten', kind: 'milestone', needs: ['c'] }],
    notes: [{ type: 'issue', text: 'The oven broke\nmore about it', who: 'Sam' }, { type: 'risk', text: 'Snow may keep people home, so food would be left', chance: 2, impact: 3 }, { type: 'risk', text: 'Small thing', chance: 1, impact: 1 }] });
  const plan = makePlan(p, { now: NOW });
  same('the plan as text', planAsText(p, plan, NOW), `Dinner, part; one
Dec 21. Finishes Dec 23. Due Dec 31, with 6 work days to spare.

Done in the last week
- Write the list (Dec 16)

Going now
- Send invitations (ends Dec 22)

Next
- Cook, then serve (Dec 23, Sam)
- Everyone has eaten (Dec 23)

Problems right now
- The oven broke, Sam

Biggest risks
- Snow may keep people home, so food would be left`);
  const about = (tasks, now = NOW) => { const x = cleanProject({ name: 'Party', start: NOW, due: '2027-01-02', tasks: [...tasks, { id: 'e', name: 'New Year’s party', kind: 'event', on: '2027-01-02', needs: tasks.map(t => t.id) }] }); return [planAsText(x, makePlan(x, { now }), now), calendarFile(x, makePlan(x, { now }))]; };
  same('the plan as text, when everything leads up to a Saturday', about([{ id: 'a', name: 'Buy food', days: 1, who: 'Me' }])[0], `Party\nDec 21. “New Year’s party” is Jan 2, with 9 work days to spare.\n\nNext\n- Buy food (Dec 21)\n- New Year’s party (Jan 2)`);
  same('and when it won’t be ready, when it’s ready, and when it’s over', [about([{ id: 'a', name: 'Buy food', days: 12, who: 'Me' }])[0], about([{ id: 'a', name: 'Buy food', days: 1, who: 'Me', status: 'done', doneOn: NOW }])[0], about([], '2027-01-04')[0]].map(x => x.split('\n')[1]),
    ['Dec 21. “New Year’s party” is Jan 2, and the work before it ends Jan 5, so it’s late.', 'Dec 21. “New Year’s party” is Jan 2, and everything before it is done.', 'Jan 4. “New Year’s party” was Jan 2.']);
  ok('the calendar has the event on its own day, once', (x => x.includes('DTSTART;VALUE=DATE:20270102\r\nDTEND;VALUE=DATE:20270103\r\nSUMMARY:New Year’s party') && !x.includes('is due'))(about([{ id: 'a', name: 'Buy food', days: 1 }])[1]));
  // What a reader would want to know first: the dates that won't be made, and what's on hold.
  const says = (tasks, more = {}) => { const x = cleanProject({ name: 'Party', start: NOW, tasks, ...more }); return planAsText(x, makePlan(x, { now: NOW }), NOW).split('\n').slice(1); }, buy = { id: 'a', name: 'Buy food', days: 4, who: 'Me' };
  same('a milestone after its firm date is said right away', says([buy, { id: 'm', name: 'Food is here', kind: 'milestone', needs: ['a'], target: '2026-12-22' }])[1], '“Food is here” has to happen by Dec 22, and the plan has it on Dec 24.');
  same('and so is another event that won’t be ready', says([buy, { id: 'r', name: 'The rehearsal', kind: 'event', on: '2026-12-23', needs: ['a'] }, { id: 'e', name: 'The party', kind: 'event', on: '2027-01-02', needs: ['r'] }], { due: '2027-01-02' }).slice(0, 2), ['Dec 21. “The party” is Jan 2, with 5 work days to spare.', 'The work for “The rehearsal” on Dec 23 ends 2 days too late.']);
  same('a wait that’s going has its last day, or, if that has gone by, says so', ['2026-12-20', '2026-12-16'].map(startedOn => says([{ id: 'w', name: 'Wait for the paint', kind: 'wait', days: 3, status: 'doing', startedOn }]).at(-1)), ['- Wait for the paint (ends Dec 22)', '- Wait for the paint (should be over by now)']);
  same('what’s on hold is on the list', says([buy, { id: 'b', name: 'Rent chairs', status: 'hold', who: 'Sam' }]).slice(-2), ['On hold', '- Rent chairs, Sam']);
  same('along with what waits for it, and the dates say what they leave out', (x => [x[0], ...x.slice(-3)])(says([buy, { id: 'b', name: 'Rent chairs', status: 'hold', who: 'Sam' }, { id: 'c', name: 'Set them up', days: 1, needs: ['b'] }])), ['Dec 21. Finishes Dec 24, not counting 2 tasks on hold.', 'On hold', '- Rent chairs, Sam', '- Set them up (waits for “Rent chairs”)']);
  same('before a big day, too', [[buy], []].map(more => says([...more, { id: 'b', name: 'Rent chairs', status: 'hold' }, { id: 'e', name: 'The party', kind: 'event', on: '2027-01-02' }], { due: '2027-01-02' })[0]), ['Dec 21. “The party” is Jan 2, with 6 work days to spare, not counting 1 task on hold.', 'Dec 21. “The party” is Jan 2, and what’s left before it is on hold.']);
  same('and when that’s all there is, it says so', [says([{ ...buy, status: 'hold' }], { due: '2027-01-02' })[0], says([{ ...buy, status: 'done', doneOn: NOW }, { id: 'b', name: 'Rent chairs', status: 'hold' }])[0]], ['Dec 21. Everything left is on hold. Due Jan 2.', 'Dec 21. Everything left is on hold.']);
  same('a big day that waits only for another event on a later day', says([{ id: 'r', name: 'The rehearsal', kind: 'event', on: '2027-01-05' }, { id: 'e', name: 'The party', kind: 'event', on: '2027-01-02', needs: ['r'] }], { due: '2027-01-02' })[0], 'Dec 21. “The party” is Jan 2, and what has to come first ends Jan 5, so it’s late.');
  same('with the work done and another event still to come', says([{ id: 'r', name: 'The rehearsal', kind: 'event', on: '2026-12-30' }, { id: 'e', name: 'The party', kind: 'event', on: '2027-01-02', needs: ['r'] }], { due: '2027-01-02' })[0], 'Dec 21. “The party” is Jan 2, and the work before it is done.');
  const file = calendarFile(p, plan, new Date('2026-12-21T12:00:00Z')), lines = file.split('\r\n');
  same('one event for each open task, and one for the due date', lines.filter(l => l === 'BEGIN:VEVENT').length, 4);
  ok('an all-day event ends the day after its last day', file.includes('DTSTART;VALUE=DATE:20261221\r\nDTEND;VALUE=DATE:20261223\r\nSUMMARY:Send invitations'));
  ok('commas and semicolons are escaped', file.includes('SUMMARY:Cook\\, then serve (Sam)') && file.includes('X-WR-CALNAME:Dinner\\, part\\; one'));
  const long = cleanProject({ name: 'x', start: NOW, tasks: [{ name: '긴 이름 '.repeat(25), days: 1 }] });
  const folded = calendarFile(long, makePlan(long, { now: NOW }));
  ok('no line is longer than 75 bytes', folded.split('\r\n').every(l => new TextEncoder().encode(l).length <= 75));
  ok('and unfolding gives the name back', folded.replace(/\r\n /g, '').includes(`SUMMARY:${long.tasks[0].name}`));
}

// ---------- The coach ----------
const all = (what, list, f, want) => same(what, list.filter(x => f(x) !== want), []);
all('names that say what to do', ['Write the list', 'Survey the new floor', 'String the lights', 'Peel off the tape', 'Call May', 'Look after the kids', '초대장 보내기'], saysWhatToDo, true);
all('names that don’t', ['Invitations', 'The food', 'Food and drinks', 'New website', 'Final check', 'After the party', 'For the kids'], saysWhatToDo, false);
all('things that sound like they have a day of their own', ['Host the wedding', 'Host the wedding and clean up afterward', 'Easter service', 'The party', 'Hold the first workshop', 'Moving day', 'Launch the podcast', 'Give the talk', 'Go to the concert', 'Mom’s birthday party'], hasItsDay, true);
all('and things that only mention one', ['Food for the party', 'Write the talk', 'Plan the wedding', 'Host the site on GitHub', 'Open a bank account', 'Give everybody a day to answer', 'Clean up after the party', 'Prep for the party', 'Order the cake', 'Run the tests', 'Send notes from the meeting'], hasItsDay, false);
{
  const T = (id, name, days, needs = [], more = {}) => ({ id, name, days, needs, who: 'Me', ...more }), base = [T('a', 'Write the list', 2), T('b', 'Buy the food', 1, ['a'])], end = { id: 'm', name: 'Everyone has eaten', kind: 'milestone', needs: ['b'] };
  const make = (more = {}) => cleanProject({ id: 'q', name: 'Q', goal: 'Everyone has eaten', start: '2026-12-14', due: '2027-01-08', tasks: [...base, end], baseline: { on: NOW, finish: NOW, tasks: {} }, notes: [{ type: 'risk', text: 'Snow' }], ...more });
  const look = p => checkPlan(p, makePlan(p, { now: NOW }), NOW), event = (id, name, on, needs = [], more = {}) => ({ id, name, kind: 'event', on, needs, days: 1, ...more });
  same('a plan with nothing wrong is left alone', look(make()), []);
  const six = [...base, T('c', 'Set the table', 1, ['b']), T('d', 'Cook', 1, ['c']), T('e', 'Serve', 1, ['d']), T('f', 'Clean up', 1, ['e'])].map(t => t.id === 'd' ? { ...t, name: 'Cook the rice' } : t.id === 'e' ? { ...t, name: 'Serve the food' } : t);
  const cases = {
    late: { due: '2026-12-22' }, happened: { tasks: [...base, event('x', 'The visit', '2026-12-18')] }, dayless: { tasks: [...base, event('x', 'The visit', null, ['b'])] },
    missed: { tasks: [...base, event('x', 'The visit', '2026-12-22', ['b']), { ...end, needs: ['x'] }] }, event: { tasks: [...base, T('x', 'Host the dinner', 1, ['b'])] },
    firm: { tasks: [...base, { ...end, target: '2026-12-22' }] },
    nameless: { notes: [{ type: 'risk', text: 'Snow' }, { type: 'issue', text: 'The oven broke' }] }, over: { tasks: [T('a', 'Write the list', 2, [], { status: 'doing', startedOn: '2026-12-16' }), base[1], end] },
    length: { tasks: [T('a', 'Write the list', null), base[1], end] }, order: { unsure: 'app' }, held: { tasks: [T('a', 'Write the list', 2, [], { status: 'hold' }), base[1], T('x', 'Call the hall', 1), { ...end, needs: ['b', 'x'] }] },
    long: { tasks: [T('a', 'Write the list', 11), base[1], end], due: null }, loose: { tasks: [...base, T('x', 'Call the hall', 1), end] },
    roomy: { tasks: [...base, T('x', 'Call the hall', 1), T('y', 'Paint the hall', 9, [], { who: 'Sam', notBefore: '2027-03-01' }), { ...end, needs: ['b', 'x', 'y'] }], due: null }, same: { tasks: [...base, T('x', 'buy the food', 1), { ...end, needs: ['b', 'x'] }] },
    vague: { tasks: [T('a', 'The list', 2), base[1], end] }, pinned: { tasks: [...base, ...['x', 'y', 'z'].map((id, i) => T(id, `Call number ${id}`, 1, [], { notBefore: `2026-12-2${4 + i}` })), { ...end, needs: ['b', 'x', 'y', 'z'] }] },
    nobody: { tasks: [T('a', 'Write the list', 2, [], { who: '' }), base[1], end] }, big: { method: 'scrum', sprintWeeks: 1, tasks: [T('a', 'Write the list', 6), base[1], end] },
    wip: { method: 'kanban', wipLimit: 1, tasks: [T('a', 'Write the list', 2, [], { status: 'doing', startedOn: NOW }), T('x', 'Call the hall', 2, [], { status: 'doing', startedOn: NOW }), { ...end, needs: ['a', 'x'] }] },
    bare: { notes: [{ type: 'risk', text: 'Snow', chance: 3, impact: 3 }] }, goal: { goal: '' }, spare: { due: '2026-12-23' }, must: { tasks: six }, risks: { tasks: six, notes: [] }, baseline: { baseline: null },
  };
  // What ends last on the calendar is the end, on a weekend, too. (Five days of painting are over on Friday, a week of waiting on Sunday.)
  const ends = (...tasks) => look(make({ due: null, tasks })).filter(f => f.rule === 'loose').map(f => [f.title, f.text]), paint = T('a', 'Paint the wall', 5), parcel = T('w', 'Wait for the parcel', 7, [], { kind: 'wait', who: '' });
  same('what nothing waits for: the plan can’t warn you, and it says no more than that', [ends(paint, parcel), ends(paint, T('b', 'Call the hall', 1, [], { who: 'Sam' }), parcel)], [[['Nothing waits for “Paint the wall”', 'If something does need it first, the plan can’t warn you when it runs late.']], [['Nothing waits for 2 of the tasks', '“Paint the wall” and “Call the hall.” If something does need one of them first, the plan can’t warn you when it runs late.']]]);
  // A day late can cost more than a day, when there's waiting behind it. So nothing in the app may say that it's one.
  const wall = days => makePlan(make({ due: null, tasks: [T('a', 'Paint the wall', days), T('w', 'Wait for the paint', 2, ['a'], { kind: 'wait', who: '' }), T('b', 'Hang the pictures', 1, ['w'])] }), { now: NOW }).finishDate;
  same('a day more of painting, and the pictures hang three days later', [5, 6].map(wall), ['2026-12-28', '2026-12-31']);
  same('no text says that a day late is a day', [...LESSONS.map(l => l.why), ...[{}, { path: true }].map(got => tipFor('waterfall', tipContext(make(), makePlan(make(), { now: NOW }), NOW, null), got)?.text ?? '')].filter(t => /(?:moves|ends|slips) a day\b/i.test(t)), []);
  const lost = [], stuck = [], strange = [];
  for (const [rule, more] of Object.entries(cases)) {
    const p = make(more), found = look(p).find(f => f.rule === rule); if (!found) { lost.push(rule); continue; }
    if (!LESSONS.some(l => l.id === found.lesson) || !found.fix.label || /undefined|null|NaN/.test(found.title + found.text + found.fix.label)) strange.push(rule);
    const waved = { ...p, unsure: rule === 'order' ? undefined : p.unsure, fine: found.tasks.length ? found.tasks.map(t => `${rule}:${t}`) : [rule] };
    if (look(waved).some(f => f.rule === rule) !== STAYS.has(rule)) stuck.push(rule);
  }
  same('every question comes up when it should', lost, []); same('each has a reason, a button and clean words', strange, []); same('“It’s fine” sends it away, except the ones that need doing', stuck, []);
  const written = (await import('node:fs')).readFileSync(new URL('../js/coach.js', import.meta.url), 'utf8'), rules = [...new Set([...written.matchAll(/\badd\('([a-z]+)'/g)].map(m => m[1]))];
  same('and there’s a case here for every one', rules.filter(r => !cases[r]), []);
  // 12 days of work and 2 to spare: a spare day for each week of work, so that's enough. For 13 days it would be 3.
  same('the days to spare are compared with the work, not with the time until the big day', [12, 13].map(days => look(make({ due: '2027-01-08', tasks: [T('a', 'Paint the hall', days), event('e', 'The dinner', '2027-01-08', ['a'])] })).filter(f => f.rule === 'spare').map(f => [f.title, f.text])), [[], [['Only 1 day to spare', 'For this much work, about 3 spare days would be safer.']]]);

  // 49 days of float for a wait are 35 work days, and that's not much. 70 are 50.
  same('the weekends in a wait’s float don’t count as extra room', ['2027-02-08', '2027-03-01'].map(on => look(make({ due: null, tasks: [...base, T('x', 'Wait for the permit', 1, [], { kind: 'wait', who: '' }), T('y', 'Paint the hall', 1, [], { who: 'Sam', notBefore: on }), { ...end, needs: ['b', 'x', 'y'] }] })).find(f => f.rule === 'roomy')?.tasks.includes('x') || false), [false, true]);

  // The hall is painted by Thursday, March 11. From December 24 that's 77 days, or 55 work days. From December 21 it's 80.
  const x = T('x', 'Call the hall', 1), w = T('w', 'Wait for the permit', 1, [], { kind: 'wait', who: '' }), wide = tasks => look(make({ due: null, fine: ['roomy:a', 'roomy:b'], tasks: [...base, ...tasks, T('y', 'Paint the hall', 9, [], { who: 'Sam', notBefore: '2027-03-01' }), { ...end, needs: ['b', 'y', ...tasks.map(t => t.id)] }] })).find(f => f.rule === 'roomy').title;
  same('a lot of room is said in the days that count for it', [wide([x]), wide([w]), wide([x, w])], ['“Call the hall” could wait 55 days', '“Wait for the permit” could take 80 days longer, weekends included', '“Call the hall” and “Wait for the permit” have 55 days of room or more']);
  // Two people paint on Monday and Tuesday, and it's dry on Thursday. One paints until Thursday, and it's dry on Saturday.
  const walls = who => make({ due: null, baseline: null, tasks: [T('a', 'Paint the wall', 2), T('b', 'Paint the door', 2, [], { who }), T('w', 'Wait for the paint', 2, ['a', 'b'], { kind: 'wait', who: '' })] }), says = p => tipFor('waterfall', tipContext(p, makePlan(p, { now: NOW }), NOW, null), { path: true, float: true }).text;
  same('what more help would change is said in dates, because half of it may be waiting', [says(walls('Me')), says(walls('Sam')).includes('helpers')], ['With any number of helpers, this could be done on Dec 24. With the people you have, it’s Dec 26. Nobody gets two things at once: that’s [leveling|leveling].', false]);

  // Something on hold
  const chain = make({ tasks: [T('a', 'Write the list', 2, [], { status: 'hold' }), T('b', 'Buy the food', 1, ['a']), T('c', 'Cook the rice', 1, ['b']), T('x', 'Call the hall', 1), T('y', 'Borrow the pots', 2), { ...end, needs: ['c', 'x', 'y'] }] }), seen = look(chain).find(f => f.rule === 'held');
  same('what waits for it is named, all the way down', [seen.title, seen.tasks], ['“Buy the food,” “Cook the rice” and “Everyone has eaten” wait for “Write the list,” which is on hold', ['b', 'c', 'm']]);
  same('something that’s only waited for by work on hold isn’t a loose end', look(chain).some(f => f.rule === 'loose'), false);
  same('nothing behind it is offered to start', nextUp(chain, makePlan(chain, { now: NOW }), NOW).ready.map(t => t.id), ['x']);

  // With an event ahead
  const visit = make({ due: '2027-01-08', tasks: [...base, T('x', 'Call the hall', 1), event('e', 'The dinner', '2027-01-08', ['b']), T('z', 'Wash the pots', 1, ['e'])] }), ask = look(visit);
  same('what comes after the big day isn’t a loose end, and what isn’t linked gets linked to it', ask.filter(f => f.rule === 'loose').map(f => [f.tasks, f.fix.label, f.fix.id])[0], [['x'], 'Link it to “The dinner”', 'e']);
  const two = make({ due: '2027-01-08', tasks: [...base, event('r', 'The rehearsal', '2027-01-05'), T('h', 'Host the dinner', 1, ['b']), event('e', 'The dinner', '2027-01-08', ['b', 'h'])] });
  same('another event on its own day isn’t a loose end', look(two).some(f => f.rule === 'loose'), false);
  same('with an event on the due date, nothing else is taken for one', look(two).some(f => f.rule === 'event'), false);
  same('nothing to do for an event until its day comes', [NOW, '2027-01-08'].map(now => { const p = make({ tasks: [...base.map(t => ({ ...t, status: 'done', doneOn: NOW })), event('e', 'The dinner', '2027-01-08', ['b'])] }); return nextUp(p, makePlan(p, { now }), now).ready.map(t => t.id); }), [[], ['e']]);
  const dinner = make(cases.event), tip = got => { const plan = makePlan(dinner, { now: NOW }); return tipFor('waterfall', tipContext(dinner, plan, NOW, null), got); };
  same('the tip that asks about it', [tip({}).text, tip({}).act, tip({}).no], ['“Host the dinner” is planned for Dec 24, as soon as it can be. Does it happen on Jan 8?', { label: 'Yes, on Jan 8', go: 'event', id: 'x' }, 'event:x']);
  // The due date and the event on it move together
  same('a new due date takes the event along', (p => [p.due, p.tasks.find(t => t.id === 'e').on])(moveDue(visit, '2027-01-15')), ['2027-01-15', '2027-01-15']);
  same('a new day for the event takes the due date along', (p => [p.due, p.tasks.find(t => t.id === 'e').on])(moveEvent(visit, 'e', '2027-01-06')), ['2027-01-06', '2027-01-06']);
  same('an event on another day leaves the due date alone', moveEvent({ ...visit, due: '2027-02-01' }, 'e', '2027-01-06').due, '2027-02-01');
  same('no due date any more: the event stays', (p => [p.due, p.tasks.find(t => t.id === 'e').on])(moveDue(visit, null)), [null, '2027-01-08']);
}

// ---------- Strange plans ----------
// Events in the past, on days off and on top of each other, work that began twice, circles, people with one work day a week: through everything that reads a plan.
// Nothing may stop with an error, and no text may have a word like NaN in it. (Random numbers that are the same every time.)
{
  let seed = 9; const rnd = n => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return Math.floor(((t ^ (t >>> 14)) >>> 0) / 4294967296 * n); }, pick = a => a[rnd(a.length)], sick = /\bNaN\b|\bundefined\b|\bInfinity\b|\bnull\b|\[object|Invalid Date/, bad = [];
  for (let i = 0; i < 1200; i++) {
    const now = addDays('2026-12-07', rnd(9)), n = 1 + rnd(8), day = (back, ahead) => addDays(now, rnd(back + ahead + 1) - back), tasks = Array.from({ length: n }, (_, k) => { const kind = pick(['work', 'work', 'work', 'wait', 'wait', 'event', 'event', 'event', 'milestone']), status = pick(['todo', 'todo', 'todo', 'doing', 'done', 'hold']);
      return { id: `t${k}`, name: pick(['Paint the wall', 'Call the caterer', 'Permit approved', 'The show', 'Wedding', 'Wait for the tiles', 'Send the invitations', 'Rehearsal dinner', '']), kind, days: pick([null, .25, .5, 1, 1, 2, 3, 5, 30]), needs: [rnd(n), rnd(n)].filter(x => x < k || !rnd(40) && x !== k).map(x => `t${x}`), who: pick(['', 'Me', 'Me', 'You']), status, thatDay: !rnd(3),
        startedOn: status === 'doing' || !rnd(3) ? day(9, 0) : null, doneOn: status === 'done' ? day(5, 0) : null, on: kind === 'event' && rnd(6) ? day(4, 9) : null, notBefore: rnd(6) ? null : day(2, 9), target: rnd(6) ? null : day(2, 9), priority: pick(['must', 'should', 'could']) }; });
    const event = tasks.findLast(t => t.on), p = cleanProject({ id: 'p', name: 'Strange', start: rnd(3) ? day(12, 3) : null, due: rnd(3) && event ? event.on : rnd(4) ? day(3, 16) : null, workdays: pick([[1, 2, 3, 4, 5], [1, 2, 3, 4], [0, 1, 2, 3, 4, 5, 6], [6]]), daysOff: rnd(3) ? [] : [day(2, 9), day(2, 9)], method: pick(['waterfall', 'scrum', 'kanban', 'hybrid']), sprintWeeks: 1 + rnd(4), tasks });
    try {
      const plan = planFor(p, now), sprints = inSprints(p) ? sprintPlan(p, { now, weeks: p.sprintWeeks }) : null, texts = [planAsText(p, plan, now), flow(p, now)];
      if (!plan.loop) { const seen = {}, context = tipContext(p, plan, now, sprints?.sprints[0]); texts.push(calendarFile(p, plan, new Date(0)), checkPlan(p, plan, now), nextUp(p, plan, now).ready.length, waysToFinishSooner(p, now).map(w => [w.kind, w.margin ?? 0, w.finishDate]), takeBaseline(plan, now), [plan.margin ?? 0, plan.finishDate ?? '', plan.goal?.room ?? 0, ...[...plan.tasks.values()].map(t => t.float ?? 0)]);
        for (const screen of ['waterfall', 'scrum', 'kanban', 'tasks', 'notes']) for (let t; (t = tipFor(screen, context, seen)); seen[t.id] = 1) texts.push(t.text); }
      const said = texts.map(x => typeof x === 'string' ? x : JSON.stringify(x, (k, v) => typeof v === 'number' && !Number.isFinite(v) ? 'NaN' : v === null ? 0 : v)).find(x => sick.test(x)); if (said) bad.push([said.slice(Math.max(0, said.search(sick) - 90), said.search(sick) + 30), JSON.stringify(p)]);
      for (const t of p.tasks) planFor(cleanProject(t.status === 'done' ? { ...p, tasks: reopen(p.tasks, t.id).map(x => x.id === t.id ? { ...x, status: 'todo' } : x) } : settle({ ...p, tasks: p.tasks.map(x => x.id === t.id ? { ...x, status: 'done', doneOn: now } : x) }, now, t.id).p), now);
    } catch (e) { bad.push([`${e.message} ${String(e.stack).split('\n')[1]}`, JSON.stringify(p)]); }
  }
  same('1,200 strange plans: nothing stops with an error or says something like NaN', [bad.length, ...bad.sort((a, b) => a[1].length - b[1].length)[0] || []], [0]);
}

// ---------- What somebody wrote about a task, and whether it's enough ----------
{
  const t = more => cleanTask({ id: 'a', name: 'Paint', days: 1, ...more }), log = x => (t({ log: x }).log || []).map(d => [d.on, d.text]);
  same('a task that nobody wrote about has nothing extra', ['doneWhen', 'log', 'look'].filter(k => k in t({ doneWhen: '  ', log: [], look: null })), []);
  same('the oldest day comes first, and two entries for a day are one', log([{ on: '2026-12-22', text: 'b' }, { on: '2026-12-21', text: 'a' }, { on: '2026-12-22', text: 'c' }]), [['2026-12-21', 'a'], ['2026-12-22', 'b\nc']]);
  same('what isn’t an entry is left out', log([null, 7, { on: 'soon', text: 'x' }, { on: '2026-12-21' }, { on: '2026-12-21', text: ' \n' }, { on: '2026-12-23', text: 'x' }]), [['2026-12-23', 'x']]);
  same('strange things in a file don’t stop it', [{ log: 'x' }, { log: { on: 1 } }, { look: 'x' }, { look: { on: '2026-12-21' } }, { doneWhen: 4 }].map(x => Object.keys(t(x)).filter(k => ['doneWhen', 'log', 'look'].includes(k))), [[], [], [], [], []]);
  const full = { doneWhen: 'no old color shows', log: [{ on: '2026-12-21', text: 'First coat ' }], look: { on: '2026-12-21', of: 'x1', text: 'Answer | almost\nWhy | One corner', whole: false } }, one = t(full), plan = { projects: [{ id: 'p', name: 'Room', goal: 'it’s blue', start: NOW, tasks: [one] }] };
  same('it comes back the same from saving, and from a backup', [cleanTask(JSON.parse(JSON.stringify(one))), readBackup(backupText(cleanAll(plan))).projects[0].tasks[0]].map(x => [x.doneWhen, x.log, x.look]), [[full.doneWhen, full.log, full.look], [full.doneWhen, full.log, full.look]]);
  same('a mark changes with everything the AI judges, and with nothing else', [{ name: 'Paint it' }, { doneWhen: 'x' }, { note: 'x' }, { log: [{ on: NOW, text: 'First coat' }] }, { days: 3 }, { status: 'done' }, { look: null }].map(x => markOf({ ...one, ...x }) !== markOf(one)), [true, true, true, true, false, false, false]);
  same('has something been written?', [hasWritten(one), hasWritten(t({ note: 'x', doneWhen: 'x' }))], [true, false]);

  const days = [{ on: '2026-12-20', text: 'a'.repeat(5000) }, { on: '2026-12-21', text: 'b'.repeat(5000) }, { on: '2026-12-22', text: 'c'.repeat(1000) }], kept = newestDays(days);
  same('of a lot, the newest goes along', [kept.map(d => [d.on.slice(8), d.text.length]), kept.reduce((n, d) => n + d.text.length, 0) === WORK.wrote], [[['20', 2000], ['21', 5000], ['22', 1000]], true]);
  same('and the list itself stays as it was', days.map(d => d.text.length), [5000, 5000, 1000]);
  const p = cleanProject({ id: 'p', name: 'Room', goal: 'it’s blue', start: NOW, tasks: [{ id: 'z', name: 'Buy paint', status: 'done', doneOn: NOW }, { ...one, needs: ['z'], group: 'Walls' }, { id: 'n', name: 'Hang shelves', needs: ['a'], note: 'secret' }] }), w = forCheck(p, p.tasks[1]);
  same('what the AI gets to see of it', w, { project: 'Room', goal: 'it’s blue', task: 'Paint', part: 'Walls', doneWhen: 'no old color shows', note: '', days: [{ on: '2026-12-21', text: 'First coat' }], before: [{ name: 'Buy paint', done: true }], after: ['Hang shelves'], last: { on: '2026-12-21', text: 'Answer | almost\nWhy | One corner' } });
  same('as words', checkQuestion(w), '<work>\nProject: Room\nThe project is done when: it’s blue\nTask: Paint\nPart of: Walls\nThis task is done when: no old color shows\nWhat comes before it: Buy paint (done)\nWhat waits for it: Hang shelves\nWhat they wrote down:\n2026-12-21: First coat\nYour last answer, from 2026-12-21:\nAnswer | almost\nWhy | One corner\n</work>');
  ok('the rules stay apart from what somebody typed', !checkRules().includes('Paint') && checkRequest(w).includes('Task: Paint') && !checkRequest(w).includes('<work>'));

  const read = text => { const a = readCheck(text); return a && [a.answer, a.why, a.good.length, a.missing.length, a.idea.length, a.check.length, a.fits, a.doneWhen]; };
  same('its five answers, however they’re written', ['enough', 'Enough.', '**almost**', 'Not yet', 'not enough', 'can’t tell', "can't tell", 'Cannot tell', 'another task', 'get help now', 'maybe', ''].map(x => readCheck(`Answer | ${x}`)?.answer ?? null), ['enough', 'enough', 'almost', 'not', 'not', 'unsure', 'unsure', 'unsure', 'other', 'help', null, null]);
  same('a whole answer', read('Answer | not yet\nWhy | Because.\nGood | a\nMissing | b\nMissing | c\nIdea | f\nRight work | Yes.\nCheck | d\nDone when | e'), ['not', 'Because.', 1, 2, 1, 1, 'Yes.', 'e']);
  same('stars, dashes and a sentence in front don’t matter', read('Sure!\n\n- **Answer** | almost\n- **Why** | **Because.**\n* Missing | b'), ['almost', 'Because.', 0, 1, 0, 0, '', '']);
  same('no more than there’s room for, and no “none”', read(`Answer | enough\n${'Good | x\n'.repeat(5)}${'Missing | x\n'.repeat(5)}${'Idea | x\n'.repeat(5)}Check | none\nCheck | N/A`), ['enough', '', 2, 3, 2, 0, '', '']);
  same('without an answer it isn’t one', [read('Why | Because.'), read(''), read('Looks good!')], [null, null, null]);
}

// ---------- A project on one page, for somebody who's being walked through it ----------
{
  const LIST = 'Call Mom\n\n# Blue walls\nBuy paint, 1 day\n\n# A bed\n';
  same('the pieces of a list, and what’s above them', piecesOf(LIST), [{ name: '', text: 'Call Mom\n' }, { name: 'Blue walls', text: 'Buy paint, 1 day\n' }, { name: 'A bed', text: '' }]);
  same('put together again, it’s the same list', [LIST, '# A\na\n# B\nb\n\n', 'only\ntasks', ''].map(x => listOf(piecesOf(x))), [LIST, '# A\na\n# B\nb\n\n', 'only\ntasks', '']);
  same('a piece that loses its name leaves its tasks', listOf([{ name: 'Blue walls', text: 'Buy paint' }, { name: ' ', text: 'Buy a bed' }, { name: '', text: '' }]), 'Buy a bed\n# Blue walls\nBuy paint');
  same('a name can’t break the list', piecesOf(listOf([{ name: '# Food | drinks', text: 'Buy ice' }])), [{ name: 'Food / drinks', text: 'Buy ice' }]);
  same('and the app reads the pieces as its parts', makeTasks(readList(LIST)).tasks.map(t => [t.group, t.name]), [['', 'Call Mom'], ['Blue walls', 'Buy paint']]);
  same('who’s “me”', ['', ' ', 'Me', 'myself.', 'I do', 'Sam', 'Meg'].map(isMe), [true, true, true, true, true, false, false]);
  same('the days in words', [[1, 2, 3, 4, 5], [1, 2, 3, 4, 5, 6], [0, 1, 2, 3, 4, 5, 6], [6], [0, 6], [1, 3, 5]].map(whichDays), ['Monday to Friday', 'Monday to Saturday', 'Every day', 'Saturday', 'Saturday and Sunday', 'Monday, Wednesday, and Friday']);
  const guide = { on: true, at: 11, why: 'so that my sister\ncan stay over', out: '- paint the ceiling\nWe won’t replace the floor.\n\nwe wont move out', say: ' Sam ', touches: 'the landlord\nmy sister', gives: 'work', risks: [{ text: 'The landlord said no', plan: 'paint it white' }, { text: '', plan: 'ask a friend' }, { text: ' ', plan: '' }] };
  const draft = cleanAll({ draft: { id: 'n1', name: 'Paint the room', goal: 'the walls are blue', start: '2026-12-28', due: '2027-02-26', workdays: [6], list: LIST, guide } }).draft, { tasks } = makeTasks(readList(LIST));
  same('the page as text', pageText(draft, tasks).split('\n'), ['Paint the room', '', 'Why: so that my sister can stay over', 'It’s done when: the walls are blue', 'We won’t: Paint the ceiling; replace the floor; move out', 'Who has the final say: Sam', 'Who else it touches: The landlord; my sister', 'When: Starts Dec 28, due Feb 26. Saturday.', 'What gives first: How much gets done', 'The pieces: Blue walls (2 tasks)', 'What could go wrong:', '- The landlord said no. If so: paint it white', '- ask a friend']);
  const notes = guideNotes(draft, tasks); same('in the notes: the page, by whoever has the final say, and what could go wrong', notes.map(n => [n.type, n.who, n.text.split('\n')[0], n.plan]), [['decision', 'Sam', 'The project on one page: Paint the room', undefined], ['risk', '', 'The landlord said no', 'paint it white'], ['risk', '', 'ask a friend', '']]);
  ok('the page in the notes doesn’t say the risks again', !notes[0].text.includes('landlord said no'), notes[0].text);
  same('somebody who said nothing along the way gets no page', [guideNotes({ ...draft, guide: undefined }, tasks), guideNotes(cleanAll({ draft: { ...draft, guide: { on: true, at: 11 } } }).draft, tasks)], [[], []]);
  same('what’s been left empty is still on the list', pageOf(cleanAll({ draft: { id: 'n1', name: 'X', start: '2026-12-28', workdays: [1] } }).draft).filter(([, v]) => !v.length).map(([k]) => k), ['Why', 'It’s done when', 'We won’t', 'Who has the final say', 'Who else it touches', 'What gives first', 'The work', 'What could go wrong']);
  same('a backup file keeps what was said', readBackup(backupText(cleanAll({ draft }))).draft.guide, draft.guide);
  same('and strange answers don’t get in', cleanAll({ draft: { name: 'X', guide: { at: 99, gives: 'up', arrive: 7, risks: ['x', { text: 5 }], why: ['no'] } } }).draft.guide, { on: false, at: 1, why: '', out: '', say: '', touches: '', gives: '', arrive: '', steps: '', firm: '', risks: [{ text: '', plan: '' }] });
}

// ---------- What the website says about it ----------
// The app's card and its note are on the Projects page. How many drafts a visitor gets is decided in server/worker.js.
{
  const text = path => readFileSync(new URL(path, import.meta.url), 'utf8'), page = text('../../projects.html'), each = text('../server/worker.js').match(/draft: \{ each: (\d+),/)?.[1];
  same('the website and the server agree on a visitor’s drafts a day', [...page.matchAll(/(\d+) (?:free )?drafts a day/g)].map(m => m[1]), [each, each]);
  const { name } = JSON.parse(text('../manifest.webmanifest')), title = text('../index.html').match(/<title>(.*?)<\/title>/)?.[1];
  same('its name is the same everywhere', ['../index.html', '../js/app.js', '../js/read.js', '../server/worker.js', '../../projects.html'].filter(f => !text(f).includes(name)), []);
  ok('the browser’s tab says the same before and after the app starts', title.startsWith(name) && text('../js/app.js').includes(`'${title}'`), title);
}

if (failed.length) console.log('FAILED\n' + failed.map(f => '  ' + f).join('\n'));
console.log(`${passed} passed, ${failed.length} failed`);
process.exitCode = failed.length ? 1 : 0;
