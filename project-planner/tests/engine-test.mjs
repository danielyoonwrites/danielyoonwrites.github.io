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

// Found by trying thousands of small projects: b has to go first, and only the second try (after pushing everything late) sees it.
r = E.makePlan({ start: MON, tasks: [T('a', 2, [], { who: 'You' }), T('b', 2, [], { who: 'You' }), T('c', 2, [], { who: 'You' }), T('d', 4, ['b']), T('e', 4, ['a', 'b', 'c'])] }, { now: MON });
same('the second try finds the 10-day plan that the first four rules miss', [r.finish / D, r.tasks.get('b').start], [10, 0]);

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
// The longest path, found by walking every path (slow, but it can't share a mistake with the engine).
const slowLongest = project => { const by = new Map(project.tasks.map(t => [t.id, t])), c = E.makeCalendar(project, MON);
  const end = id => { const t = by.get(id); return Math.max(t.notBefore ? c.indexOf(t.notBefore) * D : 0, 0, ...t.needs.map(end)) + (t.kind === 'milestone' ? 0 : Math.max(1, Math.round(t.days * D))); };
  return Math.max(...project.tasks.map(t => end(t.id))); };
// The latest plan the engine worked out: is it one that people could really follow, with the same finish? With sprints, also inside them.
const latePlanProblem = (project, plan, sprints = null) => {
  const at = id => plan.tasks.get(id);
  for (const t of project.tasks) { const x = at(t.id);
    if (t.kind === 'event' && x.lateStart !== x.start) return 'moves an event';
    if (x.lateStart < x.start || x.lateEnd - x.lateStart !== x.steps || x.lateEnd - x.end !== x.float || x.lateEnd > plan.finish) return 'moves a task the wrong way';
    if (t.needs.some(n => at(n).lateEnd > x.lateStart)) return 'breaks a link';
    if (sprints && x.steps && t.kind !== 'event') { const inOne = (a, b) => sprints.some(s => a >= s.begin && b <= s.end);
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
    if (!plan.cal.isWork(at(t.id).endDate)) note('nothing ends on a day off', project);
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
  for (const id of plan.order.slice(0, 3)) { const x = at(id), day = plan.cal.dateOf(Math.floor(x.lateStart / D));
    if (!x.steps || x.lateStart < D || day <= x.startDate) continue;
    floats++;
    const again = E.makePlan({ ...project, tasks: project.tasks.map(t => t.id === id ? { ...t, notBefore: day } : t) }, { now: MON });
    if (again.finish > plan.finish) replans++; }
  const alone = project.tasks.every(t => t.kind === 'work' && t.who === 'Me' && !t.notBefore);
  if (alone && plan.finish !== plan.workSteps) note('one person, nothing to wait for: the finish is the sum', project);

  // Sprints
  const weeks = 1 + (k % 4), sp = E.sprintPlan(project, { now: MON, weeks });
  const seen = sp.sprints.flatMap(s => s.items);
  if (seen.length !== project.tasks.length || new Set(seen).size !== seen.length) note('every task is in exactly one sprint', project);
  for (const s of sp.sprints) for (const id of s.items) { const x = sp.plan.tasks.get(id);
    if (x.end > s.end && !sp.tooBig.includes(id)) note('no task runs past its sprint unless it is too big for one', project);
    if (x.steps && s.capacity <= 0) note('no work in a sprint without work days', project); }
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
// “Make it fit” only tries what looks promising. Trying every single change must not find anything better, or anything it left out.
const everyChange = (project, plan) => {
  const g = plan.goal, all = project.tasks, by = new Map(all.map(t => [t.id, t])), out = { drop: [], help: [], overlap: [] }, swap = (id, patch) => all.map(t => t.id === id ? { ...t, ...patch } : t);
  const decides = id => plan.tasks.get(id).float <= (g?.room || 0) && !g?.after.has(id), byWorth = (a, b) => a[0] - b[0] || (a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0);
  const tryIt = (kind, rank, tasks) => { const p = E.planFor({ ...project, tasks }, MON); if (g ? p.goal && p.margin > plan.margin : (p.finishDate || plan.from) < plan.finishDate) out[kind].push([rank, g ? -p.margin : p.finishDate || plan.from]); };
  for (const id of plan.order) { const t = by.get(id); if (t.kind === 'milestone' || t.kind === 'event' || !decides(id)) continue;
    if (t.priority !== 'must') tryIt('drop', t.priority === 'could' ? 0 : 1, E.withoutTask(all, id));
    if (t.kind !== 'work') continue;
    if (t.who) tryIt('help', 2, swap(id, { who: E.HELPER }));
    for (const n of t.needs) if (by.get(n).kind === 'work' && decides(n)) tryIt('overlap', 2, all.map(x => x.id === id ? { ...x, needs: x.needs.filter(y => y !== n) } : x.needs.includes(id) ? { ...x, needs: [...new Set([...x.needs, n])] } : x)); }
  return Object.entries(out).map(([kind, list]) => [kind, list.sort(byWorth).slice(0, kind === 'drop' ? 2 : 1).map(x => String(x[1])).sort()]);
};
const quickIsBest = (project, plan) => { const g = plan.goal, ways = E.waysToFinishSooner(project, MON, 9);
  return JSON.stringify(everyChange(project, plan)) === JSON.stringify(['drop', 'help', 'overlap'].map(kind => [kind, ways.filter(w => w.kind === kind).map(w => String(g ? -w.margin : w.finishDate)).sort()])); };

// The same rules, and a few more, with events in the plan.
let tries_ = 0, goals = 0, shorts = 0, idles = 0, missed = 0, sprintIdles = 0, sprintMissed = 0;
for (let k = 0; k < 2000; k++) {
  const project = withEvents(makeUp(2 + Math.floor(rnd() * 10), pickOne([['Me'], ['Me', 'You'], ['A', 'B', 'C', 'D']]))), plan = E.makePlan(project, { now: MON }), at = id => plan.tasks.get(id), g = plan.goal; different(project);
  for (const t of project.tasks) { const x = at(t.id);
    if (t.needs.some(n => at(n).end > x.start)) note('events: nothing starts before what it needs', project);
    if (t.kind === 'event' && (x.startDate !== t.on || x.endDate !== E.lastDayOf(t))) note('events: always shown on their own day', project);
    if (t.kind === 'event' && !x.short && t.needs.some(n => at(n).endDate > t.on && at(n).steps)) note('events: "ready" means the work is done by then', project);
    if (t.kind === 'event' && x.short && !t.needs.some(n => at(n).endDate >= t.on || at(n).short) && !g) note('events: "not ready" means something ends too late', project);      // an event that can't be ready itself holds up the next one
    if (t.kind === 'event' && x.textbook.float) note('events: no room to move by the textbook either', project);
    if (t.kind === 'milestone' && t.needs.some(n => at(n).endDate > x.endDate)) note('events: no milestone is dated before what it waited for', project); }
  if (latePlanProblem(project, plan)) note('events: every task can wait as long as its float, all at once', project);
  if (project.tasks.some(t => at(t.id).endDate > plan.finishDate && !at(t.id).short) && !project.tasks.some(t => at(t.id).short)) note('events: the plan ends with its last day', project);
  if (project.due && !g && plan.margin < 0 !== plan.finishDate > project.due) note('events: late exactly when it ends after the due date', project);
  if (k % 4 === 1) { const some = { ...project, tasks: project.tasks.map((t, i) => ({ ...t, priority: t.kind === 'milestone' || t.kind === 'event' ? 'must' : ['must', 'should', 'could', 'must'][(i + k) % 4] })) }; if (plan.margin !== null || !project.due) tries_++, quickIsBest(some, E.makePlan(some, { now: MON })) || note('events: the quick search is as good as trying everything', some); }
  if (g) { goals++; const e = project.tasks.find(t => t.id === g.id), rest = project.tasks.filter(t => t.id !== g.id && !g.after.has(t.id));
    if (project.due && !(e.on <= project.due && E.lastDayOf(e) >= project.due)) note('events: the big day is the due date', project);
    if (g.short) shorts++;
    if (g.short ? plan.margin !== -g.short : plan.margin < 0) note('events: short and to spare never mix', project);
    if (!g.short && !rest.some(t => t.kind === 'event') && rest.some(t => at(t.id).lateStart < plan.margin)) note('events: everybody can stand still for as long as it says and still be ready', project);
    // Do nothing for that long, then plan again: it should still be ready, whatever happened to the events on the way there.
    if (!g.short && plan.margin >= D) { idles++; const again = E.makePlan(project, { now: plan.cal.dateOf(Math.floor(plan.margin / D)) }); if (again.goal?.short) missed++; }
    if (!g.short && rest.some(t => at(t.id).end > g.start)) note('events: ready means everything before it is done, linked or not', project);
    if (g.short && at(g.id).start !== Math.max(g.start, ...rest.map(t => at(t.id).end))) note('events: the shortfall is how far the work runs past the day', project); }
  const sp = E.sprintPlan(project, { now: MON, weeks: 1 + (k % 4) }), seen = sp.sprints.flatMap(x => x.items);
  if (seen.length !== project.tasks.length || new Set(seen).size !== seen.length) note('events: every task is in exactly one sprint', project);
  if (latePlanProblem(project, sp.plan)) note('events: in sprints too, every task can wait as long as its float, all at once', project);
  if (sp.plan.goal && !sp.plan.goal.short && sp.plan.margin >= D) { sprintIdles++; const again = E.makePlan({ ...project, sprintStart: MON }, { now: sp.plan.cal.dateOf(Math.floor(sp.plan.margin / D)), sprintWeeks: 1 + (k % 4) }); if (again.goal?.short) sprintMissed++; }
  if (project.tasks.some(t => t.kind === 'event' && sp.plan.tasks.get(t.id).startDate !== t.on)) note('events: sprints leave them on their day', project);
  for (const t of project.tasks) if (t.kind === 'event') { const x = sp.plan.tasks.get(t.id), h = sp.plan.goal, first = (h?.id === t.id ? project.tasks.filter(o => o.id !== t.id && !h.after.has(o.id)).map(o => o.id) : t.needs).map(n => sp.plan.tasks.get(n).end);
    if (x.start !== Math.max(sp.plan.cal.indexOf(t.on) * D, ...first)) note('events: in sprints, only unfinished work makes one "not ready"', project); }
  if (k % 4 === 0) for (const way of E.waysToFinishSooner(project, MON, 9)) { const again = E.makePlan({ ...project, ...way.change }, { now: MON });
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
  const past = ids => ids.flatMap(n => at(n).hold ? past(by.get(n).needs) : [n]), without = { ...project, tasks: project.tasks.filter(t => !at(t.id).hold).map(t => ({ ...t, needs: past(t.needs) })) }, again = E.makePlan(without, { now: MON });
  if (plan.order.length && (again.finishDate !== plan.finishDate || again.margin !== plan.margin || plan.order.some(id => again.tasks.get(id).start !== at(id).start))) note('hold: the same plan as without what’s on hold', project);
  const f = E.flow(project, MON); if (f.ready.some(id => at(id).hold || by.get(id).needs.some(n => by.get(n).status !== 'done'))) note('hold: the board never offers something that has to wait', project);
  const sp = E.sprintPlan(project, { now: MON, weeks: 1 }); if (sp.sprints.flatMap(s => s.items).length !== plan.order.length) note('hold: sprints leave it out, too', project);
}
ok('nearly every made-up project is a different one', seen.size > .97 * (RUNS + 2000 + 1500), `${seen.size} different ones`);
ok('there was enough on hold to mean something', onHolds > 500 && stuck > 500, `${onHolds} projects, ${stuck} tasks behind it`);
for (const what of ['every task is done, planned, or on hold', 'whatever is on hold has a reason', 'nothing in the plan waits for something on hold', 'the same plan as without what’s on hold', 'the board never offers something that has to wait', 'sprints leave it out, too']) ok(`1500 projects with work on hold: ${what}`, !bad[`hold: ${what}`], `${bad[`hold: ${what}`]} times`);

for (const what of ['late exactly when it ends after the due date', 'events: late exactly when it ends after the due date', 'events: the quick search is as good as trying everything']) ok(`made-up projects: ${what}`, !bad[what], `${bad[what]} times`);
ok('the quick search was compared often enough', tries_ > 300, String(tries_));
ok('there were enough big days, ready and not, to mean something', goals > 500 && shorts > 100, `${goals} and ${shorts}`);
ok('doing nothing for as long as it says still leaves time for the big day, at least 99 times in 100', idles > 300 && missed / idles <= .01, `${missed} of ${idles} weren't ready`);
ok('in sprints too, at least 98 times in 100', sprintIdles > 300 && sprintMissed / sprintIdles <= .02, `${sprintMissed} of ${sprintIdles} weren't ready`);
for (const what of ['nothing starts before what it needs', 'always shown on their own day', '"ready" means the work is done by then', '"not ready" means something ends too late', 'no milestone is dated before what it waited for',
  'every task can wait as long as its float, all at once', 'in sprints too, every task can wait as long as its float, all at once', 'the plan ends with its last day', 'the big day is the due date', 'short and to spare never mix', 'everybody can stand still for as long as it says and still be ready',
  'ready means everything before it is done, linked or not', 'the shortfall is how far the work runs past the day', 'every task is in exactly one sprint', 'sprints leave them on their day', 'in sprints, only unfinished work makes one "not ready"', 'no room to move by the textbook either', 'each way out helps as much as it says']) ok(`2000 projects with events: ${what}`, !bad[`events: ${what}`], `${bad[`events: ${what}`]} times`);

for (const what of ['every task is planned', 'nothing starts before what it needs', '"not before" is kept', 'nothing ends on a day off', 'float is never below zero without a due date',
  'nobody has two tasks at once', 'the textbook critical path is the longest path', 'the real plan is never shorter than the longest path', 'something is always critical',
  'a critical task always holds something up', 'every task can wait as long as its float, all at once, and the finish holds', 'one person, nothing to wait for: the finish is the sum',
  'every task is in exactly one sprint', 'no task runs past its sprint unless it is too big for one', 'no work in a sprint without work days', 'sprints keep the order too', 'sprints follow one another without a gap', 'in sprints too, every task can wait as long as its float, all at once',
  'each way to finish sooner gives the date it promises']) ok(`${RUNS} projects: ${what}`, !bad[what], `${bad[what]} times`);

ok('a task that waits as long as the app says it can keeps the finish, at least 99 times in 100', replans / floats <= .01, `${replans} of ${floats} moved it`);

// ---------- How close to the best possible? ----------
// For small projects every order can be tried. The engine tries four rules, not every order, so it is allowed to miss
// now and then; this keeps count so a change that makes it worse shows up.
const everyOrder = (list, use, done = []) => { if (!list.length) return use(done); list.forEach((x, i) => { if (x.needs.every(n => done.some(d => d.id === n))) everyOrder([...list.slice(0, i), ...list.slice(i + 1)], use, [...done, x]); }); };
// The shortest finish any order gives. `longer` is a task that takes a quarter of a day more than planned.
const leastFinish = (project, longer) => { let least = Infinity;
  everyOrder(project.tasks, order => { const ends = new Map(), free = new Map(); let f = 0;
    for (const t of order) { const who = t.kind === 'work' ? t.who : ''; const s = Math.max(0, ...t.needs.map(n => ends.get(n)), who ? free.get(who) ?? 0 : 0);
      const e = s + (t.kind === 'milestone' ? 0 : Math.max(1, Math.round(t.days * D))) + (t.id === longer ? 1 : 0); ends.set(t.id, e); if (who) free.set(who, e); f = Math.max(f, e); } least = Math.min(least, f); });
  return least; };
let best = 0, tries = 0, worst = 1, reds = 0, falseReds = 0; seed = 4711;      // its own numbers, so a test added above doesn't change these projects
for (let k = 0; k < 300; k++) {
  const project = makeUp(6, ['Me', 'You']); project.tasks.forEach(t => delete t.notBefore);
  const plan = E.makePlan(project, { now: MON }), least = leastFinish(project), got = plan.finish; tries++;
  if (got === least) best++; else worst = Math.max(worst, got / least);
  if (got < least) note('impossible: better than the best', project);
  // Red has to mean "no room to run late": make each red task a quarter of a day longer, try every order, and the finish should move.
  if (got === least && k < 150) for (const id of plan.order) { const x = plan.tasks.get(id); if (!x.critical || !x.steps) continue;
    reds++; if (leastFinish(project, id) <= got) falseReds++; }
}
// The same for a big day: the days to spare (or short) against the best of every order.
let bestRoom = 0, roomTries = 0;
for (let k = 0; k < 200; k++) {
  const project = makeUp(6, ['Me', 'You']); project.tasks.forEach(t => delete t.notBefore);
  const least = leastFinish(project), on = E.addDays(MON, 5 + Math.floor(rnd() * 25));
  const plan = E.makePlan({ ...project, due: on, tasks: [...project.tasks, T('day', 1, [], { kind: 'event', on, who: '' })] }, { now: MON }), most = plan.goal.start - least;
  roomTries++; if (plan.margin === most) bestRoom++; else if (plan.margin > most) note('impossible: more room than the best order leaves', project);
}
ok('the days to spare before an event are the most possible at least 95 times in 100', bestRoom / roomTries >= .95 && !bad['impossible: more room than the best order leaves'], `${bestRoom} of ${roomTries}`);
ok('a red task that runs late moves the finish, at least 97 times in 100', falseReds / reds <= .03, `${falseReds} of ${reds} had room`);
ok('the plan is the best possible at least 95 times in 100 on small projects', best / tries >= .95, `${best} of ${tries}`);

// ---------- Odd calendars and big projects must not hang ----------
const longOff = Array.from({ length: 40 }, (_, i) => E.addDays('2026-12-14', i));
r = E.sprintPlan({ start: MON, daysOff: longOff, tasks: [T('a', 3), T('b', 30, ['a']), T('c', 4, ['b'])] }, { now: MON, weeks: 1 });
ok('sprints with no work days are skipped and a huge task still gets a place', r.tooBig.includes('b') && r.sprints.flatMap(s => s.items).length === 3 && r.plan.tasks.get('c').start >= r.plan.tasks.get('b').end);
r = E.sprintPlan({ start: MON, workdays: [6], tasks: [T('a', 1), T('b', 1), T('c', 1)] }, { now: MON, weeks: 1 });
same('Saturdays only: one task a week', r.sprints.map(s => s.items.length), [1, 1, 1]);
r = E.sprintPlan({ start: MON, sprintStart: MON, tasks: [T('a', 2)] }, { now: '2026-12-17', weeks: 2 });
same('a sprint already under way keeps its own dates', [r.sprints[0].startDate, r.sprints[0].endDate, r.sprints[0].capacity / D], [MON, '2026-12-20', 2]);
const big = makeUp(250, ['A', 'B', 'C']); let t0 = performance.now(); E.makePlan(big, { now: MON }); const one = performance.now() - t0;
t0 = performance.now(); E.waysToFinishSooner(makeUp(60, ['A', 'B']), MON); const many = performance.now() - t0;
ok('250 tasks plan in under a quarter of a second', one < 250, `${Math.round(one)} ms`);
ok('ways to finish sooner for 60 tasks in under a second', many < 1000, `${Math.round(many)} ms`);
t0 = performance.now(); const wayOut = E.waysToFinishSooner({ start: MON, due: '2027-01-01', tasks: Array.from({ length: 200 }, (_, i) => T(`t${i}`, 1 + i % 3, i ? [`t${i - 1}`] : [])) }, MON); const long = performance.now() - t0;
ok('and for 200 tasks in a row, too', long < 1000 && wayOut.length > 1, `${Math.round(long)} ms, ${wayOut.length} ways`);

console.log(`${passed} passed, ${failed} failed  (best possible: ${best} of ${tries} small projects, the others at most ${Math.round((worst - 1) * 100)}% longer; ${falseReds} of ${reds} red tasks had room after all; ${replans} of ${floats} waits moved the finish; 250 tasks in ${Math.round(one)} ms)`);
process.exitCode = failed ? 1 : 0;
