// Hands-on parts about words: the word machine, the piece reader, the map of meanings, and the books.
import { h, fill, rich, button, weigh, percent, wait, calm, tell, shuffle, number } from '../dom.js?v=1';
import * as M from '../machines/nextword.js?v=1';
import { cutUp } from '../machines/pieces.js?v=1';
import { nearest, sum, lean } from '../machines/meaning.js?v=1';
import * as load from '../load.js?v=1';
import { say } from './basic.js?v=1';
import { MAP } from '../../data/map.js?v=1';

// Shows a short "getting ready" line, then the real thing. If a file doesn't load, says what to do.
export function ready(promise, text, make) {
  const box = h('div', { class: 'ready' }, h('p', { class: 'count' }, text));
  const go = () => promise().then((x) => fill(box, make(x))).catch(() => fill(box,
    h('p', { class: 'after' }, 'This part didn’t load. Check your connection, then try again.'),
    button('Try again', () => { fill(box, h('p', { class: 'count' }, text)); go(); }, { class: 'main' })));
  go();
  return box;
}

// ---- The word machine ----
// tools: which controls to show. Any of 'write', 'why', 'back', 'dial', 'books', 'type'.
export function machine(spec, ctx = {}) {
  const tools = new Set(spec.tools || []);
  const start = M.cut(spec.start);
  let words = [...start];
  let back = spec.back || 2;
  let dial = spec.dial ?? 1;
  let asking = spec.why || false;   // when true, tapping a word shows its lines
  let one = spec.one || false;      // when true, it has read only the first book
  let full = null, failed = false, busy = false, opened = null;
  let later = null;                 // something tapped before the books had loaded

  const sofar = h('p', { class: 'sofar', 'aria-live': 'polite' });
  const list = h('ul', { class: 'guesses' });
  const above = h('div', { class: 'above' }); // the dial goes here, right over the words it changes
  const under = h('div', { class: 'under' });
  const controls = h('div', { class: 'controls' });
  const books = () => (one ? M.onlyFirst(full) : full);

  function sentence() {
    const text = [];
    words.forEach((w, i) => {
      const seen = i >= words.length - back;
      const gap = i && !/^[,.;:!?]$/.test(w) ? ' ' : '';
      text.push(gap, h('span', { class: seen ? 'seen' : 'gone' }, i === 0 ? w[0].toUpperCase() + w.slice(1) : w));
    });
    fill(sofar, text, ' ', h('span', { class: 'gap', 'aria-hidden': 'true' }));
  }

  // Before the books are in, all it can show is the first list, for the words it starts with.
  const answer = () => (full ? M.guess(books(), words, back) : words.length === start.length ? spec.first : null);
  const withBooks = (act) => { if (full) act(); else { later = act; draw(); } };

  function draw() {
    sentence();
    const g = answer();
    if (!g || later) {
      fill(under, failed ? [h('p', { class: 'after' }, 'The two books didn’t load. Check your connection, then try again.'), button('Try again', () => { failed = false; draw(); fetchBooks(); }, { class: 'main' })]
        : h('p', { class: 'count', role: 'status' }, 'Reading two books. One moment.'));
      if (!g) fill(list);
      return;
    }
    const shaped = M.reshape(g.list, dial);
    const most = spec.rows || 6;
    fill(list, shaped.slice(0, most).map((x) => {
      const word = weigh(h('span', { class: 'w' }, x.word), x.share);
      const b = h('button', { type: 'button', class: 'guess-row', 'aria-label': `${x.word}, ${percent(x.share)}${asking ? '. Show the lines.' : '. Add it.'}`, 'aria-expanded': asking ? String(opened === x.word) : null },
        word, h('span', { class: 'n' }, percent(x.share)), h('i', { class: 'stroke', style: { width: `${Math.max(1, x.share * 100)}%` } }));
      b.addEventListener('click', () => (asking ? why(x, g) : put(x.word)));
      return h('li', null, b, asking && opened === x.word && lines(x, g));
    }));
    const more = g.list.length - most;
    fill(under,
      !g.list.length && h('p', { class: 'after' }, 'It has never seen those words, so it has nothing to say. Try another start.'),
      more > 0 && h('p', { class: 'count' }, `and ${number(more)} more ${more === 1 ? 'word' : 'words'} it has seen here`),
      g.list.length > 0 && g.back < Math.min(back, words.length) && h('p', { class: 'after' }, `It has never seen those ${back === 3 ? 'three' : 'two'} words together, so it looked back at fewer.`));
    if (!tools.size) return;
    if (tools.has('dial') && !above.firstChild) above.append(turn());
    fill(controls,
      tools.has('write') && h('div', { class: 'row' },
        button('Let it write', () => write(), { class: 'main' }),
        words.length > start.length && button('Start over', () => { words = [...start]; opened = null; draw(); }, { class: 'second' })),
      !tools.has('write') && words.length > start.length && button('Start over', () => { words = [...start]; opened = null; draw(); }, { class: 'second' }),
      tools.has('why') && switcher('Tap a word to', [['add it', false], ['see why', true]], asking, (v) => { asking = v; opened = null; draw(); }),
      tools.has('books') && switcher('It has read', [['the first book', true], ['both books', false]], one, (v) => { one = v; opened = null; draw(); ctx.done?.(); }),
      tools.has('back') && switcher('It looks back', [['1 word', 1], ['2 words', 2], ['3 words', 3]], back, (v) => { back = v; draw(); }));
  }

  function turn() {
    const word = () => (dial < 0.05 ? 'always the likeliest' : dial < 0.7 ? 'plays it safe' : dial <= 1.2 ? 'as the books have it' : 'takes chances');
    const out = h('output', null, word());
    const range = h('input', { type: 'range', min: 0, max: 2, step: 0.1, 'aria-label': 'The dial', oninput: () => {
      dial = +range.value; out.textContent = word(); range.setAttribute('aria-valuetext', word());
      const shaped = M.reshape(answer().list, dial).slice(0, spec.rows || 6);
      [...list.children].forEach((li, i) => { const x = shaped[i]; if (!x) return; weigh(li.querySelector('.w'), x.share); li.querySelector('.n').textContent = percent(x.share); li.querySelector('.stroke').style.width = `${Math.max(1, x.share * 100)}%`; });
      ctx.done?.();
    } });
    range.value = dial;
    return h('label', { class: 'dial' }, h('span', null, 'The dial: ', out), range);
  }

  function lines(x) {
    const from = M.places(books(), words, Math.min(answer().back, back)).filter((i) => books().ids[i] === x.id);
    const show = from.length > 3 ? [from[0], from[Math.floor(from.length / 2)], from[from.length - 1]] : from;
    return h('div', { class: 'slip lines-from' },
      h('p', { class: 'count' }, `${number(from.length)} ${from.length === 1 ? 'time' : 'times'} in ${one ? 'the book' : 'the two books'}${from.length > 3 ? '. Three of them:' : ''}`),
      show.map((i) => { const l = M.line(full, i, answer().back); return h('blockquote', null, h('p', null, l.before, h('mark', null, l.match, h('b', null, l.word)), l.after), h('cite', null, `${l.chapter.book}, chapter ${l.chapter.roman}`)); }));
  }
  function why(x) { withBooks(() => { opened = opened === x.word ? null : x.word; draw(); ctx.done?.(); }); }

  function put(word) { if (busy) return; words.push(word); draw(); ctx.done?.(); }

  async function write() {
    if (busy) return;
    if (!full) { withBooks(write); return; }
    busy = true;
    const most = 22, min = words.length + 4;
    for (let i = 0; i < most; i++) {
      const g = M.guess(books(), words, back);
      if (!g.list.length) break;
      const next = M.pick(M.reshape(g.list, dial));
      words.push(next.word);
      draw();
      if (!calm()) await wait(170);
      if (!box.isConnected) { busy = false; return; }
      if (/[.!?]/.test(next.word) && words.length > min) break;
    }
    busy = false;
    tell(M.join(words));
    ctx.done?.();
  }

  const typed = tools.has('type') && h('form', { class: 'typed', onsubmit: (e) => {
    e.preventDefault();
    const w = M.cut(box.querySelector('input[type=text]').value);
    if (!w.length) return;
    start.length = 0; start.push(...w.slice(-12)); words = [...start]; opened = null; draw();
  } }, h('label', { for: 'start-with' }, 'Start with your own words'), h('div', { class: 'row' }, h('input', { type: 'text', id: 'start-with', autocomplete: 'off', placeholder: 'I wish' }), h('button', { type: 'submit', class: 'second' }, 'Use these')));

  const box = h('div', { class: 'machine' }, sofar, above, list, under, controls, typed);
  const fetchBooks = () => load.books().then((b) => { full = b; const act = later; later = null; if (act) act(); else draw(); }, () => { failed = true; if (!answer() || later) draw(); });
  draw();
  fetchBooks();
  return box;
}

// A row of two or three choices, with one of them on.
export function switcher(label, options, value, change) {
  return h('div', { class: 'switch', role: 'group', 'aria-label': label }, h('span', { class: 'label' }, label),
    h('span', { class: 'set' }, options.map(([text, v]) => button(text, () => change(v), { 'aria-pressed': String(v === value) }))));
}

// The machine writes one line looking back one word, one with two, one with three.
export function threeLines(spec, ctx = {}) {
  return ready(load.books, 'Reading two books. One moment.', (books) => {
    const box = h('div', { class: 'three' });
    const start = M.cut(spec.start || 'Alice');
    const draw = () => {
      fill(box, [1, 2, 3].map((back) => {
        let line = [];
        for (let i = 0; i < 12 && line.length < 9; i++) line = M.write(books, start, { back, most: 20, least: 8 });
        return h('div', { class: 'made' }, h('h2', { class: 'head' }, `It looks back ${['one word', 'two words', 'three words'][back - 1]}`), h('p', { class: 'slip' }, M.join(line)));
      }), button('Write three more', () => { draw(); ctx.done?.(); }, { class: 'main' }));
    };
    draw();
    return box;
  });
}

// ---- The piece reader ----
export function pieces(spec, ctx = {}) {
  return ready(load.pieces, 'Getting the real list of pieces: 199,998 of them. One moment.', (list) => {
    let ids = Boolean(spec.numbers);
    const out = h('div', { class: 'pieces', 'aria-live': 'polite' });
    const count = h('p', { class: 'huge small' });
    const input = h('textarea', { id: 'cut-this', rows: spec.rows || 2, placeholder: spec.hint, spellcheck: 'false', autocapitalize: 'off', oninput: () => { draw(); ctx.done?.(); } });
    input.value = spec.start || '';
    const draw = () => {
      const got = cutUp(list, input.value);
      const shown = got.slice(0, 400);
      fill(out, shown.map((p) => h('span', { class: 'piece' },
        h('span', { class: 'bit' }, p.whole ? (p.text.replace(/^ /, '').replace(/\n/g, '\u21B5') || '\u00a0') : h('em', null, 'part of a letter')),
        ids && h('span', { class: 'id' }, p.id))));
      const words = (input.value.match(/\S+/g) || []).length;
      count.textContent = `${number(got.length)} ${got.length === 1 ? 'piece' : 'pieces'}`;
      note.textContent = `${number(words)} ${words === 1 ? 'word' : 'words'}, ${number([...input.value].length)} letters and spaces${got.length > 400 ? '. The first 400 pieces are shown.' : ''}`;
    };
    const note = h('p', { class: 'count' });
    const show = h('div', null);
    const flip = () => fill(show, switcher('Show', [['the pieces', false], ['what it sees', true]], ids, (v) => { ids = v; flip(); draw(); ctx.done?.(); }));
    flip();
    draw();
    return h('div', { class: 'cutter' },
      h('label', { for: 'cut-this' }, spec.label || 'Type anything'), input,
      spec.tries && h('div', { class: 'chips' }, spec.tries.map((t) => button(t, () => { input.value = t; draw(); ctx.done?.(); }, { class: 'chip' }))),
      count, note, out, show);
  });
}

// ---- Meaning as numbers ----
export function map(spec, ctx = {}) {
  return ready(load.meanings, 'Laying out the words. One moment.', (set) => {
    const note = h('p', { class: 'after', 'aria-live': 'polite' }, 'Tap a word to see the words closest to it in meaning.');
    const spots = Object.entries(MAP.at).map(([word, [x, y]]) => {
      const b = button(word, () => {
        const near = nearest(set, set.of(word), { most: 60, skip: [word] }).filter((n) => MAP.at[n.word]).slice(0, 4);
        spots.forEach((s) => { const n = near.findIndex((k) => k.word === s.textContent); s.classList.toggle('on', s === b); s.classList.toggle('near', n >= 0); s.classList.toggle('far', s !== b && n < 0); });
        fill(note, 'Closest to ', h('strong', null, word), ' on this map: ', near.map((n, i) => [i ? ', ' : '', n.word]), '.');
        ctx.done?.();
      }, { class: 'place', style: { left: `${(x / MAP.w) * 100}%`, top: `${(y / MAP.h) * 100}%` } });
      return b;
    });
    // Drawn a little taller than its own shape, so every word is high enough for a finger.
    return h('div', { class: 'mapbox' }, h('div', { class: 'map', style: { 'aspect-ratio': `${MAP.w} / ${MAP.h * 1.15}` } }, spots), note);
  });
}

export function near(spec, ctx = {}) {
  return ready(load.meanings, 'Getting the words ready. One moment.', (set) => {
    let word = spec.start;
    const list = h('ul', { class: 'guesses', 'aria-live': 'polite' });
    const chips = h('div', { class: 'chips' });
    const draw = () => {
      fill(chips, spec.words.map((w) => button(w, () => { word = w; draw(); ctx.done?.(); }, { class: 'chip', 'aria-pressed': String(w === word) })));
      fill(list, nearest(set, set.of(word), { most: 6, skip: [word] }).map((n) => h('li', { class: 'guess-row still' }, weigh(h('span', { class: 'w' }, n.word), Math.max(0, n.close - 0.4)), h('span', { class: 'n' }, n.close.toFixed(2)), h('i', { class: 'stroke', style: { width: `${Math.max(1, n.close * 100)}%` } }))));
    };
    draw();
    return h('div', { class: 'near' }, chips, list, h('p', { class: 'count' }, '1.00 would be the very same direction. The heavier the word, the closer.'));
  });
}

// "king is to man as ? is to woman"
export function sums(spec, ctx = {}) {
  return ready(load.meanings, 'Getting the words ready. One moment.', (set) => {
    const box = h('div', { class: 'sums' });
    let at = 0;
    const done = new Set();
    const draw = (shown) => {
      const [a, b, c] = spec.sums[at];
      const got = sum(set, a, b, c, 3);
      fill(box,
        h('p', { class: 'sofar' }, `${b} \u2212 ${a} + ${c} = `, shown ? h('strong', { class: 'got' }, got[0].word) : h('span', { class: 'gap' })),
        h('p', { class: 'after' }, `Start at “${b}.” Take away “${a}.” Add “${c}.” Where do you land?`),
        !shown && button('Work it out', () => { done.add(at); draw(true); if (done.size > 1) ctx.done?.(); }, { class: 'main' }),
        shown && h('p', { class: 'after' }, `The closest of the ${set.words.length} words in this set, not counting the three you used. Next came ${got[1].word} and ${got[2].word}.`),
        h('div', { class: 'chips' }, spec.sums.map((x, i) => button(`${x[1]} \u2212 ${x[0]} + ${x[2]}`, () => { at = i; draw(done.has(i)); }, { class: 'chip', 'aria-pressed': String(i === at) }))));
    };
    draw(false);
    return box;
  });
}

// Which way does a job lean, toward "he" or toward "she"? Guess, then see what the numbers say.
export function leaning(spec, ctx = {}) {
  return ready(load.meanings, 'Getting the words ready. One moment.', (set) => {
    const box = h('div', { class: 'leaning' });
    const rows = spec.words.map((w) => ({ w, x: lean(set, w) })).sort((a, b) => b.x - a.x);
    const top = Math.max(...rows.map((r) => Math.abs(r.x)));
    fill(box, h('p', { class: 'ask' }, rich(spec.ask)), button('Show the numbers', () => {
      fill(box, h('div', { class: 'lean-head', 'aria-hidden': 'true' }, h('span', null, 'closer to “he”'), h('span', null, 'closer to “she”')),
        h('ul', { class: 'lean' }, rows.map((r) => h('li', null, h('span', { class: 'word' }, r.w), h('span', { class: 'unseen' }, r.x < 0 ? ' leans to he' : ' leans to she'),
          h('span', { class: 'rail' }, h('i', { style: { left: `${50 + (r.x / top) * 46}%` } }))))),
        h('p', { class: 'after', tabindex: '-1' }, rich(spec.after)));
      ctx.done?.();
    }, { class: 'main' }));
    return box;
  });
}

// ---- Looking back ----
// A sentence with its words covered. Uncover as few as you need, then choose the next word.
export function uncover(spec, ctx = {}) {
  let open = 0;
  const box = h('div', { class: 'uncover' });
  const after = h('div', { class: 'answer', 'aria-live': 'polite' });
  const words = spec.words.map((w, i) => {
    const b = button('\u00a0'.repeat(Math.max(3, w.length)), () => {
      if (b.classList.contains('open')) return;
      b.classList.add('open'); b.textContent = w; b.removeAttribute('aria-label'); open++;
      count.textContent = `${open} uncovered`;
    }, { class: 'cover-word', 'aria-label': `Covered word ${i + 1}` });
    return b;
  });
  const count = h('p', { class: 'count' }, 'None uncovered yet');
  const choice = h('div', { class: 'row' }, spec.options.map((o) => button(o, () => {
    const ok = o === spec.right;
    words.forEach((b, i) => { b.textContent = spec.words[i]; b.classList.add('open'); b.removeAttribute('aria-label'); b.classList.toggle('mattered', spec.need.includes(i)); });
    choice.remove();
    fill(after, say(ok, `The word is **${spec.right}**. ${spec.after(open, spec.words.length)}`));
    ctx.done?.();
  }, { class: 'second' })));
  return fill(box, h('p', { class: 'ask' }, rich(spec.ask)), h('p', { class: 'covered' }, words.map((b) => [b, ' ']), h('span', { class: 'gap' })), count, choice, after);
}

// What does "it" mean? The answer flips with the ending.
export function pointer(spec, ctx = {}) {
  const box = h('div', { class: 'pointer' });
  const solved = new Set();
  let end = 0;
  const draw = () => {
    const e = spec.ends[end];
    const note = h('div', { class: 'answer', 'aria-live': 'polite' });
    const parts = spec.words.map((w) => {
      if (!spec.can.includes(w)) return [w === 'it' ? h('mark', null, 'it') : w, ' '];
      const b = button(w, () => {
        const ok = w === e.means;
        b.classList.add(ok ? 'ring' : 'miss');
        fill(note, say(ok, ok ? e.yes : e.no));
        if (ok) { solved.add(end); if (solved.size === spec.ends.length) { note.append(h('p', { class: 'after' }, rich(spec.after))); ctx.done?.(); } }
      }, { class: `tap${solved.has(end) && w === e.means ? ' ring' : ''}` });
      return [b, ' '];
    });
    fill(box, switcher('Ending', spec.ends.map((x, i) => [x.word, i]), end, (v) => { end = v; draw(); }),
      h('p', { class: 'slip text big' }, parts, h('strong', null, e.word), '.'), h('p', { class: 'count' }, 'Tap the word that “it” stands for.'), note);
  };
  draw();
  return box;
}

// ---- The game: is it in the book? ----
export function inBook(spec, ctx = {}) {
  return ready(load.books, 'Opening the books. One moment.', (books) => {
    const items = shuffle(spec.lines);
    const box = h('div', { class: 'inbook' });
    let at = 0, right = 0;
    const one = () => {
      const it = items[at];
      const real = M.inBooks(books, it.text);
      const after = h('div', { class: 'answer', 'aria-live': 'polite' });
      const reply = (yes) => {
        const ok = yes === real;
        if (ok) right++;
        const next = button(at + 1 < items.length ? 'Next line' : 'How did I do?', () => { at++; at < items.length ? one() : end(); }, { class: 'main' });
        fill(after, h('p', { class: `because ${ok ? 'good' : 'bad'}` }, h('span', { class: `mark ${real ? 'yes' : 'no'}` }, real ? 'It’s in the book' : 'The machine made it up'), ' ', real ? `Lewis Carroll wrote it. It’s in ${it.where}.` : 'Every few words really do follow each other somewhere in the books. The sentence doesn’t exist.'), next);
        next.focus({ preventScroll: true });
      };
      fill(after, h('div', { class: 'row' }, button('It’s in the book', () => reply(true), { class: 'second' }), button('Made up', () => reply(false), { class: 'second' })));
      fill(box, h('p', { class: 'count' }, `${at + 1} of ${items.length}`), h('p', { class: 'slip big' }, it.text), after);
    };
    const end = () => { fill(box, h('p', { class: 'huge' }, `${right} of ${items.length}`), h('p', { class: 'after' }, rich(spec.end(right, items.length))), button('Play again', () => { at = 0; right = 0; one(); }, { class: 'quiet' })); ctx.done?.(); };
    one();
    return box;
  });
}

// ---- Checking claims against the real books ----
export function bookCheck(spec, ctx = {}) {
  return ready(load.books, 'Opening the books. One moment.', (books) => {
    let at = 0;
    const box = h('div', { class: 'bookcheck' });
    const one = () => {
      const c = spec.claims[at];
      const input = h('input', { type: 'search', id: 'find-in-books', autocomplete: 'off', value: '' });
      const found = h('div', { class: 'found', 'aria-live': 'polite' });
      const look = () => {
        const q = input.value.trim().toLowerCase().replace(/'/g, '\u2019');
        if (q.length < 3) { fill(found); return; }
        const hits = books.paragraphs.filter((p) => p.text.toLowerCase().includes(q));
        fill(found, h('p', { class: 'count' }, hits.length ? `${number(hits.length)} ${hits.length === 1 ? 'place' : 'places'} in the two books` : 'Not in either book'),
          hits.slice(0, 3).map((p) => { const i = p.text.toLowerCase().indexOf(q); let a = Math.max(0, i - 130); while (a > 0 && p.text[a - 1] !== ' ') a--; let z = Math.min(p.text.length, i + q.length + 130); while (z < p.text.length && p.text[z] !== ' ') z++; const ch = books.chapters[p.chapter];
            return h('blockquote', { class: 'slip' }, h('p', null, a ? '\u2026' : '', p.text.slice(a, i), h('mark', null, p.text.slice(i, i + q.length)), p.text.slice(i + q.length, z), z < p.text.length ? '\u2026' : ''), h('cite', null, `${ch.book}, chapter ${ch.roman}`)); }));
      };
      input.addEventListener('input', look);
      const after = h('div', { class: 'answer', 'aria-live': 'polite' });
      fill(after, h('div', { class: 'row' }, spec.verdicts.map(([id, label]) => button(label, () => {
        const ok = id === c.verdict;
        const next = button(at + 1 < spec.claims.length ? 'Next claim' : 'Finish', () => { at++; at < spec.claims.length ? one() : end(); }, { class: 'main' });
        fill(after, say(ok, `${ok ? '' : `**${spec.verdicts.find((v) => v[0] === c.verdict)[1]}.** `}${c.because}`), next);
      }, { class: 'second' }))));
      fill(box, h('p', { class: 'count' }, `Claim ${at + 1} of ${spec.claims.length}`), h('div', { class: 'bubble it' }, h('span', { class: 'who' }, 'AI'), h('p', null, c.text)),
        h('label', { for: 'find-in-books' }, 'Search the real books'), input, h('div', { class: 'chips' }, c.tries.map((t) => button(t, () => { input.value = t; look(); }, { class: 'chip' }))), found, after);
    };
    const end = () => { fill(box, h('p', { class: 'after big' }, rich(spec.end)), button('Do it again', () => { at = 0; one(); }, { class: 'quiet' })); ctx.done?.(); };
    one();
    return box;
  });
}
