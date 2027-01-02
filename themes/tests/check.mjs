// Checks the three themes (and the picker on Home that leads to them) in a test browser,
// at a phone's width and a computer's.
// Run from the repository folder:  node themes/tests/check.mjs [folder for screenshots]
// It serves the repository itself on 127.0.0.1 (nothing leaves this machine) and stops when done.
//
// What it checks:
//   1. The words in themes/content.js are still the words on Home (index.html).
//   2. Home's "Try a different look" has three pictures, and each leads to its theme.
//   3. Every theme: kept out of search engines, no script errors, nothing scrolling sideways,
//      Dan's name and opening, all three posts, all three projects, one "Regular site" link
//      that goes back to Home, no link to another theme or to the regular site's other pages,
//      and no About (the website has no About page since December 21, 2026).
//      When a project's picture needs a photo credit, every theme has it, with its links.
//   4. Each theme's own way of moving works (and the phone's Back button, where a theme has levels),
//      and a photo credit can be read there, with nothing on top of it.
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
const THEMES = ['loud', 'painting', 'dark'];
const NAMES = { loud: 'Loud', painting: 'Painting', dark: 'Dark room' };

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

// Can the photo credit be read? It's whole on the screen, and nothing lies on top of its links.
const creditReads = page => page.evaluate(() => {
  const line = document.querySelector('.credit');
  if (!line) return false;
  const b = line.getBoundingClientRect();
  if (b.width < 100 || b.left < 0 || b.right > innerWidth || b.top < 0 || b.bottom > innerHeight) return false;
  return [...line.querySelectorAll('a')].every(a => {
    const r = a.getClientRects()[0];
    return a.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
  });
});

const SIZES = [
  { key: 'phone', width: 360, height: 740, touch: true },
  { key: 'computer', width: 1280, height: 800, touch: false }
];

/* ---------- 1. The words are still Home's words ---------- */
let site, credits;     // credits: the photo credits the projects' pictures need, if any
{
  const { context, page } = await open(SIZES[1]);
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
      credits: [...document.querySelectorAll('main .small-print')].map(p => ({ words: t(p), links: [...p.querySelectorAll('a')].map(a => a.getAttribute('href')) })),
      posts: cards.filter(c => !c.classList.contains('has-shot')).map(c => ({
        tag: t(c.querySelector('.tag')), title: t(c.querySelector('h3')), opening: t(c.querySelector('.post-excerpt')),
        url: c.querySelector('h3 a').getAttribute('href'), read: t(c.querySelector('.read-link'))
      }))
    };
  });
  await page.addScriptTag({ url: BASE + '/themes/content.js' });
  site = await page.evaluate(() => window.SITE);
  ok(same(site.name, home.name), 'words: the name matches Home');
  ok(same(site.kicker, home.kicker), 'words: the line above the name matches Home');
  ok(same(site.intro.join(' '), home.intro), 'words: the opening sentences, joined, are Home\'s paragraph exactly');
  ok(same(site.shout.map(part => part.words).join(' '), home.intro), 'words: Loud\'s boxes, joined, are Home\'s paragraph exactly');
  ok(same(site.writingNote, home.writingNote), 'words: the line under "Writing" matches Home');
  ok(site.posts.length === 3 && home.posts.length === 3, 'words: three posts here and on Home');
  site.posts.forEach((p, i) => {
    const h = home.posts[i] || {};
    ok(same(p.tag, h.tag) && same(p.title, h.title) && p.url === h.url && same(p.opening, h.opening) && same(site.readLabel, h.read), `words: post ${i + 1} ("${p.title}") matches Home`);
  });
  ok(site.projects.length === 3 && home.projects.length === 3, 'words: three projects here and on Home');
  site.projects.forEach((p, i) => {
    const h = home.projects[i] || {};
    const there = u => (/^https?:/.test(u) ? u : '../' + u);     // the themes are one folder down from Home
    ok(same(p.label, h.label) && same(p.name, h.name) && same(p.line, h.line) && p.url === there(h.url) && same(p.open, h.open) && p.image === there(h.image), `words: project ${i + 1} ("${p.name}") matches Home`);
  });
  credits = site.projects.filter(p => p.credit).map(p => ({ words: p.credit.map(part => part.words || part).join(''), links: p.credit.filter(part => part.url).map(part => part.url) }));
  ok(JSON.stringify(credits) === JSON.stringify(home.credits), `words: the photo credit matches Home (${JSON.stringify(home.credits)})`);
  await context.close();
}

/* ---------- 2. Home's picker ---------- */
for (const size of SIZES) {
  const { context, page, errors } = await open(size);
  await page.goto(BASE + '/index.html');
  await page.locator('.themes').scrollIntoViewIfNeeded();
  await page.waitForTimeout(600);
  const tiles = await page.evaluate(() => [...document.querySelectorAll('.themes a.theme-tile')].map(a => {
    const img = a.querySelector('img'), box = a.getBoundingClientRect();
    return { href: a.getAttribute('href'), word: a.textContent.trim(), loaded: img.complete && img.naturalWidth > 0, top: Math.round(box.top), width: box.width };
  }));
  ok(tiles.map(t => t.href).join() === THEMES.map(t => `themes/${t}.html`).join(), `${size.key} Home: three themes to try, in order (${tiles.map(t => t.href).join(', ')})`);
  ok(tiles.map(t => t.word).join() === THEMES.map(t => NAMES[t]).join(), `${size.key} Home: they are named ${THEMES.map(t => NAMES[t]).join(', ')}`);
  ok(tiles.every(t => t.loaded), `${size.key} Home: each theme's picture loads`);
  ok(tiles.length === 3 && tiles.every(t => t.top === tiles[0].top && t.width >= 80), `${size.key} Home: the three sit side by side, so the page stays short`);
  ok(await noSideScroll(page), `${size.key} Home: nothing scrolls sideways`);
  ok(errors.length === 0, `${size.key} Home: no script errors (${errors.join('; ')})`);
  await shot(page, `${size.key}-0-home-picker`);
  // each picture leads to its theme, and the theme's corner link leads back
  for (const theme of THEMES) {
    await page.click(`.themes a[href="themes/${theme}.html"]`);
    await page.waitForLoadState('load'); await page.waitForTimeout(500);
    ok(page.url() === `${BASE}/themes/${theme}.html`, `${size.key} Home: the "${NAMES[theme]}" picture opens that theme`);
    await page.click('a.way-out');
    await page.waitForLoadState('load'); await page.waitForTimeout(400);
    ok(page.url() === `${BASE}/index.html`, `${size.key} ${theme}: "Regular site" in the corner goes back to Home`);
  }
  await context.close();
}

/* ---------- 3. Every theme holds the same things ---------- */
for (const size of SIZES) {
  for (const theme of THEMES) {
    const { context, page, errors } = await open(size);
    const answer = await page.goto(`${BASE}/themes/${theme}.html`);
    await page.waitForTimeout(700);
    const label = `${size.key} ${theme}`;
    ok(answer.status() === 200, `${label}: the page opens`);
    ok(await page.evaluate(() => !!document.querySelector('meta[name="robots"][content="noindex"]')), `${label}: asks search engines to list the regular page instead`);
    const found = await page.evaluate(() => ({
      words: document.body.textContent.replace(/\s+/g, ' '),
      links: [...document.querySelectorAll('a[href]')].map(a => a.href),
      credits: [...document.querySelectorAll('.credit')].map(p => ({ words: p.textContent, links: [...p.querySelectorAll('a')].map(a => a.getAttribute('href')) })),
      corner: [...document.querySelectorAll('a.way-out')].map(a => a.textContent.trim() + ' > ' + a.href)
    }));
    ok(found.words.includes(site.name), `${label}: shows the name`);
    site.intro.forEach((sentence, i) => ok(found.words.includes(sentence), `${label}: has sentence ${i + 1} of Dan's opening`));
    site.posts.forEach(p => {
      ok(found.words.includes(p.title), `${label}: has the post "${p.title}"`);
      ok(found.links.includes(p.url), `${label}: links to the post "${p.title}"`);
    });
    site.projects.forEach(p => {
      ok(found.words.toLowerCase().includes(p.name.toLowerCase()), `${label}: has the project "${p.name}"`);
      ok(found.links.includes(new URL(p.url, `${BASE}/themes/`).href), `${label}: links to the project "${p.name}"`);
    });
    ok(JSON.stringify(found.credits) === JSON.stringify(credits), `${label}: has the photo credit, with its links (${JSON.stringify(found.credits)})`);
    ok(!found.links.some(l => /\/(about|projects|writing)\.html/.test(l)), `${label}: no link to the regular Projects or Writing page, or to an About page`);
    ok(found.corner.length === 1 && found.corner[0] === `Regular site > ${BASE}/index.html`, `${label}: one "Regular site" link in the corner, to Home (${found.corner.join(' | ')})`);
    ok(!found.links.some(l => l.startsWith(`${BASE}/themes/`) && !l.startsWith(`${BASE}/themes/${theme}.html`)), `${label}: no link to another theme`);
    ok(await noSideScroll(page), `${label}: nothing scrolls sideways`);
    ok(errors.length === 0, `${label}: no script errors (${errors.join('; ')})`);
    await shot(page, `${size.key}-${theme}`);
    await context.close();
  }
}

/* ---------- 4. Each theme's own way of moving ---------- */
for (const size of SIZES) {
  const k = size.key;

  // Loud: pick a screen, and Back returns to the menu.
  {
    const { context, page, errors } = await open(size);
    await page.goto(`${BASE}/themes/loud.html`); await page.waitForTimeout(1000);
    await page.click('.item:nth-child(3)'); await page.waitForTimeout(1700);
    ok(await page.evaluate(() => document.getElementById('stage').dataset.at) === 'projects', `${k} loud: the third choice opens Projects`);
    if (credits.length) ok(await creditReads(page), `${k} loud: the photo credit under the projects can be read`);
    await shot(page, `${k}-loud-projects`);
    await page.goBack(); await page.waitForTimeout(1600);
    ok(await page.evaluate(() => document.getElementById('stage').dataset.at) === 'menu' && page.url().endsWith('loud.html'), `${k} loud: Back returns to the menu, still in the theme`);
    const choices = await page.evaluate(() => [...document.querySelectorAll('#s-menu .item span')].map(s => s.textContent.trim()));
    ok(choices.join(' | ') === 'Hello | Writing | Projects', `${k} loud: the menu has three choices, and no About (${choices.join(' | ')})`);
    await page.click('.item:nth-child(1)'); await page.waitForTimeout(2200);
    const boxes = await page.evaluate(() => {
      const hello = document.querySelector('#s-hello .head').getBoundingClientRect();
      const holder = document.querySelector('#s-hello .stack').getBoundingClientRect(); // cuts off whatever sticks out of it
      return [...document.querySelectorAll('.shout span')].map(s => {
        const r = s.getBoundingClientRect(), lines = document.createRange();
        lines.selectNodeContents(s);
        return { words: s.textContent, whole: r.left >= Math.max(0, holder.left) && r.right <= Math.min(innerWidth, holder.right) && r.top >= hello.top && r.bottom <= Math.min(innerHeight, holder.bottom), lines: lines.getClientRects().length };
      });
    });
    ok(boxes.length === site.shout.length && boxes.every(b => b.whole && b.lines === 1), `${k} loud: every box of the opening is whole, on one line and on the screen (${boxes.filter(b => !b.whole || b.lines !== 1).map(b => b.words).join(', ') || 'all'})`);
    await shot(page, `${k}-loud-hello`);
    await page.goto('about:blank'); await page.goto(`${BASE}/themes/loud.html#about`); await page.waitForTimeout(1000);
    ok(await page.evaluate(() => document.getElementById('stage').dataset.at) === 'menu', `${k} loud: an old address ending in #about opens the menu`);
    ok(errors.length === 0, `${k} loud: no script errors (${errors.join('; ')})`);
    await context.close();
  }

  // Painting: it goes sideways, by finger, trackpad, wheel, mouse, arrows and keys.
  {
    const { context, page, errors } = await open(size);
    await page.goto(`${BASE}/themes/painting.html`); await page.waitForTimeout(900);
    const at = () => page.evaluate(() => document.getElementById('scroll').scrollLeft);
    const home = async () => { await page.keyboard.press('Home'); await page.waitForTimeout(1200); };
    const slideOf = id => page.evaluate(i => new DOMMatrixReadOnly(getComputedStyle(document.getElementById(i)).transform).m41, id);
    const reach = await page.evaluate(() => { const s = document.getElementById('scroll'); return s.scrollWidth - s.clientWidth; });
    ok(reach > size.width * 3, `${k} painting: the painting is several screens wide (${reach} pixels to travel)`);
    ok(await page.evaluate(() => !!document.getElementById('moon') && !document.getElementById('sun')), `${k} painting: a moon in the sky, no red sun`);
    const chapters = await page.evaluate(() => [...document.querySelectorAll('.station.chapter h2')].map(h => h.textContent.trim()));
    ok(chapters.join(' | ') === 'Writing | Projects', `${k} painting: two chapters, Writing and Projects, and no About (${chapters.join(' | ')})`);

    if (size.touch) {
      // a finger put down, dragged sideways and lifted (real touch points, sent through the browser's own tools)
      const tools = await context.newCDPSession(page);
      const touch = (type, x, y) => tools.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
      await touch('touchStart', 300, 500);
      for (let x = 300; x >= 60; x -= 12) { await touch('touchMove', x, 500); await page.waitForTimeout(16); }
      await touch('touchEnd', 60, 500);
      await page.waitForTimeout(900);
      ok(await at() > 150, `${k} painting: a finger dragged sideways moves it (${Math.round(await at())} pixels for a drag of 240)`);
    } else {
      await page.mouse.move(640, 400);
      // When this check saves screenshots, the test browser draws at double sharpness and hands the page
      // half of each wheel amount (measured: six moves of 12 carried it 41 pixels, which is 6 x 6 x 1.15).
      // So the amounts are doubled then, to stand for the same travel of the fingers.
      const w = shots ? 2 : 1;
      // a trackpad sends many small moves: a few two-finger moves down, then a few sideways
      for (let i = 0; i < 6; i++) { await page.mouse.wheel(0, 12 * w); await page.waitForTimeout(16); }
      await page.waitForTimeout(500);
      const afterDown = await at();
      ok(afterDown > 55, `${k} painting: small trackpad moves down carry it sideways (${Math.round(afterDown)} pixels for 72 of travel)`);
      for (let i = 0; i < 6; i++) { await page.mouse.wheel(12 * w, 0); await page.waitForTimeout(16); }
      await page.waitForTimeout(500);
      const afterSide = await at();
      ok(afterSide - afterDown > 55, `${k} painting: small trackpad moves sideways carry it too (${Math.round(afterSide - afterDown)} pixels)`);
      await page.waitForTimeout(700);
      ok(Math.abs(await at() - afterSide) < 2, `${k} painting: it stays where it was left (nothing pulls it back)`);
      // one click of a mouse wheel
      await home();
      await page.mouse.wheel(0, 100 * w); await page.waitForTimeout(900);
      ok(await at() > 120, `${k} painting: one click of a mouse wheel moves it (${Math.round(await at())} pixels)`);
      // the arrow button and the arrow key each go one stop on
      await home();
      const stops = await page.evaluate(() => { const s = document.getElementById('scroll'); return [...document.querySelectorAll('.station')].map(el => Math.max(0, Math.round(el.offsetLeft + el.offsetWidth / 2 - s.clientWidth / 2))); });
      const next = stops.find(x => x > 12);
      await page.click('#on'); await page.waitForTimeout(1500);
      ok(Math.abs(await at() - next) < 3, `${k} painting: the arrow button goes one stop on`);
      await page.keyboard.press('ArrowRight'); await page.waitForTimeout(1500);
      ok(await at() > next + 100, `${k} painting: the right arrow key goes another stop on`);
      await page.keyboard.press('ArrowLeft'); await page.waitForTimeout(1500);
      ok(Math.abs(await at() - next) < 3, `${k} painting: the left arrow key comes back one stop`);
      // take hold of a link and pull: the painting moves, and the link is not opened
      await page.evaluate(() => { const s = document.getElementById('scroll'); const a = document.querySelector('.post h2 a'); const st = a.closest('.station'); s.scrollLeft = st.offsetLeft + st.offsetWidth / 2 - s.clientWidth / 2; });
      await page.waitForTimeout(900);
      const hold = await page.evaluate(() => { const b = document.querySelector('.post h2 a').getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; });
      const before = await at();
      await page.mouse.move(hold.x, hold.y); await page.mouse.down();
      await page.mouse.move(hold.x - 260, hold.y, { steps: 13 }); await page.waitForTimeout(150);
      await page.mouse.up(); await page.waitForTimeout(900);
      ok(await at() - before > 240, `${k} painting: taking hold and pulling moves it (${Math.round(await at() - before)} pixels)`);
      ok(page.url().endsWith('painting.html'), `${k} painting: letting go after a pull doesn't open the link under the mouse`);
    }
    ok(Math.abs(await slideOf('far')) < Math.abs(await slideOf('near')) && Math.abs(await slideOf('near')) > 50, `${k} painting: the far mountains move less than the near hills (depth)`);

    if (credits.length) {
      await page.evaluate(() => { const s = document.getElementById('scroll'); const st = document.querySelector('.credit').closest('.station'); s.scrollLeft = st.offsetLeft + st.offsetWidth / 2 - s.clientWidth / 2; }); await page.waitForTimeout(1200);
      ok(await creditReads(page), `${k} painting: the photo credit beside its project can be read`);
      await shot(page, `${k}-painting-credit`);
    }
    await page.evaluate(() => { const s = document.getElementById('scroll'); s.scrollLeft = s.scrollWidth; }); await page.waitForTimeout(1200);
    ok(await onScreen(page, '.last a'), `${k} painting: at the far end the way back to the regular site is on screen`);
    const ends = await page.evaluate(() => [...document.querySelectorAll('.last a')].map(a => a.textContent.trim() + ' > ' + a.getAttribute('href')));
    ok(ends.join(' | ') === 'The regular site > ../index.html', `${k} painting: it ends with the regular site only (${ends.join(' | ')})`);
    await shot(page, `${k}-painting-end`);
    await page.click('.last a'); await page.waitForLoadState('load'); await page.waitForTimeout(400);
    ok(page.url() === `${BASE}/index.html`, `${k} painting: a plain press on "The regular site" opens Home`);
    ok(errors.length === 0, `${k} painting: no script errors (${errors.join('; ')})`);
    await context.close();
  }

  // Dark room: the first touch brings the light; a tap on a link still in the dark
  // doesn't leave; the switch turns the lights on.
  {
    const { context, page, errors } = await open(size);
    await page.goto(`${BASE}/themes/dark.html`); await page.waitForTimeout(600);
    const reachOf = () => page.evaluate(() => parseFloat(getComputedStyle(document.getElementById('dark')).getPropertyValue('--r')));
    ok(await reachOf() === 0, `${k} dark room: it starts dark`);
    const point = async (x, y) => { if (size.touch) await page.touchscreen.tap(x, y); else await page.mouse.move(x, y, { steps: 3 }); await page.waitForTimeout(800); };
    await point(size.width / 2, size.height / 2);
    ok(await reachOf() > 250, `${k} dark room: a touch brings the light`);
    await shot(page, `${k}-dark-light`);
    // The shadow under a taped page leans away from the light: light above it, shadow falls down; light below, up.
    const lean = await page.evaluate(async () => {
      const sheet = document.querySelector('.page');
      sheet.scrollIntoView({ block: 'center' });
      await new Promise(r => setTimeout(r, 300));
      const b = sheet.getBoundingClientRect(), x = b.left + b.width / 2;
      const sy = () => parseFloat(sheet.style.getPropertyValue('--sy'));
      const send = y => window.dispatchEvent(new PointerEvent('pointerdown', { clientX: x, clientY: y, pointerType: 'mouse', bubbles: true }));
      send(b.top - 150); await new Promise(r => setTimeout(r, 700)); const above = sy();
      send(b.bottom + 150); await new Promise(r => setTimeout(r, 700)); const below = sy();
      return { above, below };
    });
    ok(lean.above > 0 && lean.below < 0, `${k} dark room: the shadow under a taped page leans away from the light (${lean.above}, ${lean.below})`);
    // Put the last link on the wall in the middle of the screen, send the light to the top, then press the link once.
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
    ok(page.url().endsWith('dark.html'), `${k} dark room: a first press on a link in the dark doesn't leave`);
    const ends = await page.evaluate(() => [...document.querySelectorAll('.ways a')].map(a => a.textContent.trim() + ' > ' + a.getAttribute('href')));
    ok(ends.join(' | ') === 'The regular site > ../index.html', `${k} dark room: the wall ends with the regular site only (${ends.join(' | ')})`);
    const signs = await page.evaluate(() => [...document.querySelectorAll('.sign .painted')].map(s => s.textContent.trim()));
    ok(signs.join(' | ') === 'Writing | Projects', `${k} dark room: the wall has two signs, Writing and Projects (${signs.join(' | ')})`);
    await page.click('#lights'); await page.waitForTimeout(1000);
    ok(await page.evaluate(() => document.body.classList.contains('lit') && getComputedStyle(document.getElementById('dark')).opacity === '0'), `${k} dark room: the corner switch turns the lights on`);
    ok((await page.textContent('#lights')) === 'Lights off', `${k} dark room: the switch then offers "Lights off"`);
    await shot(page, `${k}-dark-lights-on`);
    if (credits.length) {
      await page.evaluate(() => document.querySelector('.credit').scrollIntoView({ block: 'center' })); await page.waitForTimeout(500);
      ok(await creditReads(page), `${k} dark room: the photo credit under its project can be read`);
      await shot(page, `${k}-dark-credit`);
    }
    await page.click('.ways a'); await page.waitForTimeout(800);
    ok(page.url() === `${BASE}/index.html`, `${k} dark room: with the lights on, "The regular site" opens at the first press`);
    ok(errors.length === 0, `${k} dark room: no script errors (${errors.join('; ')})`);
    await context.close();
  }
}

/* ---------- Less motion: every theme still opens, shows the name, and can be moved through ---------- */
for (const theme of THEMES) {
  const { context, page, errors } = await open(SIZES[0], { reducedMotion: 'reduce' });
  await page.goto(`${BASE}/themes/${theme}.html`); await page.waitForTimeout(700);
  ok((await page.evaluate(() => document.body.textContent)).includes(site.name), `less motion, ${theme}: shows the name`);
  ok(await noSideScroll(page), `less motion, ${theme}: nothing scrolls sideways`);
  if (theme === 'painting') {
    ok(await page.evaluate(() => [...document.querySelectorAll('.station')].every(s => getComputedStyle(s).opacity === '1')), 'less motion, painting: every stop is shown at once, nothing fades in');
    await page.keyboard.press('ArrowRight'); await page.waitForTimeout(300);
    ok(await page.evaluate(() => document.getElementById('scroll').scrollLeft) > 100, 'less motion, painting: an arrow key still moves one stop, at once');
  }
  if (theme === 'dark') ok(await page.evaluate(() => document.querySelectorAll('#dust i').length === 0), 'less motion, dark room: no drifting dust');
  ok(errors.length === 0, `less motion, ${theme}: no script errors (${errors.join('; ')})`);
  await shot(page, `still-${theme}`);
  await context.close();
}

await browser.close();
server.kill();
console.log(`${passed} checks passed, ${failed} failed.`);
process.exit(failed ? 1 : 0);
