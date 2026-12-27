// The trainer: tips, words, practice, and where all of it comes from. Works with or without a project.

import { STAGES, LESSONS, lessonById } from './lessons.js?v=10';
import { TERMS, TERM_GROUPS, termById } from './terms.js?v=10';
import { QUESTIONS, GAPS, PRACTICE_SOURCES } from './practice.js?v=10';
import { SOURCES, GROUPS, sourceLink, sourceLine } from './sources.js?v=10';
import { h, fill, button, link, icon, term, fold, sheet, count, onTerm, howLongAgo, day } from './ui.js?v=10';
import { addDays } from './engine.js?v=10';
import * as state from './state.js?v=10';

// ---------- A source's own words ----------
const SHORT = { 'P/p': 'program or project', WBS: 'work breakdown structure', WIP: 'work in progress', SLE: 'service level expectation' };
const quote = q => h('figure', { class: 'quote' },
  h('blockquote', {}, `“${q.text}”`),
  h('figcaption', {}, q.about && h('span', {}, `About ${q.about}. `), link(sourceLine(q), sourceLink(q)), SOURCES[q.from].part && h('span', {}, `. From ${SOURCES[q.from].part}`),
    Object.entries(SHORT).filter(([k]) => q.text.includes(k)).map(([k, words]) => h('span', {}, `. “${k}” is short for ${words}`)).slice(0, 1)));
const quotes = says => [h('h3', { class: 'small-title' }, 'Who says so'), says.map(quote)];

// ---------- One tip ----------
export function openLesson(id, { after } = {}) {
  let l = lessonById(id);
  const s = sheet({
    title: l.title, cls: 'lesson',
    body: () => {
      state.markRead(l.id);
      const stage = STAGES.find(x => x.id === l.stage), i = LESSONS.indexOf(l), next = LESSONS[i + 1]?.stage === l.stage ? LESSONS[i + 1] : null;
      const asked = QUESTIONS.find(q => q.lesson === l.id);
      return [
        h('p', { class: 'kicker' }, stage.title),
        h('p', { class: 'reading' }, l.why),
        h('div', { class: 'try' }, h('h3', {}, 'Try it'), h('p', {}, l.try)),
        l.words.length > 0 && h('p', { class: 'word-row' }, h('span', { class: 'visually-hidden' }, 'Words in this tip: '), l.words.map(w => term(termById(w).word, w))),
        quotes(l.says),
        l.note && h('p', { class: 'aside' }, l.note),
        h('div', { class: 'row-buttons' },
          asked && button('Test yourself', () => openPractice([asked]), { class: 'second' }),
          next && button('Next tip', () => { l = next; s.box.querySelector('h2').textContent = l.title; s.draw(); s.box.querySelector('.sheet-in').scrollTop = 0; }, { class: 'second', 'data-key': 'next-tip' })),
      ];
    },
    onClose: after,
  });
}

// ---------- One word ----------
export function openWord(id) {
  const t = termById(id); if (!t) return;
  const tips = LESSONS.filter(l => l.words.includes(id));
  sheet({
    title: t.word, cls: 'word',
    body: () => [
      t.also && h('p', { class: 'kicker' }, `Also called ${t.also.join(' or ')}`),
      h('p', { class: 'reading' }, t.plain),
      quotes(t.says),
      t.common && h('p', { class: 'aside' }, 'Scrum teams use this word all the time, but it isn’t in the Scrum Guide.'),
      t.note && h('p', { class: 'aside' }, t.note),
      tips.length > 0 && [h('h3', { class: 'small-title' }, 'Tips that use it'), h('ul', { class: 'lines' }, tips.slice(0, 4).map(l => h('li', {}, button([l.title, icon('next', 20)], () => openLesson(l.id), { class: 'line' }))))],
    ],
  });
}
onTerm(openWord);

// ---------- The first page of the trainer ----------
export function learnRows() {
  const seen = Object.keys(state.readLessons()).filter(lessonById).length, due = dueQuestions().length;
  const line = (title, about, href) => h('li', {}, h('a', { class: 'line', href }, h('span', {}, h('strong', {}, title), h('small', {}, about)), icon('next', 20)));
  return h('ul', { class: 'lines big-lines' },
    line('Practice', due ? `Five quick questions. ${count(due, 'is', 'are')} due today.` : 'Five quick questions at a time', '#/practice'),
    line('Tips and the reasons behind them', `${count(LESSONS.length, 'tip')} in the order a project happens${seen ? `, ${seen} read` : ''}`, '#/tips'),
    line('Words', `${count(TERMS.length, 'term')} in plain English`, '#/words'),
    line('Where it all comes from', `NASA, the Scrum Guide, the Kanban Guide and ${Object.keys(SOURCES).length - 3} more, with links`, '#/sources'));
}

export function learnScreen() {
  return { title: 'Learn project management', back: '#/', body: [
    h('p', { class: 'lead' }, 'The words and habits project managers use, in plain English. Every one shows who says so.'),
    learnRows()] };
}

export function tipsScreen(stageId) {
  const read = state.readLessons();
  return { title: 'Tips', back: '#/learn', body: [
    h('p', { class: 'lead' }, 'Ten stages, from the first idea to the last look back.'),
    STAGES.map((s, i) => { const list = LESSONS.filter(l => l.stage === s.id), done = list.filter(l => read[l.id]).length;
      return fold(`stage-${s.id}`, [h('strong', {}, `${i + 1}. ${s.title}`), h('small', {}, s.about)],
        h('ul', { class: 'lines' }, list.map(l => h('li', {}, button([h('span', {}, l.title), read[l.id] ? h('span', { class: 'read' }, 'Read') : icon('next', 20)], () => openLesson(l.id, { after: () => dispatchEvent(new Event('redraw')) }), { class: 'line', 'data-key': `lesson-${l.id}` })))),
        { open: stageId === s.id, extra: done ? `${done} of ${list.length} read` : count(list.length, 'tip'), cls: 'wide' }); })] };
}

// ---------- Words ----------
let looked = '';
export function wordsScreen() {
  const box = h('div', { class: 'word-list' });
  const row = t => h('li', {}, button([h('span', {}, h('mark', {}, t.word), h('small', {}, t.plain)), icon('next', 20)], () => openWord(t.id), { class: 'line', 'data-key': `word-${t.id}` }));
  const show = () => {
    const q = looked.trim().toLowerCase();
    if (!q) return fill(box, ...TERM_GROUPS.map(g => { const list = TERMS.filter(t => t.group === g.id); return fold(`words-${g.id}`, h('strong', {}, g.title), h('ul', { class: 'lines' }, list.map(row)), { extra: String(list.length), cls: 'wide' }); }));
    const rank = t => { const w = t.word.toLowerCase(); return w === q ? 0 : w.startsWith(q) ? 1 : w.includes(q) ? 2 : [...(t.also || []), ...(t.find || [])].some(x => x.toLowerCase().includes(q)) ? 3 : t.plain.toLowerCase().includes(q) && q.length > 3 ? 4 : 9; };
    const hits = TERMS.map(t => [rank(t), t]).filter(([r]) => r < 9).sort((a, b) => a[0] - b[0]).slice(0, 12).map(([, t]) => t);
    fill(box, hits.length ? h('ul', { class: 'lines' }, hits.map(row)) : h('p', { class: 'empty' }, `Nothing for “${looked.trim()}.” Try a shorter word.`));
  };
  show();
  return { title: 'Words', back: '#/learn', body: [
    h('label', { class: 'field' }, h('span', { class: 'field-name' }, 'Find a word'), h('input', { type: 'search', value: looked, autocomplete: 'off', enterkeyhint: 'search', 'data-key': 'find-word', on: { input: e => { looked = e.target.value; show(); } } })), box] };
}

// ---------- Sources ----------
export function sourcesScreen() {
  return { title: 'Where it all comes from', back: '#/learn', body: [
    h('p', { class: 'lead' }, 'Every page here was opened and read on December 21, 2026. Each quotation in this app was then compared with its source, word for word.'),
    GROUPS.map(g => [h('h2', { class: 'small-title' }, g), h('ul', { class: 'sources' }, Object.values(SOURCES).filter(s => s.group === g).map(s => h('li', {},
      link(s.name, s.url), h('small', {}, [s.by, s.year || 'no date on it', s.file ? `opens a ${s.file}` : s.pdf ? 'PDF' : '', s.licence].filter(Boolean).join(', '), '. ', s.note, s.part && `Only ${s.part} was read, not the whole paper.`))))]),
    h('p', { class: 'aside' }, 'The plain-English explanations are this app’s own words. Where a number or a habit is the app’s own idea, it says so.'),
    h('p', { class: 'aside' }, 'Practice comes back after a few days on purpose. A 2013 review of ten ways to study rated two of them highest: testing yourself, and spreading it out.'),
    PRACTICE_SOURCES.map(quote)] };
}

// ---------- Practice ----------
const dueQuestions = () => { const p = state.practice(), now = state.now(); return QUESTIONS.filter(q => p[q.id] && p[q.id].due <= now); };
const shuffled = list => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export function pickFive() {
  const p = state.practice(), due = shuffled(dueQuestions()), unseen = QUESTIONS.filter(q => !p[q.id]);
  const five = [...due, ...unseen].slice(0, 5);
  return five.length ? five : shuffled(QUESTIONS).slice(0, 5);
}
function record(q, right) {
  const was = state.practice()[q.id], now = state.now(), step = right ? Math.min(GAPS.length, (was?.step || 0) + 1) : 0;
  // Answered again before it was due? A right answer then doesn't count as another step.
  if (right && was && was.due > now) return was.due;
  const due = addDays(now, right ? GAPS[step - 1] : 1);
  state.setPractice(q.id, { step, due });
  return due;
}

function ask(q, done) {
  const answers = shuffled(q.answers), box = h('div', { class: 'question' });
  const choose = a => {
    const right = a === q.answers[0], due = record(q, right);
    fill(box, h('h2', {}, q.ask),
      h('ul', { class: 'answers' }, answers.map(x => h('li', { class: x === q.answers[0] ? 'right' : x === a ? 'wrong' : 'other' }, h('span', {}, x), x === q.answers[0] ? h('b', {}, 'Right') : x === a && h('b', {}, 'Your answer')))),
      h('div', { class: 'try', role: 'status' }, h('h3', {}, right ? 'Yes' : 'Not this time'), h('p', {}, q.because)),
      h('p', { class: 'aside' }, `This one comes back ${howLongAgo(due, state.now()).replace(/^in (\d+) days$/, `on ${day(due)}`)}.`),
      h('div', { class: 'row-buttons' }, button('Next', () => done(right), { class: 'main', 'data-key': 'next-question' }), button('Read why', () => openLesson(q.lesson), { class: 'plain' })));
    box.querySelector('.main').focus({ preventScroll: true });
  };
  box.append(h('h2', { tabindex: '-1' }, q.ask), h('ul', { class: 'answers' }, answers.map(a => h('li', {}, button(a, () => choose(a))))));
  return box;
}

// A round of questions in one box. Used by the Practice page and by "Test yourself."
function round(list, again) {
  const box = h('div', { class: 'practice' }), missed = []; let i = 0;
  const step = () => {
    if (i >= list.length) {
      const right = list.length - missed.length;
      fill(box, h('h2', { tabindex: '-1', class: 'round-over' }, right === list.length ? (list.length === 1 ? 'You’ve got it.' : `All ${list.length}. Nice work.`) : `${right} of ${list.length}`),
        missed.length > 0 && h('p', { class: 'reading' }, missed.length === 1 ? 'The one you missed comes back tomorrow. That’s how it sticks.' : `The ${missed.length} you missed come back tomorrow. That’s how they stick.`),
        missed.length > 0 && h('ul', { class: 'lines' }, missed.map(q => h('li', {}, button([lessonById(q.lesson).title, icon('next', 20)], () => openLesson(q.lesson), { class: 'line' })))),
        again && h('div', { class: 'row-buttons' }, button('Five more', again, { class: 'main' }), h('a', { class: 'plain', href: '#/tips' }, 'Read some tips')));
    } else fill(box, list.length > 1 && h('p', { class: 'kicker' }, `${i + 1} of ${list.length}`), ask(list[i], right => { if (!right) missed.push(list[i]); i++; step(); }));
    box.querySelector('h2')?.focus({ preventScroll: true });
  };
  step();
  return box;
}
const openPractice = list => sheet({ title: 'Test yourself', body: () => round(list) });
// Drawing the screen again (a turned phone, another tab) or coming back to it goes on with the same round. After the last question, coming back starts a new one.
let going = null;
export function practiceScreen() {
  if (going && (going.isConnected || !going.querySelector('.round-over'))) return { title: 'Practice', back: '#/learn', body: [going] };
  const box = going = h('div'), start = () => { fill(box, round(pickFive(), start)); scrollTo(0, 0); };
  start();
  return { title: 'Practice', back: '#/learn', body: [box] };
}
