// The coach: looks at a plan and says what a careful project manager would ask about it. Plain rules, no AI.
//
//   checkPlan()  the list of things worth a look, the most urgent first
//   tipFor()     the one tip to show on a screen right now
//   nextUp()     what to do today
//
// Each rule belongs to a lesson (lessons.js), where the reason and its source are.
// Where a number is this app's own pick and not a source's, the comment says so.

import { DAY, addDays, daysText, flow, stillWaitingFor, workDaysBetween, personOf } from './engine.js?v=1';

const list = tasks => { const n = tasks.map(t => `“${t.name}”`); return n.length < 2 ? n.join('') : n.length > 3 ? `${n.slice(0, 2).join(', ')} and ${n.length - 2} more` : `${n.slice(0, -1).join(', ')} and ${n.at(-1)}`; };
const some = (n, one, many) => n === 1 ? one : many.replace('#', n);

// The first word of a task that says what to do. Not a full list of verbs, so the rule only asks a question.
const VERBS = new Set(`accept add adjust agree announce answer apply approve arrange ask assemble assign attend back bake book borrow brainstorm bring build buy calculate call cancel carry change charge check choose clean clear close collect combine compare compile complete confirm connect contact convert cook coordinate copy count create cut decide decorate define deliver demo deploy describe design develop discuss divide document donate download draft draw drive drop edit email empty enter estimate evaluate explain export fill film find finish fix fold follow format gather get give go greet grow hand hang help hire hold host identify implement import improve inform inspect install interview introduce invite iron join keep label launch lay lead learn leave lend let list listen load look mail make map mark measure meet merge message mix mount move name negotiate note offer open order organize organise outline pack paint pay phone photograph pick plan plant play post practice practise prepare present press preview print proofread propose publish pull purchase put read rearrange rebuild receive recommend record recruit redesign reduce refine register rehearse remind remove rename rent repair repaint replace reply report request research reserve return review revise rewrite run sand save scan schedule search seal select sell send separate serve set setup share shoot shop show sign simplify sketch solve sort speak split stain start stop store study submit summarize summarise switch take talk teach tell test thank throw tidy tour track train translate transfer travel trim try turn type unpack update upload use visit walk wash watch weigh wire work wrap write`.split(/\s+/));
const saysWhatToDo = name => {
  if (/[^\u0000-\u024f’‘“”–—…]/.test(name)) return true;            // Korean and other alphabets: no guess
  const words = name.trim().split(/\s+/);
  return words.length > 1 && VERBS.has(words[0].toLowerCase().replace(/[^a-z]/g, ''));
};

export function checkPlan(project, plan, now) {
  const found = [], fine = new Set(project.fine || []);
  const add = (rule, lesson, title, text, fix, tasks = []) => found.push({ rule, lesson, title, text, fix, tasks: tasks.map(t => t.id) });
  const open = (rule, tasks) => tasks.filter(t => !fine.has(`${rule}:${t.id}`));
  const all = project.tasks, active = all.filter(t => t.status !== 'done' && t.status !== 'hold'), at = id => plan.tasks.get(id);
  const work = active.filter(t => t.kind === 'work');
  if (!active.length) return found;

  if (plan.margin !== null && plan.margin < 0) add('late', 'late', `The plan ends ${daysText(plan.margin)} late`, 'Something has to give: the work, the help, the order or the date.', { label: 'Make it fit', go: 'fit' });

  const orphans = project.notes.filter(n => n.type === 'issue' && !n.closed && !n.who);
  if (orphans.length) add('nameless', 'name', some(orphans.length, 'A problem has nobody’s name on it', '# problems have nobody’s name on them'), orphans[0].text.split('\n')[0], { label: 'Pick someone', go: 'note', id: orphans[0].id });

  const over = open('over', active.filter(t => t.status === 'doing' && t.startedOn && t.kind !== 'milestone' && workDaysBetween(project, t.startedOn, now) >= Math.max(1, t.days || 1)));
  if (over.length) add('over', 'real', over.length > 1 ? `${over.length} tasks have run past their time` : over[0].kind === 'wait' ? `Is the wait over for ${list(over)}?` : `${list(over)} has run past its time`,
    'If it’s done, tap Done. If it isn’t, give it a new length, and the dates after it will be right again.', { label: 'Update it', go: 'task', id: over[0].id }, over);

  const noLength = active.filter(t => t.days === null && t.kind !== 'milestone');
  if (noLength.length) add('length', 'last', some(noLength.length, 'One task has no length yet', '# tasks have no length yet'), 'The plan counts each of them as one day until you say more.', { label: 'Set the lengths', go: 'tasks' }, noLength);

  if (project.unsure && active.length > 1) add('order', ...(project.unsure === 'app' ? ['first', 'Does every task really wait for the one above it?', 'The app assumed so. If two can happen at the same time, the finish may move up.']
    : ['draft', 'Has anybody checked the order?', 'If an AI drafted this list, what has to come first is where it slips most.']), { label: 'Check the order', go: 'order' });

  const held = open('held', active.filter(t => t.needs.some(n => all.find(x => x.id === n)?.status === 'hold')));
  if (held.length) add('held', 'first', `${list(held)} ${held.length > 1 ? 'wait' : 'waits'} for something that’s on hold`, 'For now the plan acts as if the held task isn’t there. Is that right?', { label: 'Look at it', go: 'task', id: held[0].id }, held);

  // NASA's advice is under twice the time between updates; checking a plan once a week makes that ten work days.
  const long = open('long', work.filter(t => (t.days || 0) > 10));
  if (long.length) add('long', 'small', some(long.length, `${list(long)} takes ${daysText((long[0].days || 0) * DAY)}`, '# tasks take longer than ten work days'), 'That’s a long time to go without knowing if it’s on track. Split it where you’d stop to check.', { label: 'Look at it', go: 'task', id: long[0].id }, long);

  // Loose ends: nothing waits for them. One is fine, because something has to come last.
  const waitedFor = new Set(active.flatMap(t => stillWaitingFor(all, t)));
  const ends = active.filter(t => !waitedFor.has(t.id));
  if (ends.length > 1) {
    const last = [...ends].sort((a, b) => (b.kind === 'milestone') - (a.kind === 'milestone') || at(b.id).end - at(a.id).end)[0];
    const loose = open('loose', ends.filter(t => t !== last));
    if (loose.length) add('loose', 'ends', some(loose.length, `Nothing waits for ${list(loose)}`, 'Nothing waits for # of the tasks'), loose.length === 1 ? 'It could slide for weeks, and the finish date wouldn’t notice.' : `They could slide for weeks, and the finish date wouldn’t notice: ${list(loose)}.`,
      last.kind === 'milestone' ? { label: `Link ${loose.length === 1 ? 'it' : 'them'} to “${last.name}”`, go: 'link', id: last.id } : { label: 'Add a finish line', go: 'finish' }, loose);
  }

  // The U.S. Department of Energy's schedule check asks about float over 44 work days.
  const roomy = open('roomy', active.filter(t => at(t.id).float > 44 * DAY));
  if (roomy.length) add('roomy', 'ends', `${list(roomy)} could wait ${daysText(at(roomy[0].id).float)}`, 'With that much room, a link may be missing. What can’t start until it’s done?', { label: 'Look at it', go: 'task', id: roomy[0].id }, roomy);

  const names = new Map(); for (const t of active) { const k = t.name.toLowerCase(); names.set(k, [...(names.get(k) || []), t]); }
  const same = open('same', [...names.values()].filter(l => l.length > 1).flat());
  if (same.length > 1) add('same', 'names', `${same.length} tasks share a name`, `Next month you won’t know which is which: ${list(same)}.`, { label: 'Rename one', go: 'task', id: same[0].id }, same);

  const vague = open('vague', work.filter(t => !saysWhatToDo(t.name)));
  if (vague.length) add('vague', 'verb', some(vague.length, 'Does this name say what to do?', 'Do these names say what to do?'), `${list(vague)}. A name that starts with a verb is easier to start.`, { label: 'Rename', go: 'task', id: vague[0].id }, vague);

  // The Department of Energy flags a big schedule when more than 5% of its tasks are pinned. For small plans this app waits for three, and a quarter.
  const pinned = open('pinned', active.filter(t => t.notBefore && t.notBefore > now));
  if (pinned.length >= 3 && pinned.length > active.length / 4) add('pinned', 'fixed', `${pinned.length} tasks are pinned to a date`, 'Pinned dates don’t move when something slips, so they can’t warn you. Keep the ones the world picked.', { label: 'Look at one', go: 'task', id: pinned[0].id }, pinned);

  const nobody = open('nobody', work.filter(t => !personOf(t)));
  if (nobody.length) add('nobody', 'name', some(nobody.length, 'One task has nobody’s name on it', '# tasks have nobody’s name on them'), `${list(nobody)}. Who’ll see it through?`, { label: 'Pick someone', go: 'task', id: nobody[0].id }, nobody);

  if (['scrum', 'hybrid'].includes(project.method)) {
    const room = project.sprintWeeks * project.workdays.length, big = open('big', work.filter(t => (t.days || 1) > room));
    if (big.length) add('big', 'small', `${list(big)} won’t fit in one sprint`, `A sprint here has ${room} work days. Split it so each piece can be finished in one.`, { label: 'Look at it', go: 'task', id: big[0].id }, big);
  }
  if (project.method === 'kanban') { const f = flow(project, now); if (f.wip > project.wipLimit) add('wip', 'finish-first', `${f.wip} tasks are going, and your limit is ${project.wipLimit}`, 'Finish one or put one on hold before you start anything else.', { label: 'Open the board', go: 'plan' }); }

  const bare = project.notes.filter(n => n.type === 'risk' && !n.closed && n.chance * n.impact >= 6 && !n.plan);
  if (bare.length) add('bare', 'ifthen', 'A big risk has no plan yet', bare[0].text.split('\n')[0], { label: 'Write the plan', go: 'note', id: bare[0].id });

  if (!project.goal && !fine.has('goal')) add('goal', 'done', 'What does done look like?', 'Finish the sentence “It’s done when…” so you’ll know when to stop.', { label: 'Write it', go: 'settings' });

  if (plan.margin !== null && plan.margin >= 0) {
    const wanted = Math.max(1, Math.round(plan.finish / DAY / 5)), have = plan.margin / DAY;      // a day for each week of work: this app's pick
    if (have < wanted && !fine.has('spare')) add('spare', 'howmuch', have < 0.25 ? 'There’s nothing to spare' : `Only ${daysText(plan.margin)} to spare`, `For this much work, about ${some(wanted, 'one spare day', '# spare days')} would be safer.`, { label: 'Make it fit', go: 'fit' });
  }

  // Below: things worth doing, not problems.
  if (active.length >= 6 && active.filter(t => t.kind !== 'milestone').every(t => t.priority === 'must') && !fine.has('must')) add('must', 'moscow', 'Is everything a must?', 'If time runs short, what could go? Mark it now, while nobody’s upset about it.', { label: 'Mark a few', go: 'priorities' });
  if (active.length >= 5 && !project.notes.some(n => n.type === 'risk') && !fine.has('risks')) add('risks', 'sentence', 'What could go wrong?', 'There are no risks in Notes yet. Two or three are enough.', { label: 'Add one', go: 'risk' });
  if (!project.baseline && !noLength.length && !project.unsure && active.length >= 3 && !all.some(t => t.status === 'doing' || t.status === 'done') && !fine.has('baseline'))
    add('baseline', 'save', 'Ready to start? Save this plan first', 'Later you’ll see how far things moved from it.', { label: 'Save as the baseline', go: 'baseline' });
  return found;
}

// ---------- What to do today ----------

export function nextUp(project, plan, now, limit = 3) {
  const by = new Map(project.tasks.map(t => [t.id, t]));
  const doing = plan.order.map(id => by.get(id)).filter(t => t.status === 'doing').sort((a, b) => (a.startedOn || '').localeCompare(b.startedOn || ''));
  const busy = new Set(doing.filter(t => t.kind === 'work').map(personOf).filter(Boolean));
  const ready = plan.order.map(id => by.get(id)).filter(t => t.status === 'todo' && !stillWaitingFor(project.tasks, t).length && !(t.notBefore && t.notBefore > now));
  // One new task for each person who has nothing going.
  const pick = [];
  for (const t of ready) { const who = t.kind === 'work' ? personOf(t) : t.id; if (busy.has(who)) continue; if (who) busy.add(who); pick.push(t); }
  return { doing, ready: pick.slice(0, Math.max(1, limit - doing.length)) };
}

// ---------- One tip at a time ----------
// Words in [brackets|term] are highlighted on the page and open the term.

const shortest = plan => daysText(plan.shortest), real = plan => daysText(plan.finish);
const TIPS = [
  { id: 'order', lesson: 'first', on: ['waterfall', 'scrum', 'hybrid', 'tasks'], when: c => c.project.unsure === 'app', text: () => 'The app assumed each task waits for the one above it. Go through them once, and the finish may move up.', act: { label: 'Check the order', go: 'order' } },
  { id: 'draft', lesson: 'draft', on: ['waterfall', 'scrum', 'hybrid', 'tasks'], when: c => c.project.unsure === 'draft', text: () => 'If an AI drafted this list, go through the order once. What has to come first is where it slips most.', act: { label: 'Check the order', go: 'order' } },
  { id: 'length', lesson: 'last', on: ['waterfall', 'scrum', 'hybrid'], when: c => c.noLength > 0, text: c => `${some(c.noLength, 'One task has', '# tasks have')} no length yet, so the plan counts ${c.noLength > 1 ? 'each' : 'it'} as one day.`, act: { label: 'Set the lengths', go: 'tasks' } },
  { id: 'late', lesson: 'late', on: ['waterfall', 'scrum', 'hybrid'], when: c => c.plan.margin !== null && c.plan.margin < 0, text: () => 'This plan ends after it’s due. That’s [negative float|negative-float], and the best day to say so is today.' },

  { id: 'path', lesson: 'path', on: ['waterfall'], when: c => c.plan.order.length > 1, text: () => 'The red tasks are the [critical path|critical-path]. If one runs a day late, the finish moves a day.' },
  { id: 'float', lesson: 'float', on: ['waterfall'], when: c => c.floats > 0, text: () => 'The thin blue line is [float|float]: how long a task can wait before it moves the finish.' },
  { id: 'clash', lesson: 'clash', on: ['waterfall'], when: c => c.plan.finish - c.plan.shortest >= 2, text: c => `With any number of helpers, this would still take ${shortest(c.plan)}. With the people you have, it takes ${real(c.plan)}. That’s [leveling|leveling].` },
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
  const f = flow(project, now), active = project.tasks.filter(t => t.status !== 'done' && t.status !== 'hold');
  const tiny = active.find(t => t.kind === 'work' && t.days && t.days <= 0.5 && plan.tasks.get(t.id)?.critical);
  return {
    project, plan, now,
    noLength: active.filter(t => t.days === null && t.kind !== 'milestone').length,
    floats: active.filter(t => plan.tasks.get(t.id)?.float > 0).length,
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
  return t ? { id: t.id, lesson: t.lesson, text: t.text(context), act: t.act } : null;
};
export const ALL_TIPS = TIPS;
