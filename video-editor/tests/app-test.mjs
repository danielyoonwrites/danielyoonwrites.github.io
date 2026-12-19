// Checks for the video editor (build step 3: one clip with a look), in Chromium: a phone 360 pixels
// wide with touch, 180 wide (a phone with its zoom at 200%), and a computer 1280 wide.
// Written November 2, 2026. Run from the repository folder: node video-editor/tests/app-test.mjs
// It serves the repository on http://127.0.0.1:8768 (python3), so that port must be free, and makes
// made-up test videos with ffmpeg (tests/test-videos.mjs; never the owner's videos).
// Needs Playwright with Chromium and ffmpeg (both installed in Claude's cloud sessions).
// Screenshots go to a temporary folder, printed at the end. Success ends with "... passed, 0 failed".
//
// The test browser isn't the phone: it has no video chip (so it's slower), it makes AAC sound only
// with the add-on, and it can't share (sharing is stood in for below). The owner's phone checks the rest.
import { createRequire } from 'node:module';
import { copyFileSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import http from 'node:http';
import { fileURLToPath, pathToFileURL } from 'node:url';
import os from 'node:os';
import path from 'node:path';
import {
  VIDEOS, haveFfmpeg, makeTestVideos, makeChart, makeClock, frameColor, soundFacts, PATCHES, patchColor, probe,
  thumbnail, likeness, average, colorfulness, mp4Boxes, contrast, makeSoundTests, soundSamples, toneLevel, soundLevel,
  soundPeak, soundLag, frameGray, lettersBox,
} from './test-videos.mjs';

const require = createRequire(import.meta.url);
let playwright;
try {
  playwright = require('playwright');
} catch (error) {
  playwright = require('/opt/node-tools/node_modules/playwright');   // where Claude's cloud sessions keep it
}
const { chromium } = playwright;

const APP = 'http://127.0.0.1:8768/video-editor/';
const SHOTS = path.join(os.tmpdir(), 'video-editor-app-shots') + path.sep;
mkdirSync(SHOTS, { recursive: true });
const repository = fileURLToPath(new URL('../../', import.meta.url));

let passed = 0;
let failed = 0;
function check(what, ok, detail = '') {
  if (ok) passed += 1;
  else { failed += 1; console.log('FAIL:', what, detail); }
}

if (!haveFfmpeg()) {
  console.log('ffmpeg is needed to make the test videos.');
  process.exit(1);
}
const videos = makeTestVideos();
const chart = makeChart();
const clock = makeClock();
const soundTests = makeSoundTests();

// ---------- Serve the repository, like GitHub Pages does ----------
const webServer = spawn('python3', ['-m', 'http.server', '8768', '--bind', '127.0.0.1'], { cwd: repository, stdio: 'ignore' });
process.on('exit', () => webServer.kill());
const answers = () => new Promise((resolve) => {
  http.get(APP, (response) => { response.resume(); resolve(response.statusCode === 200); }).on('error', () => resolve(false));
});
let serving = false;
for (let i = 0; i < 50 && !serving; i += 1) {
  serving = await answers();
  if (!serving) await new Promise((resolve) => setTimeout(resolve, 100));
}
if (!serving) {
  console.log('The local web server did not start. Is port 8768 free? (fuser -k 8768/tcp frees it)');
  process.exit(1);
}

// ---------- Helpers ----------
const browser = await chromium.launch();

async function openPhone(options = {}) {
  const context = await browser.newContext({
    viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2,
    acceptDownloads: true, ...options,
  });
  const page = await context.newPage();
  page.problems = [];
  page.on('console', (message) => { if (message.type() === 'error') page.problems.push(message.text()); });
  page.on('pageerror', (error) => page.problems.push(error.message));
  return { context, page };
}
const visible = (page, id) => page.isVisible('#' + id);
const text = async (page, selector) => (await page.locator(selector).innerText()).replace(/\s+/g, ' ').trim();
async function choose(page, file) {
  await page.setInputFiles('#pick', file);
  await page.waitForSelector('#look-screen:not([hidden]), #start-problem:not([hidden])', { timeout: 30000 });
}
async function makeVideo(page) {
  await page.click('#make');
  await page.waitForSelector('#done-screen:not([hidden]), #look-problem:not([hidden])', { timeout: 240000 });
}
async function download(page, name) {
  const [file] = await Promise.all([page.waitForEvent('download'), page.click('#save')]);
  const where = VIDEOS + name;
  await file.saveAs(where);
  return { where, suggested: file.suggestedFilename() };
}
async function setSlider(page, id, value) {
  await page.fill('#' + id, String(value));
  await page.dispatchEvent('#' + id, 'input');
}
// The app's colors, read from the page itself (the list at the top of style.css), as '#rrggbb'
const appColors = (page) => page.evaluate(() => {
  const look = getComputedStyle(document.documentElement);
  const names = ['bg', 'surface', 'text', 'soft', 'line', 'edge', 'light', 'dark-text', 'dark-soft', 'go', 'go-text', 'accent',
    'yes', 'no', 'no-surface', 'no-text', 'focus'];
  return Object.fromEntries(names.map((name) => [name, look.getPropertyValue('--' + name).trim().toLowerCase()]));
});
// '#rrggbb' as the browser says it: 'rgb(r, g, b)'
const asRgb = (hex) => 'rgb(' + [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ') + ')';
const previewFilter = (page) => page.evaluate(() => document.getElementById('preview').style.filter);
const chosenFilter = (page) => page.evaluate(() => document.querySelector('#chips .chip[aria-checked="true"]').dataset.filter);
const screenShown = (page) => page.evaluate(() => [...document.querySelectorAll('.screen')].filter((s) => !s.hidden).map((s) => s.id).join(','));

// ---------- A. The start screen, and the dark colors ----------
{
  const { context, page } = await openPhone();
  await page.goto(APP);
  check('A1 the app opens on the start screen', (await screenShown(page)) === 'start-screen');
  check('A2 the title', (await text(page, '#start-title')) === 'Make a short video look its best');
  const button = await page.locator('#choose').boundingBox();
  check('A3 "Choose a video" is at least 48 by 48', button.width >= 48 && button.height >= 48, JSON.stringify(button));
  check('A4 nothing wider than the phone', await page.evaluate(() => document.documentElement.scrollWidth <= 360));
  // The colors come from the page itself (the list at the top of style.css), so these checks follow
  // whatever the app really shows (the finished dark look, December 7, 2026)
  const colors = await appColors(page);
  check('A5 every color in the list is a plain #rrggbb', Object.values(colors).every((c) => /^#[0-9a-f]{6}$/.test(c)), JSON.stringify(colors));
  check('A5 the page is dark: its own color, and near-black', await page.evaluate(() => getComputedStyle(document.body).backgroundColor) === asRgb(colors.bg) &&
    contrast(colors.bg, '#000000') < 1.25, colors.bg);
  check('A5b the phone\'s top bar is the page\'s color', await page.evaluate(() => document.querySelector('meta[name="theme-color"]').content.toLowerCase()) === colors.bg);
  for (const [what, a, b, least] of [
    ['words', 'text', 'bg', 4.5], ['small words', 'soft', 'bg', 4.5],
    ['words on the tiles (the looks, the speeds)', 'text', 'surface', 4.5], ['small words on the tiles', 'soft', 'surface', 4.5],
    ['words on the chosen tile and the open tab', 'dark-text', 'light', 4.5], ['the Korean word on the chosen look', 'dark-soft', 'light', 4.5],
    ['words on the green main button', 'go-text', 'go', 4.5], ['the green main button against the page', 'go', 'bg', 3],
    ['the small green label and the step numbers', 'accent', 'bg', 4.5],
    ['✓', 'yes', 'bg', 4.5], ['✗', 'no', 'bg', 4.5],
    ['problem words', 'no-text', 'no-surface', 4.5], ['button edges', 'edge', 'bg', 3], ['the text box\'s edge', 'edge', 'surface', 3],
    ['the focus ring', 'focus', 'bg', 3],
  ]) {
    check(`A6 ${what}: contrast at least ${least} to 1`, contrast(colors[a], colors[b]) >= least, contrast(colors[a], colors[b]).toFixed(2));
  }
  // The start screen of the finished look: a small label, one line, the green button, three steps
  check('A7 a small label over the title, in capitals', (await text(page, '#start-screen .label')).toLowerCase() === 'stays on this phone' &&
    await page.evaluate(() => getComputedStyle(document.querySelector('#start-screen .label')).textTransform === 'uppercase'));
  check('A8 "Choose a video" is the green main button', await page.evaluate(() => getComputedStyle(document.getElementById('choose')).backgroundColor) === asRgb(colors.go));
  const steps = await page.evaluate(() => [...document.querySelectorAll('#start-screen .steps li strong')].map((s) => s.textContent));
  check('A9 three steps under it: choose, edit, save or share', steps.join('|') === 'Choose a video|Edit it|Save or share', steps.join('|'));
  check('A9b the steps say what the app does today', await page.evaluate(() => document.querySelector('#start-screen .steps').textContent
    .includes('A filter, lighting, sound, a line of text, trim and speed.')));
  const chooseBox = await page.locator('#choose').boundingBox();
  check('A10 "Choose a video" shows without scrolling', chooseBox.y + chooseBox.height <= 740, JSON.stringify(chooseBox));
  // The picture of the looks on the start screen (December 19, 2026): six tiles, each with the app's own look
  const tiles = await page.evaluate(() => [...document.querySelectorAll('#start-screen .look-tile .scene')].map((scene) => getComputedStyle(scene).filter));
  check('A11 six look tiles, five with the app\'s own SVG looks', tiles.length === 6 && tiles[0] === 'none' &&
    ['milky', 'peach', 'glow', 'cafe', 'film'].every((id, i) => tiles[i + 1].includes('#look-' + id)), JSON.stringify(tiles));
  check('A12 the picture is hidden from screen readers', await page.evaluate(() => document.querySelector('#start-screen .look-strip').getAttribute('aria-hidden') === 'true'));
  await page.screenshot({ path: SHOTS + '1-start.png' });
  check('A no page errors', page.problems.length === 0, page.problems.join('\n'));
  await context.close();
}

// ---------- B. One video, a filter and the lighting, made and checked ----------
{
  const { context, page } = await openPhone();
  await page.goto(APP);
  await choose(page, videos.sideways);
  check('B1 choosing a video opens "The look"', (await screenShown(page)) === 'look-screen');
  check('B2 the video plays, without sound at first', await page.evaluate(() => {
    const preview = document.getElementById('preview');
    return Boolean(preview.src) && preview.muted && !preview.paused;
  }));
  check('B3 "Filter" is open first (the first tab)', (await page.getAttribute('#tab-filter', 'aria-selected')) === 'true' &&
    await visible(page, 'panel-filter') && !(await visible(page, 'panel-trim')));
  check('B3b with "Original" chosen', (await chosenFilter(page)) === 'none');
  await page.screenshot({ path: SHOTS + '2a-edit-opens-on-filter.png' });
  const looks = await page.locator('#chips .chip').evaluateAll((all) => all.map((c) => [c.querySelector('.en').textContent, c.querySelector('.ko').textContent, c.querySelector('.ko').lang]));
  check('B4 eight looks, each with its Korean word', JSON.stringify(looks) === JSON.stringify([
    ['Original', '원본', 'ko'], ['Milky', '우유빛', 'ko'], ['Peach', '복숭아', 'ko'], ['Soft glow', '뽀샤시', 'ko'],
    ['Café', '카페', 'ko'], ['Clear', '맑음', 'ko'], ['Film', '필름', 'ko'], ['Black and white', '흑백', 'ko']]), JSON.stringify(looks));
  check('B4b every Korean look\'s SVG filter is on the page', await page.evaluate(() =>
    FILTERS.filter((f) => f.css.startsWith('url(')).every((f) => document.querySelector(f.css.slice(4, -1)) instanceof SVGFilterElement)));
  const chips = await page.locator('#chips .chip').evaluateAll((all) => all.map((c) => c.getBoundingClientRect()));
  check('B5 every filter button is at least 48 tall', chips.every((r) => r.height >= 48));
  const make = await page.locator('#make').boundingBox();
  check('B6 "Make the video" is on the screen without scrolling', make.y + make.height <= 740 && make.height >= 48, JSON.stringify(make));

  await page.click('.chip[data-filter="bw"]');
  check('B7 "Black and white" shows on the playing video', (await previewFilter(page)) === 'grayscale(1)' && (await chosenFilter(page)) === 'bw');
  await page.focus('.chip[data-filter="bw"]');
  await page.keyboard.press('ArrowLeft');
  check('B8 the arrow key moves to the look before', (await chosenFilter(page)) === 'film' && (await previewFilter(page)) === 'url("#look-film")');
  await page.keyboard.press('ArrowRight');
  check('B9 and back', (await chosenFilter(page)) === 'bw');
  await page.screenshot({ path: SHOTS + '2-look-filter.png' });

  await page.click('#tab-light');
  check('B10 "Lighting" shows the sliders', await visible(page, 'panel-light') && !(await visible(page, 'panel-filter')));
  await setSlider(page, 'brightness', 20);
  check('B11 brightness +20', (await text(page, '#brightness-value')) === '+20' && (await previewFilter(page)) === 'grayscale(1) brightness(1.2)');
  await setSlider(page, 'contrast', -10);
  check('B12 contrast −10', (await text(page, '#contrast-value')) === '−10' && (await previewFilter(page)) === 'grayscale(1) brightness(1.2) contrast(0.9)');
  await page.click('#reset-light');
  check('B13 "Reset the lighting"', (await text(page, '#brightness-value')) === '0' && (await text(page, '#contrast-value')) === '0' && (await previewFilter(page)) === 'grayscale(1)');
  await setSlider(page, 'brightness', 20);
  const slider = await page.locator('#brightness').boundingBox();
  check('B14 the sliders are at least 48 tall', slider.height >= 48, JSON.stringify(slider));
  check('B15 nothing wider than the phone', await page.evaluate(() => document.documentElement.scrollWidth <= 360));
  await page.screenshot({ path: SHOTS + '3-look-lighting.png' });

  await page.click('#make');
  await page.waitForSelector('#making-screen:not([hidden])');
  check('B16 "Making the video" shows, with a progress bar', await visible(page, 'bar'));
  await page.waitForFunction(() => document.getElementById('bar').value >= 25, null, { timeout: 120000 }).catch(() => {});
  await page.screenshot({ path: SHOTS + '4-making.png' });
  await page.waitForSelector('#done-screen:not([hidden]), #look-problem:not([hidden])', { timeout: 240000 });
  check('B17 "Your video" shows', (await screenShown(page)) === 'done-screen', await text(page, '#look-problem').catch(() => ''));
  const ready = await text(page, '#ready-line');
  check('B18 it meets all three platforms\' upload rules', ready === '✓ Meets the upload rules for Instagram, TikTok and YouTube Shorts', ready);
  check('B19 "What was checked" starts closed when all is well', !(await page.evaluate(() => document.getElementById('ready-details').open)));
  // (textContent, since the fold-out is closed and closed words have no innerText)
  const lines = await page.locator('#ready-list li').evaluateAll((all) => all.map((li) => ({ yes: li.className === 'yes', words: li.textContent })));
  check('B20 ten checks, all ✓', lines.length === 10 && lines.every((l) => l.yes), JSON.stringify(lines));
  check('B21 the checks name the shape, size, speed and length',
    ['Tall (9 by 16)', '1080 × 1920 pixels', '30 frames a second', '0:08 long'].every((w) => lines.some((l) => l.words.includes(w))), JSON.stringify(lines));
  const tech = await page.evaluate(() => document.getElementById('tech-line').textContent);
  check('B22 the line for Claude', /^For Claude: avc1\.64[0-9a-f]{4}, [\d.]+ Mbps, aac 48000 Hz 2 ch \d+ kbps, color .+, edit lists \d+, details first yes\.$/.test(tech), tech);
  const plays = await page.evaluate(() => new Promise((resolve) => {
    const result = document.getElementById('result');
    if (result.readyState >= 1) resolve(result.duration);
    else result.addEventListener('loadedmetadata', () => resolve(result.duration), { once: true });
  }));
  check('B23 the new video plays, 8 seconds long', Math.abs(plays - 8) < 0.2, String(plays));
  check('B24 nothing wider than the phone', await page.evaluate(() => document.documentElement.scrollWidth <= 360));
  await page.screenshot({ path: SHOTS + '5-done.png' });
  await page.click('#ready-details summary');
  await page.locator('#ready-details').scrollIntoViewIfNeeded();
  await page.screenshot({ path: SHOTS + '6-done-what-was-checked.png' });

  const { where, suggested } = await download(page, 'app-sideways.mp4');
  check('B25 the saved file is called video-(date)-(time).mp4', /^video-\d{4}-\d{2}-\d{2}-\d{4}\.mp4$/.test(suggested), suggested);
  const info = probe(where);
  check('B26 H.264 (High), 1080 by 1920, no "turn it" note', info.video.codec_name === 'h264' && info.video.profile === 'High' &&
    info.video.width === 1080 && info.video.height === 1920 && !(info.video.side_data_list || []).some((d) => d.rotation), JSON.stringify(info.video));
  check('B27 a steady 30 frames a second', info.video.r_frame_rate === '30/1' && info.video.avg_frame_rate === '30/1', `${info.video.r_frame_rate} ${info.video.avg_frame_rate}`);
  const videoMbps = Number(info.video.bit_rate) / 1e6;
  check('B28 the picture\'s data rate is about 8 Mbps (Instagram allows 25)', videoMbps > 5 && videoMbps < 11, videoMbps.toFixed(2));
  check('B29 AAC sound, 48 kHz, stereo, about 128 kbps', info.audio && info.audio.codec_name === 'aac' && info.audio.profile === 'LC' &&
    info.audio.sample_rate === '48000' && info.audio.channels === 2 && Math.abs(Number(info.audio.bit_rate) - 128000) < 15000, JSON.stringify(info.audio));
  check('B30 8 seconds long', Math.abs(parseFloat(info.video.duration) - 8) < 0.1, info.video.duration);
  const boxes = mp4Boxes(where);
  check('B31 the file\'s details come before the picture data', boxes.order.indexOf('moov') < boxes.order.indexOf('mdat'), boxes.order.join(','));
  check('B32 the original\'s location stays behind', mp4Boxes(videos.sideways).location === true && boxes.location === false);
  check('B33 the new video is black and white', colorfulness(where, 1) <= 6 && colorfulness(videos.sideways, 1) > 100, `${colorfulness(where, 1)}`);
  const original = thumbnail(videos.sideways, 1);
  const made = thumbnail(where, 1);
  const turnedWrong = thumbnail(videos.sideways, 1, 'transpose=1,');
  check('B34 the new video is upright, like the original on screen', likeness(original, made) > 0.9 && likeness(turnedWrong, made) < 0.6,
    `${likeness(original, made).toFixed(2)} vs ${likeness(turnedWrong, made).toFixed(2)}`);
  check('B35 brightness +20 makes it brighter than the original', average(made) > average(original) + 8, `${average(made).toFixed(1)} vs ${average(original).toFixed(1)}`);

  // The phone's Back button: "Your video" → "The look" (the look is kept) → start
  await page.goBack();
  await page.waitForSelector('#look-screen:not([hidden])');
  check('B36 Back goes from "Your video" to "The look", with the look kept', (await chosenFilter(page)) === 'bw' && (await text(page, '#brightness-value')) === '+20');
  check('B37 the preview plays again on "The look"', await page.evaluate(() => !document.getElementById('preview').paused));
  await page.goBack();
  await page.waitForSelector('#start-screen:not([hidden])');
  check('B38 Back again goes to the start', (await screenShown(page)) === 'start-screen');
  check('B39 the preview stops playing off its screen', await page.evaluate(() => document.getElementById('preview').paused));
  check('B no page errors', page.problems.length === 0, page.problems.join('\n'));
  await context.close();
}

// ---------- C. Stop, and the phone's Back button while making ----------
{
  const { context, page } = await openPhone();
  await page.goto(APP);
  await choose(page, videos.tall);
  await page.click('#make');
  await page.waitForSelector('#making-screen:not([hidden])');
  await page.click('#stop');
  await page.waitForSelector('#look-screen:not([hidden])', { timeout: 30000 });
  check('C1 "Stop" goes back to "The look", saying so', (await text(page, '#look-problem')) === 'Stopped. Nothing was made.', await text(page, '#look-problem'));
  check('C2 the history is back on "The look"', await page.evaluate(() => history.state.screen === 'look'));
  await page.click('#make');
  await page.waitForSelector('#making-screen:not([hidden])');
  check('C3 making again hides the old note', !(await visible(page, 'look-problem')));
  await page.goBack();
  await page.waitForSelector('#look-screen:not([hidden])', { timeout: 30000 });
  await page.waitForSelector('#look-problem:not([hidden])', { timeout: 30000 });
  check('C4 the phone\'s Back button while making stops it too', (await text(page, '#look-problem')) === 'Stopped. Nothing was made.');
  await page.waitForTimeout(500);
  check('C5 it stays on "The look"', (await screenShown(page)) === 'look-screen');
  check('C no page errors', page.problems.length === 0, page.problems.join('\n'));
  await context.close();
}

// ---------- D. A silent video, a wide one, a video Chrome may not read, and "Start a new video" ----------
{
  const { context, page } = await openPhone();
  await page.goto(APP);
  await choose(page, videos.silent);
  await makeVideo(page);
  check('D1 a silent video is made', (await screenShown(page)) === 'done-screen', await text(page, '#look-problem').catch(() => ''));
  const silentLines = await page.locator('#ready-list li').evaluateAll((all) => all.map((li) => li.className + ' ' + li.textContent));
  check('D2 it says "No sound (your video had none)" with ✓', silentLines.some((l) => l.startsWith('yes') && l.includes('No sound (your video had none)')), JSON.stringify(silentLines));
  check('D3 it still meets the rules', (await text(page, '#ready-line')).startsWith('✓ Meets'));
  check('D4 its file has no sound track', !probe((await download(page, 'app-silent.mp4')).where).audio);

  await page.click('#new-video');
  await page.waitForSelector('#start-screen:not([hidden])');
  check('D5 "Start a new video" goes to the start', await page.evaluate(() => history.state.screen === 'start'));

  await choose(page, videos.wide);
  await makeVideo(page);
  const wideReady = await text(page, '#ready-line');
  check('D6 a wide video: fine for Instagram and TikTok, not a YouTube Short', wideReady.startsWith('Fine for Instagram and TikTok, but it\'s wide'), wideReady);
  check('D7 "What was checked" opens by itself', await page.evaluate(() => document.getElementById('ready-details').open));
  const wideLines = await page.locator('#ready-list li.no').allInnerTexts();
  check('D8 only the shape is marked', wideLines.length === 1 && wideLines[0].includes('Wide: YouTube will count it as a regular video'), JSON.stringify(wideLines));
  await page.locator('#ready-line').scrollIntoViewIfNeeded();
  await page.screenshot({ path: SHOTS + '7-done-wide.png' });

  await page.click('#new-video');
  await page.waitForSelector('#start-screen:not([hidden])');
  await page.setInputFiles('#pick', videos.hevc);
  await page.waitForSelector('#look-screen:not([hidden]), #start-problem:not([hidden])', { timeout: 30000 });
  if (await visible(page, 'start-problem')) {
    check('D9 an HEVC video Chrome can\'t read gets a plain message', (await text(page, '#start-problem')).startsWith('Chrome can\'t read this kind of picture: HEVC (H.265).'));
  } else {
    check('D9 an HEVC video Chrome can read opens "The look"', (await screenShown(page)) === 'look-screen');
  }
  check('D no page errors', page.problems.length === 0, page.problems.join('\n'));
  await context.close();
}

// ---------- E. The checks against the platforms' rules, one by one ----------
{
  const { context, page } = await openPhone();
  await page.goto(APP);
  const good = {
    container: 'MP4', videoCodec: 'avc', audioCodec: 'aac', sampleRate: 48000, channels: 2, width: 1080, height: 1920,
    fps: 30, duration: 60, bytes: 60e6, videoBitrate: 8e6, detailsFirst: true, location: false, originalHadSound: true,
  };
  const failing = (facts) => page.evaluate((f) => checkReady(f).filter((line) => !line.ok).map((line) => line.words), facts);
  check('E1 a good video passes every check', (await failing(good)).length === 0);
  const cases = [
    ['E2 over 3 minutes', { duration: 200 }, 'over 3 minutes'],
    ['E3 under 3 seconds', { duration: 2 }, 'under 3 seconds'],
    ['E4 wider than 1920', { width: 2000, height: 1000 }, '2000 × 1000 pixels'],
    ['E5 120 frames a second', { fps: 120 }, '120 frames a second'],
    ['E6 over 300 MB', { bytes: 400e6 }, '400.0 MB'],
    ['E7 over 25 Mbps', { videoBitrate: 30e6 }, '30.0 Mbps'],
    ['E8 a location left in', { location: true }, 'location is still saved'],
    ['E9 details at the end of the file', { detailsFirst: false }, 'details come last'],
    ['E10 44.1 kHz sound', { sampleRate: 44100 }, '44.1 kHz'],
    ['E11 sound lost', { audioCodec: null }, 'No sound, though your video had sound'],
    ['E12 not H.264', { videoCodec: 'vp9' }, 'H.264'],
  ];
  for (const [what, change, words] of cases) {
    const result = await failing({ ...good, ...change });
    check(`${what} is caught`, result.length >= 1 && result.some((w) => w.includes(words)), JSON.stringify(result));
  }
  check('E13 a square video passes, with a note', (await failing({ ...good, width: 1080, height: 1080 })).length === 0);
  check('E no page errors', page.problems.length === 0, page.problems.join('\n'));
  await context.close();
}

// ---------- F. Share, on a phone that can share (the test browser can't, so it's stood in for) ----------
{
  const { context, page } = await openPhone();
  await context.addInitScript(() => {
    navigator.canShare = (data) => Boolean(data && data.files && data.files.length);
    navigator.share = async (data) => {
      window.sharedFiles = data.files.map((file) => ({ name: file.name, type: file.type, size: file.size }));
    };
  });
  await page.goto(APP);
  await choose(page, videos.short);
  await makeVideo(page);
  check('F1 the Share button shows', await visible(page, 'share'));
  const save = await page.locator('#save').boundingBox();
  const share = await page.locator('#share').boundingBox();
  check('F2 Save and Share sit side by side, each at least 48 tall', Math.abs(save.y - share.y) < 2 && save.height >= 48 && share.height >= 48 && share.x > save.x,
    JSON.stringify({ save, share }));
  await page.click('#share');
  await page.waitForFunction(() => window.sharedFiles, null, { timeout: 5000 });
  const shared = await page.evaluate(() => window.sharedFiles);
  check('F3 Share sends one MP4 file', shared.length === 1 && /^video-\d{4}-\d{2}-\d{2}-\d{4}\.mp4$/.test(shared[0].name) && shared[0].type === 'video/mp4' && shared[0].size > 0,
    JSON.stringify(shared));
  await page.locator('#save').scrollIntoViewIfNeeded();
  await page.screenshot({ path: SHOTS + '8-save-and-share.png' });
  check('F no page errors', page.problems.length === 0, page.problems.join('\n'));
  await context.close();
}

// ---------- H. The Korean looks, in the saved file ----------
// Each look is made from the color chart; its patches must move the way the look says (lifted darks,
// warmer or cooler whites, and so on). For two looks, the playing video (the preview) is compared with
// the saved file too: what you see is what you get.
{
  const { context, page } = await openPhone();
  await page.goto(APP);
  await choose(page, chart);
  await page.click('#tab-filter');
  const original = Object.fromEntries(Object.entries(PATCHES).map(([name, patch]) => [name, patchColor(chart, patch)]));
  const spread = (c) => Math.max(...c) - Math.min(...c); // how colorful
  const light = (c) => (c[0] + c[1] + c[2]) / 3;
  const sizes = await page.evaluate(() => {
    const preview = document.getElementById('preview');
    return { box: preview.clientWidth / preview.clientHeight, picture: preview.videoWidth / preview.videoHeight };
  });
  check('H1 the playing video has no black bars inside it', Math.abs(sizes.box - sizes.picture) < 0.02, JSON.stringify(sizes));

  const expectations = {
    milky: (c) => c.black[0] - original.black[0] >= 25 && light(c.white) >= 228 && spread(c.skin) < spread(original.skin) - 8 && light(c.gray) > light(original.gray) + 10,
    peach: (c) => (c.skin[0] - c.skin[2]) > (original.skin[0] - original.skin[2]) + 4 && c.white[0] >= c.white[2] + 8,
    glow: (c) => light(c.gray) > light(original.gray) + 15 && c.black[0] - original.black[0] >= 10,
    cafe: (c) => c.white[0] - c.white[2] >= 15 && c.black[0] - original.black[0] >= 10 && spread(c.sky) < spread(original.sky),
    clear: (c) => c.white[2] - c.white[0] >= 8 && c.black[1] >= c.black[0] && c.black[2] >= c.black[0],
    film: (c) => c.black[0] - original.black[0] >= 10 && c.black[1] >= c.black[0] && light(c.white) < 245 && c.white[0] >= c.white[2] + 15,
  };
  for (const id of ['milky', 'peach', 'glow', 'cafe', 'clear', 'film']) {
    await page.click(`.chip[data-filter="${id}"]`);
    check(`H2 ${id}: the playing video shows it`, (await previewFilter(page)) === `url("#look-${id}")`);
    let previewColors = null;
    if (id === 'milky' || id === 'peach') {
      await page.waitForTimeout(300);
      const shot = VIDEOS + `preview-${id}.png`;
      await page.locator('#preview').screenshot({ path: shot });
      const box = await page.locator('#preview').evaluate((v) => v.clientWidth);
      previewColors = Object.fromEntries(['black', 'gray', 'white', 'skin', 'sky'].map((name) => [name, patchColor(shot, PATCHES[name], 0, box * 2)]));
    }
    if (id === 'glow') {
      const glow = await page.evaluate(() => ({ blur: Number(document.querySelector('[data-glow]').getAttribute('stdDeviation')), width: document.getElementById('preview').getBoundingClientRect().width }));
      check('H3 the glow is sized for the preview', Math.abs(glow.blur - 0.012 * glow.width) < 0.05, JSON.stringify(glow));
      await page.click('#make');
      await page.waitForSelector('#making-screen:not([hidden])');
      const during = await page.waitForFunction(() => Number(document.querySelector('[data-glow]').getAttribute('stdDeviation')) > 5, null, { timeout: 10000 })
        .then(() => page.evaluate(() => Number(document.querySelector('[data-glow]').getAttribute('stdDeviation')))).catch(() => -1);
      check('H4 the glow is sized for the full picture while the video is made', Math.abs(during - 0.012 * 540) < 0.05, String(during));
      await page.evaluate(() => window.dispatchEvent(new Event('resize')));
      const afterResize = await page.evaluate(() => Number(document.querySelector('[data-glow]').getAttribute('stdDeviation')));
      check('H4b a screen resize while making doesn\'t change the glow', Math.abs(afterResize - 0.012 * 540) < 0.05, String(afterResize));
      await page.waitForSelector('#done-screen:not([hidden]), #look-problem:not([hidden])', { timeout: 240000 });
    } else {
      await makeVideo(page);
    }
    check(`H5 ${id}: the video is made`, (await screenShown(page)) === 'done-screen', await text(page, '#look-problem').catch(() => ''));
    const { where } = await download(page, `look-${id}.mp4`);
    const made = Object.fromEntries(Object.entries(PATCHES).map(([name, patch]) => [name, patchColor(where, patch)]));
    check(`H6 ${id}: the saved file has the look`, expectations[id](made), JSON.stringify({ black: made.black, gray: made.gray, white: made.white, skin: made.skin, sky: made.sky }));
    if (previewColors) {
      const worst = Math.max(...Object.keys(previewColors).flatMap((name) => previewColors[name].map((v, i) => Math.abs(v - made[name][i]))));
      check(`H7 ${id}: the saved file looks like the preview (within 12 of 255)`, worst <= 12, `${worst} ` + JSON.stringify({ preview: previewColors, made }));
    }
    await page.goBack();
    await page.waitForSelector('#look-screen:not([hidden])');
  }
  const after = await page.evaluate(() => ({ blur: Number(document.querySelector('[data-glow]').getAttribute('stdDeviation')), width: document.getElementById('preview').getBoundingClientRect().width }));
  check('H8 back on "The look," the glow is sized for the preview again', Math.abs(after.blur - 0.012 * after.width) < 0.05, JSON.stringify(after));
  check('H no page errors', page.problems.length === 0, page.problems.join('\n'));
  await context.close();
}

// ---------- I. Trim and speed ----------
// The clock video brightens steadily, so a frame's color tells which moment it shows, and its 330 Hz
// tone tells the sound's speed: at 2× it's 660 Hz, at 0.5× 165 Hz (like a tape, Dan's choice "b").
{
  const { context, page } = await openPhone();
  await page.goto(APP);
  await choose(page, clock);
  const tabs = await page.locator('.tab').allInnerTexts();
  check('I1 six tabs, in the owner\'s order with Text before Trim: Filter, Lighting, Sound, Text, Trim, Speed', JSON.stringify(tabs) === JSON.stringify(['Filter', 'Lighting', 'Sound', 'Text', 'Trim', 'Speed']), JSON.stringify(tabs));
  await page.focus('#tab-filter');
  await page.keyboard.press('ArrowRight');
  const afterRight = await page.evaluate(() => document.activeElement.id);
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowLeft');
  const afterLeft = await page.evaluate(() => document.activeElement.id);
  check('I1b the arrow keys follow that order (Filter → Lighting; Filter ← goes round to Speed)',
    afterRight === 'tab-light' && afterLeft === 'tab-speed' && await visible(page, 'panel-speed'), `${afterRight}, ${afterLeft}`);
  await page.click('#tab-trim');
  check('I2 the whole clip at first', (await text(page, '#trim-length')) === 'Your clip: 8.0 seconds' &&
    (await text(page, '#trim-start-value')) === '0:00.0' && (await text(page, '#trim-end-value')) === '0:08.0');
  const startHere = await page.locator('#start-here').boundingBox();
  check('I2b "Start here" and "End here" are at least 48 tall', startHere.height >= 48, JSON.stringify(startHere));

  await page.evaluate(() => { const v = document.getElementById('preview'); v.pause(); v.currentTime = 2; });
  await page.waitForTimeout(300);
  await page.click('#start-here');
  check('I3 "Start here" sets the start to where the video is', (await text(page, '#trim-start-value')) === '0:02.0');
  await page.fill('#trim-end', '6');
  await page.dispatchEvent('#trim-end', 'input');
  check('I4 the End slider sets the end', (await text(page, '#trim-end-value')) === '0:06.0' && (await text(page, '#trim-length')) === 'Your clip: 4.0 seconds');
  await page.evaluate(() => { document.getElementById('preview').currentTime = 7; });
  await page.waitForTimeout(400);
  check('I5 on the Trim tab the video can go past the end (to pick a new one)', await page.evaluate(() => document.getElementById('preview').currentTime) > 6.5);
  await page.evaluate(() => { const v = document.getElementById('preview'); v.currentTime = 0.4; });
  await page.waitForTimeout(300);
  await page.click('#end-here');
  check('I5b "End here" never goes before the start', (await text(page, '#trim-end-value')) === '0:02.5', await text(page, '#trim-end-value'));
  await page.fill('#trim-end', '6');
  await page.dispatchEvent('#trim-end', 'input');

  await page.evaluate(() => { document.getElementById('preview').currentTime = 7; });
  await page.click('#tab-speed');
  await page.waitForTimeout(400);
  const inside = await page.evaluate(() => document.getElementById('preview').currentTime);
  check('I6 on the other tabs it plays only the trimmed part', inside >= 1.9 && inside <= 6, String(inside));
  const speeds = await page.locator('#speeds .chip').evaluateAll((all) => all.map((c) => c.querySelector('.en').textContent + ' ' + c.querySelector('.sub').textContent));
  check('I7 four speeds, 1× first chosen', JSON.stringify(speeds) === JSON.stringify(['0.5× half speed', '1× normal', '1.5× faster', '2× double speed']) &&
    await page.evaluate(() => document.querySelector('#speeds .chip[aria-checked="true"]').dataset.speed) === '1', JSON.stringify(speeds));
  await page.click('#speeds .chip[data-speed="2"]');
  const rate = await page.evaluate(() => { const v = document.getElementById('preview'); return [v.playbackRate, v.preservesPitch]; });
  check('I8 2× plays the preview at 2×, with the sound\'s pitch going up too', rate[0] === 2 && rate[1] === false, JSON.stringify(rate));
  check('I9 the lengths say so', (await text(page, '#speed-length')) === 'The new video: 2.0 seconds long' &&
    (await text(page, '#trim-length')) === 'Your clip: 4.0 seconds (2.0 seconds at 2×)', await text(page, '#trim-length'));
  await page.screenshot({ path: SHOTS + '11-speed.png' });
  await page.click('#tab-trim');
  await page.screenshot({ path: SHOTS + '12-trim.png' });

  await makeVideo(page);
  check('I10 trim 2 to 6 at 2× is made', (await screenShown(page)) === 'done-screen', await text(page, '#look-problem').catch(() => ''));
  const lengthLine = await page.locator('#ready-list li').evaluateAll((all) => all.map((li) => li.textContent).find((t) => t.includes('long')));
  check('I11 the upload check sees the new length (2 seconds is too short for Instagram)', lengthLine && lengthLine.includes('0:02 long: under 3 seconds'), lengthLine);
  let saved = (await download(page, 'trim-speed-2x.mp4')).where;
  let info = probe(saved);
  check('I12 2 seconds long, a steady 30 frames a second', Math.abs(parseFloat(info.video.duration) - 2) < 0.05 &&
    info.video.r_frame_rate === '30/1' && info.video.avg_frame_rate === '30/1', JSON.stringify(info.video));
  const near = (a, b) => Math.max(...a.map((v, i) => Math.abs(v - b[i]))) <= 8;
  check('I13 its first frame is the moment the trim starts (2.0 s)', near(frameColor(saved, 0), frameColor(clock, 2)), `${frameColor(saved, 0)} vs ${frameColor(clock, 2)}`);
  check('I14 one second in, it shows 4.0 s of the original (2×)', near(frameColor(saved, 1), frameColor(clock, 4)), `${frameColor(saved, 1)} vs ${frameColor(clock, 4)}`);
  let sound = soundFacts(saved);
  check('I15 the sound is 2 seconds, twice as high (660 Hz)', Math.abs(sound.seconds - 2) < 0.06 && Math.abs(sound.hertz - 660) < 15, JSON.stringify(sound));

  await page.goBack();
  await page.waitForSelector('#look-screen:not([hidden])');
  check('I16 back on Edit, the trim and speed are kept', (await text(page, '#trim-start-value')) === '0:02.0' && (await text(page, '#trim-end-value')) === '0:06.0' &&
    await page.evaluate(() => document.querySelector('#speeds .chip[aria-checked="true"]').dataset.speed) === '2');

  await page.click('#reset-trim');
  check('I17 "Reset the trim"', (await text(page, '#trim-length')) === 'Your clip: 8.0 seconds (4.0 seconds at 2×)', await text(page, '#trim-length'));
  await page.fill('#trim-end', '2');
  await page.dispatchEvent('#trim-end', 'input');
  await page.click('#tab-speed');
  await page.click('#speeds .chip[data-speed="0.5"]');
  await makeVideo(page);
  saved = (await download(page, 'trim-speed-half.mp4')).where;
  info = probe(saved);
  check('I18 0 to 2 at 0.5× is 4 seconds long', Math.abs(parseFloat(info.video.duration) - 4) < 0.05, info.video.duration);
  check('I19 two seconds in, it shows 1.0 s of the original (0.5×)', near(frameColor(saved, 2), frameColor(clock, 1)), `${frameColor(saved, 2)} vs ${frameColor(clock, 1)}`);
  sound = soundFacts(saved);
  check('I20 the sound is 4 seconds, half as high (165 Hz)', Math.abs(sound.seconds - 4) < 0.06 && Math.abs(sound.hertz - 165) < 8, JSON.stringify(sound));

  await page.goBack();
  await page.waitForSelector('#look-screen:not([hidden])');
  await page.click('#tab-trim');
  await page.click('#reset-trim');
  await page.click('#tab-speed');
  await page.click('#speeds .chip[data-speed="1.5"]');
  await makeVideo(page);
  info = probe((await download(page, 'speed-1-5.mp4')).where);
  check('I21 the whole 8 seconds at 1.5× is 5.3 seconds long', Math.abs(parseFloat(info.video.duration) - 8 / 1.5) < 0.06, info.video.duration);

  await page.click('#new-video');
  await page.waitForSelector('#start-screen:not([hidden])');
  await choose(page, videos.short);
  check('I22 a new video opens on "Filter" again', (await page.getAttribute('#tab-filter', 'aria-selected')) === 'true' && await visible(page, 'panel-filter'));
  await page.click('#tab-trim');
  check('I22b and starts with the whole clip at 1×', (await text(page, '#trim-length')) === 'Your clip: 3.0 seconds' &&
    await page.evaluate(() => document.querySelector('#speeds .chip[aria-checked="true"]').dataset.speed) === '1', await text(page, '#trim-length'));
  check('I no page errors', page.problems.length === 0, page.problems.join('\n'));
  await context.close();
}

// ---------- J. Better sound: three switches and the volume (Dan's choice "B") ----------
// The made-up "tones" sound has 50, 300, 1,000 and 3,500 Hz together, so each switch's effect shows on
// one tone; "quiet-loud" is silent for 1 second, quiet until 3.5 seconds, then loud (a 30 dB gap).
{
  const { context, page } = await openPhone();
  await page.goto(APP);
  await choose(page, soundTests.tones);
  const tabBoxes = await page.locator('.tab').evaluateAll((all) => all.map((t) => [t.textContent, Math.round(t.getBoundingClientRect().top)]));
  check('J1 six tabs in one row on the phone', tabBoxes.map((t) => t[0]).join() === 'Filter,Lighting,Sound,Text,Trim,Speed' &&
    tabBoxes.every((t) => t[1] === tabBoxes[0][1]), JSON.stringify(tabBoxes));
  await page.click('#tab-sound');
  const switches = await page.locator('#panel-sound .switch').evaluateAll((all) => all.map((b) => ({
    name: b.querySelector('.switch-name').textContent, role: b.getAttribute('role'), on: b.getAttribute('aria-checked'),
    height: b.getBoundingClientRect().height })));
  check('J2 three switches, all off, each at least 48 tall', switches.map((w) => w.name).join() === 'Cut rumble,Clearer voice,Even out the volume' &&
    switches.every((w) => w.role === 'switch' && w.on === 'false' && w.height >= 48), JSON.stringify(switches));
  check('J3 the volume starts at 100%, and the playing video\'s sound goes straight out', (await text(page, '#volume-value')) === '100%' &&
    await page.evaluate(() => liveSound === null));
  await page.click('#sound-rumble');
  check('J4 "Cut rumble" turns on', (await page.getAttribute('#sound-rumble', 'aria-checked')) === 'true');
  check('J5 the playing video\'s sound now goes through the steps (2 filters, the volume, the safety limit)',
    await page.evaluate(() => liveSound && liveSound.chain.steps.length === 5 && liveSound.audio.state === 'running'),
    await page.evaluate(() => liveSound && [liveSound.chain.steps.length, liveSound.audio.state].join()));
  await setSlider(page, 'volume', 150);
  await page.waitForTimeout(400);
  check('J6 the volume slider turns the playing video up (150%)', (await text(page, '#volume-value')) === '150%' &&
    await page.evaluate(() => Math.abs(liveSound.chain.volume.gain.value - 1.5) < 0.01), await page.evaluate(() => liveSound.chain.volume.gain.value));
  await setSlider(page, 'volume', 0);
  check('J7 at 0 it says "Off"', (await text(page, '#volume-value')) === 'Off');
  await page.click('#sound-voice');
  await page.click('#sound-even');
  await setSlider(page, 'volume', 120);
  check('J7b nothing wider than the phone', await page.evaluate(() => document.documentElement.scrollWidth <= 360));
  await page.screenshot({ path: SHOTS + '13-sound.png' });
  await page.click('#reset-sound');
  check('J8 "Reset the sound": all off, 100%, and the sound goes through unchanged', (await text(page, '#volume-value')) === '100%' &&
    (await page.locator('#panel-sound .switch[aria-checked="true"]').count()) === 0 && await page.evaluate(() => liveSound.chain.steps.length === 1));
  {
    // The switch's edge and its knob (off), and the green track and its dark knob (on), from the page's own colors
    const colors = await appColors(page);
    check('J8b the switches stand out (3 to 1): the edge, and the knob off and on', contrast(colors.edge, colors.bg) >= 3 && contrast(colors.soft, colors.bg) >= 3 &&
      contrast(colors.accent, colors.bg) >= 3 && contrast(colors['dark-text'], colors.accent) >= 3);
    // The switch changes color over a moment (0.15 seconds), so wait for it to settle before reading
    const trackLook = (id) => page.evaluate((which) => {
      const look = getComputedStyle(document.querySelector('#' + which + ' .switch-track'));
      return { fill: look.backgroundColor, edge: look.borderTopColor };
    }, id);
    await page.waitForTimeout(400);
    const off = await trackLook('sound-voice');
    await page.click('#sound-voice');
    await page.waitForTimeout(400);
    const on = await trackLook('sound-voice');
    await page.click('#sound-voice');
    await page.waitForTimeout(400);
    const track = { on: on.fill, off: off.fill, edge: off.edge };
    check('J8c a switch that\'s on is green; off, it\'s the page\'s color with a gray edge', track.on === asRgb(colors.accent) && track.off === asRgb(colors.bg) &&
      track.edge === asRgb(colors.edge), JSON.stringify(track));
  }

  // The steps themselves, measured in the page with test tones (the app's own buildSoundSteps)
  const measured = await page.evaluate(async () => {
    const RATE = 48000;
    const db = (x) => 20 * Math.log10(Math.max(x, 1e-9));
    async function run(sound, parts, seconds = 2) {
      const audio = new OfflineAudioContext({ numberOfChannels: 1, length: seconds * RATE, sampleRate: RATE });
      const buffer = new AudioBuffer({ length: seconds * RATE, numberOfChannels: 1, sampleRate: RATE });
      const d = buffer.getChannelData(0);
      for (const { hz, amp } of parts) for (let i = 0; i < d.length; i++) d[i] += amp * Math.sin((2 * Math.PI * hz * i) / RATE);
      const player = audio.createBufferSource();
      player.buffer = buffer;
      const steps = buildSoundSteps(audio, { ...SOUND_DEFAULTS, ...sound });
      player.connect(steps.input);
      steps.output.connect(audio.destination);
      player.start();
      return { input: d, output: (await audio.startRendering()).getChannelData(0) };
    }
    function tone(d, hz) { // the tone's level in the second half, in dB
      const a = d.length / 2;
      const k = 2 * Math.cos((2 * Math.PI * hz) / RATE);
      let s1 = 0; let s2 = 0;
      for (let i = a; i < d.length; i++) { const s0 = d[i] + k * s1 - s2; s2 = s1; s1 = s0; }
      return db((2 * Math.sqrt(Math.max(s1 * s1 + s2 * s2 - k * s1 * s2, 0))) / (d.length - a));
    }
    const peak = (d) => db(d.slice(d.length / 2).reduce((m, v) => Math.max(m, Math.abs(v)), 0));
    const mix = [50, 300, 1000, 3500].map((hz) => ({ hz, amp: 0.1 }));
    const out = {};
    const same = await run({}, mix);
    out.unchanged = same.output.reduce((m, v, i) => Math.max(m, Math.abs(v - same.input[i])), 0);
    const rumble = await run({ rumble: true }, mix);
    out.rumble = [50, 300, 1000].map((hz) => tone(rumble.output, hz) - tone(rumble.input, hz));
    const voice = await run({ voice: true }, mix);
    out.voice = [300, 1000, 3500].map((hz) => tone(voice.output, hz) - tone(voice.input, hz));
    const quiet = await run({ even: true }, [{ hz: 440, amp: 10 ** (-36 / 20) }]);
    const loud = await run({ even: true }, [{ hz: 440, amp: 10 ** (-6 / 20) }]);
    out.gap = tone(loud.output, 440) - tone(quiet.output, 440);
    const louder = await run({ volume: 200 }, [{ hz: 440, amp: 0.1 }]);
    out.louder = tone(louder.output, 440) - tone(louder.input, 440);
    const loudest = await run({ volume: 200 }, [{ hz: 440, amp: 10 ** (-1 / 20) }]);
    out.loudestPeak = peak(loudest.output);
    const half = await run({ volume: 50 }, [{ hz: 440, amp: 0.1 }]);
    out.half = tone(half.output, 440) - tone(half.input, 440);
    return out;
  });
  check('J9 with nothing changed, the sound comes out exactly as it went in', measured.unchanged < 1e-6, measured.unchanged);
  check('J10 Cut rumble: 50 Hz at least 15 dB quieter; 300 and 1,000 Hz within 0.5 dB', measured.rumble[0] <= -15 &&
    Math.abs(measured.rumble[1]) <= 0.5 && Math.abs(measured.rumble[2]) <= 0.5, JSON.stringify(measured.rumble));
  check('J11 Clearer voice: 300 Hz 2 to 4 dB quieter, 1,000 Hz within 1 dB, 3,500 Hz 3 to 5 dB louder', measured.voice[0] <= -2 && measured.voice[0] >= -4 &&
    Math.abs(measured.voice[1]) <= 1 && measured.voice[2] >= 3 && measured.voice[2] <= 5, JSON.stringify(measured.voice));
  check('J12 Even out: a 30 dB gap between quiet and loud becomes 20 dB or less', measured.gap <= 20 && measured.gap >= 8, measured.gap);
  check('J13 Volume 200% makes it twice as loud (+6 dB)', Math.abs(measured.louder - 6.02) <= 0.3, measured.louder);
  check('J14 and a loud sound at 200% never clips (its peak stays under -2 dB)', measured.loudestPeak <= -2, measured.loudestPeak);
  check('J15 Volume 50% is 6 dB quieter', Math.abs(measured.half + 6.02) <= 0.3, measured.half);

  // In the new video: Cut rumble and Clearer voice on the tones
  await page.click('#sound-rumble');
  await page.click('#sound-voice');
  await makeVideo(page);
  check('J16 made with Cut rumble and Clearer voice', (await screenShown(page)) === 'done-screen', await text(page, '#look-problem').catch(() => ''));
  const before = soundSamples(soundTests.tones);
  let after = soundSamples((await download(page, 'sound-rumble-voice.mp4')).where);
  const change = (hz) => toneLevel(after, hz, 1, 5) - toneLevel(before, hz, 1, 5);
  check('J17 in the new video, the 50 Hz rumble is at least 12 dB quieter', change(50) <= -12, change(50));
  check('J18 and next to 1,000 Hz, 3,500 Hz is louder (3 to 5 dB) and 300 Hz quieter (2 to 4 dB)',
    change(3500) - change(1000) >= 3 && change(3500) - change(1000) <= 5 && change(300) - change(1000) <= -2 && change(300) - change(1000) >= -4,
    [change(300), change(1000), change(3500)].map((v) => v.toFixed(2)).join());

  await page.goBack();
  await page.waitForSelector('#look-screen:not([hidden])');
  check('J19 back on Edit, the sound settings are kept', (await page.getAttribute('#sound-rumble', 'aria-checked')) === 'true' &&
    (await page.getAttribute('#sound-voice', 'aria-checked')) === 'true');
  await page.click('#reset-sound');
  await setSlider(page, 'volume', 50);
  await makeVideo(page);
  after = soundSamples((await download(page, 'sound-half.mp4')).where);
  const halfLevel = soundLevel(after, 1, 5) - soundLevel(before, 1, 5);
  check('J20 Volume 50%: the new video is 6 dB quieter (within 1 dB)', Math.abs(halfLevel + 6.02) <= 1, halfLevel);

  // Even out on "quiet-loud", and the sound stays in line with the picture
  await page.click('#new-video');
  await page.waitForSelector('#start-screen:not([hidden])');
  await choose(page, soundTests.quietLoud);
  await page.click('#tab-sound');
  check('J21 a new video starts with the sound unchanged', (await text(page, '#volume-value')) === '100%' &&
    (await page.locator('#panel-sound .switch[aria-checked="true"]').count()) === 0);
  await page.click('#sound-even');
  await makeVideo(page);
  const original = soundSamples(soundTests.quietLoud);
  after = soundSamples((await download(page, 'sound-even.mp4')).where);
  const gapBefore = soundLevel(original, 4, 5.8) - soundLevel(original, 1.5, 3.3);
  const gapAfter = soundLevel(after, 4, 5.8) - soundLevel(after, 1.5, 3.3);
  check('J22 Even out in the new video: the 30 dB gap becomes 20 dB or less', Math.abs(gapBefore - 30) <= 1 && gapAfter <= 20, `${gapBefore.toFixed(2)} → ${gapAfter.toFixed(2)}`);
  check('J23 and it never clips (its peak stays under -1 dB)', soundPeak(after) <= -1, soundPeak(after));

  // The steps hold the sound back 12 thousandths of a second here (two compressors); the app moves it back
  // in line. A hiss lines up with the original at only one point, so it shows any shift exactly.
  await page.click('#new-video');
  await page.waitForSelector('#start-screen:not([hidden])');
  await choose(page, soundTests.noise);
  await page.click('#tab-sound');
  await page.click('#sound-even');
  await makeVideo(page);
  after = soundSamples((await download(page, 'sound-even-noise.mp4')).where);
  const lag = soundLag(soundSamples(soundTests.noise), after, 1.5, 3.5);
  check('J24 the sound stays in line with the picture: not one sample early or late', lag === 0, `${lag} samples`);

  // A video without sound
  await page.click('#new-video');
  await page.waitForSelector('#start-screen:not([hidden])');
  await choose(page, videos.silent);
  await page.click('#tab-sound');
  check('J25 a video without sound: the Sound tab says so, with no switches', (await visible(page, 'no-sound')) && !(await visible(page, 'sound-controls')) &&
    (await text(page, '#no-sound')) === 'This video has no sound.');
  check('J no page errors', page.problems.length === 0, page.problems.join('\n'));
  await context.close();
}

// ---------- K. Text: one line on the video (Dan's choice "A", November 3, 2026) ----------
// The clock video is one plain gray (it brightens each second), so white letters are easy to find. The
// same drawing goes on the playing video (a see-through canvas over it) and on each frame of the new
// video: these checks compare where the letters land in both.
{
  const { context, page } = await openPhone();
  await page.goto(APP);
  await choose(page, clock);
  // Where the letters are on the text layer, as shares of its width and height (null if there are none):
  // a letter is bright and solid; the box behind it is dark and see-through
  const layerLetters = () => page.evaluate(() => {
    const layer = document.getElementById('text-layer');
    const { width, height } = layer;
    const data = layer.getContext('2d').getImageData(0, 0, width, height).data;
    let top = height;
    let bottom = -1;
    let left = width;
    let right = -1;
    let count = 0;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 4;
        if (data[i + 3] <= 200 || data[i] <= 150) continue;
        count += 1;
        top = Math.min(top, y);
        bottom = Math.max(bottom, y);
        left = Math.min(left, x);
        right = Math.max(right, x);
      }
    }
    return count ? { top: top / height, bottom: (bottom + 1) / height, left: left / width, right: (right + 1) / width, count } : null;
  });
  const showAt = async (seconds) => {
    await page.evaluate((at) => { const v = document.getElementById('preview'); v.pause(); v.currentTime = at; }, seconds);
    await page.waitForTimeout(300);
  };
  const savedLetters = (file, at) => lettersBox(frameGray(file, at), 180, 320);
  const near = (a, b, most = 0.03) => Boolean(a && b) && ['top', 'bottom', 'left', 'right'].every((k) => Math.abs(a[k] - b[k]) <= most);
  const chosenIn = (holder) => page.evaluate((h) => document.querySelector('#' + h + ' .chip[aria-checked="true"]').dataset.choice, holder);

  await page.click('#tab-text');
  await showAt(1);
  check('K1 the Text tab: an empty line, "Top" and "First 3 seconds" chosen, nothing on the video',
    await visible(page, 'panel-text') && (await page.inputValue('#text-words')) === '' &&
    (await chosenIn('text-places')) === 'top' && (await chosenIn('text-times')) === 'first' && (await layerLetters()) === null);
  const choices = await page.locator('#panel-text .chip').allTextContents();
  check('K1b its buttons: Top, Middle, Bottom; First 3 seconds, Whole video',
    JSON.stringify(choices) === JSON.stringify(['Top', 'Middle', 'Bottom', 'First 3 seconds', 'Whole video']), JSON.stringify(choices));
  const chipHeights = await page.locator('#panel-text .chip, #text-words').evaluateAll((all) => all.map((c) => c.getBoundingClientRect().height));
  check('K1c the line and every Text button are at least 48 tall', chipHeights.every((h) => h >= 48), JSON.stringify(chipHeights));

  await page.fill('#text-words', 'Hello from the video editor');
  await page.waitForTimeout(200);
  const atTop = await layerLetters();
  check('K2 the words show over the playing video, near the top (from 14% down)', Boolean(atTop) && atTop.top >= 0.14 && atTop.top < 0.22, JSON.stringify(atTop));
  const boxes = await page.evaluate(() => {
    const a = document.getElementById('text-layer').getBoundingClientRect();
    const b = document.getElementById('preview').getBoundingClientRect();
    return [a.left, a.top, a.width, a.height, b.left, b.top, b.width, b.height];
  });
  check('K3 the text layer sits exactly over the picture', Math.max(...[0, 1, 2, 3].map((i) => Math.abs(boxes[i] - boxes[i + 4]))) <= 1, JSON.stringify(boxes));
  check('K3b taps go through the text layer to the video', await page.evaluate(() => getComputedStyle(document.getElementById('text-layer')).pointerEvents === 'none'));

  await page.click('#text-places .chip[data-choice="middle"]');
  await page.waitForTimeout(150);
  const atMiddle = await layerLetters();
  check('K4 "Middle" puts it in the middle', Boolean(atMiddle) && Math.abs((atMiddle.top + atMiddle.bottom) / 2 - 0.5) < 0.03, JSON.stringify(atMiddle));
  await page.click('#text-places .chip[data-choice="bottom"]');
  await page.waitForTimeout(150);
  const atBottom = await layerLetters();
  check('K4b "Bottom" puts it low, but above 70% down (clear of the apps\' buttons)', Boolean(atBottom) && atBottom.bottom <= 0.70 && atBottom.bottom > 0.62, JSON.stringify(atBottom));
  await page.click('#text-places .chip[data-choice="top"]');

  await showAt(4);
  const late = await layerLetters();
  await showAt(2.5);
  const early = await layerLetters();
  check('K5 "First 3 seconds": on the playing video it shows at 2.5 seconds and is gone at 4', late === null && early !== null, JSON.stringify([early, late]));
  await showAt(1);
  const inPreview = await layerLetters();

  // Lighting −50 darkens the picture; the words should stay white
  await page.click('#tab-light');
  await setSlider(page, 'brightness', -50);
  await makeVideo(page);
  check('K6 a video with text is made', (await screenShown(page)) === 'done-screen', await text(page, '#look-problem').catch(() => ''));
  let saved = (await download(page, 'text-top.mp4')).where;
  const savedAt1 = savedLetters(saved, 1);
  check('K6b in the saved video, the words are where they showed while editing', near(savedAt1, inPreview), JSON.stringify({ savedAt1, inPreview }));
  check('K6c the words stay white (the lighting is only for the picture)', Boolean(savedAt1) && savedAt1.brightest >= 220, JSON.stringify(savedAt1));
  check('K6d and they\'re gone after 3 seconds', savedLetters(saved, 4) === null, JSON.stringify(savedLetters(saved, 4)));

  await page.goBack();
  await page.waitForSelector('#look-screen:not([hidden])');
  check('K7 back on Edit, the text is kept', (await page.inputValue('#text-words')) === 'Hello from the video editor');
  await page.click('#tab-text');
  await page.click('#text-times .chip[data-choice="whole"]');
  await makeVideo(page);
  saved = (await download(page, 'text-whole.mp4')).where;
  const savedAt7 = savedLetters(saved, 7);
  check('K8 "Whole video": the words are still there at 7 seconds, in the same place', near(savedAt7, savedAt1), JSON.stringify(savedAt7));

  await page.goBack();
  await page.waitForSelector('#look-screen:not([hidden])');
  await page.click('#tab-text');
  await page.click('#text-times .chip[data-choice="first"]');
  await page.click('#tab-speed');
  await page.click('#speeds .chip[data-speed="2"]');
  await makeVideo(page);
  saved = (await download(page, 'text-2x.mp4')).where;
  check('K9 at 2×, "First 3 seconds" means the new video\'s first 3 seconds', savedLetters(saved, 2.5) !== null && savedLetters(saved, 3.5) === null,
    JSON.stringify([savedLetters(saved, 2.5), savedLetters(saved, 3.5)]));

  await page.goBack();
  await page.waitForSelector('#look-screen:not([hidden])');
  await page.click('#tab-speed');
  await page.click('#speeds .chip[data-speed="1"]');
  await page.click('#tab-text');
  await showAt(1);
  await page.fill('#text-words', 'A much longer line of text that has to wrap onto more than one line on the video');
  await page.waitForTimeout(200);
  const long = await layerLetters();
  check('K10 a long line wraps, and stays clear of the sides', Boolean(long) && long.left >= 0.1 && long.right <= 0.9 && long.bottom - long.top > 0.1, JSON.stringify(long));
  const even = await page.evaluate(() => textLines('Three things I wish I knew at 20', 540, 960).map((line) => [line.words, line.wide]));
  const widths = even.map((line) => line[1]);
  check('K10b the lines break evenly, and "I" doesn\'t end a line', even.length === 2 && Math.min(...widths) >= 0.55 * Math.max(...widths) &&
    even.slice(0, -1).every((line) => !/(^|\s)\S$/u.test(line[0])), JSON.stringify(even));
  await page.fill('#text-words', '안녕하세요 반가워요');
  await page.waitForTimeout(200);
  check('K11 Korean words show too', (await layerLetters()) !== null);
  await page.click('#reset-text');
  await page.waitForTimeout(150);
  check('K12 "Remove the text" empties the line and the video', (await page.inputValue('#text-words')) === '' && (await layerLetters()) === null);
  check('K13 drawing the words ignores the look and the lighting, and puts them back after', await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 360;
    canvas.height = 640;
    const ctx = canvas.getContext('2d');
    ctx.filter = 'brightness(0.5)';
    drawText(ctx, 360, 640, { words: 'Hello', place: 'middle', time: 'whole' });
    const data = ctx.getImageData(0, 0, 360, 640).data;
    let brightest = 0;
    for (let i = 0; i < data.length; i += 4) brightest = Math.max(brightest, data[i]);
    return brightest === 255 && ctx.filter === 'brightness(0.5)';
  }));
  await page.fill('#text-words', 'Something');
  await page.setInputFiles('#pick', videos.short);
  await page.waitForFunction(() => document.getElementById('text-words').value === '');
  check('K14 a new video starts with no text', (await page.inputValue('#text-words')) === '' && (await chosenIn('text-places')) === 'top');

  // For Dan's screenshots: the color chart with a line at the top, while editing and in the saved video
  await choose(page, chart);
  await page.click('#tab-text');
  await page.fill('#text-words', 'Three things I wish I knew at 20');
  await showAt(0.5);
  await page.screenshot({ path: SHOTS + '14-text.png' });
  await makeVideo(page);
  saved = (await download(page, 'text-chart.mp4')).where;
  spawnSync('ffmpeg', ['-v', 'error', '-y', '-ss', '0.5', '-i', saved, '-frames:v', '1', SHOTS + '15-text-in-the-saved-video.png']);
  check('K no page errors', page.problems.length === 0, page.problems.join('\n'));
  await context.close();
}

// ---------- L. The owner's captions passcode (build step 7a; captions off for now) ----------
// Captions are off for now (CAPTIONS.on in app.js, Dan's "a," the evening of November 4, 2026,
// Pacific). L0 checks the real page: nothing shows, even with ?owner, and it talks to no server.
// The rest switch captions on inside this test browser only (app.js with "on: true," and the page's
// safety rule with the server's address, as they'd be), so the code kept ready stays checked.
// The captions server's own code (server/worker.js) answers inside the test browser, at its real
// address (so the page's safety rule is tested too), with a stand-in for Cloudflare's AI and a
// made-up passcode. The test page's own address is 127.0.0.1, so it's swapped for the website's
// on the way in, and back on the way out.
{
  const work = mkdtempSync(path.join(os.tmpdir(), 'video-editor-app-server-'));
  copyFileSync(path.join(repository, 'video-editor', 'server', 'worker.js'), path.join(work, 'worker.mjs'));
  const captionsServer = (await import(pathToFileURL(path.join(work, 'worker.mjs')).href)).default;
  const SERVER = 'https://video-editor-captions.danyoonsignup.workers.dev';
  const PASSCODE = 'made up words for checks';
  const server = { secret: PASSCODE, reachable: true, aiProblem: null, asked: [], aiCalls: [] };
  const env = () => ({
    CAPTIONS_PASSCODE: server.secret || undefined,
    AI: {
      async run(model, input) {
        server.aiCalls.push({ model, input });
        await new Promise((resolve) => setTimeout(resolve, 1000)); // the real AI takes a moment too
        if (server.aiProblem) throw new Error(server.aiProblem);
        return { text: '', segments: [], transcription_info: { duration: 1 } }; // what silence brings back
      },
    },
  });
  async function standInServer(route) {
    const request = route.request();
    if (!server.reachable) return route.abort('internetdisconnected');
    const headers = await request.allHeaders();
    headers.origin = 'https://danielyoonwrites.github.io';
    const body = ['GET', 'HEAD', 'OPTIONS'].includes(request.method()) ? undefined : request.postData();
    if (request.method() === 'POST') server.asked.push({ url: request.url(), headers: await request.allHeaders(), body });
    const response = await captionsServer.fetch(new Request(request.url(), { method: request.method(), headers, body }), env());
    const back = Object.fromEntries(response.headers);
    if (back['access-control-allow-origin']) back['access-control-allow-origin'] = 'http://127.0.0.1:8768';
    return route.fulfill({ status: response.status, headers: back, body: await response.text() });
  }
  const kept = (page) => page.evaluate(() => localStorage.getItem('video-editor-captions-passcode'));
  const result = async (page) => ({ words: await text(page, '#owner-result'), kind: await page.getAttribute('#owner-result', 'class') });
  async function saveAndCheck(page, passcode) {
    await page.fill('#owner-passcode', passcode);
    await page.click('#owner-save');
    await page.waitForSelector('#owner-result:not([hidden])', { timeout: 40000 });
  }
  async function checkAgain(page) {
    await page.click('#owner-check');
    await page.waitForSelector('#owner-result:not([hidden])', { timeout: 40000 });
  }
  // Captions switched on, in this test browser only: app.js with "on: true," and the page's safety
  // rule with the server's address. Either change fails loudly if the files no longer match.
  async function captionsOn(context) {
    await context.route('**/video-editor/app.js*', async (route) => {
      const response = await route.fetch();
      const words = await response.text();
      if (!words.includes('  on: false,')) throw new Error('app.js has no "on: false," to switch on');
      await route.fulfill({ response, body: words.replace('  on: false,', '  on: true, ') });
    });
    await context.route((url) => url.pathname === '/video-editor/', async (route) => {
      const response = await route.fetch();
      const words = await response.text();
      const rule = "img-src 'self' data: blob:; base-uri";
      if (!words.includes(rule)) throw new Error('index.html\'s safety rule has changed');
      await route.fulfill({ response, body: words.replace(rule, `img-src 'self' data: blob:; connect-src ${SERVER}; base-uri`) });
    });
  }

  // L0. The real page, with captions off: nothing about them, and no server
  {
    const { context, page } = await openPhone();
    await context.route(SERVER + '/**', standInServer);
    await page.goto(APP + '?owner');
    check('L0 captions off: even with ?owner, nothing about captions shows', !(await visible(page, 'owner')));
    await page.evaluate(() => localStorage.setItem('video-editor-captions-passcode', 'kept before'));
    await page.reload();
    check('L0 ...even on a phone that kept a passcode', !(await visible(page, 'owner')));
    const rule = await page.getAttribute('meta[http-equiv="Content-Security-Policy"]', 'content');
    check('L0 the page\'s safety rule lets it talk to no server', !/connect-src/.test(rule), rule);
    const reach = await page.evaluate((address) => fetch(address + '/').then(() => 'reached', () => 'blocked'), SERVER);
    check('L0 ...so even the captions server is out of reach', reach === 'blocked');
    check('L0 the app never talked to the captions server', server.asked.length === 0, String(server.asked.length));
    await page.screenshot({ path: SHOTS + '16a-captions-off-with-owner.png' });
    await context.close();
  }

  const { context, page } = await openPhone();
  await captionsOn(context);
  await context.route(SERVER + '/**', standInServer);
  await page.goto(APP);
  check('L1 captions on (in the test): without ?owner, nothing about captions shows', !(await visible(page, 'owner')));
  await page.evaluate(() => localStorage.setItem('video-editor-captions-passcode', 'kept before'));
  await page.reload();
  check('L1 ...even on a phone that keeps a passcode', !(await visible(page, 'owner')));
  check('L1 ...and the app never talks to the captions server', server.asked.length === 0, String(server.asked.length));
  await page.evaluate(() => localStorage.clear());

  await page.goto(APP + '?owner');
  check('L2 with ?owner, the start screen asks for the captions passcode', await visible(page, 'owner') && await visible(page, 'owner-passcode'));
  check('L2 its title', (await text(page, '#owner-title')) === 'Captions, just for you');
  check('L2 the passcode box hides what\'s typed, with no capitals or spelling help',
    await page.evaluate(() => {
      const box = document.getElementById('owner-passcode');
      return box.type === 'password' && box.autocapitalize === 'none' && box.spellcheck === false && box.autocomplete === 'off';
    }));
  const save = await page.locator('#owner-save').boundingBox();
  check('L2 "Save and check" is at least 48 by 48', save.width >= 48 && save.height >= 48, JSON.stringify(save));
  check('L2 nothing wider than the phone', await page.evaluate(() => document.documentElement.scrollWidth <= 360));
  check('L2 "Choose a video" still comes first', (await page.locator('#choose').boundingBox()).y < save.y);
  await page.screenshot({ path: SHOTS + '16-owner-passcode.png', fullPage: true });

  await page.click('#owner-save');
  check('L3 "Save and check" with nothing typed asks for the passcode, without asking the server',
    (await text(page, '#owner-result')) === 'Type your passcode first.' && server.asked.length === 0);

  await saveAndCheck(page, 'made up words for check');
  let said = await result(page);
  check('L4 a wrong passcode: "didn\'t work", in the ✗ color', said.words.startsWith('✗ That passcode didn\'t work') && said.kind === 'ready no', JSON.stringify(said));
  check('L4 ...it isn\'t kept on the phone', (await kept(page)) === null);
  check('L4 ...the box still has what was typed, to fix it', (await page.inputValue('#owner-passcode')) === 'made up words for check');
  check('L4 ...and the AI was never asked', server.aiCalls.length === 0);
  const sent = server.asked[0];
  check('L4 the passcode travels in the Authorization header',
    sent && sent.headers.authorization === 'Bearer ' + encodeURIComponent('made up words for check'), sent && sent.headers.authorization);
  check('L4 ...to /captions, in English, as plain text', sent && sent.url === SERVER + '/captions?language=en' && /^text\/plain/.test(sent.headers['content-type']));
  const wav = Buffer.from(sent ? sent.body : '', 'base64');
  check('L4 the sound is a WAV file: one channel, 16 bits, 16,000 samples a second, 1 second long',
    wav.toString('latin1', 0, 4) === 'RIFF' && wav.toString('latin1', 8, 12) === 'WAVE' && wav.readUInt16LE(20) === 1
    && wav.readUInt16LE(22) === 1 && wav.readUInt32LE(24) === 16000 && wav.readUInt16LE(34) === 16 && wav.readUInt32LE(40) === 32000
    && wav.length === 32044, `${wav.length} bytes`);
  check('L4 ...of silence (nothing of a video)', wav.subarray(44).every((byte) => byte === 0));
  const wavFile = path.join(work, 'silence.wav');
  writeFileSync(wavFile, wav);
  const read = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_name,sample_rate,channels:format=duration', '-of', 'json', wavFile], { encoding: 'utf8' });
  const facts = JSON.parse(read.stdout || '{}');
  check('L4 ...that ffmpeg reads as a WAV file', facts.streams && facts.streams[0].codec_name === 'pcm_s16le'
    && facts.streams[0].sample_rate === '16000' && facts.streams[0].channels === 1 && Number(facts.format.duration) === 1, read.stdout);
  await page.screenshot({ path: SHOTS + '17-owner-wrong-passcode.png', fullPage: true });

  await saveAndCheck(page, '  Made UP words   for Checks ');
  said = await result(page);
  check('L5 the right passcode (capitals and extra spaces don\'t matter): it works, in the ✓ color',
    /^✓ Your passcode works, and the captions AI answered in \d+\.\d seconds\.$/.test(said.words) && said.kind === 'ready yes', JSON.stringify(said));
  check('L5 ...it\'s kept on the phone, as typed', (await kept(page)) === 'Made UP words   for Checks', await kept(page));
  check('L5 ...the box is emptied, and "Your passcode is saved" shows',
    (await page.inputValue('#owner-passcode')) === '' && !(await visible(page, 'owner-new')) && await visible(page, 'owner-saved'));
  check('L5 ...the AI was asked once: Whisper, in English, with the same silence',
    server.aiCalls.length === 1 && server.aiCalls[0].model === '@cf/openai/whisper-large-v3-turbo'
    && server.aiCalls[0].input.language === 'en' && server.aiCalls[0].input.audio === sent.body);
  check('L5 the "For Claude" line says what came back',
    /^For Claude: 200 · \d+\.\d s · 0 words in 1 s of sound · video-editor-captions\.danyoonsignup\.workers\.dev$/.test(await text(page, '#owner-tech')),
    await text(page, '#owner-tech'));
  check('L5 nothing wider than the phone', await page.evaluate(() => document.documentElement.scrollWidth <= 360));
  await page.screenshot({ path: SHOTS + '18-owner-passcode-works.png', fullPage: true });

  await page.reload();
  check('L6 opened again: "Your passcode is saved on this phone"', await visible(page, 'owner-saved') && !(await visible(page, 'owner-passcode')));
  await checkAgain(page);
  check('L6 "Check it again" works with the kept passcode', (await result(page)).words.startsWith('✓ Your passcode works, and the captions AI answered'));

  server.aiProblem = '3036: You have used up your daily free allocation of 10,000 neurons.';
  await checkAgain(page);
  said = await result(page);
  check('L7 today\'s free captions used up: it says when they come back (in the phone\'s own time)',
    /^✓ Your passcode works\. Today's free captions are used up; they come back at \d{1,2}:00\s?[AP]M\.$/.test(said.words), said.words);
  server.aiProblem = '5007: No such model';
  await checkAgain(page);
  check('L7 the AI fails: "didn\'t answer," with a screenshot for Claude',
    (await result(page)).words === '✓ Your passcode works, but the captions AI didn\'t answer. Send Claude a screenshot of this.');
  check('L7 ...and the "For Claude" line has its number', (await text(page, '#owner-tech')).includes('502 · ai-failed 5007'), await text(page, '#owner-tech'));
  server.aiProblem = '3040: Capacity temporarily exceeded, please try again.';
  await checkAgain(page);
  check('L7 Cloudflare\'s AI is busy: "try again in a minute"', (await result(page)).words.includes('AI is busy'));
  server.aiProblem = null;
  check('L7 the passcode stays kept through all of that', (await kept(page)) === 'Made UP words   for Checks');

  server.secret = '';
  await checkAgain(page);
  check('L8 the server without its passcode secret: "isn\'t set up yet"',
    (await result(page)).words === '✗ Your captions server isn\'t set up yet: add the passcode in Cloudflare, as the secret CAPTIONS_PASSCODE.');
  server.secret = PASSCODE;
  server.reachable = false;
  await checkAgain(page);
  check('L8 the server can\'t be reached: "Couldn\'t reach your captions server"', (await result(page)).words.startsWith('✗ Couldn\'t reach your captions server'));
  check('L8 ...and the "For Claude" line says so', (await text(page, '#owner-tech')).startsWith('For Claude: not reached'));
  server.reachable = true;
  check('L8 the passcode stays kept when the server isn\'t ready', (await kept(page)) === 'Made UP words   for Checks');

  server.secret = 'a new passcode in cloudflare';
  await checkAgain(page);
  check('L9 the kept passcode stops working: "didn\'t work," it\'s forgotten, and the box shows again',
    (await result(page)).words.startsWith('✗ That passcode didn\'t work') && (await kept(page)) === null && await visible(page, 'owner-passcode'));
  server.secret = PASSCODE;
  await saveAndCheck(page, PASSCODE);
  await page.click('#owner-forget');
  check('L10 "Forget the passcode": it\'s gone from the phone, and the box shows again',
    (await kept(page)) === null && (await text(page, '#owner-result')) === 'The passcode is gone from this phone.' && await visible(page, 'owner-passcode'));
  check('L10 the screen never changed (the Back button isn\'t touched)', (await screenShown(page)) === 'start-screen');

  const blocked = await page.evaluate(() => fetch('https://example.com/').then(() => 'reached', () => 'blocked'));
  check('L11 the page\'s safety rule still blocks any other server', blocked === 'blocked');
  const unexpected = page.problems.filter((problem) => !/Failed to load resource|Content Security Policy|example\.com/.test(problem));
  check('L no page errors (besides the server\'s refusals, which Chrome notes)', unexpected.length === 0, unexpected.join('\n'));
  await context.close();

  // L12. A phone at 200% zoom (captions switched on in the test)
  {
    const { context: zoomed, page: small } = await openPhone({ viewport: { width: 180, height: 370 } });
    await captionsOn(zoomed);
    await small.goto(APP + '?owner');
    check('L12 at 200% zoom, the passcode box fits the width', await small.evaluate(() => document.documentElement.scrollWidth <= 180));
    const save = await small.locator('#owner-save').boundingBox();
    check('L12 ...and "Save and check" stays on the screen', save.x >= 0 && save.x + save.width <= 180, JSON.stringify(save));
    await zoomed.close();
  }
}

// ---------- M. The tabs: buttons of one size, in a row that slides left and right ----------
// Dan's request, the morning of November 5, 2026, Pacific: the tabs looked unevenly spaced and
// cramped, so they're now bordered buttons, all the same width, in a row that slides sideways.
async function tabFacts(page) {
  return page.evaluate(() => {
    const row = document.querySelector('.tabs');
    const box = row.getBoundingClientRect();
    const tabs = [...row.querySelectorAll('.tab')].map((tab) => {
      const b = tab.getBoundingClientRect();
      const look = getComputedStyle(tab);
      return {
        id: tab.id, left: b.left - box.left, right: box.right - b.right, width: b.width, height: b.height,
        fits: tab.scrollWidth <= tab.clientWidth, border: parseFloat(look.borderTopWidth), edge: look.borderTopColor,
        fill: look.backgroundColor, words: look.color, open: tab.getAttribute('aria-selected') === 'true',
      };
    });
    return { tabs, scrollLeft: row.scrollLeft, slides: row.scrollWidth > row.clientWidth, page: document.documentElement.scrollWidth };
  });
}
async function checkTabs(page, label, width) {
  const facts = await tabFacts(page);
  const widths = facts.tabs.map((t) => t.width);
  check(`M ${label}: all six tabs the same width`, facts.tabs.length === 6 && Math.max(...widths) - Math.min(...widths) < 0.5, JSON.stringify(widths));
  check(`M ${label}: each at least 48 tall, and every word fits inside its tab`, facts.tabs.every((t) => t.height >= 48 && t.fits), JSON.stringify(facts.tabs.map((t) => [t.height, t.fits])));
  check(`M ${label}: the page itself never gets wider than the screen`, facts.page <= width, String(facts.page));
  return facts;
}
{
  const { context, page } = await openPhone();
  await page.goto(APP);
  await choose(page, clock);
  let facts = await checkTabs(page, '360 wide', 360);
  const colors = await appColors(page);
  check('M1 they look like buttons: a border all around (gray, or light on the open one)',
    facts.tabs.every((t) => t.border >= 2 && (t.open || t.edge === asRgb(colors.edge))),
    JSON.stringify(facts.tabs.map((t) => [t.border, t.edge])));
  const open = facts.tabs.filter((t) => t.open);
  check('M2 the open tab, Filter, is filled light with dark words, like the chosen look',
    open.length === 1 && open[0].id === 'tab-filter' && open[0].fill === asRgb(colors.light) && open[0].words === asRgb(colors['dark-text']), JSON.stringify(open));
  // The finished look's rule (December 7, 2026): light means "chosen", green means "go"
  const rule = await page.evaluate(() => {
    const fill = (selector) => getComputedStyle(document.querySelector(selector)).backgroundColor;
    return { chosen: fill('#chips .chip[aria-checked="true"]'), other: fill('#chips .chip:not([aria-checked="true"])'), make: fill('#make'), save: fill('#save'),
      quiet: fill('#reset-light') };
  });
  check('M2b light means "chosen": the chosen look is filled light, the others are dark tiles', rule.chosen === asRgb(colors.light) && rule.other === asRgb(colors.surface), JSON.stringify(rule));
  check('M2c green means "go": "Make the video" and "Save to phone" are green; a quiet button isn\'t filled', rule.make === asRgb(colors.go) && rule.save === asRgb(colors.go) &&
    rule.quiet === 'rgba(0, 0, 0, 0)', JSON.stringify(rule));
  check('M2 ...and the others aren\'t filled', facts.tabs.filter((t) => !t.open).every((t) => t.fill === 'rgba(0, 0, 0, 0)'));
  check('M3 the row slides left and right', facts.slides);
  const cut = facts.tabs.filter((t) => t.right < 0 && t.width + t.right >= 20);
  check('M4 one tab is partly showing at the right edge, so there are clearly more', cut.length === 1 && facts.tabs.findIndex((t) => t === cut[0]) === 3,
    JSON.stringify(facts.tabs.map((t) => Math.round(t.right))));
  await page.screenshot({ path: SHOTS + '19-tabs.png' });

  await page.focus('#tab-filter');
  await page.keyboard.press('ArrowLeft'); // Filter ← goes round to Speed, the last tab
  facts = await tabFacts(page);
  const speed = facts.tabs.find((t) => t.id === 'tab-speed');
  check('M5 choosing Speed slides the row to show it whole, with room at the edge', speed.open && speed.right >= 15 && speed.left >= 0, JSON.stringify(speed));
  await page.screenshot({ path: SHOTS + '20-tabs-speed-chosen.png' });
  await page.evaluate(() => { document.querySelector('.tabs').scrollLeft = 0; });
  facts = await tabFacts(page);
  check('M6 sliding the row by hand doesn\'t change the open tab', facts.scrollLeft === 0 && facts.tabs.find((t) => t.open).id === 'tab-speed');
  await page.click('#tab-trim');
  facts = await tabFacts(page);
  const trim = facts.tabs.find((t) => t.id === 'tab-trim');
  check('M7 tapping a tab that\'s partly hidden opens it and shows it whole', trim.open && trim.right >= 15 && trim.left >= 0, JSON.stringify(trim));
  await page.click('#look-back');
  await page.waitForSelector('#start-screen:not([hidden])');
  await choose(page, videos.short);
  facts = await tabFacts(page);
  check('M8 a new video opens on Filter, with the row back at the start', facts.tabs[0].open && facts.scrollLeft === 0, String(facts.scrollLeft));
  check('M no page errors', page.problems.length === 0, page.problems.join('\n'));
  await context.close();
}
{
  const { context, page } = await openPhone({ viewport: { width: 180, height: 370 } });
  await page.goto(APP);
  await choose(page, clock);
  await checkTabs(page, 'at 200% zoom (180 wide)', 180);
  await page.focus('#tab-filter');
  await page.keyboard.press('ArrowLeft');
  const speed = (await tabFacts(page)).tabs.find((t) => t.id === 'tab-speed');
  check('M9 at 200% zoom, Speed can still be shown whole', speed.open && speed.right >= 15 && speed.left >= 0, JSON.stringify(speed));
  await context.close();
}
{
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  await page.goto(APP);
  await page.setInputFiles('#pick', clock);
  await page.waitForSelector('#look-screen:not([hidden])');
  await checkTabs(page, 'on a computer', 1280);
  await context.close();
}

// ---------- G. A phone with its zoom at 200% (180 wide), and a computer (1280 wide) ----------
{
  const { context, page } = await openPhone({ viewport: { width: 180, height: 370 } });
  await page.goto(APP);
  check('G1 at 200% zoom, nothing wider than the screen', await page.evaluate(() => document.documentElement.scrollWidth <= 180));
  await choose(page, videos.short);
  check('G2 at 200% zoom, the look screen fits the width', await page.evaluate(() => document.documentElement.scrollWidth <= 180));
  const make = await page.locator('#make').boundingBox();
  check('G3 at 200% zoom, "Make the video" stays on the screen', make.x >= 0 && make.x + make.width <= 180 && make.y + make.height <= 370, JSON.stringify(make));
  await page.screenshot({ path: SHOTS + '9-zoom-200.png' });
  // The Text tab at 200% zoom: Top, Middle and Bottom drop to more rows instead of being cut off
  await page.click('#tab-text');
  const places = await page.evaluate(() => [...document.querySelectorAll('#text-places .chip')].map((chip) => {
    const box = chip.getBoundingClientRect();
    return { left: box.left, right: box.right, fits: chip.scrollWidth <= chip.clientWidth };
  }));
  check('G3b at 200% zoom, Top, Middle and Bottom are whole and inside the screen', places.length === 3 && places.every((p) => p.left >= 0 && p.right <= 180 && p.fits) &&
    await page.evaluate(() => document.documentElement.scrollWidth <= 180), JSON.stringify(places));
  await page.click('#tab-speed');
  check('G3c at 200% zoom, the Speed tab fits the width', await page.evaluate(() => document.documentElement.scrollWidth <= 180));
  const bar = await page.evaluate(() => {
    const box = (id) => { const b = document.getElementById(id).getBoundingClientRect(); return { top: b.top, bottom: b.bottom, right: b.right, height: b.height }; };
    return { back: box('look-back'), title: box('look-title') };
  });
  check('G3d at 200% zoom, "← Back" and "Edit" sit on one line in the top bar', bar.back.height <= 56 && bar.title.height <= 30 && bar.title.right <= 180, JSON.stringify(bar));
  check('G no page errors (200% zoom)', page.problems.length === 0, page.problems.join('\n'));
  await context.close();
}
{
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  const problems = [];
  page.on('console', (message) => { if (message.type() === 'error') problems.push(message.text()); });
  page.on('pageerror', (error) => problems.push(error.message));
  await page.goto(APP);
  await page.keyboard.press('Tab');
  check('G4 the keyboard reaches "Choose a video"', await page.evaluate(() => document.activeElement.id === 'choose'));
  await page.setInputFiles('#pick', videos.short);
  await page.waitForSelector('#look-screen:not([hidden])');
  const panel = await page.locator('#panel-filter').boundingBox();
  check('G5 on a computer the controls sit in a readable column', panel.width <= 600, JSON.stringify(panel));
  check('G6 nothing wider than the window', await page.evaluate(() => document.documentElement.scrollWidth <= 1280));
  const makeButton = await page.locator('#make').boundingBox();
  check('G7 on a computer "Make the video" sits in the middle', Math.abs(makeButton.x + makeButton.width / 2 - 640) < 2, JSON.stringify(makeButton));
  check('G8 a screen\'s title shows no focus ring', await page.evaluate(() => getComputedStyle(document.getElementById('look-title')).outlineStyle === 'none'));
  await page.screenshot({ path: SHOTS + '10-computer.png' });
  check('G no page errors (computer)', problems.length === 0, problems.join('\n'));
  await context.close();
}

// ---------- N. The looks, where the browser can't paint them (Safari) ----------
// Safari leaves the SVG looks off a playing video and has no filters on a canvas, so there the app draws
// the looks itself (looks.js). The test browser is Chrome's, so Safari is stood in for: the page is told
// the browser is Apple's (navigator.vendor), which is what switches app.js over. That checks the app's
// own drawing, in every step, but not Safari itself: only Safari can show that (PROGRESS.md).
{
  // On the owner's phone (Chrome) nothing changes: the browser paints the looks, as sections B and H check
  const { context, page } = await openPhone();
  await page.goto(APP);
  await choose(page, chart);
  await page.click('.chip[data-filter="milky"]');
  const usual = await page.evaluate(() => ({
    there: Boolean(window.OwnLooks), own: OWN_LOOKS, layerHidden: document.getElementById('look-layer').hidden,
    marked: document.querySelector('.stage').classList.contains('own-looks'), place: getComputedStyle(document.getElementById('preview')).objectPosition,
  }));
  check('N1 in Chrome the browser still paints the looks itself', usual.there && !usual.own && usual.layerHidden && !usual.marked &&
    (await previewFilter(page)) === 'url("#look-milky")', JSON.stringify(usual));

  // Color by color: each look drawn by Chrome (the SVG filter on a canvas, as in the saved video) and by
  // looks.js, on a picture of strong colors, a gray ramp and soft shapes, with and without the lighting
  const compared = await page.evaluate(() => {
    const width = 270;
    const height = 480;
    const picture = document.createElement('canvas');
    picture.width = width;
    picture.height = height;
    const p = picture.getContext('2d');
    const sky = p.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, '#31508c'); sky.addColorStop(0.55, '#f2c6a0'); sky.addColorStop(1, '#1d2b24');
    p.fillStyle = sky;
    p.fillRect(0, 0, width, height);
    const colors = ['#ff0000', '#00ff00', '#0000ff', '#ffff00', '#ff00ff', '#00ffff', '#000000', '#ffffff', '#804020', '#f2c6a0', '#2b4a7a', '#7fbf3f'];
    colors.forEach((color, i) => { p.fillStyle = color; p.fillRect((i * width) / colors.length, 40, width / colors.length + 1, 50); });
    const ramp = p.createLinearGradient(0, 0, width, 0);
    ramp.addColorStop(0, '#000000'); ramp.addColorStop(1, '#ffffff');
    p.fillStyle = ramp;
    p.fillRect(0, 100, width, 40);
    p.fillStyle = '#fff6d8';
    p.beginPath(); p.arc(width / 2, 260, 46, 0, 7); p.fill();
    setGlowFor(width);
    const own = document.createElement('canvas');
    const painter = OwnLooks.make(own);
    const results = {};
    for (const filter of FILTERS) {
      let worst = 0;
      let sum = 0;
      let count = 0;
      for (const [brightness, contrast] of [[0, 0], [30, -20], [-25, 40]]) {
        const parts = [filter.css];
        if (brightness) parts.push('brightness(' + (1 + brightness / 100) + ')');
        if (contrast) parts.push('contrast(' + (1 + contrast / 100) + ')');
        const chrome = document.createElement('canvas');
        chrome.width = width;
        chrome.height = height;
        const c = chrome.getContext('2d', { willReadFrequently: true });
        c.filter = parts.filter(Boolean).join(' ') || 'none';
        c.drawImage(picture, 0, 0);
        painter.draw(picture, width, height, { filter: filter.id, css: filter.css, brightness, contrast });
        const copy = document.createElement('canvas');
        copy.width = width;
        copy.height = height;
        const o = copy.getContext('2d', { willReadFrequently: true });
        o.drawImage(own, 0, 0);
        const a = c.getImageData(0, 0, width, height).data;
        const b = o.getImageData(0, 0, width, height).data;
        for (let i = 0; i < a.length; i += 4) {
          for (let k = 0; k < 3; k += 1) {
            const apart = Math.abs(a[i + k] - b[i + k]);
            worst = Math.max(worst, apart);
            sum += apart;
            count += 1;
          }
        }
      }
      results[filter.id] = { worst, mean: Math.round((sum / count) * 100) / 100 };
    }
    fitGlowToPreview();
    return results;
  });
  for (const [id, apart] of Object.entries(compared)) {
    check(`N2 ${id}: the app's own drawing matches Chrome's, color by color (within 8 of 255, 2.5 on average)`, apart.worst <= 8 && apart.mean <= 2.5, JSON.stringify(apart));
  }
  const stranger = await page.evaluate(() => {
    const svg = document.querySelector('svg.looks');
    const filter = document.createElementNS('http://www.w3.org/2000/svg', 'filter');
    filter.id = 'look-test-stranger';
    filter.append(document.createElementNS('http://www.w3.org/2000/svg', 'feTurbulence'));
    svg.append(filter);
    try { OwnLooks.planFor({ css: 'url(#look-test-stranger)', brightness: 0, contrast: 0 }); return 'drew it'; } catch (error) { return error.message; } finally { filter.remove(); }
  });
  check('N3 a look with a step the app can\'t draw says so, rather than drawing it wrong', /isn't one this app can draw/.test(stranger), stranger);
  check('N no page errors (Chrome)', page.problems.length === 0, page.problems.join('\n'));
  await context.close();
}
{
  // Safari, stood in for
  const { context, page } = await openPhone();
  await context.addInitScript(() => { Object.defineProperty(Navigator.prototype, 'vendor', { get: () => 'Apple Computer, Inc.' }); });
  await page.goto(APP);
  await choose(page, chart);
  const spread = (c) => Math.max(...c) - Math.min(...c);
  const light = (c) => (c[0] + c[1] + c[2]) / 3;
  const original = Object.fromEntries(Object.entries(PATCHES).map(([name, patch]) => [name, patchColor(chart, patch)]));
  const names = ['black', 'gray', 'white', 'skin', 'sky'];
  const playing = async (name) => {
    await page.waitForTimeout(400);
    const shot = VIDEOS + `own-preview-${name}.png`;
    await page.locator('#preview').screenshot({ path: shot });
    const box = await page.locator('#preview').evaluate((v) => v.clientWidth);
    return Object.fromEntries(names.map((patch) => [patch, patchColor(shot, PATCHES[patch], 0, box * 2)]));
  };
  const farthest = (a, b) => Math.max(...names.flatMap((name) => a[name].map((v, i) => Math.abs(v - b[name][i]))));

  await page.click('.chip[data-filter="milky"]');
  const set = await page.evaluate(() => {
    const preview = document.getElementById('preview').getBoundingClientRect();
    const layer = document.getElementById('look-layer').getBoundingClientRect();
    return {
      own: OWN_LOOKS, layerHidden: document.getElementById('look-layer').hidden, marked: document.querySelector('.stage').classList.contains('own-looks'),
      place: getComputedStyle(document.getElementById('preview')).objectPosition, controls: document.getElementById('preview').controls,
      apart: Math.max(Math.abs(preview.left - layer.left), Math.abs(preview.top - layer.top), Math.abs(preview.width - layer.width), Math.abs(preview.height - layer.height)),
    };
  });
  check('N4 in Safari the app draws the looks itself: no browser filter on the video', set.own && !set.layerHidden && set.marked && (await previewFilter(page)) === 'none', JSON.stringify(set));
  check('N5 its picture sits exactly where the video is, the video\'s own picture is out of sight and its buttons stay', set.apart < 0.6 && /-9999px/.test(set.place) && set.controls, JSON.stringify(set));

  const before = await playing('original-first');
  await page.click('.chip[data-filter="none"]');
  const plain = await playing('none');
  check('N6 Original shows the video as it is', farthest(plain, original) <= 12, JSON.stringify({ plain, original }));

  // The owner's report, December 7, 2026: Black and white, then Milky, and the picture stayed black and white
  await page.click('.chip[data-filter="bw"]');
  const gray = await playing('bw');
  check('N7 Black and white shows', names.every((name) => spread(gray[name]) <= 6) && Math.abs(light(gray.gray) - light(original.gray)) < 14, JSON.stringify(gray));
  await page.click('.chip[data-filter="milky"]');
  const milky = await playing('milky');
  check('N8 then Milky: the picture turns to Milky, in color', milky.black[0] - original.black[0] >= 25 && light(milky.white) >= 228 &&
    spread(milky.skin) > 12 && spread(milky.skin) < spread(original.skin) - 8, JSON.stringify(milky));
  check('N8b and it is the same Milky as before Black and white', farthest(milky, before) <= 3, JSON.stringify({ milky, before }));

  // The saved video has the look too, the same as the playing one and the same as Chrome's (section H's file)
  for (const id of ['milky', 'glow']) {
    await page.click(`.chip[data-filter="${id}"]`);
    const shown = await playing(id + '-before-making');
    await makeVideo(page);
    check(`N9 ${id}: the video is made`, (await screenShown(page)) === 'done-screen', await text(page, '#look-problem').catch(() => ''));
    const { where } = await download(page, `own-look-${id}.mp4`);
    const made = Object.fromEntries(names.map((name) => [name, patchColor(where, PATCHES[name])]));
    const chromes = Object.fromEntries(names.map((name) => [name, patchColor(VIDEOS + `look-${id}.mp4`, PATCHES[name])]));
    check(`N10 ${id}: the saved file looks like the playing video (within 12 of 255)`, farthest(shown, made) <= 12, JSON.stringify({ shown, made }));
    check(`N11 ${id}: the saved file looks like the one Chrome's way makes (within 6 of 255)`, farthest(made, chromes) <= 6, JSON.stringify({ made, chromes }));
    await page.goBack();
    await page.waitForSelector('#look-screen:not([hidden])');
  }

  // The lighting and the text go on as before
  await page.click('.chip[data-filter="none"]');
  await page.click('#tab-light');
  await setSlider(page, 'brightness', 30);
  const brighter = await playing('brighter');
  check('N12 the lighting shows on the playing video', light(brighter.gray) > light(original.gray) + 20, JSON.stringify({ brighter: brighter.gray, original: original.gray }));
  await page.click('#reset-light');
  await page.click('#tab-text');
  await page.fill('#text-words', 'Hello there');
  await page.waitForTimeout(300);
  const layers = await page.evaluate(() => {
    const at = (id) => document.getElementById(id).getBoundingClientRect();
    const layer = document.getElementById('text-layer');
    const inked = [...layer.getContext('2d').getImageData(0, 0, layer.width, layer.height).data].some((v, i) => i % 4 === 3 && v > 0);
    return {
      order: [...document.querySelector('.stage').children].map((e) => e.id).join(','), inked,
      apart: Math.max(Math.abs(at('text-layer').left - at('preview').left), Math.abs(at('text-layer').width - at('preview').width)),
    };
  });
  check('N13 the text is drawn over the video, and the app\'s picture is under it', layers.order === 'look-layer,preview,text-layer' && layers.inked && layers.apart < 0.6, JSON.stringify(layers));
  await page.screenshot({ path: SHOTS + '11-safari-stand-in.png' });
  check('N no page errors (Safari, stood in for)', page.problems.length === 0, page.problems.join('\n'));
  await context.close();
}

await browser.close();
webServer.kill();
console.log(`Screenshots: ${SHOTS}`);
console.log(`${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
