// The six arrangements, and the planner: seven questions, then the simplest setup that could work.
import { h, fill, rich, button, copy } from '../dom.js?v=1';
import { arrangement, setup } from '../draw.js?v=1';
import { store } from '../store.js?v=1';
import { lesson } from '../lessons/index.js?v=1';

const SIX = [
  { id: 'chain', name: 'One after another', what: 'Each step uses the one before it, and you can check in between.', like: 'Write an outline. Check that it covers the three main points. Then write the talk from it.', when: 'the steps are always the same.', alt: 'Outline leads to a check, and the check leads to writing it.' },
  { id: 'route', name: 'Sort first', what: 'The first step decides what kind of request it is. Each kind gets instructions of its own.', like: 'Customers write in. Refunds go one way, and broken items another.', when: 'requests come in a few clear kinds.', alt: 'A step called Which kind leads to three branches: refunds, broken items, and all the rest.' },
  { id: 'side', name: 'Side by side', what: 'Several models work at once, and their results are put together.', like: 'One contract is read three times: for money, for dates, and for ways to get out.', when: 'the pieces don’t need to know about each other.', alt: 'A contract goes to three readers at once, for money, dates and ways out. Their work comes together in one report.' },
  { id: 'lead', name: 'A lead and helpers', what: 'One model looks the job over, decides how to split it, and puts the results together.', like: 'Look into a question when nobody knows yet how many places there are to look.', when: 'you can’t tell how to split the job until you’ve seen it.', alt: 'A lead hands work to a number of helpers that it decides on, then puts their results together.' },
  { id: 'loop', name: 'Write and check', what: 'One model writes, another one judges, and it goes back until it’s good enough.', like: 'Translate a poem. A second reader says what was lost. Try again.', when: 'you can say what “better” means, and a second try helps.', alt: 'A writer hands its work to a checker. If it isn’t good enough yet, it goes back to the writer. If it is, it’s done.' },
  { id: 'agent', name: 'An agent', what: 'The model chooses each step itself, looks at what happened, and goes around again.', like: 'Find out why the sign-up form on your site stopped working.', when: 'nobody can list the steps, and everyone can see when it’s done.', alt: 'The model acts on the world, sees what happened, and goes around again until it’s done.' },
];
export function paths(spec, ctx = {}) {
  const box = h('div', { class: 'paths' });
  const seen = new Set();
  let at = 0;
  const draw = (focus) => {
    seen.add(at);
    const x = SIX[at];
    fill(box, h('div', { class: 'chips' }, SIX.map((y, i) => button(y.name, () => { at = i; draw(true); }, { class: 'chip', 'aria-pressed': String(i === at) }))),
      h('div', { class: 'stack', 'aria-live': 'polite' }, arrangement(x.id, x.alt), h('p', { class: 'after' }, x.what), h('p', { class: 'after' }, h('strong', null, 'For example: '), x.like), h('p', { class: 'after' }, h('strong', null, 'Use it when '), x.when)));
    if (focus) box.querySelectorAll('.chip')[at].focus({ preventScroll: true });
    if (seen.size >= 4) ctx.done?.();
  };
  draw();
  return box;
}

// ---- The planner ----
const QUESTIONS = [
  { id: 'job', q: 'What’s the job?', type: 'text', hint: 'Answer our neighbors’ questions about the building' },
  { id: 'facts', q: 'What does it need to know that it couldn’t have learned from its reading?', options: [['none', 'Nothing special'], ['few', 'A few pages of mine'], ['lots', 'A lot of pages of mine'], ['live', 'Something that changes every day']] },
  { id: 'act', q: 'What should it do with the answer?', options: [['write', 'Just write it, and I’ll take it from there'], ['undo', 'Do something that I could undo'], ['send', 'Do something that I couldn’t undo, like sending or paying']] },
  { id: 'steps', q: 'Do you know the steps ahead of time?', options: [['one', 'It’s one step'], ['same', 'There are several, and they’re always the same'], ['open', 'They’re different every time']] },
  { id: 'wrong', q: 'What happens if it’s wrong?', options: [['fix', 'I’d notice, and fix it'], ['cost', 'It would cost time, money or trust'], ['hurt', 'Someone could be hurt']] },
  { id: 'who', q: 'Who’s going to use it?', options: [['me', 'Just me'], ['known', 'People I know'], ['any', 'Anyone at all']] },
  { id: 'true', q: 'Which of these are true? Choose any, or none.', type: 'many', options: [['strangers', 'It will read things that strangers wrote'], ['private', 'It can see something private'], ['out', 'It can send things out, or open web pages']] },
];

// The answers in, the plan out. No AI here: the rules are the ones from the lessons.
export function makePlan(a) {
  const marks = new Set(a.true || []);
  if (a.who === 'any') marks.add('strangers');
  if (a.act === 'send') marks.add('out');
  const three = ['strangers', 'private', 'out'].every((k) => marks.has(k));
  const care = a.wrong === 'hurt';
  const open = a.steps === 'open';
  const p = { job: (a.job || '').trim(), desk: ['Instructions: what the job is, and to say so when it isn’t sure'], out: [], why: [], locks: [], test: [], later: [], three };

  p.name = care && a.act !== 'write' ? 'It suggests, and a person decides'
    : open && care ? 'You and the model, one step at a time'
      : open ? 'An agent with a reason to stop'
        : a.steps === 'same' ? 'A fixed path'
          : { none: 'One good request', few: 'One request, with your pages on the desk', lots: 'Search first, then one request', live: 'One request, with today’s facts looked up' }[a.facts];

  if (a.facts === 'few') { p.desk.push('Your pages, all of them'); p.why.push(['A few pages fit on the desk, so there’s nothing to search.', 'papers']); p.later.push('a search, if the pages stop fitting'); }
  if (a.facts === 'lots') { p.desk.push('The two or three pages that a search found'); p.why.push(['There’s too much to lay out at once, so a search finds the right pages first.', 'papers']); p.later.push('a second way of searching, if it keeps finding the wrong page'); }
  if (a.facts === 'live') { p.desk.push('Today’s facts, looked up each time'); p.why.push(['Its numbers were frozen in training, so anything from today has to be looked up.', 'learned']); }
  if (a.facts === 'none') { p.why.push(['It needs nothing special, so there’s nothing to add to the desk.', 'parts']); p.later.push('a page of facts, if it gets something about your own situation wrong'); }
  p.desk.push(a.who === 'me' ? 'What you ask' : 'What the person asks');

  if (a.steps === 'one') { p.shape = 'answers once'; p.why.push(['It’s one step, so one request is enough.', 'paths']); }
  if (a.steps === 'same') { p.shape = 'one step after another'; p.why.push(['The steps never change, so lay them out ahead of time. It’s cheaper and steadier than letting it choose.', 'paths']); p.later.push('a check between two steps, if mistakes slip through'); }
  if (open) {
    p.shape = care ? 'suggests one step at a time' : 'goes around until it’s done';
    p.why.push(['Nobody can list the steps ahead of time, so they get chosen along the way.', 'run']);
    p.locks.push('It stops after a set number of steps, and whenever it can’t confirm something.');
  }

  if (a.act === 'write') { p.out.push({ t: 'A written answer' }, { t: care ? 'A person who knows the subject checks it, and decides' : a.wrong === 'cost' ? 'You check the facts that matter' : 'You read it' }); }
  else {
    p.out.push({ t: 'An order' });
    if (a.act === 'send' || care) { p.out.push({ t: 'Your yes, each time', lock: true }); p.why.push([care ? 'Someone could be hurt, so a person makes the decision.' : 'You couldn’t take it back, so it waits for your yes.', care ? 'hand-over' : 'hands']); }
    p.out.push({ t: 'The app carries it out, and keeps a list of what it did' });
    p.locks.push(a.act === 'send' || care ? 'The app does the asking. A written rule isn’t enough for this.' : 'Let it work on a copy, or somewhere that you can put things back.');
  }
  if (care && a.act === 'write') p.why.push(['Someone could be hurt, so the last word belongs to a person.', 'hand-over']);

  if (three) p.locks.unshift('It reads strangers’ words, it can see something private, and it can send things out. Take one of the three away before you use it.');
  else if (marks.size === 2) p.locks.push(`It has two of the three warning signs. Don’t add the third: ${marks.has('out') ? marks.has('private') ? 'letting it read strangers’ words' : 'letting it see something private' : 'letting it send things out'}.`);
  if (!p.locks.length) p.locks.push('It can only write, and somebody reads it first. That’s the best lock there is.');

  p.test.push('A question that you already know the answer to', 'The same question in very different words');
  p.test.push(a.facts === 'none' ? 'A question that it couldn’t possibly know the answer to' : 'A question that isn’t answered in what you gave it');
  if (a.facts === 'lots') p.test.push('Something that two of your pages disagree about');
  if (a.facts === 'live') p.test.push('Something that changed this week');
  if (a.act !== 'write') p.test.push('A request that it should turn down');
  if (marks.has('strangers')) p.test.push('A page or a message with an instruction hidden in it');
  if (a.who !== 'me') p.test.push('Two questions at once, with typing mistakes');
  if (p.test.length < 5) p.test.push('The same question three times, to see if the answers agree');
  if (p.test.length < 5) p.test.push('The hardest real case that you remember');
  if (!p.later.length) p.later.push('a second model that checks the first, if mistakes slip through');
  return p;
}

export function planText(p) {
  const list = (t) => t.map((x) => `- ${x}`).join('\n');
  return [`My AI setup: ${p.job || 'a new job'}`, `The simplest version: ${p.name}`, `On the desk:\n${list(p.desk)}`, `The model: ${p.shape}`, `Then:\n${list(p.out.map((o) => (o.lock ? `${o.t} (a lock)` : o.t)))}`,
    `Why:\n${list(p.why.map((w) => w[0]))}`, `Locks:\n${list(p.locks)}`, `Test it with:\n${list(p.test)}`, `Add later, only if a test fails:\n${list(p.later.map((x) => x[0].toUpperCase() + x.slice(1)))}`].join('\n\n');
}

export function planner(spec, ctx = {}) {
  const box = h('div', { class: 'planner' });
  let a = store.kept('plan') || {};
  const whole = () => QUESTIONS.every((q) => q.type || a[q.id]);
  let at = whole() ? QUESTIONS.length : 0;
  const keep = () => store.keep('plan', a);
  const move = (to) => { at = to; draw(true); };

  function ask(focus) {
    const q = QUESTIONS[at];
    const back = at > 0 && button('Back', () => move(at - 1), { class: 'quiet' });
    const head = [h('p', { class: 'count' }, `${at + 1} of ${QUESTIONS.length}`), h('h2', { class: 'head ask', id: 'plan-q', tabindex: '-1' }, q.q)];
    if (q.type === 'text') {
      const input = h('textarea', { rows: 2, 'aria-labelledby': 'plan-q', placeholder: q.hint, oninput: () => { a.job = input.value; keep(); } });
      input.value = a.job || '';
      fill(box, head, input, h('div', { class: 'row' }, button('Next question', () => move(at + 1), { class: 'main' })));
    } else if (q.type === 'many') {
      const on = new Set(a[q.id] || []);
      fill(box, head, h('ul', { class: 'choices' }, q.options.map(([v, t]) => { const b = button(t, () => { on.has(v) ? on.delete(v) : on.add(v); a[q.id] = [...on]; keep(); b.setAttribute('aria-pressed', String(on.has(v))); }, { class: 'slip choice', 'aria-pressed': String(on.has(v)) }); return h('li', null, b); })),
        h('div', { class: 'row' }, button('Show me the plan', () => { a[q.id] = [...on]; keep(); move(at + 1); ctx.done?.(); }, { class: 'main' }), back));
    } else {
      fill(box, head, h('ul', { class: 'choices' }, q.options.map(([v, t]) => h('li', null, button(t, () => { a[q.id] = v; keep(); move(at + 1); }, { class: 'slip choice', 'aria-pressed': String(a[q.id] === v) })))), h('div', { class: 'row' }, back));
    }
    if (focus) box.querySelector('#plan-q').focus({ preventScroll: true });
  }

  function show(focus) {
    const p = makePlan(a);
    const list = (t) => h('ul', null, t.map((x) => h('li', null, x)));
    const copyIt = button('Copy the plan', () => copy(planText(p), copyIt), { class: 'main' });
    fill(box, h('p', { class: 'count' }, p.job || 'Your job'), h('h2', { class: 'head huge small', tabindex: '-1' }, p.name),
      p.three && h('p', { class: 'because bad' }, h('span', { class: 'mark no' }, 'Stop here first'), ' ', p.locks[0]),
      setup(p),
      h('h3', null, 'Why this one'), h('ul', null, p.why.map(([t, id]) => h('li', null, t, ' ', h('a', { href: `#/lesson/${id}/1` }, `Lesson ${lesson(id).n}`)))),
      h('h3', null, 'Locks'), list(p.three ? p.locks.slice(1).length ? p.locks.slice(1) : ['See the warning above.'] : p.locks),
      h('h3', null, 'Test it with'), list(p.test),
      h('h3', null, 'Add later, only if a test fails'), list(p.later.map((x) => x[0].toUpperCase() + x.slice(1))),
      h('div', { class: 'row' }, copyIt, button('Change my answers', () => move(0), { class: 'second' }), button('Clear it', () => { a = {}; store.keep('plan', undefined); move(0); }, { class: 'quiet' })));
    if (focus) box.querySelector('h2').focus({ preventScroll: true });
  }
  const draw = (focus) => (at < QUESTIONS.length ? ask(focus) : show(focus));
  draw();
  return box;
}
