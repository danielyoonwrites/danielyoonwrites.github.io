// How to use each hands-on part, the way a person would. This runs inside the page: app-test.mjs sends it there.
// It gives back { done, text }: whether the Next button filled in, and everything the screen says afterward.
export async function use([id, at, v]) {
  const { lesson } = await import(`./js/lessons/index.js?v=${v}`);
  const step = lesson(id).steps[at - 1], spec = step.ask || step.do, kind = step.ask ? 'pick' : spec.kind;
  const until = async (ok, what) => { for (let i = 0; i < 1200; i++) { const x = ok(); if (x) return x; await new Promise((f) => setTimeout(f, 25)); } throw new Error(`${kind}: waited for ${what}`); };
  const desk = await until(() => { const d = document.querySelector('.lesson > .desk'); return d && !/One moment/.test(d.textContent) && d; }, 'it to load');
  const all = (q) => [...desk.querySelectorAll(q)], one = (q) => desk.querySelector(q);
  const press = (el, what) => { if (!el) throw new Error(`${kind}: nothing to press for ${what}`); el.click(); return el; };
  const called = (name) => all('button, [role=button]').find((b) => !b.hidden && (name instanceof RegExp ? name.test(b.textContent.trim()) : b.textContent.trim() === name));
  const tap = (name) => press(called(name), name);
  const slide = (el, to) => { el.value = to; el.dispatchEvent(new Event('input', { bubbles: true })); };
  const type = (el, text) => { el.value = text; el.dispatchEvent(new Event('input', { bubbles: true })); };
  const plain = (t) => String(t).replace(/\*/g, '');
  const need = (ok, what) => { if (!ok) throw new Error(`${kind}: ${what}`); };
  const seen = []; // what the screens in the middle said

  const ways = {
    pick() {
      const wrong = spec.options.find((o) => !o.right), right = spec.options.filter((o) => o.right);
      need(right.length === 1, 'has one right answer');
      tap(plain(wrong.text)); need(/Not quite/.test(one('.because').textContent), 'a wrong answer says so');
      need(called(plain(right[0].text)).getAttribute('aria-disabled') !== 'true', 'the others stay open');
      tap(plain(right[0].text)); need(one('.because.good')?.textContent.startsWith('Yes'), 'the right answer says so');
    },
    sort() {
      for (let i = 0; i < spec.items.length; i++) {
        const said = one('.slip.big > p').textContent, it = spec.items.find((x) => plain(x.text) === said);
        need(it, `knows “${said}”`);
        const right = [it.bin].flat(), bin = i === 0 ? spec.bins.find((b) => !right.includes(b.id)) || spec.bins[0] : spec.bins.find((b) => right.includes(b.id));
        tap(bin.label);
        need(one('.because').textContent.startsWith(right.includes(bin.id) ? 'Yes' : 'Not quite'), 'judges it');
        seen.push(one('.answer').textContent);
        press(one('.answer .main'), 'the next one');
      }
      need(all('.sorted li').length === spec.items.length, 'shows them all at the end');
    },
    spot() {
      const parts = spec.text.flat().filter((t) => typeof t !== 'string');
      for (const p of parts) { tap(p.t); seen.push(one('.after').textContent); }
      need(!called(/^Show me/), 'has nothing left to show');
    },
    compare() { for (const r of spec.rows) { tap(r.label); seen.push(one('.body').textContent); } },
    build() { for (const p of spec.parts) { tap(p.label); seen.push(one('.bubble.it').textContent); } },
    guess() { slide(one('input[type=range]'), spec.min); tap('That’s my guess'); need(one('.huge.real'), 'shows the real one'); },
    trim() { for (const l of spec.lines) tap(plain(l.t)); },
    machine() {
      if (spec.tools?.includes('dial')) { slide(one('.dial input'), 2); slide(one('.dial input'), 0); need(/likeliest/.test(one('.dial').textContent), 'names the dial'); }
      if (spec.tools?.includes('books')) { tap('the first book'); tap('both books'); }
      press(one('.guess-row'), 'a word');
      if (spec.why) need(one('.lines-from mark'), 'shows the lines');
    },
    threeLines() { tap('Write three more'); need(all('.made .slip').length === 3, 'writes three lines'); },
    pieces() { if (spec.tries) for (const t of spec.tries) { tap(t); need(all('.piece').length > 0, 'cuts it up'); } tap('what it sees'); need(all('.id').length > 0, 'shows the numbers'); },
    map() { press(one('.place'), 'a word'); need(all('.place.near').length === 4, 'shows four near it'); },
    near() { for (const w of spec.words) { tap(w); need(all('.guess-row').length === 6, `six words near ${w}`); } },
    leaning() { tap('Show the numbers'); need(all('.lean li').length === spec.words.length, 'shows every word'); },
    uncover() { press(all('.cover-word')[0], 'a word'); press(all('.cover-word')[1], 'a word'); tap(spec.right); },
    pointer() { spec.ends.forEach((e) => { tap(e.word); press(all('.tap').find((b) => b.textContent !== e.means), 'the wrong word'); need(/Not quite/.test(one('.answer').textContent), 'a wrong one says so'); press(all('.tap').find((b) => b.textContent === e.means), 'the right word'); }); },
    inBook() { for (let i = 0; i < spec.lines.length; i++) { const real = Boolean(spec.lines.find((l) => l.text === one('.slip.big').textContent).where); tap(real ? 'It’s in the book' : 'Made up'); need(one('.because.good'), 'knows which is which'); press(one('.answer .main'), 'the next one'); } need(/5 of 5|6 of 6/.test(desk.textContent), 'counts them'); },
    bookCheck() { for (const c of spec.claims) { for (const t of c.tries) { tap(t); seen.push(`${t}: ${one('.found .count').textContent}`); } tap(spec.verdicts.find((x) => x[0] === c.verdict)[1]); need(one('.because.good'), 'agrees with the verdict'); press(one('.answer .main'), 'the next claim'); } },
    nudge() { for (let i = 1; i < spec.name.length; i++) { press(one('.main'), 'a nudge'); need(one('.right-one'), 'marks the right letter'); press(one('.main'), 'the next letter'); } need(/nudges for one town/.test(desk.textContent), 'finishes the town'); },
    async train() { tap('Practice'); await until(() => called('Make up five more'), 'the practice to finish'); need(all('.stages li').length === 5, 'keeps five stages'); },
    pull() { for (const o of spec.options) { tap(o.word); seen.push(one('.after').textContent); } },
    rater() { for (const p of spec.pairs) tap([p.a, p.b].find((x) => x.is[0] === 'agrees' || x.is[0] === 'sure' || x.is[0] === 'long')?.t || p.a.t); need(/What you taught it/.test(desk.textContent), 'sums it up'); },
    gamble() { tap('Give them the test'); tap('take off a point'); },
    again() { spec.sets.forEach((x, i) => { for (let n = 0; n < 5; n++) press(all('.asked')[i].querySelector('button'), 'another answer'); }); need(all('.five li').length === 10, 'shows ten answers'); press(all('.choice').find((b) => b.textContent === spec.sets.find((x) => !x.same).ask), 'the answer'); },
    luck() { tap('Give them ten questions'); tap('Ten more each'); tap('Ten more each'); seen.push(one('.after').textContent); tap('Give them 1,000 each'); },
    blind() { for (const r of spec.rounds) tap(r.full); need(/3 of 3/.test(one('.huge').textContent), 'counts three'); },
    chat() { while (called('Go on')) tap('Go on'); need(all('.bubble').length === spec.turns.length, 'shows the whole chat'); },
    keepers() { tap(spec.items[0]); tap(spec.items[3]); need(/You’re keeping 2/.test(desk.textContent), 'counts two'); },
    parts() { for (const c of all('.chip')) press(c, 'a part'); need(/5 parts on. It can help with 6 of 6/.test(desk.textContent), 'answers all six'); },
    fall() { while (called(/^Send/)) tap(/^Send/); need(/allergic/.test(one('.off').textContent), 'the allergy falls off'); tap('Ask why it forgot'); seen.push(desk.textContent); tap('Start over'); while (called(/^Send/)) tap(/^Send/); tap(/^Say it again/); need(/Lemon tart/.test(desk.textContent), 'saying it again works'); },
    lookup() { for (const way of spec.only ? ['nothing', /isn’t there/] : ['the same words', 'the meaning']) { tap(way); for (const q of spec.questions) { tap(q); seen.push(`${q} | ${one('.panel p').textContent.slice(0, 40)} | ${one('.mark').textContent}`); } } },
    orders() { tap('Show what the app really gets'); need(one('pre'), 'shows the real order'); tap('Carry it out'); tap('Don’t'); need(/Not quite/.test(desk.textContent), 'explains a no'); tap('Carry it out'); tap('Don’t'); need(/The person said no/.test(desk.textContent), 'the text isn’t sent'); },
    loop() { for (let run = 0; run < 2; run++) { while (one('.phases')) press(one('.main'), 'a step'); seen.push(all('.bubble.it').at(-1).textContent); if (!run) press(one('.second'), 'the other way'); } },
    odds() { slide(all('input')[0], 99); slide(all('input')[1], 50); need(one('.huge').textContent === '61 in 100', 'multiplies it out'); },
    handoff() { [0, 1, 2, 6].forEach((i) => press(all('.choice')[i], 'a fact')); need(/4 of 4/.test(desk.textContent), 'counts four'); press(all('.choice')[4], 'a fifth'); need(/The note is full/.test(desk.textContent), 'says when it’s full'); tap('Hand it over'); seen.push(desk.textContent); tap('Let it ask two questions first'); need(/It asked/.test(desk.textContent), 'lets it ask'); },
    testpick() { [0, 2, 6, 9, 1].forEach((i) => press(all('.choice')[i], 'a question')); tap('Run the test'); need(/You caught 1 of 5/.test(desk.textContent), 'catches one'); seen.push(desk.textContent); tap('Choose five others'); [1, 3, 4, 5, 7].forEach((i) => press(all('.choice')[i], 'a question')); tap('Run the test'); need(/You caught 5 of 5/.test(desk.textContent), 'catches five'); },
    cost() { for (const c of all('.chip').map((b) => b.textContent)) { tap(c); seen.push(`${c}: ${all('.bill .huge').map((x) => x.textContent).join(', ')}`); } slide(all('input')[0], 13); },
    paths() { for (const c of [0, 1, 2, 3, 4, 5]) press(all('.chip')[c], 'an arrangement'); },
    request() { type(all('textarea')[0], 'A note to the neighbors'); type(all('textarea')[1], 'The water will be off on Tuesday'); need(/9 words|1[0-9] words/.test(desk.textContent), 'counts the words'); },
    standing() { ways.request(); },
    retell() {
      need(!called(plain(spec.points[0].t)), 'asks before it shows the points');
      type(one('textarea'), 'It guesses the next piece'); tap('I’ve said it');
      need(/You said 0 of 4\. The rest is in lesson/.test(desk.textContent), 'counts none yet');
      for (const p of spec.points.slice(0, 3)) tap(plain(p.t));
      need(new RegExp(`You said 3 of 4\\. The rest is in lesson ${lesson(spec.points[3].at).n}\\.`).test(desk.textContent), 'says where the one they missed is');
      tap(plain(spec.points[3].t)); need(/You said all of it/.test(desk.textContent), 'says when that’s all of them');
      tap('Show me one way to say it'); seen.push(desk.textContent);
    },
    planner() {
      type(one('textarea'), 'Answer our neighbors’ questions'); tap('Next question');
      if (spec.guess) tap('An agent');
      for (const n of [1, 1, 2, 1, 1]) press(all('.choice')[n], 'an answer');
      press(all('.choice')[1], 'a sign'); tap('Show me the plan'); need(one('.setup .d-model'), 'draws it');
      if (spec.guess) need(/You guessed “An agent.” The plan starts with “Sort first.”/.test(desk.textContent), 'compares the guess');
    },
    apps() { for (const c of all('.choice')) { press(c, 'an app'); need(c.getAttribute('aria-pressed') === 'true' && one('.answer .after'), 'says what to do next'); seen.push(one('.answer').textContent); } press(all('.choice')[1], 'an app'); need(one('.answer a[target=_blank][rel=noopener]').textContent === 'Open Claude', 'links to it'); },
    rehearse() {
      tap('New chat'); need(/Look for Send/.test(one('.guide').textContent), 'helps when it’s the wrong button');
      tap('Send'); tap('Send'); need(/Captain Soggy/.test(one('.chat-body').textContent), 'answers twice');
      tap('New chat'); need(!one('.chat-body .bubble'), 'clears the chat');
      press(one('.chat-top button'), 'the three lines'); tap('Names for a goldfish'); need(all('.chat-body .bubble').length === 4, 'brings the old chat back');
      press(one('.chat-box > div button'), 'the plus sign'); need(/Photos/.test(one('.chat-more').textContent) && !one('.chat-more').hidden, 'shows what you can add');
      seen.push(desk.textContent);
    },
    jobs() { for (const j of spec.jobs) { tap(j.label); need(one('.prompt') && called('Copy this'), 'has a request to copy'); seen.push(one('.job').textContent); } },
    bars() {}, scale() {}, quotes() {}, take() { tap(spec.label || 'Copy this'); },
  };
  need(ways[kind], 'no way to use this part');
  await ways[kind]();
  await new Promise((f) => setTimeout(f, 80));
  return { kind, done: document.querySelector('.steps .main')?.textContent === 'Next', text: [document.querySelector('.lesson').textContent, ...seen].join('\n'), seen };
}
