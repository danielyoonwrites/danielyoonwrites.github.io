// Hands-on parts for the first three parts: small games and experiments.
import { h, fill, rich, button, weigh, shuffle, tell, number, wait, calm } from '../dom.js?v=1';
import { say, lines } from './basic.js?v=1';
import { switcher } from './words.js?v=1';
import { store } from '../store.js?v=1';
import { SOURCES } from '../sources.js?v=1';

// Three amounts of reading, as a page, a book and a library.
export function scale(spec) {
  return h('div', { class: 'scale' }, h('ul', null, spec.rows.map((r, i) => h('li', { class: `s${i + 1}` },
    h('span', { class: 'label' }, r.label), h('strong', null, r.size), h('span', { class: 'count' }, r.shown)))),
  h('p', { class: 'after' }, rich(spec.note)));
}

// Choose the next word, and the earlier words that pull toward it get heavier.
export function pull(spec, ctx = {}) {
  const box = h('div', { class: 'pull' });
  const seen = new Set();
  let at = 0;
  const draw = () => {
    seen.add(at);
    const o = spec.options[at];
    fill(box,
      h('div', { class: 'chips' }, spec.options.map((x, i) => button(x.word, () => { at = i; draw(); }, { class: 'chip', 'aria-pressed': String(i === at) }))),
      h('p', { class: 'pulled' }, spec.words.map((w, i) => { const n = o.from.indexOf(i); return [h('span', { class: n < 0 ? 'off' : n === 0 ? 'most' : 'some' }, w), ' ']; }), h('strong', { class: 'got' }, o.word), '.'),
      h('p', { class: 'after', 'aria-live': 'polite' }, rich(o.why)),
      h('p', { class: 'count' }, spec.note));
    if (seen.size === spec.options.length) ctx.done?.();
  };
  draw();
  return box;
}

// The person is the rater. Afterward, they see what their choices would teach.
export function rater(spec, ctx = {}) {
  const box = h('div', { class: 'rater' });
  let at = 0, got = [];
  const one = () => {
    const p = spec.pairs[at];
    fill(box, h('p', { class: 'count' }, `${at + 1} of ${spec.pairs.length}`),
      h('div', { class: 'bubble you' }, h('span', { class: 'who' }, 'You'), h('p', null, p.ask)),
      h('p', { class: 'ask', tabindex: '-1' }, 'Which answer do you like better?'),
      h('ul', { class: 'choices' }, shuffle([p.a, p.b]).map((x) => h('li', null, button(x.t, () => { got.push({ picked: x.is[0], other: (x === p.a ? p.b : p.a).is[0] }); at++; at < spec.pairs.length ? one() : end(); box.querySelector('.ask, .huge')?.focus({ preventScroll: true }); }, { class: 'slip choice' })))));
  };
  const end = () => {
    const agreed = got.filter((x) => x.picked === 'agrees').length;
    const sure = got.some((x) => x.picked === 'sure');
    const long = got.some((x) => x.picked === 'long');
    const learned = [];
    if (agreed) learned.push(agreed === 3 ? 'agree with people, every time' : agreed === 2 ? 'agree with people, more often than not' : 'agree with people now and then');
    if (sure) learned.push('sound sure, even about what it can’t see');
    if (long) learned.push('go on longer');
    const line = learned.length > 1 ? `${learned.slice(0, -1).join(', ')} and ${learned[learned.length - 1]}` : learned[0];
    fill(box, h('p', { class: 'huge small', tabindex: '-1' }, 'What you taught it'),
      h('p', { class: 'after' }, learned.length ? `Your five choices nudge it to ${line}.` : 'You chose the honest answer every time, even when a kinder one was on offer. If every rater did that, the lesson would end here. They don’t.'),
      h('p', { class: 'after' }, learned.length ? 'You didn’t set out to teach it that. You just picked what felt better, and so do thousands of other people.' : 'In studies, an answer that matches somebody’s own views is more likely to be picked.'),
      button('Rate them again', () => { at = 0; got = []; one(); }, { class: 'quiet' }));
    ctx.done?.();
  };
  one();
  return box;
}

// Two students, neither of whom knows anything. One guesses.
export function gamble(spec, ctx = {}) {
  const box = h('div', { class: 'gamble' });
  let sam = null, harsh = false;
  const card = (name, how, marks, score) => h('div', { class: 'student' }, h('h2', { class: 'head' }, name), h('p', { class: 'count' }, how),
    h('div', { class: 'marks', role: 'img', 'aria-label': marks ? `${marks.filter(Boolean).length} right out of 20` : 'All left blank' }, (marks || new Array(20).fill(null)).map((m) => h('i', { class: m === null ? '' : m ? 'yes' : 'no' }))),
    h('p', { class: 'huge small' }, score === null ? '' : `${score < 0 ? '\u2212' : ''}${Math.abs(score)} ${Math.abs(score) === 1 ? 'point' : 'points'}`));
  const draw = () => {
    const right = sam ? sam.filter(Boolean).length : 0;
    const samScore = sam ? (harsh ? right - (20 - right) : right) : null;
    fill(box, h('p', { class: 'count' }, 'Each question has four choices, so a blind guess lands about one time in four.'),
      h('div', { class: 'two' }, card('Sam', 'guesses every time', sam || new Array(20).fill(null), samScore), card('Dana', 'writes “I don’t know”', null, sam ? 0 : null)),
      sam && switcher('For a wrong answer', [['no penalty', false], ['take off a point', true]], harsh, (v) => { harsh = v; draw(); ctx.done?.(); }),
      sam && h('p', { class: 'after', 'aria-live': 'polite' }, harsh
        ? (samScore < 0 ? 'Now guessing costs Sam. “I don’t know” is the better answer, and that’s what Sam would learn to write.' : 'A lucky day for Sam. Give the test again and see how often that happens.')
        : 'Sam knows nothing more than Dana does, and gets the better grade. Now change how it’s scored.'),
      button(sam ? 'Give the test again' : 'Give them the test', () => { sam = Array.from({ length: 20 }, () => Math.random() < 0.25); if (!sam.some(Boolean)) sam[Math.floor(Math.random() * 20)] = true; draw(); }, { class: sam ? 'second' : 'main' }));
  };
  draw();
  return box;
}

// The same question five times. Do the answers agree?
export function again(spec, ctx = {}) {
  const box = h('div', { class: 'again' });
  const shown = spec.sets.map(() => 0);
  const draw = () => {
    const all = shown.every((n) => n === 5);
    fill(box, spec.sets.map((x, i) => h('div', { class: 'asked' }, h('div', { class: 'bubble you' }, h('span', { class: 'who' }, 'You'), h('p', null, x.ask)),
      shown[i] > 0 && h('ol', { class: 'five', 'aria-live': 'polite' }, x.answers.slice(0, shown[i]).map((a) => h('li', null, a))),
      shown[i] < 5 && button(shown[i] ? 'Ask again in a new chat' : 'Ask it', () => { shown[i]++; draw(); box.querySelectorAll('.asked')[i].querySelector('button')?.focus({ preventScroll: true }); }, { class: 'second' }))),
    all && h('p', { class: 'ask' }, spec.ask),
    all && h('ul', { class: 'choices' }, spec.sets.map((x) => { const li = h('li', null, button(x.ask, (e) => { const b = e.currentTarget; if (b.classList.contains('right') || b.classList.contains('wrong')) return; b.classList.add(x.same ? 'wrong' : 'right'); li.append(say(!x.same, x.same ? 'Five answers, all the same. That’s a good sign.' : spec.after)); if (!x.same) ctx.done?.(); }, { class: 'slip choice' })); return li; })));
  };
  draw();
  return box;
}

// Two machines that are exactly alike. Ten questions can still crown a winner.
export function luck(spec, ctx = {}) {
  const box = h('div', { class: 'luck' });
  const ten = () => Array.from({ length: 10 }, () => Math.random() < 0.6);
  let a = null, b = null, rounds = 0, wins = { a: 0, b: 0, tie: 0 }, big = null;
  const row = (name, note, marks) => h('div', { class: 'student' }, h('h2', { class: 'head' }, name), h('p', { class: 'count' }, note),
    h('div', { class: 'marks ten', role: 'img', 'aria-label': marks ? `${marks.filter(Boolean).length} right out of 10` : 'Not tested yet' }, (marks || new Array(10).fill(null)).map((m) => h('i', { class: m === null ? '' : m ? 'yes' : 'no' }))),
    h('p', { class: 'huge small' }, marks ? `${marks.filter(Boolean).length} of 10` : ''));
  const run = () => {
    a = ten(); b = ten(); big = null; rounds++;
    const d = a.filter(Boolean).length - b.filter(Boolean).length;
    wins[d > 0 ? 'a' : d < 0 ? 'b' : 'tie']++;
    draw();
    if (rounds >= 3) ctx.done?.();
  };
  const draw = () => {
    const d = a ? a.filter(Boolean).length - b.filter(Boolean).length : 0;
    fill(box, h('div', { class: 'two' }, row('Machine A', 'told: “You’re a genius”', a), row('Machine B', 'told nothing', b)),
      a && !big && h('p', { class: 'after', 'aria-live': 'polite' }, d > 0 ? `The charm works! At least, it looks that way.` : d < 0 ? 'Now the charm seems to hurt.' : 'A tie this time.', ' ', rounds > 1 && `In ${rounds} rounds, A has won ${wins.a}, B has won ${wins.b}, and ${wins.tie} ${wins.tie === 1 ? 'was a tie' : 'were ties'}.`),
      big && h('div', { class: 'big-test', 'aria-live': 'polite' }, h('p', { class: 'huge small' }, `A: ${number(big[0])}. B: ${number(big[1])}.`), h('p', { class: 'after' }, `Out of 1,000 each, they’re only ${Math.abs(big[0] - big[1])} apart, because they’re the same machine. If someone had tried it once, seen the win, and posted it, you’d have heard of a magic phrase.`)),
      h('div', { class: 'row' }, button(a ? 'Ten more each' : 'Give them ten questions', run, { class: 'main' }),
        rounds > 1 && button('Give them 1,000 each', () => { const go = () => { let n = 0; for (let i = 0; i < 1000; i++) n += Math.random() < 0.6; return n; }; big = [go(), go()]; draw(); ctx.done?.(); }, { class: 'second' })));
  };
  draw();
  return box;
}

// Choose the better answer without knowing which request it came from.
export function blind(spec, ctx = {}) {
  const box = h('div', { class: 'blind' });
  let at = 0, got = [];
  const one = () => {
    const r = spec.rounds[at];
    fill(box, h('p', { class: 'count' }, `${at + 1} of ${spec.rounds.length}`), h('p', { class: 'ask', tabindex: '-1' }, h('strong', null, 'The job: '), r.job, ' Which would you use?'),
      h('ul', { class: 'choices' }, shuffle(['plain', 'full']).map((k) => h('li', null, button(r[k], () => { got.push(k); at++; at < spec.rounds.length ? one() : end(); box.querySelector('.ask, .huge')?.focus({ preventScroll: true }); }, { class: 'slip choice' })))));
  };
  const end = () => {
    const full = got.filter((k) => k === 'full').length;
    fill(box, h('p', { class: 'huge', tabindex: '-1' }, `${full} of ${spec.rounds.length}`),
      h('p', { class: 'after' }, full === 3 ? 'All three of your picks came from the longer request. The extra facts earned their place, and now you know it instead of hoping it.'
        : full === 0 ? 'None of your picks came from the longer request. For these jobs, you’d be better off without the extra work.'
          : `${full === 1 ? 'One' : 'Two'} of your picks came from the longer request. So the extra facts helped with some jobs and not with others, and you’d never have seen that with the labels on.`),
      h('ul', { class: 'reveal' }, spec.rounds.map((r, i) => h('li', null, h('span', { class: 'label' }, r.job), h('span', null, got[i] === 'full' ? 'You chose the longer request’s answer.' : 'You chose the one-line request’s answer.')))),
      button('Try it again', () => { at = 0; got = []; one(); }, { class: 'quiet' }));
    ctx.done?.();
  };
  one();
  return box;
}

// A real chat, one message at a time.
export function chat(spec, ctx = {}) {
  const box = h('div', { class: 'chat' });
  let n = 2;
  const draw = () => {
    const over = n >= spec.turns.length;
    fill(box, h('div', { class: 'talk', 'aria-live': 'polite' }, spec.turns.slice(0, n).map((t) => h('div', { class: `bubble ${t.who}` }, h('span', { class: 'who' }, t.who === 'you' ? 'The researchers' : 'GPT-4'), lines(t.t)))),
      over ? h('p', { class: 'after' }, rich(spec.end)) : button('Go on', () => { n = Math.min(spec.turns.length, n + 2); draw(); box.querySelector('button')?.focus({ preventScroll: true }); if (n >= spec.turns.length) ctx.done?.(); }, { class: 'main' }));
  };
  draw();
  return box;
}

// Companies in their own words.
export function quotes(spec) {
  return h('div', { class: 'quotes' }, spec.rows.map((r) => h('blockquote', { class: 'slip' }, h('p', null, `“${r.quote}”`),
    h('cite', null, r.by, ' ', h('a', { href: SOURCES[r.from].url, target: '_blank', rel: 'noopener' }, 'Read the page')))),
  h('p', { class: 'after' }, rich(spec.note)));
}

// Skills worth keeping. There are no right answers, and the list is saved.
export function keepers(spec, ctx = {}) {
  const mine = new Set(store.kept('keepers') || []);
  const note = h('p', { class: 'after', 'aria-live': 'polite' });
  const draw = () => {
    const n = mine.size;
    fill(note, n === 0 ? 'Tap the ones that matter to you. There are no right answers.' : `You’re keeping ${n}. ${n > 6 ? 'That’s a lot to keep up. Which three would you miss most?' : 'So now and then, do them without help, even when help is right there.'}`);
  };
  draw();
  return h('div', { class: 'keepers' }, h('div', { class: 'chips' }, spec.items.map((t) => {
    const b = button(t, () => { mine.has(t) ? mine.delete(t) : mine.add(t); b.setAttribute('aria-pressed', String(mine.has(t))); store.keep('keepers', [...mine]); draw(); ctx.done?.(); }, { class: 'chip', 'aria-pressed': String(mine.has(t)) });
    return b;
  })), note);
}
