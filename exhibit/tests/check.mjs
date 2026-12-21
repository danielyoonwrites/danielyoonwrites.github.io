// Checks "Five ways in" (the exhibit) in a test browser, at a phone's width and a computer's.
// Run from the repository folder:  node exhibit/tests/check.mjs [folder for screenshots]
// It serves the repository itself on 127.0.0.1 (nothing leaves this machine) and stops when done.
//
// What it checks:
//   1. The words in exhibit/content.js are still the words on Home (index.html).
//   2. The lobby has five doors, and each one leads to a room that opens.
//   3. Every room: hidden from search engines, no script errors, nothing scrolling sideways,
//      Dan's name and four sentences, all three posts, all three projects, About, and a way back.
//   4. Each room's own way of moving works, and the phone's Back button steps back out.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..');
const shots = process.argv[2] || null;
const PORT = 8798;
const BASE = `http://127.0.0.1:${PORT}`;
const ROOMS = ['hall', 'phone', 'loud', 'painting', 'dark'];

let passed = 0, failed = 0;
function ok(cond, name) {
  if (cond) passed++; else { failed++; console.log('FAILED:', name); }
}
const same = (a, b) => String(a).replace(/\s+/g, ' ').trim() === String(b).replace(/\s+/g, ' ').trim();

const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: root, stdio: 'ignore' });
process.on('exit', () => server.kill());      // stop the little server even if a check crashes
await new Promise(r => setTimeout(r, 900));

// For screenshots the real fonts are loaded through the session's proxy; nothing else outside is allowed.
const proxy = shots && process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY, bypass: '127.0.0.1,localhost' } : undefined;
const browser = await chromium.launch({ proxy });

async function open(size, more) {
  const context = await browser.newContext(Object.assign({ viewport: { width: size.width, height: size.height }, isMobile: !!size.touch, hasTouch: !!size.touch, deviceScaleFactor: shots ? 2 : 1 }, more || {}));
  const fonts = u => shots && /^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(u.href);
  await context.route(u => !u.href.startsWith(BASE + '/') && !fonts(u), route => route.abort());
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  // A blocked font or outside page is not a script error.
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR_FAILED/.test(m.text())) errors.push(m.text()); });
  return { context, page, errors };
}
const shot = async (page, name) => { if (shots) await page.screenshot({ path: path.join(shots, name + '.png') }); };
const noSideScroll = page => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
// Is the middle of this link on the screen?
const onScreen = (page, selector) => page.evaluate(sel => {
  const node = document.querySelector(sel);
  if (!node) return false;
  const b = node.getBoundingClientRect();
  const x = b.left + b.width / 2, y = b.top + b.height / 2;
  return b.width > 0 && x >= 0 && x <= innerWidth && y >= 0 && y <= innerHeight;
}, selector);

/* ---------- 1. The words are still Home's words ---------- */
{
  const { context, page } = await open({ width: 1280, height: 800 });
  await page.goto(BASE + '/index.html');
  const home = await page.evaluate(() => {
    const t = n => (n ? n.textContent.replace(/\s+/g, ' ').trim() : '');
    const cards = [...document.querySelectorAll('main .card')];
    return {
      name: t(document.querySelector('.hero h1')),
      kicker: t(document.querySelector('.hero-kicker')),
      intro: t(document.querySelector('.hero .intro')),
      writingNote: t([...document.querySelectorAll('main .section-head')].find(h => t(h.querySelector('h2')) === 'Writing').querySelector('.section-note')),
      projects: cards.filter(c => c.classList.contains('has-shot')).map(c => ({
        label: t(c.querySelector('.label')), name: t(c.querySelector('h3')), line: t(c.querySelector('.post-excerpt')),
        url: c.querySelector('h3 a').getAttribute('href'), open: t(c.querySelector('.read-link')), image: c.querySelector('img').getAttribute('src')
      })),
      posts: cards.filter(c => !c.classList.contains('has-shot')).map(c => ({
        tag: t(c.querySelector('.tag')), title: t(c.querySelector('h3')), opening: t(c.querySelector('.post-excerpt')),
        url: c.querySelector('h3 a').getAttribute('href'), read: t(c.querySelector('.read-link'))
      }))
    };
  });
  await page.goto(BASE + '/exhibit/');
  await page.addScriptTag({ url: BASE + '/exhibit/content.js' });
  const site = await page.evaluate(() => window.SITE);
  ok(same(site.name, home.name), 'words: the name matches Home');
  ok(same(site.kicker, home.kicker), 'words: the line above the name matches Home');
  ok(same(site.intro.join(' '), home.intro), 'words: the four sentences, joined, are Home\'s paragraph exactly');
  ok(same(site.writingNote, home.writingNote), 'words: the line under "Writing" matches Home');
  ok(site.posts.length === 3 && home.posts.length === 3, 'words: three posts here and on Home');
  site.posts.forEach((p, i) => {
    const h = home.posts[i] || {};
    ok(same(p.tag, h.tag) && same(p.title, h.title) && p.url === h.url && same(p.opening, h.opening) && same(site.readLabel, h.read), `words: post ${i + 1} ("${p.title}") matches Home`);
  });
  ok(site.projects.length === 3 && home.projects.length === 3, 'words: three projects here and on Home');
  site.projects.forEach((p, i) => {
    const h = home.projects[i] || {};
    const there = u => (/^https?:/.test(u) ? u : '../' + u);     // the rooms are one folder down from Home
    ok(same(p.label, h.label) && same(p.name, h.name) && same(p.line, h.line) && p.url === there(h.url) && same(p.open, h.open) && p.image === there(h.image), `words: project ${i + 1} ("${p.name}") matches Home`);
  });
  await context.close();
}

/* ---------- 2. The lobby ---------- */
const SIZES = [
  { key: 'phone', width: 360, height: 740, touch: true },
  { key: 'computer', width: 1280, height: 800, touch: false }
];
for (const size of SIZES) {
  const { context, page, errors } = await open(size);
  await page.goto(BASE + '/exhibit/');
  await page.waitForTimeout(500);
  const doors = await page.evaluate(() => [...document.querySelectorAll('a.door')].map(a => a.getAttribute('href')));
  ok(doors.join() === ROOMS.map(r => r + '.html').join(), `${size.key} lobby: five doors, in order (${doors.join(', ')})`);
  ok(await page.evaluate(() => !!document.querySelector('meta[name="robots"][content="noindex"]')), `${size.key} lobby: hidden from search engines`);
  ok(await noSideScroll(page), `${size.key} lobby: nothing scrolls sideways`);
  ok(errors.length === 0, `${size.key} lobby: no script errors (${errors.join('; ')})`);
  await shot(page, `${size.key}-0-lobby`);
  await context.close();
}

/* ---------- 3. Every room holds the same things ---------- */
const site = await (async () => { const { context, page } = await open(SIZES[1]); await page.goto(BASE + '/exhibit/'); await page.addScriptTag({ url: BASE + '/exhibit/content.js' }); const s = await page.evaluate(() => window.SITE); await context.close(); return s; })();
for (const size of SIZES) {
  for (const room of ROOMS) {
    const { context, page, errors } = await open(size);
    const answer = await page.goto(`${BASE}/exhibit/${room}.html`);
    await page.waitForTimeout(700);
    const label = `${size.key} ${room}`;
    // In the phone room Dan's sentences arrive as messages, one at a time, once "Hello" is opened.
    if (room === 'phone') {
      await page.click('#phone'); await page.waitForTimeout(1900);
      await page.click('[data-app="hello"]');
      await page.waitForFunction(last => document.body.textContent.includes(last), site.intro[site.intro.length - 1], { timeout: 12000 }).catch(() => {});
    }
    ok(answer.status() === 200, `${label}: the page opens`);
    ok(await page.evaluate(() => !!document.querySelector('meta[name="robots"][content="noindex"]')), `${label}: hidden from search engines`);
    const found = await page.evaluate(() => ({
      words: document.body.textContent.replace(/\s+/g, ' '),
      links: [...document.querySelectorAll('a[href]')].map(a => a.href)
    }));
    ok(found.words.includes(site.name), `${label}: shows the name`);
    site.intro.forEach((sentence, i) => ok(found.words.includes(sentence), `${label}: has sentence ${i + 1} of Dan's opening`));
    site.posts.forEach(p => {
      ok(found.words.includes(p.title), `${label}: has the post "${p.title}"`);
      ok(found.links.includes(p.url), `${label}: links to the post "${p.title}"`);
    });
    site.projects.forEach(p => {
      ok(found.words.toLowerCase().includes(p.name.toLowerCase()), `${label}: has the project "${p.name}"`);
      ok(found.links.includes(new URL(p.url, `${BASE}/exhibit/`).href), `${label}: links to the project "${p.name}"`);
    });
    ok(found.links.includes(`${BASE}/about.html`), `${label}: links to About`);
    ok(found.links.includes(`${BASE}/exhibit/`), `${label}: has a way back to the five doors`);
    ok(await noSideScroll(page), `${label}: nothing scrolls sideways`);
    ok(errors.length === 0, `${label}: no script errors (${errors.join('; ')})`);
    await shot(page, `${size.key}-${room}`);
    await context.close();
  }
}

/* ---------- 4. Each room's own way of moving ---------- */
for (const size of SIZES) {
  const k = size.key;

  // The hall: scrolling to the bottom walks to the end wall, where the door to About is.
  {
    const { context, page, errors } = await open(size);
    await page.goto(`${BASE}/exhibit/hall.html`); await page.waitForTimeout(600);
    ok(await page.evaluate(() => document.documentElement.scrollHeight > innerHeight * 4), `${k} hall: there is a long way to walk`);
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); await page.waitForTimeout(1600);
    ok(await onScreen(page, 'a[href$="about.html"]'), `${k} hall: at the end of the walk the door to About is on screen`);
    ok(errors.length === 0, `${k} hall: no script errors after walking (${errors.join('; ')})`);
    await shot(page, `${k}-hall-end`);
    await context.close();
  }

  // The phone: tap the phone, open an app, and step back out with Back, one level at a time.
  {
    const { context, page, errors } = await open(size);
    await page.goto(`${BASE}/exhibit/phone.html`); await page.waitForTimeout(600);
    await page.click('#phone'); await page.waitForTimeout(1900);
    ok(await page.evaluate(() => location.hash) === '#home', `${k} phone: tapping the phone goes inside (to its home screen)`);
    await page.click('button[data-app="bearings"]'); await page.waitForTimeout(1000);
    ok(await page.evaluate(() => location.hash) === '#bearings', `${k} phone: tapping an app opens it`);
    await shot(page, `${k}-phone-app`);
    await page.goBack(); await page.waitForTimeout(700);
    ok(await page.evaluate(() => location.hash) === '#home', `${k} phone: Back leaves the app for the home screen`);
    await page.goBack(); await page.waitForTimeout(1300);
    ok(await page.evaluate(() => location.hash) === '' && page.url().endsWith('phone.html'), `${k} phone: Back again returns to the desk, still in the room`);
    ok(errors.length === 0, `${k} phone: no script errors (${errors.join('; ')})`);
    await context.close();
  }

  // The loud menu: pick a screen, and Back returns to the menu.
  {
    const { context, page, errors } = await open(size);
    await page.goto(`${BASE}/exhibit/loud.html`); await page.waitForTimeout(1000);
    await page.click('.item:nth-child(3)'); await page.waitForTimeout(1700);
    ok(await page.evaluate(() => document.getElementById('stage').dataset.at) === 'projects', `${k} loud menu: the third choice opens Projects`);
    await shot(page, `${k}-loud-projects`);
    await page.goBack(); await page.waitForTimeout(1600);
    ok(await page.evaluate(() => document.getElementById('stage').dataset.at) === 'menu' && page.url().endsWith('loud.html'), `${k} loud menu: Back returns to the menu, still in the room`);
    ok(errors.length === 0, `${k} loud menu: no script errors (${errors.join('; ')})`);
    await context.close();
  }

  // The long painting: it goes sideways, and About is at the far end.
  {
    const { context, page, errors } = await open(size);
    await page.goto(`${BASE}/exhibit/painting.html`); await page.waitForTimeout(700);
    const reach = await page.evaluate(() => { const s = document.getElementById('scroll'); return s.scrollWidth - s.clientWidth; });
    ok(reach > size.width * 3, `${k} painting: the painting is several screens wide (${reach} pixels to travel)`);
    await page.evaluate(() => { const s = document.getElementById('scroll'); s.scrollLeft = s.scrollWidth; }); await page.waitForTimeout(700);
    ok(await onScreen(page, '#strip a[href$="about.html"]'), `${k} painting: at the far end the link to About is on screen`);
    ok(errors.length === 0, `${k} painting: no script errors (${errors.join('; ')})`);
    await shot(page, `${k}-painting-end`);
    await context.close();
  }

  // The dark room: the first touch brings the light; a tap on a link still in the dark
  // doesn't leave the room; the switch turns the lights on.
  {
    const { context, page, errors } = await open(size);
    await page.goto(`${BASE}/exhibit/dark.html`); await page.waitForTimeout(600);
    const reachOf = () => page.evaluate(() => parseFloat(getComputedStyle(document.getElementById('dark')).getPropertyValue('--r')));
    ok(await reachOf() === 0, `${k} dark room: it starts dark`);
    const point = async (x, y) => { if (size.touch) await page.touchscreen.tap(x, y); else await page.mouse.move(x, y, { steps: 3 }); await page.waitForTimeout(800); };
    await point(size.width / 2, size.height / 2);
    ok(await reachOf() > 250, `${k} dark room: a touch brings the light`);
    await shot(page, `${k}-dark-light`);
    // Put the About link in the middle of the screen, send the light to the top, then press the link once.
    const spot = await page.evaluate(() => { const a = document.querySelector('.ways a'); a.scrollIntoView({ block: 'center' }); const b = a.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; });
    await page.waitForTimeout(400);
    await page.evaluate(() => { const start = new PointerEvent('pointerdown', { clientX: innerWidth / 2, clientY: -900, pointerType: 'mouse', bubbles: true }); window.dispatchEvent(start); });
    await page.waitForTimeout(700);
    if (size.touch) await page.touchscreen.tap(spot.x, spot.y); else await page.evaluate(([x, y]) => {
      // a click that arrives without the mouse having moved there first (a mouse always lights its own way)
      const at = document.elementFromPoint(x, y);
      window.dispatchEvent(new PointerEvent('pointerdown', { clientX: x, clientY: y, pointerType: 'mouse', bubbles: true }));
      at.dispatchEvent(new MouseEvent('click', { clientX: x, clientY: y, detail: 1, bubbles: true, cancelable: true }));
    }, [spot.x, spot.y]);
    await page.waitForTimeout(800);
    ok(page.url().endsWith('dark.html'), `${k} dark room: a first press on a link in the dark doesn't leave the room`);
    await page.click('#lights'); await page.waitForTimeout(1000);
    ok(await page.evaluate(() => document.body.classList.contains('lit') && getComputedStyle(document.getElementById('dark')).opacity === '0'), `${k} dark room: the corner switch turns the lights on`);
    ok((await page.textContent('#lights')) === 'Lights off', `${k} dark room: the switch then offers "Lights off"`);
    await shot(page, `${k}-dark-lights-on`);
    await page.click('.ways a'); await page.waitForTimeout(800);
    ok(page.url() === `${BASE}/about.html`, `${k} dark room: with the lights on, About opens at the first press`);
    ok(errors.length === 0, `${k} dark room: no script errors (${errors.join('; ')})`);
    await context.close();
  }
}

/* ---------- Less motion: every room still opens and shows the name ---------- */
for (const room of ROOMS) {
  const { context, page, errors } = await open(SIZES[0], { reducedMotion: 'reduce' });
  await page.goto(`${BASE}/exhibit/${room}.html`); await page.waitForTimeout(700);
  ok((await page.evaluate(() => document.body.textContent)).includes(site.name), `less motion, ${room}: shows the name`);
  ok(await noSideScroll(page), `less motion, ${room}: nothing scrolls sideways`);
  ok(errors.length === 0, `less motion, ${room}: no script errors (${errors.join('; ')})`);
  await shot(page, `still-${room}`);
  await context.close();
}

await browser.close();
server.kill();
console.log(`${passed} checks passed, ${failed} failed.`);
process.exit(failed ? 1 : 0);
