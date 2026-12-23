// Tries the whole app in a test browser, the size of a phone and of a computer.
//   cd writer-app && npm run build && node tests/app-test.mjs [folder for screenshots]
// Needs Playwright, which is in Claude's cloud sessions.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { extname } from 'node:path';
const { chromium } = createRequire('/')('playwright');
const root = new URL('..', import.meta.url).pathname, shots = process.argv[2];
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const server = createServer((q, r) => { const p = new URL(q.url, 'http://x').pathname, f = root + (p === '/' ? 'index.html' : p.slice(1)); if (!existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': types[extname(f)] || 'text/plain' }); r.end(readFileSync(f)); }).listen(0);
await new Promise(ok => server.on('listening', ok));
const URL_ = `http://localhost:${server.address().port}/`;
let good = 0, bad = 0;
const is = (name, got, want = true) => { const a = JSON.stringify(got), b = JSON.stringify(want); if (a === b) good++; else { bad++; console.log(`FAILED ${name}\n  got  ${a}\n  want ${b}`); } };

const browser = await chromium.launch();
const phoneUA = 'Mozilla/5.0 (Linux; Android 15; SM-S921U) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36';
const errors = [];
async function fresh(size = { width: 360, height: 640 }, more = {}) {
  const phone = size.width < 700;
  const c = await browser.newContext({ viewport: size, hasTouch: phone, isMobile: phone, deviceScaleFactor: shots ? 2 : 1, userAgent: phone ? phoneUA : undefined, permissions: ['clipboard-read', 'clipboard-write'], serviceWorkers: 'block', ...more });
  c.setDefaultTimeout(8000); const p = await c.newPage(); watch(p); await p.goto(URL_); await p.waitForSelector('body.ready'); await p.waitForTimeout(150); return p;
}
const watch = p => { p.on('pageerror', e => errors.push(e.message)); p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); };
const page = p => p.evaluate(() => [...document.querySelectorAll('.cm-line')].map(l => { let t = ''; const walk = e => e.childNodes.forEach(c => { if (c.nodeType === 3) t += c.data; else if (c.classList.contains('ghost')) t += `[${c.textContent}]`; else if (!c.classList.contains('cm-placeholder')) walk(c); }); walk(l); return t; }).join('\n').replace(/\u200b/g, ''));
const shot = async (p, name) => { if (shots) { await p.waitForTimeout(250); await p.screenshot({ path: `${shots}/${name}.png` }); } };
const text = (p, s) => p.locator(s).innerText();
const press = async (p, k, n) => { while (n--) await p.keyboard.press(k); };
const button = (p, name) => p.locator('#panel').getByRole('button', { name, exact: true });
// Moves every saved time back, as if the writing had happened earlier.
const older = (p, ms) => p.evaluate(ms => new Promise(ok => { const r = indexedDB.open('writer-app'); r.onsuccess = () => { const t = r.result.transaction(['scenes', 'drafts', 'days'], 'readwrite'); for (const [s, k] of [['scenes', 'edited'], ['drafts', 'at']]) { const c = t.objectStore(s).openCursor(); c.onsuccess = () => { if (c.result) { const v = c.result.value; if (v[k]) v[k] -= ms; c.result.update(v); c.result.continue(); } }; } t.oncomplete = () => { r.result.close(); ok(); }; }; }), ms);

const parts = {
async page() {
// ---- The first visit, on a phone ----
let p = await fresh();
await shot(p, '1-first');
is('opens on an empty page', await page(p), '');
is('nothing scrolls sideways', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
await p.locator('.cm-content').tap();
await p.keyboard.type('The boat came in at dawn, empty.');
is('typing', await page(p), 'The boat came in at dawn, empty.');
await press(p, 'Backspace', 6); await p.keyboard.type('and nobody was steering it.');
is('a typo-sized fix leaves no mark', await page(p), 'The boat came in at dawn, and nobody was steering it.');
await press(p, 'Backspace', 12); await p.keyboard.type('aboard.');
is('going back further crosses words out', await page(p), 'The boat came in at dawn, and nobody was [steering ]aboard.' );
await p.waitForTimeout(700); await p.reload(); await p.waitForSelector('body.ready');
is('the page and its marks are there after reloading', (await page(p)).includes('['));
is('words today', await text(p, '#today').then(t => /^\d+ words today$/.test(t)));

// ---- The line you type stays put ----
await p.locator('.cm-content').tap(); await p.keyboard.press('Control+End');
const lineY = () => p.evaluate(() => { const r = getSelection().getRangeAt(0).cloneRange(), b = r.getBoundingClientRect(), d = document.getElementById('desk').getBoundingClientRect(); return b.height ? (b.top - d.top) / d.height : -1; });
await p.keyboard.type(' She waited on the pier until the light changed.'); await p.waitForTimeout(80); const y1 = await lineY();
await p.keyboard.type(' The rope was still wet. Somebody had tied it, and tied it well, with a knot she knew. Her father used to tie it that way.'); await p.waitForTimeout(80); const y2 = await lineY();
is('the line being typed keeps its height', Math.abs(y1 - y2) < 0.02 && y1 > 0.4 && y1 < 0.7);
await shot(p, '2-typing');

// ---- Tapping a crossed-out word ----
const before = await page(p), nth = p.locator('.ghost').first();
await nth.scrollIntoViewIfNeeded(); await nth.tap(); await shot(p, '3-ghost');
await p.locator('#ghost').getByText('Put it back').tap();
is('put it back', (await page(p)).includes('was steering'));
await p.locator('#undo').tap(); is('and undo that', await page(p), before);
await p.locator('#marks').tap(); is('hiding the marks', await p.locator('.ghost').count(), 0);
await p.locator('#marks').tap(); is('showing them again', await p.locator('.ghost').count() > 0);

// ---- Finishing a draft, and changing it ----
await p.locator('#drafts').tap(); await p.waitForSelector('#panel:not([hidden])');
await shot(p, '4-drafts-empty');
await button(p, 'Finish draft 1').tap(); await p.locator('#panel .rows').waitFor();
is('the finished draft is on the list', await p.locator('#panel .rows strong').allInnerTexts(), ['Draft 1']);
await p.goBack(); await p.waitForFunction(() => document.getElementById('panel').hidden);
is('Back closes the screen, on a clean page', [await p.locator('.ghost').count(), await text(p, '#draftno')], [0, 'Draft 2']);
await p.locator('.cm-content').tap(); await p.keyboard.press('Control+Home');
await press(p, 'ArrowRight', 13); await press(p, 'Backspace', 9); await p.keyboard.type('small boat drifted');
is('in the second draft, new words are red', (await p.locator('.fresh').allInnerTexts()).join('').includes('small boat drifted'));
await p.keyboard.press('Control+End'); await p.keyboard.press('Enter'); await p.waitForTimeout(60); await p.keyboard.type('She pulled it closer.');
await shot(p, '5-second-draft');
await p.locator('#drafts').tap(); await p.locator('#panel .rows a').first().tap(); await p.locator('#panel .sheet').waitFor();
is('comparing with draft 1', (await p.locator('#panel .sheet ins').allInnerTexts()).join('|').includes('She pulled it closer.'));
await shot(p, '6-compare');
await button(p, 'This draft').tap(); await p.locator('.sheet.copy').waitFor(); is('the old draft reads clean', !(await text(p, '#panel .sheet')).includes('small')); await shot(p, '7-old-draft');
await p.locator('#panel input').fill('The quiet opening'); await p.locator('#panel input').press('Enter'); await p.waitForFunction(() => document.getElementById('heading').textContent === 'The quiet opening'); good++;
await p.locator('.bar .back').tap(); await p.waitForFunction(() => document.getElementById('heading').textContent === 'Drafts');
await button(p, 'One paragraph').tap(); await p.waitForTimeout(100);
await p.locator('.bar .close').tap(); is('Close goes back to the page', await p.locator('#panel').isHidden()); await p.waitForTimeout(200);
is('and stays closed', [await p.locator('#panel').isHidden(), await p.evaluate(() => location.hash)], [true, '']);
await p.locator('.cm-line').first().tap(); await p.locator('#drafts').tap(); await p.locator('.older').waitFor();
is('the paragraph’s older version', (await text(p, '.older .sheet')).startsWith('The boat came in at dawn')); await shot(p, '8-paragraph');
const beforeBack = await page(p); await button(p, 'Bring this version back').tap(); await p.waitForTimeout(200);
is('it comes back, and the newer words are crossed out, not lost', [(await page(p)).replace(/\[[^\]]*\]/g, '').startsWith('The boat came in'), (await page(p)).includes('small')], [true, true]);
is('only that paragraph changed', (await page(p)).slice(-200).endsWith('She pulled it closer.'));
await p.locator('#undo').tap(); is('undo takes it out again', await page(p), beforeBack);

// ---- A break of half an hour keeps a draft by itself ----
await p.waitForTimeout(700); await p.goto(URL_ + 'manifest.webmanifest'); await p.evaluate(() => { localStorage.removeItem('writer-app:last'); }); await older(p, 40 * 60000);
await p.goto(URL_); await p.waitForSelector('body.ready'); await p.locator('.cm-content').tap(); await p.keyboard.press('Control+End'); await p.keyboard.type(' Then she ran.'); await p.waitForTimeout(700);
await p.locator('#drafts').tap(); await button(p, 'Whole scene').tap(); await p.waitForTimeout(100);
is('the app kept one by itself, just once', (await p.locator('#panel .rows strong').allInnerTexts()), ['Kept by itself', 'The quiet opening']);
await p.locator('#panel .rows a').first().tap(); await p.locator('#panel .sheet').waitFor();
is('with the page as it was before the break', await p.locator('.sheet ins').allInnerTexts(), [' Then she ran.']);
await p.goBack(); await p.locator('#panel .rows a').last().tap(); await p.locator('#panel .sheet').waitFor();
await button(p, 'Bring this draft back').tap(); await p.waitForTimeout(250);
is('the whole draft comes back', (await page(p)).replace(/\[[^\]]*\]/g, '').trim().startsWith('The boat came in at dawn, and nobody was aboard. She waited'));
await p.locator('#drafts').tap(); await p.locator('#panel .rows').waitFor(); is('and what was there is kept', await p.locator('#panel .rows a').count(), 3);
await p.locator('.bar .close').tap(); await p.waitForTimeout(150);

await p.context().close();
},
async scenes() {
// ---- Scenes ----
let p = await fresh(); await p.locator('.cm-content').tap(); await p.keyboard.type('The rope was wet.'); await p.locator('#drafts').tap(); await button(p, 'Finish draft 1').tap(); await p.locator('#panel .rows').waitFor(); await p.locator('.bar .close').tap(); await p.waitForTimeout(150);
await p.locator('#scenes').tap(); await button(p, 'Add a scene').tap(); await p.waitForTimeout(250);
is('a new scene opens empty', [await page(p), await text(p, '#where')], ['', 'Scene 2']);
await p.locator('#title').fill('The locked door'); await p.locator('#title').press('Enter'); await p.keyboard.type('Nobody had the key.'); await p.waitForTimeout(100);
await p.locator('#scenes').tap(); await p.locator('#panel .rows').waitFor(); await p.locator('#panel input').fill('Harbor'); await shot(p, '9-scenes');
is('scenes', await p.locator('#panel .rows strong').allInnerTexts(), ['Scene 1', 'The locked door']);
await button(p, 'Change the order').tap(); await p.getByRole('button', { name: 'Move The locked door up' }).tap(); await p.waitForTimeout(150);
is('any order', await p.locator('#panel .rows strong').allInnerTexts(), ['The locked door', 'Scene 2']);
await p.getByRole('button', { name: 'Take out The locked door' }).tap(); await p.waitForTimeout(250);
is('a scene taken out', [await p.locator('#panel .rows strong').allInnerTexts(), await p.locator('summary').innerText()], [['Scene 1'], 'Taken out (1)']);
await p.locator('#toast button').tap(); await p.waitForTimeout(200); is('and put back where it was', await p.locator('#panel .rows strong').allInnerTexts(), ['The locked door', 'Scene 2']);
await p.locator('#panel .rows .open').first().tap(); await p.waitForTimeout(200); is('it opens with its words', await page(p), 'Nobody had the key.');

// ---- The record, the files ----
await p.locator('.cm-content').tap(); await p.keyboard.press('Control+End');
await p.evaluate(() => navigator.clipboard.writeText(' Five words from somewhere else.')); await p.keyboard.press('Control+v'); await p.waitForTimeout(100);
await p.goto(URL_ + '#/more'); await p.waitForTimeout(100);
await p.evaluate(() => { location.hash = '#/record'; }); await p.locator('#panel table').first().waitFor();
const rows = Object.fromEntries(await p.locator('#panel table').first().locator('tr').evaluateAll(t => t.map(r => [r.children[0].textContent, r.children[1].textContent])));
is('words today are the typed ones', await text(p, '#today'), '8 words today');
is('pasted words are counted apart', rows['Words that came in at once (pasted or dictated)'], '5');
is('typed words', rows['Words typed'], '8'); is('drafts', [rows['Drafts finished'], rows['Drafts the app kept by itself']], ['1', '0']);
await shot(p, '10-record');
const file = async name => { const [d] = await Promise.all([p.waitForEvent('download'), button(p, name).tap()]); return [d.suggestedFilename(), readFileSync(await d.path(), 'utf8')]; };
{ const [name, t] = await file('Save this record'); is('the record as a file', [name, t.includes('It can’t prove who thought of them')], ['Harbor - how it was written.txt', true]); }
await p.goBack(); await p.evaluate(() => { location.hash = '#/more'; }); await button(p, 'Save a backup').waitFor(); await shot(p, '11-more');
{ const [name, t] = await file('Save the book as a text file'); is('the book as a file, without marks', [name, t.startsWith('Harbor\n\n\nThe locked door\n\nNobody had the key.'), t.trimEnd().endsWith('The rope was wet.')], ['Harbor.txt', true, true]); }
const [, backup] = await file('Save a backup');
await p.locator('#file').setInputFiles({ name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(backup) }); await p.waitForFunction(() => location.hash === '#/books'); await p.waitForTimeout(150);
is('a backup opens as its own book', (await p.locator('#panel .rows strong').allInnerTexts()).sort(), ['Harbor', 'Harbor (from a backup)']);
await p.locator('#file').count();
await p.evaluate(() => { location.hash = '#/more'; }); await button(p, 'Save a backup').waitFor();
await p.locator('#file').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('nope') }); await p.waitForTimeout(150); is('another file changes nothing', (await text(p, '#toast')).includes('nothing changed'));

// ---- Closing the app in the middle of a word ----
await p.locator('.bar .close').tap(); await p.locator('.cm-content').tap(); await p.keyboard.press('Control+End'); await p.keyboard.type(' Not lost');
const same = p.context(); await p.close({ runBeforeUnload: true }); await new Promise(ok => setTimeout(ok, 300)); p = await same.newPage(); watch(p); await p.goto(URL_); await p.waitForSelector('body.ready');
 is('the same book opens again, with the last words in it', [await text(p, '#where'), (await page(p)).slice(-14)], ['The locked door', 'else. Not lost']);
// ---- Two tabs ----
const p2 = await same.newPage(); watch(p2); await p2.goto(URL_); await p2.waitForSelector('body.ready');
is('the first tab stops when a second one opens', [await p.locator('#elsewhere').isVisible(), await p2.locator('#elsewhere').isVisible()], [true, false]);
await p.locator('#here').tap(); await p.waitForSelector('body.ready'); await p2.waitForTimeout(100); is('and can take over again', [await p.locator('#elsewhere').isVisible(), await p2.locator('#elsewhere').isVisible()], [false, true]);
await same.close();
},
async keyboard() {
// ---- A phone keyboard, which sends whole words while they're being composed ----
let p = await fresh(); await p.locator('.cm-content').tap(); const cdp = await p.context().newCDPSession(p);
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
await p.waitForTimeout(100); is('the keyboard’s own delete crosses words out too', [await page(p), await p.locator('.ghost').count()], [now.slice(0, -8) + '[' + now.slice(-8, -2) + ']', 1]);
await compose('gate'); await p.waitForTimeout(80); is('and typing goes on after them', (await page(p)).endsWith(']gate'));
await p.locator('#scenes').tap(); await button(p, 'Add a scene').tap(); await p.waitForTimeout(200); await p.locator('.cm-content').tap(); await compose('Night'); await p.waitForTimeout(80); is('and in a new scene', await page(p), 'Night');
await p.context().close();
},
async offline() {
// ---- No internet, a very long scene, and the phone's keyboard open ----
let p = await fresh({ width: 360, height: 640 }, { serviceWorkers: 'allow' });
await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForFunction(() => navigator.serviceWorker.controller);
await p.locator('.cm-content').tap(); await p.keyboard.type('Written on a train.'); await p.waitForTimeout(700);
await p.context().setOffline(true); await p.reload(); await p.waitForSelector('body.ready');
is('it opens without internet, fonts and all', [await page(p), await p.evaluate(() => document.fonts.check('17px "Courier Prime"'))], ['Written on a train.', true]);
const long = Array.from({ length: 400 }, (_, i) => `Paragraph ${i + 1}. She waited on the pier until the light changed, and the rope was still wet, and somebody had tied it well.`).join('\n');
await p.locator('.cm-content').tap(); await p.keyboard.press('Control+End'); await p.evaluate(t => navigator.clipboard.writeText(t), long); await p.keyboard.press('Control+v'); await p.waitForTimeout(300);
await p.setViewportSize({ width: 360, height: 340 }); await p.waitForTimeout(200);
const slow = await p.evaluate(async () => { const t = []; const c = document.querySelector('.cm-content').editContext; for (let i = 0; i < 40; i++) { const at = c.text.length, a = performance.now(); c.updateText(at, at, 'a'); c.updateSelection(at + 1, at + 1); c.dispatchEvent(new TextUpdateEvent('textupdate', { updateRangeStart: at, updateRangeEnd: at, text: 'a', selectionStart: at + 1, selectionEnd: at + 1 })); await new Promise(requestAnimationFrame); t.push(performance.now() - a); } return t.sort((x, y) => x - y)[20]; });
is('typing at the end of 9,000 words keeps up', slow < 60); if (slow >= 60) console.log(`  ${slow} ms a letter`);
const v = await p.evaluate(() => { const l = [...document.querySelectorAll('.cm-line')].pop().getBoundingClientRect(), d = document.getElementById('desk').getBoundingClientRect(); return l.bottom <= d.bottom && l.bottom > d.top + 60; });
is('with the keyboard open, the line being typed is in sight', v); await shot(p, '14-keyboard');
await p.context().close();
},
async diary() {
// ---- The diary: one page for each day ----
const at = t => new Date(`2026-12-${t}:00`), day = '#panel .rows strong';
let p = await fresh({ width: 360, height: 640 }, { timezoneId: 'America/Los_Angeles', acceptDownloads: true });
const clock = t => p.clock.setFixedTime(at(t)), comeBack = () => p.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
const saved = () => p.evaluate(() => new Promise(ok => { const r = indexedDB.open('writer-app'); r.onsuccess = () => { const t = r.result.transaction(['scenes', 'drafts', 'days']), g = s => new Promise(y => { t.objectStore(s).getAll().onsuccess = e => y(e.target.result); }); Promise.all([g('scenes'), g('drafts'), g('days')]).then(([a, b, c]) => { r.result.close(); ok({ pages: a.filter(x => x.date).map(x => [x.date, x.text]), drafts: b.filter(x => x.book === 'diary').map(x => x.scene), days: c.map(x => x.book), all: JSON.stringify([a, b, c]) }); }); }; }));
const close = async () => { await p.locator('.bar .close').tap(); await p.waitForTimeout(150); };
await clock('22T21:00'); await p.reload(); await p.waitForSelector('body.ready');
const teal = await p.evaluate(() => getComputedStyle(document.body).backgroundColor);
await p.locator('.cm-content').tap(); await p.keyboard.type('The rope was wet.');
await p.locator('#other').tap(); await p.waitForSelector('body.diary');
is('the diary opens on today', [await text(p, '#date'), await text(p, '#where'), await text(p, '#other'), await page(p)], ['Tuesday, December 22, 2026', 'Tue, Dec 22', 'Book', '']);
is('on a machine of another color', teal !== await p.evaluate(() => getComputedStyle(document.body).backgroundColor));
is('with no draft number and no scene title', [await p.locator('#drafts').isVisible(), await p.locator('#title').isVisible()], [false, false]);
await p.waitForTimeout(700); is('looking at an empty day doesn’t make a page', (await saved()).pages, []);
await p.keyboard.type('We ate dinner on the floor and laughed.'); await press(p, 'Backspace', 12); await p.keyboard.type('because the chairs were gone.');
is('you can type right away, and Backspace crosses out here too', await page(p), 'We ate dinner on the floor [and ]because the chairs were gone.');
is('the words on this page', await text(p, '#today'), '11 words'); await shot(p, '15-diary');
await p.waitForTimeout(700); await p.reload(); await p.waitForSelector('body.ready');
is('the app opens where you left off, in the diary', [await text(p, '#where'), (await page(p)).slice(0, 13)], ['Tue, Dec 22', 'We ate dinner']);
await p.locator('#other').tap(); await p.waitForFunction(() => !document.body.classList.contains('diary'));
is('Book goes back to the book, which counts only its own words', [await page(p), await text(p, '#today'), await text(p, '#draftno')], ['The rope was wet.', '4 words today', 'Draft 1']);
is('and the diary is in no record', (await saved()).days.includes('diary'), false);

// ---- Midnight, and the next days ----
await p.locator('#other').tap(); await p.waitForSelector('body.diary'); await clock('22T23:50'); await p.locator('.cm-content').tap(); await p.keyboard.press('Control+End'); await p.keyboard.type(' It is late.');
await clock('23T00:05'); await comeBack(); await p.waitForTimeout(200); is('just past midnight, the page you were on stays', await text(p, '#where'), 'Tue, Dec 22');
await clock('23T08:00'); await comeBack(); await p.waitForTimeout(250); is('in the morning, it’s a new page', [await text(p, '#where'), await page(p)], ['Wed, Dec 23', '']);
await p.locator('.cm-content').tap(); await p.keyboard.type('Rain all morning.'); await p.waitForTimeout(100);
await p.locator('#scenes').tap(); await p.locator('#panel .rows').waitFor(); is('the days, newest first', await p.locator(day).allInnerTexts(), ['Today', 'Tue, Dec 22']);
await p.locator('#panel input[type=date]').fill('2026-11-30'); await p.waitForFunction(() => document.getElementById('panel').hidden); await p.waitForTimeout(150);
is('any other day', await text(p, '#date'), 'Monday, November 30, 2026'); await p.locator('.cm-content').tap(); await p.keyboard.type('What I should have said.'); await p.waitForTimeout(100);
await comeBack(); await p.waitForTimeout(150); is('an older page stays open when you come back', await text(p, '#where'), 'Mon, Nov 30');
await p.locator('#scenes').tap(); await p.locator('#panel summary').waitFor(); await shot(p, '16-days');
is('older months fold up, except the one you’re in', [await p.locator('#panel h3').allInnerTexts(), await p.locator('#panel summary').allInnerTexts(), await p.locator('#panel details').getAttribute('open')], [['December 2026'], ['November 2026 (1)'], '']);
const future = await p.evaluate(() => { const i = document.querySelector('#panel input[type=date]'); i.value = '2027-01-05'; i.dispatchEvent(new Event('change')); return new Promise(ok => setTimeout(() => ok(document.getElementById('panel').hidden), 200)); }); is('but not a day that hasn’t come', future, false);
await button(p, 'Go to today’s page').tap(); await p.waitForFunction(() => document.getElementById('panel').hidden); await p.waitForTimeout(100); is('and back to today', await page(p), 'Rain all morning.');

// ---- Older versions of a page ----
await clock('23T12:00'); await p.locator('.cm-content').tap(); await p.keyboard.press('Control+End'); await p.keyboard.type(' Then sun.'); await p.waitForTimeout(700);
await p.getByRole('link', { name: 'More' }).tap(); await button(p, 'Tear out this page').waitFor(); await shot(p, '17-diary-more'); is('no record of how it was written here', await p.locator('#panel').getByText('How this book was written').count(), 0);
await p.locator('#panel').getByText('Older versions of this page').tap(); await p.locator('#panel .rows a').tap(); await p.locator('#panel .sheet').waitFor();
is('a page keeps its older versions', await p.locator('.sheet ins').allInnerTexts(), [' Then sun.']); is('in the diary’s words', await p.locator('#panel .acts button').allInnerTexts(), ['Bring this version back']);
await close();
for (const [hash, title] of [['#/scenes', 'Diary'], ['#/record', 'More']]) { await p.evaluate(x => { location.hash = x; }, hash); await p.waitForFunction(t => !document.getElementById('panel').hidden && document.getElementById('heading').textContent === t, title); good++; await close(); }

// ---- The files ----
const file = async name => { await p.evaluate(() => { location.hash = '#/more'; }); await button(p, name).waitFor(); const [d] = await Promise.all([p.waitForEvent('download'), button(p, name).tap()]); const t = readFileSync(await d.path(), 'utf8'); await close(); return [d.suggestedFilename(), t]; };
is('the diary as a text file, oldest first', await file('Save the diary as a text file'), ['Diary 2026-12-23.txt', 'Monday, November 30, 2026\n\nWhat I should have said.\n\n\nTuesday, December 22, 2026\n\nWe ate dinner on the floor because the chairs were gone. It is late.\n\n\nWednesday, December 23, 2026\n\nRain all morning. Then sun.\n']);
const [, backup] = await file('Save a backup'); is('the backup has the diary in it', backup.includes('What I should have said.'));
await p.locator('#other').tap(); await p.waitForFunction(() => !document.body.classList.contains('diary')); is('the book’s own file doesn’t', (await file('Save the book as a text file'))[1].includes('Rain'), false);

// ---- Tearing out a page ----
await p.locator('#other').tap(); await p.waitForSelector('body.diary'); await p.evaluate(() => document.dispatchEvent(new Event('pagehide'))); await p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); });
const tear = async () => { await p.evaluate(() => { location.hash = '#/more'; }); await button(p, 'Tear out this page').tap(); await button(p, 'Keep it').waitFor(); };
await tear(); await shot(p, '18-tear'); await button(p, 'Keep it').tap(); await button(p, 'Save a backup').waitFor(); await close(); is('Keep it keeps it', await page(p), 'Rain all morning. Then sun.');
await tear(); await button(p, 'Tear it out').tap(); await p.waitForFunction(() => document.getElementById('panel').hidden); await p.waitForTimeout(700);
{ const s = await saved(); is('a torn-out page is gone, with its older versions', [await page(p), s.pages.map(x => x[0]).sort(), s.drafts.filter(x => x.includes('12-23')).length, s.all.includes('Rain')], ['', ['2026-11-30', '2026-12-22'], 0, false]); }
await p.reload(); await p.waitForSelector('body.ready'); is('and stays gone', [await page(p), await p.evaluate(() => JSON.stringify(localStorage).includes('Rain'))], ['', false]);

// ---- A backup never writes over a day ----
await p.locator('.cm-content').tap(); await p.keyboard.type('Something else about today.'); await p.waitForTimeout(100);
const restore = async t => { await p.evaluate(() => { location.hash = '#/more'; }); await button(p, 'Save a backup').waitFor(); await p.locator('#file').setInputFiles({ name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(t) }); await p.waitForFunction(() => ['#/days', '#/books'].includes(location.hash)); await p.waitForTimeout(200); };
await restore(backup); is('what came back is said', await text(p, '#toast'), 'Added from the backup: 1 book and 1 diary page.'); await close();
is('the page you have stays', await page(p), 'Something else about today.');
await p.evaluate(() => { location.hash = '#/drafts'; }); await p.locator('#panel .rows').waitFor(); is('and the one from the backup is an older version of it', (await p.locator(day).allInnerTexts()).sort(), ['From a backup', 'Kept by itself']); await close();
const had = (await saved()).drafts.length; await restore(backup); is('opening it twice adds nothing twice', [await text(p, '#toast'), (await saved()).drafts.length], ['Added from the backup: 1 book.', had]); await close();
const other = await browser.newContext({ viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true, userAgent: phoneUA, serviceWorkers: 'block', timezoneId: 'America/Los_Angeles' }), was = p;
p = await other.newPage(); p.setDefaultTimeout(8000); watch(p); await clock('23T13:00'); await p.goto(URL_); await p.waitForSelector('body.ready'); await p.locator('#other').tap(); await p.waitForSelector('body.diary');
await restore(backup); is('on a new phone, the whole diary comes back', await p.locator(day).allTextContents(), ['Today', 'Tue, Dec 22', 'Mon, Nov 30']);
await close(); is('even the page that was open', await page(p), 'Rain all morning. Then sun.');
await p.locator('.cm-content').tap(); await p.keyboard.press('Control+End'); await p.keyboard.type(' Home.'); await p.waitForTimeout(700); is('and it saves from there', (await saved()).pages.find(x => x[0] === '2026-12-23')[1], 'Rain all morning. Then sun. Home.');

// ---- Closed in the middle of a word, and not opened again until the next day ----
await p.goto(URL_ + 'manifest.webmanifest'); await p.evaluate(at => localStorage.setItem('writer-app:last', JSON.stringify({ id: 'diary 2026-12-23', text: 'Rain all morning. Then sun. Home. Not lost', marks: { ghosts: [], added: [], count: {} }, edited: at })), at('23T13:01').getTime() + 864e5);
await clock('24T09:00'); await p.goto(URL_); await p.waitForSelector('body.ready');
is('the last words go back to their own day', [await text(p, '#where'), await page(p), (await saved()).pages.find(x => x[0] === '2026-12-23')[1].slice(-14)], ['Thu, Dec 24', '', 'Home. Not lost']);
await other.close(); await was.context().close();
// The same words must fit on the smallest phones, and the other machine at night.
p = await fresh({ width: 320, height: 560 }); await p.locator('#other').tap(); await p.waitForSelector('body.diary');
is('nothing is cut off at 320 in the diary', await p.evaluate(() => [...document.querySelectorAll('#top a, #top button, #strip > *')].filter(e => e.offsetParent).every(e => { const r = e.getBoundingClientRect(); return r.right <= innerWidth + .5 && r.left >= -.5 && e.scrollWidth <= e.clientWidth + 1; }))); await p.context().close();
p = await fresh({ width: 360, height: 640 }, { colorScheme: 'dark' }); await p.locator('#other').tap(); await p.waitForSelector('body.diary'); await p.locator('.cm-content').tap(); await p.keyboard.type('We ate dinner on the floor and laughed.'); await press(p, 'Backspace', 12); await p.keyboard.type('because the chairs were gone.'); await shot(p, '19-diary-dark'); await p.context().close();
},
async sizes() {
// ---- Small phone, computer, dark ----
let p = await fresh({ width: 320, height: 560 }); is('nothing is cut off at 320', await p.evaluate(() => [...document.querySelectorAll('#top a, #top button, #strip > *')].every(e => { const r = e.getBoundingClientRect(); return r.right <= innerWidth + .5 && r.left >= -.5 && e.scrollWidth <= e.clientWidth + 1; }))); await p.context().close();
for (const [name, scheme] of [['12-computer', 'light'], ['13-dark', 'dark']]) {
  p = await fresh({ width: 1280, height: 800 }, { colorScheme: scheme }); await p.locator('.cm-content').click();
  await p.keyboard.type('The boat came in at dawn, empty.\nShe waited on the pier until the light changed. The rope was still wet, and somebody had tied it well.');
  await p.keyboard.press('Control+Home'); await p.locator('#drafts').click(); await button(p, 'Finish draft 1').click(); await p.waitForTimeout(150); await p.locator('.bar .close').click();
  await p.locator('.cm-content').click(); await p.keyboard.press('Control+Home'); await press(p, 'ArrowRight', 24); await press(p, 'Shift+ArrowRight', 7); await p.keyboard.type(' with nobody in it'); await p.waitForTimeout(80);
  await p.locator('#drafts').click(); await p.locator('#panel .rows a').first().click(); await p.locator('#panel .sheet').waitFor(); await shot(p, name);
  is(`${name}: the page stays beside the drafts`, await p.evaluate(() => document.getElementById('paper').getBoundingClientRect().right <= document.getElementById('panel').getBoundingClientRect().left));
  await p.context().close();
}
},
};
await Promise.all(Object.entries(parts).map(([name, run]) => run().catch(e => { bad++; console.log(`STOPPED in ${name}: ${e.message.split('\n').slice(0, 4).join(' | ')} ${(e.stack.match(/app-test.mjs:\d+/) || [''])[0]}`); })));
is('no errors on the way', errors, []);
console.log(`${good} passed, ${bad} failed`); await browser.close(); server.close(); process.exit(bad ? 1 : 0);
