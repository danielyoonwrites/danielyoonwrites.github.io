// The tiny network: one guess and one nudge, then thousands. It really learns, right here in the browser.
import { h, s, fill, button, weigh, percent, number, tell } from '../dom.js?v=1';
import { makeNet, questions, practice, practiceOne, surprise, guessLetter, invent, letter, number as place, STOP } from '../machines/net.js?v=1';
import * as load from '../load.js?v=1';
import { ready } from './words.js?v=1';

const cap = (w) => w.charAt(0).toUpperCase() + w.slice(1);

// One town, one letter at a time. Each press shows the network the right letter and nudges its numbers.
export function nudge(spec, ctx = {}) {
  const name = spec.name.toLowerCase();
  let net = makeNet();
  let at = 1, shown = null, nudges = 0;
  const box = h('div', { class: 'nudge' });

  const draw = () => {
    const over = at >= name.length;
    const list = guessLetter(net, name.slice(0, at));
    const right = place(name[at]);
    const top = list.filter((x) => x.i !== STOP).slice(0, 3);
    const rows = over ? [] : (top.some((x) => x.i === right) ? top : [...top, list.find((x) => x.i === right)]);
    fill(box,
      h('p', { class: 'spell', 'aria-label': `So far: ${cap(name.slice(0, at))}` },
        h('span', { class: 'seen' }, cap(name.slice(0, at))),
        over ? null : h('span', { class: `next${shown ? ' shown' : ''}` }, shown ? name[at] : '')),
      !over && [
        h('p', { class: 'ask' }, shown ? h('span', null, 'The right letter was ', h('strong', null, `“${name[at]}.”`), ' One nudge took its chance from ', h('strong', null, percent(shown.before)), ' to ', h('strong', null, percent(shown.after)), '.') : 'What comes next? Its best guesses, and the right one:'),
        h('ul', { class: 'guesses' }, rows.map((x) => h('li', { class: `guess-row still${x.i === right ? ' right-one' : ''}` },
          weigh(h('span', { class: 'w' }, letter(x.i)), x.share), h('span', { class: 'n' }, percent(x.share), x.i === right && h('span', { class: 'tag' }, 'right')),
          h('i', { class: 'stroke', style: { width: `${Math.max(1, x.share * 100)}%` } })))),
        shown
          ? button(at + 1 < name.length ? 'Next letter' : 'Finish the town', () => { at++; shown = null; draw(); }, { class: 'main' })
          : button('Nudge it toward the right letter', () => {
            shown = practiceOne(net, new Array(net.back).fill(STOP).concat([...name.slice(0, at)].map(place)).slice(-net.back), right);
            nudges++;
            if (nudges >= 2) ctx.done?.();
            tell(`One nudge took the letter ${name[at]} from ${percent(shown.before)} to ${percent(shown.after)}.`);
            draw();
          }, { class: 'main' })],
      over && [h('p', { class: 'after' }, `That was ${nudges} nudges for one town. The list has thousands of towns, and it goes through them again and again.`),
        button('Start over with new random numbers', () => { net = makeNet({ seed: Math.floor(Math.random() * 1e9) }); at = 1; shown = null; nudges = 0; draw(); }, { class: 'quiet' })]);
  };
  draw();
  return box;
}

const STAGES = [0, 100, 500, 2000, 4000];

// Thousands of rounds, with the towns it makes up along the way.
export function train(spec, ctx = {}) {
  return ready(load.towns, 'Getting the list of American towns. One moment.', (towns) => {
    const real = new Set(towns.map((t) => t.toLowerCase()));
    let net, quiz, done, running = false, history, stages;
    const count = h('p', { class: 'huge small' });
    const go = button('Practice', () => (running ? stop() : start()), { class: 'main' });
    const chart = h('div', { class: 'learning' });
    const list = h('ol', { class: 'stages' });
    const last = h('div', { class: 'row' });
    const box = h('div', { class: 'train' }, count, h('div', { class: 'row' }, go), chart, list, last);

    const some = (n) => { const out = []; for (let i = 0; i < 60 && out.length < n; i++) { const t = invent(net, { dial: 0.6 }); if (t.length > 3 && !out.includes(t)) out.push(t); } return out; };
    const mark = () => { stages.push({ n: done, made: some(4) }); drawStages(); };
    const drawStages = () => fill(list, stages.map((x) => h('li', null, h('span', { class: 'count' }, x.n ? `After ${number(x.n)} rounds` : 'Before any practice'), h('p', { class: 'towns' }, x.made.map((t, i) => [i ? ', ' : '', cap(t)])))));
    const typical = () => Math.exp(-surprise(net, quiz, 1200)); // the chance it usually gives the right letter

    function plot() {
      const W = 320, H = 120, L = 4, R = 74, T = 18, B = 22;
      const x = (n) => L + (n / 4000) * (W - L - R);
      const y = (v) => H - B - ((v - 0.03) / 0.11) * (H - T - B);
      const now = history[history.length - 1];
      fill(chart, h('p', { class: 'count' }, 'The chance it gives the right letter, on a typical guess'),
        s('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': `It started at ${percent(history[0].v)}. After ${number(now.n)} rounds it’s ${percent(now.v)}.` },
          s('line', { class: 'axis', x1: L, x2: W - R, y1: H - B, y2: H - B }),
          s('text', { class: 'small', x: L, y: H - 6 }, '0 rounds'),
          s('text', { class: 'small', x: W - R, y: H - 6, 'text-anchor': 'middle' }, '4,000'),
          s('polyline', { class: 'curve', points: history.map((p) => `${x(p.n).toFixed(1)},${y(p.v).toFixed(1)}`).join(' ') }),
          s('circle', { class: 'dot', cx: x(now.n), cy: y(now.v), r: 5 }),
          s('text', { class: 'big', x: x(now.n) + 10, y: y(now.v) + 7 }, percent(now.v))));
    }

    function fresh() {
      net = makeNet({ seed: 7 }); quiz = questions(towns, net.back); done = 0; stages = [];
      history = [{ n: 0, v: typical() }];
      count.textContent = '0 rounds';
      fill(last);
      mark(); plot();
    }
    const say = () => { count.textContent = `${number(done)} rounds`; };

    function round() {
      if (!running) return;
      if (!box.isConnected) { stop(); return; }
      const until = performance.now() + 14;
      while (performance.now() < until && done < 4000) {
        practice(net, quiz, { batch: 32, rate: 0.01 * Math.max(0.12, 1 - done / 4500) });
        done++;
        if (STAGES.includes(done)) mark();
        if (done === 500) ctx.done?.();
        if (done % 100 === 0) { history.push({ n: done, v: typical() }); plot(); break; }
      }
      say();
      if (done >= 4000) { finish(); return; }
      requestAnimationFrame(round);
    }
    function start() { if (done >= 4000) fresh(); running = true; go.textContent = 'Pause'; requestAnimationFrame(round); }
    function stop() { running = false; go.textContent = 'Keep going'; }
    function finish() {
      running = false;
      go.textContent = 'Start again from nothing';
      go.className = 'quiet';
      const made = h('p', { class: 'towns big', 'aria-live': 'polite' });
      const more = () => fill(made, some(5).map((t, i) => [i ? ', ' : '', cap(t), real.has(t) && h('span', { class: 'tag' }, 'a real town')]));
      more();
      fill(last, h('div', { class: 'more-towns' }, made, button('Make up five more', more, { class: 'main' })));
      tell(`Done. After 4,000 rounds it makes up towns like ${stages[stages.length - 1].made.map(cap).join(', ')}.`);
    }
    fresh();
    return box;
  });
}
