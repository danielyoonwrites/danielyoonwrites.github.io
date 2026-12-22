// Checks the scheduling engine by itself: node project-planner/tests/engine-test.mjs
// Small cases have answers worked out by hand. Then thousands of made-up projects are planned and every rule is
// checked on each one, some against a slow "try everything" answer.
import * as E from '../js/engine.js';

let passed = 0, failed = 0;
const ok = (name, yes, more = '') => { if (yes) passed++; else { failed++; console.log(`FAILED: ${name}${more ? `\n        ${more}` : ''}`); } };
const same = (name, got, want) => ok(name, JSON.stringify(got) === JSON.stringify(want), `got ${JSON.stringify(got)}, wanted ${JSON.stringify(want)}`);

const D = E.DAY;
const T = (id, days, needs = [], more = {}) => ({ id, name: id, kind: 'work', days, needs, who: 'Me', status: 'todo', ...more });
const MON = '2026-12-07';                                                 // a Monday

// ---------- Dates ----------
same('a date survives the round trip', E.toIso(E.toNum('2028-02-29')), '2028-02-29');
same('December 21, 2026 is a Monday', E.weekday('2026-12-21'), 1);
same('January 1, 1970 is a Thursday', E.weekday('1970-01-01'), 4);
same('dates before 1970 work too', E.weekday('1969-12-31'), 3);
ok('February 30 is not a date', !E.isDate('2026-02-30'));
ok('words are not a date', !E.isDate('soon') && !E.isDate('') && !E.isDate(undefined) && !E.isDate('2026-1-5'));
same('adding days crosses a year', E.addDays('2026-12-31', 1), '2027-01-01');
same('today reads the phone\'s own calendar', E.today(new Date(2026, 0, 5, 23, 59)), '2026-01-05');

// ---------- Work days ----------
const p0 = { start: MON, daysOff: ['2026-12-09'] };
const cal = E.makeCalendar(p0, MON);
same('a day off is skipped', [0, 1, 2, 3, 4].map(cal.dateOf), ['2026-12-07', '2026-12-08', '2026-12-10', '2026-12-11', '2026-12-14']);
same('counting back gives the same day', ['2026-12-07', '2026-12-08', '2026-12-10', '2026-12-14'].map(cal.indexOf), [0, 1, 2, 4]);
same('a weekend belongs to the next work day', cal.indexOf('2026-12-12'), 4);
same("steps and moments: Friday evening and Monday morning are one place on the line of steps", [cal.over(16) / D, cal.begins(16) / D, cal.stepAt(E.toNum("2026-12-12") * D), cal.stepAt(E.toNum("2026-12-13") * D + 2), cal.stepAt(E.toNum("2026-12-14") * D), cal.stepAt(E.toNum("2026-12-14") * D + 1)], [E.toNum("2026-12-12"), E.toNum("2026-12-14"), 16, 16, 16, 17]);
same('Monday to the next Monday is 5 work days', E.workDaysBetween({}, MON, '2026-12-14'), 5);
same('starting on a Saturday begins on Monday', E.makePlan({ start: '2026-12-12', tasks: [T('a', 1)] }, { now: MON }).tasks.get('a').startDate, '2026-12-14');

// ---------- A small project worked out by hand ----------
// a(3) then b(2) and c(4); d(2) needs both. Longest path: a, c, d = 9 days.
const small = who => ({ start: MON, tasks: [T('a', 3, [], { who: who[0] }), T('b', 2, ['a'], { who: who[1] }), T('c', 4, ['a'], { who: who[2] }), T('d', 2, ['b', 'c'], { who: who[3] })] });
let r = E.makePlan(small(['Me', 'You', 'Me', 'Me']), { now: MON });
same('two people: 9 work days', [r.finish / D, r.finishDate], [9, '2026-12-17']);
same('two people: b can slip 2 days, the rest can\'t', ['a', 'b', 'c', 'd'].map(id => r.tasks.get(id).float / D), [0, 2, 0, 0]);
same('b could end as late as December 15', r.tasks.get('b').latestEndDate, '2026-12-15');
same('a holds up c, because c needs it', r.tasks.get('a').holds, [{ id: 'c', why: 'needs' }]);
r = E.makePlan(small(['Me', 'Me', 'Me', 'Me']), { now: MON });
same('one person: 11 work days, because nobody does two things at once', [r.finish / D, r.shortest / D], [11, 9]);
ok('one person: everything is critical', [...r.tasks.values()].every(t => t.critical));
ok('one person: the reason between b and c is the person', r.tasks.get('b').holds.some(h => h.why === 'person') || r.tasks.get('c').holds.some(h => h.why === 'person'));
same('the due date\'s margin counts work days', [
  E.makePlan({ ...small(['Me', 'Me', 'Me', 'Me']), due: '2026-12-24' }, { now: MON }).margin / D,
  E.makePlan({ ...small(['Me', 'Me', 'Me', 'Me']), due: '2026-12-21' }, { now: MON }).margin / D,
  E.makePlan({ ...small(['Me', 'Me', 'Me', 'Me']), due: '2026-12-20' }, { now: MON }).margin / D,
  E.makePlan({ ...small(['Me', 'Me', 'Me', 'Me']), due: '2026-12-16' }, { now: MON }).margin / D], [3, 0, -1, -3]);

// ---------- Quarter days, waiting, milestones, dates that can't move ----------
r = E.makePlan({ start: MON, tasks: [T('a', .25), T('b', .5), T('c', .25), T('d', .5)] }, { now: MON });
same('three short tasks fit in one day and the fourth in the next', ['a', 'b', 'c', 'd'].map(id => r.tasks.get(id).endDate), ['2026-12-07', '2026-12-07', '2026-12-07', '2026-12-08']);
r = E.makePlan({ start: MON, tasks: [T('ask', .25), T('reply', 3, ['ask'], { kind: 'wait', who: '' }), T('other', 2), T('use', 1, ['reply'])] }, { now: MON });
ok('waiting doesn\'t use a person up: other work goes on meanwhile', r.tasks.get('other').start < r.tasks.get('reply').end && r.finish === 4 * D + 1, `finish ${r.finish}`);
r = E.makePlan({ start: MON, tasks: [T('a', 2), T('m', 0, ['a'], { kind: 'milestone', target: '2026-12-08' }), T('b', 1, ['m'])] }, { now: MON });
same('a milestone lands on the day its work ends', [r.tasks.get('m').startDate, r.tasks.get('m').endDate, r.tasks.get('m').late], ['2026-12-08', '2026-12-08', false]);
same('what follows it starts the next day', r.tasks.get('b').startDate, '2026-12-09');
r = E.makePlan({ start: MON, tasks: [T('a', 2, [], { notBefore: '2026-12-10' }), T('m', 0, ['a'], { kind: 'milestone', target: '2026-12-10' })] }, { now: MON });
same('"not before" holds a task back', r.tasks.get('a').startDate, '2026-12-10');
ok('a missed target is marked late', r.tasks.get('m').late);

// ---------- As days go by ----------
const under = { start: MON, due: '2026-12-18', tasks: [
  T('a', 2, [], { status: 'done', startedOn: '2026-12-07', doneOn: '2026-12-09' }),
  T('b', 3, ['a'], { status: 'doing', startedOn: '2026-12-10' }), T('c', 2, ['b']), T('h', 9, ['b'], { status: 'hold' }), T('e', 1, ['h'], { who: 'You' })] };
r = E.makePlan({ ...under, tasks: under.tasks.map(t => t.id === 'b' ? { ...t, status: 'todo' } : t) }, { now: '2026-12-14' });
same('what waits for a task on hold can’t go on either, and it says which one it waits for', [r.tasks.get('h'), r.tasks.get('e'), r.order, r.held], [{ hold: true, by: 'h' }, { hold: true, by: 'h' }, ['b', 'c'], 2]);
r = E.makePlan(under, { now: '2026-12-14' });
same('nothing unfinished is planned in the past', [r.from, r.tasks.get('b').endDate, r.tasks.get('c').startDate], ['2026-12-14', '2026-12-14', '2026-12-15']);
same('a finished task keeps its real dates', [r.tasks.get('a').startDate, r.tasks.get('a').endDate], ['2026-12-07', '2026-12-09']);
same('the dates leave both of them out', r.finishDate, r.tasks.get('c').endDate);
{ const V = (id, on, needs) => T(id, 1, needs, { kind: 'event', on, who: '' }), stop = { status: 'hold' }, x = E.makePlan({ start: MON, due: '2026-12-18', tasks: [T('h', 1, [], stop), T('go', 2, ['h'], { status: 'doing', startedOn: MON }), T('w', 1, ['h']), V('e', '2026-12-18', ['w']), T('after', 1, ['e'], stop)] }, { now: MON });
  same('work that has started goes on, and an event keeps its day', [x.order, x.tasks.get('e').startDate, x.tasks.get('w').by], [['go', 'e'], '2026-12-18', 'h']);
  same('before the big day, it counts what’s on hold, but not what comes after it', [x.goal.id, x.goal.left, x.goal.held, x.held], ['e', 1, 2, 3]);
  const m = E.makePlan({ start: MON, due: null, tasks: [T('a', 1, [], { status: 'done', doneOn: MON }), T('h', 1, [], stop), T('m', 0, ['a', 'h'], { kind: 'milestone' })] }, { now: MON });
  same('with only a milestone behind it left, everything is on hold: it doesn’t finish today', [m.paused, m.finishDate, m.allDone], [true, null, false]); }
r = E.makePlan(under, { now: '2026-12-21' });
ok('a started task that ran over still shows a little left', r.tasks.get('b').steps === 1);
ok('after the due date the margin keeps shrinking', r.margin < 0 && E.makePlan(under, { now: '2026-12-22' }).margin === r.margin - D, `${r.margin}`);
r = E.makePlan({ start: MON, due: '2026-12-10', tasks: [T('a', 2, [], { status: 'done', startedOn: MON, doneOn: '2026-12-08' })] }, { now: '2026-12-21' });
ok('all done says so, with the real finish and no late mark', r.allDone && r.finishDate === '2026-12-08' && r.margin === 0);
r = E.makePlan({ start: MON, tasks: [] }, { now: MON });
ok('an empty project is fine', r.order.length === 0 && r.finishDate === null && !r.allDone);

// Found by trying thousands of small projects: b has to go first, and nothing in the list says so.
r = E.makePlan({ start: MON, tasks: [T('a', 2, [], { who: 'You' }), T('b', 2, [], { who: 'You' }), T('c', 2, [], { who: 'You' }), T('d', 4, ['b']), T('e', 4, ['a', 'b', 'c'])] }, { now: MON });
same('the plan that takes 10 days is found, though it isn’t the list’s own order', [r.finish / D, r.tasks.get('b').start], [10, 0]);

// A check that can wait isn't red just because its person does it next.
r = E.makePlan({ start: MON, tasks: [T('build', 1, [], { who: 'You' }), T('check', .5), T('try', 1, ['build']), T('ship', 3, ['try', 'check'], { who: 'You' })] }, { now: MON });
ok('a small job done early in a gap is blue, with real room', !r.tasks.get('check').critical && r.tasks.get('try').critical && r.finish === 5 * D, JSON.stringify([...r.tasks.values()].map(x => [x.start, x.end, x.float])));

// ---------- Events: a set day, ready or not, even on a weekend ----------
// Monday, December 7. The party is on Saturday, December 19: ten work days away, on a day off.
const SAT = '2026-12-19', party = (tasks, more = {}) => ({ start: MON, due: SAT, tasks: [...tasks, T('party', 1, tasks.map(t => t.id).filter(id => id !== 'cards' && id !== 'forgot'), { kind: 'event', on: SAT, who: '' })], ...more });
r = E.makePlan(party([T('list', 1), T('invite', 2, ['list'])]), { now: MON });
same('an event stays on its own day, a Saturday too, and the plan ends that day', [r.tasks.get('party').startDate, r.tasks.get('party').endDate, r.finishDate], [SAT, SAT, SAT]);
same('the work before it is still done as soon as it can be', [r.tasks.get('list').startDate, r.tasks.get('invite').endDate, r.goal.readyDate], [MON, '2026-12-09', '2026-12-09']);
same('three days of work and ten work days to go: seven to spare', [r.margin / D, r.goal.id, r.goal.short, r.goal.left], [7, 'party', 0, 2]);
same('the last piece can wait until the Friday before', [r.tasks.get('invite').latestEndDate, r.tasks.get('invite').float / D, r.tasks.get('party').critical], ['2026-12-18', 7, true]);
r = E.makePlan(party([T('list', 1), T('build', 12, ['list'])]), { now: MON });
same('thirteen days of work: three short, and the party hasn\'t moved', [r.margin / D, r.goal.short / D, r.tasks.get('party').startDate, r.tasks.get('party').short / D], [-3, 3, SAT, 3]);
same('it would all be ready on a Wednesday, so a Saturday party could be the Saturday after', [r.goal.readyDate, r.goal.couldBe], ['2026-12-23', '2026-12-26']);
r = E.makePlan({ start: MON, due: '2026-12-18', tasks: [T('build', 13), T('talk', 1, ['build'], { kind: 'event', on: '2026-12-18', who: '' })] }, { now: MON });
same('something on a work day could be on the first day it would all be ready', [r.goal.readyDate, r.goal.couldBe], ['2026-12-23', '2026-12-24']);
// The practice needs four days of work and is three days away. The party has room: songs and practice take five of its ten days.
r = E.makePlan({ start: MON, due: SAT, tasks: [T('songs', 4, [], { who: 'You' }), T('practice', 1, ['songs'], { kind: 'event', on: '2026-12-10', who: '' }), T('food', 3), T('party', 1, ['food'], { kind: 'event', on: SAT, who: '' })] }, { now: MON });
same('another event that won\'t be ready in time doesn\'t make the big day look tight', [r.tasks.get('practice').short / D, r.goal.short, r.margin / D], [1, 0, 5]);
same('and what it needs is still red, while the rest can wait', [r.tasks.get('songs').critical, r.tasks.get('food').critical, r.tasks.get('food').float / D], [true, false, 7]);
r = E.makePlan(party([T('list', 1), T('forgot', 4)]), { now: MON });
same('work nobody linked to it still has to be done before it', [r.margin / D, r.tasks.get('forgot').latestEndDate], [5, '2026-12-18']);
const withCards = party([T('list', 1)]); withCards.tasks.push(T('cards', 2, ['party']), T('end', 0, ['cards'], { kind: 'milestone' }));
r = E.makePlan(withCards, { now: MON });
same('what comes after it isn\'t late, and starts the next work day', [r.margin / D, r.tasks.get('cards').startDate, r.tasks.get('end').endDate, r.finishDate], [9, '2026-12-21', '2026-12-22', '2026-12-22']);
same('and none of it is red: it can\'t make the party late', ['cards', 'end'].map(id => [r.tasks.get(id).critical, r.tasks.get(id).past]), [[false, true], [false, true]]);
{ const over = { ...withCards, tasks: withCards.tasks.map(t => ['list', 'party'].includes(t.id) ? { ...t, status: 'done', startedOn: SAT, doneOn: SAT } : t) }; r = E.makePlan(over, { now: '2026-12-21' });
  same('once the party is over, cleaning up on Monday isn\'t late for it', [r.met, r.goal, r.margin, r.tasks.get('cards').critical, r.finishDate], ['party', null, null, true, '2026-12-22']);
  same('in sprints too', [E.sprintPlan({ ...over, sprintStart: MON }, { now: '2026-12-21', weeks: 1 })].map(s => [s.late, s.sprints.some(x => x.afterDue)])[0], [[], false]); }
{ const more = { ...withCards, tasks: [...withCards.tasks, T('film', 2, ['party']), T('show', 1, ['film'], { kind: 'event', on: '2026-12-23', who: '' })] }; r = E.makePlan(more, { now: MON });
  same('unless it holds up another event later on', [r.goal.id, r.tasks.get('film').critical, r.tasks.get('film').past, r.tasks.get('cards').past], ['party', true, false, true]); }
r = E.makePlan({ ...party([T('list', 1)]), tasks: [...party([T('list', 1)]).tasks, T('end', 0, ['party'], { kind: 'milestone' })] }, { now: MON });
same('a milestone right after it lands on that Saturday, not on the Friday', r.tasks.get('end').endDate, SAT);
r = E.makePlan(party([T('list', 1), T('tables', 1, ['list'], { notBefore: '2026-12-18' })]), { now: MON });
same('tables that can only come the day before: no alarm, eight days could still go by', [r.tasks.get('tables').startDate, r.margin / D, r.tasks.get('tables').critical, r.tasks.get('list').float / D], ['2026-12-18', 8, true, 8]);
r = E.makePlan({ ...party([T('list', 1)]), tasks: [...party([T('list', 1)]).tasks, T('return', 1, [], { notBefore: '2026-12-21' }), T('refund', 2, ['return']), T('dinner', 1, [], { kind: 'event', on: SAT, who: '' })] }, { now: MON });
same('something with a later day of its own, and another event that same day, don\'t have to be ready first', [r.margin / D, r.goal.left, r.finishDate], [9, 1, '2026-12-23']);
r = E.makePlan(party([T('list', 1), T('forgot', 30)]), { now: MON });
same('something longer than the time left makes it late, it isn\'t put off until after', r.margin / D, -21);
r = E.makePlan(party([T('list', 1), T('tables', 2, ['list'], { notBefore: '2026-12-18' })]), { now: MON });
same('two days of tables from the day before: one day short', r.margin / D, -1);
r = E.makePlan({ start: MON, due: '2026-12-24', tasks: [T('a', 2), T('visit', 1, ['a'], { kind: 'event', on: '2026-12-10', who: '' }), T('b', 1, ['visit'])] }, { now: MON });
same('an event halfway: the due date still counts, and what comes before the visit can only wait for the visit', [r.goal, r.margin / D, r.tasks.get('a').latestEndDate, r.tasks.get('b').startDate], [null, 9, '2026-12-09', '2026-12-11']);
r = E.makePlan({ start: MON, due: '2026-12-24', tasks: [T('a', 5), T('visit', 1, ['a'], { kind: 'event', on: '2026-12-10', who: '' }), T('b', 1, ['visit'])] }, { now: MON });
same('an event halfway that won\'t be ready says how far it is off', [r.tasks.get('visit').startDate, r.tasks.get('visit').short / D, r.margin / D], ['2026-12-10', 2, 7]);
r = E.makePlan({ start: MON, due: '2026-12-31', tasks: [T('other', 12, [], { who: 'You' }), T('long', 5), T('slides', 1), T('visit', 1, ['slides'], { kind: 'event', on: '2026-12-09', who: '' })] }, { now: MON });
same('what an event needs goes first when the list\'s own order would miss it, even if the finish is the same', [r.tasks.get('slides').startDate, r.tasks.get('visit').short, r.finish / D], [MON, 0, 12]);
r = E.makePlan({ start: MON, tasks: [T('a', 2), T('talk', .5, ['a'], { kind: 'event', on: '2026-12-16', who: '' })] }, { now: MON });
same('no due date: the event that comes last is the day that counts', [r.goal.id, r.margin / D, r.finishDate], ['talk', 5, '2026-12-16']);
// A kickoff that nothing comes before is only the start. One that something has to be ready for is the next big day, until it's over.
{ const V = (id, on, needs = [], more = {}) => T(id, 1, needs, { kind: 'event', on, who: '', ...more }), plan = [V('kickoff', '2026-12-08'), T('build', 2, ['kickoff']), V('party', '2026-12-19', ['build'])], slides = [T('slides', .5), { ...plan[0], needs: ['slides'] }, ...plan.slice(1)];
  const over = slides.map(t => ['slides', 'kickoff'].includes(t.id) ? { ...t, status: 'done', startedOn: MON, doneOn: t.on || MON } : t), big = (tasks, now = MON) => { const p = E.makePlan({ start: MON, tasks }, { now }); return [p.goal?.id ?? null, p.margin === null ? null : p.margin / D, p.finishDate]; };
  same('no due date and a kickoff: the plan leads up to what comes last', [plan, [...plan].reverse()].map(tasks => big(tasks)), Array(2).fill(['party', 7, '2026-12-19']));
  same('a kickoff that needs slides comes first, and then the party', [big(slides), big(over, '2026-12-09')], [['kickoff', .5, '2026-12-19'], ['party', 6, '2026-12-19']]);
  same('a kickoff and work after it: no big day, only a finish', big(plan.slice(0, 2)), [null, null, '2026-12-10']);
  same('nothing but a party: that’s the big day', big([V('party', '2026-12-19')]).slice(0, 1), ['party']); }
r = E.makePlan({ start: MON, tasks: [T('a', 2), T('talk', 1, [], { kind: 'event', on: '2026-12-08', who: '' })] }, { now: MON });
ok('no due date and work that has nothing to do with the event: no big day', r.goal === null && r.margin === null && r.finishDate === '2026-12-08');
r = E.makePlan({ start: MON, tasks: [T('a', 2), T('camp', 3, ['a'], { kind: 'event', on: '2026-12-11', who: '' }), T('b', 1, ['camp'])] }, { now: MON });
same('three days from a Friday end on the Sunday, and the next task starts on Monday', [r.tasks.get('camp').endDate, r.tasks.get('b').startDate], ['2026-12-13', '2026-12-14']);
r = E.makePlan(party([T('list', 1, [], { status: 'done', startedOn: MON, doneOn: MON })]), { now: '2026-12-21' });
ok('once the day has passed, nothing is called late: the app asks if it happened', r.goal.passed && r.margin === null && r.tasks.get('party').startDate === SAT);
r = E.makePlan(party([T('list', 1)]), { now: '2026-12-21' });
same('and an event that has passed isn\'t "short," even with work left before it', [r.goal.passed, r.goal.left > 0, r.tasks.get('party').short, r.goal.short], [true, true, 0, 0]);
r = E.makePlan(party([T('list', 1, [], { status: 'done', startedOn: MON, doneOn: MON })]), { now: '2026-12-14' });
same('nothing left to do before it', [r.goal.left, r.margin / D, r.goal.short], [0, 5, 0]);
r = E.makePlan({ start: MON, tasks: [T('a', 2), T('talk', 1, ['a'], { kind: 'event', on: null, who: '' })] }, { now: MON });
same('an event without a day is planned as soon as it can be', [r.tasks.get('talk').startDate, r.goal], ['2026-12-09', null]);
r = E.sprintPlan({ ...withCards, sprintStart: MON }, { now: MON, weeks: 1 });
same('in sprints: the party is in the sprint its day is in, and the cards aren\'t called late', [r.sprints.findIndex(x => x.items.includes('party')), r.late, r.sprints.some(x => x.afterDue)], [1, [], false]);
{ const short = { ...party([T('list', 1), T('build', 6, ['list'], { priority: 'should' }), T('paint', 5, ['build'])]) }, ways = E.waysToFinishSooner(short, MON);
  ok('two days short: every way out gives more room, and says how much', E.makePlan(short, { now: MON }).margin === -2 * D && ways.length > 1 && ways.every(w => w.margin > -2 * D && E.makePlan({ ...short, ...w.change }, { now: MON }).margin === w.margin), JSON.stringify(ways.map(w => [w.kind, w.id, w.margin])));
  ok('the ones that make it in time come first', ways[0].margin >= 0); }
same('events aren\'t cards on a Kanban board', E.flow(party([T('list', 1)]), MON).left, 1);

// ---------- Late, even when nothing is left to do ----------
same('a Saturday event after a Friday due date makes it late, though no work day goes by', [E.makePlan({ start: '2026-12-22', due: '2026-12-25', tasks: [T('bake', 1), T('fair', 1, [], { kind: 'event', on: '2026-12-26', who: '' })] }, { now: '2026-12-22' })].map(p => [p.goal, p.finishDate, p.margin / D])[0], [null, '2026-12-26', -1]);
same('a milestone nobody has reached yet is late the day after', [E.makePlan({ start: MON, due: '2026-12-08', tasks: [T('there', 0, [], { kind: 'milestone', who: '' })] }, { now: '2026-12-09' })].map(p => [p.finishDate, p.margin / D])[0], ['2026-12-09', -1]);
same('and on the day itself it isn\'t', E.makePlan({ start: MON, due: '2026-12-08', tasks: [T('there', 0, [], { kind: 'milestone', who: '' })] }, { now: '2026-12-08' }).margin >= 0, true);

{
  const list = [T('paint', 2), T('shelves', 2, ['paint'], { who: 'You' }), T('ready', 0, ['shelves'], { kind: 'milestone', who: '' })], way = E.waysToFinishSooner({ start: MON, tasks: list.map(t => ({ ...t, priority: 'must' })) }, MON).find(w => w.kind === 'overlap');
  same('starting one task early: what comes after still needs both', [way.id, way.other, way.finishDate, way.change.tasks.map(t => t.needs)], ['shelves', 'paint', '2026-12-08', [[], [], ['shelves', 'paint']]]);
}

// ---------- Circles ----------
const ring = [T('a', 1, ['c']), T('b', 1, ['a']), T('c', 1, ['b'])];
same('a circle is found and named', [...E.findLoop(ring)].sort(), ['a', 'b', 'c']);
ok('a plan with a circle says so instead of hanging', !!E.makePlan({ start: MON, tasks: ring }, { now: MON }).loop && !!E.sprintPlan({ start: MON, tasks: ring }, { now: MON }).loop && E.waysToFinishSooner({ start: MON, tasks: ring }, MON).length === 0);
ok('a link that would make a circle is refused', E.wouldLoop([T('a', 1), T('b', 1, ['a'])], 'a', 'b') && !E.wouldLoop([T('a', 1), T('b', 1)], 'a', 'b') && E.wouldLoop([T('a', 1)], 'a', 'a'));
ok('a need that no longer exists is ignored', E.makePlan({ start: MON, tasks: [T('a', 1, ['gone'])] }, { now: MON }).finish === D);

same('taking a task out hands its needs on', E.withoutTask([T('a', 1), T('b', 1, ['a']), T('c', 1, ['b', 'a']), T('d', 1, ['b'])], 'b').map(t => [t.id, t.needs]), [['a', []], ['c', ['a']], ['d', ['a']]]);

// ---------- Once a task is done ----------
{ const M = (id, needs, more = {}) => T(id, 0, needs, { kind: 'milestone', who: '', ...more }), W = (id, needs, more = {}) => T(id, 2, needs, { kind: 'wait', who: '', ...more }), done = { status: 'done', doneOn: MON };
  const after = (tasks, id) => { const s = E.settle({ tasks }, MON, id); return [s.reached.map(t => t.id), s.waiting.map(t => t.id), s.p.tasks.filter(t => t.status === 'doing' || t.status === 'done' && t.id !== id).map(t => t.id)]; };
  same('a milestone behind it is reached, and the wait behind that one starts', after([T('a', 1, [], done), M('m', ['a']), W('w', ['m']), T('b', 1, ['a'])], 'a'), [['m'], ['w'], ['m', 'w']]);
  same('not while something else has to finish first', after([T('a', 1, [], done), T('b', 1), M('m', ['a', 'b']), W('w', ['a', 'b'])], 'a'), [[], [], []]);
  same('something on hold isn’t done, so what waits for it stays', after([T('a', 1, [], done), T('h', 1, [], { status: 'hold' }), M('m', ['a', 'h']), W('w', ['h']), M('n', ['h'])], 'a'), [[], [], []]);
  same('only what’s behind this task: a milestone somebody took back stays that way', after([T('a', 1, [], done), T('b', 1, [], done), M('m', ['b'])], 'a'), [[], [], ['b']]);
  same('a wait that can’t start until a certain day doesn’t', after([T('a', 1, [], done), W('w', ['a'], { notBefore: E.addDays(MON, 3) })], 'a'), [[], [], []]);
  // Ticked off later than it happened: December 7 is a Monday, December 4 the Friday before it.
  const FRI = '2026-12-04', SAT = '2026-12-05', on = day => ({ status: 'done', startedOn: day, doneOn: day }), dates = tasks => tasks.map(t => [t.startedOn, t.doneOn].map(d => d ? +d.slice(8) : '').join('–')).join(', ');
  same('ticked off on Monday, over since Saturday: what comes by itself after it has Saturday’s date', dates(E.settle({ tasks: [T('e', 1, [], { kind: 'event', on: SAT, status: 'done', doneOn: SAT }), M('m', ['e']), W('w', ['m'])] }, MON, 'e').p.tasks), '–5, 5–5, 5–');
  same('but no earlier than the day it had to wait for, or than the last thing before it', dates(E.settle({ tasks: [T('a', 1, [], on(FRI)), T('b', 1, [], on(SAT)), W('v', ['a', 'b']), W('w', ['a'], { notBefore: SAT })] }, MON, 'a').p.tasks), '4–4, 5–5, 5–, 5–');
  const list = [T('a', 1, [], on(FRI)), T('b', 1, [], on(SAT)), M('m', ['a'], on(MON)), W('w', ['m'], { status: 'doing', startedOn: MON }), W('v', ['a', 'b'], { status: 'doing', startedOn: MON }), W('u', ['a'], { status: 'doing', startedOn: SAT }), W('o', ['b'], { status: 'doing', startedOn: MON }), T('c', 1, ['a'], { status: 'doing', startedOn: MON }), W('n', ['a'])];
  same('finished on Friday after all: the milestone and the waits that began with it go along, and nothing else does', dates(E.redate(list, 'a', MON)), '4–4, 5–5, 4–4, 4–, 5–, 5–, 7–, 7–, –');
}
{
  const done = { status: 'done', startedOn: MON, doneOn: MON }, M = (id, needs, more) => T(id, 0, needs, { kind: 'milestone', who: '', ...more }), W = (id, needs, more) => T(id, 2, needs, { kind: 'wait', who: '', ...more });
  const list = [T('a', 1, [], done), T('x', 1, [], done), M('m', ['a', 'x'], done), W('w', ['m'], { status: 'doing', startedOn: MON }), M('n', ['w'], done), T('b', 1, ['m'], { status: 'doing', startedOn: MON }), T('c', 1, ['m'], done), M('o', ['x'], done), M('q', ['c'], done)];
  const now_ = E.reopen(list.map(t => t.id === 'a' ? { ...t, status: 'todo', startedOn: null, doneOn: null } : t), 'a');
  same('not done after all: the milestones and waits behind it go back, down the line, and work that was really done or begun stays', now_.map(t => `${t.id} ${t.status}`), ['a todo', 'x done', 'm todo', 'w todo', 'n todo', 'b doing', 'c done', 'o done', 'q done']);
  same('and they have no dates left', now_.filter(t => t.status === 'todo').map(t => [t.startedOn, t.doneOn]), Array(4).fill([null, null]));
  same('finishing it again puts them right back', E.settle({ tasks: now_.map(t => t.id === 'a' ? { ...t, ...done } : t) }, MON, 'a').p.tasks.map(t => `${t.id} ${t.status}`).slice(0, 5), ['a done', 'x done', 'm done', 'w doing', 'n todo']);
}

// ---------- Everything left is on hold ----------
{ const held = T('b', 1, ['a'], { status: 'hold' }), stopped = E.makePlan({ start: MON, due: '2026-12-31', tasks: [T('a', 1, [], { status: 'done', doneOn: MON }), held] }, { now: MON });
  same('with the rest on hold, a plan isn’t finished, and it has no date', [stopped.paused, stopped.allDone, stopped.finishDate, stopped.margin], [true, false, null, null]);
  same('nothing on hold, nothing left: finished', (p => [p.paused, p.allDone, p.finishDate])(E.makePlan({ start: MON, tasks: [T('a', 1, [], { status: 'done', doneOn: MON })] }, { now: MON })), [false, true, MON]);
  same('no tasks at all is neither', (p => [p.paused, p.allDone])(E.makePlan({ start: MON, tasks: [] }, { now: MON })), [false, false]); }
// ---------- One plan for every screen ----------
{ const p = { start: MON, due: '2027-01-08', sprintWeeks: 1, tasks: [T('a', 3), T('b', 3, ['a']), T('c', 2, ['b'])] }, end = method => E.planFor({ ...p, method }, MON).finishDate;
  same('in Scrum and Hybrid the plan everybody asks for is the one with sprints', [end('waterfall'), end('kanban'), end('scrum'), end('hybrid'), E.sprintPlan(p, { now: MON, weeks: 1 }).plan.finishDate], ['2026-12-16', '2026-12-16', '2026-12-18', '2026-12-18', '2026-12-18']);
  const fit = { ...p, method: 'scrum', due: '2026-12-16' }, ways = E.waysToFinishSooner(fit, MON);
  ok('and so do the ways to make it fit', E.planFor(fit, MON).margin < 0 && ways.length > 0 && ways.every(w => E.planFor({ ...fit, ...w.change }, MON).finishDate === w.finishDate), JSON.stringify(ways.map(w => [w.kind, w.finishDate]))); }
// ---------- Waiting, worked out by hand: December 7 is a Monday, December 12 a Saturday ----------
{ const W = (id, days, needs = [], more = {}) => T(id, days, needs, { kind: 'wait', who: '', ...more }), plan = (tasks, now = MON) => E.makePlan({ start: MON, tasks }, { now });
  const days = (p, ...ids) => ids.map(id => [p.tasks.get(id).startDate, p.tasks.get(id).endDate].map(d => +d.slice(8)).join('–')).join(', ');
  const x = T('x', 1, [], { status: 'done', startedOn: MON, doneOn: MON }), begun = { status: 'doing', startedOn: MON }, party = needs => T('party', 1, needs, { kind: 'event', on: '2026-12-12' });
  same('a wait that began on its own counts that day, too', days(plan([W('w', 2, [], begun), T('b', 1, ['w'])]), 'w', 'b'), '7–8, 9–9');
  same('one that began once the work before it was done begins that evening', days(plan([x, W('w', 2, ['x'], begun), T('b', 1, ['w'])]), 'w', 'b'), '7–9, 10–10');
  same('“waiting since Monday,” with the work before it ticked off on Tuesday: from Monday evening, too', days(plan([T('x', 1, [], { status: 'done', startedOn: MON, doneOn: '2026-12-08' }), W('w', 2, ['x'], begun)], '2026-12-08'), 'w'), '7–9');
  same('begun before the work it waits for is done: the same, so ticking that off moves nothing', [{ status: 'doing', startedOn: MON }, { status: 'done', startedOn: MON, doneOn: MON }].map(more => days(plan([T('x', 1, [], more), W('w', 2, ['x'], begun)]), 'w')), ['7–9', '7–9']);
  same('and if all of it was done the day before, from that morning', days(plan([T('x', 1, [], { status: 'done', startedOn: '2026-12-04', doneOn: '2026-12-04' }), W('w', 2, ['x'], begun)]), 'w'), '7–8');
  same('its time is up once its last day is over', ['2026-12-09', '2026-12-10'].map(now => plan([x, W('w', 2, ['x'], begun)], now).tasks.get('w').ranOver), [false, true]);
  same('and what comes after it has the whole day: nobody is late', days(plan([x, W('w', 2, ['x'], begun), T('b', 1, ['w'])], '2026-12-10'), 'w', 'b'), '7–9, 10–10');
  same('how long a finished wait took is counted the same way', [[[], '2026-12-08'], [[x], '2026-12-09'], [[x], MON]].map(([tasks, doneOn]) => E.daysWaited({ tasks })(W('w', 2, tasks.map(t => t.id), { status: 'done', startedOn: MON, doneOn }))), [2, 2, 1]);
  same('from noon to noon: one that began at noon on Monday has had one day by Tuesday, and two by Wednesday', ['2026-12-08', '2026-12-09'].map(doneOn => E.daysWaited({ tasks: [T('x', .5, [], { status: 'done', startedOn: MON, doneOn: MON })] })(W('w', 2, ['x'], { status: 'done', startedOn: MON, doneOn }))), [1, 2]);
  same('of two orders with the same work, the one whose wait is over first', plan([T('a', 1), T('b', 1), W('w', 5, ['b'])]).finishDate, '2026-12-12');
  r = plan([T('a', 1), T('b', 1), W('w', 4, ['b']), party(['a', 'w'])]);
  same('and the one whose wait is over before the party, though only a Saturday is at stake', [r.goal.short, days(r, 'b', 'w')], [0, '7–7, 8–11']);
  same('a party that has to wait moves to the first Saturday after that', [11, 12].map(n => plan([T('a', 1), W('w', n, ['a']), party(['w'])]).goal.couldBe), ['2026-12-19', '2026-12-26']);
  r = E.sprintPlan({ start: MON, sprintStart: MON, tasks: [T('a', 1), W('w', 10, ['a'])] }, { now: MON, weeks: 1 });
  same('a long wait keeps its length, and it’s never too big for a sprint', [r.plan.tasks.get('w').steps / D, r.tooBig], [10, []]);
  // On a Saturday, with nothing left but the wait: it's over on Sunday, and that's the finish.
  const friday = { status: 'done', startedOn: '2026-12-11', doneOn: '2026-12-11' }, since = { status: 'doing', startedOn: '2026-12-11' }, end = (tasks, now, more = {}) => (x => [x.finishDate, x.margin])(E.makePlan({ start: MON, due: '2026-12-13', tasks, ...more }, { now }));
  same('the finish is the wait’s last day, also when the app is opened on a Saturday', ['2026-12-11', '2026-12-12', '2026-12-13'].map(now => end([T('x', 1, [], friday), W('w', 2, ['x'], since)], now)), Array(3).fill(['2026-12-13', 0]));
  same('and the milestone behind it is reached that day', days(plan([T('x', 1, [], friday), W('w', 2, ['x'], since), T('m', 0, ['w'], { kind: 'milestone' })], '2026-12-12'), 'm'), '13–13');
  same('nobody has said it’s over: the project isn’t done before today', end([T('x', 1, [], friday), W('w', 2, ['x'], since)], '2026-12-15')[0], '2026-12-15');
  same('a wait that’s over before the project begins ends on its own day', days(E.makePlan({ start: '2026-12-28', tasks: [W('w', 5, [], begun), T('b', 1, ['w'])] }, { now: MON }), 'w', 'b'), '7–11, 28–28');
  same('a milestone that can’t come before a certain day comes on it, on a Monday or a Saturday', ['2026-12-14', '2026-12-12'].map(notBefore => days(plan([T('a', 1), T('m', 0, ['a'], { kind: 'milestone', notBefore }), T('n', 0, ['m'], { kind: 'milestone' })]), 'm', 'n')), ['14–14, 14–14', '12–12, 12–12']);
}

// ---------- What was finished on a day took its part of that day, worked out by hand ----------
{ const W = (id, days, needs = [], more = {}) => T(id, days, needs, { kind: 'wait', who: '', ...more }), V = (id, on, days, needs = []) => T(id, days, needs, { kind: 'event', on, who: '' });
  const TUE = '2026-12-08', FRI = '2026-12-04', done = { status: 'done', startedOn: MON, doneOn: MON }, going = { status: 'doing', startedOn: MON }, plan = (tasks, now = MON, more = {}) => E.makePlan({ start: MON, tasks, ...more }, { now });
  const ends = (p, ...ids) => ids.map(id => +p.tasks.get(id).endDate.slice(8)).join(', ');
  same('three days of work, the first one done on Monday, as planned: Wednesday, in the morning, in between, in the evening and on Tuesday morning', [[{}, MON], [going, MON], [done, MON], [done, TUE]].map(([more, now]) => (x => [x.finishDate, x.margin / D])(plan([T('a', 1, [], more), T('b', 1, ['a']), T('c', 1, ['b'])], now, { due: '2026-12-11' }))), Array(4).fill(['2026-12-09', 2]));
  same('your next task goes on tomorrow, whether it needs that one or not. Somebody else has all of today', ends(plan([T('a', 1, [], done), T('b', 1), T('c', 1, [], { who: 'You' }), T('d', 1, ['a'], { who: 'Sam' })]), 'b', 'c', 'd'), '8, 7, 8');
  same('half a day of work leaves the afternoon', ends(plan([T('a', .5, [], done), T('b', .5), T('c', .5, ['b'])]), 'b', 'c'), '7, 8');
  same('two of them don’t', ends(plan([T('a', .5, [], done), T('a2', .5, [], done), T('b', .5)]), 'b'), '8');
  same('of work that began on Friday, only Monday’s part counts', ends(plan([T('a', 1.5, [], { ...done, startedOn: FRI }), T('b', .5), T('c', .5)]), 'b', 'c'), '7, 8');
  const wall = more => [T('wall', 1, [], { startedOn: FRI, ...more }), W('dry', 2, ['wall'], more.status === 'done' ? going : {}), T('shelf', 1, ['dry']), T('b', 1)];
  same('what was due on Friday and is still going on Monday has a quarter of a day left. Ticked off in the evening, it took that quarter, so nothing moves', [{ status: 'doing' }, { status: 'done', doneOn: MON }].map(more => ends(plan(wall(more)), 'dry', 'b', 'shelf')), ['9, 8, 10', '9, 8, 10']);
  same('ticked off without being started: nobody knows when it was done, so it takes nothing of today. A wait behind it begins tonight', ends(plan([T('a', 1, [], { ...done, startedOn: null }), T('b', 1), T('c', 1, ['a'], { who: 'You' }), W('w', 1, ['a'])]), 'b', 'c', 'w'), '7, 7, 8');
  same('and one that’s going already began that evening, too', [{}, { status: 'done', doneOn: MON }].map(more => ends(plan([T('a', 1, [], more), W('w', 2, ['a'], more.status && going)]), 'w')), ['9', '9']);
  same('finished on a Saturday: Monday is still a whole day', ends(plan([T('a', 1, [], { ...done, startedOn: '2026-12-12', doneOn: '2026-12-12' }), T('b', 1, ['a'])], '2026-12-12'), 'b'), '14');
  same('and work that began on a Saturday has all of Monday behind it by Tuesday, whatever else was finished that Saturday', ends(E.makePlan({ start: FRI, tasks: [T('a', 1, [], { status: 'done', startedOn: '2026-12-05', doneOn: '2026-12-05' }), T('b', 2, [], { status: 'doing', startedOn: '2026-12-05' })] }, { now: TUE }), 'b'), '8');
  same('work that began before what it needs was done goes on in the morning, not once that’s ticked off', ends(plan([T('a', 1, [], { ...done, doneOn: TUE }), T('b', 2, ['a'], { ...going, who: 'You' })], TUE), 'b'), '8');
  same('an order that takes a quarter of a day, half a day’s wait and the pickup: all of it today, before and after the order', [{}, done].map(more => ends(plan([T('order', .25, [], more), W('w', .5, ['order'], more.status && going), T('pickup', .25, ['w'])]), 'pickup')), ['7', '7']);
  same('a wait that began at noon is over at noon', ends(plan([T('a', .5, [], done), W('w', 1, ['a'], going), T('b', .5, ['w']), T('c', .5, ['b'])], TUE), 'w', 'b', 'c'), '8, 8, 9');
  same('work that began at noon has half of it left the next morning', (p => [p.tasks.get('b').steps, ends(p, 'b', 'c')])(plan([T('a', .5, [], done), T('b', 1, ['a'], going), T('c', .5, ['b'])], TUE)), [2, '8, 8']);
  same('a wait behind a milestone somebody reached this morning begins this morning', ends(plan([T('m', 0, [], { ...done, kind: 'milestone', who: '' }), W('w', 2, ['m'], going)]), 'w'), '8');
  // One person does one thing after the other. So what they finished on one day took both its parts, for everybody who waits for it.
  const half = (id, more = {}) => T(id, .5, [], more), dry = more => W('dry', 2, ['wall', 'door'], more.status && going);
  same('half a day for the wall, half a day for the door: the paint begins to dry in the evening, not at noon', [{}, done].map(more => ends(plan([half('wall', more), half('door', more), dry(more), T('shelf', .5, ['dry'], { who: 'You' })]), 'dry', 'shelf')), ['9, 10', '9, 10']);
  same('and a milestone between them, like “it’s painted,” changes nothing', [{}, done].map(more => ends(plan([half('wall', more), half('door', more), T('painted', 0, ['wall', 'door'], { ...more, kind: 'milestone', who: '' }), W('dry', 2, ['painted'], more.status && going), T('shelf', .5, ['dry'], { who: 'You' })]), 'dry', 'shelf')), ['9, 10', '9, 10']);
  same('two people can paint at the same time', [{}, done].map(more => ends(plan([half('wall', more), half('door', { ...more, who: 'You' }), dry(more), T('shelf', .5, ['dry'], { who: 'You' })]), 'dry', 'shelf')), ['9, 9', '9, 9']);
  same('what needs both goes on tomorrow, whoever does it', [{}, done].map(more => ends(plan([half('wall', more), half('door', more), T('sign', .5, ['wall', 'door'], { who: 'You' })]), 'sign')), ['8', '8']);
  same('what was going on Friday already came first on Monday, so the other thing was done in the afternoon', ends(plan([T('a', 1.5, [], { ...done, startedOn: FRI }), half('b', done), T('c', .5, ['b'], { who: 'You' })]), 'c'), '8');
  same('and it counts once: a quarter of a day for each, so half a day of waiting is over that evening', ends(plan([T('a', 1.25, [], { ...done, startedOn: FRI }), T('b', .25, [], done), W('w', .5, ['a', 'b'], going), T('c', 1, ['w'], { who: 'You' })]), 'w', 'c'), '7, 8');
  same('on the last day, what’s left may be over at noon. The project still takes all of it', [{}, done].map(more => plan([T('a', .25), T('b', 1, [], { who: 'You', ...more }), W('w', .5, ['a'])], MON, { due: '2026-12-11' }).margin / D), [4, 4]);
  same('two half days of one person take all of it, too', [{}, done].map(more => plan([half('a', more), half('b', more), T('c', .25, [], { who: 'You' })], MON, { due: '2026-12-11' }).margin / D), [4, 4]);
  // An event was over on its own day, whether or not somebody has said so.
  const shoot = [V('shoot', '2026-12-05', 1), W('prints', 3, ['shoot']), T('album', 1, ['prints'])], ticked = E.settle({ tasks: shoot.map(t => t.id === 'shoot' ? { ...t, status: 'done', doneOn: t.on } : t) }, MON, 'shoot').p.tasks;
  same('the prints from Saturday’s photo shoot come on Tuesday, ticked off or not', [shoot, ticked].map(tasks => ends(plan(tasks), 'prints', 'album')), ['8, 9', '8, 9']);
  same('unless they can’t come before a certain day', ends(plan(shoot.map(t => t.id === 'prints' ? { ...t, notBefore: '2026-12-10' } : t)), 'prints'), '12');
  const day_ = (...list) => { const x = plan(list, MON, { due: '2026-12-19' }); return [...list.filter(t => t.kind === 'event').map(t => x.tasks.get(t.id).short / D), x.margin / D]; };
  same('the ceremony and the reception are on the same day: both fit', day_(T('hall', 2), V('ceremony', '2026-12-19', .5, ['hall']), V('reception', '2026-12-19', .5, ['ceremony'])), [0, 0, 8]);
  same('so do two days of a fair and the dinner on the second one', day_(V('fair', '2026-12-18', 2), V('dinner', '2026-12-19', 1, ['fair'])), [0, 0, 9]);
  same('but not a dinner after the first one', day_(V('fair', '2026-12-19', 2), V('dinner', '2026-12-19', 1, ['fair']))[1] > 0, true);
  same('if the first isn’t ready in time, neither is the second', day_(T('hall', 12), V('ceremony', '2026-12-19', .5, ['hall']), V('reception', '2026-12-19', .5, ['ceremony'])).slice(0, 2).map(x => x > 0), [true, true]);
  // How long a wait has been going on, on the board and once it's over
  const w = W('w', 5, ['a'], { status: 'doing', startedOn: FRI }), a = T('a', 1, [], { status: 'done', startedOn: FRI, doneOn: FRI });
  same('a wait since Friday evening is in its third day on Monday, and the board says the same once it’s over', [E.flow({ tasks: [a, w] }, MON).doing[0].age, E.flow({ tasks: [a, { ...w, status: 'done', doneOn: MON }] }, MON).finished.find(f => f.id === 'w').days, E.daysWaited({ tasks: [a] })({ ...w, doneOn: MON })], [3, 3, 3]);
  same('one that began on its own on Friday, in its fourth', E.flow({ tasks: [{ ...w, needs: [] }] }, MON).doing[0].age, 4);
  same('what has a wait behind it goes before the errand nothing waits for', E.makePlan({ start: '2026-12-10', tasks: [T('a', 2), T('errand', 2), T('b', 1), W('w', 1, ['a', 'b'])] }, { now: '2026-12-10' }).finishDate, '2026-12-16');
  r = plan([T('a', 2), T('b', 2), W('dry', 2, ['a', 'b'])]);
  same('with any number of helpers, the wait would be over on Thursday. One person gets there on Saturday', [r.soonestDate, r.finishDate], ['2026-12-10', '2026-12-12']);
}

// ---------- The room before a big day, worked out by hand ----------
{ const W = (id, days, needs = [], more = {}) => T(id, days, needs, { kind: 'wait', who: '', ...more }), x = T('x', 1, [], { status: 'done', startedOn: MON, doneOn: MON }), begun = { status: 'doing', startedOn: MON };
  const plan = (tasks, now, on = '2026-12-19', more = {}) => E.makePlan({ start: MON, due: on, tasks: [...tasks, T('party', 1, [], { kind: 'event', on })], ...more }, { now }), room = (...all) => plan(...all).margin / D;
  same('a wait that begins on time leaves the room as it was, or makes more: nobody can begin it too late anymore', [room([W('w', 4)], MON), room([W('w', 4, [], begun)], MON), room([T('x', 1), W('w', 4, ['x'])], MON), room([x, W('w', 4, ['x'], begun)], '2026-12-08')], [6, 6, 5, 5]);
  same('if it has to be on its way by a weekend, Friday is the last chance. A later party never leaves less room', [12, 13, 14, 15, 16, 17, 18, 19].map(n => room([W('w', 4)], MON, `2026-12-${n}`)), [1, 2, 3, 4, 4, 4, 5, 6]);
  same('and once somebody has begun it, that’s still the number, today and tomorrow', [MON, '2026-12-08'].map(now => [12, 13, 14, 15, 16, 17, 18, 19].map(n => room([W('w', 4, [], begun)], now, `2026-12-${n}`))), Array(2).fill([1, 2, 3, 4, 4, 4, 5, 6]));
  same('and it begins in the morning, even if noon would do', room([W('w', 3.5)], MON, '2026-12-15'), 4);
  same('on a Sunday, with a wait that has to begin that day, there’s no room, and it isn’t late', room([W('w', 6)], '2026-12-13'), 0);
  const dress = [T('order', 1, [], { status: 'done', startedOn: '2026-12-04', doneOn: '2026-12-04' }), W('dress', 5, ['order'], { status: 'doing', startedOn: '2026-12-04' })];
  same('a dress ordered on Friday comes on Wednesday. It could take until Thursday: one day to spare, on every day of the wait', ['2026-12-04', '2026-12-05', MON, '2026-12-09'].map(now => room(dress, now, '2026-12-11', { start: '2026-12-04' })), [1, 1, 1, 1]);
  same('a wait that can’t begin before today, behind a task of this morning, comes by itself, too. Ticking the task off changes nothing', [{}, { status: 'done', startedOn: MON, doneOn: MON }].map(more => room([T('list', .5, [], more), W('w', 2, ['list'], { notBefore: MON, ...(more.status && begun) })], MON, '2026-12-14')), [4.5, 4.5]);
  same('of two orders that are ready equally early, the one with more room is the better one', room([W('t0', 1), T('t1', 1), T('t2', .75, [], begun), T('t3', .25, ['t0'], { who: 'You' }), W('t4', 3, ['t0', 't2']), T('t5', 2, [], { who: 'You' }), T('t6', .5)], MON, '2026-12-15'), 3.75);
  const paint = more => [W('dry', 3, [], more), T('shelves', 3, ['dry'])];
  same('a weekend of drying is no room for the shelves, neither before it nor after it', [[{}, '2026-12-10'], [{ status: 'doing', startedOn: '2026-12-10' }, '2026-12-11'], [{ status: 'done', startedOn: '2026-12-10', doneOn: '2026-12-12' }, '2026-12-14']].map(([more, now]) => room(paint(more), now, '2026-12-17')), [0, 0, 0]);
  same('a milestone has the room of what’s before it', room([T('a', 1), T('m', 0, ['a'], { kind: 'milestone', who: '' })], MON), 9);
  // Today is Monday. A milestone with nothing before it has to be reached on a work day before the party. How many work days from now can that be, for a party on each day from Tuesday on?
  same('one with nothing before it has to be reached on a work day before the big day', Array.from({ length: 14 }, (_, i) => Math.floor(room([T('m', 0, [], { kind: 'milestone', who: '' })], MON, E.addDays(MON, i + 1)))), [0, 1, 2, 3, 4, 4, 4, 5, 6, 7, 8, 9, 9, 9]);
  // With two days of work behind it and a party on Saturday, the 19th, Thursday morning will do. With a wait of a day or two that has to begin by that Friday or Thursday, so will that morning.
  // For a party on Monday, the 14th, a wait of a day has to begin by Sunday, so the milestone has to be reached on Friday: four work days from now.
  same('or on the day when what’s behind it begins', [room([T('m', 0, [], { kind: 'milestone', who: '' }), T('b', 2, ['m'])], MON), ...[1, 2].map(days => room([T('m', 0, [], { kind: 'milestone', who: '' }), W('w', days, ['m'])], MON)), Math.floor(room([T('m', 0, [], { kind: 'milestone', who: '' }), W('w', 1, ['m'])], MON, '2026-12-14'))], [8, 9, 8, 4]);
  const tables = T('tables', 1, ['list'], { notBefore: '2026-12-18' }), list = more => T('list', 1, [], more), made = { status: 'done', startedOn: MON, doneOn: MON };
  same('tables that can only come the day before: the days until then are room, too, and ticking the list off changes nothing', [room([list({}), tables], MON), room([list(made), tables], MON), room([list(made), tables], '2026-12-08'), room([list(made), tables], '2026-12-16')], [8, 8, 8, 2]);
  same('and so does what can only be done with them, or has to wait behind them', [[T('cloths', .5, [], { notBefore: '2026-12-18' }), T('iron', .5, ['cloths'])], [T('dough', .5, [], { notBefore: '2026-12-17' }), W('rise', 1, ['dough']), T('bake', .5, ['rise'])]].map(tasks => room(tasks, MON)), [9, 8]);
  const after = (task, now, on, workdays) => plan([T('a', 1), task], now, on, { workdays }).goal.after.has(task.id), late = T('late', .5, [], { notBefore: '2026-12-18' });
  same('something that can only come when the big day begins isn’t for it, and that stays the same the next morning', ['2026-12-11', '2026-12-18', '2026-12-20'].map(now => after(late, now, '2026-12-21', [1, 2, 3, 4])), [true, true, true]);
  same('a wait that can go on over that weekend is', ['2026-12-11', '2026-12-18'].map(now => after(W('w', 2, [], { notBefore: '2026-12-18' }), now, '2026-12-21', [1, 2, 3, 4])), [false, false]);
  // Make it fit: somebody else for the first one, and only a wait over the weekend is late, a day instead of two.
  same('help is offered even if a wait is still late after it, over a weekend', E.waysToFinishSooner({ start: MON, due: '2026-12-19', tasks: [T('a', 5), T('b', 7), W('w', 5, ['b']), T('party', 1, [], { kind: 'event', on: '2026-12-19' })] }, MON).filter(x => x.kind === 'help').map(x => x.margin / D), [-1]);
  // A wait that ends right before a weekend is in the way of Monday's work, though it could take a Sunday longer.
  const drops = (...all) => E.waysToFinishSooner(...all).some(w => w.kind === 'drop' && w.id === 'cure'), cure = [T('paint', 1), W('cure', 5, ['paint'], { priority: 'should' })];
  // The ceremony and the reception are both on Friday the 18th, with the photos in between. That can't work, and without the photos it does.
  same('leaving out what stands between two events on one day is offered', E.waysToFinishSooner({ start: MON, due: null, tasks: [T('ceremony', 1, [], { kind: 'event', on: '2026-12-18', who: '' }), T('photos', .5, ['ceremony'], { kind: 'wait', who: '', priority: 'could' }), T('reception', 1, ['photos'], { kind: 'event', on: '2026-12-18', who: '' })] }, MON).map(w => [w.kind, w.id, w.finishDate]), [['drop', 'photos', '2026-12-18']]);
  same('leaving out a wait that’s over on a Saturday is offered, before a due date and before a big day', [drops({ start: MON, due: '2026-12-10', tasks: [...cure, T('hang', 1, ['cure'])] }, MON), drops({ start: MON, due: '2026-12-14', tasks: [...cure, T('party', 1, [], { kind: 'event', on: '2026-12-14' })] }, MON)], [true, true]);
}

// ---------- Days somebody set on the way to the big day, worked out by hand ----------
{ const W = (id, days, needs = [], more = {}) => T(id, days, needs, { kind: 'wait', who: '', ...more }), V = (id, on, days = 1, needs = []) => T(id, days, needs, { kind: 'event', on, who: '' }), done = day => ({ status: 'done', startedOn: day, doneOn: day });
  const room = (tasks, now, on = '2026-12-19', more = {}) => { const { goal } = E.planFor({ start: MON, due: on, tasks: [...tasks, V('party', on)], ...more }, now); return goal.short ? -goal.short / D : goal.room / D; };
  // A photo shoot on Saturday, December 12. The prints come 3 days later, on Tuesday: they could take until Friday, 3 work days longer. Before the shoot, its work days come on top.
  const shoot = (prints, both) => [T('invite', 1, [], both && done(MON)), T('clean', 1, ['invite'], both && done('2026-12-08')), V('photo', '2026-12-12'), W('prints', prints, ['photo'])], days = [8, 9, 10, 11, 12, 13, 14, 15].map(n => E.addDays('2026-12-01', n - 1));
  same('what waits behind a set day has that day’s wait as room, too. It goes down by a day with each work day, and stops at the shoot', [room(shoot(3), MON), ...days.map(now => room(shoot(3, true), now))], [8, 7, 6, 5, 4, 3, 3, 3, 3]);
  // If the shoot waits for the invitations, too, the work on them today isn't waiting time: the number is the same this evening and tomorrow morning. (Before they're done, they decide:
  // they could be ready as late as Tuesday, December 15, six work days later. The shoot takes no work day, and the prints would come on the last Friday.)
  const invited = more => [T('invite', 1, [], more), V('photo', '2026-12-12', 1, ['invite']), W('prints', 3, ['photo'])];
  same('work today that a set day waits for takes its part of today', [room(invited(), MON), room(invited(done(MON)), MON), room(invited(done(MON)), '2026-12-08')], [6, 7, 7]);
  same('prints that take until Friday have none of their own', [room(shoot(6), MON), ...days.map(now => room(shoot(6, true), now))], [5, 4, 3, 2, 1, 0, 0, 0, 0]);
  same('and a day longer makes them late for a Saturday party, from the first day on', [MON, ...days].map(now => room(shoot(7, now > MON), now)), Array(9).fill(-1));
  // Tables that can only come on Friday, December 18: nine work days until then. An errand doesn't bring them, so it takes nothing from them. The list does: they wait for it.
  const tables = needs => T('tables', 1, needs, { notBefore: '2026-12-18' }), job = (id, more) => T(id, 1, [], more), sam = { who: 'Sam' };
  same('somebody else’s work today takes nothing from it', [room([job('errand', sam), tables([])], MON), room([job('errand', { ...sam, ...done(MON) }), tables([])], MON), room([job('errand', { ...sam, ...done(MON) }), tables([])], '2026-12-08')], [9, 9, 8]);
  same('what it waits for does, before it’s ticked off and after', [room([job('list'), tables(['list'])], MON), room([job('list', done(MON)), tables(['list'])], MON), room([job('list', done(MON)), tables(['list'])], '2026-12-08')], [8, 8, 8]);
  // Work goes on from Monday to Thursday. A delivery can only be ordered from Saturday, December 12, so on Monday. It takes four days, until Friday the 18th, and then everything is
  // there. The party is on Sunday the 20th, so all of it could be a day later. And today is Tuesday the 8th: three work days go by before the order anyway.
  const order = [T('order', 1, [], { notBefore: '2026-12-12' }), W('delivery', 4, ['order'])], there = T('all there', 0, ['delivery'], { kind: 'milestone', who: '' }), four = { start: '2026-12-08', workdays: [1, 2, 3, 4], daysOff: [] };
  same('a milestone on a weekend takes nothing from what’s before it', [order, [...order, there]].map(tasks => room(tasks, '2026-12-08', '2026-12-20', four)), [4, 4]);
  // The hall can only be opened on Friday the 18th, and that has to be asked for first. So eight work days go by before that Friday, and then nothing is to spare, just as for
  // tables that can only come then.
  same('a milestone with a day of its own counts like work on that day', [T('open', 0, ['ask'], { kind: 'milestone', who: '', notBefore: '2026-12-18' }), T('tables', 1, ['ask'], { notBefore: '2026-12-18' })].map(t => Math.floor(room([T('ask', 1), t], MON))), [8, 8]);
  // A milestone that only waits for the shoot is reached with it. So nothing is left to do, just as without it.
  const taken = T('taken', 0, ['photo'], { kind: 'milestone', who: '' }), clean = T('clean', 1, [], done(MON));
  same('a milestone right behind another event: everything before the party is done', [[], [taken]].map(more => (g => [g.left, g.short])(E.planFor({ start: MON, due: '2026-12-19', tasks: [clean, V('photo', '2026-12-12'), ...more, V('party', '2026-12-19')] }, MON).goal)), [[0, 0], [0, 0]]);
  same('two set days, one behind the other: the days before both of them count, but not the day of the call', [MON, '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11'].map(now => room([V('call', '2026-12-09'), T('book', 1, ['call'], { notBefore: '2026-12-15' })], now)), [8, 7, 6, 6, 5]);
  // Two events on one day, one after the other, and the first one is longer.
  const fine = (p, now) => { try { const plan = E.planFor({ start: MON, ...p }, now); E.waysToFinishSooner({ start: MON, ...p }, now); return [plan.finishDate, plan.margin === null ? null : plan.margin / D]; } catch (e) { return e.message; } }, half = V('half', '2026-12-16', .5), two = V('two', '2026-12-15', 2), wait = W('w', 3, ['half']);
  same('events on one day in any order: nothing stops, and the one that begins first is the one to be ready for', [[half, wait, two], [two, half, wait]].map(tasks => fine({ due: '2026-12-16', workdays: [1, 2, 3, 4], tasks }, '2026-12-10')), Array(2).fill(['2026-12-19', 2]));
  same('three in a row on the same days', [[], ['a'], ['b'], ['c']].map(needs => fine({ due: null, tasks: [V('a', '2026-12-12', 2), V('b', '2026-12-15', 1, ['a']), V('c', '2026-12-15', .5, ['b']), V('d', '2026-12-15', .5, needs), T('t', 1)] }, '2026-12-09')), Array(4).fill(['2026-12-15', null]));
  // Two on the due date, a Friday, the dinner after the show: what has to be ready has to be ready for the show, wherever the two are in the list. Two of the nine work days before it are taken.
  const show = V('show', '2026-12-18'), dinner = V('dinner', '2026-12-18', 1, ['show']), build = T('build', 2);
  same('of two events in a row on the due date, the first one counts', [[show, dinner, build], [dinner, show, build]].map(tasks => (p => [p.goal.id, p.margin / D])(E.planFor({ start: MON, due: '2026-12-18', tasks }, MON))), Array(2).fill(['show', 7]));
  // On the way to a party, the talk takes all of Wednesday, and the questions after it only half of it. Going back from the party, the questions still come first.
  const talk = V('talk', '2026-12-16'), questions = V('questions', '2026-12-16', .5, ['talk']), pair = [[talk, questions], [questions, talk]];
  same('two in a row on one day on the way to it, the first one longer: they keep their order', pair.map(tasks => { try { return E.planFor({ start: MON, due: '2026-12-19', tasks: [...tasks, V('party', '2026-12-19')] }, MON).order; } catch (e) { return e.message; } }), Array(2).fill(['talk', 'questions', 'party']));
  same('something that begins on the big day itself isn’t for it: all before it is done', [{}, { status: 'doing', startedOn: '2026-12-18' }].map(more => (g => [g.short, g.left])(E.planFor({ start: MON, due: '2026-12-18', tasks: [job('invite', done(MON)), T('cake', .5, [], { notBefore: '2026-12-18', ...more }), V('party', '2026-12-18')] }, '2026-12-18').goal)), [[0, 0], [0, 0]]);
}

// ---------- The order of the work, worked out by hand ----------
{ const W = (id, days, needs = [], more = {}) => T(id, days, needs, { kind: 'wait', who: '', ...more }), on = day => ({ status: 'doing', startedOn: day });
  const says = (p, now) => { const plan = E.planFor({ start: MON, ...p }, now); return [plan.finishDate, plan.margin / D]; };
  // Seven days of work for one person, and two days for the tiles to come. Ordering them comes first, and painting goes where the waiting is: nobody can be faster than seven days.
  const tiles = [T('order', 1), W('come', 2, ['order']), T('lay', 3, ['come']), T('paint', 3)];
  same('work that fits into a wait goes there, wherever it is in the list', [tiles, [tiles[3], ...tiles.slice(0, 3)]].map(tasks => says({ due: '2026-12-15', tasks }, MON)), Array(2).fill(['2026-12-15', 0]));
  same('also with a wait that goes over a weekend: five and a half days of work are done in five and a half days', says({ start: '2026-12-10', due: '2026-12-18', tasks: [W('delivery', 4), T('clear', .5), T('shelves', 3, ['delivery']), T('door', 2, ['clear'])] }, '2026-12-10'), ['2026-12-17', 1.5]);
  same('a milestone is listed right behind what it’s about, not behind the next task', E.planFor({ start: MON, tasks: [T('write', 1), T('print', 1), T('text is done', 0, ['write'], { kind: 'milestone', who: '' })] }, MON).order, ['write', 'text is done', 'print']);
  // Painting began on Monday and sewing on Tuesday, three days each. It's Thursday morning, and nothing is ticked off. What was begun first goes first: the painting had three days, so
  // its time is up, and a quarter of a day is left. The sewing had none: it goes on until Tuesday.
  const older = E.planFor({ start: MON, tasks: [T('sew', 3, [], on('2026-12-08')), T('paint', 3, [], on(MON))] }, '2026-12-10').tasks;
  same('of two things one person has begun, the older one had the time so far', ['paint', 'sew'].map(id => older.get(id).endDate), ['2026-12-10', '2026-12-15']);
  // Six days of work are too much for any one-week sprint, so they get the start of one: this one if it's Monday, and the next one if it's Wednesday already.
  same('what’s too big for a sprint begins with a whole one', [MON, '2026-12-09'].map(now => E.planFor({ start: MON, method: 'scrum', sprintWeeks: 1, sprintStart: MON, tasks: [T('build', 6)] }, now).tasks.get('build').startDate), [MON, '2026-12-14']);
  // Work that's been begun is never put off to a later sprint, even if it's too big for one.
  const site = [T('build', 6, [], on(MON)), T('show', 1, ['build'])], sprints = (tasks, now) => says({ due: '2026-12-16', method: 'scrum', sprintWeeks: 1, sprintStart: MON, tasks }, now);
  same('six days of work in one-week sprints: a day to spare before it begins, and every day while it goes on', [sprints(site.map(t => ({ ...t, status: 'todo', startedOn: null })), MON), ...['07', '08', '09', '10', '11', '12', '14'].map(d => sprints(site, `2026-12-${d}`))], Array(8).fill(['2026-12-15', 1]));
  // One-week sprints, five days each, and one person. What doesn't fit into the week any more waits for the next one. Three days and two days fill a week, so what takes a day and what
  // takes three days after it go into the second one: over on Thursday. The other way round, Friday would be lost, and then it takes a full week more.
  const weeks = tasks => E.planFor({ start: MON, method: 'scrum', sprintWeeks: 1, sprintStart: MON, tasks }, MON).finishDate;
  same('sprints: the big things first', weeks([T('call', 1), T('build', 3, ['call']), T('paint', 3), T('pack', 2)]), '2026-12-17');
  // Here the two small ones fill the first week, and each big one gets a week of its own: over on Thursday of the third week. With the big ones first, it would be Friday.
  same('sprints: or the small things first', weeks([T('kitchen', 4), T('bath', 4), T('hall', 3), T('door', 2)]), '2026-12-24');
  // One-week sprints from Wednesday, December 9, and 5¼ days of work for one person. That's more than one sprint holds, so the last thing begins with the next one. If it's
  // the big one, it could begin only two days later than that. If it's one of a day, and another of a day goes first, everything could wait for four days.
  const packs = [T('build', 3), T('call', .25), T('cook', 1), T('clean', 1)];
  same('in sprints, the plan leaves the most room it can before the big day, whatever the list’s order', [packs, [...packs].reverse()].map(tasks => says({ start: '2026-12-09', due: '2026-12-23', method: 'scrum', sprintWeeks: 1, tasks: [...tasks, T('party', 1, [], { kind: 'event', on: '2026-12-23', who: '' })] }, '2026-12-09')), Array(2).fill(['2026-12-23', 4]));
  // Weeks from Monday, and five and a half days of work: one thing has to begin in the second week. If it takes a day and a half, it could begin on that Thursday at noon at the
  // latest, three and a half days later. If it takes a day, it could begin on Friday morning. So one of those goes last.
  same('in sprints, it can be what goes last that makes the room', says({ due: '2026-12-21', method: 'scrum', sprintWeeks: 1, sprintStart: MON, tasks: [T('call', 1), T('clean', 1), T('build', 2), T('cook', 1.5), T('party', 1, [], { kind: 'event', on: '2026-12-21', who: '' })] }, MON), ['2026-12-21', 4]);
  // You measured and cut this morning: three quarters of a day. Then I began to sew, for a day. So I sand, for a day, after that, though I could have begun with it at noon.
  const begun = E.planFor({ start: MON, tasks: [T('measure', .5, [], { who: 'You', status: 'done', startedOn: MON, doneOn: MON }), T('cut', .25, ['measure'], { who: 'You', status: 'done', startedOn: MON, doneOn: MON }), T('sand', 1, ['measure']), T('sew', 1, ['cut'], on(MON))] }, MON);
  same('what somebody has begun goes first, even if something else could have begun earlier that day', ['sew', 'sand'].map(id => [begun.tasks.get(id).startDate, begun.tasks.get(id).endDate]), [[MON, '2026-12-08'], ['2026-12-08', '2026-12-09']]);
  // Two things begun on one day by one person: they get done one after the other. The days gone by count for the one that comes first.
  const both = [T('sew', 5, [], on(MON)), T('sort', 5, [], on(MON))];
  same('two things going at once take their ten days, whatever the day', ['07', '08', '09', '10', '11'].map(d => says({ due: '2026-12-22', tasks: both }, `2026-12-${d}`)), Array(5).fill(['2026-12-18', 2]));
  same('and if the first one isn’t done when it should be, the plan says so', says({ due: '2026-12-22', tasks: both }, '2026-12-14'), ['2026-12-21', 1.75]);
  // Somebody else needs one of the two, and then three days. So that one goes first, wherever it is on the list: over on Thursday, not on Friday.
  same('of two things begun on one day, the one with more behind it goes first', ['sew', 'sort'].map(id => says({ tasks: [T('sew', 1, [], on(MON)), T('sort', 1, [], on(MON)), T('pack', 3, [id], { who: 'You' })] }, MON)[0]), ['2026-12-10', '2026-12-10']);
  // “Done” without “Start.” Before noon, the rest of the day is still there for the next task. After noon it isn't, today and tomorrow. (That's what `thatDay` says, set by js/actions.js.)
  const books = more => [T('sort', 1, [], { status: 'done', startedOn: null, doneOn: MON, ...more }), T('move', 1, ['sort']), T('back', 1, ['move'])];
  same('ticked off in the morning without a start: the next one can begin today, until today is over', [MON, '2026-12-08'].map(now => says({ due: '2026-12-11', tasks: books({}) }, now)), [['2026-12-08', 3], ['2026-12-09', 2]]);
  same('ticked off after noon, that day’s work is done: the same number in the evening and the next morning', [MON, '2026-12-08'].map(now => says({ due: '2026-12-11', tasks: books({ thatDay: true }) }, now)), Array(2).fill(['2026-12-09', 2]));
  // “Make it fit” on a Sunday: five work days left before Saturday's party, six days of work, and a cake that takes until Friday.
  const sunday = [T('invite', 1, [], { priority: 'must' }), T('cook', 2, [], { priority: 'should' }), T('decorate', 3, [], { priority: 'could' }), W('cake', 6, [], { priority: 'must' }), T('party', 1, [], { kind: 'event', on: '2026-12-19', who: '' })];
  // The slides take three days, and the kickoff is tomorrow. Without them, nothing comes before the kickoff any more, and by itself the app would look at the party. But what
  // has to fit is the kickoff: leaving out the slides is enough for it, and that leaves the day before it.
  const slides = [T('slides', 3, [], { priority: 'could' }), T('kickoff', 1, ['slides'], { kind: 'event', on: '2026-12-08', who: '' }), T('build', 2, ['kickoff']), T('party', 1, ['build'], { kind: 'event', on: '2026-12-19', who: '' })];
  same('“Make it fit” never trades the big day for another one', (x => [x.goal.id, x.margin / D, E.waysToFinishSooner({ start: MON, tasks: slides }, MON).filter(w => w.kind === 'drop').map(w => [w.id, w.margin / D])])(E.makePlan({ start: MON, tasks: slides }, { now: MON })), ['kickoff', -2, [['slides', 1]]]);
  same('on a day off, too, “Make it fit” finds every change that’s enough', E.waysToFinishSooner({ start: MON, due: '2026-12-19', tasks: sunday }, '2026-12-13').map(w => [w.kind, w.id, w.margin / D]), [['drop', 'decorate', 0], ['drop', 'cook', 0], ['help', 'invite', 0]]);
}

// ---------- A big day that waits for another event ----------
{ const V = (id, on, needs = []) => T(id, 1, needs, { kind: 'event', on, who: '' }), g = (tasks, due) => E.makePlan({ start: MON, due, tasks }, { now: MON }).goal;
  same('the other event is later: short, and there’s still a date to give', (x => [x.short > 0, x.left, x.others, x.readyDate])(g([V('r', '2026-12-22'), V('e', '2026-12-18', ['r'])], '2026-12-18')), [true, 0, 1, '2026-12-22']);
  same('the other event is in time: nothing left but that one', (x => [x.short, x.left, x.others])(g([V('r', '2026-12-16'), V('e', '2026-12-18', ['r'])], '2026-12-18')), [0, 0, 1]); }

// ---------- Kanban's numbers ----------
const fl = E.flow({ tasks: [
  T('a', 1, [], { status: 'done', startedOn: '2026-12-01', doneOn: '2026-12-01' }), T('b', 1, [], { status: 'done', startedOn: '2026-12-01', doneOn: '2026-12-04' }),
  T('c', 1, [], { status: 'done', startedOn: '2026-12-14', doneOn: '2026-12-18' }), T('d', 1, ['a'], { status: 'doing', startedOn: '2026-12-19' }), T('e', 1, ['d']), T('f', 1, ['a']), T('g', 1, [], { status: 'hold' })] }, '2026-12-21');
same('work in progress, age, cycle time', [fl.wip, fl.doing[0].age, fl.finished.map(f => f.days)], [1, 3, [1, 4, 5]]);
same('typical, the 85% line, finished this week and in four weeks', [fl.typical, fl.expectation, fl.lastWeek, fl.lastFourWeeks], [4, 5, 1, 3]);
same('ready to pull: only what waits for nothing', fl.ready, ['f']);

// ---------- Words ----------
same('names in a sentence', [['A'], ['A', 'B'], ['A', 'B', 'C'], ['A', 'B', 'C', 'D']].map(x => E.quoted(x)), ['“A”', '“A” and “B”', '“A,” “B” and “C”', '“A,” “B” and 2 more']);
same('at the end of one', [['A'], ['A', 'B'], ['A', 'B', 'C', 'D']].map(x => E.quoted(x, { end: '.' })), ['“A.”', '“A” and “B.”', '“A,” “B” and 2 more.']);
same('lengths read like a person says them', [1, 2, 3, 4, 5, 6, 8, 10, 0, -4].map(E.daysText), ['¼ day', '½ day', '¾ day', '1 day', '1¼ days', '1½ days', '2 days', '2½ days', '0 days', '1 day']);

// ---------- Thousands of made-up projects ----------
// Random numbers that are the same every time ("mulberry32"). They don't repeat before four billion of them, so every made-up project is a new one.
let seed = 7; const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const pickOne = list => list[Math.floor(rnd() * list.length)];
const makeUp = (size, people) => {
  const tasks = [];
  for (let i = 0; i < size; i++) {
    const kind = rnd() < .1 ? 'wait' : rnd() < .1 ? 'milestone' : 'work';
    const needs = tasks.filter(() => rnd() < 2 / size).map(t => t.id);
    tasks.push(T(`t${i}`, pickOne([.25, .5, 1, 1, 2, 3, 5, 8]), needs, { kind, who: kind === 'work' ? pickOne(people) : '', notBefore: rnd() < .06 ? E.addDays(MON, Math.floor(rnd() * 20)) : undefined }));
  }
  const listed = tasks.slice().sort(() => rnd() - .5);
  return { start: MON, workdays: pickOne([undefined, [1, 2, 3, 4, 5, 6], [2, 4], [0, 1, 2, 3, 4, 5, 6]]), daysOff: rnd() < .3 ? [E.addDays(MON, 3), E.addDays(MON, 8)] : [], tasks: listed };
};
// A slow clock of its own, one quarter of a day at a time from the first day on: work goes on only on work days, waiting always.
const slowClock = project => { const work = [], sum = [0], isWork = n => { const iso = E.toIso(E.toNum(MON) + n); return (project.workdays || [1, 2, 3, 4, 5]).includes(new Date(`${iso}T12:00:00Z`).getUTCDay()) && !(project.daysOff || []).includes(iso); };
  const grow = m => { while (sum.length <= m) { const on = isWork(Math.floor(work.length / 4)); work.push(on); sum.push(sum.at(-1) + (on ? 1 : 0)); } };
  return {
    worked(m) { grow(m); return sum[m]; },                                                               // quarters of work before this moment
    walk(m, quarters) { while (quarters > 0) { grow(m + 1); if (work[m]) quarters--; m++; } return m; },      // when work that can go on from here is over
    begins(m) { for (;; m++) { grow(m + 1); if (work[m]) return m; } },                                    // the first moment of work from here on
    at: iso => (E.toNum(iso) - E.toNum(MON)) * 4,
  }; };
const quartersOf = t => t.kind === 'milestone' ? 0 : Math.max(1, Math.round(t.days * 4)), overFrom = (clock, t, from) => t.kind === 'wait' ? from + quartersOf(t) : clock.walk(from, quartersOf(t));
// The longest path, found by walking every path (slow, but it can't share a mistake with the engine). In quarters of work, and the last day.
const slowLongest = project => { const by = new Map(project.tasks.map(t => [t.id, t])), clock = slowClock(project);
  const end = id => { const t = by.get(id); return overFrom(clock, t, Math.max(0, t.notBefore ? clock.at(t.notBefore) : 0, ...t.needs.map(end))); };
  return clock.worked(Math.max(...project.tasks.map(t => end(t.id)))); };
// Two events on one day can follow each other: whoever gave them that day knows they fit. Unless the first one isn't ready itself.
const followsOn = (plan, t, before) => t.kind === 'event' && before.kind === 'event' && !plan.tasks.get(before.id).short && E.lastDayOf(before) === t.on;
// The latest plan the engine worked out: is it one that people could really follow, with the same finish? With sprints, also inside them.
const latePlanProblem = (project, plan, sprints = null) => {
  const at = id => plan.tasks.get(id), by = new Map(project.tasks.map(t => [t.id, t])), clock = slowClock(project), zero = E.toNum(MON) * 4;
  // When something is over, and when it begins, in the plan as it is and in the latest one. A milestone passes on what it waited for.
  const over = (id, late) => { const x = at(id), t = by.get(id); return t.kind === 'wait' ? (late ? x.lateTill : x.till) - zero : t.kind === 'milestone' ? Math.max(0, ...t.needs.map(n => over(n, late))) : t.kind === 'event' ? 0 : clock.walk(0, late ? x.lateEnd : x.end); };      // (what follows an event is checked by its steps)
  for (const t of project.tasks) { const x = at(t.id);
    if (t.kind === 'event' && x.lateStart !== x.start) return 'moves an event';
    if (t.kind === 'wait') {
      if (x.till - x.from !== quartersOf(t) || x.lateTill - x.lateFrom !== quartersOf(t) || x.lateTill - x.till !== x.float || x.float < 0) return 'moves a wait the wrong way';
      if (x.start !== clock.worked(x.from - zero) || x.end !== clock.worked(x.till - zero)) return 'puts a wait somewhere else on the line of steps';
      for (const late of [false, true]) if (t.needs.some(n => by.get(n).kind !== 'event' && over(n, late) > (late ? x.lateFrom : x.from) - zero)) return 'begins a wait before what it needs is over';
    } else if (x.lateEnd - x.lateStart !== x.steps || x.lateEnd - x.end !== x.float) return 'moves a task the wrong way';
    if (x.lateStart < x.start || x.lateEnd > plan.finish) return 'moves something the wrong way';
    if (t.kind === 'work') for (const late of [false, true]) if (t.needs.some(n => by.get(n).kind !== 'event' && over(n, late) > clock.begins(clock.walk(0, late ? x.lateStart : x.start)))) return 'begins work before what it needs is over';
    if (t.needs.some(n => at(n).lateEnd > x.lateStart && !followsOn(plan, t, by.get(n)))) return 'breaks a link';
    if (sprints && t.kind === 'work') { const inOne = (a, b) => sprints.some(s => a >= s.begin && b <= s.end);
      if (inOne(x.start, x.end) && !inOne(x.lateStart, x.lateEnd)) return 'runs past the end of a sprint'; } }
  for (const who of new Set(project.tasks.filter(t => t.kind === 'work' && t.who).map(t => t.who))) {
    const spans = project.tasks.filter(t => t.kind === 'work' && t.who === who).map(t => at(t.id)).sort((a, b) => a.lateStart - b.lateStart);
    if (spans.some((x, k) => k && x.lateStart < spans[k - 1].lateEnd)) return 'puts somebody in two places'; }
  return null;
};
// The same project with one or two things on a set day, on any day of the week. Often one of them is on the due date.
const withEvents = project => {
  const tasks = project.tasks.map(t => ({ ...t })), n = rnd() < .5 ? 1 : 2;
  for (let i = 0; i < n; i++) {
    const on = E.addDays(MON, Math.floor(rnd() * 45)), before = tasks.filter(() => rnd() < .3).map(t => t.id), id = `e${i}`;
    tasks.push(T(id, pickOne([.5, 1, 1, 3]), before, { kind: 'event', on, who: '' }));
    for (const t of tasks) if (t.id !== id && rnd() < .15 && !E.wouldLoop(tasks, t.id, id)) t.needs = [...t.needs, id];
  }
  const days = tasks.filter(t => t.on).map(t => t.on);
  return { ...project, tasks, due: rnd() < .6 ? pickOne(days) : rnd() < .5 ? null : E.addDays(MON, 10 + Math.floor(rnd() * 60)) };
};
const bad = {}; const note = (what, project) => { bad[what] = (bad[what] || 0) + 1; if (bad[what] === 1) console.log(what, JSON.stringify(project)); };
const seen = new Set(), different = project => seen.add(JSON.stringify(project));
const RUNS = 4000; let floats = 0, replans = 0;
for (let k = 0; k < RUNS; k++) {
  const project = makeUp(2 + Math.floor(rnd() * 14), pickOne([['Me'], ['Me', 'You'], ['Me', 'You', ''], ['A', 'B', 'C', 'D']]));
  different(project);
  const plan = E.makePlan(project, { now: MON }), at = id => plan.tasks.get(id);
  if (plan.order.length !== project.tasks.length) note('every task is planned', project);
  for (const t of project.tasks) {
    if (t.needs.some(n => at(n).end > at(t.id).start)) note('nothing starts before what it needs', project);
    if (t.notBefore && at(t.id).startDate < t.notBefore && t.kind !== 'milestone') note('"not before" is kept', project);
    if (t.kind === 'work' && !plan.cal.isWork(at(t.id).endDate)) note('no work ends on a day off', project);
    if (at(t.id).float < 0 || at(t.id).textbook.float < 0) note('float is never below zero without a due date', project);
  }
  for (const who of new Set(project.tasks.filter(t => t.kind === 'work' && t.who).map(t => t.who))) {
    const spans = project.tasks.filter(t => t.kind === 'work' && t.who === who).map(t => at(t.id)).sort((a, b) => a.start - b.start);
    if (spans.some((s, i) => i && s.start < spans[i - 1].end)) note('nobody has two tasks at once', project);
  }
  if (plan.shortest !== slowLongest(project)) note('the textbook critical path is the longest path', project);
  if (plan.finish < plan.shortest) note('the real plan is never shorter than the longest path', project);
  if (!plan.order.some(id => at(id).critical)) note('something is always critical', project);
  for (const id of plan.order) if (at(id).critical && at(id).end < plan.finish && !at(id).holds.length) note('a critical task always holds something up', project);
  if (latePlanProblem(project, plan)) note('every task can wait as long as its float, all at once, and the finish holds', project);
  // Hold one task back as long as the app says it can wait, then plan again: the finish should stay.
  for (const id of plan.order.slice(0, 3)) { const x = at(id), day = x.lateFrom ? E.toIso(Math.floor(x.lateFrom / D)) : plan.cal.dateOf(Math.floor(x.lateStart / D));
    if (!x.steps || !x.lateFrom && x.lateStart < D || day <= x.startDate) continue;
    floats++;
    const again = E.makePlan({ ...project, tasks: project.tasks.map(t => t.id === id ? { ...t, notBefore: day } : t) }, { now: MON });
    if (again.finish > plan.finish || again.finishDate > plan.finishDate) replans++; }
  const alone = project.tasks.every(t => t.kind === 'work' && t.who === 'Me' && !t.notBefore);
  if (alone && plan.finish !== plan.workSteps) note('one person, nothing to wait for: the finish is the sum', project);

  // Sprints
  const weeks = 1 + (k % 4), sp = E.sprintPlan(project, { now: MON, weeks });
  const seen = sp.sprints.flatMap(s => s.items);
  if (seen.length !== project.tasks.length || new Set(seen).size !== seen.length) note('every task is in exactly one sprint', project);
  for (const s of sp.sprints) for (const id of s.items) { const x = sp.plan.tasks.get(id);
    if (x.end > s.end && !sp.tooBig.includes(id) && !x.wait) note('no work runs past its sprint unless it is too big for one', project);
    if (x.steps && !x.wait && s.capacity <= 0) note('no work in a sprint without work days', project);
    if (x.startDate > s.endDate || s.n > 0 && x.startDate < s.startDate) note('everything is in the sprint its first day falls in', project); }
  for (const t of project.tasks) if (t.needs.some(n => sp.plan.tasks.get(n).end > sp.plan.tasks.get(t.id).start)) note('sprints keep the order too', project);
  if (sp.sprints.some((s, i) => i && E.addDays(sp.sprints[i - 1].endDate, 1) !== s.startDate)) note('sprints follow one another without a gap', project);
  if (latePlanProblem(project, sp.plan, sp.sprints)) note('in sprints too, every task can wait as long as its float, all at once', project);

  if (k % 2) { const due = E.addDays(MON, k % 60), dated = E.makePlan({ ...project, due }, { now: MON }); if (dated.margin < 0 !== dated.finishDate > due) note('late exactly when it ends after the due date', project); }

  // What if
  if (k % 4 === 0) for (const way of E.waysToFinishSooner(project, MON, 9)) {
    const again = E.makePlan({ ...project, ...way.change }, { now: MON });
    if (again.finishDate !== null && again.finishDate !== way.finishDate || way.finishDate >= plan.finishDate) note('each way to finish sooner gives the date it promises', project);
  }
}
// “Make it fit” only tries what looks promising, by an estimate. Trying every single change must not find anything better, or anything it left out, and the estimate must
// never promise less than a change really gives.
let tooCareful = 0, all_ = 0;
const everyChange = (project, plan, now) => {
  const g = plan.goal, all = project.tasks, by = new Map(all.map(t => [t.id, t])), out = { drop: [], help: [], overlap: [] }, swap = (id, patch) => all.map(t => t.id === id ? { ...t, ...patch } : t);
  const counts = id => !g?.after.has(id), byWorth = (a, b) => a[0] - b[0] || (a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0);
  const tryIt = (kind, rank, tasks, hint) => { all_++; const p = E.planFor({ ...project, tasks }, now, g?.id), date = p.finishDate || plan.from; if (g ? p.margin <= plan.margin : date >= plan.finishDate) return;
    out[kind].push([rank, g ? -p.margin : date]); if (E.atBest(plan, hint) > (g ? -p.margin : E.toNum(date))) tooCareful++; };
  for (const id of plan.order) { const t = by.get(id); if (t.kind === 'milestone' || t.kind === 'event' || !counts(id)) continue;
    if (t.priority !== 'must') tryIt('drop', t.priority === 'could' ? 0 : 1, E.withoutTask(all, id), { without: id });
    if (t.kind !== 'work') continue;
    if (t.who) tryIt('help', 2, swap(id, { who: E.HELPER }), { helped: id });
    for (const n of t.needs) if (by.get(n).kind === 'work' && counts(n)) tryIt('overlap', 2, all.map(x => x.id === id ? { ...x, needs: x.needs.filter(y => y !== n) } : x.needs.includes(id) ? { ...x, needs: [...new Set([...x.needs, n])] } : x), { cut: [id, n] }); }
  return Object.entries(out).map(([kind, list]) => [kind, list.sort(byWorth).slice(0, kind === 'drop' ? 2 : 1).map(x => String(x[1])).sort()]);
};
// Every plan it works out looks once at the day the project starts, so that's how they're counted.
let worked = 0;
const quickIsBest = (project, now) => { const plan = E.planFor(project, now), g = plan.goal, ways = E.waysToFinishSooner({ ...project, get start() { worked++; return project.start; } }, now, 9);
  return JSON.stringify(everyChange(project, plan, now)) === JSON.stringify(['drop', 'help', 'overlap'].map(kind => [kind, ways.filter(w => w.kind === kind).map(w => String(g ? -w.margin : w.finishDate)).sort()])); };

// Three people, one after the other. Without what's in the middle, the last one still waits for the first, so the estimate is the real thing: seven days of work, or what they leave before the party.
same('the estimate: what was behind a task that’s left out waits for what was before it', [{}, { due: '2026-12-23' }].map(more => {
  const line = [T('plan', 3), T('order', 2, ['plan'], { who: 'You', priority: 'could' }), T('build', 4, ['order'], { who: 'Sam' }), ...(more.due ? [T('party', 1, ['build'], { kind: 'event', on: more.due, who: '' })] : [])], project = { start: MON, ...more, tasks: line };
  const best = E.atBest(E.planFor(project, MON), { without: 'order' }); return more.due ? -best / D : E.toIso(best); }), ['2026-12-15', 5]);

// Three where it's close. A wait has a day of its own, but the work before it runs past that day, because one person does it all. A milestone comes behind such a wait. And
// it's evening: I've done my day's work, and somebody else could still do the rest today.
{ const four = { workdays: [1, 2, 3, 4], daysOff: [] }, W = (id, days, needs, more = {}) => T(id, days, needs, { kind: 'wait', who: '', ...more }), M = (id, needs, more = {}) => T(id, 0, needs, { kind: 'milestone', who: '', ...more }), party = on => T('party', 1, [], { kind: 'event', on, who: '' }), from = day => ({ notBefore: `2026-12-${day}` }), could = { priority: 'could' };
  const close = [[{ ...four, start: '2026-12-10', due: '2026-12-22', tasks: [T('sand', .25, [], from(13)), T('paint', 4, [], from(13)), W('dry', .25, ['paint', 'sand'], from(19)), M('keys', [], from(18)), W('air', 1, ['dry', 'keys'], could), party('2026-12-22')] }, '2026-12-10'],
    [{ ...four, start: '2026-12-08', due: '2026-12-20', tasks: [T('order', 1, [], { ...from(12), ...could }), W('delivery', 4, ['order'], could), M('all there', ['delivery']), party('2026-12-20')] }, '2026-12-08'],
    [{ start: MON, due: MON, tasks: [T('write', 1, [], { status: 'done', startedOn: MON, doneOn: MON }), T('print', 1, [])] }, MON]];
  same('“Make it fit” finds every change that helps where it’s close, too', close.map(([p, now]) => quickIsBest(p, now)), [true, true, true]); }

// The same rules, and a few more, with events in the plan.
let tries_ = 0, goals = 0, shorts = 0, idles = 0, missed = 0, sprintIdles = 0, sprintMissed = 0;
for (let k = 0; k < 2000; k++) {
  const project = withEvents(makeUp(2 + Math.floor(rnd() * 10), pickOne([['Me'], ['Me', 'You'], ['A', 'B', 'C', 'D']]))), plan = E.makePlan(project, { now: MON }), at = id => plan.tasks.get(id), g = plan.goal, by = new Map(project.tasks.map(t => [t.id, t])); different(project);
  for (const t of project.tasks) { const x = at(t.id);
    if (t.needs.some(n => at(n).end > x.start && !(followsOn(plan, t, by.get(n)) && at(n).start <= x.start))) note('events: nothing starts before what it needs', project);
    if (t.kind === 'event' && (x.startDate !== t.on || x.endDate !== E.lastDayOf(t))) note('events: always shown on their own day', project);
    if (t.kind === 'event' && !x.short && t.needs.some(n => at(n).endDate > t.on && at(n).steps)) note('events: "ready" means the work is done by then', project);
    if (t.kind === 'event' && x.short && !t.needs.some(n => at(n).endDate >= t.on || at(n).short) && !g) note('events: "not ready" means something ends too late', project);      // an event that can't be ready itself holds up the next one
    if (t.kind === 'event' && x.textbook.float) note('events: no room to move by the textbook either', project);
    if (t.kind === 'milestone' && t.needs.some(n => at(n).endDate > x.endDate)) note('events: no milestone is dated before what it waited for', project); }
  if (latePlanProblem(project, plan)) note('events: every task can wait as long as its float, all at once', project);
  if (project.tasks.some(t => at(t.id).endDate > plan.finishDate && !at(t.id).short) && !project.tasks.some(t => at(t.id).short)) note('events: the plan ends with its last day', project);
  if (project.due && !g && plan.margin < 0 !== plan.finishDate > project.due) note('events: late exactly when it ends after the due date', project);
  if (k % 4 === 1) { const some = { ...project, tasks: project.tasks.map((t, i) => ({ ...t, priority: t.kind === 'milestone' || t.kind === 'event' ? 'must' : ['must', 'should', 'could', 'must'][(i + k) % 4] })) }; if (plan.margin !== null || !project.due) tries_++, quickIsBest(some, E.addDays(MON, k % 7)) || note('events: the quick search is as good as trying everything', { now: E.addDays(MON, k % 7), ...some }); }
  if (g) { goals++; const e = project.tasks.find(t => t.id === g.id), rest = project.tasks.filter(t => t.id !== g.id && !g.after.has(t.id));
    if (project.due && !(e.on <= project.due && E.lastDayOf(e) >= project.due)) note('events: the big day is the due date', project);
    if (g.short) shorts++;
    if (g.short ? plan.margin !== -g.short : plan.margin < 0) note('events: short and to spare never mix', project);
    if (!g.short && !rest.some(t => t.kind === 'event') && rest.some(t => at(t.id).lateStart < plan.margin)) note('events: everybody can stand still for as long as it says and still be ready', project);
    // Do nothing for that long, then plan again: it should still be ready, whatever happened to the events on the way there.
    if (!g.short && plan.margin >= D) { idles++; const again = E.makePlan(project, { now: plan.cal.dateOf(Math.floor(plan.margin / D)) }); if (again.goal?.short) missed++; }
    if (!g.short && rest.some(t => at(t.id).end > g.start && !followsOn(plan, e, t))) note('events: ready means everything before it is done, linked or not', project);
    if (g.short && at(g.id).start !== Math.max(g.start, ...rest.filter(t => !followsOn(plan, e, t)).map(t => at(t.id).end))) note('events: the shortfall is how far the work runs past the day', project); }
  const sp = E.sprintPlan(project, { now: MON, weeks: 1 + (k % 4) }), seen = sp.sprints.flatMap(x => x.items);
  if (seen.length !== project.tasks.length || new Set(seen).size !== seen.length) note('events: every task is in exactly one sprint', project);
  if (sp.sprints.some(s => s.items.some(id => { const on = sp.plan.tasks.get(id).startDate; return on > s.endDate || s.n > 0 && on < s.startDate; }))) note('events: everything is in the sprint its first day falls in', project);
  if (latePlanProblem(project, sp.plan)) note('events: in sprints too, every task can wait as long as its float, all at once', project);
  if (sp.plan.goal && !sp.plan.goal.short && sp.plan.margin >= D) { sprintIdles++; const again = E.makePlan({ ...project, sprintStart: MON }, { now: sp.plan.cal.dateOf(Math.floor(sp.plan.margin / D)), sprintWeeks: 1 + (k % 4) }); if (again.goal?.short) sprintMissed++; }
  if (project.tasks.some(t => t.kind === 'event' && sp.plan.tasks.get(t.id).startDate !== t.on)) note('events: sprints leave them on their day', project);
  for (const t of project.tasks) if (t.kind === 'event') { const x = sp.plan.tasks.get(t.id), h = sp.plan.goal, first = (h?.id === t.id ? project.tasks.filter(o => o.id !== t.id && !h.after.has(o.id)).map(o => o.id) : t.needs).filter(n => !followsOn(sp.plan, t, by.get(n))).map(n => sp.plan.tasks.get(n).end);
    if (x.start !== Math.max(sp.plan.cal.indexOf(t.on) * D, ...first)) note('events: in sprints, only unfinished work makes one "not ready"', project); }
  if (k % 4 === 0) for (const way of E.waysToFinishSooner(project, MON, 9)) { const again = E.makePlan({ ...project, ...way.change }, { now: MON, goal: g?.id });
    if (g ? !(again.margin > plan.margin) || again.margin !== way.margin : !(again.finishDate < plan.finishDate) || again.finishDate !== way.finishDate) note('events: each way out helps as much as it says', project); }
}
// Some of it done, some going, some on hold: the plan has to be the one you'd get if what's on hold weren't on the list.
let onHolds = 0, stuck = 0;
for (let k = 0; k < 1500; k++) {
  const made = makeUp(3 + Math.floor(rnd() * 12), pickOne([['Me'], ['Me', 'You'], ['A', 'B', 'C', 'D']])), some = rnd() < .5 ? withEvents(made) : made;
  const project = { ...some, tasks: some.tasks.map(t => { const r_ = rnd(); return r_ < .15 ? { ...t, status: 'done', startedOn: MON, doneOn: MON } : r_ < .25 && t.kind !== 'event' && t.kind !== 'milestone' ? { ...t, status: 'doing', startedOn: MON } : r_ < .4 && !t.on ? { ...t, status: 'hold' } : t; }) };
  const by = new Map(project.tasks.map(t => [t.id, t])), plan = E.makePlan(project, { now: MON }), at = id => plan.tasks.get(id), held = project.tasks.filter(t => at(t.id).hold); if (held.length) onHolds++; stuck += held.filter(t => t.status !== 'hold').length;
  different(project);
  const leads = (id, to) => id === to || by.get(id).needs.some(n => leads(n, to));
  if (plan.held !== held.length || plan.order.length + held.length + project.tasks.filter(t => t.status === 'done').length !== project.tasks.length) note('hold: every task is done, planned, or on hold', project);
  if (held.some(t => by.get(at(t.id).by).status !== 'hold' || !leads(t.id, at(t.id).by) || t.on || t.status === 'doing')) note('hold: whatever is on hold has a reason', project);
  if (plan.order.some(id => by.get(id).status === 'todo' && !by.get(id).on && by.get(id).needs.some(n => at(n).hold))) note('hold: nothing in the plan waits for something on hold', project);
  const past = ids => ids.flatMap(n => at(n).hold ? past(by.get(n).needs) : [n]), without = { ...project, tasks: project.tasks.filter(t => !at(t.id).hold).map(t => ({ ...t, needs: past(t.needs) })) }, again = E.makePlan(without, { now: MON, goal: plan.goal?.id });          // an event behind something on hold is more than a kickoff, so it's told which one is the big day
  if (plan.order.length && (again.finishDate !== plan.finishDate || again.margin !== plan.margin || plan.order.some(id => again.tasks.get(id).start !== at(id).start))) note('hold: the same plan as without what’s on hold', project);
  const f = E.flow(project, MON); if (f.ready.some(id => at(id).hold || by.get(id).needs.some(n => by.get(n).status !== 'done'))) note('hold: the board never offers something that has to wait', project);
  const sp = E.sprintPlan(project, { now: MON, weeks: 1 }); if (sp.sprints.flatMap(s => s.items).length !== plan.order.length) note('hold: sprints leave it out, too', project);
}
// The paint was finished today, and now it dries for two days. (A second coat would come before that, but it's on hold, so it doesn't count.) It has to be dry on Sunday evening.
// So the paint could have been finished on Friday evening: four work days later. If somebody had to begin the drying, it would be only three, because nobody works on Saturday.
{ const paint = T('paint', 1, [], { status: 'done', startedOn: MON, doneOn: MON }), coat = T('coat', 1, ['paint'], { status: 'hold' }), dry = needs => T('dry', 2, needs, { kind: 'wait', who: '', status: 'doing', startedOn: MON }), open = T('open', 1, [], { kind: 'event', on: '2026-12-14', who: '' });
  same('a wait that’s going looks past what’s on hold', [[paint, coat, dry(['coat']), open], [paint, dry(['paint']), open]].map(tasks => E.makePlan({ start: MON, due: '2026-12-14', tasks }, { now: MON }).margin / D), [4, 4]); }
ok('nearly every made-up project is a different one', seen.size > .97 * (RUNS + 2000 + 1500), `${seen.size} different ones`);
ok('there was enough on hold to mean something', onHolds > 500 && stuck > 500, `${onHolds} projects, ${stuck} tasks behind it`);
for (const what of ['every task is done, planned, or on hold', 'whatever is on hold has a reason', 'nothing in the plan waits for something on hold', 'the same plan as without what’s on hold', 'the board never offers something that has to wait', 'sprints leave it out, too']) ok(`1500 projects with work on hold: ${what}`, !bad[`hold: ${what}`], `${bad[`hold: ${what}`]} times`);

// ---------- A plan that somebody follows ----------
// Everything begins and ends on the day the plan says, with quarter and half days in it, and the plan is asked again every morning and after every tap. Then the
// finish has no reason to move, and the days to spare never shrink. (They can grow: once a wait has begun, nobody can begin it too late.) Only while the plan waits
// for a day that somebody set, by a task's own day or an event, does a night cost something: the work day that went by, never more.
//   alone: everybody has one task. one: one person has all of them. shared: two people have. set: with days that somebody set.
// Some begin two or three things on the first day, though the plan has them one after the other, and work on them in the plan's order from then on. Some work in sprints.
// With two people, a better order can turn up during the day: one of them has finished something, and now the other could go on with something else. If they stay with the
// order of the morning, the number is the one of the morning again, by the next morning at the latest, and never less.
// And if one person had two things going, nobody knows which one was done first. Then there can be a quarter of a day more to spare than before, but not less.
// Some tick a wait off on the next work day instead of on a Sunday. (In whole days, and with work after it: something that could go on the same day, or another wait,
// would begin late.)
let looks = 0, mondays = 0, grew = 0, pairs_ = 0, nights = 0; const followed = { alone: 0, one: 0, shared: 0, set: 0 }, WEEKS = [[1, 2, 3, 4, 5], [1, 2, 3, 4, 5], [1, 2, 3, 4], [2, 3, 4, 5, 6], [0, 1, 2, 3, 4, 5, 6]];
for (let k = 0; k < 2000; k++) {
  const how = pickOne(['alone', 'alone', 'one', 'shared', 'set']), workdays = pickOne(WEEKS), daysOff = rnd() < .7 ? [] : [E.addDays(MON, 4 + Math.floor(rnd() * 10))], start = E.addDays(MON, Math.floor(rnd() * 5)), tasks = [], slow = how === 'alone' && k % 2, isWork = d => workdays.includes(E.weekday(d)) && !daysOff.includes(d); followed[how]++;
  for (let i = 0, size = 2 + Math.floor(rnd() * 6); i < size; i++) { const kind = pickOne(['work', 'work', 'work', 'wait', 'wait', 'milestone', ...(how === 'set' ? ['event'] : [])]);
    tasks.push(T(`t${i}`, kind === 'milestone' ? 0 : pickOne(slow ? [1, 2, 3, 4, 5] : kind === 'event' ? [.5, 1, 2] : kind === 'wait' ? [.5, 1, 2, 3, 4, 5, 7] : [.25, .25, .5, .5, .75, 1, 1, 1.5, 2, 3]), kind === 'event' ? [] : tasks.filter(() => rnd() < 1.2 / size).map(t => t.id), { kind, who: kind !== 'work' ? '' : how === 'one' ? 'Me' : how === 'shared' ? pickOne(['Me', 'You']) : `P${i}`, ...(kind === 'event' ? { on: E.addDays(start, 1 + Math.floor(rnd() * 9)) } : { notBefore: how === 'set' && rnd() < .25 ? E.addDays(start, Math.floor(rnd() * 9)) : null }) })); }
  const is = (id, kind) => tasks.find(t => t.id === id).kind === kind, late = slow && !tasks.some(t => t.kind !== 'work' && t.needs.some(n => is(n, 'wait'))) && tasks.every(t => t.kind !== 'wait' || tasks.some(x => x.needs.includes(t.id)));
  let p = { start, workdays, daysOff, tasks, ...(rnd() < .25 && { method: 'scrum', sprintWeeks: 1 + k % 2, sprintStart: start }) }, day = start, ok_ = true; p.due = E.addDays(E.planFor(p, start).finishDate, Math.floor(rnd() * 9)); if (k % 3) p.tasks = [...tasks, T('party', 1, [], { kind: 'event', on: p.due, who: '' })];
  const plan = () => E.planFor(p, day), status = id => p.tasks.find(t => t.id === id).status, ready = t => t.needs.every(n => status(n) === 'done');
  const twice = ['one', 'shared'].includes(how) && isWork(start) && rnd() < .5 ? p.tasks.filter((t, i, all) => t.kind === 'work' && ready(t) && t.who === all.find(x => x.kind === 'work' && ready(x)).who).slice(0, 3) : [];
  if (twice.length > 1) { pairs_++; p.tasks = p.tasks.map(t => twice.includes(t) || t.kind === 'wait' && ready(t) ? { ...t, status: 'doing', startedOn: start } : t); }
  const was = plan(); let spare = was.margin, morning = spare;
  const look = night => { looks++; const n = plan(); if (n.allDone || was.goal && !n.goal?.left) return true; const sooner = how === 'shared' && n.finishDate < was.finishDate;      // with a list of their own for two people, a better order can turn up on the way
    if (n.finishDate !== was.finishDate && !sooner) ok_ = false; else if (!sooner && n.margin < (how === 'shared' ? morning : spare) - (night && how === 'set' ? D : 0)) ok_ = false; else if (!was.goal && how !== 'shared' && twice.length < 2 && n.margin !== spare) ok_ = false; grew += n.margin > spare; if (night && n.margin < spare) nights++; spare = n.margin; if (night) morning = spare; return ok_; };
  const put = (t, more) => { p = { ...p, tasks: p.tasks.map(x => x.id === t.id ? { ...x, ...more } : x) }; if (more.status === 'done') p = E.settle(p, day, t.id).p; return look(); };
  const reach = () => { for (let t; ok_ && (t = p.tasks.find(t => t.kind === 'milestone' && t.status === 'todo' && ready(t) && plan().tasks.get(t.id).endDate <= day));) put(t, { status: 'done', startedOn: day, doneOn: day }); };
  for (let i = 0; i < 90 && ok_ && p.tasks.some(t => t.status !== 'done' && t.kind !== 'event') && !(was.goal && day >= p.due); i++, day = E.addDays(day, 1)) {
    if (!look(isWork(E.addDays(day, -1)))) break;
    if (late && isWork(day)) for (let t; ok_ && (t = p.tasks.find(t => t.kind === 'wait' && t.status === 'doing' && plan().tasks.get(t.id).isUp));) { mondays += E.weekday(day) === 1; put(t, { status: 'done', doneOn: day }); }
    reach();
    // The order of the day is the one the plan had that morning.
    const today = plan(), done = new Set(), over = t => t.kind === 'event' ? t.id !== 'party' && E.lastDayOf(t) <= day : ready(t) && (t.status === 'doing' || today.tasks.get(t.id).startDate === day);
    for (let t; ok_ && (t = today.order.map(id => p.tasks.find(t => t.id === id)).find(t => t.kind !== 'milestone' && t.status !== 'done' && !done.has(t.id) && over(t)));) {
      done.add(t.id); if (t.status === 'todo' && t.kind !== 'event' && !put(t, { status: 'doing', startedOn: day })) break;
      if (today.tasks.get(t.id).endDate <= day && !(late && t.kind === 'wait') && put(t, { status: 'done', doneOn: day })) reach(); }
  }
  if (!ok_) note(`followed: ${how}`, { ...p, tasks });
}
for (const [how, what] of [['alone', 'every morning and after every tap, the finish stays where it is, and the days to spare never shrink'], ['one', 'nor if one person does it all, even with two or three things going at once'], ['shared', 'nor with two people for all of the work'], ['set', 'nor with days somebody set, except for a day overnight']]) ok(`plans followed exactly: ${what}`, !bad[`followed: ${how}`] && followed[how] > 300 && looks > 15000, `${bad[`followed: ${how}`]} of ${followed[how]} plans, ${looks} looks`);
ok('enough of them began several things at once, or had to wait for a day', pairs_ > 80 && nights > 300, `${pairs_} and ${nights}`);
// One task after the other, in whole days, some of them behind a day that somebody set. A day that one of them uses costs nothing. A work day on which they only wait costs one day.
let idleDays = 0, usedDays = 0;
for (let k = 0; k < 400; k++) {
  const workdays = pickOne(WEEKS), daysOff = rnd() < .7 ? [] : [E.addDays(MON, 4 + Math.floor(rnd() * 10))], tasks = [];
  for (let i = 0, size = 2 + Math.floor(rnd() * 4); i < size; i++) { const kind = pickOne(['work', 'work', 'wait', 'event']), over = i ? E.planFor({ start: MON, workdays, daysOff, tasks }, MON).finishDate : MON, set = kind === 'event' || rnd() < .4 ? E.addDays(over, 1 + Math.floor(rnd() * 6)) : null; tasks.push(T(`t${i}`, 1 + Math.floor(rnd() * 3), i ? [`t${i - 1}`] : [], { kind, who: kind === 'work' ? 'Me' : '', ...(kind === 'event' ? { on: set } : { notBefore: set }) })); }
  const due = E.addDays(E.planFor({ start: MON, workdays, daysOff, tasks }, MON).finishDate, 1 + Math.floor(rnd() * 9)), p = { start: MON, due, workdays, daysOff, tasks: [...tasks, T('party', 1, [], { kind: 'event', on: due, who: '' })] }, first = E.planFor(p, MON), at = id => first.tasks.get(id);
  let now = p; const put = (t, day, more) => { now = { ...now, tasks: now.tasks.map(x => x.id === t.id ? { ...x, ...more } : x) }; if (more.status === 'done') now = E.settle(now, day, t.id).p; };
  for (let day = MON, was = first.margin, last = tasks.map(t => at(t.id).endDate).sort().at(-1); day < last; day = E.addDays(day, 1)) {
    for (const t of tasks) { if (at(t.id).startDate === day && t.kind !== 'event' && now.tasks.find(x => x.id === t.id).status === 'todo') put(t, day, { status: 'doing', startedOn: day }); if (at(t.id).endDate === day) put(t, day, { status: 'done', doneOn: day }); }
    const { margin: is, goal } = E.planFor(now, E.addDays(day, 1)), used = tasks.some(t => at(t.id).startDate <= day && at(t.id).endDate >= day), works = workdays.includes(E.weekday(day)) && !daysOff.includes(day); if (!goal.left) break; if (used) usedDays++; else if (works) idleDays++;      // with nothing left but events, there's no number
    if (used || !works ? is < was : is !== Math.max(0, was - D)) { note(`chain: ${used ? 'a day that’s used costs nothing' : 'a day that only waits costs a day'}`, p); break; } was = is; }
}
for (const what of ['a day that’s used costs nothing', 'a day that only waits costs a day']) ok(`one task after the other before a big day: ${what}`, !bad[`chain: ${what}`] && usedDays > 1500 && idleDays > 300, `${bad[`chain: ${what}`]} times, ${usedDays} days used, ${idleDays} days of waiting`);
// Work often takes longer than planned. One person, whole days, and whatever is finished is ticked off that evening: on the day it's finished the finish stays where it was
// in the morning, and it's still there the next morning. (While something runs late, it does move. That's the truth.)
let ticks = 0, tardy = 0;
for (let k = 0; k < 500; k++) {
  const tasks = []; for (let i = 0, size = 2 + Math.floor(rnd() * 5); i < size; i++) { const wait = rnd() < .2; tasks.push(T(`t${i}`, 1 + Math.floor(rnd() * 3), tasks.filter(() => rnd() < .3).map(t => t.id), wait ? { kind: 'wait', who: '' } : {})); }
  const extra = new Map(tasks.map(t => [t.id, t.kind === 'work' && rnd() < .4 ? 1 + Math.floor(rnd() * 2) : 0])); let p = { start: MON, tasks }, day = MON, last = null, ok_ = true;
  const finish = () => E.makePlan(p, { now: day }).finishDate, put = (id, more) => { p = { ...p, tasks: p.tasks.map(x => x.id === id ? { ...x, ...more } : x) }; if (more.status === 'done') p = E.settle(p, day, id).p; }, ready = t => t.needs.every(n => p.tasks.find(x => x.id === n).status === 'done');
  for (let i = 0; i < 90 && ok_ && p.tasks.some(t => t.status !== 'done'); i++, day = E.addDays(day, 1)) {
    const morning = finish(); if (last && morning !== last) ok_ = false; last = null;
    for (const t of p.tasks.filter(t => t.kind === 'wait')) { if (t.status === 'todo' && ready(t)) put(t.id, { status: 'doing', startedOn: day }); const a = E.makePlan(p, { now: day }).tasks.get(t.id); if (t.status !== 'done' && p.tasks.find(x => x.id === t.id).status === 'doing' && a.endDate <= day) put(t.id, { status: 'done', doneOn: day }); }
    const plan = E.makePlan(p, { now: day }), mine = plan.order.map(id => p.tasks.find(t => t.id === id)).filter(t => t.kind === 'work' && t.status !== 'done' && ready(t)), t = mine.find(t => t.status === 'doing') || mine.find(t => plan.tasks.get(t.id).startDate === day); if (!t || [0, 6].includes(E.weekday(day))) continue;
    if (t.status === 'todo') put(t.id, { status: 'doing', startedOn: day }); if (plan.tasks.get(t.id).endDate > day) continue;
    if (extra.get(t.id)) { extra.set(t.id, extra.get(t.id) - 1); tardy++; continue; }
    const before = finish(); put(t.id, { status: 'done', doneOn: day }); ticks++; if (p.tasks.every(t => t.status === 'done')) break; last = finish(); if (last !== before) ok_ = false;
  }
  if (!ok_) note('late', { ...p, tasks });
}
ok('work that runs late: ticking it off never moves the finish, that evening or the next morning', !bad.late && ticks > 1000 && tardy > 400, `${bad.late} of 500 plans, ${ticks} finished, ${tardy} days late`);
ok('and some of their waits were ticked off on a Monday, though they were over on Sunday', mondays > 5, String(mondays));

// ---------- The order stays ----------
// Once somebody works on a plan, it remembers its order (state.js), so tasks trade places only when another order is better.
{ const plan = (order, more = {}) => E.planFor({ start: MON, due: null, order, tasks: [T('a', 1), T('b', 1), T('c', 1)], ...more }, MON);
  same('on a tie, the order the plan had last wins, and then the list’s own', [plan().order, plan(['c', 'a', 'b']).order, plan([]).order], [['a', 'b', 'c'], ['c', 'a', 'b'], ['a', 'b', 'c']]);
  same('a better one wins over it: the paint goes first, because it has to dry', plan(['c', 'a', 'b'], { tasks: [T('a', 1), T('b', 1), T('c', 1), T('dry', 3, ['b'], { kind: 'wait', who: '' })] }).order, ['b', 'dry', 'c', 'a']);
  // The floor goes first, because it has to dry. Then the wall and the lamp, in either order: once the floor is sanded, they stay as they were.
  const room = done => [T('lamp', 1), T('wall', 2), T('floor', 2, [], done && { status: 'done', startedOn: MON, doneOn: '2026-12-08' }), T('dry', 2, ['floor'], { kind: 'wait', who: '', ...(done && { status: 'doing', startedOn: '2026-12-08' }) })];
  const one = E.planFor({ start: MON, tasks: room() }, MON), two = E.planFor({ start: MON, order: one.order, tasks: room(true) }, '2026-12-08');
  same('what’s left stays in its order when something is ticked off', [one.order, two.order], [['floor', 'dry', 'wall', 'lamp'], ['dry', 'wall', 'lamp']]);
  same('a milestone is listed right behind the work it’s reached with, before what begins then', plan(undefined, { tasks: [T('dig', 1), T('fill', 1, ['dig']), T('dry', 2, ['dig'], { kind: 'wait', who: '' }), T('dug', 0, ['dig'], { kind: 'milestone', who: '' })] }).order, ['dig', 'dug', 'dry', 'fill']);
  same('what’s new comes last, and one that’s gone does no harm', plan(['c', 'gone', 'a']).order, ['c', 'a', 'b']);
  // “Make it fit” tries a change the way the app would make it, so it goes on from the order the plan has.
  const order = ['t2', 't0', 't3', 't1', 't4', 'party'], tasks = [T('t0', 2), T('t1', 2), T('t2', 3, [], { status: 'doing', startedOn: MON }), T('t3', 3), T('t4', 1), T('party', 1, [], { kind: 'event', on: '2026-12-22', who: '' })], fit = { method: 'scrum', sprintWeeks: 1, due: '2026-12-22' };
  const without = tasks.filter(t => t.id !== 't2'), could = tasks.map(t => ({ ...t, priority: 'could' })), way = E.waysToFinishSooner({ start: MON, order, tasks: could, ...fit }, MON).find(w => w.id === 't2');
  same('what “Make it fit” says is what somebody gets', [way.kind, way.margin / D, plan(order, { ...fit, tasks: without }).margin / D], ['drop', 3, 3]); }

// Somebody follows a plan, morning and evening, and the app hands on the order each time. Nothing trades places unless the plan gets better, and in sprints before a
// big day, where the app can't try every order, the days to spare never go down.
{ const count = { plans: 0, looks: 0, swaps: 0, fewer: 0, later: 0 }, rows = (p, plan) => ['todo', 'doing'].map(s => plan.order.filter(id => p.tasks.find(t => t.id === id).status === s).join(' ')).join(' | ');
  for (let k = 0; k < 700; k++) {
    const start = E.addDays(MON, Math.floor(rnd() * 5)), tasks = [], size = 4 + Math.floor(rnd() * 5);
    for (let i = 0; i < size; i++) { const kind = pickOne(['work', 'work', 'work', 'wait']); tasks.push(T(`t${i}`, pickOne(kind === 'wait' ? [1, 2, 3, 5, 7] : [.25, .5, .5, 1, 1, 1.5, 2, 3]), tasks.filter(() => rnd() < .3).map(t => t.id), { kind, who: kind === 'work' ? 'Me' : '' })); }
    let p = { start, due: null, workdays: [1, 2, 3, 4, 5], daysOff: [], tasks, method: k % 2 ? 'scrum' : 'waterfall', sprintWeeks: 1 + k % 4 / 2 | 0 || 1 };
    const on = E.addDays(E.planFor(p, start).finishDate, 1 + Math.floor(rnd() * 8)); if (k % 4 > 1) p = { ...p, due: on, tasks: [...tasks, T('party', 1, [], { kind: 'event', on, who: '' })] };
    let last = E.planFor(p, start); const hand = plan => { p = { ...p, order: plan.order }; }, put = (id, change) => { p = { ...p, tasks: p.tasks.map(t => t.id === id ? { ...t, ...change } : t) }; }; hand(last); count.plans++;
    const look = day => { const now = E.planFor(p, day), room = plan => plan.goal ? plan.margin : 0; count.looks++;
      if (!now.allDone && !now.loop) { if (now.finishDate > last.finishDate) count.later++; if (room(now) < room(last) && now.goal?.left && k % 2) count.fewer++; if (rows(p, now) !== rows(p, last) && now.finishDate === last.finishDate && room(now) === room(last) && now.finish >= last.finish - (day > last.from ? D * 9 : 0) && now.goal?.ready === last.goal?.ready && day === last.from) count.swaps++; }
      last = now; hand(now); };
    for (let day = start, guard = 0; guard < 60 && p.tasks.some(t => t.status !== 'done' && t.kind !== 'event') && !(p.due && day >= on); day = E.addDays(day, 1), guard++) {
      look(day); const today = last, seen = new Set();
      for (;;) { const t = today.order.map(id => p.tasks.find(x => x.id === id)).find(x => x.kind !== 'event' && x.status !== 'done' && !seen.has(x.id) && x.needs.every(n => p.tasks.find(y => y.id === n).status === 'done') && (x.status === 'doing' || today.tasks.get(x.id).startDate === day)); if (!t) break;
        seen.add(t.id); const { endDate } = today.tasks.get(t.id); if (t.status === 'todo') put(t.id, { status: 'doing', startedOn: day }); if (endDate <= day) { put(t.id, { status: 'done', doneOn: day }); p = E.settle(p, day, t.id).p; } look(day); }
    }
  }
  same('somebody who follows a plan sees no task trade places without a reason', [count.swaps, count.later], [0, 0]);
  same('and in sprints before a big day, the days to spare never go down', count.fewer, 0); ok('(looked often enough)', count.plans === 700 && count.looks > 9000, JSON.stringify(count)); }

// “3 days to spare before the party” is a promise: everybody can stand still for three work days. With nothing but work, it's also not a day less than there is.
// The app rounds it down to whole days. (Where a wait uses up a weekend, there can be a day more right now. It would be gone after the weekend.)
const still = { all: 0, work: 0, more: 0 };
for (let k = 0; k < 2400; k++) {
  const only = k % 3 === 0, now = E.addDays(MON, Math.floor(rnd() * 7)), workdays = pickOne(WEEKS), on = E.addDays(now, 4 + Math.floor(rnd() * 16)), tasks = [];
  for (let i = 0, size = 1 + Math.floor(rnd() * 5); i < size; i++) { const kind = only ? 'work' : pickOne(['work', 'work', 'wait', 'wait', 'milestone']); tasks.push(T(`t${i}`, kind === 'milestone' ? 0 : 1 + Math.floor(rnd() * (kind === 'wait' ? 6 : 3)), tasks.filter(() => rnd() < 1 / size).map(t => t.id), { kind, who: kind === 'work' ? `P${i}` : '' })); }
  const p = { start: now, due: on, workdays, daysOff: [], tasks: [...tasks, T('party', 1, [], { kind: 'event', on, who: '' })] }, plan = E.makePlan(p, { now }); if (plan.goal.short) { if (plan.margin >= 0) note('stand still: short is short', p); continue; }
  const days = Math.floor(plan.margin / D), ready = n => { const day = n ? plan.cal.dateOf(n) : now; return !E.makePlan(p, { now: day > on ? on : day }).goal.short; }, more = days + 1 < plan.goal.start / D && ready(days + 1); still.all++; if (only) still.work++;
  if (days < 0 || only && plan.margin % D || !ready(days)) note('stand still: for as long as it says', p); if (more && only) note('stand still: with nothing but work, no longer than that', p); still.more += more;
}
for (const what of ['short is short', 'for as long as it says', 'with nothing but work, no longer than that']) ok(`standing still before a big day: ${what}`, !bad[`stand still: ${what}`] && still.all > 1500 && still.work > 400, `${bad[`stand still: ${what}`]} times, ${still.all} plans, ${still.work} of them only work`);
ok('and with waits in it, it’s hardly ever less than there is', still.more / (still.all - still.work) < .05, `${still.more} of ${still.all - still.work}`);

for (const what of ['late exactly when it ends after the due date', 'events: late exactly when it ends after the due date', 'events: the quick search is as good as trying everything']) ok(`made-up projects: ${what}`, !bad[what], `${bad[what]} times`);
ok('the quick search was compared often enough', tries_ > 300, String(tries_));
ok('the estimate behind it never promises less than a change gives', !tooCareful, `${tooCareful} times`);
ok('and it saves a third of the work', worked < .65 * all_, `${worked} plans worked out instead of ${all_}`);
// Two days are left until the party, and there are four days of work before it. Cleaning up and sending thanks come after it, so leaving those out is no help.
{ const could = (id, days, needs = []) => T(id, days, needs, { priority: 'could' }), party = T('party', 1, ['cake', 'games'], { kind: 'event', on: '2026-12-09', who: '' }), before = [could('cake', 2), could('games', 2), party], after = [could('clean', 1, ['party']), could('thanks', 1, ['party'])];
  same('all could-haves together: only those before the big day', [before, [...before, ...after]].map(tasks => E.waysToFinishSooner({ start: MON, due: '2026-12-09', tasks }, MON).find(w => w.kind === 'coulds').ids), Array(2).fill(['cake', 'games']));
  // The same for all the other ideas. Things after the big day don't even cost time.
  let more = 0; for (let k = 0; k < 60; k++) { const made = makeUp(6 + k % 8, ['Me', 'You']), on = E.addDays(E.makePlan({ start: MON, tasks: made.tasks }, { now: MON }).finishDate, -3), tasks = [...made.tasks.map((t, i) => ({ ...t, status: 'todo', startedOn: null, doneOn: null, priority: ['must', 'should'][i % 2] })), T('party', 1, [], { kind: 'event', on, who: '' })];
    const [a, b] = [tasks, [...tasks, ...Array.from({ length: 5 }, (_, i) => T(`after${i}`, 1, ['party'], { priority: 'should' }))]].map(tasks => { worked = 0; E.waysToFinishSooner({ get start() { worked++; return MON; }, due: on, tasks }, MON); return worked; }); if (b > a) more++; }
  ok('what comes after the big day costs “Make it fit” no time', !more, `${more} of 60`); }
ok('there were enough big days, ready and not, to mean something', goals > 500 && shorts > 100, `${goals} and ${shorts}`);
ok('doing nothing for as long as it says still leaves time for the big day, at least 99 times in 100', idles > 300 && missed / idles <= .01, `${missed} of ${idles} weren't ready`);
ok('in sprints too, at least 98 times in 100', sprintIdles > 300 && sprintMissed / sprintIdles <= .02, `${sprintMissed} of ${sprintIdles} weren't ready`);
for (const what of ['nothing starts before what it needs', 'always shown on their own day', '"ready" means the work is done by then', '"not ready" means something ends too late', 'no milestone is dated before what it waited for',
  'every task can wait as long as its float, all at once', 'in sprints too, every task can wait as long as its float, all at once', 'the plan ends with its last day', 'the big day is the due date', 'short and to spare never mix', 'everybody can stand still for as long as it says and still be ready',
  'ready means everything before it is done, linked or not', 'the shortfall is how far the work runs past the day', 'every task is in exactly one sprint', 'everything is in the sprint its first day falls in', 'sprints leave them on their day', 'in sprints, only unfinished work makes one "not ready"', 'no room to move by the textbook either', 'each way out helps as much as it says']) ok(`2000 projects with events: ${what}`, !bad[`events: ${what}`], `${bad[`events: ${what}`]} times`);

for (const what of ['every task is planned', 'nothing starts before what it needs', '"not before" is kept', 'no work ends on a day off', 'float is never below zero without a due date',
  'nobody has two tasks at once', 'the textbook critical path is the longest path', 'the real plan is never shorter than the longest path', 'something is always critical',
  'a critical task always holds something up', 'every task can wait as long as its float, all at once, and the finish holds', 'one person, nothing to wait for: the finish is the sum',
  'every task is in exactly one sprint', 'everything is in the sprint its first day falls in', 'no work runs past its sprint unless it is too big for one', 'no work in a sprint without work days', 'sprints keep the order too', 'sprints follow one another without a gap', 'in sprints too, every task can wait as long as its float, all at once',
  'each way to finish sooner gives the date it promises']) ok(`${RUNS} projects: ${what}`, !bad[what], `${bad[what]} times`);

ok('a task that waits as long as the app says it can keeps the finish, at least 99 times in 100', replans / floats <= .01, `${replans} of ${floats} moved it`);

// ---------- How close to the best possible? ----------
// For small projects every order can be tried. The engine tries a handful of rules, not every order, so it is allowed to miss
// now and then; this keeps count so a change that makes it worse shows up.
const everyOrder = (list, use, done = []) => { if (!list.length) return use(done); list.forEach((x, i) => { if (x.needs.every(n => done.some(d => d.id === n))) everyOrder([...list.slice(0, i), ...list.slice(i + 1)], use, [...done, x]); }); };
// The shortest finish any order gives. `longer` is a task that takes a quarter of a day more than planned.
const leastFinish = (project, longer, first = 0) => { let least = Infinity; const clock = slowClock(project);
  everyOrder(project.tasks, order => { const ends = new Map(), free = new Map(); let f = 0;
    for (const t of order) { const who = t.kind === 'work' ? t.who : ''; const s = Math.max(first, ...t.needs.map(n => ends.get(n)), who ? free.get(who) ?? 0 : 0);
      const e = overFrom(clock, t.id === longer ? { ...t, days: t.days + .25 } : t, s); ends.set(t.id, e); if (who) free.set(who, e); f = Math.max(f, e); } least = Math.min(least, f); });
  return least; };           // the moment everything is over, on the slow clock. `first` is the moment they begin.
const allOver = (project, plan) => { const clock = slowClock(project); return Math.max(...project.tasks.map(t => { const x = plan.tasks.get(t.id); return t.kind === 'milestone' ? 0 : t.kind === 'wait' ? x.till - E.toNum(MON) * D : clock.walk(0, x.end); })); };
let best = 0, tries = 0, worst = 1, reds = 0, falseReds = 0; seed = 4711;      // its own numbers, so a test added above doesn't change these projects
for (let k = 0; k < 300; k++) {
  const project = makeUp(6, ['Me', 'You']); project.tasks.forEach(t => delete t.notBefore);
  const plan = E.makePlan(project, { now: MON }), least = leastFinish(project), got = allOver(project, plan); tries++;
  if (got === least) best++; else worst = Math.max(worst, got / least);
  if (got < least) note('impossible: better than the best', project);
  // Red has to mean "no room to run late": make each red task a quarter of a day longer, try every order, and the finish should move.
  if (got === least && k < 150) for (const id of plan.order) { const x = plan.tasks.get(id); if (!x.critical || !x.steps) continue;
    reds++; if (leastFinish(project, id) <= got) falseReds++; }
}
// The same for a big day: the days to spare (or short) against the best of every order. (Sometimes a day more would still do, because a wait would then go on over a
// weekend. The app stays on the careful side.)
let bestRoom = 0, roomTries = 0;
for (let k = 0; k < 200; k++) {
  const project = makeUp(6, ['Me', 'You']); project.tasks.forEach(t => delete t.notBefore);
  const on = E.addDays(MON, 5 + Math.floor(rnd() * 25)), clock = slowClock(project), day = clock.at(on), fits = days => leastFinish(project, null, clock.begins(clock.walk(0, days * D))) <= day;
  const plan = E.makePlan({ ...project, due: on, tasks: [...project.tasks, T('day', 1, [], { kind: 'event', on, who: '' })] }, { now: MON }), days = Math.floor(plan.margin / D); roomTries++;
  if (plan.margin >= 0) { if (!fits(days)) note('impossible: more room than the best order leaves', project); else if (!fits(days + 1)) bestRoom++; }
  else { const least = leastFinish(project), short = least <= day ? 0 : clock.worked(least) - clock.worked(day) || D; if (plan.goal.short < short) note('impossible: more room than the best order leaves', project); else if (plan.goal.short === short) bestRoom++; }
}
// Work, a wait, more work, and things that have nothing to do with it, all for one person and in any order in the list: what fits into the wait has to go there.
let fits_ = 0; const FITS = 250;
for (let k = 0; k < FITS; k++) {
  const tasks = [T('a', pickOne([.5, 1, 1, 2])), T('w', pickOne([1, 2, 3, 4, 7]), ['a'], { kind: 'wait', who: '' }), T('b', pickOne([1, 2, 3, 3, 5]), ['w'])]; for (let i = 0, more = 1 + Math.floor(rnd() * 3); i < more; i++) tasks.push(T(`x${i}`, pickOne([.5, 1, 2, 3, 4]), i && rnd() < .3 ? [`x${i - 1}`] : []));
  for (let i = tasks.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [tasks[i], tasks[j]] = [tasks[j], tasks[i]]; }
  const project = { start: MON, tasks }; if (allOver(project, E.makePlan(project, { now: MON })) === leastFinish(project)) fits_++; else note('work goes into a wait it fits into', project);
}
// In sprints, what's left at the end of one is lost. So: every order of a small list, each planned just as it stands. None of them should leave more days before the big day.
let packed = 0; const PACKS = 120;
for (let k = 0; k < PACKS; k++) {
  const tasks = []; for (let i = 0, size = 4 + k % 2; i < size; i++) { const wait = rnd() < .2; tasks.push(T(`t${i}`, pickOne(wait ? [1, 2, 3, 5] : [.25, .5, .5, .75, 1, 1, 1.5, 2, 3]), tasks.filter(() => rnd() < 1 / size).map(t => t.id), wait ? { kind: 'wait', who: '' } : { who: pickOne(['Me', 'Me', 'You']) })); }
  const some = { start: MON, sprintStart: E.addDays(MON, -Math.floor(rnd() * 5)), tasks, method: 'scrum', sprintWeeks: k % 4 ? 1 : 2 }, on = E.addDays(E.planFor(some, MON).finishDate, Math.floor(rnd() * 9)), party = T('party', 1, [], { kind: 'event', on, who: '' }), project = { ...some, due: on, tasks: [...tasks, party] };
  let most = -Infinity; everyOrder(tasks, order => { most = Math.max(most, E.makePlan({ ...project, tasks: [...order, party] }, { now: MON, sprintWeeks: project.sprintWeeks, order: 'list' }).margin); }); if (E.planFor(project, MON).margin >= most) packed++; else note('sprints: more days to spare in another order', project);
}
ok('in sprints before a big day, no other order leaves more days to spare, at least 99 times in 100', packed / PACKS >= .99, `${packed} of ${PACKS}`);
ok('work that fits into a wait goes there, in any list like the one with the tiles', fits_ === FITS, `${fits_} of ${FITS}`);
ok('the days to spare before an event are the most possible at least 96 times in 100, and never more than that', bestRoom / roomTries >= .96 && !bad['impossible: more room than the best order leaves'], `${bestRoom} of ${roomTries}`);
ok('a red task that runs late moves the finish, at least 97 times in 100', falseReds / reds <= .03, `${falseReds} of ${reds} had room`);
ok('the plan is the best possible at least 99 times in 100 on small projects', best / tries >= .99, `${best} of ${tries}`);

// ---------- Odd calendars and big projects must not hang ----------
const longOff = Array.from({ length: 40 }, (_, i) => E.addDays('2026-12-14', i));
r = E.sprintPlan({ start: MON, daysOff: longOff, tasks: [T('a', 3), T('b', 30, ['a']), T('c', 4, ['b'])] }, { now: MON, weeks: 1 });
ok('sprints with no work days are skipped and a huge task still gets a place', r.tooBig.includes('b') && r.sprints.flatMap(s => s.items).length === 3 && r.plan.tasks.get('c').start >= r.plan.tasks.get('b').end);
r = E.sprintPlan({ start: MON, workdays: [6], tasks: [T('a', 1), T('b', 1), T('c', 1)] }, { now: MON, weeks: 1 });
same('Saturdays only: one task a week', r.sprints.map(s => s.items.length), [1, 1, 1]);
r = E.sprintPlan({ start: MON, sprintStart: MON, tasks: [T('a', 2)] }, { now: '2026-12-17', weeks: 2 });
{ // Sprints from Saturday to Friday. Paint is done on Friday evening, so drying begins with the next sprint, and Saturday's visit is in it, too.
  const s = E.sprintPlan({ start: '2026-12-19', sprintStart: '2026-12-19', tasks: [T('paint', 5), T('dry', 2, ['paint'], { kind: 'wait' }), T('visit', 1, [], { kind: 'event', on: '2026-12-26' })] }, { now: '2026-12-19', weeks: 1 });
  same('on a weekend, too, everything is in the sprint its day is in', s.sprints.map(x => [x.startDate, x.items.sort().join()]), [['2026-12-19', 'paint'], ['2026-12-26', 'dry,visit']]); }
same('a sprint already under way keeps its own dates', [r.sprints[0].startDate, r.sprints[0].endDate, r.sprints[0].capacity / D], [MON, '2026-12-20', 2]);
const big = makeUp(250, ['A', 'B', 'C']); let t0 = performance.now(); E.makePlan(big, { now: MON }); const one = performance.now() - t0;
t0 = performance.now(); E.waysToFinishSooner(makeUp(60, ['A', 'B']), MON); const many = performance.now() - t0;
ok('250 tasks plan in under a quarter of a second', one < 250, `${Math.round(one)} ms`);
// What's done takes the most looking back: a whole project that was ticked off in one day, and somebody who finishes something every day and starts the next thing.
{ const layers = Array.from({ length: 120 }, (_, i) => T(`t${i}`, 1, i > 1 ? [`t${i - i % 2 - 2}`, `t${i - i % 2 - 1}`] : [], { who: `P${i % 2}`, ...(i < 118 && { status: 'done', startedOn: MON, doneOn: MON }) })), on = k => E.addDays(MON, k + 2 * Math.floor(k / 5));
  const daily = Array.from({ length: 121 }, (_, k) => T(`t${k}`, 1, k ? [`t${k - 1}`] : [], { status: k < 120 ? 'done' : 'doing', startedOn: on(k), doneOn: k < 120 ? on(k + 1) : null }));
  const took = [[layers, MON], [daily, on(121)]].map(([tasks, now]) => { const t = performance.now(); E.makePlan({ start: MON, tasks }, { now }); return performance.now() - t; });
  ok('so do 120 tasks that were done in one day, and 120 that were done one after the other', took.every(ms => ms < 250), took.map(Math.round).join(' and ') + ' ms');
  const long = Array.from({ length: 3001 }, (_, k) => T(`t${k}`, 1, k ? [`t${k - 1}`] : [], { status: k < 3000 ? 'done' : 'doing', startedOn: E.addDays(MON, k), doneOn: k < 3000 ? E.addDays(MON, k + 1) : null })), end = E.addDays(MON, 3001);
  same('and thousands of them don’t run too deep', E.makePlan({ start: MON, workdays: [0, 1, 2, 3, 4, 5, 6], tasks: long }, { now: end }).finishDate, end);
  const oneDay = Array.from({ length: 3001 }, (_, k) => T(`t${k}`, 1, k ? [`t${k - 1}`] : [], { who: `P${k}`, ...(k < 3000 && { status: 'done', startedOn: MON, doneOn: MON }) }));
  same('nor do thousands that were all ticked off on one day', E.makePlan({ start: MON, tasks: oneDay }, { now: MON }).finishDate, '2026-12-08'); }
// The board and the numbers on it, for somebody who has finished hundreds of tasks, a third of them waits: how long each one took is worked out once for the whole list.
{ const tasks = Array.from({ length: 480 }, (_, k) => T(`t${k}`, 1, k ? [`t${k - 1}`] : [], { ...(k % 3 === 2 && { kind: 'wait', who: '' }), status: 'done', startedOn: E.addDays(MON, k), doneOn: E.addDays(MON, k + 1) })), t = performance.now(), { finished } = E.flow({ start: MON, tasks }, E.addDays(MON, 480)), took = performance.now() - t;
  ok('the board’s numbers for 480 finished tasks take no time', finished.length === 480 && took < 250, `${Math.round(took)} ms`); }
// A long plan with a big day at its end: the room before it is worked out for every idea.
{ const tasks = Array.from({ length: 400 }, (_, i) => T(`t${i}`, 1 + i % 4, i ? [`t${Math.max(0, i - 1 - i % 6)}`] : [], i % 4 === 3 ? { kind: 'wait', who: '' } : { who: ['Me', 'You', 'Sam'][i % 3], priority: ['must', 'should', 'could'][i % 5 % 3] })), on = E.addDays(MON, 700), t = performance.now();
  const ways = E.waysToFinishSooner({ start: MON, due: on, tasks: [...tasks, T('e', 1, [], { kind: 'event', on, who: '' })] }, MON), took = performance.now() - t; ok('“Make it fit” for 400 tasks and a big day takes a few seconds at most', ways.length > 0 && took < 4000, `${Math.round(took)} ms`); }
ok('ways to finish sooner for 60 tasks in under a second', many < 1000, `${Math.round(many)} ms`);
t0 = performance.now(); const wayOut = E.waysToFinishSooner({ start: MON, due: '2027-01-01', tasks: Array.from({ length: 200 }, (_, i) => T(`t${i}`, 1 + i % 3, i ? [`t${i - 1}`] : [])) }, MON); const long = performance.now() - t0;
ok('and for 200 tasks in a row, too', long < 1000 && wayOut.length > 1, `${Math.round(long)} ms, ${wayOut.length} ways`);
// It doesn't plan everything again for an idea that can't help. (This plan ends with paint that's dry on a Sunday. By the work days alone it would seem to end on a
// Friday, and every idea would look as if it could help.)
{ let looks = 0; const team = Array.from({ length: 60 }, (_, i) => T(`t${i}`, 1 + i % 3, i < 5 ? [] : [`t${i - 5}`], { who: `P${i % 5}`, priority: i % 4 ? 'must' : 'could' })), dry = days => [...team, T('dry', days, team.slice(-5).map(t => t.id), { kind: 'wait', who: '' })];
  let days = 1; while (E.weekday(E.makePlan({ start: MON, tasks: dry(days) }, { now: MON }).finishDate)) days++;
  const ways = E.waysToFinishSooner({ get start() { looks++; return MON; }, due: MON, tasks: dry(days) }, MON); ok('only what could help is tried', ways.length > 0 && looks < 10, `${looks} looks for ${ways.length} ways`); }

console.log(`${passed} passed, ${failed} failed  (best possible: ${best} of ${tries} small projects, the others at most ${Math.round((worst - 1) * 100)}% longer; the days to spare ${bestRoom} of ${roomTries}; ${falseReds} of ${reds} red tasks had room after all; ${replans} of ${floats} waits moved the finish; 250 tasks in ${Math.round(one)} ms)`);
process.exitCode = failed ? 1 : 0;
