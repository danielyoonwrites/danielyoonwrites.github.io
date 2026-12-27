// Goes through the whole app in a test browser: every lesson, with every hands-on part used the way a person would.
//   node learn-ai/tests/app-test.mjs                      everything, in under half a minute
//   ONLY=papers node learn-ai/tests/app-test.mjs          one lesson
//   PART=app node learn-ai/tests/app-test.mjs             only the screens around the lessons (or PART=lessons)
//   SHOTS=/some/folder node learn-ai/tests/app-test.mjs   and a picture of every lesson after it's been used
// Needs Playwright, which is in Claude's cloud sessions.
import { serve, chromium, version } from './serve.mjs';
import { use } from './drive.mjs';
import { LESSONS, CARDS, lesson } from '../js/lessons/index.js';
import { WORDS } from '../js/glossary.js';

const { home, stop } = await serve();
const { ONLY: only, PART: part, SHOTS: shots, WIDTH: width = '360', DARK: dark } = process.env;
let good = 0, bad = 0;
const is = (name, got, want = true) => {
  if (JSON.stringify(got) === JSON.stringify(want)) return good++;
  bad++; console.log(`FAILED ${name}\n  got  ${JSON.stringify(got)}\n  want ${JSON.stringify(want)}`);
};

const browser = await chromium.launch();
async function fresh({ w = +width, h = 740, before, ...more } = {}) {
  const phone = w < 700;
  const context = await browser.newContext({ viewport: { width: w, height: h }, isMobile: phone, hasTouch: phone, reducedMotion: 'reduce', colorScheme: dark ? 'dark' : 'light', permissions: ['clipboard-read', 'clipboard-write'], ...more });
  context.setDefaultTimeout(8000);
  const page = await context.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) page.errors.push(m.text()); });
  if (before) await page.addInitScript(before);
  return page;
}
const open = async (page, hash = '#/') => { await page.goto(home + hash); await page.waitForSelector('main h1'); };
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
const title = (page) => page.locator('main h1').innerText();
const hash = (page) => page.evaluate(() => location.hash);
const tap = async (page, name) => { await page.waitForTimeout(470); await page.getByRole('button', { name, exact: true }).or(page.getByRole('link', { name, exact: true })).first().click(); await page.waitForTimeout(90); };
// Words that would mean something went wrong on the way to the screen.
const BROKEN = /undefined|\bNaN\b|\[object|\*\*|\[\[|\bnull\b(?! gap)|Infinity/; // one study really does say “a null gap”

// ---- Every lesson, start to finish ----
async function tryLesson(page, l) {
  await open(page, `#/lesson/${l.id}/1`);
  const pics = [];
  for (let at = 1; at <= l.steps.length; at++) {
    const name = `${l.n}. ${l.id}, screen ${at}`;
    const got = await page.evaluate(use, [l.id, at, version]).catch((e) => ({ error: String(e).split('\n')[0] }));
    is(`${name} works`, got.error || 'yes', 'yes');
    if (!got.error) {
      is(`${name} (${got.kind}) lights up Next`, got.done);
      is(`${name} says nothing broken`, got.text.match(BROKEN)?.[0] || 'fine', 'fine');
      if (process.env.SAY) console.log(`\n== ${name} (${got.kind})\n${got.seen.map((x) => `   ${x}`).join('\n')}`);
    }
    is(`${name} fits the width`, await sideways(page), 0);
    if (shots) pics.push(await page.screenshot({ fullPage: true, animations: 'disabled', path: `${shots}/${l.id}-${at}-${got.kind}.png` }));
    await page.evaluate(() => document.querySelector('.steps .main, .steps .second').click());
    await page.waitForFunction((n) => document.querySelector('.bar .n')?.textContent.startsWith(`${n} of`), at + 1);
  }
  is(`${l.id} ends on what to keep`, await title(page), l.keep.replace(/\*/g, ''));
  is(`${l.id} is marked done`, await page.evaluate((id) => Boolean(JSON.parse(localStorage['the-next-word-1']).done[id]), l.id));
  await page.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true; }));
  is(`${l.id}: the last screen fits the width`, await sideways(page), 0);
  is(`${l.id}: the last screen says nothing broken`, (await page.locator('.lesson').innerText()).match(BROKEN)?.[0] || 'fine', 'fine');
  is(`${l.id} shows its facts`, await page.locator('.facts > li').count(), l.facts.length);
  if (shots) {
    pics.push(await page.screenshot({ fullPage: true }));
    const sheet = await browser.newPage({ viewport: { width: (+width + 16) * Math.min(4, pics.length), height: 700 } });
    await sheet.setContent(`<style>body{margin:0;background:#777;display:flex;flex-wrap:wrap;gap:16px;align-items:flex-start}img{width:${width}px;display:block}</style>${pics.map((x) => `<img src="data:image/png;base64,${x.toString('base64')}">`).join('')}`);
    await sheet.waitForTimeout(80); await sheet.screenshot({ path: `${shots}/U-${l.id}.png`, fullPage: true }); await sheet.close();
  }
}
async function lessons() {
  const list = LESSONS.filter((l) => !only || only.split(',').includes(l.id));
  await Promise.all([1, 2, 3, 4].map(async () => {
    const page = await fresh();
    // The bars stay put in a tall picture, so for pictures they're let go.
    if (shots) await page.addInitScript(() => addEventListener('DOMContentLoaded', () => { const s = new CSSStyleSheet(); s.replaceSync('.bar,.steps{position:static!important}'); document.adoptedStyleSheets = [s]; }));
    while (list.length) await tryLesson(page, list.shift());
    is('no errors along the way', page.errors, []);
    await page.context().close();
  }));
}

// ---- The screens around the lessons ----
const saved = (done, more = {}) => `if (!sessionStorage.set) { sessionStorage.set = 1; localStorage['the-next-word-1'] = ${JSON.stringify(JSON.stringify({ done: Object.fromEntries(done.map((id) => [id, 20000])), at: {}, cards: {}, kept: {}, tried: {}, ...more }))}; }`;
const app = {
  async 'the first visit'() {
    const page = await fresh();
    await open(page);
    is('opens on the word machine', await title(page), 'Learn what AI really is, and how to use it well');
    const count = () => page.locator('.sofar span:not(.gap)').count(), before = await count();
    for (let i = 0; i < 3; i++) await page.locator('.guess-row').first().click();
    is('three quick taps add three words', await count() - before, 3);
    await tap(page, 'Start the first lesson');
    is('opens lesson 1', await hash(page), '#/lesson/next-word/1');
    is('the tabs are put away in a lesson', await page.locator('.main-nav').isVisible(), false);
    return page;
  },
  async 'your first chat, and the link beside every request'() {
    const page = await fresh();
    await open(page); await tap(page, 'your first chat');
    is('the front page leads to it', await hash(page), '#/lesson/first-chat/1');
    const end = `#/lesson/pieces/${lesson('pieces').steps.length + 1}`;
    await open(page, end);
    is('before you choose, it says where to start', await page.locator('.desk a').allInnerTexts(), [`Lesson ${lesson('first-chat').n}`]);
    await open(page, '#/lesson/first-chat/1'); await page.locator('.choice', { hasText: 'Gemini' }).click();
    await open(page, end);
    is('after that, it opens the one you chose, in a new tab', await page.locator('.desk a').evaluateAll((all) => all.map((a) => [a.textContent, a.href, a.target, a.rel])), [['Open Gemini', 'https://gemini.google.com/', '_blank', 'noopener']]);
    await page.evaluate(() => { location.hash = '#/lesson/first-chat/1'; }); await page.waitForTimeout(80);
    await page.locator('.choice', { hasText: 'already use another' }).click();
    await page.evaluate((h) => { location.hash = h; }, end); await page.waitForTimeout(80);
    is('and with another one, there’s nothing to open', await page.locator('.desk a').count(), 0);
    return page;
  },
  async 'the first chat before the first lesson'() {
    const page = await fresh(), last = (id) => `#/lesson/${id}/${lesson(id).steps.length + 1}`;
    await open(page, last('first-chat')); await tap(page, 'Go to the first lesson');
    is('lesson 1 comes after it', await hash(page), '#/lesson/next-word/1');
    await open(page, last('next-word')); await tap(page, 'Next lesson');
    is('and after lesson 1, the chat isn’t offered again', await hash(page), '#/lesson/pieces/1');
    return page;
  },
  async 'going back and forth'() {
    const page = await fresh();
    await open(page); await tap(page, /^Asking well/);
    is('opens the part', await title(page), 'Asking well');
    await tap(page, new RegExp(lesson('examples').title));
    await tap(page, 'Next'); await tap(page, 'Next');
    is('two steps on', await hash(page), '#/lesson/examples/3');
    await page.goBack(); await page.waitForTimeout(80);
    is('the phone’s Back goes one step back', await hash(page), '#/lesson/examples/2');
    await tap(page, 'Next'); await tap(page, 'Back');
    is('the lesson’s Back does too', await hash(page), '#/lesson/examples/2');
    await tap(page, 'Close the lesson'); await page.waitForTimeout(120);
    is('closing goes to the list it was opened from', await hash(page), '#/part/2');
    is('and the list says where you were', /2 of \d/.test(await page.locator('.rows').innerText()));
    await page.goBack(); await page.waitForTimeout(80);
    is('one more Back is the front page', await hash(page), '#/');
    is('which offers to go on', await title(page), `Next: ${lesson('examples').title}`);
    await tap(page, 'Go on');
    is('at the same screen', await hash(page), '#/lesson/examples/2');
    return page;
  },
  async 'a link straight to a lesson'() {
    const page = await fresh();
    await open(page, '#/lesson/papers/3');
    is('opens that screen', await page.locator('.bar .n').innerText(), '3 of 6');
    await tap(page, 'Close the lesson'); await page.waitForTimeout(80);
    is('closing goes to its part', await hash(page), '#/part/4');
    await open(page, '#/lesson/nothing/1');
    is('a lesson that isn’t there opens the front page', await title(page), `Next: ${lesson('papers').title}`);
    await open(page, '#/lesson/papers/99');
    is('a step past the end opens the last', await page.locator('.bar .n').innerText(), '6 of 6');
    return page;
  },
  async 'a new word and back'() {
    const page = await fresh();
    await open(page, `#/lesson/papers/${lesson('papers').steps.length + 1}`);
    await page.evaluate(() => scrollTo(0, 500)); await page.waitForTimeout(100);
    const was = await page.evaluate(() => scrollY);
    await tap(page, 'RAG'); await page.waitForTimeout(80);
    is('opens Words at that word', await page.evaluate(() => { const r = document.querySelector('.here').getBoundingClientRect(); return r.top > 0 && r.bottom < innerHeight; }));
    is('and the keyboard is there too', await page.evaluate(() => document.activeElement.className), 'here');
    await page.goBack(); await page.waitForTimeout(120);
    is('Back returns to the same place in the lesson', [await hash(page), await page.evaluate(() => scrollY)], [`#/lesson/papers/6`, was]);
    return page;
  },
  async 'two quick taps'() {
    const page = await fresh();
    await open(page, '#/lesson/next-word/1');
    const box = await page.locator('.steps button').last().boundingBox();
    const hit = +width < 700 ? page.touchscreen.tap.bind(page.touchscreen) : page.mouse.click.bind(page.mouse); // a finger on a phone, a mouse on a computer
    for (let i = 0; i < 3; i++) { await hit(box.x + 20, box.y + 20); await page.waitForTimeout(60); }
    is('three quick taps on Next go one step', await hash(page), '#/lesson/next-word/2');
    return page;
  },
  async 'practice'() {
    const page = await fresh();
    await open(page, '#/practice');
    is('says what it’s for', await title(page), 'Practice');
    await tap(page, 'Take five from anywhere');
    for (let i = 0; i < 5; i++) {
      const q = await title(page);
      const c = CARDS.find((x) => x.q.replace(/\*/g, '') === q);
      is(`question ${i + 1} is one of ours`, Boolean(c));
      await page.waitForTimeout(470); // the app counts two quick taps on one spot as one
      if (i === 0) await page.locator('.choice', { hasText: c.options.find((o) => !o.right).text.replace(/\*/g, '') }).first().click();
      await page.waitForTimeout(470);
      await page.evaluate((t) => [...document.querySelectorAll('.choice')].find((b) => b.textContent === t).click(), c.options.find((o) => o.right).text.replace(/\*/g, ''));
      await tap(page, i < 4 ? 'Next question' : 'See how it went');
    }
    is('counts the first tries', await title(page), '4 of 5 right the first time');
    is('and lists the one missed', await page.locator('.missed li').count(), 1);
    return page;
  },
  async 'practice after some lessons'() {
    const page = await fresh({ before: saved(['next-word', 'first-chat', 'pieces'], { cards: { 'pieces/1': { box: 0, day: 20000 } } }) });
    await open(page, '#/practice');
    is('starts with the one missed', await title(page), CARDS.find((c) => c.id === 'pieces/1').q.replace(/\*/g, ''));
    await open(page);
    is('the front page offers the next lesson', await title(page), `Next: ${LESSONS[3].title}`);
    is('and counts what’s done', (await page.locator('main').innerText()).includes(`3 of ${LESSONS.length} done`));
    // Out of order: the next one follows the lesson they were in last, not the farthest one they've done.
    for (const [done, last, next] of [[['next-word', 'run'], 'next-word', 'first-chat'], [['next-word', 'run'], 'run', 'paths'], [['first-chat'], 'first-chat', 'next-word'], [['first-chat', 'next-word'], 'next-word', 'pieces']]) {
      const other = await fresh({ before: saved(done, { last }) });
      await open(other);
      is(`after “${lesson(last).title},” it offers the one that follows`, await title(other), `Next: ${lesson(next).title}`);
      await other.context().close();
    }
    return page;
  },
  async 'everything done'() {
    const page = await fresh({ before: saved(LESSONS.map((l) => l.id)) });
    await open(page);
    is('says so', await title(page), `You’ve done all ${LESSONS.length} lessons`);
    is('every part is ticked', await page.locator('.rows .icon-check').count(), 4);
    await tap(page, 'Plan a setup');
    is('and opens the planner', await title(page), 'Plan a setup');
    return page;
  },
  async 'tools, and what you write is kept'() {
    const page = await fresh();
    await open(page, '#/tools');
    const names = await page.locator('.rows .name').allInnerTexts();
    is('six tools', names.length, 6);
    for (const n of names) {
      await open(page, '#/tools'); await tap(page, new RegExp(`^${n}`)); await page.waitForTimeout(300);
      is(`${n} opens`, await title(page), n);
      is(`${n} fits`, await sideways(page), 0);
      is(`${n} says nothing broken`, (await page.locator('main').innerText()).match(BROKEN)?.[0] || 'fine', 'fine');
    }
    await open(page, '#/tools/request');
    await page.getByLabel('What I need').fill('A toast');
    await page.getByLabel('What you should know').fill('It rained');
    await tap(page, 'Copy it');
    is('the request is copied', await page.evaluate(() => navigator.clipboard.readText()), 'A toast\n\nWhat you should know: It rained');
    await page.reload(); await page.waitForSelector('textarea');
    is('and still there after closing the app', await page.getByLabel('What I need').inputValue(), 'A toast');
    await tap(page, 'Clear it');
    is('until it’s cleared', await page.getByLabel('What I need').inputValue(), '');
    await open(page, '#/tools/words');
    await page.getByLabel('Start with your own words').fill('I wish');
    await tap(page, 'Use these');
    is('the word machine takes your words', (await page.locator('.sofar').innerText()).trim(), 'I wish');
    await tap(page, 'see why'); await page.locator('.guess-row').first().click();
    is('and shows the lines behind a guess', await page.locator('.lines-from blockquote').count() > 0);
    return page;
  },
  async 'a plan from last time'() {
    const page = await fresh({ before: saved([], { kept: { plan: { job: 'Sort my mail', guess: 'route', facts: 'own', act: 'undo', steps: 'kinds', wrong: 'fix', who: 'me', true: ['strangers', 'private'] } } }) });
    await open(page, '#/lesson/draw/1');
    is('is still there', await page.locator('.planner .head').innerText(), 'Sort first, then act');
    is('with its warning', /Take one of the three away before you use it\. If you can’t, let nothing happen without your yes\./.test(await page.locator('.because.bad').innerText()));
    is('and Next is lit', await page.locator('.steps .main').innerText(), 'Next');
    return page;
  },
  async 'words'() {
    const page = await fresh();
    await open(page, '#/words');
    is('says how many', (await page.locator('main').innerText()).includes(`${WORDS.length} words, in the order`));
    await page.getByLabel('Find a word').fill('agent');
    is('finds the word itself first', await page.locator('dt').first().innerText(), 'agent');
    await page.getByLabel('Find a word').fill('zzz');
    is('says so when there’s nothing', /Nothing here by that name/.test(await page.locator('main').innerText()));
    return page;
  },
  async 'about, and erasing everything'() {
    const page = await fresh({ before: saved(['next-word']) });
    await open(page, '#/about');
    await page.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true; }));
    is('fits with everything open', await sideways(page), 0);
    is('every outside link opens safely', await page.locator('main a[target=_blank]:not([rel=noopener])').count(), 0);
    await tap(page, 'Erase what’s saved here'); await tap(page, 'Keep it');
    is('nothing is erased by accident', await page.evaluate(() => Object.keys(JSON.parse(localStorage['the-next-word-1']).done).length), 1);
    await tap(page, 'Erase what’s saved here'); await tap(page, 'Erase it all');
    is('and then everything is', await page.evaluate(() => localStorage.length), 0);
    return page;
  },
  async 'erasing on the very first visit'() { // it once said “Erased” and kept the lesson, until the page was loaded again
    const page = await fresh();
    await open(page);
    is('looking around saves nothing', await page.evaluate(() => localStorage.length), 0);
    await page.evaluate((n) => { location.hash = `#/lesson/next-word/${n}`; }, lesson('next-word').steps.length + 1); await page.waitForFunction(() => localStorage.length === 1);
    await page.evaluate(() => { location.hash = '#/about'; });
    await tap(page, 'Erase what’s saved here'); await tap(page, 'Erase it all');
    is('nothing is kept', await page.evaluate(() => localStorage.length), 0);
    await page.evaluate(() => { location.hash = '#/'; }); await page.waitForTimeout(100);
    is('and the app starts over', await title(page), 'Learn what AI really is, and how to use it well');
    return page;
  },
  async 'a file that doesn’t load'() {
    const page = await fresh();
    let block = true;
    await page.route('**/two-books.txt*', (r) => (block ? r.abort() : r.continue()));
    await open(page, '#/lesson/makes-things-up/1');
    await page.getByRole('button', { name: 'Try again' }).waitFor();
    is('says what to do', /This part didn’t load. Check your connection/.test(await page.locator('.desk').innerText()));
    block = false; await tap(page, 'Try again'); await page.getByRole('button', { name: 'Made up' }).waitFor();
    is('and trying again works', true);
    is('the only trouble was the one we made', page.errors.filter((e) => !/Failed to load|ERR_FAILED/.test(e)), []);
    page.errors.length = 0;
    return page;
  },
  async 'a slow connection, and then none'() {
    const page = await fresh();
    let let_go; const hold = new Promise((f) => { let_go = f; });
    await page.route('**/two-books.txt*', async (r) => { await hold; await r.continue(); });
    await open(page);
    await page.getByRole('button', { name: /^Queen, / }).click();
    is('a word tapped too early is kept, and it says to wait', [(await page.locator('.sofar').innerText()).trim(), await page.locator('.guess-row').count(), /One moment/.test(await page.locator('.under').innerText())], ['The White Queen', 0, true]);
    let_go(); await page.locator('.guess-row').first().waitFor();
    is('then it goes on from there', await page.locator('.guess-row').count() > 0 && !/One moment/.test(await page.locator('.machine').innerText()));
    const other = await fresh();
    let block = true;
    await other.route('**/two-books.txt*', (r) => (block ? r.abort() : r.continue()));
    await open(other, '#/lesson/next-word/1');
    is('the first list shows without the books', await other.locator('.guess-row').count() > 4);
    await tap(other, 'Let it write');
    is('and it says what’s wrong when they’re needed', /The two books didn’t load/.test(await other.locator('.under').innerText()));
    block = false; await tap(other, 'Try again');
    await other.waitForFunction(() => document.querySelectorAll('.sofar span:not(.gap)').length > 6); // it writes at random, and a comma is a piece with no space before it
    is('trying again goes on with what was asked for', true);
    is('the only trouble was the one we made', other.errors.filter((e) => !/Failed to load|ERR_FAILED/.test(e)), []);
    await other.context().close();
    return page;
  },
  async 'a browser that won’t save'() {
    const page = await fresh({ before: () => { Storage.prototype.setItem = () => { throw new Error('full'); }; } });
    await open(page);
    is('says so', await page.locator('#nosave').isVisible());
    await tap(page, 'Start the first lesson'); await tap(page, 'Next');
    is('and works anyway', await hash(page), '#/lesson/next-word/2');
    return page;
  },
  async 'a keyboard'() {
    const page = await fresh({ w: 1280, h: 800 });
    await open(page);
    await page.keyboard.press('Tab');
    is('starts with a way past the menu', await page.evaluate(() => document.activeElement.textContent), 'Skip to the page');
    await open(page, '#/lesson/papers/1');
    const chip = page.locator('.chip').nth(2); await chip.focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(80);
    is('the keyboard stays on what you pressed, when the part draws itself again', await page.evaluate(() => [document.activeElement.className, document.activeElement.textContent]), ['chip', await chip.innerText()]);
    await open(page, '#/lesson/way-out/3'); await page.waitForTimeout(100);
    const spot = page.locator('.tap').first(); await spot.focus(); await page.keyboard.press('Enter');
    is('Enter presses a phrase', await page.locator('.tap').first().evaluate((x) => /hit|miss/.test(x.className)));
    await page.locator('.steps button').last().focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(80);
    is('Enter on Next goes on, and lands on the new heading', await page.evaluate(() => [location.hash, document.activeElement.tagName]), ['#/lesson/way-out/4', 'H1']);
    return page;
  },
  async 'the narrowest phone and a computer'() {
    for (const w of [320, 768, 1024, 1440, 1920]) {
      const page = await fresh({ w });
      for (const at of ['#/', '#/part/1', '#/practice', '#/tools', '#/words', '#/about', '#/lesson/next-word/1', '#/lesson/paths/1', '#/tools/plan']) { await open(page, at); is(`${at} fits ${w}`, await sideways(page), 0); }
      is(`no errors at ${w}`, page.errors, []);
      await page.context().close();
    }
  },
};

async function around() {
  const list = Object.entries(app).filter(([n]) => !only || n.includes(only));
  await Promise.all([1, 2, 3, 4].map(async () => {
    while (list.length) {
      const [name, run] = list.shift();
      const page = await run().catch((e) => { is(`${name}: runs to the end`, String(e).split('\n')[0], 'yes'); });
      if (page) { is(`${name}: no errors`, page.errors, []); await page.context().close(); }
    }
  }));
}

const jobs = [];
if (!part || part === 'lessons') jobs.push(lessons());
if (part === 'app' || (!part && !only)) jobs.push(around());
await Promise.all(jobs);
await browser.close(); stop();
console.log(bad ? `${bad} failed, ${good} passed` : `All ${good} checks passed`);
process.exit(bad ? 1 : 0);
