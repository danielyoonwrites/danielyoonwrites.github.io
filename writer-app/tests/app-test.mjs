// Tries the whole app in a test browser, the size of a phone and of a computer.
//   cd writer-app && npm run build && node tests/app-test.mjs [folder for screenshots]
// Needs Playwright, which is in Claude's cloud sessions.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { extname } from 'node:path';
const { chromium } = createRequire('/')('playwright');
const root = new URL('..', import.meta.url).pathname, shots = process.argv[2];
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json' };
const server = createServer((q, r) => { const p = new URL(q.url, 'http://x').pathname, f = root + (p === '/' ? 'index.html' : p.slice(1)); if (!existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': types[extname(f)] || 'text/plain' }); r.end(readFileSync(f)); }).listen(0);
await new Promise(ok => server.on('listening', ok));
const URL_ = `http://localhost:${server.address().port}/`;
let good = 0, bad = 0;
const is = (name, got, want = true) => { const a = JSON.stringify(got), b = JSON.stringify(want); if (a === b) good++; else { bad++; console.log(`FAILED ${name}\n  got  ${a}\n  want ${b}`); } };

const browser = await chromium.launch();
const phoneUA = 'Mozilla/5.0 (Linux; Android 15; SM-S921U) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36';
const errors = [];
const watch = p => { p.setDefaultTimeout(6000); p.on('pageerror', e => errors.push(e.message)); p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); };
const ready = async p => { await p.waitForSelector('body.ready'); await settled(p); };
async function fresh(size = { width: 360, height: 640 }, more = {}) {
  const phone = size.width < 700;
  const c = await browser.newContext({ viewport: size, hasTouch: phone, isMobile: phone, deviceScaleFactor: shots ? 2 : 1, userAgent: phone ? phoneUA : undefined, permissions: ['clipboard-read', 'clipboard-write'], serviceWorkers: 'block', ...more });
  const p = await c.newPage(); watch(p); await p.goto(URL_); await ready(p); return p;
}
// The screen for this address is up.
const settled = p => p.waitForFunction(() => document.body.dataset.at === (location.hash || '#/'));
// Taps something that goes to another screen, and waits for it.
const goes = async (p, does) => { const was = await p.evaluate(() => location.hash); await does(); await p.waitForFunction(w => location.hash !== w && document.body.dataset.at === (location.hash || '#/'), was); };
const tap = (p, what) => goes(p, () => (typeof what === 'string' ? p.locator(what) : what).click());
const back = p => goes(p, () => p.evaluate(() => history.back()));
const button = (p, name) => p.locator('#panel').getByRole('button', { name, exact: true });
const link = (p, name) => p.locator('#panel').getByRole('link', { name });
const choice = kind => `.kind[data-kind=${kind}]`, RESUME = '.resume, .chapters [aria-current=true]'; // where you stopped: on the cover, and on the novel's front page
const newNovel = async p => { await tap(p, choice('novel')); await tap(p, button(p, 'Add chapter')); };
const home = async p => { while (await p.evaluate(() => (location.hash || '#/') !== '#/')) { if (await p.locator('#panel').isHidden()) await tap(p, '#up'); else if (await p.locator('.over').count()) await tap(p, '.close'); else await tap(p, '.bar .up'); } };
const page = p => p.evaluate(() => [...document.querySelectorAll('.cm-line')].map(l => { let t = ''; const walk = e => e.childNodes.forEach(c => { if (c.nodeType === 3) t += c.data; else if (c.classList.contains('ghost')) t += `[${c.textContent}]`; else if (!c.classList.contains('cm-placeholder')) walk(c); }); walk(l); return t; }).join('\n').replace(/\u200b/g, ''));
const shot = async (p, name) => { if (shots) { await p.waitForTimeout(250); await p.screenshot({ path: `${shots}/${name}.png` }); } };
const text = (p, s) => p.locator(s).innerText();
const rows = p => p.locator('#panel .rows strong').allTextContents();
// Types like a person: on Android, the editor waits a moment after Enter.
const type = async (p, t) => { for (const [i, l] of t.split('\n').entries()) { if (i) { await p.keyboard.press('Enter'); await p.waitForTimeout(60); } await p.keyboard.type(l); } };
const press = async (p, k, n) => { while (n--) await p.keyboard.press(k); };
const end = async p => { await p.locator('.cm-content').click(); await p.keyboard.press('Control+End'); };
const parts_ = p => p.evaluate(() => [document.querySelectorAll('.chapters li').length, ...[...document.querySelectorAll('.card .open span')].map(x => x.textContent)]);
// Everything that's saved.
const saved = p => p.evaluate(() => new Promise(ok => { const r = indexedDB.open('writer-app'); r.onsuccess = () => { const s = ['books', 'scenes', 'drafts', 'days'], t = r.result.transaction(s), out = {}; for (const x of s) t.objectStore(x).getAll().onsuccess = e => { out[x] = e.target.result; }; t.oncomplete = () => { r.result.close(); ok(out); }; }; }));
// Moves every saved time back, as if the writing had happened earlier.
const older = (p, ms) => p.evaluate(ms => new Promise(ok => { const r = indexedDB.open('writer-app'); r.onsuccess = () => { const t = r.result.transaction(['scenes', 'drafts', 'days'], 'readwrite'); for (const [s, k] of [['scenes', 'edited'], ['drafts', 'at']]) { const c = t.objectStore(s).openCursor(); c.onsuccess = () => { if (c.result) { const v = c.result.value; if (v[k]) v[k] -= ms; c.result.update(v); c.result.continue(); } }; } t.oncomplete = () => { r.result.close(); ok(); }; }; }), ms);
const file = async (p, name) => { const [d] = await Promise.all([p.waitForEvent('download'), button(p, name).click()]); return [d.suggestedFilename(), readFileSync(await d.path(), 'utf8')]; };
const cutOff = p => p.evaluate(() => [...document.querySelectorAll('.bigcode, .bigcode span, .secret div, .secret button, .field input:not([type=password]), #top a, #strip > *, .bar a, .bar button, .cover h1, .kind, .kind *, .card, .card *, .chapters *, #name, .acts button, .resume')].filter(e => e.getClientRects().length).filter(e => { const r = e.getBoundingClientRect(); return r.right > innerWidth + .5 || r.left < -.5 || e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline'; }).map(e => e.id || e.className || e.textContent));

// Words that are too close in color to what's behind them (WCAG AA: 4.5 to 1, or 3 to 1 for big letters).
const faint = p => p.evaluate(() => {
  const see = c => { const [r, g, b, a = 1] = c.match(/[\d.]+/g).map(Number); return [r, g, b, a]; }, light = ([r, g, b]) => [r, g, b].map(v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }).reduce((t, v, i) => t + v * [.2126, .7152, .0722][i], 0);
  const behind = e => { for (; e; e = e.parentElement) { const c = see(getComputedStyle(e).backgroundColor); if (c[3] === 1) return c; } return [255, 255, 255, 1]; };
  return [...document.querySelectorAll('body *')].filter(e => e.getClientRects().length && !e.closest('[aria-hidden=true], [hidden], :disabled') && [...e.childNodes].some(c => c.nodeType === 3 && c.data.trim())).map(e => {
    const css = getComputedStyle(e), a = light(see(css.color)), b = light(behind(e)), ratio = (Math.max(a, b) + .05) / (Math.min(a, b) + .05), big = parseFloat(css.fontSize) >= 24 || parseFloat(css.fontSize) >= 18.66 && css.fontWeight >= 700;
    return ratio < (big ? 3 : 4.5) && `${e.textContent.trim().slice(0, 20)}: ${ratio.toFixed(1)}`;
  }).filter(Boolean);
});

const parts = {
async cover() {
// ---- The first visit, on a phone ----
let p = await fresh(); await shot(p, '01-cover');
is('the app opens on a cover', [await text(p, 'h1'), await p.locator('.kind strong').allInnerTexts()], ['What are you writing?', ['Document', 'Novel', 'Diary']]);
is('three kinds, three paints', await p.evaluate(() => new Set([...document.querySelectorAll('.kind i')].map(k => getComputedStyle(k).backgroundColor)).size), 3);
is('the sheet runs into the paper in the machine', await p.evaluate(() => { const a = document.querySelector('.page').getBoundingClientRect(), b = document.querySelector('.machine'), wide = parseFloat(getComputedStyle(b).backgroundSize); return [Math.abs(a.width - wide * .5684) < 1, Math.abs(a.bottom - b.getBoundingClientRect().top - 14) < 1, b.clientHeight > 100]; }), [true, true, true]);
is('nothing to keep writing yet', await p.locator('.resume').count(), 0);
is('nothing is saved just by looking', (await saved(p)).books, []);
is('it all fits on one screen', await p.evaluate(() => { const b = document.getElementById('panel'); return b.scrollHeight <= b.clientHeight && document.documentElement.scrollWidth <= innerWidth; }));

// ---- A document ----
await tap(p, choice('document')); is('a document opens on an empty page, ready to type', [await page(p), await p.evaluate(() => document.activeElement.className.includes('cm-content')), await p.locator('#title').getAttribute('placeholder')], ['', true, 'Title']);
is('the page starts at the top of the screen', await p.evaluate(() => document.querySelector('.cm-line').getBoundingClientRect().top - document.getElementById('desk').getBoundingClientRect().top < 80));
await home(p); is('an untouched one isn’t counted', [await text(p, `${choice('document')} small`), await p.locator('.resume').count()], ['One page', 0]);
await tap(p, choice('document')); is('and is used the next time', (await saved(p)).books.length, 1);
await type(p, 'Dear neighbors,\nThe street will be closed on Saturday.'); await shot(p, '02-document');
is('words on the page', await text(p, '#today'), '9 words');
await home(p); is('back on the cover', [await text(p, `${choice('document')} small`), (await text(p, '.resume')).replace(/\s+/g, ' ')], ['1 document', 'Keep writing Dear neighbors,']);
await tap(p, '.resume'); is('one tap back to the words', (await page(p)).slice(0, 15), 'Dear neighbors,');
await p.locator('#title').fill('Letter to the street'); await tap(p, '#up'); is('the documents', await rows(p), ['Letter to the street']);
await tap(p, button(p, 'New document')); await p.keyboard.type('Second.'); await tap(p, '#up'); is('newest first', await rows(p), ['Second.', 'Letter to the street']); await shot(p, '03-documents');
await tap(p, link(p, /Letter/)); await tap(p, '#drafts'); await button(p, 'Finish draft 1').click(); await p.locator('#panel .carbon').waitFor(); is('a document has drafts', [await rows(p), await text(p, '#draftno')], [['Draft 1'], 'Draft 2']);
await tap(p, '.close'); await tap(p, '#more'); await shot(p, '04-document-more');
is('a document as a text file', await file(p, 'Save it as a text file'), ['Letter to the street.txt', 'Letter to the street\n\nDear neighbors,\n\nThe street will be closed on Saturday.\n']);
await tap(p, link(p, 'How this document was written')); is('and its record', [await text(p, 'h1'), (await p.locator('#panel td').nth(4).innerText())], ['How this document was written', '9']); await tap(p, '.bar .up');
await tap(p, link(p, 'Delete this document')); is('it asks before deleting', [await text(p, 'h1'), await p.locator('.acts .main').innerText()], ['Delete this document?', 'Keep it']);
await goes(p, () => button(p, 'Keep it').click()); is('Keep it keeps it', await text(p, 'h1'), 'More'); await tap(p, link(p, 'Delete this document'));
await tap(p, button(p, 'Delete it')); { const s = await saved(p); is('gone for good, with its drafts and record, and the other one stays', [await text(p, 'h1'), await text(p, '#toast'), s.books.length, s.scenes.map(x => x.text), s.drafts.length, new Set(s.days.map(d => d.book)).size], ['What are you writing?', 'The document is deleted.', 1, ['Second.'], 0, 1]); }
await p.reload(); await ready(p); is('and stays gone', await text(p, `${choice('document')} small`), '1 document');
await p.context().close();
},
async page() {
// ---- Typing ----
let p = await fresh(); await newNovel(p);
await p.keyboard.type('The boat came in at dawn, empty.');
is('typing', await page(p), 'The boat came in at dawn, empty.');
await press(p, 'Backspace', 6); await p.keyboard.type('and nobody was steering it.');
is('Backspace crosses out the word you just typed', await page(p), 'The boat came in at dawn, [empty.]and nobody was steering it.');
await press(p, 'Backspace', 12); await p.keyboard.type('abaord'); await press(p, 'Backspace', 3); is('at once, even a few letters', await page(p), 'The boat came in at dawn, [empty.]and nobody was [steering it.]aba[ord]'); await press(p, 'Backspace', 1); await p.keyboard.type('oard.');
is('a small slip goes away when the word is finished, and whole words stay', await page(p), 'The boat came in at dawn, [empty.]and nobody was [steering it.]aboard.');
await p.waitForTimeout(700); await p.reload(); await ready(p);
is('a page that was open opens again, marks and all', (await page(p)).includes('['));
is('words today', await text(p, '#today').then(t => /^\d+ today$/.test(t)));

// ---- The page starts at the top, and the paper moves up once the line gets low ----
const line = () => p.evaluate(() => { const r = getSelection().getRangeAt(0).cloneRange(), b = r.getBoundingClientRect(), d = document.getElementById('desk'); return { y: b.height ? (b.top - d.getBoundingClientRect().top) / d.clientHeight : -1, moved: d.scrollTop }; });
await end(p); const y0 = await line(); is('near the top, the paper stays where it is', [y0.moved, y0.y < 0.35], [0, true]);
await type(p, ' She waited on the pier until the light changed.\nThe rope was still wet.'); await p.waitForTimeout(80); is('and while there’s room', (await line()).moved, 0); await shot(p, '05-typing');
await type(p, ' Somebody had tied it, and tied it well, with a knot she knew.\nHer father used to tie it that way, before the winter he stopped.\nShe looked back at the houses. Every window was dark, and one door was open.'.repeat(2)); await p.waitForTimeout(80); const y1 = await line();
await p.keyboard.type(' Then the bell rang, though nobody was near it, and the gulls went up all at once from the roof.'); await p.waitForTimeout(80); const y2 = await line();
is('low on the page, the line stays put and the paper moves', [y1.moved > 0, y2.moved > y1.moved, Math.abs(y1.y - y2.y) < 0.02, y1.y > 0.6 && y1.y < 0.8], [true, true, true, true]); await shot(p, '06-low');
await p.reload(); await ready(p); await p.waitForTimeout(150); is('and opens there again', await p.evaluate(() => { const l = [...document.querySelectorAll('.cm-line')].pop().getBoundingClientRect(), d = document.getElementById('desk').getBoundingClientRect(); return l.bottom <= d.bottom && l.top > d.top; }));

// ---- Tapping a crossed-out word ----
const before = await page(p), nth = p.locator('.ghost').first();
await nth.scrollIntoViewIfNeeded(); await nth.tap(); await shot(p, '07-ghost');
await p.locator('#ghost').getByText('Put it back').tap();
is('put it back, with its space', (await page(p)).includes('dawn, empty. and nobody'));
await p.locator('#undo').tap(); is('and undo that', await page(p), before);
await p.locator('.ghost').last().tap(); await p.locator('#ghost').getByText('Take it off the page').tap(); is('take one off the page', await page(p), before.replace('[steering it.]', '')); await p.locator('#undo').tap(); is('and undo that too', await page(p), before);
await end(p); await p.keyboard.type(' red'); await press(p, 'Backspace', 3); await p.keyboard.type('blue'); await press(p, 'Backspace', 4); await p.keyboard.type('gray'); is('two crossed-out words side by side stay two words', (await page(p)).endsWith(' [red][blue]gray'));
for (const [i, word, left] of [[3, 'blue', '[red]blue gray'], [2, 'red', 'red [blue]gray']]) { const one = p.locator('.ghost').nth(i); await one.tap(); is(`tapping ${word}`, await text(p, '#ghost s'), word); await p.locator('#ghost').getByText('Put it back').tap(); is('puts that one back, in its place', (await page(p)).endsWith(` ${left}`)); await p.locator('#undo').tap(); }
await end(p); await press(p, 'Backspace', 5); await p.locator('#marks').tap(); is('hiding the marks', await p.locator('.ghost').count(), 0);
await p.locator('#marks').tap(); is('showing them again', await p.locator('.ghost').count() > 0);

// ---- Finishing a draft, and changing it ----
await tap(p, '#drafts'); await shot(p, '08-drafts-empty');
await button(p, 'Finish draft 1').tap(); await p.locator('#panel .rows').waitFor();
is('the finished draft is on the list', await rows(p), ['Draft 1']);
await back(p); is('Back closes the screen, on a clean page', [await p.locator('#panel').isHidden(), await p.locator('.ghost').count(), await text(p, '#draftno')], [true, 0, 'Draft 2']);
await p.locator('.cm-content').tap(); await p.keyboard.press('Control+Home');
await press(p, 'ArrowRight', 13); await press(p, 'Backspace', 9); await p.keyboard.type('small boat drifted');
is('in the second draft, new words are red', (await p.locator('.fresh').allInnerTexts()).join('').includes('small boat drifted'));
await p.keyboard.press('Control+End'); await p.keyboard.press('Enter'); await p.waitForTimeout(60); await p.keyboard.type('She pulled it closer.');
await tap(p, '#drafts'); await tap(p, p.locator('#panel .rows a').first());
is('comparing with draft 1', (await p.locator('#panel .sheet ins').allInnerTexts()).join('|').includes('She pulled it closer.')); await shot(p, '09-compare');
await button(p, 'This draft').tap(); await p.locator('.sheet.copy').waitFor(); is('the old draft reads clean', !(await text(p, '#panel .sheet')).includes('small')); await shot(p, '10-old-draft');
await p.locator('#panel input').fill('The quiet opening'); await p.locator('#panel input').press('Enter'); await p.waitForFunction(() => document.getElementById('heading').textContent === 'The quiet opening'); good++;
await tap(p, '.bar .up'); is('back to the drafts', await text(p, 'h1'), 'Drafts');
await button(p, 'One paragraph').tap(); await p.locator('.sheet, #panel p').first().waitFor();
await tap(p, '.bar .close'); await p.waitForTimeout(150); is('Close goes back to the page, and it stays closed', [await p.locator('#panel').isHidden(), await p.evaluate(() => location.hash.split('/').length)], [true, 3]);
await p.locator('.cm-line').first().tap(); await tap(p, '#drafts'); await p.locator('.older').waitFor();
is('the paragraph’s older version', (await text(p, '.older .sheet')).startsWith('The boat came in at dawn')); await shot(p, '11-paragraph');
const beforeBack = await page(p); await tap(p, button(p, 'Bring this version back'));
is('it comes back, and the newer words are crossed out, not lost', [(await page(p)).replace(/\[[^\]]*\]/g, '').startsWith('The boat came in'), (await page(p)).includes('small'), (await text(p, '#toast')).startsWith('It’s back')], [true, true, true]);
is('only that paragraph changed', (await page(p)).endsWith('She pulled it closer.'));
await p.locator('#undo').tap(); is('undo takes it out again', await page(p), beforeBack);

// ---- A break of half an hour keeps a draft by itself ----
const here = await p.evaluate(() => location.hash); await p.waitForTimeout(700); await p.goto(URL_ + 'manifest.webmanifest'); await p.evaluate(() => { localStorage.removeItem('writer-app:last'); }); await older(p, 40 * 60000);
await p.goto(URL_ + here); await ready(p); await end(p); await p.keyboard.type(' Then she ran.'); await p.waitForTimeout(700);
await tap(p, '#drafts'); is('the app kept one by itself, just once', await rows(p), ['Kept by itself', 'The quiet opening']);
await tap(p, p.locator('#panel .rows a').first()); is('with the page as it was before the break', await p.locator('.sheet ins').allInnerTexts(), [' Then she ran.']);
await back(p); await tap(p, p.locator('#panel .rows a').last()); await tap(p, button(p, 'Bring this draft back'));
is('the whole draft comes back', (await page(p)).replace(/\[[^\]]*\]/g, '').trim().startsWith('The boat came in at dawn, and nobody was aboard. She waited'));
await tap(p, '#drafts'); is('and what was there is kept', await p.locator('#panel .rows a').count(), 3);
await p.context().close();
},
async novel() {
// ---- A novel's front page ----
let p = await fresh(); await tap(p, choice('novel')); await shot(p, '12-novel-new');
is('everything you can add', await p.locator('.in button, .card button').allInnerTexts(), ['Add chapter', 'Add idea', 'Add research', 'Add character', 'Add place']);
is('on one screen', await p.evaluate(() => { const b = document.getElementById('panel'); return b.scrollHeight <= b.clientHeight; }));
await p.locator('#name').fill('Harbor'); await tap(p, button(p, 'Add chapter')); await p.keyboard.type('The rope was wet.');
is('chapter 1, in this novel', [await p.locator('#title').getAttribute('placeholder'), await text(p, '#where'), await text(p, '#today')], ['Chapter 1', 'Harbor', '4 today']);
await tap(p, '#drafts'); await button(p, 'Finish draft 1').tap(); await p.locator('#panel .rows').waitFor(); await tap(p, '.close');
await tap(p, '#up'); is('back at the front, with a way on', [await p.locator('#name').inputValue(), await text(p, RESUME), await parts_(p)], ['Harbor', 'Chapter 1\n4 words', [1, 'Lines, scenes, what-ifs', 'Facts and links', 'Who’s in it', 'Where it happens']]);
await tap(p, button(p, 'Add chapter')); is('a new chapter is empty, and the next one', [await page(p), await p.locator('#title').getAttribute('placeholder')], ['', 'Chapter 2']);
await back(p); await tap(p, button(p, 'Add chapter')); is('an empty chapter is used, not piled up', (await saved(p)).books[0].order.length, 2);
await p.locator('#title').fill('The locked door'); await p.locator('#title').press('Enter'); await p.keyboard.type('Nobody had the key.'); await tap(p, '#up');

// ---- Ideas, research, characters and places ----
const note = async (kind, name, words) => { await button(p, `Add ${kind}`).dblclick(); await p.waitForFunction(() => location.hash.startsWith('#/page') && document.body.dataset.at === location.hash); if (name) { await p.keyboard.type(name); await p.keyboard.press('Enter'); } await p.keyboard.type(words); };
await note('idea', '', 'What if the keeper sent the boat?'); is('an idea opens on a blank line, with no draft number', [await page(p), await p.locator('#drafts').isVisible(), await p.locator('#notes').isVisible()], ['What if the keeper sent the boat?', false, false]); await shot(p, '13-idea'); await tap(p, '#up');
await note('research', '', 'Two turns, then a figure eight: https://www.example.com/cleat-hitch.'); await p.locator('.link').first().click(); await p.locator('#ghost a').waitFor();
is('a link in it opens', await p.locator('#ghost a').evaluate(a => [a.href, a.target, a.rel]), ['https://www.example.com/cleat-hitch', '_blank', 'noopener noreferrer']); await shot(p, '14-research'); await tap(p, '#up');
await note('character', 'Mara', 'Always checks the ropes.'); is('a character starts with a name', await p.locator('#title').inputValue(), 'Mara'); await tap(p, '#up');
await note('character', 'Ben', 'Never asks.'); await tap(p, '#up'); await note('place', 'The pier', 'Tar and gulls.'); await tap(p, '#up');
is('each has its count, and a double tap makes only one', await parts_(p), [2, '1 card', '1 card', '2 cards', '1 card']); await shot(p, '15-novel');
is('notes aren’t in the novel’s words', await text(p, '.words'), '8 words');
await button(p, 'Add idea').click(); await p.waitForFunction(() => location.hash.startsWith('#/page') && document.body.dataset.at === location.hash); await tap(p, '#up'); is('an idea nobody typed isn’t counted', (await parts_(p))[1], '1 card');
await tap(p, link(p, /^Characters/)); is('the characters, by name', await rows(p), ['Ben', 'Mara']); await tap(p, link(p, /^Mara/)); is('and each one opens', await page(p), 'Always checks the ropes.');
await tap(p, '#more'); await tap(p, link(p, 'Delete this character')); await shot(p, '16-delete'); await tap(p, button(p, 'Delete it')); is('a note can be deleted', [(await parts_(p))[3], await text(p, '#toast')], ['1 card', 'The character is deleted.']);
for (let i = 0; i < 2; i++) await goes(p, () => p.evaluate(() => history.forward())); is('and its old address says so', await text(p, 'h1'), 'Not here any more'); await home(p); await tap(p, choice('novel')); await p.waitForTimeout(150); is('Novel opens the one you have, and doesn’t start another', [await p.locator('#name').inputValue(), (await saved(p)).books.length], ['Harbor', 1]);

// ---- Notes next to the chapter ----
await tap(p, RESUME); is('the marked chapter is the one you were in', await p.locator('#title').inputValue(), 'The locked door'); await tap(p, '#notes'); await shot(p, '17-notes');
is('the notes, folded up', await p.locator('summary').allInnerTexts(), ['Ideas (1)', 'Research (1)', 'Characters (1)', 'Places (1)']);
await p.locator('summary').nth(1).click(); await p.locator('details').nth(1).getByRole('link').waitFor(); await p.waitForTimeout(80); is('one fold open at a time', await p.locator('details[open]').count(), 1);
await tap(p, p.locator('details[open] .rows a')); is('a note to read, with its link', [await p.locator('.sheet a').getAttribute('href'), await text(p, '.sheet')], ['https://www.example.com/cleat-hitch', 'Two turns, then a figure eight: https://www.example.com/cleat-hitch.']);
await back(p); is('back to the same fold', await p.locator('details[open] summary').innerText(), 'Research (1)');
await tap(p, '.close'); is('and the chapter is where it was', await page(p), 'Nobody had the key.');

// ---- The chapters ----
await tap(p, '#up'); await tap(p, link(p, 'All chapters')); is('chapters', await rows(p), ['Chapter 1', 'The locked door']);
await button(p, 'Move or take out').tap(); await p.getByRole('button', { name: 'Move The locked door up' }).tap(); await p.waitForFunction(() => document.querySelector('.rows strong').textContent === 'The locked door'); await shot(p, '18-chapters');
is('any order', await rows(p), ['The locked door', 'Chapter 2']);
await p.getByRole('button', { name: 'Take out The locked door' }).tap(); await p.locator('summary').waitFor();
is('a chapter taken out', [await p.locator('#panel ol strong').allInnerTexts(), await text(p, 'summary'), await text(p, '#toast span')], [['Chapter 1'], 'Taken out (1)', 'The locked door is taken out.']);
await p.locator('#toast button').tap(); await p.waitForFunction(() => !document.querySelector('summary')); is('and put back where it was', await rows(p), ['The locked door', 'Chapter 2']);
await p.getByRole('button', { name: 'Take out Chapter 2' }).tap(); await p.locator('summary').click(); await button(p, 'Put it back').tap(); await p.waitForFunction(() => !document.querySelector('summary')); is('later too', await rows(p), ['The locked door', 'Chapter 2']);
await button(p, 'Done').tap(); await link(p, /locked/).waitFor(); await tap(p, link(p, /locked/)); is('it opens with its words', await page(p), 'Nobody had the key.');

// ---- The record, the files ----
await end(p); await p.evaluate(() => navigator.clipboard.writeText(' Five words from somewhere else.')); await p.keyboard.press('Control+v'); await p.waitForTimeout(100);
is('words today are the typed ones', await text(p, '#today'), '8 today');
await tap(p, '#more'); await tap(p, link(p, 'How this novel was written'));
const facts = Object.fromEntries(await p.locator('#panel table').first().locator('tr').evaluateAll(t => t.map(r => [r.children[0].textContent, r.children[1].textContent])));
is('the record counts typed and pasted words apart, and no notes', [facts['Words typed'], facts['Words that came in at once (pasted or dictated)'], facts['Drafts finished'], facts['Drafts the app kept by itself']], ['8', '5', '1', '0']); await shot(p, '19-record');
{ const [name, t] = await file(p, 'Save this record'); is('the record as a file', [name, t.startsWith('How this novel was written: Harbor'), t.includes('It can’t prove who thought of them')], ['Harbor - how it was written.txt', true, true]); }
await p.locator('#panel .switch input').click(); await p.locator('table').getByText('It’s off now').waitFor(); await p.locator('#panel .switch input').click(); await p.locator('table').getByText('Part of the time').waitFor(); good++;
await tap(p, '.bar .up'); is('the novel’s own menu', await text(p, 'h1'), 'This novel');
{ const [name, t] = await file(p, 'Save it as a text file'); is('the novel as a file, without marks or notes', [name, t], ['Harbor.txt', 'Harbor\n\n\nThe locked door\n\nNobody had the key. Five words from somewhere else.\n\n\nChapter 2\n\nThe rope was wet.\n']); }

// ---- The backup ----
const settings = async () => { await home(p); await tap(p, link(p, 'Settings and backup')); };
const open = async (raw, t = p) => { await t.evaluate(() => { document.getElementById('toast').hidden = true; }); await t.locator('#file').setInputFiles({ name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(raw) }); await t.waitForFunction(() => !document.getElementById('toast').hidden && /backup/.test(document.getElementById('toast').textContent) && !/downloads/.test(document.getElementById('toast').textContent)); return text(t, '#toast'); };
await settings(); await shot(p, '20-settings'); const [, backup] = await file(p, 'Save a backup');
is('the same backup adds nothing', await open(backup), 'Everything in that backup is already here.'); is('another file changes nothing', (await open('nope')).includes('nothing changed'));
await home(p); await tap(p, choice('novel')); await p.locator('#name').fill('Harbor lights'); await settings();
is('an older one comes in beside what you have', [await open(backup), await text(p, `${choice('novel')} small`)], ['Added from the backup: 1 novel.', '2 novels']);
await tap(p, choice('novel')); is('with its own name', (await rows(p)).sort(), ['Harbor (from a backup)', 'Harbor lights']);
{ const q = await fresh(); await tap(q, link(q, 'Settings and backup')); is('on a new phone, the novel comes back whole', [await open(backup, q), await text(q, `${choice('novel')} small`)], ['Added from the backup: 1 novel.', 'Harbor: 2 chapters']); await tap(q, choice('novel')); is('notes and all', await parts_(q), [2, '1 card', '1 card', '1 card', '1 card']); await tap(q, RESUME); is('and its words', await page(q), 'Nobody had the key. Five words from somewhere else.'); await q.context().close(); }

// ---- More than one novel, and deleting one ----
await tap(p, button(p, 'New novel')); await p.locator('#name').fill('Second'); await tap(p, button(p, 'Add chapter')); await p.keyboard.type('Other words.'); await tap(p, '#up'); await tap(p, link(p, 'More')); await tap(p, link(p, 'All novels, and a new one')); is('novels, newest first', (await rows(p))[0], 'Second');
await tap(p, link(p, /from a backup/)); await tap(p, link(p, 'More')); await tap(p, link(p, 'Delete this novel')); is('it says what would go', (await text(p, '#panel .in p')).startsWith('This deletes 2 chapters and 4 notes, with every draft, for good.')); await tap(p, button(p, 'Delete it'));
{ const s = await saved(p); is('only that novel is gone', [s.books.map(b => b.title).sort(), s.scenes.filter(x => x.text.startsWith('Nobody')).length, await text(p, '#toast')], [['Harbor lights', 'Second'], 1, 'The novel is deleted.']); }

// ---- A long novel, with a long name ----
{ const q = await fresh(), many = 20, book = { id: 'long', kind: 'novel', title: 'The Very Long Winter of the Lighthouse Keeper’s Daughter', order: Array.from({ length: many }, (_, i) => `c${i + 1}`), last: 'c9', made: 1 };
  const scenes = book.order.map((id, i) => ({ id, book: 'long', title: i % 2 ? 'What the harbormaster saw from his window that night' : '', text: 'Five words from somewhere else.', marks: {}, draft: 1, edited: 1 + i, made: 1 }));
  await tap(q, link(q, 'Settings and backup')); await open(JSON.stringify({ app: 'writer-app', version: 1, books: [book], scenes, drafts: [], days: [] }), q); await tap(q, choice('novel')); await shot(q, '22-long-novel');
  is('a long novel shows the chapters around the one you were in', await q.locator('.chapters a').evaluateAll(a => a.map(x => x.firstChild.textContent.match(/\d+/)[0])), ['7', '8', '9', '10', '11']);
  is('nothing is cut off, not even its name', [await cutOff(q), await q.locator('#name').evaluate(e => e.scrollHeight <= e.clientHeight + 1 && e.clientHeight > 60)], [[], true]);
  await tap(q, link(q, 'All 20 chapters')); is('and all of them one tap away', (await rows(q)).length, 20); await q.context().close(); }

// ---- Closing the app in the middle of a word ----
await tap(p, '.resume'); await end(p); await p.keyboard.type(' Not lost');
const same = p.context(); await p.close({ runBeforeUnload: true }); await new Promise(ok => setTimeout(ok, 300)); p = await same.newPage(); watch(p); await p.goto(URL_); await ready(p);
is('the app opens on the cover again, one tap from the last words', (await text(p, '.resume')).replace(/\s+/g, ' '), 'Keep writing Chapter 1 in Second'); await tap(p, '.resume'); is('and they’re there', await page(p), 'Other words. Not lost');
// ---- Two tabs ----
const p2 = await same.newPage(); watch(p2); await p2.goto(URL_); await ready(p2);
is('the first tab stops when a second one opens', [await p.locator('#elsewhere').isVisible(), await p2.locator('#elsewhere').isVisible()], [true, false]);
await Promise.all([p.waitForEvent('load'), p.locator('#here').tap()]); await ready(p); await p2.waitForTimeout(100); is('and can take over again', [await p.locator('#elsewhere').isVisible(), await p2.locator('#elsewhere').isVisible()], [false, true]);
await same.close();
},
async around() {
// ---- The phone's Back button goes one step back, and a link to where you came from doesn't pile up ----
let p = await fresh(); const at = () => p.evaluate(() => (location.hash || '#/').replace(/[\w-]{36}/g, 'ID')), steps = () => p.evaluate(() => history.length);
await newNovel(p); await p.keyboard.type('One.'); await tap(p, '#more'); const n0 = await steps(); await tap(p, link(p, 'Settings and backup')); is('Settings knows where you came from', await text(p, '.bar .up'), 'Back'); await tap(p, '.bar .up'); is('and goes back there', [await at(), await text(p, 'h1')], ['#/page/ID/more', 'More']);
await back(p); is('Back: the page', [await at(), await page(p)], ['#/page/ID', 'One.']); await back(p); is('Back: the novel', await at(), '#/novel/ID'); await back(p); is('Back: the cover', [await at(), await p.locator('.kinds').count()], ['#/', 1]);
await p.evaluate(() => history.forward()); await p.waitForFunction(() => location.hash.startsWith('#/novel') && document.body.dataset.at === location.hash); await tap(p, '.bar .up'); is('Home goes back too', await at(), '#/'); is('nothing piled up', await steps() <= n0 + 1);
// Undo works after a visit to another screen.
await tap(p, '.resume'); await end(p); await p.keyboard.type(' Two.'); await tap(p, '#up'); await tap(p, RESUME); await p.locator('#undo').tap(); is('undo still works after leaving the page', await page(p), 'One.');
// Two quick taps, Back before a page is open, and typing right up to leaving.
await p.locator('#redo').tap(); await home(p); await p.evaluate(() => { document.querySelector('.resume').click(); history.back(); }); await p.waitForTimeout(400); await settled(p); is('Back before a page is open', [await at(), await p.locator('#stage').isVisible()], ['#/', false]);
await tap(p, '.resume'); await end(p); await p.keyboard.type(' Three.'); await p.locator('#up').click(); await p.keyboard.type('x'); await settled(p); await tap(p, RESUME); is('the last words before leaving are kept', (await page(p)).startsWith('One. Two. Three.'));
await p.evaluate(() => { const real = history.go; history.go = () => { history.go = real; }; }); await tap(p, '#up'); is('if the browser doesn’t go back, the app still does', [await at(), await p.locator('.card').count()], ['#/novel/ID', 4]); await home(p);
// Addresses that aren't there.
for (const [hash, heading] of [['#/page/nope', 'Not here any more'], ['#/novel/nope', 'Not here any more'], ['#/diary/tomorrow', 'Not here any more'], ['#/scenes', 'What are you writing?'], ['#/more', 'What are you writing?']]) { await p.goto('about:blank'); await p.goto(URL_ + hash); await ready(p); is(`an address that isn’t there: ${hash}`, await text(p, 'h1'), heading); }
// The keyboard alone.
await p.context().close(); p = await fresh({ width: 1280, height: 800 }); await p.keyboard.press('Tab'); await p.keyboard.press('Tab'); await goes(p, () => p.keyboard.press('Enter')); is('the keyboard reaches the novel', await at(), '#/novel/ID');
await tap(p, button(p, 'Add chapter')); await p.keyboard.type('One.'); await tap(p, '#drafts'); await goes(p, () => p.keyboard.press('Escape')); is('Escape closes what’s over the page, and the page keeps its place', [await at(), await p.evaluate(() => document.activeElement.id)], ['#/page/ID', 'drafts']);
await p.context().close();
// It says so inside KakaoTalk, and when a page can't be saved.
p = await fresh({ width: 360, height: 640 }, { userAgent: `${phoneUA} KAKAOTALK 25.1` }); is('inside KakaoTalk', (await text(p, '.cover .notice')).startsWith('You’re inside KakaoTalk')); await newNovel(p); await p.keyboard.type('Keep me.'); await p.waitForTimeout(700);
await p.evaluate(() => { const real = IDBDatabase.prototype.transaction; window.fix = () => { IDBDatabase.prototype.transaction = real; }; IDBDatabase.prototype.transaction = function (s, m, o) { if (m === 'readwrite') throw new Error('full'); return real.call(this, s, m, o); }; });
await p.keyboard.type(' And me.'); await p.locator('#up').click(); await p.locator('#trouble').waitFor(); await settled(p); is('a page that can’t be saved stays open', [await at(), await page(p)], ['#/page/ID', 'Keep me. And me.']);
await p.evaluate(() => window.fix()); await end(p); await p.keyboard.type(' Saved.'); await p.waitForTimeout(800); is('and is saved when it can be', [await p.locator('#trouble').isVisible(), (await saved(p)).scenes[0].text], [false, 'Keep me. And me. Saved.']);
await p.context().close();
},
async keyboard() {
// ---- A phone keyboard, which sends whole words while they're being composed ----
let p = await fresh(); await newNovel(p); await p.locator('.cm-content').tap(); const cdp = await p.context().newCDPSession(p);
const compose = async w => { for (let i = 1; i <= w.length; i++) { await cdp.send('Input.imeSetComposition', { text: w.slice(0, i), selectionStart: i, selectionEnd: i }); } await cdp.send('Input.insertText', { text: w }); };
for (const w of ['She', ' ', 'opend', ' ', 'the', ' ', 'door']) await compose(w);
is('composing words', await page(p), 'She opend the door');
for (const w of ['d', 'do', 'doo']) await cdp.send('Input.imeSetComposition', { text: w, selectionStart: w.length, selectionEnd: w.length, replacementStart: 14, replacementEnd: 18 }).catch(() => {});
await p.waitForTimeout(100); is('and changing the one being composed leaves no mark', await p.locator('.ghost').count(), 0);
for (const w of ['나', '나는']) await cdp.send('Input.imeSetComposition', { text: w, selectionStart: w.length, selectionEnd: w.length });
await cdp.send('Input.insertText', { text: '나는' }); is('Korean', (await page(p)).endsWith('나는'));
// The same messages Chrome on Android sends for its keyboard's Backspace and its corrections.
const send = (from, to, text) => p.evaluate(([from, to, text]) => { const c = document.querySelector('.cm-content').editContext, at = from + text.length; c.updateText(from, to, text); c.updateSelection(at, at); c.dispatchEvent(new TextUpdateEvent('textupdate', { updateRangeStart: from, updateRangeEnd: to, text, selectionStart: at, selectionEnd: at })); }, [from, to, text]);
is('the app uses Android’s own way of typing', await p.evaluate(() => !!document.querySelector('.cm-content').editContext));
const now = await page(p); for (let i = now.length; i > now.length - 8; i--) await send(i - 1, i, '');
await p.waitForTimeout(100); is('the keyboard’s own delete crosses words out too', [await page(p), await p.locator('.ghost').count()], [now.slice(0, -8) + '[' + now.slice(-8) + ']', 1]);
await compose('gate'); await p.waitForTimeout(80); is('and typing goes on after them', (await page(p)).endsWith(']gate'));
for (const w of [' ', 'gate']) await compose(w); for (const n of [3, 2, 1, 0]) { const at = (await p.evaluate(() => document.querySelector('.cm-content').editContext.text)).length - n - 1; await send(at, at + n + 1, 'gate'.slice(0, n)); } await compose('fence'); await p.waitForTimeout(80); is('a keyboard that sends the word again, one letter shorter each time, crosses it out the same way', (await page(p)).endsWith(']gate [gate]fence'));
await p.locator('.ghost').last().tap(); is('the one you tap', await text(p, '#ghost s'), 'gate'); await p.locator('#ghost').getByText('Put it back').tap(); is('comes back in its own place', (await page(p)).endsWith(']gate gate fence')); await p.locator('.cm-content').tap(); await p.keyboard.press('Control+End');
await tap(p, '#up'); await tap(p, button(p, 'Add chapter')); await compose('Night'); await p.waitForTimeout(80); is('and in a new chapter', await page(p), 'Night');
await tap(p, '#up'); await tap(p, button(p, 'Add idea')); await compose('Fog'); await p.waitForTimeout(80); is('and in an idea', await page(p), 'Fog');
await home(p); await tap(p, choice('diary')); const under = async (...all) => { for (const w of all) await cdp.send('Input.imeSetComposition', { text: w, selectionStart: w.length, selectionEnd: w.length }); await p.waitForTimeout(80); };
await compose('home'); await under(); await p.keyboard.type(' '); await under('h', 'ho', 'hom', 'home', 'hom', 'ho', 'h', ''); is('a word taken back while it’s still underlined is crossed out', await page(p), 'home [home]');
await p.keyboard.type('나는 '); await under('ㅎ', '하', '한', '하', 'ㅎ', ''); is('and a Korean syllable, whole', await page(p), 'home [home]나는 [한]');
await p.context().close();
},
async older() {
// ---- Chrome on Android before version 126, which types another way: a held-down Backspace skips no letters ----
const c = await browser.newContext({ viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true, userAgent: phoneUA, serviceWorkers: 'block' }), p = await c.newPage(); watch(p);
await p.addInitScript(() => { delete window.EditContext; }); await p.goto(URL_); await ready(p); await tap(p, choice('diary')); await p.keyboard.type('We ate dinner on the floor');
for (let i = 0; i < 9; i++) { await p.keyboard.press('Backspace'); await p.waitForTimeout(20); } is('held down, the older way', await page(p), 'We ate dinner on [the floor]');
await p.keyboard.type('a blanket.'); is('and typing goes on', await page(p), 'We ate dinner on [the floor]a blanket.');
await c.close();
},
async offline() {
// ---- No internet, a very long chapter, and the phone's keyboard open ----
let p = await fresh({ width: 360, height: 640 }, { serviceWorkers: 'allow' });
await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForFunction(() => navigator.serviceWorker.controller); await settled(p);
await newNovel(p); await p.keyboard.type('Written on a train.'); await p.waitForTimeout(700);
await p.context().setOffline(true); await p.goto(URL_); await ready(p); await tap(p, '.resume');
is('it opens without internet, fonts and all', [await page(p), await p.evaluate(() => document.fonts.check('17px "Courier Prime"'))], ['Written on a train.', true]);
is('and its pictures', await p.evaluate(async () => { const seen = []; for (const f of ['cover-red', 'cover-red-night', 'roller-red', 'roller-blue', 'roller-yellow', 'wide-red']) { const i = new Image(); i.src = `images/${f}.webp`; await i.decode(); seen.push(i.naturalWidth > 1000); } return seen.every(Boolean); }));
const long = Array.from({ length: 400 }, (_, i) => `Paragraph ${i + 1}. She waited on the pier until the light changed, and the rope was still wet, and somebody had tied it well.`).join('\n');
await end(p); await p.evaluate(t => navigator.clipboard.writeText(t), long); await p.keyboard.press('Control+v'); await p.waitForTimeout(300);
const inSight = () => p.evaluate(() => { const l = [...document.querySelectorAll('.cm-line')].pop().getBoundingClientRect(), d = document.getElementById('desk').getBoundingClientRect(); return l.bottom <= d.bottom && l.bottom > d.top + 60; });
await tap(p, '#up'); await tap(p, RESUME); await p.waitForTimeout(250); is('a long chapter opens where you stopped', [await inSight(), (await text(p, '.cm-content')).includes('Paragraph 400.')], [true, true]);
await end(p); await p.setViewportSize({ width: 360, height: 340 }); await p.waitForTimeout(200);
const slow = await p.evaluate(async () => { const t = []; const c = document.querySelector('.cm-content').editContext; for (let i = 0; i < 40; i++) { const at = c.text.length, a = performance.now(); c.updateText(at, at, 'a'); c.updateSelection(at + 1, at + 1); c.dispatchEvent(new TextUpdateEvent('textupdate', { updateRangeStart: at, updateRangeEnd: at, text: 'a', selectionStart: at + 1, selectionEnd: at + 1 })); await new Promise(requestAnimationFrame); t.push(performance.now() - a); } return t.sort((x, y) => x - y)[20]; });
is('typing at the end of 9,000 words keeps up', slow < 60); if (slow >= 60) console.log(`  ${slow} ms a letter`);
is('with the keyboard open, the line being typed is in sight, and most of the screen is for words', [await inSight(), await p.evaluate(() => document.getElementById('desk').clientHeight / innerHeight > .55)], [true, true]); await shot(p, '21-keyboard');
await p.context().close();
},
async before() {
// ---- What the first versions saved: a book with scenes, no kinds, and a diary ----
let p = await fresh(); await p.goto(URL_ + 'manifest.webmanifest');
await p.evaluate(() => new Promise(ok => { const r = indexedDB.open('writer-app'); r.onsuccess = () => { const t = r.result.transaction(['books', 'scenes', 'drafts', 'days'], 'readwrite'), m = (typed, ghosts = []) => ({ ghosts, added: [], count: { typed, pasted: 0, cut: 0 } }), put = (s, v) => t.objectStore(s).put(v), at = Date.now() - 6e4;
  put('books', { id: 'b1', title: '', order: ['s1', 's2'], made: at, last: 's1', paused: false }); put('books', { id: 'b2', title: '', order: ['s4'], made: at + 5, last: 's4', paused: false });
  put('scenes', { id: 's1', book: 'b1', title: '', text: 'Old words.', marks: m(3, [{ pos: 4, text: 'lost ' }]), draft: 2, made: at, edited: at + 9, removed: 0, caret: 3 }); put('scenes', { id: 's2', book: 'b1', title: 'The end', text: 'More.', marks: m(1), draft: 1, made: at, edited: at + 1, removed: 0 }); put('scenes', { id: 's3', book: 'b1', title: '', text: 'Cut scene.', marks: m(2), draft: 1, made: at, edited: at, removed: at }); put('scenes', { id: 's4', book: 'b2', title: '', text: '', marks: m(0), draft: 1, made: at, edited: 0, removed: 0 });
  put('scenes', { id: 'diary 2026-12-20', book: 'diary', date: '2026-12-20', title: '', text: 'Old day.', marks: m(2), draft: 1, made: at, edited: at + 2, removed: 0 }); put('drafts', { id: 'd1', scene: 's1', book: 'b1', at, text: 'Old lost words.', marks: m(3), number: 1, name: '' }); put('days', { id: 'b1 2026-12-22', book: 'b1', date: '2026-12-22', typed: 3, pasted: 0, cut: 1, ms: 5000 });
  t.oncomplete = () => { r.result.close(); localStorage.setItem('writer-app:book', 'b1'); localStorage.setItem('writer-app:diary', 'open'); localStorage.setItem('writer-app:last', JSON.stringify({ id: 's1', text: 'Old words. Typed as it closed.', marks: m(7, [{ pos: 4, text: 'lost ' }]), edited: at + 5000 })); ok(); }; }; }));
await p.goto(URL_); await ready(p); is('a book from before is a novel, and an empty one isn’t shown', [await p.locator('.kind small').allInnerTexts(), (await text(p, '.resume')).replace(/\s+/g, ' ')], [['One page', 'Untitled novel: 2 chapters', '1 day so far'], 'Keep writing Chapter 1 in Untitled novel']);
await tap(p, '.resume'); is('with its words, its marks, its draft, and what was typed as it closed', [await page(p), await text(p, '#draftno')], ['Old [lost ]words. Typed as it closed.', 'Draft 2']); await tap(p, '#drafts'); is('its older draft', await rows(p), ['Draft 1']); await tap(p, '.close');
await tap(p, '#up'); await tap(p, link(p, 'All chapters')); is('its scenes are chapters, the one that was taken out too', [await p.locator('ol strong').allTextContents(), await text(p, 'summary')], [['Chapter 1', 'The end'], 'Taken out (1)']); await tap(p, '.bar .up'); await tap(p, link(p, 'More')); await tap(p, link(p, 'How this novel was written')); is('its record', (await p.locator('table').first().innerText()).includes('Words typed'));
await home(p); await tap(p, choice('diary')); await tap(p, '#days'); await tap(p, p.locator('#panel .rows a')); is('and the diary', await page(p), 'Old day.');
is('nothing left behind from before', await p.evaluate(() => Object.keys(localStorage).filter(k => /book|diary/.test(k))), []);
await p.context().close();
},
async diary() {
// ---- The diary: one page for each day ----
const at = t => new Date(`2026-12-${t}:00`);
let p = await fresh({ width: 360, height: 640 }, { timezoneId: 'America/Los_Angeles', acceptDownloads: true });
const clock = t => p.clock.setFixedTime(at(t)), comeBack = async () => { await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await p.waitForTimeout(250); };
const diaryOf = async () => { const s = await saved(p); return { pages: s.scenes.filter(x => x.date).map(x => [x.date, x.text]), drafts: s.drafts.filter(x => x.book === 'diary').map(x => x.scene), days: s.days.map(x => x.book), all: JSON.stringify(s) }; };
await clock('22T21:00'); await p.reload(); await ready(p); await tap(p, choice('diary'));
is('the diary opens on today, ready to type', [await text(p, '#date'), await text(p, '#where'), await page(p), await p.evaluate(() => document.activeElement.className.includes('cm-content'))], ['Tuesday, December 22, 2026', 'Home', '', true]);
is('with no draft number and no title', [await p.locator('#drafts').isVisible(), await p.locator('#title').isVisible()], [false, false]);
await p.waitForTimeout(700); is('looking at an empty day doesn’t make a page', (await diaryOf()).pages, []);
await p.keyboard.type('We ate dinner on the floor and laughed.'); await press(p, 'Backspace', 12); await p.keyboard.type('because the chairs were gone.');
is('Backspace crosses out here too', await page(p), 'We ate dinner on the floor [and laughed.]because the chairs were gone.');
is('the words on this page', await text(p, '#today'), '11 words'); await shot(p, '22-diary');
await home(p); is('the cover says so', [await text(p, `${choice('diary')} small`), await p.locator('.resume').count()], ['Today: 11 words', 0]);
is('the diary is in no record', (await diaryOf()).days, []);

// ---- Midnight, and the next days ----
await tap(p, choice('diary')); await clock('22T23:50'); await end(p); await p.keyboard.type(' It is late.');
await clock('23T00:05'); await comeBack(); is('just past midnight, the page you were on stays', await text(p, '#date'), 'Tuesday, December 22, 2026');
await clock('23T08:00'); await comeBack(); is('in the morning, it’s a new page', [await text(p, '#date'), await page(p)], ['Wednesday, December 23, 2026', '']);
await p.locator('.cm-content').tap(); await p.keyboard.type('Rain all morning.');
await tap(p, '#days'); is('the days, newest first', await rows(p), ['Today', 'Tue, Dec 22']);
await goes(p, () => p.locator('#panel input[type=date]').fill('2026-11-30')); is('any other day', await text(p, '#date'), 'Monday, November 30, 2026'); await p.locator('.cm-content').tap(); await p.keyboard.type('What I should have said.');
await comeBack(); is('an older page stays open when you come back', await text(p, '#date'), 'Monday, November 30, 2026');
await tap(p, '#days'); await shot(p, '23-days');
is('older months fold up, except the one you’re in', [await p.locator('#panel h2').allInnerTexts(), await p.locator('#panel summary').allInnerTexts(), await p.locator('#panel details').getAttribute('open')], [['December 2026'], ['November 2026 (1)'], '']);
is('but not a day that hasn’t come', await p.evaluate(() => { const i = document.querySelector('#panel input[type=date]'), was = location.hash; i.value = '2027-01-05'; i.dispatchEvent(new Event('change')); return new Promise(ok => setTimeout(() => ok(location.hash === was), 200)); }));
await tap(p, button(p, 'Go to today’s page')); is('and back to today', await page(p), 'Rain all morning.');

// ---- Older versions of a page ----
await clock('23T12:00'); await end(p); await p.keyboard.type(' Then sun.'); await p.waitForTimeout(700);
await tap(p, '#more'); await shot(p, '24-diary-more'); is('no record of how it was written here', await p.locator('#panel').getByText('was written').count(), 0);
await tap(p, link(p, 'Older versions of this page')); await tap(p, p.locator('#panel .rows a'));
is('a page keeps its older versions', await p.locator('.sheet ins').allInnerTexts(), [' Then sun.']); is('in the diary’s words', await p.locator('#panel .acts button').allInnerTexts(), ['Bring this version back']); await tap(p, '.close');

// ---- The files ----
await tap(p, '#more'); is('the diary as a text file, oldest first', await file(p, 'Save the diary as a text file'), ['Diary 2026-12-23.txt', 'Monday, November 30, 2026\n\nWhat I should have said.\n\n\nTuesday, December 22, 2026\n\nWe ate dinner on the floor because the chairs were gone. It is late.\n\n\nWednesday, December 23, 2026\n\nRain all morning. Then sun.\n']);
await tap(p, link(p, 'Settings and backup')); const [, backup] = await file(p, 'Save a backup'); is('the backup has the diary in it', backup.includes('What I should have said.')); await back(p);

// ---- Tearing out a page ----
await p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); });
await tap(p, link(p, 'Tear out this page')); await shot(p, '25-tear'); await goes(p, () => button(p, 'Keep it').click()); await tap(p, '.close'); is('Keep it keeps it', await page(p), 'Rain all morning. Then sun.');
await tap(p, '#more'); await tap(p, link(p, 'Tear out this page')); await tap(p, button(p, 'Tear it out')); await p.waitForTimeout(700);
{ const s = await diaryOf(); is('a torn-out page is gone, with its older versions', [await page(p), s.pages.map(x => x[0]).sort(), s.drafts.filter(x => x.includes('12-23')).length, s.all.includes('Rain')], ['', ['2026-11-30', '2026-12-22'], 0, false]); }
await p.reload(); await ready(p); is('and stays gone', [await page(p), await p.evaluate(() => JSON.stringify(localStorage).includes('Rain'))], ['', false]);

// ---- A backup never writes over a day ----
await p.locator('.cm-content').tap(); await p.keyboard.type('Something else about today.');
const restore = async t => { await home(p); await tap(p, link(p, 'Settings and backup')); await p.locator('#file').setInputFiles({ name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(t) }); await p.locator('#toast', { hasText: 'backup' }).waitFor(); return text(p, '#toast'); };
is('what came back is said', await restore(backup), 'Added from the backup: 1 diary page.');
await tap(p, choice('diary')); is('the page you have stays', await page(p), 'Something else about today.');
await tap(p, '#more'); await tap(p, link(p, 'Older versions of this page')); is('and the one from the backup is an older version of it', (await rows(p)).sort(), ['From a backup', 'Kept by itself']);
const had = (await diaryOf()).drafts.length; is('opening it twice adds nothing twice', [await restore(backup), (await diaryOf()).drafts.length], ['Everything in that backup is already here.', had]);
const other = await browser.newContext({ viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true, userAgent: phoneUA, serviceWorkers: 'block', timezoneId: 'America/Los_Angeles' }), was = p;
p = await other.newPage(); watch(p); await clock('23T13:00'); await p.goto(URL_); await ready(p); await restore(backup); await tap(p, choice('diary')); is('on a new phone, today’s page is there', await page(p), 'Rain all morning. Then sun.');
await tap(p, '#days'); is('and the whole diary', await rows(p), ['Today', 'Tue, Dec 22', 'Mon, Nov 30']); await tap(p, '.close');
await end(p); await p.keyboard.type(' Home.'); await p.waitForTimeout(700); is('and it saves from there', (await diaryOf()).pages.find(x => x[0] === '2026-12-23')[1], 'Rain all morning. Then sun. Home.');

// ---- Closed in the middle of a word, and not opened again until the next day ----
await p.goto(URL_ + 'manifest.webmanifest'); await p.evaluate(at => localStorage.setItem('writer-app:last', JSON.stringify({ id: 'diary 2026-12-23', text: 'Rain all morning. Then sun. Home. Not lost', marks: { ghosts: [], added: [], count: {} }, edited: at })), at('23T13:01').getTime() + 864e5);
await clock('24T09:00'); await p.goto(URL_); await ready(p); await tap(p, choice('diary'));
is('the last words go back to their own day', [await text(p, '#date'), await page(p), (await diaryOf()).pages.find(x => x[0] === '2026-12-23')[1].slice(-14)], ['Thursday, December 24, 2026', '', 'Home. Not lost']);
await other.close(); await was.context().close();
},
async lock() {
// ---- The diary's lock ----
const at = t => new Date(`2026-12-${t}:00`), PASS = 'river stone lamp', SECRET = /Marigold|persimmon|비밀|harmonica/i;
let p = await fresh({ width: 360, height: 640 }, { timezoneId: 'America/Los_Angeles', acceptDownloads: true }), c = p.context();
// A clock that starts where it's told and then runs, because the app compares the times of its saves.
const shift = by => { if (!window.setBy) { const Real = Date; window.Date = class extends Real { constructor(...a) { if (a.length) super(...a); else super(Real.now() + window.by); } static now() { return Real.now() + window.by; } }; window.setBy = b => { window.by = b; }; } window.setBy(by); };
let by = 0; const keepTime = async () => { await p.addInitScript(shift, by); await p.evaluate(shift, by); }, clock = async t => { by = at(t).getTime() - Date.now(); await keepTime(); }, again = async (sudden = false) => { await p.close({ runBeforeUnload: !sudden }); await new Promise(ok => setTimeout(ok, 250)); p = await c.newPage(); watch(p); await keepTime(); await p.goto(URL_); await ready(p); };
let now = '22T21:00'; await clock(now); await p.reload(); await ready(p);
// Every place a browser app can keep something, as one long text: scrambled bytes come out as they are, and base64 is undone.
const everywhere = () => p.evaluate(async () => {
  const out = [], put = v => out.push(JSON.stringify(v, (k, x) => x instanceof Uint8Array ? new TextDecoder().decode(x) : x)), un64 = t => t.replace(/[A-Za-z0-9+/]{24,}={0,2}/g, b => { try { return b + ' ' + new TextDecoder().decode(Uint8Array.from(atob(b), x => x.charCodeAt(0))); } catch { return b; } });
  for (const { name } of await indexedDB.databases()) await new Promise(ok => { const r = indexedDB.open(name); r.onsuccess = () => { const s = [...r.result.objectStoreNames], t = r.result.transaction(s); for (const x of s) t.objectStore(x).getAll().onsuccess = e => put([x, e.target.result]); t.oncomplete = () => { r.result.close(); ok(); }; }; });
  for (const s of [localStorage, sessionStorage]) for (let i = 0; i < s.length; i++) put([s.key(i), s.getItem(s.key(i))]);
  put([document.documentElement.outerHTML, document.title, history.state, [...document.querySelectorAll('input')].map(i => i.value)]);
  return un64(out.join('\n'));
});
const leaks = async () => { const all = await everywhere(); return [...new Set(all.match(new RegExp(SECRET, 'gi')) || []), ...(all.match(/diary 2026-\d\d-\d\d/g) || [])]; };
const boxes = () => p.locator('#panel form input'), fill = async (...words) => { for (const [i, w] of words.entries()) await boxes().nth(i).fill(w); };
const send = () => p.locator('#panel form .main').click(), wrong = async () => { await send(); await p.waitForFunction(() => document.querySelector('.wrong').textContent); return text(p, '.wrong'); };
const enter = async (pass = PASS) => { await fill(pass); await send(); await p.waitForSelector('.cm-content'); await settled(p); };
const all = async () => { const s = await saved(p); return { plain: [...s.scenes, ...s.drafts, ...s.days].filter(x => x.book === 'diary').length, novels: s.scenes.filter(x => x.book !== 'diary').map(x => x.text) }; };
const sealedCount = () => p.evaluate(() => new Promise(ok => { const r = indexedDB.open('writer-app'); r.onsuccess = () => { r.result.transaction('sealed').objectStore('sealed').getAll().onsuccess = e => { r.result.close(); ok(e.target.result.length); }; }; }));
const diaryIn = async () => { const s = await saved(p); return JSON.stringify([s.scenes, s.drafts].map(x => x.filter(v => v.book === 'diary').sort((a, b) => a.id < b.id ? -1 : 1))); };

await newNovel(p); await p.keyboard.type('The boat came in at dawn.'); await home(p);
await tap(p, choice('diary')); await type(p, 'Marigold in the kitchen window. 비밀.\nThen persimmon tea.'); await press(p, 'Backspace', 14); await p.keyboard.type('harmonica music.'); await tap(p, '#more'); await tap(p, link(p, 'Older versions')); if (await button(p, 'Keep this version').count()) await button(p, 'Keep this version').click(); await p.waitForTimeout(700);
now = '23T08:00'; await clock(now); await home(p); await tap(p, choice('diary')); await p.keyboard.type('Another Marigold morning.'); await p.waitForTimeout(700); const before = await diaryIn();
is('without a lock, the words can be read', (await leaks()).length > 3);

// Turning it on.
await tap(p, '#more'); await tap(p, link(p, 'Lock the diary')); await fill('12345678', '12345678'); is('numbers aren’t enough', /numbers/.test(await wrong())); await fill(PASS, 'river stone lamb'); is('the two have to match', /aren’t the same/.test(await wrong()));
await p.locator('.secret button').first().click(); is('“Show” shows it, and the box stays a passcode box', [await p.locator('.secret output').first().innerText(), await boxes().first().getAttribute('type')], [PASS, 'password']); await shot(p, '40-lock');
is('nothing is locked yet', (await all()).plain > 0); await fill(PASS, PASS); await goes(p, send); const code = (await text(p, '.bigcode')).replace(/\s+/g, ' ').trim(); is('the code is four groups of four', /^\w{4}( \w{4}){3}$/.test(code)); await shot(p, '41-code');
await tap(p, button(p, 'I wrote it down')); await fill('AAAA BBBB CCCC DDDD'); is('the wrong code doesn’t lock it', [/isn’t the same code/.test(await wrong()), (await all()).plain > 0], [true, true]); await fill(code.toLowerCase().replace(/ /g, '')); await goes(p, send);
is('the diary is locked, and asks for the passcode', [await text(p, '#heading'), await boxes().count(), await p.locator('.cm-content').count()], ['Your diary is locked', 1, 0]); await shot(p, '42-locked');
const dated = () => p.evaluate(() => (document.documentElement.outerHTML.match(/2026-\d\d-\d\d|\w+day, \w+ \d+, 2026/g) || [])); is('nor a date, in the page that’s hidden behind it', await dated(), []);
is('no word of it can be read anywhere', await leaks(), []); is('nothing of it is left in the clear, and the novel is as it was', await all(), { plain: 0, novels: ['The boat came in at dawn.'] });

// Opening it.
is('a wrong passcode', /isn’t the passcode/.test(await wrong.call(null, await fill('river stone')))); await enter(' River Stone LAMP '); is('the right one, on today’s page', await page(p), 'Another Marigold morning.');
await tap(p, '#days'); await tap(p, p.locator('#panel .rows a').nth(1)); is('the day before, with its crossed-out words', await page(p), 'Marigold in the kitchen window. 비밀.\nThen [persimmon tea.]harmonica music.');
await tap(p, '#up'); await tap(p, choice('diary')); is('it stays open while you move around', await page(p), 'Another Marigold morning.');
await end(p); await p.keyboard.type(' More persimmon.'); await p.waitForTimeout(700); is('new words are saved scrambled', [(await all()).plain, /persimmon/i.test(await p.evaluate(() => JSON.stringify(localStorage)))], [0, false]);

// Closing the app, also in the middle of a word.
await again(); is('closing the app locks it', [await text(p, `${choice('diary')} small`), await leaks()], ['Locked', []]); await shot(p, '43-cover-locked');
await tap(p, choice('novel')); await tap(p, p.locator('.resume, .chapters a, .rows a').first()); is('novels open as before', /The boat/.test(await p.locator('#panel, #editor').allInnerTexts().then(x => x.join()))); await home(p);
await tap(p, choice('diary')); await enter(); // The worst case: nothing gets saved any more, and then the phone closes the app.
const noSaving = () => p.evaluate(() => { const t = IDBDatabase.prototype.transaction; IDBDatabase.prototype.transaction = function (s, how, ...more) { if (how === 'readwrite') throw new Error('full'); return t.call(this, s, how, ...more); }; });
await noSaving(); await end(p); await p.keyboard.type(' Cut off harmo'); await p.waitForTimeout(60); await p.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); dispatchEvent(new Event('pagehide')); }); is('the emergency copy is scrambled', await p.evaluate(() => [Object.keys(localStorage).filter(k => /last/.test(k)), /harmo/.test(JSON.stringify(localStorage))]), [['writer-app:last-diary'], false]);
await again(true); await tap(p, choice('diary')); await enter(); is('and nothing typed is lost', await page(p), 'Another Marigold morning. More persimmon. Cut off harmo');
is('the copy is gone once it’s back on its page', await p.evaluate(() => Object.keys(localStorage).filter(k => /last/.test(k))), []);

// Away for a while.
const away = async to => { await p.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }); await p.waitForTimeout(250); const seen = await p.evaluate(() => getComputedStyle(document.getElementById('stage')).opacity); now = to; await clock(to); await p.evaluate(() => { Object.defineProperty(document, 'hidden', { value: false, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }); await p.waitForTimeout(400); return seen; };
is('the page is blank while the app is out of sight', await away('23T08:04'), '0'); is('four minutes away: still open', [await page(p), await p.evaluate(() => getComputedStyle(document.getElementById('stage')).opacity)], ['Another Marigold morning. More persimmon. Cut off harmo', '1']);
await end(p); await away('23T08:05'); await p.keyboard.type(' Still here.'); is('what you type after coming back lands on the page, with no tap first', await page(p), 'Another Marigold morning. More persimmon. Cut off harmo Still here.'); await press(p, 'Backspace', 12); await p.waitForTimeout(700);
await away('23T08:12'); is('six minutes away: locked', [await text(p, '#heading'), await p.locator('.cm-content').count(), await leaks()], ['Your diary is locked', 0, []]);
await enter(); await home(p); await tap(p, choice('novel')); await tap(p, p.locator('.resume, .chapters a').first()); await end(p); await p.keyboard.type(' Empty.'); await away('23T08:30'); is('six minutes away from a novel: the novel stays open, the diary locks', [await page(p), await p.locator('#stage').isVisible()], ['The boat came in at dawn. Empty.', true]); await p.waitForTimeout(700); await home(p); is('and the cover says so', await text(p, `${choice('diary')} small`), 'Locked');

// Lock now.
await tap(p, choice('diary')); await enter(); await tap(p, '#more'); await goes(p, () => button(p, 'Lock now').click()); is('“Lock now”', [await text(p, `${choice('diary')} small`), await leaks(), await dated()], ['Locked', [], []]); await p.evaluate(() => history.forward()); await p.waitForTimeout(400); is('the browser’s own buttons don’t open it', [await text(p, '#heading'), await leaks()], ['Your diary is locked', []]);

// A backup of a locked diary, saved without opening it.
await p.goto(`${URL_}#/settings`); await settled(p); is('Settings says what’s locked', [/The diary is locked, here and in the backup file/.test(await text(p, '#panel')), await link(p, 'The diary’s lock').count()], [true, 1]);
const [, backup] = await file(p, 'Save a backup'); is('no diary word in the backup file, and the novel is there', [SECRET.test(backup), /diary 2026/.test(backup), /The boat came in/.test(backup), JSON.parse(backup).sealed.length], [false, false, true, await sealedCount()]);
const pick = async (raw, t = p) => { await t.goto(`${URL_}#/settings`); await settled(t); await t.locator('#file').setInputFiles({ name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(raw) }); await t.waitForFunction(() => location.hash === '#/backup' && document.body.dataset.at === '#/backup' || !document.getElementById('toast').hidden && /backup/.test(document.getElementById('toast').textContent) && !/downloads|Save it/.test(document.getElementById('toast').textContent)); };
const mine = [p, c, now];

// On a new phone.
c = await browser.newContext({ viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true, userAgent: phoneUA, timezoneId: 'America/Los_Angeles', serviceWorkers: 'block' }); p = await c.newPage(); watch(p); await clock(now); await p.goto(URL_); await ready(p);
await tap(p, choice('diary')); await p.keyboard.type('Typed here first, harmonica.'); await p.waitForTimeout(700); await pick(backup); is('the file asks for its passcode', await text(p, '#heading'), 'This backup’s diary is locked'); await shot(p, '44-backup');
await fill('nope'); is('a wrong one changes nothing', [/doesn’t open this file/.test(await wrong()), (await all()).novels], [true, []]);
await goes(p, () => button(p, 'Leave the diary out').click()); is('without the diary, the novel comes', [await text(p, '#toast'), (await all()).novels.length, await sealedCount()], ['Added from the backup: 1 novel.', 1, 0]);
await p.goto(`${URL_}#/settings`); await settled(p); await file(p, 'Save a backup');
await pick(backup); await fill(code); await goes(p, send); is('its code opens it, and the lock comes along', await text(p, '#toast'), 'Added from the backup: 2 diary pages. The diary is locked with the backup’s passcode.');
await p.goto(`${URL_}#/settings`); await settled(p); is('the backup you saved before the lock came: a warning', /isn’t locked\. Anyone who opens that file/.test(await text(p, '#panel'))); await home(p);
is('the pages that were here are locked too', [(await all()).plain, /harmonica|Marigold/.test(await everywhere())], [0, false]);
await tap(p, choice('diary')); is('what you had typed here stays on its page', await page(p), 'Typed here first, harmonica.'); await tap(p, '#more'); await tap(p, link(p, 'Older versions')); is('and the backup’s page is an older version of it', /Cut off harmo|Another Marigold/.test((await p.locator('#panel').innerText()) + await (async () => { await p.locator('#panel .rows a').first().click(); await p.waitForTimeout(300); return p.locator('#panel').innerText(); })()));
await again(); await tap(p, choice('diary')); await enter(); await tap(p, '#days'); is('opened with the passcode it had', await rows(p), ['Today', 'Tue, Dec 22']);
await pick(backup); is('the same file again: no question, nothing new', await text(p, '#toast'), 'Everything in that backup is already here.');

// Changing the passcode, a new code, and forgetting.
const lockTo = async name => { await p.goto(`${URL_}#/lock`); await settled(p); await tap(p, link(p, name)); };
await lockTo('Change the passcode'); await fill('nope nope', 'paper boat noon', 'paper boat noon'); is('changing it needs the old one', /isn’t the passcode/.test(await wrong())); await fill(PASS, 'paper boat noon', 'paper boat noon'); await goes(p, send); is('changed', /passcode is changed/.test(await text(p, '#toast')));
await again(); await tap(p, choice('diary')); await fill(PASS); is('the old passcode stops working', /isn’t the passcode/.test(await wrong())); await enter('paper boat noon');
await lockTo('Get a new recovery code'); await fill('paper boat noon'); await goes(p, send); const code2 = (await text(p, '.bigcode')).replace(/\s+/g, ' ').trim(); is('a new code', code2 !== code); await tap(p, button(p, 'I wrote it down')); await fill(code2); await goes(p, send); await p.waitForFunction(() => location.hash === '#/lock');
await again(); await tap(p, choice('diary')); await tap(p, link(p, 'Forgot the passcode?')); await fill(code, 'tin moon ladder', 'tin moon ladder'); is('the old code stops working', /isn’t the recovery code/.test(await wrong())); await shot(p, '45-forgot'); await fill(code2.toLowerCase(), 'tin moon ladder', 'tin moon ladder'); await goes(p, send); is('the new one opens it', await page(p), 'Typed here first, harmonica.');
await again(); await tap(p, choice('diary')); await enter('tin moon ladder'); is('and the new passcode works', await page(p), 'Typed here first, harmonica.');

// Two locks: this phone's own, and the one in a file. Then a file from before there was a lock.
await again(); const [, theirs] = await (async () => { await p.goto(`${URL_}#/settings`); await settled(p); return file(p, 'Save a backup'); })();
await c.close(); [p, c, now] = mine;
const old = JSON.stringify({ app: 'writer-app', version: 1, books: [], scenes: [{ id: 'diary 2026-11-30', book: 'diary', date: '2026-11-30', title: '', text: 'An old persimmon page.', marks: { ghosts: [], added: [], count: {} }, draft: 1, edited: 5, removed: 0 }], drafts: [], days: [] });
await pick(old); is('an older, unlocked file: open your own diary first', await text(p, '#heading'), 'Open your diary first'); await fill(PASS); await goes(p, send); is('then its page comes in, scrambled', [await text(p, '#toast'), (await all()).plain, /persimmon/.test(await everywhere())], ['Added from the backup: 1 diary page.', 0, false]);
await pick(theirs); is('a file with the same lock but a newer passcode needs no question', /Added from the backup|already here/.test(await text(p, '#toast')));

// Somebody leaves while the diary is still opening.
await home(p); await tap(p, choice('diary')).catch(() => {}); if (await p.locator('.cm-content').count()) { await tap(p, '#more'); await goes(p, () => button(p, 'Lock now').click()); await tap(p, choice('diary')); }
await fill(PASS); await p.evaluate(() => { document.querySelector('#panel form .main').click(); Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }); await p.waitForSelector('.cm-content', { state: 'attached' }); await away('23T09:40'); is('left while it was opening, back an hour later: locked', await text(p, '#heading'), 'Your diary is locked'); await enter();

// Saving fails: "Lock now" says so, and the words stay.
await end(p); await p.keyboard.type(' Kept.'); await tap(p, '#more'); await p.evaluate(() => { const t = IDBDatabase.prototype.transaction; window.fixSaving = () => { IDBDatabase.prototype.transaction = t; }; IDBDatabase.prototype.transaction = function (s, how, ...more) { if (how === 'readwrite') throw new Error('full'); return t.call(this, s, how, ...more); }; }); await goes(p, () => button(p, 'Lock now').click()); await p.locator('#toast', { hasText: 'still open' }).waitFor(); is('if the page can’t be saved, “Lock now” says so', [/ Kept\.$/.test(await page(p)), await p.locator('#trouble').isVisible()], [true, true]);
await p.evaluate(() => window.fixSaving()); is('and it saves by itself once it can', await p.locator('#trouble').waitFor({ state: 'hidden', timeout: 4500 }).then(() => true, () => false)); await end(p); await press(p, 'Backspace', 6); await p.waitForTimeout(700);

// Two tabs.
await home(p); await tap(p, choice('diary')); await end(p); const p2 = await c.newPage(); watch(p2); await p2.goto(URL_); await ready(p2); await p.waitForFunction(() => !document.getElementById('elsewhere').hidden); is('another tab: this one forgets the diary', [await leaks(), await text(p2, `${choice('diary')} small`)], [[], 'Locked']); await p2.close(); await Promise.all([p.waitForNavigation(), p.locator('#here').click()]); await ready(p); is('“Use it here” comes back locked', await text(p, '#heading'), 'Your diary is locked');

// Taking it off, with an unsaved copy still waiting.
await enter(); await noSaving(); await end(p); await p.keyboard.type(' Last persimmon'); await p.waitForTimeout(60); await p.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); dispatchEvent(new Event('pagehide')); }); await again(true);
await lockTo('Take the lock off'); await shot(p, '46-off'); await fill('nope'); is('taking it off needs the passcode', [/isn’t the passcode/.test(await wrong()), (await all()).plain], [true, 0]); await fill(PASS); await goes(p, send); const off = await saved(p);
is('every page is back in the clear, the last words too', [off.scenes.filter(s => s.date).map(s => [s.date, s.text]).sort(), await sealedCount()], [[['2026-11-30', 'An old persimmon page.'], ['2026-12-22', 'Marigold in the kitchen window. 비밀.\nThen harmonica music.'], ['2026-12-23', 'Another Marigold morning. More persimmon. Cut off harmo Last persimmon']], 0]);
is('the first page is letter for letter what it was', JSON.stringify(off.scenes.find(s => s.date === '2026-12-22')), JSON.stringify(JSON.parse(before)[0].find(s => s.date === '2026-12-22')));
is('back on the cover', await p.evaluate(() => location.hash || '#/'), '#/'); await tap(p, choice('diary')); is('and the diary opens with one tap', /Last persimmon$/.test(await page(p)));

// Lost both.
await tap(p, '#more'); await tap(p, link(p, 'Lock the diary')); await fill(PASS, PASS); await goes(p, send); const code3 = await text(p, '.bigcode'); await tap(p, button(p, 'I wrote it down')); await fill(code3); await goes(p, send); await tap(p, link(p, 'Forgot the passcode?')); await p.locator('summary').click(); await tap(p, link(p, 'Delete the locked diary')); await tap(p, button(p, 'Keep it')); is('nothing is deleted by mistake', await sealedCount() > 2);
await p.locator('summary').click(); await tap(p, link(p, 'Delete the locked diary')); await tap(p, button(p, 'Delete it')); is('deleted: an empty diary, and the novel stays', [await sealedCount(), await text(p, `${choice('diary')} small`), (await all()).novels[0].slice(0, 8)], [0, 'A page a day', 'The boat']);
await c.close();

// An old tab that never heard about the new one, the way a phone can leave one asleep.
{
  const c = await browser.newContext({ viewport: { width: 360, height: 640 }, serviceWorkers: 'block' }), deaf = () => { delete window.BroadcastChannel; navigator.locks.request = (name, how, does) => { does(); return new Promise(() => {}); }; };
  const tab = async () => { const t = await c.newPage(); watch(t); await t.addInitScript(deaf); await t.goto(URL_); await ready(t); return t; }, today = async () => (await saved(b)).scenes.filter(s => s.book === 'diary').map(s => s.text);
  const a = await tab(); await tap(a, choice('diary')); await a.keyboard.type('From the first tab.'); await a.waitForTimeout(700);
  const b = await tab(); await tap(b, choice('diary')); await end(b); await b.keyboard.type(' And the second.'); await b.waitForTimeout(700);
  await a.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }); await a.waitForTimeout(400);
  is('an old tab never saves over a newer one, and stops', [await today(), await a.locator('#elsewhere').isVisible(), await a.locator('.cm-content').count()], [['From the first tab. And the second.'], true, 0]);
  await Promise.all([a.waitForNavigation(), a.locator('#here').click()]); await ready(a); if (await a.locator('.cm-content').count() === 0) await tap(a, choice('diary')); is('“Write here instead” has it all', await page(a), 'From the first tab. And the second.');
  await tap(b, '#more').catch(() => {}); await b.reload(); await ready(b); await home(b); await tap(b, link(b, 'Settings and backup')); await tap(b, link(b, 'Lock the diary')); for (const i of [0, 1]) await b.locator('#panel form input').nth(i).fill(PASS); await goes(b, () => b.locator('#panel form .main').click()); const code = await text(b, '.bigcode'); await tap(b, button(b, 'I wrote it down')); await b.locator('#panel form input').fill(code); await goes(b, () => b.locator('#panel form .main').click());
  await end(a); await a.keyboard.type(' Typed in the old one.'); await a.waitForTimeout(700); is('an old tab can’t put a readable page back after the lock is on', [await today(), await a.locator('#elsewhere').isVisible(), await a.locator('.cm-content').count()], [[], true, 0]);
  await b.reload(); await ready(b); await home(b); await tap(b, choice('diary')); await b.locator('#panel form input').fill(PASS); await b.locator('#panel form .main').click(); await b.waitForSelector('.cm-content');
  is('and what was typed there isn’t lost, or left lying around', [await page(b), await b.evaluate(() => /Typed in/.test(JSON.stringify(localStorage)))], ['From the first tab. And the second. Typed in the old one.', false]); await c.close();
}
},
async looks() {
// ---- Italic, bold, a list and a scene break ----
// <i word> is italic, <b word> bold, <ib word> both, and [word] crossed out.
const reads = (p, where = '.cm-line') => p.evaluate(where => [...document.querySelectorAll(where)].map(l => { let t = ''; const walk = (e, k) => e.childNodes.forEach(c => { if (c.nodeType === 3) { const x = c.data.replace(/\u200b/g, ''); if (x) t += k ? `<${k} ${x}>` : x; } else if (c.classList.contains('ghost')) { t += '['; walk(c, ''); t += ']'; } else if (!c.classList.contains('cm-placeholder')) walk(c, k + (c.classList.contains('italic') ? 'i' : '') + (c.classList.contains('bold') ? 'b' : '')); }); walk(l, ''); return t; }).join('\n'), where);
const hit = (p, ...ids) => ids.reduce((done, id) => done.then(() => p.locator(`#${id}`).tap()), Promise.resolve()), on = p => p.evaluate(() => [...document.querySelectorAll('#looks [aria-pressed=true]')].map(b => b.id));
const shown = p => p.evaluate(() => [...document.querySelectorAll('#strip button')].filter(b => b.getClientRects().length).map(b => b.textContent)), pick = async (p, back, many) => { await press(p, 'ArrowLeft', back); await press(p, 'Shift+ArrowLeft', many); };
let p = await fresh(); await tap(p, choice('diary')); await p.locator('.cm-content').tap();
is('the bar under the page', await shown(p), ['Undo', 'Redo', 'Hide marks', 'Aa']); await hit(p, 'aa'); is('“Aa” puts the formatting there', await shown(p), ['Italic', 'Bold', 'List', 'Done']);
is('and the keyboard stays up', await p.evaluate(() => document.activeElement.className.includes('cm-content')));
await type(p, 'I said it was '); await hit(p, 'italic'); is('the button shows that it’s on', await on(p), ['italic']); await type(p, 'fine'); await hit(p, 'italic'); await type(p, '. It was '); await hit(p, 'bold'); await type(p, 'not'); await hit(p, 'bold'); await type(p, ' fine.');
is('italic and bold while typing', await reads(p), 'I said it was <i fine>. It was <b not> fine.');
await pick(p, 0, 5); await hit(p, 'italic', 'bold'); is('the words you picked', [await reads(p), await on(p)], ['I said it was <i fine>. It was <b not> <ib fine.>', ['italic', 'bold']]);
await hit(p, 'bold'); is('and off again', await reads(p), 'I said it was <i fine>. It was <b not> <i fine.>'); await p.keyboard.press('ArrowRight'); await hit(p, 'italic'); await type(p, ' Or');
await press(p, 'ArrowLeft', 1); await hit(p, 'bold'); is('with the cursor in a word, that word', await reads(p), 'I said it was <i fine>. It was <b not> <i fine.> <b Or>'); await shot(p, 'looks-1');
await hit(p, 'aa', 'undo'); is('undo takes the look away', await reads(p), 'I said it was <i fine>. It was <b not> <i fine.> Or'); await hit(p, 'redo'); is('and redo brings it back', (await reads(p)).endsWith('<b Or>'));
// Crossing out, and putting back.
await end(p); await press(p, 'Backspace', 8); is('crossed-out words keep their look', await reads(p), 'I said it was <i fine>. It was <b not> [<i fine.> <b Or>]'); await type(p, 'x'); is('and the next letter looks like the ones it took the place of', (await reads(p)).endsWith(']<i x>')); await press(p, 'Backspace', 1);
await p.locator('.ghost').first().tap(); await p.locator('#ghost').getByText('Put it back').tap(); is('put back, they look the same', (await reads(p)).startsWith('I said it was <i fine>. It was <b not> <i fine.> <b Or>'));
// A list.
await end(p); await p.keyboard.press('Enter'); await p.waitForTimeout(60); await hit(p, 'aa', 'list'); await type(p, 'Milk'); is('a list', [(await page(p)).split('\n')[1], await on(p)], ['- Milk', ['list']]);
await type(p, '\nBread for the soup, and something for the morning\n'); is('Enter starts the next one', (await page(p)).split('\n').slice(1), ['- Milk', '- Bread for the soup, and something for the morning', '- ']);
is('the second line starts under the first one’s words', await p.evaluate(() => { const l = document.querySelectorAll('.item')[1], r = document.createRange(), t = l.firstChild; r.setStart(t, 2); r.setEnd(t, t.length); const a = [...r.getClientRects()]; return a.length > 1 && Math.abs(a[0].left - a[1].left) < 1; }));
await type(p, '\nDone.'); is('and Enter on an empty one ends it', [(await page(p)).split('\n').slice(2), await on(p)], [['- Bread for the soup, and something for the morning', 'Done.'], []]);
await press(p, 'Shift+ArrowUp', 1); await hit(p, 'list'); is('the two lines you picked become a list', (await page(p)).split('\n').slice(3), ['- Done.']); await hit(p, 'list'); is('and stop being one, with nothing crossed out', [(await page(p)).split('\n').slice(2), (await page(p)).includes('[-')], [['Bread for the soup, and something for the morning', 'Done.'], false]); await press(p, 'Control+z', 2); is('undone, one step at a time', (await page(p)).split('\n').slice(2), ['- Bread for the soup, and something for the morning', 'Done.']);
await end(p); await type(p, '\n- Hoem'); await press(p, 'Backspace', 2); await type(p, 'me\n'); is('Enter in a list tidies a typo away, like anywhere else', (await page(p)).split('\n').slice(4), ['- Home', '- ']); for (let i = 0; i < 9 && (await page(p)).includes('Home'); i++) await press(p, 'Control+z', 1); for (let i = 0; i < 9 && !(await page(p)).endsWith('Done.'); i++) await press(p, 'Control+z', 1); await end(p); is('back before it', (await page(p)).split('\n').slice(3), ['Done.']);
await type(p, '\n- '); await press(p, 'Backspace', 1); is('Backspace takes the dash away', (await page(p)).split('\n').slice(4), ['']); await p.waitForTimeout(700);
{ const s = (await saved(p)).scenes[0]; is('the page’s text stays plain', [s.text.split('\n')[0], s.marks.looks.length > 3], ['I said it was fine. It was not fine. Or', true]); }
const before = await reads(p); await p.reload(); await ready(p); is('it’s all there the next time', [await reads(p), await shown(p)], [before, ['Undo', 'Redo', 'Hide marks', 'Aa']]);
await hit(p, 'marks'); is('hiding the marks keeps italic and bold', [await p.locator('.ghost').count(), await p.locator('.italic').count() > 1], [0, true]); await hit(p, 'marks');
{ await tap(p, '#more'); const [, t] = await file(p, 'Save the diary as a text file'); is('in a text file, they’re marked with stars', t.split('\n').slice(2), ['I said it was *fine*. It was **not** *fine.* **Or**', '', '- Milk', '- Bread for the soup, and something for the morning', '', 'Done.', '']); }
// The backup file, in another browser.
await home(p); await tap(p, link(p, 'Settings and backup')); const [, backup] = await file(p, 'Save a backup'), q = await fresh(); await tap(q, link(q, 'Settings and backup')); await q.locator('#file').setInputFiles({ name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(backup) }); await q.waitForFunction(() => (location.hash || '#/') === '#/' && document.body.dataset.at === '#/'); await tap(q, choice('diary')); is('a backup brings them along', await reads(q), before); await q.context().close();
await p.context().close();

// A novel: drafts, comparing, older versions, and a scene break. On a computer, with its keys.
p = await fresh({ width: 1280, height: 800 }); await newNovel(p); await p.locator('.cm-content').click(); is('on a computer, the buttons are always there', await shown(p), ['Undo', 'Redo', 'Hide marks', 'Italic', 'Bold', 'Scene break']);
await type(p, 'She '); await p.keyboard.press('Control+i'); await type(p, 'never'); await p.keyboard.press('Control+i'); await type(p, ' locked it.'); await p.locator('#scene').click(); await type(p, 'Nobody came.'); is('Ctrl+I, and a scene break on a line of its own', await reads(p), 'She <i never> locked it.\n#\nNobody came.');
is('in the middle of the page', await p.evaluate(() => getComputedStyle(document.querySelector('.scene')).textAlign), 'center'); await shot(p, 'looks-2');
await press(p, 'ArrowLeft', 5); await p.locator('#scene').click(); is('in the middle of a line, it splits it, with nothing crossed out', await reads(p), 'She <i never> locked it.\n#\nNobody\n#\ncame.'); await p.keyboard.press('Control+z'); is('undone at once', await reads(p), 'She <i never> locked it.\n#\nNobody came.');
await end(p); await p.locator('#scene').click(); await p.locator('#scene').click(); is('two in a row are one', await page(p), 'She never locked it.\n#\nNobody came.\n#\n'); await p.keyboard.press('Control+z'); await type(p, '');
await tap(p, '#drafts'); await button(p, 'Finish draft 1').click(); await p.locator('.carbon').waitFor(); await tap(p, '.close'); is('a finished draft leaves the looks on the page', (await reads(p)).split('\n')[0], 'She <i never> locked it.');
await p.locator('.cm-content').click(); await p.keyboard.press('Control+Home'); await press(p, 'ArrowRight', 6); await p.keyboard.press('Control+i'); await p.keyboard.press('Control+b'); await p.waitForTimeout(600);
await tap(p, '#drafts'); await tap(p, p.locator('#panel .rows a').first()); is('the same words with another look', [await p.locator('#panel .sheet').innerText(), await p.locator('#panel p').allInnerTexts()].flat().some(t => t.includes('Only the italic or bold changed.')));
is('the page, the way it is now', await reads(p, '#panel .sheet'), 'She <b never> locked it.\n#\nNobody came.'); await button(p, 'This draft').click(); await p.locator('.sheet.copy').waitFor(); is('the draft, the way it was', await reads(p, '#panel .sheet'), 'She <i never> locked it.\n#\nNobody came.'); await shot(p, 'looks-3');
await goes(p, () => button(p, 'Bring this draft back').click()); is('brought back, the look comes too', (await reads(p)).split('\n')[0], 'She <i never> locked it.'); await p.locator('.cm-content').click(); await p.keyboard.press('Control+z'); is('and undo takes it back', (await reads(p)).split('\n')[0], 'She <b never> locked it.'); await p.keyboard.press('Control+y'); is('and redo brings it again', (await reads(p)).split('\n')[0], 'She <i never> locked it.');
await p.keyboard.press('Control+Home'); await type(p, 'But '); await p.waitForTimeout(600); await tap(p, '#drafts'); await button(p, 'One paragraph').click(); await p.locator('#panel .older').first().waitFor(); is('one paragraph, now and before', (await reads(p, '#panel .sheet')).split('\n'), ['But She <i never> locked it.', 'She <b never> locked it.']);
await goes(p, () => button(p, 'Bring this version back').first().click()); await p.waitForTimeout(80); is('and back on the page, looking the way it did', (await reads(p)).split('\n')[0].replace(/\[.*?\]/g, ''), 'She <b never> locked it.');
// Copying: here it keeps its look, and other apps get it too.
await p.locator('.cm-content').click(); await p.keyboard.press('Control+Home'); await press(p, 'Shift+ArrowRight', 9); await p.keyboard.press('Control+c'); const clip = await p.evaluate(async () => { const [i] = await navigator.clipboard.read(); return [await (await i.getType('text/plain')).text(), (await (await i.getType('text/html')).text()).includes('<b>never</b>')]; }); is('a copy, for this app and for others', clip, ['She never', true]);
await end(p); await p.keyboard.press('Control+v'); is('pasted with its look', (await reads(p)).split('\n').pop(), 'Nobody came.She <b never>'); await press(p, 'Shift+ArrowLeft', 5); await p.keyboard.press('Control+x'); is('a cut is crossed out', (await reads(p)).split('\n').pop(), 'Nobody came.She [<b never>]');
await p.waitForTimeout(600); await tap(p, '#more'); { const [, t] = await file(p, 'Save the novel as a text file'); is('the novel as a text file', t.split('\n\n').slice(-3), ['She **never** locked it.', '#', 'Nobody came.She\n']); }
await tap(p, '.close'); await tap(p, '#up'); await tap(p, button(p, 'Add idea')); is('a note has a list, and no scene break', (await shown(p)).slice(-3), ['Italic', 'Bold', 'List']); await p.context().close();

// A phone's keyboard: the word is underlined while it's typed, and sent again and again.
p = await fresh(); await tap(p, choice('diary')); await p.locator('.cm-content').tap(); await hit(p, 'aa'); const cdp = await p.context().newCDPSession(p);
const under = async (...all) => { for (const w of all) await cdp.send('Input.imeSetComposition', { text: w, selectionStart: w.length, selectionEnd: w.length }); await p.waitForTimeout(60); }, done = async w => { await cdp.send('Input.insertText', { text: w }); await p.waitForTimeout(60); };
await done('I did '); await hit(p, 'italic'); await under('n', 'ne', 'nevr', 'never'); await hit(p, 'italic'); await done('never'); await done(' go'); is('turned off before the word is finished', await reads(p), 'I did <i never> go');
await done(' '); await under('u', 'un'); await hit(p, 'bold'); await under('unt', 'unti', 'until'); await done('until'); is('and turned on in the middle of one', await reads(p), 'I did <i never> go un<b til>');
await hit(p, 'bold'); await done(' '); await under('ㅈ', '지', '집'); await hit(p, 'list'); await done(' 가'); is('a list, while a word is underlined', await page(p), '- I did never go until 집 가'); await p.context().close();

// A page from before there was any formatting.
p = await fresh(); await newNovel(p); await type(p, 'Old words.'); await p.waitForTimeout(700); await p.evaluate(() => new Promise(ok => { const r = indexedDB.open('writer-app'); r.onsuccess = () => { const t = r.result.transaction('scenes', 'readwrite'), c = t.objectStore('scenes').openCursor(); c.onsuccess = () => { if (c.result) { const v = c.result.value; delete v.marks.looks; c.result.update(v); c.result.continue(); } }; t.oncomplete = () => { r.result.close(); ok(); }; }; }));
await p.evaluate(() => localStorage.removeItem('writer-app:last')); await p.reload(); await ready(p); await end(p); await hit(p, 'aa', 'italic'); await type(p, ' New.'); is('an older page opens, and can be formatted', await reads(p), 'Old words.<i  New.>');
await p.waitForTimeout(700); await p.reload(); await ready(p); await p.evaluate(() => document.querySelector('.cm-content').focus()); await type(p, ' Then'); is('a page that ends in italic opens with a plain pen', await reads(p), 'Old words.<i  New.> Then'); await p.context().close();
},
async sizes() {
// ---- Small phone, computer, dark: every main screen ----
for (const [name, size, scheme] of [['320', { width: 320, height: 560 }, 'light'], ['dark', { width: 360, height: 640 }, 'dark'], ['computer', { width: 1280, height: 800 }, 'light'], ['computer-dark', { width: 1280, height: 800 }, 'dark']]) {
  const p = await fresh(size, { colorScheme: scheme }), check = async (screen, also = true) => { is(`${name}, ${screen}: nothing is cut off or faint`, [await cutOff(p), await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), await faint(p)], [[], true, []]); if (also) await shot(p, `${name}-${screen}`); };
  await check('cover'); await tap(p, choice('novel')); await p.locator('#name').fill('Harbor'); await check('novel'); await tap(p, button(p, 'Add research')); await p.keyboard.type('Cleats: https://www.example.com/cleat-hitch'); await tap(p, '#up'); await tap(p, button(p, 'Add chapter'));
  await type(p, 'The boat came in at dawn, empty.\nShe waited on the pier until the light changed. The rope was still wet, and somebody had tied it well.'); await check('chapter'); await p.evaluate(() => { const aa = document.getElementById('aa'); if (aa.getClientRects().length) aa.click(); }); await check('chapter-formatting'); await p.evaluate(() => { const aa = document.getElementById('aa'); if (aa.getClientRects().length) aa.click(); });
  is(`${name}: the page runs into the roller`, await p.evaluate(() => { const paper = document.getElementById('paper').getBoundingClientRect(), roller = document.getElementById('roller'), box = roller.getBoundingClientRect(), art = getComputedStyle(roller, '::before'), share = /wide/.test(art.backgroundImage) ? .687 : .5684; return [Math.abs(parseFloat(art.backgroundSize) * share - paper.width) < 1.5, Math.abs((paper.left + paper.right) - (box.left + box.right)) < 2, Math.abs(document.getElementById('desk').getBoundingClientRect().bottom - box.top) <= 14.5]; }), [true, true, true]);
  await tap(p, '#drafts'); await button(p, 'Finish draft 1').click(); await p.locator('.carbon').waitFor(); await tap(p, '.close');
  await p.locator('.cm-content').click(); await p.keyboard.press('Control+Home'); await press(p, 'ArrowRight', 24); await press(p, 'Shift+ArrowRight', 7); await p.keyboard.type(' with nobody in it'); await p.waitForTimeout(80);
  await tap(p, '#drafts'); await tap(p, p.locator('#panel .rows a').first()); await check('compare');
  if (size.width > 700) is(`${name}: the page stays beside the drafts`, await p.evaluate(() => document.getElementById('paper').getBoundingClientRect().right <= document.getElementById('panel').getBoundingClientRect().left));
  await tap(p, '.close'); await tap(p, '#notes'); await p.locator('summary').nth(1).click(); await check('notes');
  await home(p); await check('cover-later'); await tap(p, choice('diary')); await p.keyboard.type('We ate dinner on the floor and laughed.'); await press(p, 'Backspace', 12); await p.keyboard.type('because the chairs were gone.'); await check('diary');
  await tap(p, '#more'); await tap(p, link(p, 'Lock the diary')); await p.locator('.ask .main').click(); await check('lock'); for (const i of [0, 1]) await p.locator('#panel form input').nth(i).fill('river stone lamp'); await goes(p, () => p.locator('.ask .main').click()); await check('lock-code'); const code = await text(p, '.bigcode'); await tap(p, button(p, 'I wrote it down')); await p.locator('#panel form input').fill(code); await goes(p, () => p.locator('.ask .main').click()); await check('lock-door'); await tap(p, link(p, 'Forgot')); await check('lock-forgot', false);
  await home(p); await tap(p, link(p, 'Settings and backup')); await check('settings'); await tap(p, link(p, 'The diary’s lock')); await check('lock-on'); await p.context().close();
}
},
};
const only = (process.env.ONLY || '').split(',').filter(Boolean); // ONLY=lock,sizes tries just those
await Promise.all(Object.entries(parts).filter(([name]) => !only.length || only.includes(name)).map(([name, run]) => run().catch(e => { bad++; console.log(`STOPPED in ${name}: ${e.message.split('\n').slice(0, 4).join(' | ')} ${(e.stack.match(/app-test.mjs:\d+:\d+/g) || []).join(' ')}`); })));
is('no errors on the way', errors, []);
console.log(`${good} passed, ${bad} failed`); await browser.close(); server.close(); process.exit(bad ? 1 : 0);
