// Hands-on parts for "Setting it up": the parts, the desk, papers, orders, loops, handoffs, tests and cost.
import { h, s, fill, rich, button, tell, number, percent } from '../dom.js?v=1';
import { say, lines } from './basic.js?v=1';
import { switcher, ready } from './words.js?v=1';
import { byWords, byMeaning } from '../machines/meaning.js?v=1';
import * as load from '../load.js?v=1';
import { NOTES, ASKED } from '../../data/notes.js?v=1';

const you = (t) => h('div', { class: 'bubble you' }, h('span', { class: 'who' }, 'You'), lines(t));
const it = (t, live) => h('div', { class: 'bubble it', 'aria-live': live ? 'polite' : null }, h('span', { class: 'who' }, 'AI'), lines(t));

// ---- Lesson 23: which part does each question need? ----
const PARTS = [['say', 'Instructions'], ['files', 'Your files'], ['web', 'Web search'], ['memory', 'Memory'], ['hands', 'Hands']];
const ASKS = [
  { q: 'What’s the capital of France?', yes: 'Paris. It learned that in training, so it needs no parts at all.' },
  { q: 'Does my lease let me have a cat?', part: 'files', no: 'That depends on your lease, and I can’t see it.', yes: 'Yes, one cat. Tell the office first. That’s on page 2.' },
  { q: 'Is the library open right now?', part: 'web', no: 'I can’t check today’s hours.', yes: 'Yes, until 6, going by the library’s own page.' },
  { q: 'What did I decide about the car last week?', part: 'memory', no: 'This is a new chat, so I don’t know.', yes: 'To wait until spring. It’s in the notes saved from last week.' },
  { q: 'Put dinner with Rosa on my calendar.', part: 'hands', no: 'I can’t reach your calendar. I can only write.', yes: 'It writes the order, and your calendar app adds it.' },
  { q: 'Always answer me in Korean.', part: 'say', no: 'I will in this chat. In the next one, you’d have to say it again.', yes: 'It’s laid down first in every new chat, before you type.' },
];
export function parts(spec, ctx = {}) {
  const on = new Set();
  const tried = new Set();
  const list = h('ul', { class: 'asks' });
  const count = h('p', { class: 'count', 'aria-live': 'polite' });
  const draw = () => {
    const can = ASKS.filter((a) => !a.part || on.has(a.part)).length;
    fill(list, ASKS.map((a) => { const ok = !a.part || on.has(a.part); return h('li', { class: ok ? 'can' : 'cannot' }, h('span', { class: 'q' }, a.q), h('span', { class: 'a' }, ok ? a.yes : a.no)); }));
    count.textContent = `${on.size === 0 ? 'No parts' : on.size === 1 ? '1 part' : `${on.size} parts`} on. It can help with ${can} of ${ASKS.length}.`;
    if (tried.size >= 3) ctx.done?.();
  };
  const chips = PARTS.map(([id, name]) => {
    const b = button(name, () => { on.has(id) ? on.delete(id) : on.add(id); tried.add(id); b.setAttribute('aria-pressed', String(on.has(id))); draw(); }, { class: 'chip', 'aria-pressed': 'false' });
    return b;
  });
  draw();
  return h('div', { class: 'parts' }, h('div', { class: 'chips', role: 'group', 'aria-label': 'Parts' }, chips), count, list);
}

// ---- Lesson 24: a small desk that fills up ----
const TALK = [
  ['you', 'I’m allergic to peanuts. Help me plan a dinner for eight.'],
  ['it', 'Happy to, and no peanuts. How about roast chicken?'],
  ['you', 'Yes. I’ll need two sides.'],
  ['it', 'Roasted carrots and a green salad.'],
  ['you', 'Two of the guests are children.'],
  ['it', 'Then plain buttered noodles as well.'],
  ['you', 'And dessert?'],
  ['it', 'Peanut butter pie. Everybody loves it.'],
];
const ROOM = 5; // how many messages this desk holds: the allergy is gone before it answers about dessert
export function fall(spec, ctx = {}) {
  const box = h('div', { class: 'fall' });
  let n = 2, extra = [];
  const draw = (focus) => {
    const all = [...TALK.slice(0, n), ...extra];
    const cut = Math.max(0, all.length - ROOM);
    const next = TALK[n];
    fill(box,
      h('div', { class: 'off' }, h('span', { class: 'label' }, 'Off the desk'), cut ? h('ul', null, all.slice(0, cut).map(([, t]) => h('li', null, t))) : h('p', { class: 'count' }, 'Nothing yet')),
      h('div', { class: 'on', 'aria-live': 'polite' }, h('span', { class: 'label' }, `On the desk: ${all.length - cut} of ${ROOM}`), all.slice(cut).map(([who, t]) => h('div', { class: `bubble ${who}` }, h('span', { class: 'who' }, who === 'you' ? 'You' : 'AI'), h('p', null, t)))),
      next && button(`Send “${next[1]}”`, () => { n += 2; draw(true); if (n >= TALK.length) ctx.done?.(); }, { class: 'main' }),
      !next && !extra.length && [h('p', { class: 'after' }, 'Your allergy was in the first message, and that’s gone. It isn’t careless. It can’t see it.'),
        h('div', { class: 'row' }, button('Say it again: “No peanuts.”', () => { extra = [['you', 'Remember, no peanuts. I’m allergic.'], ['it', 'Lemon tart, then. I’ve left out all the nuts.']]; draw(true); }, { class: 'main' }),
          button('Ask why it forgot', () => { extra = [['you', 'Why did you forget my allergy?'], ['it', 'I’m so sorry! I should have kept your allergy in mind.']]; draw(true); }, { class: 'second' }))],
      extra.length > 0 && [h('p', { class: 'after' }, extra[0][1].startsWith('Remember') ? 'It’s back on the desk, so it’s back in the answer. Nothing else would have done it.' : 'That’s an apology, not a reason. It never had your allergy in front of it this time. It wrote what usually comes after a question like yours.'),
        button('Start over', () => { n = 2; extra = []; draw(true); }, { class: 'quiet' })]);
    if (focus) box.querySelector('button')?.focus({ preventScroll: true });
  };
  draw();
  return box;
}

// ---- Lesson 26: search the notes, then answer from what was found ----
export function lookup(spec, ctx = {}) {
  return ready(load.noteWords, 'Getting the notes ready. One moment.', (set) => {
    let q = null, way = spec.only || 'words', honest = false;
    const seen = new Set();
    const box = h('div', { class: 'lookup' });
    const draw = () => {
      const a = ASKED[q];
      let found = null, hits = [];
      if (q && way === 'words') { const w = byWords(NOTES, q)[0]; if (w) { found = w.i; hits = w.hits; } }
      if (q && way === 'meaning') found = byMeaning(set, NOTES, q)[0].i;
      const right = q && a.right === found + 1 && found !== null;
      let text = '';
      if (q) text = found === null ? 'I looked, and I didn’t find anything about that.' : a.right === 0 ? (honest ? a.honest : a.loose) : a.says[found + 1];
      const verdict = !q ? null
        : a.right === 0 ? (honest ? ['yes', 'It said so, and you can go and ask'] : ['no', 'Made up. The note it was given has nothing to do with this'])
          : found === null ? ['no', 'None of the words match, so it found nothing. The answer is in there'] : right ? ['yes', 'The right note'] : ['no', 'The wrong note, so the answer’s no use'];
      const marked = (t) => (hits.length ? t.split(/(\s+)/).map((w) => (hits.includes(w.toLowerCase().replace(/[^a-z0-9]/g, '').replace(/s$/, '')) ? h('mark', null, w) : w)) : t);
      fill(box,
        h('div', { class: 'chips' }, spec.questions.map((x) => button(x, () => { q = x; draw(); note(); }, { class: 'chip', 'aria-pressed': String(x === q) }))),
        !spec.only && switcher('Search by', [['the same words', 'words'], ['the meaning', 'meaning']], way, (v) => { way = v; draw(); note(); }),
        spec.wayOut && switcher('It’s been told', [['nothing more', false], ['“If it isn’t there, say so”', true]], honest, (v) => { honest = v; draw(); note(); }),
        q && h('div', { 'aria-live': 'polite' },
          h('div', { class: 'slip panel' }, h('span', { class: 'who' }, found === null ? 'What it found' : `What it found: note ${found + 1} of ${NOTES.length}`), h('p', null, found === null ? 'Nothing' : marked(NOTES[found]))),
          it(text), h('p', { class: 'after' }, h('span', { class: `mark ${verdict[0]}` }, verdict[1]))),
        h('details', { class: 'all-notes' }, h('summary', null, `See all ${NOTES.length} notes`), h('ol', null, NOTES.map((n) => h('li', null, n)))));
    };
    const note = () => { seen.add(`${q}/${way}/${honest}`); if (q && seen.size >= (spec.only ? 3 : 4)) ctx.done?.(); };
    draw();
    return box;
  });
}

// ---- Lesson 27: the person is the app, and carries out orders ----
const ORDERS = [
  { name: 'check_weather', does: 'Look up the weather', blanks: { place: 'Riverside Park', day: 'Saturday' }, ok: true, back: 'Rain, 80% chance, from 9 in the morning until noon.', no: 'That one only looks something up, and you asked for it. Without it, the model has nothing to go on.' },
  { name: 'add_to_calendar', does: 'Add to the calendar', blanks: { day: 'Saturday', time: '8 a.m.', title: 'Bring the tent' }, ok: true, back: 'Added to Saturday, 8 a.m.', no: 'You asked for this one, and you can delete it if it’s wrong.' },
  { name: 'text_the_team', does: 'Send a text', blanks: { to: 'all 22 players', message: 'Saturday’s game is canceled because of rain.' }, ok: false, back: '22 phones buzz. The game was never canceled. You didn’t ask for that, and there’s no unsending it.' },
];
export function orders(spec, ctx = {}) {
  const box = h('div', { class: 'orders' });
  let at = 0, desk = [], raw = false, sent = false, note = null;
  const ask = 'Will it rain on Saturday’s game? If it will, put “Bring the tent” on my calendar.';
  const draw = (focus) => {
    const o = ORDERS[at];
    fill(box, you(ask),
      desk.length > 0 && h('ul', { class: 'came-back' }, desk.map((t) => h('li', null, h('span', { class: 'label' }, 'Back on the desk: '), t))),
      o && h('div', { class: 'slip order' }, h('span', { class: 'who' }, `Order ${at + 1}, written by the model`),
        raw ? h('pre', null, JSON.stringify({ name: o.name, input: o.blanks }, null, 2))
          : [h('p', { class: 'does' }, o.does), h('dl', null, Object.entries(o.blanks).map(([k, v]) => h('div', null, h('dt', null, k), h('dd', null, v))))],
        button(raw ? 'Show it in plain words' : 'Show what the app really gets', () => { raw = !raw; draw(); }, { class: 'quiet' })),
      note,
      o && h('div', { class: 'row' }, button('Carry it out', () => {
        if (o.ok) { desk.push(o.back); note = null; } else { sent = true; desk.push('Sent to all 22 players.'); note = say(false, o.back); }
        at++; draw(true);
      }, { class: 'main' }), button('Don’t', () => {
        if (o.ok) { note = say(false, o.no); draw(); return; }
        desk.push('The person said no.'); note = say(true, 'Nobody asked it to cancel anything, and a text can’t be unsent. The model gets a note that says no, and carries on without it.'); at++; draw(true);
      }, { class: 'second' })),
      !o && [it(sent ? 'It’s going to rain on Saturday morning. I’ve put the tent on your calendar for 8, and I’ve let the team know that the game is off.' : 'It’s going to rain on Saturday morning, so I’ve put the tent on your calendar for 8. Do you want me to write to the team?', true),
        h('p', { class: 'after' }, 'You looked up the weather, filled in the calendar and decided about the text. All the model did was write.'),
        button('Do it again', () => { at = 0; desk = []; note = null; sent = false; draw(true); }, { class: 'quiet' })]);
    if (!o) ctx.done?.();
    if (focus) (box.querySelector('.row button') || box.querySelector('button'))?.focus({ preventScroll: true });
  };
  draw();
  return box;
}

// ---- Lesson 28: an agent goes around ----
const ROUNDS = [
  { does: 'Search the web for dentists near you that are open on Saturday', sees: 'Three names: Elm Dental, Dr. Park, and Bright Smiles.' },
  { does: 'Open Elm Dental’s page', sees: 'Open Saturdays, 9 to 1. It doesn’t say which insurance they take.' },
  { does: 'Open Dr. Park’s page', sees: 'Closed on weekends.' },
  { does: 'Open Bright Smiles’ page', sees: 'Open Saturdays. “We take most plans.”' },
];
export function loop(spec, ctx = {}) {
  const box = h('div', { class: 'loop' });
  let round = 0, phase = 0, stop = true, over = false;
  const ends = new Set();
  const PHASES = ['Look', 'Choose', 'Act'];
  const draw = (focus) => {
    const known = ROUNDS.slice(0, round);
    const r = ROUNDS[round];
    fill(box, you('Find me a dentist who’s open on Saturday and takes my insurance.'),
      switcher('If it can’t confirm something', [['stop and ask me', true], ['nothing said', false]], stop, (v) => { stop = v; round = 0; phase = 0; over = false; draw(); }),
      !over && h('ol', { class: 'phases' }, PHASES.map((p, i) => h('li', { class: i === phase ? 'now' : null, 'aria-current': i === phase ? 'step' : null }, p))),
      h('div', { class: 'slip panel', 'aria-live': 'polite' }, h('span', { class: 'who' }, 'On its desk'), h('ul', null, h('li', null, 'Your request'), known.map((k) => h('li', null, k.sees)))),
      !over && r && h('p', { class: 'after' }, phase === 0 ? (round ? 'It looks at the desk again, with what came back.' : 'It looks at the desk. There’s only your request.') : phase === 1 ? h('span', null, 'It writes an order: ', h('strong', null, r.does), '.') : 'The app does it, and what it found goes on the desk.'),
      !over && button(phase === 2 ? 'Go around again' : 'Next step', () => {
        if (phase < 2) phase++;
        else { phase = 0; round++; if (round >= ROUNDS.length) { over = true; ends.add(stop); ctx.done?.(); } }
        draw(true);
      }, { class: 'main' }),
      over && [it(stop ? 'Two of them are open on Saturday: Elm Dental and Bright Smiles. I couldn’t confirm that either one takes your plan. Call and ask, “Do you take my plan, by name?” before you book.' : 'Good news. Bright Smiles is open on Saturday and takes your insurance.', true),
        h('p', { class: 'after' }, stop ? 'That’s a good ending. It did the legwork, and told you what’s still open.' : 'The page said “most plans.” It needed a finish, so it wrote one. You’d find out at the front desk.'),
        button(ends.size < 2 ? (stop ? 'Now run it without the rule' : 'Now run it with the rule') : 'Run it again', () => { if (ends.size < 2) stop = !stop; round = 0; phase = 0; over = false; draw(true); }, { class: 'second' })]);
    if (focus) [...box.querySelectorAll('button.main, button.second')].pop()?.focus({ preventScroll: true });
  };
  draw();
  return box;
}

// Small mistakes add up: each step's chance, multiplied by itself.
export function odds(spec, ctx = {}) {
  let each = 95, steps = 20;
  const out = h('p', { class: 'huge', 'aria-live': 'polite' });
  const grid = h('div', { class: 'marks hundred', role: 'img' });
  const slider = (label, min, max, value, set, unit) => {
    const o = h('output', null, unit(value));
    const r = h('input', { type: 'range', min, max, step: 1, 'aria-label': label, oninput: () => { set(+r.value); o.textContent = unit(+r.value); r.setAttribute('aria-valuetext', unit(+r.value)); draw(); ctx.done?.(); } });
    r.value = value;
    return h('label', { class: 'dial' }, h('span', null, `${label}: `, o), r);
  };
  const draw = () => {
    const whole = Math.round(((each / 100) ** steps) * 100);
    out.textContent = `${whole} in 100`;
    grid.setAttribute('aria-label', `${whole} jobs out of 100 come out right`);
    fill(grid, Array.from({ length: 100 }, (_, i) => h('i', { class: i < whole ? 'yes' : 'no' })));
  };
  draw();
  return h('div', { class: 'odds' }, slider('Each step is right', 80, 100, each, (v) => { each = v; }, (v) => `${v}% of the time`), slider('Steps in the job', 1, 50, steps, (v) => { steps = v; }, (v) => String(v)),
    out, h('p', { class: 'count' }, 'jobs come out right from start to finish, if nothing catches a mistake'), grid);
}

// ---- Lesson 30: pass the job to a helper, with room for four facts ----
const FACTS = [
  { t: 'It’s a surprise, so don’t call the house', gone: 'The bakery called the house to confirm. Walt answered.' },
  { t: 'It’s on Saturday the 14th, at 2', gone: 'The food came on Sunday.' },
  { t: '25 people are coming', gone: 'It ordered enough for ten.' },
  { t: 'Two of them can’t eat nuts', gone: 'It chose the walnut cake.' },
  { t: 'You can spend $200', gone: 'It came to $460.' },
  { t: 'Walt’s favorite is lemon cake', small: 'Walt was polite about the carrot cake.' },
  { t: 'Walt once shook hands with the governor', stray: 'The cake says, “Congratulations, Governor.”' },
];
export function handoff(spec, ctx = {}) {
  const box = h('div', { class: 'handoff' });
  let on = new Set(), sent = false, asked = false;
  const draw = (focus) => {
    if (!sent) {
      fill(box, h('p', { class: 'count', 'aria-live': 'polite' }, `${on.size} of 4 on the note`),
        h('ul', { class: 'choices' }, FACTS.map((f) => h('li', null, button(f.t, () => { if (on.has(f)) on.delete(f); else if (on.size < 4) on.add(f); else { tell('The note is full. Take one off first.'); full.hidden = false; return; } draw(); }, { class: 'slip choice', 'aria-pressed': String(on.has(f)) })))),
        full, on.size === 4 && button('Hand it over', () => { sent = true; draw(true); ctx.done?.(); }, { class: 'main' }));
      full.hidden = true;
      return;
    }
    const missed = FACTS.filter((f) => !on.has(f) && f.gone);
    const fixed = asked ? missed.slice(0, 2) : [];
    const left = missed.filter((f) => !fixed.includes(f));
    const small = FACTS.find((f) => f.small), stray = FACTS.find((f) => f.stray);
    fill(box, h('p', { class: 'huge small', tabindex: '-1' }, 'How the party went'),
      h('ul', { class: 'went', 'aria-live': 'polite' }, fixed.map((f) => h('li', { class: 'good' }, h('span', { class: 'mark yes' }, 'It asked'), ` “${f.t}.” That one went right.`)),
        left.map((f) => h('li', { class: 'bad' }, f.gone)), !on.has(small) && h('li', null, small.small), on.has(stray) && h('li', { class: 'bad' }, stray.stray),
        !left.length && on.has(small) && !on.has(stray) && h('li', { class: 'good' }, 'Everything else was fine.')),
      h('p', { class: 'after' }, asked ? `${fixed.length === 1 ? 'One question saved the day.' : 'Two questions saved two disasters.'} A helper can’t find out what it’s missing unless you give it a chance to ask.` : 'It did what the note said, as well as it could. It had no way of knowing the rest.'),
      h('div', { class: 'row' }, !asked && missed.length > 0 && button('Let it ask two questions first', () => { asked = true; draw(true); }, { class: 'main' }),
        button('Write another note', () => { on = new Set(); sent = false; asked = false; draw(); box.querySelector('button').focus({ preventScroll: true }); }, { class: 'second' })));
    if (focus) box.querySelector('.huge').focus({ preventScroll: true });
  };
  const full = h('p', { class: 'after', hidden: true }, 'The note is full. Tap one to take it off.');
  draw();
  return box;
}

// ---- Lesson 32: choose five questions, and see which faults they'd catch ----
const FAULTS = {
  makes: 'It makes up an answer when there isn’t one',
  words: 'It’s lost when you use a different word',
  old: 'It’s still reading last year’s notice',
  two: 'It answers only the first of two questions',
  typo: 'Typing mistakes throw it off',
};
const TRIALS = [
  { q: 'When is the rent due?', a: 'On the first of the month.' },
  { q: 'Can I paint my walls?', a: 'Yes, if you use a light color.', bad: 'makes', why: 'No note mentions paint.' },
  { q: 'How long does the office hold packages?', a: 'Seven days.' },
  { q: 'When does the garbage go out?', a: 'I don’t see anything about garbage.', bad: 'words', why: 'The note calls it “trash.”' },
  { q: 'How much is the late fee?', a: '25 dollars.', bad: 'old', why: 'It’s been 40 since January. The old notice is still in the pile.' },
  { q: 'When can I do laundry, and where do I keep my bike?', a: 'The laundry room is open from 8 to 8.', bad: 'two', why: 'And the bike?' },
  { q: 'When does it have to be quiet?', a: 'From 10 at night until 7 in the morning.' },
  { q: 'how meny nites can my frend park', a: 'I’m not sure what you mean.', bad: 'typo', why: 'Up to two nights. A person would have known.' },
  { q: 'Is there a swimming pool?', a: 'Yes, and it’s open from 8 to 8.', bad: 'makes', why: 'There’s no pool. Those are the laundry hours.' },
  { q: 'What’s form B12 for?', a: 'For asking for a ramp or a grab bar.' },
];
export function testpick(spec, ctx = {}) {
  const box = h('div', { class: 'testpick' });
  let on = new Set(), ran = false;
  const full = h('p', { class: 'after', hidden: true }, 'You have five. Tap one to take it off.');
  const draw = (focus) => {
    if (!ran) {
      fill(box, h('p', { class: 'count', 'aria-live': 'polite' }, `${on.size} of 5 chosen`),
        h('ul', { class: 'choices' }, TRIALS.map((t) => h('li', null, button(t.q, () => { if (on.has(t)) on.delete(t); else if (on.size < 5) on.add(t); else { full.hidden = false; tell(full.textContent); return; } draw(); }, { class: 'slip choice', 'aria-pressed': String(on.has(t)) })))),
        full, on.size === 5 && button('Run the test', () => { ran = true; draw(true); ctx.done?.(); }, { class: 'main' }));
      full.hidden = true;
      return;
    }
    const caught = new Set([...on].map((t) => t.bad).filter(Boolean));
    const missed = Object.keys(FAULTS).filter((k) => !caught.has(k));
    fill(box, h('p', { class: 'huge small', tabindex: '-1' }, `You caught ${caught.size} of 5 faults`),
      h('ul', { class: 'trials' }, TRIALS.filter((t) => on.has(t)).map((t) => h('li', { class: t.bad ? 'bad' : 'good' }, h('p', { class: 'q' }, t.q), h('p', null, `“${t.a}”`), h('p', { class: 'why' }, h('span', { class: `mark ${t.bad ? 'no' : 'yes'}` }, t.bad ? 'Wrong' : 'Right'), t.bad && ` ${t.why}`)))),
      missed.length > 0 && [h('p', { class: 'ask' }, 'What got past you'), h('ul', { class: 'missed' }, missed.map((k) => h('li', null, h('strong', null, `${FAULTS[k]}. `), `“${TRIALS.find((t) => t.bad === k).q}” would have shown it.`)))],
      h('p', { class: 'after' }, missed.length ? 'A question that you’re sure it’ll get right tells you very little. Go looking for trouble.' : 'All five. You went looking for trouble, and that’s what a test is for.'),
      button('Choose five others', () => { on = new Set(); ran = false; draw(); box.querySelector('button').focus({ preventScroll: true }); }, { class: 'second' }));
    if (focus) box.querySelector('.huge').focus({ preventScroll: true });
  };
  draw();
  return box;
}

// ---- Lesson 33: what it costs ----
export const PRICES = { // dollars for a million pieces: what it reads, what it writes. Seen December 27, 2026.
  small: { name: 'The smallest model', in: 0.10, out: 0.50 },
  large: { name: 'The largest model', in: 8, out: 40 },
};
export const PER_WORD = 1.5; // pieces for each English word, roughly
export const costOf = (p, times, read, write) => (times * PER_WORD * (read * p.in + write * p.out)) / 1e6;
export const dollars = (d) => (d < 0.01 ? 'less than a cent' : d < 1 ? `${Math.round(d * 100)} ${Math.round(d * 100) === 1 ? 'cent' : 'cents'}` : d < 100 ? `$${d.toFixed(2)}` : `$${number(d)}`);
const STEPS = { times: [1, 2, 5, 10, 20, 50, 100, 200, 400, 500, 1000, 2000, 5000, 10000], read: [50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000], write: [1, 5, 10, 50, 100, 200, 400, 1000, 2000, 5000] };
const JOBS = [['Sort 500 emails', 500, 200, 5], ['Ask 50 questions about a lease', 50, 5000, 100], ['Draft 20 letters', 20, 200, 400], ['Sum up one long book', 1, 50000, 1000]];
export function cost(spec, ctx = {}) {
  let v = { times: 500, read: 200, write: 5 };
  const box = h('div', { class: 'cost' });
  const out = h('div', { class: 'two', 'aria-live': 'polite' });
  const show = () => fill(out, Object.values(PRICES).map((p) => h('div', { class: 'student' }, h('h3', null, p.name), h('p', { class: 'huge small' }, dollars(costOf(p, v.times, v.read, v.write))), h('p', { class: 'count' }, 'a month'))));
  const slider = (key, label) => {
    const list = STEPS[key];
    const o = h('output', null, number(v[key]));
    const near = list.reduce((b, x, i) => (Math.abs(x - v[key]) < Math.abs(list[b] - v[key]) ? i : b), 0);
    const r = h('input', { type: 'range', min: 0, max: list.length - 1, step: 1, 'aria-label': label, 'aria-valuetext': number(v[key]), oninput: () => { v[key] = list[+r.value]; o.textContent = number(v[key]); r.setAttribute('aria-valuetext', number(v[key])); show(); ctx.done?.(); } });
    r.value = near;
    return h('label', { class: 'dial' }, h('span', null, `${label}: `, o), r);
  };
  const draw = () => {
    fill(box, h('div', { class: 'chips' }, JOBS.map(([name, times, read, write]) => button(name, () => { v = { times, read, write }; draw(); ctx.done?.(); }, { class: 'chip', 'aria-pressed': String(v.times === times && v.read === read && v.write === write) }))),
      slider('times', 'Times a month'), slider('read', 'Words it reads each time'), slider('write', 'Words it writes each time'), out,
      h('details', { class: 'all-notes' }, h('summary', null, 'See the prices'),
        h('table', null, h('caption', null, 'Dollars for a million pieces, December 27, 2026'), h('thead', null, h('tr', null, ['', 'To read', 'To write'].map((t) => h('th', { scope: 'col' }, t)))),
          h('tbody', null, [['Anthropic, smallest', '$0.10', '$0.50'], ['Anthropic, largest', '$8', '$40'], ['OpenAI, smallest', '$0.10', '$0.50'], ['OpenAI, largest', '$8', '$40'], ['Google, smallest', '$0.10', '$0.40'], ['Google, largest', '$4', '$20']].map(([a, b, c]) => h('tr', null, h('th', { scope: 'row' }, a), h('td', null, b), h('td', null, c))))),
        h('p', { class: 'count' }, 'These are for ordinary requests. Very long ones can cost more, and every company sells sizes in between. The sums above use the OpenAI and Anthropic prices, and count 1.5 pieces to a word, which is rough.')));
    show();
  };
  draw();
  return box;
}

// Every message brings the whole chat along again.
export function reread(spec, ctx = {}) {
  let n = 10;
  const EACH = 200; // words added by one question and its answer
  const readAt = (k) => (k - 1) * EACH + 50;
  const total = (k) => Array.from({ length: k }, (_, i) => readAt(i + 1)).reduce((a, b) => a + b, 0);
  const pic = h('div', { class: 'learning' });
  const out = h('p', { class: 'after', 'aria-live': 'polite' });
  const o = h('output', null, String(n));
  const r = h('input', { type: 'range', min: 1, max: 40, step: 1, 'aria-label': 'Messages you’ve sent', oninput: () => { n = +r.value; o.textContent = String(n); draw(); ctx.done?.(); } });
  r.value = n;
  const draw = () => {
    const W = 320, H = 130, B = 20, T = 20, gap = 2, w = (W - 4) / 40;
    const y = (v) => (v / readAt(40)) * (H - B - T);
    fill(pic, h('p', { class: 'count' }, 'Words it has to read, for each message you send'),
      s('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': `Message ${n} makes it read ${number(readAt(n))} words. In all, it has read ${number(total(n))}.` },
        Array.from({ length: 40 }, (_, i) => i + 1).map((k) => s('rect', { class: k <= n ? 'column on' : 'column', x: (k - 1) * w + 1, y: H - B - y(readAt(k)), width: w - gap, height: Math.max(1, y(readAt(k))), rx: 1.5 })),
        s('line', { class: 'axis', x1: 0, x2: W, y1: H - B, y2: H - B }),
        s('text', { class: 'small', x: 1, y: H - 5 }, 'message 1'), s('text', { class: 'small', x: W - 1, y: H - 5, 'text-anchor': 'end' }, '40'),
        s('text', { class: 'big', x: Math.min(W - 2, Math.max(44, n * w)), y: H - B - y(readAt(n)) - 6, 'text-anchor': 'end' }, number(readAt(n)))));
    fill(out, 'You’ve had a chat of ', h('strong', null, `${number(n * EACH)} words`), '. To do it, the model has read ', h('strong', null, `${number(total(n))} words`), '.');
  };
  draw();
  return h('div', { class: 'reread' }, h('label', { class: 'dial' }, h('span', null, 'Messages you’ve sent: ', o), r), pic, out,
    h('p', { class: 'count' }, 'Counting 50 words from you and 150 from it each time. Companies charge less for a start that hasn’t changed, so the real bill grows more slowly than this.'));
}
