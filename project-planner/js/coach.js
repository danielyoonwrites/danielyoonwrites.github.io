// The coach: looks at a plan and says what a careful project manager would ask about it. Plain rules, no AI.
//
//   checkPlan()  the list of things worth a look, the most urgent first
//   tipFor()     the one tip to show on a screen right now
//   nextUp()     what to do today
//
// Each rule belongs to a lesson (lessons.js), where the reason and its source are.
// Where a number is this app's own pick and not a source's, the comment says so.

import { DAY, addDays, day, daysText, quoted, flow, isSet, stillWaitingFor, personOf } from './engine.js?v=10';

const list = (tasks, end) => quoted(tasks.map(t => t.name), { end });
const some = (n, one, many) => n === 1 ? one : many.replace('#', n);

// The first word of a task that says what to do. Not a full list of verbs, so the rule only asks a question.
const VERBS = new Set(`accept add adjust agree announce answer apply approve arrange ask assemble assign attend back bake book borrow brainstorm bring build buy calculate call cancel carry change charge check choose clean clear close collect combine compare compile complete confirm connect contact convert cook coordinate copy count create cut decide decorate define deliver demo deploy describe design develop discuss divide document donate download draft draw drive drop edit email empty enter estimate evaluate explain export fill film find finish fix fold follow format gather get give go greet grow hand hang help hire hold host identify implement import improve inform inspect install interview introduce invite iron join keep label launch lay lead learn leave lend let list listen load look mail make map mark measure meet merge message mix mount move name negotiate note offer open order organize organise outline pack paint pay phone photograph pick plan plant play post practice practise prep prepare present press preview print proofread propose publish pull purchase put read rearrange rebuild receive recommend record recruit redesign reduce refine register rehearse remind remove rename rent repair repaint replace reply report request research reserve return review revise rewrite run sand save scan schedule search seal select sell send separate serve set setup share shoot shop show sign simplify sketch solve sort speak split stain start stop store study submit summarize summarise switch take talk teach tell test thank throw tidy tour track train translate transfer travel trim try turn type unpack update upload use visit walk wash watch weigh wire work wrap write`.split(/\s+/));
// A word it doesn't know still counts when what follows only follows a verb: “String the lights,” “Peel off the tape.”
const LITTLE = 'the a an my our your their his her its each every all both any some this that these those';
const AFTER_VERB = new Set(`${LITTLE} up off out down away back over`.split(' ')), NEVER_VERB = new Set(`${LITTLE} about after at before by during for from in into of on over to until with without under new final first last`.split(' '));
export const saysWhatToDo = name => {
  if (/[^\u0000-\u024f’‘“”–—…]/.test(name)) return true;            // Korean and other alphabets: no guess
  const [first, second] = name.trim().toLowerCase().split(/\s+/).map(w => w.replace(/[^a-z]/g, ''));
  return second !== undefined && (VERBS.has(first) || AFTER_VERB.has(second) && !NEVER_VERB.has(first));
};

// Something near the end that sounds like it has a day of its own (“Host the party,” “Easter service”), planned well before
// the due date only because nobody said so. The app asks. Words can fool it, so it never decides.
const OCCASION = 'party|wedding|ceremony|service|reception|concert|conference|retreat|camp|recital|performance|workshop|class|seminar|webinar|picnic|festival|fair|fundraiser|gala|race|marathon|tournament|game|show|exhibition|launch|opening|trip|interview|exam|talk|speech|presentation|sermon|meeting|event';
const occasion = new RegExp(`\\b(${OCCASION})\\b`), named = new RegExp(`^(\\S+ ){0,4}(${OCCASION}|day)$`);
export const hasItsDay = name => {
  const n = name.trim().toLowerCase().replace(/\s+/g, ' ');
  if (/^(host|celebrate|preach)\b|^(launch|open) (the|our|my)\b/.test(n)) return !/\b(web ?site|site|page|account|file|server|document)\b/.test(n);
  if (/^(hold|attend|teach|give|lead|run|have|throw|perform|present|do|play|go (on|to))\b/.test(n)) return occasion.test(n);
  return named.test(n) && !VERBS.has(n.split(' ')[0]) && !/\b(for|from|before|after|about|of|to|with|until)\b/.test(n);          // “Food for the party” isn't the party
};
export function soundsLikeEvent(project, plan) {
  if (!project.due || plan.goal || plan.margin === null || plan.margin < 3 * DAY) return null;
  const work = plan.order.map(id => project.tasks.find(t => t.id === id)).filter(t => t.kind === 'work');
  return work.slice(-3).reverse().find(t => t.status === 'todo' && !t.notBefore && !project.fine?.includes(`event:${t.id}`) && hasItsDay(t.name)) || null;
}

// These only go away when something is done about them. The others can be waved off with “It's fine.”
export const STAYS = new Set(['late', 'happened', 'missed', 'firm', 'dayless', 'nameless', 'length', 'wip', 'bare']);
export function checkPlan(project, plan, now) {
  const found = [], fine = new Set(project.fine || []);
  const add = (rule, lesson, title, text, fix, tasks = [], no) => found.push({ rule, lesson, title, text, fix, tasks: tasks.map(t => t.id), no });
  const open = (rule, tasks) => tasks.filter(t => !fine.has(`${rule}:${t.id}`));
  const all = project.tasks, at = id => plan.tasks.get(id), active = all.filter(t => t.status !== 'done' && !at(t.id).hold);
  const work = active.filter(t => t.kind === 'work'), date = iso => day(iso, +now.slice(0, 4)), goal = plan.goal, theDay = goal && all.find(t => t.id === goal.id);
  if (!active.length) return found;

  if (plan.margin !== null && plan.margin < 0) add('late', 'late', goal ? `“${theDay.name}” is ${date(goal.on)}, and ${goal.left ? 'the work before it' : 'what has to come first'} ends ${date(goal.readyDate)}` : `The plan ends ${daysText(plan.margin)} late`, 'Something has to give: the work, the help, the order or the date.', { label: 'Make it fit', go: 'fit' });

  // Things on a set day: over, not ready in time, or still without a day.
  const events = active.filter(t => t.kind === 'event'), past = events.filter(t => isSet(t) && at(t.id).endDate < now);
  if (past.length) add('happened', 'real', `Did ${list(past)} happen?`, `It was ${date(past[0].on)}. If it happened, tap Done. If it moved, give it the new day.`, { label: 'Update it', go: 'task', id: past[0].id }, past);
  const missed = events.filter(t => t !== theDay && !past.includes(t) && at(t.id).short > 0);
  if (missed.length) add('missed', 'late', `${list(missed)} won’t be ready in time`, `The work it needs runs ${daysText(at(missed[0].id).short)} past ${date(missed[0].on)}. Move some of it up, or move the day.`, { label: 'Look at it', go: 'task', id: missed[0].id }, missed);
  const firm = active.filter(t => at(t.id).late);
  if (firm.length) add('firm', 'late', firm.length > 1 ? `${list(firm)} come after their firm dates` : `${list(firm)} comes after its firm date`, `${firm.length > 1 ? `“${firm[0].name}”` : 'It'} has to happen by ${date(firm[0].target)}, and the plan has it on ${date(at(firm[0].id).endDate)}. Move some of the work before it up, or ask if the date can move.`, { label: 'Look at it', go: 'task', id: firm[0].id }, firm);
  const dayless = events.filter(t => !t.on);
  if (dayless.length) add('dayless', 'fixed', `What day is ${list(dayless)}?`, 'Until it has one, the plan treats it like any other task.', { label: 'Set the day', go: 'task', id: dayless[0].id }, dayless);
  const maybe = [soundsLikeEvent(project, plan)].filter(Boolean);
  if (maybe.length) add('event', 'fixed', `Does ${list(maybe)} happen on ${date(project.due)}?`, `The plan has it on ${date(at(maybe[0].id).startDate)}, as soon as it can be. If its day is set, say so, and the plan leads up to it.`, { label: `Yes, on ${date(project.due)}`, go: 'event', id: maybe[0].id }, maybe, 'No');

  const orphans = project.notes.filter(n => n.type === 'issue' && !n.closed && !n.who);
  if (orphans.length) add('nameless', 'name', some(orphans.length, 'A problem has nobody’s name on it', '# problems have nobody’s name on them'), orphans[0].text.split('\n')[0], { label: 'Pick someone', go: 'note', id: orphans[0].id });

  const over = open('over', active.filter(t => at(t.id).ranOver));
  if (over.length) add('over', 'real', over.length > 1 ? `${over.length} tasks have run past their time` : over[0].kind === 'wait' ? `Is the wait over for ${list(over)}?` : `${list(over)} has run past its time`,
    'If it’s done, tap Done. If it isn’t, give it a new length, and the dates after it will be right again.', { label: 'Update it', go: 'task', id: over[0].id }, over);

  const noLength = active.filter(t => t.days === null && t.kind !== 'milestone' && t.kind !== 'event');
  if (noLength.length) add('length', 'last', some(noLength.length, 'One task has no length yet', '# tasks have no length yet'), 'The plan counts each of them as one day until you say more.', { label: 'Set the lengths', go: 'tasks' }, noLength);

  if (project.unsure && active.length > 1) add('order', ...(project.unsure === 'app' ? ['first', 'Does every task really wait for the one above it?', 'The app assumed so. If two can happen at the same time, the finish may move up.']
    : ['draft', 'Has anybody checked the order?', 'If an AI drafted this list, what has to come first is where it slips most often.']), { label: 'Check the order', go: 'order' });

  const stuck = open('held', all.filter(t => t.status === 'todo' && at(t.id).hold)), behind = [...new Set(stuck.map(t => at(t.id).by))];
  if (stuck.length) add('held', 'first', `${list(stuck)} ${stuck.length > 1 ? 'wait' : 'waits'} for ${behind.length > 1 ? 'something that’s on hold' : `“${all.find(t => t.id === behind[0]).name},” which is on hold`}`, `So ${stuck.length > 1 ? 'they’re' : 'it’s'} out of the plan for now, too. If ${stuck.length > 1 ? 'one of them' : 'it'} can go ahead anyway, take the link away.`, { label: 'Look at it', go: 'task', id: stuck[0].id }, stuck);

  // NASA's advice is under twice the time between updates; checking a plan once a week makes that ten work days.
  const long = open('long', work.filter(t => (t.days || 0) > 10));
  if (long.length) add('long', 'small', some(long.length, `${list(long)} takes ${daysText((long[0].days || 0) * DAY)}`, '# tasks take longer than ten work days'), 'That’s a long time to go without knowing if it’s on track. Split it where you’d stop to check.', { label: 'Look at it', go: 'task', id: long[0].id }, long);

  // Loose ends: nothing waits for them. One is fine, because something has to come last. With a big day ahead, that's the day,
  // and what comes after it doesn't count. Another event on a set day can't slide, so it isn't loose either.
  const waitedFor = new Set(all.filter(t => t.status !== 'done').flatMap(t => t.needs)), ends = active.filter(t => !waitedFor.has(t.id) && !goal?.after.has(t.id));
  const last = theDay || [...ends].sort((a, b) => (b.kind === 'milestone') - (a.kind === 'milestone') || at(b.id).endDate.localeCompare(at(a.id).endDate) || at(b.id).end - at(a.id).end)[0], loose = open('loose', ends.filter(t => t !== last && !isSet(t)));
  if (loose.length) add('loose', 'ends', some(loose.length, `Nothing waits for ${list(loose)}`, 'Nothing waits for # of the tasks'), `${loose.length === 1 ? 'If something does need it first' : `${list(loose, '.')} If something does need one of them first`}, the plan can’t warn you when it runs late.`,
    last.kind === 'milestone' || isSet(last) ? { label: `Link ${loose.length === 1 ? 'it' : 'them'} to “${last.name}”`, go: 'link', id: last.id } : { label: 'Add a finish line', go: 'finish' }, loose);

  // The U.S. Department of Energy's schedule check asks about float over 44 work days.
  // When the whole plan has room before a big day, only what's beyond that counts.
  const roomy = open('roomy', active.filter(t => at(t.id).float * (t.kind === 'wait' ? 5 / 7 : 1) > 44 * DAY + (goal?.room || 0)));      // a wait's float has the weekends in it
  const least = roomy.length && daysText(Math.min(...roomy.map(t => at(t.id).float)));
  if (roomy.length) add('roomy', 'ends', roomy.length > 1 ? `${list(roomy)} have ${least} of room or more` : roomy[0].kind === 'wait' ? `${list(roomy)} could take ${least} longer, weekends included` : `${list(roomy)} could wait ${least}`, `With that much room, a link may be missing. What can’t start until ${roomy.length > 1 ? 'they’re' : 'it’s'} done?`, { label: 'Look at it', go: 'task', id: roomy[0].id }, roomy);

  const names = new Map(); for (const t of active) { const k = t.name.toLowerCase(); names.set(k, [...(names.get(k) || []), t]); }
  const same = open('same', [...names.values()].filter(l => l.length > 1).flat());
  if (same.length > 1) add('same', 'names', `${same.length} tasks share a name`, `Next month you won’t know which is which: ${list(same, '.')}`, { label: 'Rename one', go: 'task', id: same[0].id }, same);

  const vague = open('vague', work.filter(t => !saysWhatToDo(t.name)));
  if (vague.length) add('vague', 'verb', some(vague.length, 'Does this name say what to do?', 'Do these names say what to do?'), `${list(vague, '.')} A name that starts with a verb is easier to start.`, { label: 'Rename', go: 'task', id: vague[0].id }, vague);

  // The Department of Energy flags a big schedule when more than 5% of its tasks are pinned. For small plans this app waits for three, and a quarter.
  const pinned = open('pinned', active.filter(t => t.notBefore && t.notBefore > now));
  if (pinned.length >= 3 && pinned.length > active.length / 4) add('pinned', 'fixed', `${pinned.length} tasks are pinned to a date`, 'Pinned dates don’t move when something slips, so they can’t warn you. Keep the ones the world picked.', { label: 'Look at one', go: 'task', id: pinned[0].id }, pinned);

  const nobody = open('nobody', work.filter(t => !personOf(t)));
  if (nobody.length) add('nobody', 'name', some(nobody.length, 'One task has nobody’s name on it', '# tasks have nobody’s name on them'), `${list(nobody, '.')} Who’ll see it through?`, { label: 'Pick someone', go: 'task', id: nobody[0].id }, nobody);

  if (['scrum', 'hybrid'].includes(project.method)) {
    const room = project.sprintWeeks * project.workdays.length, big = open('big', work.filter(t => (t.days || 1) > room));
    if (big.length) add('big', 'small', `${list(big)} won’t fit in one sprint`, `A sprint here has ${room} work days. Split it so each piece can be finished in one.`, { label: 'Look at it', go: 'task', id: big[0].id }, big);
  }
  if (project.method === 'kanban') { const f = flow(project, now); if (f.wip > project.wipLimit) add('wip', 'finish-first', `${f.wip} tasks are going, and your limit is ${project.wipLimit}`, 'Finish one or put one on hold before you start anything else.', { label: 'Open the board', go: 'plan' }); }

  const bare = project.notes.filter(n => n.type === 'risk' && !n.closed && n.chance * n.impact >= 6 && !n.plan);
  if (bare.length) add('bare', 'ifthen', 'A big risk has no plan yet', bare[0].text.split('\n')[0], { label: 'Write the plan', go: 'note', id: bare[0].id });

  if (!project.goal && !fine.has('goal')) add('goal', 'done', 'What does done look like?', 'Finish the sentence “It’s done when…” so you’ll know when to stop.', { label: 'Write it', go: 'settings' });

  if (plan.margin !== null && plan.margin >= 0 && goal?.left !== 0) {
    const wanted = Math.max(1, Math.round((goal ? goal.ready : plan.finish) / DAY / 5)), have = plan.margin / DAY;      // a day for each week of work: this app's pick
    if (have < wanted && !fine.has('spare')) add('spare', 'howmuch', have < 0.25 ? 'There’s nothing to spare' : `Only ${daysText(plan.margin)} to spare`, `For this much work, about ${some(wanted, 'one spare day', '# spare days')} would be safer.`, { label: 'Make it fit', go: 'fit' });
  }

  // Below: things worth doing, not problems.
  if (active.length >= 6 && active.filter(t => t.kind !== 'milestone' && t.kind !== 'event').every(t => t.priority === 'must') && !fine.has('must')) add('must', 'moscow', 'Is everything a must?', 'If time runs short, what could go? Mark it now, while nobody’s upset about it.', { label: 'Mark a few', go: 'priorities' });
  if (active.length >= 5 && !project.notes.some(n => n.type === 'risk') && !fine.has('risks')) add('risks', 'sentence', 'What could go wrong?', 'There are no risks in Notes yet. Two or three are enough.', { label: 'Add one', go: 'risk' });
  if (!project.baseline && !noLength.length && !project.unsure && active.length >= 3 && !all.some(t => t.status === 'doing' || t.status === 'done') && !fine.has('baseline'))
    add('baseline', 'save', 'Ready to start? Save this plan first', 'Later you’ll see how far things moved from it.', { label: 'Save this plan', go: 'baseline' });
  return found;
}

// ---------- What to do today ----------

export function nextUp(project, plan, now, limit = 3) {
  const by = new Map(project.tasks.map(t => [t.id, t]));
  const doing = plan.order.map(id => by.get(id)).filter(t => t.status === 'doing').sort((a, b) => (a.startedOn || '').localeCompare(b.startedOn || ''));
  const busy = new Set(doing.filter(t => t.kind === 'work').map(personOf).filter(Boolean));
  const ready = plan.order.map(id => by.get(id)).filter(t => t.status === 'todo' && !stillWaitingFor(project.tasks, t).length && !(t.notBefore && t.notBefore > now) && !(t.kind === 'event' && !(t.on <= now)));
  // One new task for each person who has nothing going.
  const pick = [];
  for (const t of ready) { const who = t.kind === 'work' ? personOf(t) : t.id; if (busy.has(who)) continue; if (who) busy.add(who); pick.push(t); }
  return { doing, ready: pick.slice(0, Math.max(1, limit - doing.length)) };
}

// ---------- One tip at a time ----------
// Words in [brackets|term] are highlighted on the page and open the term.

const TIPS = [
  { id: 'event', lesson: 'fixed', on: ['waterfall', 'scrum', 'hybrid', 'tasks'], when: c => c.event, text: c => `“${c.event.name}” is planned for ${c.date(c.plan.tasks.get(c.event.id).startDate)}, as soon as it can be. Does it happen on ${c.date(c.project.due)}?`, act: c => ({ label: `Yes, on ${c.date(c.project.due)}`, go: 'event', id: c.event.id }), no: c => `event:${c.event.id}` },
  { id: 'order', lesson: 'first', on: ['waterfall', 'scrum', 'hybrid', 'tasks'], when: c => c.project.unsure === 'app', text: () => 'The app assumed each task waits for the one above it. Go through them once, and the finish may move up.', act: { label: 'Check the order', go: 'order' } },
  { id: 'draft', lesson: 'draft', on: ['waterfall', 'scrum', 'hybrid', 'tasks'], when: c => c.project.unsure === 'draft', text: () => 'If an AI drafted this list, go through the order once. What has to come first is where it slips most often.', act: { label: 'Check the order', go: 'order' } },
  { id: 'dayless', lesson: 'fixed', on: ['waterfall', 'scrum', 'hybrid', 'tasks'], when: c => c.dayless, text: c => `“${c.dayless.name}” has no day yet, so the plan puts it as early as it can.`, act: c => ({ label: 'Set the day', go: 'task', id: c.dayless.id }) },
  { id: 'length', lesson: 'last', on: ['waterfall', 'scrum', 'hybrid'], when: c => c.noLength > 0, text: c => `${some(c.noLength, 'One task has', '# tasks have')} no length yet, so the plan counts ${c.noLength > 1 ? 'each' : 'it'} as one day.`, act: { label: 'Set the lengths', go: 'tasks' } },
  { id: 'late', lesson: 'late', on: ['waterfall', 'scrum', 'hybrid'], when: c => c.plan.margin !== null && c.plan.margin < 0, text: c => `${c.goal ? `The work runs past “${c.goal.name}.”` : 'This plan ends after it’s due.'} That’s [negative float|negative-float], and the best day to say so is today.` },

  { id: 'bigday', lesson: 'fixed', on: ['waterfall'], when: c => c.goal && c.plan.margin !== null && c.plan.margin >= 0, text: c => `“${c.goal.name}” stays on its own day, whatever happens. What you watch is the room before it.` },
  { id: 'path', lesson: 'path', on: ['waterfall'], when: c => c.plan.order.length > 1 && !(c.goal && (c.plan.margin === null || c.plan.margin > 0)), text: () => 'The red tasks are the [critical path|critical-path]. If one of them runs late, so does the finish.' },
  { id: 'float', lesson: 'float', on: ['waterfall'], when: c => c.floats > 0, text: c => `The thin blue line is [float|float]: how long a task can wait ${c.goal ? 'and still be done for the day.' : 'before it moves the finish.'}` },
  { id: 'clash', lesson: 'clash', on: ['waterfall'], when: c => c.plan.soonestDate < c.plan.finishDate, text: c => `With any number of helpers, this could be done on ${c.date(c.plan.soonestDate)}. With the people you have, it’s ${c.date(c.plan.finishDate)}. Nobody gets two things at once: that’s [leveling|leveling].` },
  { id: 'word', lesson: 'word', on: ['waterfall'], when: c => c.tinyRed, text: c => `“${c.tinyRed}” is small, and it’s red. Critical means there’s no room for it to slip. It doesn’t mean important.` },
  { id: 'save', lesson: 'save', on: ['waterfall', 'hybrid'], when: c => !c.project.baseline && !c.project.example && !c.noLength && !c.begun, text: () => 'Before you start, save this plan as the [baseline|baseline]. Later you’ll see how far things moved.', act: { label: 'Save it', go: 'baseline' } },
  { id: 'compare', lesson: 'compare', on: ['waterfall'], when: c => !!c.project.baseline, text: () => 'The thin grey line under each bar is the plan you saved, your [baseline|baseline].' },
  { id: 'waitbar', lesson: 'wait', on: ['waterfall'], when: c => c.waits > 0, text: () => 'A hollow bar is waiting time. Nobody’s working, and the days still pass.' },
  { id: 'track', lesson: 'track', on: ['waterfall', 'hybrid'], when: c => c.begun, text: () => 'Once a week, copy the plan as text and send it to someone. It’s under the three dots at the top.' },

  { id: 'goal', lesson: 'goal', on: ['scrum', 'hybrid'], when: c => !c.sprintGoal, text: () => 'Give this sprint one [goal|sprint-goal]. Then you can drop a task and still have a good sprint.' },
  { id: 'notscrum', lesson: 'notscrum', on: ['scrum'], when: () => true, text: () => 'Sprints are one good idea from [Scrum|scrum]. The whole of it also needs a team, three roles and a few meetings.' },
  { id: 'lookback', lesson: 'look-back', on: ['scrum', 'hybrid'], when: c => c.sprintEndsSoon, text: () => 'This sprint is almost over. Before the next one, write down what worked and what didn’t. That’s a [retrospective|retrospective].' },
  { id: 'even', lesson: 'length', on: ['scrum'], when: () => true, text: () => 'Keep every [sprint|sprint] the same length, and you’ll learn how much really fits in one.' },
  { id: 'almost', lesson: 'almost', on: ['scrum'], when: () => true, text: () => 'When a sprint ends, a task is done or it isn’t. “Almost” goes back on the [backlog|product-backlog].' },

  { id: 'limit', lesson: 'finish-first', on: ['kanban'], when: () => true, text: c => `Only ${c.project.wipLimit} at a time. This [WIP limit|wip] makes you deal with what’s stuck before you start more.` },
  { id: 'oldest', lesson: 'oldest', on: ['kanban'], when: c => c.oldest?.age >= 5, text: c => `“${c.oldest.name}” has been going for ${c.oldest.age} days. Is it stuck, too big, or not worth doing? Its [age|item-age] is the clue.` },
  { id: 'chance', lesson: 'chance', on: ['kanban'], when: c => c.finished >= 5, text: () => 'The board can give a forecast now, from how long your own tasks took. It’s called a [service level expectation|sle].' },

  { id: 'mix', lesson: 'mix', on: ['hybrid'], when: () => true, text: () => '[Milestones|milestone] hold the dates on the outside. [Sprints|sprint] move the work on the inside.' },
  { id: 'disagree', lesson: 'disagree', on: ['hybrid'], when: () => true, text: () => 'Waterfall guards the plan, and agile expects it to change. In a mix, decide which dates are firm.' },

  { id: 'last', lesson: 'last', on: ['tasks'], when: c => c.noLength > 0, text: () => 'Before you pick a length, think of the last time you did something like it. Most guesses are [too short|planning-fallacy].' },
  { id: 'verb', lesson: 'verb', on: ['tasks'], when: () => true, text: () => 'Start each name with a verb. “Write the home page” tells you what to do, and when it’s done.' },
  { id: 'pieces', lesson: 'pieces', on: ['tasks'], when: () => true, text: () => 'Group tasks by what you’ll have at the end, like “Guest list.” It’s called a [work breakdown structure|wbs].' },
  { id: 'wait', lesson: 'wait', on: ['tasks'], when: c => !c.waits, text: () => 'Waiting counts, too. Give paint, parcels and approvals a line of their own.' },
  { id: 'pad', lesson: 'pad', on: ['tasks'], when: () => true, text: () => 'Give each task the time it should take. Keep the spare days at the end, where you can see them, as [margin|margin].' },
  { id: 'whole', lesson: 'whole', on: ['tasks'], when: () => true, text: () => 'If it isn’t on this list, nobody has set aside time for it. What’s missing?' },

  { id: 'minutes', lesson: 'minutes', on: ['notes'], when: () => true, text: () => 'Write down what was decided and who does what. Nobody comes back for the rest.' },
  { id: 'sentence', lesson: 'sentence', on: ['notes'], when: () => true, text: () => 'Write a [risk|risk] as a sentence: this may happen, so that would follow.' },
  { id: 'issue', lesson: 'issue', on: ['notes'], when: () => true, text: () => 'A risk might happen. An [issue|issue] already has, so it needs a name on it today.' },
  { id: 'reason', lesson: 'reason', on: ['notes'], when: () => true, text: () => 'When the plan changes, write one line about why. It’s the start of a [change log|change-log].' },
];

export function tipContext(project, plan, now, sprint) {
  const f = flow(project, now), active = project.tasks.filter(t => t.status !== 'done' && !plan.tasks.get(t.id)?.hold), event = soundsLikeEvent(project, plan);
  const tiny = active.find(t => t.kind === 'work' && t.days && t.days <= 0.5 && plan.tasks.get(t.id)?.critical);
  return {
    project, plan, now, event, date: iso => day(iso, +now.slice(0, 4)),
    goal: plan.goal && project.tasks.find(t => t.id === plan.goal.id),        // the event everything leads up to
    noLength: active.filter(t => t.days === null && t.kind !== 'milestone' && t.kind !== 'event').length,
    floats: active.filter(t => plan.tasks.get(t.id)?.float > 0).length,
    dayless: active.find(t => t.kind === 'event' && !t.on),
    waits: active.filter(t => t.kind === 'wait').length,
    begun: project.tasks.some(t => t.status === 'doing' || t.status === 'done'),
    tinyRed: tiny?.name,
    sprintGoal: sprint ? project.sprintGoals?.[sprint.startDate] : null,
    sprintEndsSoon: !!sprint && sprint.endDate <= addDays(now, 2),
    oldest: f.doing[0] && { ...f.doing[0], name: project.tasks.find(t => t.id === f.doing[0].id).name },
    finished: f.finished.length,
  };
}
export const tipFor = (screen, context, got = {}) => {
  const t = TIPS.find(x => x.on.includes(screen) && !got[x.id] && x.when(context));
  return t ? { id: t.id, lesson: t.lesson, text: t.text(context), act: typeof t.act === 'function' ? t.act(context) : t.act, no: t.no?.(context) } : null;
};
