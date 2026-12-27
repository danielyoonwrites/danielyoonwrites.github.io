// Every screen: Learn, a part, a lesson, Practice, Tools, Words and About.
// Each one is a function that returns { title, tab, el }. app.js decides which one to show.
import { h, fill, rich, paras, button, shuffle, number } from './dom.js?v=1';
import { icon } from './draw.js?v=1';
import { store, isDue } from './store.js?v=1';
import { PARTS, LESSONS, CARDS, lesson, inPart } from './lessons/index.js?v=1';
import { WIDGETS, STILL } from './widgets/index.js?v=1';
import { openApp, hasApp } from './widgets/start.js?v=1';
import { WORDS } from './glossary.js?v=1';
import { SOURCES, READ_ON } from './sources.js?v=1';
import { FIRST } from '../data/first.js?v=1';
import { go, leave, stepBack } from './path.js?v=1';

const NAME = 'The Next Word';
const link = (href, text, cls) => h('a', { href, class: cls }, text);
const out = (href, text) => h('a', { href, target: '_blank', rel: 'noopener' }, text);
const h1 = (text, cls) => h('h1', { tabindex: '-1', class: cls }, text);
const desk = (...kids) => h('section', { class: 'desk', 'aria-label': 'Try it here', tabindex: '-1' }, kids);
const fold = (name, ...kids) => h('details', { class: 'fold' }, h('summary', null, name), h('div', null, kids));
const lessonHref = (l) => `#/lesson/${l.id}/${store.isDone(l.id) ? 1 : store.place(l.id) || 1}`;

// ---- Learn ----

// The lesson that comes after this one. The front page lets people take the first chat before lesson 1. Then
// lesson 1 comes after it, and after lesson 1 the chat isn't offered a second time.
function after(l) {
  const chat = lesson('first-chat');
  if (l === chat && !store.isDone(LESSONS[0].id)) return LESSONS[0];
  const next = LESSONS[l.n]; // n counts from 1, so this is the one after
  return next === chat && store.isDone(chat.id) ? LESSONS[chat.n] : next;
}

// The lesson they're in the middle of, or the first one not done after the one they were in last.
// Somebody who looks at lesson 30 first and then does lesson 1 should be sent to 2, not to 31.
function nextUp() {
  const last = lesson(store.last());
  if (last && !store.isDone(last.id) && store.place(last.id)) return last;
  const next = last && after(last);
  return (next && LESSONS.slice(next.n - 1).find((l) => !store.isDone(l.id))) || LESSONS.find((l) => !store.isDone(l.id));
}

function partRows(next) {
  return h('ol', { class: 'rows' }, PARTS.map((p) => {
    const all = inPart(p.n), done = all.filter((l) => store.isDone(l.id)).length;
    return h('li', { class: next?.part === p.n ? 'next' : done === all.length ? 'complete' : null }, h('a', { href: `#/part/${p.n}` },
      h('span', { class: 'name' }, p.title), h('span', { class: 'n' }, done === all.length ? [icon('check'), 'All done'] : done ? `${done} of ${all.length}` : `${all.length} lessons`), h('span', { class: 'about' }, p.about)));
  }));
}

export function learn() {
  const next = nextUp(), done = store.doneCount();
  const started = done > 0 || Boolean(next && store.last() === next.id && store.place(next.id) > 1);
  const place = next && !store.isDone(next.id) ? store.place(next.id) : 0;
  const top = !started
    ? h('section', { class: 'hero first' },
      h('div', null, h1('Learn what AI really is, and how to use it well'),
        h('p', null, 'You don’t need any experience. This small machine has read two books. Tap a word, and it guesses again.')),
      WIDGETS.machine({ start: 'The White', first: FIRST, rows: 4, tools: ['restart'] }),
      h('div', { class: 'row' }, link(lessonHref(LESSONS[0]), 'Start the first lesson', 'main')),
      h('p', null, 'Want to use AI today? Start with ', link(lessonHref(lesson('first-chat')), 'your first chat'), '.'))
    : next
      ? h('section', { class: 'hero' }, h1(`Next: ${next.title}`),
        h('p', null, `Lesson ${next.n} of ${LESSONS.length}${place > 1 ? `. You’re on ${place} of ${next.steps.length + 1}.` : ''}`),
        h('div', { class: 'row' }, link(lessonHref(next), place > 1 ? 'Go on' : 'Open the lesson', 'main')))
      : h('section', { class: 'hero' }, h1(`You’ve done all ${LESSONS.length} lessons`),
        h('p', null, 'Practice keeps them fresh. And when you have a job for an AI, the planner will help you set it up.'),
        h('div', { class: 'row' }, link('#/practice', 'Practice', 'main'), link('#/tools/plan', 'Plan a setup', 'second')));
  return { tab: 'learn', el: h('div', { class: 'home' }, top,
    h('section', { class: 'text' }, h('h2', null, started ? 'All the lessons' : `${LESSONS.length} short lessons, in four parts`),
      h('p', { class: 'soft' }, started ? `${done} of ${LESSONS.length} done. Open any of them, in any order.` : 'Go in order, or open the part you need.'), partRows(next))) };
}

export function part(n) {
  const p = PARTS.find((x) => x.n === n);
  if (!p) return null;
  const next = nextUp();
  return { title: p.title, tab: 'learn', el: h('div', { class: 'text' }, up('#/', 'All the lessons'), h1(p.title), h('p', { class: 'lead' }, p.about),
    h('ol', { class: 'rows lessons' }, inPart(n).map((l) => {
      const done = store.isDone(l.id), at = done ? 0 : store.place(l.id);
      return h('li', { class: next?.id === l.id ? 'next' : done ? 'complete' : 'later' }, h('a', { href: lessonHref(l) },
        h('span', { class: 'num' }, l.n), h('span', { class: 'name' }, l.title),
        h('span', { class: 'n' }, done ? [icon('check'), h('span', { class: 'unseen' }, 'Done')] : at > 1 ? `${at} of ${l.steps.length + 1}` : next?.id === l.id ? 'Next' : '')));
    }))) };
}
const up = (href, text) => h('p', { class: 'up' }, h('a', { href }, icon('back'), text));

// ---- One lesson ----
// A lesson's screens stay as you left them while you're in it, so going back doesn't undo what you did.
let open = { id: null, made: new Map() };

export function lessonAt(id, at) {
  const l = lesson(id);
  if (!l) return null;
  const last = l.steps.length + 1;
  at = Math.min(last, Math.max(1, at || 1));
  if (open.id !== id) open = { id, made: new Map() };
  const had = open.made.get(at);
  if (!had || (had.app && had.app !== (store.kept('app') || 'none'))) open.made.set(at, at === last ? ending(l) : step(l, l.steps[at - 1])); // they chose another app since: make the link again
  const me = open.made.get(at);
  if (at === last) store.finish(id); else store.setPlace(id, at);

  const next = after(l);
  const onward = at < last ? button('Next', () => go(`#/lesson/${id}/${at + 1}`, { near: true }), { class: 'main' })
    : next ? link(lessonHref(next), next.n < l.n ? 'Go to the first lesson' : 'Next lesson', 'main') : button('All the lessons', () => leave('#/'), { class: 'main' });
  const settle = () => { if (at < last) onward.className = me.done ? 'main' : 'second'; };
  me.settle = settle;
  settle();
  const count = `${at} of ${last}`;
  return { title: `${l.title}, ${count}`, tab: 'learn', lesson: true, above: `#/part/${l.part}`, el: h('article', { class: `lesson${at === last ? ' ending' : ''}` },
    h('header', { class: 'bar' }, button(icon('close'), () => leave(`#/part/${l.part}`), { class: 'close', 'aria-label': 'Close the lesson' }),
      h('p', null, h('span', { class: 'of' }, l.title), h('span', { class: 'n' }, count)),
      h('div', { class: 'pencil', role: 'img', 'aria-label': `Screen ${count}` }, h('i', { style: { width: `${(at / last) * 100}%` } }))),
    me.read, me.desk, me.more,
    h('footer', { class: 'steps' }, at > 1 && button('Back', () => stepBack(`#/lesson/${id}/${at - 1}`), { class: 'quiet' }), onward)) };
}

function step(l, x) {
  const me = { done: false };
  const ctx = {
    done: () => { if (!me.done) { me.done = true; me.settle?.(); } },
    answered: (ok) => store.answer(`${l.id}/1`, ok),
  };
  if (x.ask) {
    me.read = h('div', { class: 'read' }, h1(rich(x.ask.q), 'q'));
    me.desk = desk(WIDGETS.pick({ options: x.ask.options }, ctx));
    return me;
  }
  me.done = STILL.has(x.do.kind);
  me.read = h('div', { class: 'read' }, h1(x.title), paras(x.say));
  me.desk = desk(WIDGETS[x.do.kind](x.do, ctx));
  return me;
}

function ending(l) {
  const t = l.tryit;
  const words = WORDS.filter((w) => l.words.includes(w.term));
  const start = lesson('first-chat');
  return { done: true, app: store.kept('app') || 'none',
    read: h('div', { class: 'read' }, h('p', { class: 'finished' }, icon('check'), `That’s lesson ${l.n}. One thing to keep:`), h1(l.keep, 'keep')),
    desk: desk(h('h2', null, t.ask ? 'Try it in a real chat' : 'Try it for real'),
      t.ask ? [h('p', null, 'Paste this into the AI you use.', t.own && ' Leave out names, numbers, and anything that a stranger shouldn’t read.'),
        WIDGETS.take({ text: t.ask, beside: openApp() }),
        !hasApp() && l !== start && h('p', { class: 'after' }, 'Don’t have one yet? ', link(lessonHref(start), `Lesson ${start.n}`), ' gets you started.')] : paras(t.do),
      t.look && h('p', { class: 'after' }, h('strong', null, 'Look for this: '), rich(t.look))),
    more: h('div', { class: 'more' },
      words.length > 0 && h('p', { class: 'new-words' }, words.length > 1 ? 'New words: ' : 'New word: ', words.map((w, i) => [i ? ', ' : '', link(`#/words/${w.id}`, w.term)])),
      l.deeper?.length > 0 && fold('Go deeper', paras(l.deeper)),
      fold('Where this comes from', h('p', { class: 'soft' }, `We opened each of these, and copied the words in quotation marks. Last looked at on ${READ_ON}.`),
        h('ul', { class: 'facts' }, l.facts.map((f) => h('li', null, h('p', null, rich(f.claim)), h('blockquote', null, `“${f.quote}”`), h('cite', null, cite(f.from))))),
        l.prices && h('p', null, 'The prices are from the pages of ', out(SOURCES['a-pricing'].url, 'Anthropic'), ', ', out(SOURCES['o-pricing'].url, 'OpenAI'), ' and ', out(SOURCES['g-pricing'].url, 'Google'), '.'))) };
}
function cite(id) {
  const x = SOURCES[id];
  return [out(x.url, x.title), `. ${x.by}${x.year ? `, ${x.year}` : ''}.`, x.note && ` ${x.note}`];
}

// ---- Practice ----
const ROUND = 5;
export function practice() {
  const box = h('div', { class: 'practice' });
  const learned = CARDS.filter((c) => store.isDone(c.lesson));
  // The ones missed come first, then the ones never asked, then the ones it's time to see again.
  const rank = (c) => { const was = store.card(c.id); return !was ? 1 : was.box === 0 ? 0 : isDue(was) ? 2 : 3; };
  const choose = (from) => shuffle(from).sort((a, b) => rank(a) - rank(b) || (store.card(a.id)?.day || 0) - (store.card(b.id)?.day || 0)).slice(0, ROUND);
  let round = [], missed = [], pool = learned;

  function ask(i, focus = true) {
    const c = round[i], l = lesson(c.lesson);
    const onward = h('div', { class: 'row', hidden: true }, button(i + 1 < round.length ? 'Next question' : 'See how it went', () => (i + 1 < round.length ? ask(i + 1) : end()), { class: 'main' }), h('p', { class: 'after' }, 'From ', link(`#/lesson/${l.id}/1`, `lesson ${l.n}, ${l.title}`)));
    fill(box, h('div', { class: 'text' }, h('p', { class: 'soft' }, `Question ${i + 1} of ${round.length}`), h1(rich(c.q), 'q')),
      desk(WIDGETS.pick({ options: c.options }, { answered: (ok) => { store.answer(c.id, ok); if (!ok) missed.push(c); }, done: () => { onward.hidden = false; onward.querySelector('button').focus({ preventScroll: true }); } }), onward));
    if (focus) { scrollTo(0, 0); box.querySelector('h1').focus({ preventScroll: true }); }
  }
  function end() {
    fill(box, h('div', { class: 'text' }, h1(`${round.length - missed.length} of ${round.length} right the first time`),
      missed.length ? [h('p', null, missed.length > 1 ? 'These will come back first next time:' : 'This one will come back first next time:'),
        h('ul', { class: 'missed' }, missed.map((c) => { const l = lesson(c.lesson); return h('li', null, rich(c.q), ' ', link(`#/lesson/${l.id}/1`, `Lesson ${l.n}`)); }))]
        : h('p', null, 'They’ll come back later, a little further apart each time. That’s what makes them stick.'),
      h('div', { class: 'row' }, button('Five more', () => { start(pool); }, { class: 'main' }), link('#/', 'Back to the lessons', 'second'))));
    scrollTo(0, 0);
    box.querySelector('h1').focus({ preventScroll: true });
  }
  function start(from, focus = true) { pool = from; round = choose(from); missed = []; ask(0, focus); }

  if (learned.length) start(learned, false);
  else fill(box, h('div', { class: 'text' }, h1('Practice'), h('p', { class: 'lead' }, 'Five questions at a time, from the lessons you’ve done. The ones you miss come back first.'),
    h('p', null, 'Do a lesson, and its questions will be here. Or take five from anywhere, to see what you know already.'),
    h('div', { class: 'row' }, link(lessonHref(nextUp() || LESSONS[0]), 'Open the next lesson', 'main'), button('Take five from anywhere', () => start(CARDS), { class: 'second' }))));
  return { title: 'Practice', tab: 'practice', el: box };
}

// ---- Tools ----
const TOOLS = [
  { id: 'words', name: 'The word machine', line: 'Give it a start, turn the dial, and see why it says what it says.', from: 'next-word', make: () => WIDGETS.machine({ start: 'Alice said', tools: ['write', 'why', 'back', 'dial', 'type'], rows: 6 }) },
  { id: 'pieces', name: 'The piece counter', line: 'See your own text the way a model does, and how many pieces it takes.', from: 'pieces', make: () => WIDGETS.pieces({ rows: 5, hint: 'Paste or type something here', label: 'Your text' }) },
  { id: 'request', name: 'Write a request', line: 'Five boxes make one good request, ready to copy.', from: 'build-one', make: () => WIDGETS.request({}) },
  { id: 'standing', name: 'Standing instructions', line: 'Three boxes to fill in once, and paste into your AI app’s settings.', from: 'standing', make: () => WIDGETS.standing({}) },
  { id: 'plan', name: 'Plan a setup', line: 'Answer seven questions, and get the simplest setup that could do your job.', from: 'draw', make: () => WIDGETS.planner({}) },
  { id: 'cost', name: 'What it would cost', line: 'Work out a month’s bill, if you build something of your own.', from: 'cost', make: () => WIDGETS.cost({}) },
];
export function tools() {
  return { title: 'Tools', tab: 'tools', el: h('div', { class: 'text' }, h1('Tools'), h('p', { class: 'lead' }, 'The parts of the lessons you might want again. What you type stays in this browser.'),
    h('ul', { class: 'rows' }, TOOLS.map((t) => h('li', null, h('a', { href: `#/tools/${t.id}` }, h('span', { class: 'name' }, t.name), h('span', { class: 'about' }, t.line)))))) };
}
export function tool(id) {
  const t = TOOLS.find((x) => x.id === id);
  if (!t) return null;
  const l = lesson(t.from);
  return { title: t.name, tab: 'tools', el: h('div', { class: 'tool' }, h('div', { class: 'text' }, up('#/tools', 'All the tools'), h1(t.name), h('p', null, t.line, ' It’s from ', link(`#/lesson/${l.id}/1`, `lesson ${l.n}, ${l.title}`), '.')), desk(t.make())) };
}

// ---- Words ----
export function words(id) {
  const found = h('p', { class: 'soft', role: 'status' });
  const list = h('div', { class: 'groups' });
  const entry = (w) => { const l = lesson(w.lesson); return h('div', { id: `word-${w.id}`, class: w.id === id ? 'here' : null, tabindex: w.id === id ? '-1' : null }, h('dt', null, w.term), h('dd', null, w.says, ' ', link(`#/lesson/${l.id}/1`, `Lesson ${l.n}`))); };
  const show = (typed) => {
    const q = typed.trim().toLowerCase();
    const got = WORDS.filter((w) => `${w.term} ${w.says}`.toLowerCase().includes(q));
    if (q) {
      got.sort((a, b) => b.term.toLowerCase().includes(q) - a.term.toLowerCase().includes(q));
      found.textContent = got.length ? `${got.length} ${got.length === 1 ? 'word' : 'words'}` : 'Nothing here by that name. Try a shorter word.';
      fill(list, h('dl', null, got.map(entry)));
      return;
    }
    found.textContent = `${WORDS.length} words, in the order you’ll meet them`;
    const wanted = WORDS.find((w) => w.id === id);
    fill(list, PARTS.map((p) => { const mine = WORDS.filter((w) => lesson(w.lesson).part === p.n).sort((a, b) => lesson(a.lesson).n - lesson(b.lesson).n); if (!mine.length) return null; return h('details', { class: 'fold', open: Boolean(wanted && lesson(wanted.lesson).part === p.n) }, h('summary', null, p.title, h('span', { class: 'n' }, mine.length)), h('dl', null, mine.map(entry))); }));
  };
  show('');
  const input = h('input', { type: 'search', id: 'find-word', autocomplete: 'off', autocapitalize: 'off', oninput: () => show(input.value) });
  const at = WORDS.find((w) => w.id === id);
  return { title: at ? `${at.term}, in Words` : 'Words', tab: 'words', here: at && `word-${id}`, el: h('div', { class: 'text' }, h1('Words'), h('p', { class: 'lead' }, 'Every term from the lessons, in one plain sentence.'),
    h('div', { class: 'search' }, h('label', { for: 'find-word' }, 'Find a word'), input), found, list) };
}

// ---- About ----
export function about(redraw) {
  const wipe = h('div', { class: 'row' });
  const ask = () => fill(wipe, h('p', { class: 'after' }, 'This erases your progress, your practice and everything you’ve typed here. It can’t be undone.'),
    button('Erase it all', () => { store.forget(); open = { id: null, made: new Map() }; redraw('Erased. This browser has nothing saved from the app.'); }, { class: 'main' }), button('Keep it', calmDown, { class: 'second' }));
  const calmDown = () => fill(wipe, button('Erase what’s saved here', ask, { class: 'second' }));
  calmDown();
  const all = Object.values(SOURCES);
  const bookish = (kind) => h('ul', null, all.filter((x) => x.kind === kind).sort((a, b) => a.title.localeCompare(b.title)).map((x) => h('li', null, out(x.url, x.title), `. ${x.by}${x.year ? `, ${x.year}` : ''}.`)));
  return { title: 'About', tab: 'about', el: h('div', { class: 'text' }, h1('About this app'),
    h('p', { class: 'lead' }, `${NAME} teaches what a language model is, how to ask it for things, when to trust it, and how the systems built around it fit together.`),
    h('p', null, 'Made by ', link('../', 'Daniel Yoon'), ', with AI. It’s free, and there’s nothing to sign up for.'),
    // The reader should know that the helper has a side.
    h('p', null, `The AI was Claude, which Anthropic makes. Claude is also one of the three apps in “${lesson('first-chat').title},” and ${all.filter((x) => x.by === 'Anthropic').length} of the ${all.length} sources are Anthropic’s own pages. Keep that in mind, the way you would with anybody who has a side.`),
    h('h2', null, 'What’s real, and what isn’t'),
    h('p', null, 'The machines in the lessons are real, and they run in your browser. The word machine counts the words in two books. The little network really learns. The piece counter uses the list of pieces that OpenAI publishes for some of its models.'),
    h('p', null, 'No AI company’s model runs in this app. The chats in the lessons were written for them, except where a lesson says that a chat is real.'),
    h('h2', null, 'What it knows about you'),
    h('p', null, 'Nothing leaves your browser. There are no accounts, no ads and no tracking. Your progress and what you type are saved on this device only, so another phone won’t have them.'),
    wipe,
    h('h2', null, 'Where the facts come from'),
    h('p', null, `Every fact in the lessons goes back to a page that we opened, and each lesson ends with its list. This field moves fast. We last looked at them on ${READ_ON}.`),
    fold(`Studies (${all.filter((x) => x.kind === 'study').length})`, bookish('study')), fold(`One textbook (${all.filter((x) => x.kind === 'textbook').length} chapters)`, bookish('textbook')), fold(`Pages from the companies and others (${all.filter((x) => x.kind === 'page').length})`, bookish('page')),
    h('h2', null, 'Thanks to'),
    h('ul', { class: 'thanks' },
      h('li', null, 'Lewis Carroll, for the two books: ', h('em', null, 'Alice’s Adventures in Wonderland'), ' (1865) and ', h('em', null, 'Through the Looking-Glass'), ' (1871). They belong to everyone now.'),
      h('li', null, 'The Braille Institute, for the letters. Atkinson Hyperlegible Next was made to be easy to read. ', link('fonts/LICENSE.txt', 'Its license'), '.'),
      h('li', null, 'Stanford’s GloVe project, for the numbers that stand for words, by way of ', out('https://www.npmjs.com/package/wink-embeddings-sg-100d', 'wink-embeddings-sg-100d'), '.'),
      h('li', null, 'OpenAI’s tiktoken, for the list of pieces, by way of ', out('https://www.npmjs.com/package/gpt-tokenizer', 'gpt-tokenizer'), '.'),
      h('li', null, out('https://www.geonames.org/', 'GeoNames'), ', for the towns, by way of ', out('https://www.npmjs.com/package/all-the-cities', 'all-the-cities'), '. They’re shared under ', out('https://creativecommons.org/licenses/by/4.0/', 'CC BY 4.0'), ', and we kept only the names of American towns.'))) };
}
