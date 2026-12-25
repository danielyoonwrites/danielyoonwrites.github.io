// Tries every lesson and every screen in a test browser, the size of a phone and of a computer.
//   node code-refresher/tests/app-test.mjs [folder for screenshots]
// It has four parts. To run them side by side, which is quicker, put PART=lessons, codes, app or look in front.
// Needs Playwright, which is in Claude's cloud sessions.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { extname } from 'node:path';
import { lessons } from './load.mjs';

const { chromium } = createRequire('/')('playwright');
const root = new URL('..', import.meta.url).pathname, shots = process.argv[2];
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
const server = createServer((q, r) => {
  const path = new URL(q.url, 'http://x').pathname, file = root + (path === '/' ? 'index.html' : path.slice(1));
  if (!existsSync(file)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[extname(file)] || 'text/plain' }); r.end(readFileSync(file));
}).listen(0);
await new Promise(ok => server.on('listening', ok));
const home = `http://localhost:${server.address().port}/`;

let good = 0, bad = 0;
const is = (name, got, want = true) => {
  if (JSON.stringify(got) === JSON.stringify(want)) return good++;
  bad++; console.log(`FAILED ${name}\n  got  ${JSON.stringify(got)}\n  want ${JSON.stringify(want)}`);
};

const browser = await chromium.launch();
const errors = [];
async function fresh(width = 360, height = 740, more = {}) {
  const phone = width < 700;
  const context = await browser.newContext({ viewport: { width, height }, isMobile: phone, hasTouch: phone, deviceScaleFactor: shots ? 2 : 1, acceptDownloads: true, ...more });
  context.setDefaultTimeout(9000);
  const page = await context.newPage();
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(home); await page.waitForSelector('h1');
  return page;
}
const open = async (page, hash) => { await page.goto(home + hash); await page.waitForSelector('h1'); };
const shot = async (page, name, fullPage = false) => { if (shots) { await page.waitForTimeout(400); await page.screenshot({ path: `${shots}/${name}.png`, fullPage }); } };
const press = async page => {
  await page.evaluate(() => document.querySelector('.results').replaceChildren());
  await page.getByRole('button', { name: 'Check my code' }).click();
  await page.waitForSelector('.results h2');
  return page.locator('.results li').evaluateAll(items => items.map(li => li.className === 'yes'));
};
const tryCode = async (page, code) => { await page.fill('#code', code); return press(page); };
const sideways = page => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
const only = process.env.ONLY;                                       // ONLY=grid tries one lesson
const part = name => (process.env.PART ?? name) === name && (!only || name === 'lessons'); // PART=lessons, codes, app or look runs one part

// ---- Every lesson: the answer passes, the starting code doesn't, and it fits on the narrowest phone
if (part('lessons')) {
  const page = await fresh(320, 640);
  for (const lesson of lessons) {
    if (only && lesson.id !== only) continue;
    await open(page, `#/lesson/${lesson.id}`);
    is(`${lesson.id}: fits a phone 320 wide`, await sideways(page));
    is(`${lesson.id}: the starting code isn't enough`, (await tryCode(page, lesson.start)).every(Boolean), false);
    is(`${lesson.id}: the answer passes`, await tryCode(page, lesson.answer), lesson.checks.map(() => true));
    is(`${lesson.id}: says so`, await page.locator('.results h2').innerText(), 'That works');
  }
}

// ---- Other right answers pass, and near misses don't: [lesson, code, what each check should say]
const T = true, F = false;
const more = [
  ['links', '<p>Start with the <a href="developer.mozilla.org">guide to HTML</a>.</p>', [T, F, T]],
  ['images', '<h1>Tomato soup</h1><img src="bowl.svg" alt="" width="160px" height="120px">', [T, F, F]],
  ['lists', '<h2>Ingredients</h2><ul><p>Tomatoes</p><li>An onion</li><li>Vegetable stock</li></ul>', [T, F, F]],
  ['lists', '<h2>Ingredients</h2><ol><li>Tomatoes</li><li>An onion</li><li>Vegetable stock</li></ol>', [F, F, F]],
  ['forms', '<form><label>Your name <input name="n"></label><button>Sign up</button></form>', [T, T, T]],
  ['forms', '<form><label for="x">Your name</label><input id="y"><button>Sign up</button></form>', [T, F, F]],
  ['rules', 'p { color: darkgreen; font-weight: 700 }', [T, T, F]],
  ['cascade', '.menu a { color: navy; background: white; }\n.button { color: white !important; background: navy !important; }', [T, T, F]],
  ['cascade', '.menu a { color: navy; background: white; }\n.menu a.button { color: white; background: navy; }', [T, T, T]],
  ['box', '.card { width: 200px; padding: 16px; border: 2px solid; margin: 24px; }', [T, T, T, F]],
  ['box', '.card { width: 164px; padding: 16px; border: 2px solid; margin: 24px; }', [T, T, T, T]],
  ['units', 'h1 { font-size: 2em } p { font-size: 1.125em }', [T, T, T]],
  ['flexbox', '.top { display: flex; align-items: center; gap: 1rem } nav { margin-left: auto }', [T, T, T, T]],
  ['flexbox', '.top { display: flex; justify-content: space-between; }', [T, T, F, F]],
  ['grid', '.cards { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 1rem }', [T, T, F, T]],
  ['grid', '.cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(12rem, 1fr)); gap: 1rem }', [T, T, T, T]],
  ['media', '.page { display: grid; gap: 1rem; } @media (min-width: 40em) { .page { grid-template-columns: 2fr 1fr } }', [T, T, T, T]],
  ['media', '.page { display: grid; gap: 1rem; grid-template-columns: 2fr 1fr }', [F, F, T, T]],
  ['let-const', 'const soup = "Tomato soup"; let bowls = 4; bowls--; console.log(soup + ": " + bowls + " bowls left");', [T, T, F]],
  ['functions', 'const total = (price, count) => price * count;', [T, T, T]],
  ['functions', 'function total(price, count) { price * count; }', [F, F, F]],
  ['conditions', 'function pot(p) { if (p == 0) return "No soup"; return p > 4 ? "Big pot" : "Small pot"; }', [T, T, T, F]],
  ['objects', 'const tomato = { name: "Tomato", minutes: 30 }; function describe(soup) { return tomato.name + ", " + tomato.minutes + " minutes"; }', [T, F]],
  ['arrays', 'const quick = []; for (const s of soups) { if (s.minutes <= 30) quick.push(s.name); }', [T, T, T]],
  ['arrays', 'const quick = ["Tomato", "Miso"];', [T, T, F]],
  ['events', 'let bowls = 0; document.querySelector("#add").addEventListener("click", () => { document.querySelector("#count").textContent = 1; });', [T, T, F]],
  ['show-hide', 'const b = document.querySelector("#toggle"), m = document.querySelector("#menu"); b.addEventListener("click", () => { m.toggleAttribute("hidden"); });', [T, F, T]],
  ['async', 'async function showSoups() { const s = await getSoups(); document.querySelector("#list").innerHTML = s.map(x => `<li>${x.name}</li>`).join(""); } showSoups();', [T, F]],
  ['dialog', 'document.querySelector("#open").addEventListener("click", () => document.querySelector("#recipe").show());', [T, F, F]],
  ['nesting', '.card { padding: 1rem; & a { color: navy } &:hover { background: #dcebef } }', [T, T, T]],
  ['nesting', '.card { padding: 1rem; a { color: navy } & :hover { background: #dcebef } }', [T, T, F]],
  ['has', 'label { font-weight: bold }', [T, F, F]],
  ['container', '.slot { container-type: inline-size } @media (width >= 25rem) { .card { display: flex } }', [T, T, F, T]],
  ['defaults', 'function cityOf(p) { return p.address?.city || "No city yet"; }', [T, T, T, F]],
  ['project-js', lessons.find(l => l.id === 'project-js').answer.replace('item.textContent', 'item.innerHTML'), [T, T, T, F]],
  ['project-js', lessons.find(l => l.id === 'project-js').answer.replace('event.preventDefault();', ''), [T, T, T, T]], // the preview never leaves the page
];
if (part('codes')) {
  const page = await fresh();
  for (const [id, code, want] of more) { await open(page, `#/lesson/${id}`); is(`${id}: ${code.slice(0, 70)}`, await tryCode(page, code), want); }
}

if (part('app')) {
  // ---- The first visit, then coming back
  let page = await fresh();
  is('the first screen', await page.locator('h1').innerText(), 'Get your web skills back by using them');
  is('all the lessons are listed', await page.locator('.part li').count(), lessons.length);
  await shot(page, '1-learn-phone');
  await page.getByRole('link', { name: 'Start with elements and tags' }).click();
  await page.waitForSelector('#code');
  is('the title has the focus', await page.evaluate(() => document.activeElement.localName), 'h1');
  is('the tab has the lesson’s name', await page.title(), 'Elements and tags | Code refresher');
  await page.frameLocator('.view iframe').getByText('Ready in 30 minutes.').waitFor(); good++; // the preview shows before anything is typed
  await shot(page, '2-lesson-phone', true);
  await tryCode(page, '<h1>Tomato soup</h1>\nReady in 30 minutes.');
  is('says what works and what doesn’t', await page.locator('.results li').evaluateAll(l => l.map(x => x.innerText.replace(/\s+/g, ' '))), ['Works “Tomato soup” is an <h1>', 'Not yet “Ready in 30 minutes.” is a <p>']);
  await shot(page, '3-not-yet-phone');
  await tryCode(page, lessons[0].answer);
  await shot(page, '4-works-phone');
  await page.getByRole('link', { name: 'Next: Links and attributes' }).click();
  await page.waitForFunction(() => document.querySelector('h1').textContent === 'Links and attributes');
  await page.goBack(); await page.waitForFunction(() => document.querySelector('h1').textContent === 'Elements and tags');
  is('Back keeps the code', await page.inputValue('#code'), lessons[0].answer);
  await open(page, ''); await page.reload(); await page.waitForSelector('h1');
  is('coming back opens on the next lesson', await page.locator('h1').innerText(), 'Next: Links and attributes');
  is('one is done', await page.locator('.done').count(), 1);

  // ---- The keys for a phone, Undo, and starting over
  await open(page, '#/lesson/rules');
  is('the keys show on a phone', await page.locator('.keys').isVisible());
  await page.locator('#code').focus(); await page.keyboard.type('.note ');
  await page.getByRole('button', { name: '{', exact: true }).tap();
  is('a key types at the cursor', await page.inputValue('#code'), '.note {');
  is('the editor keeps the focus', await page.evaluate(() => document.activeElement.id), 'code');
  await page.keyboard.press('Enter'); await page.getByRole('button', { name: 'Indent' }).tap(); await page.keyboard.type('color: red;'); await page.keyboard.press('Enter'); await page.keyboard.type('x');
  is('Enter keeps the indent', await page.inputValue('#code'), '.note {\n  color: red;\n  x');
  await page.keyboard.press('Control+z'); await page.keyboard.press('Control+z'); await page.keyboard.press('Control+z');
  is('Undo still works', (await page.inputValue('#code')).length < 20);
  await open(page, '#/lesson/cascade'); await page.fill('#code', 'gone');
  await page.getByText('Read more, or start over').click(); await page.getByRole('button', { name: 'Put the starting code back' }).click();
  is('the starting code comes back', await page.inputValue('#code'), lessons.find(l => l.id === 'cascade').start);

  // ---- The preview follows typing, and curly quotes get a word
  await open(page, '#/lesson/elements'); await page.fill('#code', '<h1>Hello there</h1>');
  await page.frameLocator('.view iframe').getByRole('heading', { name: 'Hello there' }).waitFor();
  good++;
  await tryCode(page, '<p class=“a”>x</p>');
  is('curly quotes are pointed out', await page.locator('.results').innerText().then(t => t.includes('curly quotes')));

  // ---- Errors, and code that never ends
  await open(page, '#/lesson/functions'); await tryCode(page, 'const a = ;');
  is('an error shows with its line', await page.locator('.log .error').innerText(), "Uncaught SyntaxError: Unexpected token ';' (line 1)");
  await tryCode(page, 'while (true) {}');
  is('a loop that never ends is noticed', await page.locator('.results h2').innerText(), 'Your code never finished');
  is('the console says why', await page.locator('.log .error').innerText().then(t => t.includes('this loop never ends')));
  await tryCode(page, 'const total = (a, b) => { let sum = 0; for (let i = 0; i < b; i++) { sum += a } return sum }; let n = 3; while (n > 0) n--; do { n++ } while (n < 5); console.log(`while (${n})`, "for (x) {"); // while (true) {}');
  is('loops that end aren’t touched', await page.locator('.log').innerText(), 'while (5) for (x) {');
  is('and the app still works', await tryCode(page, lessons.find(l => l.id === 'functions').answer), [T, T, T]);

  // ---- The learner's code can't reach the app or the internet
  await open(page, '#/lesson/functions');
  const before = errors.length;
  await tryCode(page, `try { parent.localStorage.clear(); console.log("reached the app"); } catch { console.log("no app"); }
    try { localStorage.x = 1; console.log("reached storage"); } catch { console.log("no storage"); }
    fetch("${home}").then(() => console.log("reached the internet"), () => console.log("no internet"));`);
  await page.waitForFunction(() => document.querySelector('.log').innerText.includes('internet'));
  is('the code is sealed off', (await page.locator('.log').innerText()).split('\n').filter(Boolean), ['no app', 'no storage', 'no internet']);
  errors.length = before; // the browser reports the blocked request, as it should

  await open(page, '#/lesson/events');
  await tryCode(page, 'document.querySelector("#add").addEventListener("click", () => console.log("clicked"));');
  await page.frameLocator('.view iframe').getByRole('button').click(); await page.locator('.log', { hasText: 'clicked' }).waitFor();
  good++;

  // ---- The project uses the learner's own page, and saves as a file that works
  for (const id of ['project-html', 'project-css', 'project-js']) {
    await open(page, `#/lesson/${id}`);
    const answer = lessons.find(l => l.id === id).answer;
    await tryCode(page, id === 'project-html' ? answer.replace('Book title', 'My book') : answer);
  }
  is('it uses the page they wrote', await page.locator('.fold pre').first().textContent().then(t => t.includes('My book')));
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save the page as a file' }).click()]);
  is('the file’s name', file.suggestedFilename(), 'reading-list.html');
  const saved = readFileSync(await file.path(), 'utf8');
  const own = await (await browser.newContext()).newPage(); await own.setContent(saved);
  await own.getByLabel('My book').fill('Emma'); await own.keyboard.press('Enter');
  is('the saved page works by itself', await own.locator('#list li').allInnerTexts(), ['Emma']);

  // ---- Practice
  await open(page, '#/practice');
  await shot(page, '5-practice-phone');
  const wrong = [];
  for (let i = 0; i < 5; i++) {
    const meaning = (await page.locator('h1').innerText()).slice(0, -1);
    const answer = await page.evaluate(async m => (await import('/terms.js?v=1')).terms.find(t => t.meaning === m).word, meaning);
    const options = await page.locator('.answers button').allInnerTexts();
    is(`question ${i + 1} has four different words`, new Set(options).size, 4);
    const pick = i < 2 ? options.find(o => o !== answer) : answer;
    if (i < 2) wrong.push(answer);
    await page.locator('.answers button').filter({ hasText: new RegExp(`^${pick.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`) }).click();
    if (i === 0) await shot(page, '6-practice-answer-phone');
    await page.locator('.question .main').click();
  }
  is('the score', await page.locator('h1').innerText(), '3 of 5');
  await page.getByRole('button', { name: '5 more words' }).click();
  const nextTwo = [];
  for (let i = 0; i < 2; i++) {
    const meaning = (await page.locator('h1').innerText()).slice(0, -1);
    nextTwo.push(await page.evaluate(async m => (await import('/terms.js?v=1')).terms.find(t => t.meaning === m).word, meaning));
    await page.locator('.answers button').first().click(); await page.locator('.question .main').click();
  }
  is('the missed ones come first next time', nextTwo.sort(), wrong.sort());

  // ---- Terms
  await open(page, '#/terms'); await shot(page, '7-terms-phone');
  await page.fill('#search', 'specificity');
  is('the search finds a term', await page.locator('.terms dt').allInnerTexts(), ['specificity']);
  await page.fill('#search', 'zzz'); is('and says when there’s nothing', await page.locator('[role=status]').innerText(), '0 terms. Try a shorter word.');

  // ---- When the browser won't save
  page = await fresh(360, 740);
  await page.evaluate(() => { Storage.prototype.setItem = () => { throw new Error('full'); }; });
  await page.evaluate(() => { location.hash = '#/lesson/elements'; }); await page.waitForSelector('#code');
  await tryCode(page, lessons[0].answer);
  is('it says so when it can’t save', await page.locator('#nosave').isVisible());
  await page.evaluate(() => { location.hash = '#/'; }); await page.waitForSelector('.done', { state: 'attached' });
  good++;

}

if (part('look')) {
  // ---- A computer, dark, and accessibility (axe-core, when it's installed: AXE=path/to/axe.min.js)
  const axe = process.env.AXE && readFileSync(process.env.AXE, 'utf8');
  for (const [name, width, colorScheme] of [['phone', 360, 'light'], ['phone-dark', 360, 'dark'], ['computer', 1280, 'light'], ['computer-dark', 1280, 'dark']]) {
    const page = await fresh(width, 800, { colorScheme, bypassCSP: true });
    for (const hash of ['', '#/lesson/flexbox', '#/lesson/grid', '#/lesson/arrays', '#/lesson/project-js', '#/practice', '#/terms']) {
      await open(page, hash);
      if (hash.includes('lesson')) await press(page); // with its results
      if (hash === '#/practice') await page.locator('.answers button').first().click();
      if (hash === '#/terms' || hash === '') await page.evaluate(() => document.querySelector('.part').open = true);
      is(`${name} ${hash}: nothing scrolls sideways`, await sideways(page));
      if (axe) {
        await page.evaluate(axe);
        const found = await page.evaluate(async () => (await window.axe.run(document, { iframes: false })).violations.map(v => `${v.id}: ${v.nodes.map(n => n.target).join(' ; ')}`));
        is(`${name} ${hash}: accessibility`, found, []);
      }
      if (name !== 'phone') await shot(page, `${name}-${hash.split('/').at(-1) || 'learn'}`);
    }
  }
  const page = await fresh(1280, 800); await open(page, '#/lesson/grid'); await tryCode(page, lessons.find(l => l.id === 'grid').answer);
  is('no phone keys on a computer', await page.locator('.keys').isVisible(), false);
  await page.getByRole('button', { name: 'Computer' }).click(); await shot(page, 'computer-grid-done');
  is('the wide preview shows three across', await page.frameLocator('.view iframe').locator('article').evaluateAll(a => new Set(a.map(x => x.offsetTop)).size), 1);
}

// These are the learner's side, not the app's: the mistakes this test types in on purpose, starting code
// that uses a name nobody has made yet,
// and Chrome refusing to move the cursor into a frame that's out of sight.
is('no errors in the browser', errors.filter(e => !/^\w+ is not defined$|Unexpected token ';'|this loop never ends|focus-without-user-activation/.test(e)), []);
console.log(`${good} passed, ${bad} failed`);
await browser.close(); server.close();
process.exit(bad ? 1 : 0);
