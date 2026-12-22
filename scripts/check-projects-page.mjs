// Checks the website's Projects page (projects.html) on phones 320 and 360 pixels wide, in Chromium,
// and Home (index.html): its three project cards, which are always the three latest and show the same
// lines, and the three phones in its opening picture. It also checks that a page showing My Buena
// Park's picture credits the photo in it. Run it from the repository folder after adding a project,
// changing any project's words, or changing the cards' spacing in style.css:
//   node scripts/check-projects-page.mjs
// Since December 21, 2026 the page never cuts a project's line (the "…" after 3 lines is only for
// posts' opening lines), so the check also counts the lines: each project's line must fit in 3 at
// both widths, which keeps the cards short. A line that runs to 4 fails here; nothing is lost on
// the page, but the words or the spacing need another look.
// Only Claude's sessions run it (it needs Playwright's Chromium); the publish workflow doesn't.
// It serves the repository on http://127.0.0.1:8795 (python3), so that port must be free. Line
// breaks match the real page only when the site's own fonts load from Google Fonts (it prints
// whether they did). Success ends with "... passed, 0 failed".
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
let playwright;
try {
  playwright = require('playwright');
} catch (error) {
  playwright = require('/opt/node-tools/node_modules/playwright'); // where Claude's cloud sessions keep it
}
const { chromium } = playwright;

// Newest first (Dan's rule, December 22, 2026; .claude/rules/website.md): a new app's name goes at
// the front of this list, and the older ones move back.
const ORDER = ['Assistant to the Project Manager', 'My Buena Park', 'Bearings', 'Shared Bible commentary', 'Video editor', 'Living in the Word', 'Idea board', 'Fewer spam calls', 'This website'];
// Home always shows the three latest (Dan, December 22, 2026), until he picks which three to recommend.
// Then this becomes his three names, the one in front first: const HOME = ['…', '…', '…'];
const HOME = ORDER.slice(0, 3);

const repository = fileURLToPath(new URL('../', import.meta.url));
const PORT = 8795;
const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: repository, stdio: 'ignore' });
await new Promise((resolve) => setTimeout(resolve, 800));

let passed = 0;
let failed = 0;
function check(what, ok, detail = '') {
  if (ok) passed += 1;
  else { failed += 1; console.log('FAIL:', what, detail); }
}

// Runs inside the page. For each card: its name, whether its line is cut off, how many lines
// the line takes (one box per line of text), and whether it has its small line and its link.
function readCards(selector) {
  return [...document.querySelectorAll(selector)].map((item) => {
    const line = item.querySelector('.post-excerpt');
    const range = document.createRange();
    if (line) range.selectNodeContents(line);
    const learned = [...item.querySelectorAll('.post-date')].find((p) => p.textContent.startsWith('What I set out to learn:'));
    return {
      name: item.querySelector('h2, h3').textContent.trim(),
      picture: item.querySelector('.shot img')?.getAttribute('src'),
      cut: !line || line.scrollHeight > line.clientHeight + 1,
      lines: line ? new Set([...range.getClientRects()].map((box) => Math.round(box.top))).size : 0,
      learned: Boolean(learned),
      link: Boolean(item.querySelector('a.read-link')),
    };
  });
}

// My Buena Park's picture shows a photo by someone else, and the photo's license (CC BY 2.0) asks for a
// credit with a link to the photo and to the license. A page has that line once while it shows the
// picture, and not at all when it doesn't.
const PICTURE = 'images/projects/my-buena-park.webp';
const CREDIT_LINKS = ['https://www.flickr.com/photos/elfidomx/5964341533', 'https://creativecommons.org/licenses/by/2.0/deed.en'];
async function checkCredit(page, where) {
  const found = await page.evaluate(([picture, links]) => ({
    pictures: document.querySelectorAll(`img[src="${picture}"]`).length,
    credits: [...document.querySelectorAll('.small-print')].filter((line) => links.every((link) => line.querySelector(`a[href="${link}"]`))).length,
  }), [PICTURE, CREDIT_LINKS]);
  check(`${where}: My Buena Park's photo is credited when its picture shows, and only then`, found.credits === (found.pictures ? 1 : 0), JSON.stringify(found));
}

const browser = await chromium.launch({
  proxy: process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY, bypass: '127.0.0.1,localhost' } : undefined,
});
for (const width of [320, 360]) {
  const context = await browser.newContext({ viewport: { width, height: 740 }, deviceScaleFactor: 2 });
  const page = await context.newPage();
  const problems = [];
  page.on('pageerror', (error) => problems.push(error.message));
  await page.goto(`http://127.0.0.1:${PORT}/projects.html`, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  console.log(`(${width} wide) the site's font loaded: ${await page.evaluate(() => document.fonts.check('17px "Inter"'))}`);

  const projects = await page.evaluate(readCards, '.post-list .post');
  check(`${width}: the projects are in order, newest first`, JSON.stringify(projects.map((p) => p.name)) === JSON.stringify(ORDER), JSON.stringify(projects.map((p) => p.name)));
  for (const project of projects) {
    check(`${width}: ${project.name}: its line shows whole`, !project.cut);
    check(`${width}: ${project.name}: its line fits in 3 lines`, project.lines >= 1 && project.lines <= 3, `(${project.lines} lines)`);
    check(`${width}: ${project.name}: it has a "What I set out to learn" line`, project.learned);
    check(`${width}: ${project.name}: it has its "Open" or "See" link`, project.link);
  }
  const notes = await page.locator('details.fold summary').allTextContents();
  check(`${width}: the "How I built it" notes follow the same order`, JSON.stringify(notes.map((n) => n.trim())) === JSON.stringify(ORDER), JSON.stringify(notes));
  await checkCredit(page, `${width}`);
  check(`${width}: nothing wider than the screen`, await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth));
  check(`${width}: no page errors`, problems.length === 0, problems.join('; '));

  // Home shows three projects in the same cards, with the same lines, and the same three on its phones
  await page.goto(`http://127.0.0.1:${PORT}/index.html`, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  const onHome = await page.evaluate(readCards, '.card-list:not(.posts) .card');
  check(`${width}: Home: its project cards are the three latest`, JSON.stringify(onHome.map((p) => p.name)) === JSON.stringify(HOME), JSON.stringify(onHome.map((p) => p.name)));
  const phones = await page.evaluate(() => [...document.querySelectorAll('.phones .phone')].map((phone) => {
    const picture = phone.querySelector('img');
    return { picture: picture.getAttribute('src'), loaded: picture.naturalWidth > 0, height: Number(getComputedStyle(phone).zIndex) || 0 };
  }));
  const [newest, second, third] = onHome.map((p) => p.picture);
  check(`${width}: Home: the phones show the same three, the newest in front`, phones.length === 3 && phones.every((p) => p.loaded) && phones[1].height > phones[0].height && phones[1].height > phones[2].height
    && JSON.stringify(phones.map((p) => p.picture)) === JSON.stringify([second, newest, third]), JSON.stringify(phones));
  for (const project of onHome) {
    check(`${width}: Home: ${project.name}: its line shows whole`, !project.cut);
    check(`${width}: Home: ${project.name}: its line fits in 3 lines`, project.lines >= 1 && project.lines <= 3, `(${project.lines} lines)`);
  }
  await checkCredit(page, `${width}: Home`);
  check(`${width}: Home: nothing wider than the screen`, await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth));
  await context.close();
}
await browser.close();
server.kill();
console.log(`${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
