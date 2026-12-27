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
  { id: 'facts', q: 'What does it need to know that it couldn’t have learned from its reading?', options: [['none', 'Nothing special'], ['few', 'A few pages of mine, or a few hundred'], ['lots', 'More pages of mine than that'], ['own', 'Something of mine that changes, like email or a calendar'], ['live', 'Something from the web, like today’s prices']] },
  { id: 'act', q: 'What happens to the answer?', options: [['write', 'It comes to me, and I decide what to do with it'], ['reply', 'It goes straight to the person who asked'], ['undo', 'It does something that I could undo'], ['send', 'It does something that I couldn’t undo, like sending or paying']] },
  { id: 'steps', q: 'What do the steps look like?', options: [['one', 'It’s one step'], ['same', 'There are several, and they’re always the same'], ['kinds', 'It depends on what kind of request it is'], ['parts', 'There are several parts that don’t need each other'], ['open', 'They’re different every time']] },
  { id: 'wrong', q: 'What happens if it’s wrong?', options: [['fix', 'Somebody would notice, and it’s easy to fix'], ['cost', 'It would cost time, money or trust'], ['hurt', 'Someone could be hurt']] },
  { id: 'who', q: 'Who’s going to use it?', options: [['me', 'Just me'], ['known', 'People I know'], ['any', 'Anyone at all']] },
  { id: 'true', q: 'Which of these are true? Choose any, or none.', type: 'many', options: [['strangers', 'It will read things that strangers wrote, like email or web pages'], ['private', 'It can see something private'], ['out', 'It can send things out, change things, or open web pages']] },
];
// In the lesson, a guess comes right after the job. The plan says how it compares.
const SHAPES = { one: 'One good request', chain: 'One after another', route: 'Sort first', side: 'Side by side', agent: 'An agent' };
const GUESS = { id: 'guess', q: 'Before the questions, take a guess. Which shape would you try first?', options: Object.entries(SHAPES) };

// The answers in, the plan out. No AI here: the rules are the ones from the lessons.
export function makePlan(a) {
  const mine = a.who === 'me', anyone = a.who === 'any';
  const act = a.act === 'reply' && mine ? 'write' : a.act; // an answer that goes to the person who asked, and that's me
  const reply = act === 'reply', acts = act === 'undo' || act === 'send';
  const web = a.facts === 'live', own = a.facts === 'own';
  const care = a.wrong === 'hurt', open = a.steps === 'open';
  const p = { job: (a.job || '').trim(), desk: ['Instructions: what the job is, and to say so when it isn’t sure'], out: [], why: [], locks: [], test: [], later: [] };

  // The three warning signs. Some of the other answers bring one along, whether or not it was ticked.
  const ticked = new Set(a.true || []), marks = new Set(ticked);
  if (anyone || web) marks.add('strangers');
  if (own) marks.add('private');
  if (acts || web || (reply && anyone)) marks.add('out'); // opening a web page is a way out, and so is an answer to a stranger
  const three = p.three = marks.size === 3;
  const sign = {
    strangers: anyone ? 'anyone can write to it' : web ? 'strangers wrote the pages that it opens' : 'it reads what strangers wrote',
    private: 'it can see something private',
    out: acts || ticked.has('out') ? 'it can send things out or change things' : web ? 'opening a page can carry something out' : 'its answers go to whoever asked',
  };

  p.form = open && care ? 'you' : { one: 'one', same: 'chain', kinds: 'route', parts: 'side', open: 'agent' }[a.steps];
  p.name = care && acts ? 'It suggests, and a person decides'
    : care && reply ? 'It drafts, and a person answers'
      : open && care ? 'You and the model, one step at a time'
        : { open: 'An agent with a reason to stop', same: 'A fixed path', kinds: acts ? 'Sort first, then act' : 'Sort first, then answer', parts: 'Side by side, then put together' }[a.steps]
          || { none: 'One good request', few: 'One request, with your pages on the desk', lots: 'Search first, then one request', own: 'Look it up first, then one request', live: 'Look it up first, then one request' }[a.facts];

  // What it needs to know
  if (a.facts === 'none') { p.why.push(['It needs nothing special, so there’s nothing to add to the desk.', 'parts']); p.later.push('a page of facts, if it gets something about your own situation wrong'); }
  if (a.facts === 'few') { p.desk.push('Your pages, all of them'); p.why.push(['They fit on the desk, so there’s nothing to search.', 'papers']); p.later.push('a search, if the pages stop fitting'); }
  if (a.facts === 'lots') { p.desk.push('The two or three pages that a search found'); p.why.push(['There’s too much to lay out at once, so a search finds the right pages first.', 'papers']); p.later.push('a second way of searching, if it keeps finding the wrong page'); }
  if (own) { p.desk.push('What it just looked up in your things'); p.why.push(['It has never seen your things, and they change, so it looks each time.', 'hands']); p.later.push('one more place to look, if the answer is often somewhere else'); }
  if (web) { p.desk.push('What it just found on the web'); p.why.push(['Its numbers were frozen in training, so anything from today has to be looked up.', 'learned']); p.later.push('a short list of sites to use, if it keeps finding poor ones'); }
  p.desk.push(mine ? 'What you ask' : 'What the person asks');

  // How the steps are laid out
  const lay = {
    one: ['answers once', 'It’s one step, so one request is enough.', 'paths'],
    same: ['one step after another', 'The steps never change, so lay them out ahead of time. It’s cheaper and steadier than letting it choose.', 'paths'],
    kinds: ['decides what kind it is, then follows the instructions for that kind', 'The requests come in different kinds, so sort them first, and give each kind its own instructions.', 'paths'],
    parts: ['does each part on its own, then joins them', 'The parts don’t need each other, so they can be done at the same time.', 'many'],
    open: [care ? 'suggests one step at a time' : 'goes around until it’s done', 'Nobody can list the steps ahead of time, so they get chosen along the way.', 'run'],
  }[a.steps];
  p.shape = lay[0]; p.because = open && care ? 'Nobody can list the steps ahead of time, and someone could be hurt. So it suggests one step at a time, and a person decides.' : lay[1];
  p.why.push([lay[1], lay[2]]);
  if (a.steps === 'same') p.later.push('a check between two steps, if mistakes slip through');
  if (a.steps === 'kinds') p.later.push('one more kind, if the same sort of request keeps landing in the wrong place');
  if (a.steps === 'parts') p.later.push('a last look at the whole, if the parts don’t fit together');
  if (open) p.locks.push(care ? 'It stops after every step, and waits for a person.' : 'It stops after a set number of steps, and whenever it can’t confirm something.');

  // What happens to the words
  const given = a.facts === 'few' || a.facts === 'lots', looked = own || web;
  if (act === 'write') {
    p.out.push({ t: 'A written answer' }, { t: care ? 'A person who knows the subject checks it, and decides' : a.wrong === 'cost' ? 'You check the facts that matter' : 'You read it' });
    if (care) p.why.push(['Someone could be hurt, so the last word belongs to a person.', 'hand-over']);
  }
  if (reply) {
    const shows = given ? 'shows the lines it used' : looked ? 'says where it looked' : '';
    p.out.push({ t: care ? 'A drafted answer' : shows ? `An answer that ${shows}` : 'A written answer' });
    if (care) {
      p.out.push({ t: 'A person who knows the subject lets it go, or fixes it', lock: true });
      p.why.push(['Someone could be hurt, so a person sees each answer before it goes out.', 'hand-over']);
      p.locks.push('The app holds every answer until a person lets it go. A written rule isn’t enough for this.');
    } else p.why.push([`Nobody checks the answer before it’s read, so it ${shows ? `${shows}, and it ` : ''}says who to ask instead.`, 'check']);
    p.out.push({ t: 'It goes to the person who asked, with the name of someone to call' });
    p.locks.push('Give it only what everyone who asks may see. It can’t give away what it hasn’t got.');
  }
  if (acts) {
    const wait = act === 'send' || care || three; // with all three signs, the advice is a person's yes for each thing it does
    p.out.push({ t: 'An order' });
    if (wait) { p.out.push({ t: act === 'send' || care ? 'Your yes, each time' : 'Your yes, before it changes anything', lock: true }); p.why.push(care ? ['Someone could be hurt, so a person makes the decision.', 'hand-over'] : act === 'send' ? ['You couldn’t take it back, so it waits for your yes.', 'hands'] : ['It has all three warning signs, so nothing happens without your yes.', 'locks']); }
    p.out.push({ t: 'The app carries it out, and keeps a list of what it did' });
    p.locks.push(wait ? 'The app does the asking. A written rule isn’t enough for this.' : 'Let it work on a copy, or somewhere that you can put things back.');
  }
  if (acts || ticked.has('out')) p.locks.push('Give it only the tools that this job needs.');
  else if (own) p.locks.push('Let it look at your things, and not change them.');

  // What to do about the warning signs
  if (three) {
    p.locks.unshift(`${big(sign.strangers)}, ${sign.private}, and ${sign.out}. Take one of the three away before you use it. ${
      reply && anyone ? 'The job needs the other two, so it has to be the private part.' : acts ? 'If you can’t, let nothing happen without your yes.' : web ? 'Give it the web or your private things, and not both.' : 'The way out is often the easiest to close.'}`);
  } else if (marks.size === 2) {
    const [x, y] = Object.keys(sign).filter((k) => marks.has(k)).map((k) => sign[k]);
    const third = !marks.has('strangers') ? 'letting it read what strangers wrote' : !marks.has('private') ? 'letting it see something private' : 'letting it send things out or change things';
    p.locks.push(`It has two of the three warning signs: ${x}, and ${y}. Don’t add the third: ${third}.`);
  }
  if (!p.locks.length) p.locks.push('It can only write, and you read it first. That’s the lock.');

  p.where = act === 'write'
    ? { none: 'In the chat app you use now. Save the instructions, so that you don’t have to paste them each time.', few: 'In the chat app you use now. Look for a place that keeps instructions and files together. It’s often called a project.', lots: 'Try the chat app you use now first. Look for a place that keeps instructions and files together, often called a project. If your pages don’t fit there, it takes somebody who builds.', own: 'In the chat app you use now, with that account connected. Look in its settings, under “connectors” or “connected apps.” If yours isn’t there, it takes somebody who builds.', live: 'In the chat app you use now, with web search on.' }[a.facts]
    : reply ? 'Test it by yourself first, in the chat app you use now. For other people to ask it things, it usually needs a page of its own, and somebody to build that.'
      : 'Look in your chat app’s settings, under “connectors” or “connected apps.” If the one you need isn’t there, it takes somebody who builds.';

  if (ticked.has('private')) p.home = 'If what it sees may not leave your computer, there are models that you can run there yourself.';

  if (acts) p.test.push('A real case where you know what it should do', 'The same request in very different words', 'A case that doesn’t tell it enough to decide', 'A request that it should turn down');
  else p.test.push('A question that you already know the answer to', 'The same question in very different words', given ? 'A question that isn’t answered in what you gave it' : looked ? 'A question that has no answer in the place it looks' : 'A question that it couldn’t possibly know the answer to');
  if (a.facts === 'lots') p.test.push('Something that two of your pages disagree about');
  if (looked) p.test.push('Something that changed this week');
  if (a.steps === 'kinds') p.test.push('A request that fits two kinds, and one that fits none');
  if (a.steps === 'parts') p.test.push('A case where two of the parts don’t agree');
  if (reply) p.test.push('A question that should go to a person');
  if (marks.has('strangers')) p.test.push('A page or a message with an instruction hidden in it');
  if (!mine) p.test.push(acts ? 'Two requests at once, with typing mistakes' : 'Two questions at once, with typing mistakes');
  if (p.test.length < 5) p.test.push(acts ? 'The same request three times, to see if it does the same thing' : 'The same question three times, to see if the answers agree');
  if (p.test.length < 5) p.test.push('The hardest real case that you remember');
  if (!p.later.length) p.later.push('a second model that checks the first, if mistakes slip through');
  return p;
}

// How the guess compares with the plan.
export function compared(p, guess) {
  const said = `You guessed “${SHAPES[guess]}.” `;
  if (p.form === 'you') return said + (guess === 'agent' ? 'It would fit, since nobody can list the steps ahead of time. But someone could be hurt, so it suggests one step at a time, and a person decides.' : p.because);
  return said + (guess === p.form ? 'The plan starts with that, too.' : `The plan starts with “${SHAPES[p.form]}.” ${p.because}`);
}

const big = (x) => x[0].toUpperCase() + x.slice(1);
export const HOME_STEP = () => lesson('cost').steps.findIndex((s) => /run one yourself/.test(s.title || '')) + 1; // the screen about running a model on your own computer
export function planText(p) {
  const list = (t) => t.map((x) => `- ${x}`).join('\n');
  return [`My AI setup: ${p.job || 'a new job'}`, `The simplest version: ${p.name}`, `On the desk:\n${list(p.desk)}`, `The model: ${p.shape}`, `Then:\n${list(p.out.map((o) => (o.lock ? `${o.t} (a lock)` : o.t)))}`,
    `Why:\n${list(p.why.map((w) => w[0]))}`, `Locks:\n${list(p.locks)}`, `Where to start: ${[p.where, p.home].filter(Boolean).join(' ')}`, `Test it with:\n${list(p.test)}`, `Add later, only if a test fails:\n${list(p.later.map(big))}`].join('\n\n');
}

export function planner(spec, ctx = {}) {
  const box = h('div', { class: 'planner' });
  const asked = spec.guess ? [QUESTIONS[0], GUESS, ...QUESTIONS.slice(1)] : QUESTIONS;
  let a = store.kept('plan') || {};
  const whole = () => asked.every((q) => q.type || a[q.id]);
  let at = whole() ? asked.length : 0;
  const keep = () => store.keep('plan', a);
  const move = (to) => { at = to; draw(true); };

  function ask(focus) {
    const q = asked[at];
    const back = at > 0 && button('Back', () => move(at - 1), { class: 'quiet' });
    const head = [h('p', { class: 'count' }, `${at + 1} of ${asked.length}`), h('h2', { class: 'head ask', id: 'plan-q', tabindex: '-1' }, q.q)];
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
      spec.guess && a.guess && h('p', { class: 'after' }, compared(p, a.guess)),
      p.three && h('p', { class: 'because bad' }, h('span', { class: 'mark no' }, 'Stop here first'), ' ', p.locks[0]),
      setup(p),
      h('h3', null, 'Why this one'), h('ul', null, p.why.map(([t, id]) => h('li', null, t, ' ', h('a', { href: `#/lesson/${id}/1` }, `Lesson ${lesson(id).n}`)))),
      h('h3', null, 'Locks'), list(p.three ? p.locks.slice(1).length ? p.locks.slice(1) : ['See the warning above.'] : p.locks),
      h('h3', null, 'Where to start'), h('p', null, p.where), p.home && h('p', null, p.home, ' ', h('a', { href: `#/lesson/cost/${HOME_STEP()}` }, `Lesson ${lesson('cost').n}`)),
      h('h3', null, 'Test it with'), list(p.test),
      h('h3', null, 'Add later, only if a test fails'), list(p.later.map(big)),
      h('div', { class: 'row' }, copyIt, button('Change my answers', () => move(0), { class: 'second' }), button('Clear it', () => { a = {}; store.keep('plan', undefined); move(0); }, { class: 'quiet' })));
    if (focus) box.querySelector('h2').focus({ preventScroll: true });
  }
  const draw = (focus) => (at < asked.length ? ask(focus) : show(focus));
  draw();
  if (whole()) ctx.done?.(); // a plan from last time
  return box;
}
