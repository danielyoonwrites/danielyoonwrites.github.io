// Code refresher: the screens, saving, and running what you type.
// Plain JavaScript, no build step. The lessons are in lessons.js, the words in terms.js,
// and the learner's code runs in runner.html, a page that's sealed off from this one.
//
// When any file here changes, raise the ?v= numbers (here and in index.html), so phones don't keep an old copy.

import { parts, lessons } from './lessons.js?v=1';
import { terms } from './terms.js?v=1';

const MDN = 'https://developer.mozilla.org/en-US/docs/';
const RUNNER = 'runner.html?v=1';
const screen = document.querySelector('#screen');

// ---------------------------------------------------------------- Making elements

// el('p', { class: 'quiet' }, 'Hello') makes <p class="quiet">Hello</p>.
// Text always goes in as text, never as HTML, so a tag like <main> in a lesson shows as words.
function el(name, attributes = {}, ...children) {
  const node = document.createElement(name);
  for (const [key, value] of Object.entries(attributes)) {
    if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else if (value === true) node.setAttribute(key, '');
    else if (value !== false && value != null) node.setAttribute(key, value);
  }
  node.append(...children.filter(child => child != null && child !== false));
  return node;
}

// Turns `words in backticks` into code. A web address becomes code too, so it's easy to copy.
const rich = text => text.split(/(`[^`]+`|https:\/\/[^\s)]+)/).filter(Boolean).map(piece =>
  piece.startsWith('`') ? el('code', {}, piece.slice(1, -1))
    : piece.startsWith('https://') ? el('code', {}, piece)
      : piece);

const mdnLink = (words, page) => el('a', { href: MDN + page, target: '_blank', rel: 'noopener' }, words);

// ---------------------------------------------------------------- Saving, in this browser only

const KEY = 'code-refresher';
const empty = () => ({ version: 1, done: {}, code: {}, terms: {} });

function load() {
  try { return { ...empty(), ...JSON.parse(localStorage.getItem(KEY)) }; } catch { return empty(); }
}

// Reads what's saved, changes it, and saves it again. Reading first keeps two open tabs from undoing each other.
let memory = null; // what we know when the browser won't save
function save(change) {
  const state = memory ?? load();
  change(state);
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    memory = state;
    document.querySelector('#nosave').hidden = false;
  }
}
const saved = () => memory ?? load();

// ---------------------------------------------------------------- Learn

const inPart = part => lessons.filter(lesson => lesson.part === part);
const partName = id => parts.find(part => part.id === id).name;
const place = lesson => {
  const list = inPart(lesson.part);
  return `${partName(lesson.part)}, ${list.indexOf(lesson) + 1} of ${list.length}`;
};

function learn() {
  const { done } = saved();
  // The next lesson is the first one not done after the last one done, so skipping a part sticks.
  const lastDone = lessons.findLastIndex(lesson => done[lesson.id]);
  const next = lessons.slice(lastDone + 1).find(lesson => !done[lesson.id]) ?? lessons.find(lesson => !done[lesson.id]);
  const count = lessons.filter(lesson => done[lesson.id]).length;

  const content = el('div', { class: 'box content' },
    ...next
      ? [
        el('h1', { tabindex: -1 }, count ? `Next: ${next.title}` : 'Get your web skills back by using them'),
        el('p', {}, count
          ? place(next)
          : 'Each lesson is one idea and one small piece of code to write. The app runs it and tells you what works.'),
        el('a', { class: 'button main', href: `#/lesson/${next.id}` }, count ? 'Open the lesson' : `Start with ${next.title.toLowerCase()}`),
      ]
      : [
        el('h1', { tabindex: -1 }, 'You’ve done every lesson'),
        el('p', {}, 'Practice keeps the words fresh. For the code, make something of your own.'),
        el('a', { class: 'button main', href: '#/practice' }, 'Practice the terms'),
      ]);

  // The picture from the developer tools: content, inside padding, inside a border, inside a margin.
  const layer = (name, inside) => el('div', { class: `box ${name}` }, el('span', { class: 'layer', 'aria-hidden': 'true' }, name), inside);

  return el('div', { class: 'learn' },
    layer('margin', layer('border', layer('padding', content))),
    el('div', { class: 'stack' },
      el('h2', {}, 'All the lessons'),
      el('p', { class: 'quiet' }, `${count} of ${lessons.length} done. Open any of them, in any order.`),
      el('div', { class: 'parts' }, ...parts.map(part => {
        const list = inPart(part.id);
        return el('details', { class: 'part', 'data-part': part.id, name: 'parts' },
          el('summary', {},
            el('h3', {}, part.name),
            el('span', {}, `${list.filter(lesson => done[lesson.id]).length} of ${list.length}`),
            el('span', { class: 'about' }, part.about)),
          el('ol', {}, ...list.map(lesson => el('li', {},
            el('a', { href: `#/lesson/${lesson.id}` }, lesson.title, done[lesson.id] && el('span', { class: 'done' }, 'Done'))))));
      }))));
}

// ---------------------------------------------------------------- Running code

// How the learner's page looks before any CSS of theirs.
const LOOK = 'body { margin: 1rem; font: 1rem/1.5 system-ui, sans-serif; color: black; background: white; }';

// Opens runner.html in a frame, gives it the code, and passes on what it says. Resolves when the code has run
// (and the tests, if there are any), or with { stuck: true } if it never finishes.
function run(frame, message, { onlog = () => {} } = {}) {
  return new Promise(resolve => {
    const stop = answer => { clearTimeout(timer); resolve(answer); };
    const timer = setTimeout(() => stop({ stuck: true }), 6000);
    function listen(event) {
      // Keeps listening as long as the frame is there: a click in the preview can print something much later.
      if (!frame.isConnected) return removeEventListener('message', listen);
      if (event.source !== frame.contentWindow) return;
      const { type, kind, line, results, endless } = event.data;
      if (type === 'waiting') frame.contentWindow.postMessage({ look: LOOK, ...message }, '*');
      if (type === 'log') onlog(kind, line);
      if (type === 'ready' && !message.tests) stop({});
      if (type === 'results') stop({ results, stuck: endless });
    }
    addEventListener('message', listen);
    frame.src = RUNNER;
  });
}

const newFrame = attributes => el('iframe', { sandbox: 'allow-scripts allow-forms', ...attributes });

// Runs the tests in a frame nobody sees, once for each page width they need, so the clicks they make
// don't touch the preview.
async function check(lesson, code) {
  const answers = [];
  let stuck = false;
  for (const width of new Set(lesson.checks.map(([, , width = 800]) => width))) {
    const mine = lesson.checks.map((item, index) => ({ item, index })).filter(({ item: [, , w = 800] }) => w === width);
    const frame = newFrame({ class: 'offstage', 'aria-hidden': 'true', tabindex: -1, title: 'Checks' });
    frame.style.cssText = `position:fixed;left:-9999px;top:0;width:${width}px;height:600px;border:0`;
    document.body.append(frame);
    const answer = await run(frame, { ...code, tests: mine.map(({ item }) => item[1].toString()) });
    frame.remove();
    mine.forEach(({ index }, i) => { answers[index] = answer.results?.[i] ?? false; });
    if (answer.stuck) { stuck = true; break; }
  }
  return { answers: lesson.checks.map((_, i) => answers[i] ?? false), stuck };
}

// ---------------------------------------------------------------- One lesson

const KIND = { html: 'HTML', css: 'CSS', js: 'JavaScript' };
const PHONE_KEYS = {
  html: ['<', '>', '/', '=', '"', '-', 'Indent'],
  css: ['{', '}', ':', ';', '.', '-', '(', ')', 'Indent'],
  js: ['(', ')', '{', '}', '=', '"', '`', '$', ';', '.', '>', '!', '?', 'Indent'],
};

// Types into the editor at the cursor. execCommand is the old way, and it's marked as deprecated, but it's the
// only one that keeps Undo working (MDN says so on its page). Where it's gone, setRangeText does the job.
function typeInto(field, text) {
  field.focus();
  if (!document.execCommand?.('insertText', false, text)) {
    field.setRangeText(text, field.selectionStart, field.selectionEnd, 'end');
    field.dispatchEvent(new Event('input', { bubbles: true }));
  }
}

// The learner's code for a lesson, or that lesson's answer if they haven't finished it.
function workFrom(id) {
  const { done, code } = saved();
  return done[id] && code[id] ? code[id] : lessons.find(lesson => lesson.id === id).answer;
}

// Everything the runner needs: the lesson's own code plus what's in the editor.
function pack(lesson, typed) {
  const uses = lesson.uses ?? {};
  return {
    html: lesson.html ?? (uses.html ? workFrom(uses.html) : ''),
    before: lesson.before ?? '',
    js: '',
    source: typed,
    ...lesson.file === 'html' && { html: typed },
    css: [lesson.css, uses.css && workFrom(uses.css), lesson.file === 'css' && typed].filter(Boolean).join('\n'),
    ...lesson.file === 'js' && { js: typed },
  };
}

function lessonScreen(lesson) {
  const following = lessons[lessons.indexOf(lesson) + 1];
  const typed = saved().code[lesson.id] ?? lesson.start;

  // ---- The editor
  const field = el('textarea', {
    id: 'code', spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', autocorrect: 'off',
    'aria-describedby': 'task',
    oninput: () => {
      save(state => { state.code[lesson.id] = field.value; });
      fit();
      if (lesson.file !== 'js') { clearTimeout(waiting); waiting = setTimeout(preview, 300); }
    },
    // Enter keeps the line's indent. Tab is left alone, so the keyboard can still leave the editor.
    onkeydown: event => {
      if (event.key !== 'Enter' || event.isComposing || event.ctrlKey || event.metaKey) return;
      const line = field.value.slice(0, field.selectionStart).split('\n').at(-1);
      const indent = line.match(/^\s*/)[0];
      if (indent) { event.preventDefault(); typeInto(field, `\n${indent}`); }
    },
  });
  field.value = typed;
  let waiting;
  const fit = () => { field.rows = Math.max(6, field.value.split('\n').length + 1); };
  fit();

  const keys = el('div', { class: 'keys', role: 'group', 'aria-label': 'Characters to type' }, ...PHONE_KEYS[lesson.file].map(key =>
    el('button', {
      type: 'button',
      onpointerdown: event => event.preventDefault(), // keeps the phone's keyboard open
      onmousedown: event => event.preventDefault(),
      onclick: () => typeInto(field, key === 'Indent' ? '  ' : key),
    }, key)));

  // ---- The preview and the console
  const log = el('pre', { class: 'log', role: 'log', tabindex: 0, 'aria-label': 'Console' });
  const addLog = (kind, line) => log.append(el('div', { class: kind === 'error' && 'error' }, line || ' '));
  const view = el('div', { class: 'view' });
  let wide = false;

  async function preview(withCode = false) {
    const code = pack(lesson, field.value);
    if (!withCode) code.js = ''; // JavaScript waits for the button
    log.replaceChildren();
    const frame = newFrame({ title: 'Preview of your page' });
    if (wide) { // a page 800px wide, shrunk to fit
      const scale = Math.min(1, view.clientWidth / 800);
      frame.style.width = '800px';
      frame.style.transform = `scale(${scale})`;
      frame.style.marginBottom = `${(scale - 1) * 240}px`;
      frame.style.height = '240px';
    }
    view.replaceChildren(frame);
    const answer = await run(frame, code, { onlog: addLog });
    if (answer.stuck && frame.isConnected) view.replaceChildren(); // stops code that never ends
  }

  const sizes = lesson.wide && el('div', { class: 'sizes', role: 'group', 'aria-label': 'Width of the preview' },
    ...[['Phone', false], ['Computer', true]].map(([name, value]) => el('button', {
      type: 'button', 'aria-pressed': String(value === wide),
      onclick: event => {
        wide = value;
        for (const button of sizes.children) button.setAttribute('aria-pressed', String(button === event.target));
        preview(ran);
      },
    }, name)));

  // ---- Checking
  let ran = false;
  const results = el('div', { class: 'results', role: 'status' });
  const button = el('button', { type: 'button', class: 'main', onclick: checkCode }, 'Check my code');

  async function checkCode() {
    if (button.getAttribute('aria-disabled') === 'true') return;
    button.setAttribute('aria-disabled', 'true');
    clearTimeout(waiting);
    // Saved first, so nothing is lost even if the code never stops.
    save(state => { state.code[lesson.id] = field.value; });
    ran = true;
    const { answers, stuck } = await check(lesson, pack(lesson, field.value));
    await preview(true);
    button.removeAttribute('aria-disabled');
    if (!button.isConnected) return; // they went to another screen meanwhile

    const right = answers.every(Boolean);
    if (right) save(state => { state.done[lesson.id] = true; });
    results.replaceChildren(...[
      el('h2', {}, right ? 'That works' : stuck ? 'Your code never finished' : 'Not yet'),
      stuck && el('p', {}, 'Something in it goes on forever, most likely a loop. Change that part and check again.'),
      !stuck && el('ul', {}, ...lesson.checks.map(([words], i) => el('li', { class: answers[i] ? 'yes' : 'no' },
        el('span', {}, answers[i] ? 'Works' : 'Not yet'), el('span', {}, ...rich(words))))),
      !right && /[“”‘’]/.test(field.value) && el('p', {}, 'There are curly quotes in your code (“ ” or ‘ ’). Code needs the straight ones: " and \'.'),
      right && lesson.id === 'project-js' && el('p', {}, 'You wrote a whole page. Save it as a file, open it in a code editor on your computer, and change something.'),
      right && el('div', { class: 'row' },
        lesson.id === 'project-js' && el('button', { type: 'button', class: 'main', onclick: savePage }, 'Save the page as a file'),
        following
          ? el('a', { class: 'button main', href: `#/lesson/${following.id}` }, `Next: ${following.title}`)
          : el('a', { class: 'button', href: '#/' }, 'Back to all the lessons')),
    ].filter(Boolean));
    results.scrollIntoView({ block: 'nearest' });
  }

  // ---- The code that's already there
  const given = [
    lesson.file !== 'html' && ['The page’s HTML', pack(lesson, '').html],
    (lesson.css || (lesson.file === 'js' && lesson.uses?.css)) && ['The page’s CSS', pack({ ...lesson, file: '' }, '').css],
    lesson.before && ['This runs before your code', lesson.before],
  ].filter(item => item && item[1]);
  // Short pieces are open, since you need them to write your own. The project's page is long, so it starts closed.
  const givenCode = given.map(([name, code]) => el('details', { class: 'fold', open: code.split('\n').length < 14 }, el('summary', {}, name), el('pre', {}, code)));

  const screenEl = el('div', { class: 'lesson', 'data-part': lesson.part },
    el('div', { class: 'stack' },
      el('p', { class: 'where' }, place(lesson)),
      el('h1', { tabindex: -1 }, lesson.title),
      lesson.since && el('p', { class: 'quiet' }, `In all the main browsers since ${lesson.since}`),
      ...lesson.say.map(line => el('p', {}, ...rich(line))),
      lesson.example && el('pre', {}, lesson.example)),
    el('div', { class: 'bench' },
      el('div', { class: 'task', id: 'task' }, el('h2', {}, 'Your turn'), el('p', {}, ...rich(lesson.task))),
      givenCode.length > 0 && el('div', {}, ...givenCode),
      el('div', { class: 'pane' }, el('div', { class: 'bar' }, el('label', { for: 'code' }, `Your ${KIND[lesson.file]}`)), field, keys),
      el('div', { class: 'row' }, button),
      results,
      !lesson.console && el('div', { class: 'pane' }, el('div', { class: 'bar' }, el('h3', {}, 'Your page'), sizes), view),
      lesson.file === 'js' && el('div', { class: 'pane' }, el('h3', {}, 'Console'), log)),
    el('div', {},
      el('details', { class: 'fold' }, el('summary', {}, 'A hint'), el('p', {}, ...rich(lesson.hint))),
      el('details', { class: 'fold' }, el('summary', {}, 'One way to do it'),
        el('div', { class: 'stack' }, el('pre', {}, lesson.answer), el('p', { class: 'quiet' }, 'Typing it yourself helps more than copying it.'))),
      el('details', { class: 'fold' }, el('summary', {}, 'Read more, or start over'),
        el('div', { class: 'stack' },
          el('p', {}, 'On MDN: ', mdnLink(lesson.mdn[0], lesson.mdn[1])),
          el('button', {
            type: 'button',
            onclick: () => { // goes through the editor, so Undo brings the code back
              field.focus(); field.select();
              if (lesson.start) typeInto(field, lesson.start); else if (field.value) document.execCommand('delete');
              results.replaceChildren(); ran = false; preview();
            },
          }, 'Put the starting code back')))));

  // The preview needs to be on the page before it can load.
  if (lesson.console) view.hidden = true, screenEl.append(view);
  queueMicrotask(() => preview());
  return screenEl;
}

// The finished project as one file: the learner's HTML with their CSS and JavaScript inside it.
function savePage() {
  const page = new DOMParser().parseFromString(workFrom('project-html'), 'text/html');
  const style = page.createElement('style');
  style.textContent = `\n${workFrom('project-css')}\n`;
  const script = page.createElement('script');
  script.textContent = `\n${workFrom('project-js').replaceAll('</script', '<\\/script')}\n`;
  page.head.append(style, '\n');
  page.body.append(script, '\n');
  const address = URL.createObjectURL(new Blob([`<!doctype html>\n${page.documentElement.outerHTML}\n`], { type: 'text/html' }));
  el('a', { href: address, download: 'reading-list.html' }).click();
  setTimeout(() => URL.revokeObjectURL(address), 10000);
}

// ---------------------------------------------------------------- Practice

const ROUND = 5;
const shuffle = list => { // Fisher and Yates' shuffle: every order is equally likely
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

// Words missed last time come first, then words never asked, then the ones not seen for longest.
function pickWords() {
  const seen = saved().terms;
  const rank = ({ word }) => (!seen[word] ? 1 : seen[word].right ? 2 : 0);
  return shuffle(terms).sort((a, b) => rank(a) - rank(b) || (seen[a.word]?.at ?? 0) - (seen[b.word]?.at ?? 0)).slice(0, ROUND);
}

function practice() {
  const box = el('div', { class: 'question' });
  const missed = [];
  let words;

  function start() { words = pickWords(); missed.length = 0; ask(0); }

  function ask(number) {
    const term = words[number];
    const others = shuffle(terms.filter(other => other.part === term.part && other !== term)).slice(0, 3);
    const after = el('div', { class: 'stack', role: 'status' });
    const buttons = shuffle([term, ...others]).map(option => el('button', { type: 'button', onclick: event => answer(option, event.currentTarget) }, option.word));
    let answered = false;

    function answer(option, pressed) {
      if (answered) return;
      answered = true;
      const right = option === term;
      if (!right) missed.push(term);
      save(state => { state.terms[term.word] = { right, at: Date.now() }; });
      for (const button of buttons) {
        button.setAttribute('aria-disabled', 'true');
        if (button.textContent === term.word) { button.classList.add('right'); if (!right) button.append(el('span', {}, 'The answer')); }
      }
      if (!right) { pressed.classList.add('wrong'); pressed.append(el('span', {}, 'Your pick')); }
      const last = number === words.length - 1;
      after.append(
        el('p', {}, right ? 'Yes, ' : 'It’s ', el('strong', { class: 'word' }, term.word), '.',
          ...right ? [] : [' You picked ', el('strong', { class: 'word' }, option.word), `: ${lowerFirst(option.meaning)}.`]),
        el('div', { class: 'row' },
          el('button', { type: 'button', class: 'main', onclick: () => (last ? finish() : ask(number + 1)) }, last ? 'See how it went' : 'Next word'),
          mdnLink(`${term.word} on MDN`, term.mdn)));
    }

    box.replaceChildren(
      el('p', { class: 'quiet' }, `${partName(term.part)}, word ${number + 1} of ${words.length}`),
      el('h1', { tabindex: -1 }, `${term.meaning}.`),
      el('div', { class: 'answers', role: 'group', 'aria-label': 'Which word is it?' }, ...buttons),
      after);
    if (box.isConnected) goTo(box);
  }

  function finish() {
    box.replaceChildren(
      el('h1', { tabindex: -1 }, `${words.length - missed.length} of ${words.length}`),
      missed.length > 0 && el('p', {}, missed.length === 1 ? 'This one comes back first next time:' : 'These come back first next time:'),
      missed.length > 0 && el('dl', { class: 'terms' }, ...missed.map(entry)),
      el('div', { class: 'row' },
        el('button', { type: 'button', class: 'main', onclick: start }, `${ROUND} more words`),
        el('a', { class: 'button', href: '#/' }, 'Back to the lessons')));
    goTo(box);
  }

  start();
  return box;
}

const lowerFirst = text => (/^[A-Z][a-z]* /.test(text) ? text[0].toLowerCase() + text.slice(1) : text);

// ---------------------------------------------------------------- Terms

const entry = term => el('div', {}, el('dt', { class: 'word' }, term.word), el('dd', {}, `${term.meaning}. `, el('br'), mdnLink(`${term.word} on MDN`, term.mdn)));

function termsScreen() {
  const found = el('p', { class: 'quiet', role: 'status' });
  const lists = el('div', { class: 'parts' });

  function show(query) {
    const words = query.trim().toLowerCase();
    const matches = terms.filter(term => `${term.word} ${term.meaning}`.toLowerCase().includes(words));
    found.textContent = words ? `${matches.length} ${matches.length === 1 ? 'term' : 'terms'}${matches.length ? '' : '. Try a shorter word.'}` : `${terms.length} terms, in three groups`;
    lists.replaceChildren(...parts.filter(part => matches.some(term => term.part === part.id)).map(part => {
      const mine = matches.filter(term => term.part === part.id);
      return el('details', { class: 'part', 'data-part': part.id, open: words !== '' },
        el('summary', {}, el('h2', {}, part.name), el('span', {}, String(mine.length))),
        el('dl', { class: 'terms' }, ...mine.map(entry)));
    }));
  }
  show('');

  return el('div', { class: 'stack' },
    el('h1', { tabindex: -1 }, 'Terms'),
    el('div', { class: 'search' }, el('label', { for: 'search' }, 'Find a term, or a word in its meaning'),
      el('input', { id: 'search', type: 'search', autocomplete: 'off', autocapitalize: 'off', oninput: event => show(event.target.value) })),
    found, lists);
}

// ---------------------------------------------------------------- Going between screens

// Each screen has its own address after the #, so the Back button works and a lesson can be bookmarked.
function route() {
  const [, name, id] = location.hash.split('/');
  const lesson = name === 'lesson' && lessons.find(item => item.id === id);
  const [title, build, tab] = lesson ? [lesson.title, () => lessonScreen(lesson), '#/']
    : name === 'practice' ? ['Practice', practice, '#/practice']
      : name === 'terms' ? ['Terms', termsScreen, '#/terms']
        : [null, learn, '#/'];

  document.title = title ? `${title} | Code refresher` : 'Code refresher';
  for (const link of document.querySelectorAll('.top nav a')) {
    if (link.getAttribute('href') === tab) link.setAttribute('aria-current', lesson ? 'true' : 'page');
    else link.removeAttribute('aria-current');
  }
  const built = build();
  screen.className = '';
  screen.replaceChildren(built);
  return built;
}

// Starts a new screen at its top, and tells a screen reader where it is.
function goTo(place) {
  scrollTo(0, 0);
  place.querySelector('h1').focus({ preventScroll: true });
}

addEventListener('hashchange', () => goTo(route()));
route();
