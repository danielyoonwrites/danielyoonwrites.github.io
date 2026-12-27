// The four ways of working: what each one is and what it fits, the step of a new project where somebody picks one, and three questions for
// whoever isn't sure. The tasks and their dates stay the same in all of them. What each one is comes from terms.js, with its source.

import { h, button, rich, sheet, closeAll } from './ui.js?v=10';
import { termById } from './terms.js?v=10';
import { openWord, openLesson } from './learn.js?v=10';

// view: what the plan looks like. fits: what somebody may be trying to do. like: this app's own examples.
export const WAYS = {
  waterfall: { name: 'Waterfall', view: 'One plan from start to finish.', fits: 'You already know the steps.', like: 'Painting a room, or moving to a new home.' },
  scrum: { name: 'Scrum', agile: true, view: 'Short rounds, called sprints.', fits: 'It’s new, and you’ll learn as you go.', like: 'Building a website, or starting a club.' },
  kanban: { name: 'Kanban', agile: true, view: 'A board with a limit.', fits: 'New work keeps coming in.', like: 'Repairs around a building, or questions from customers.' },
  hybrid: { name: 'Hybrid', view: 'Sprints inside firm dates.', fits: 'The date is firm. The steps aren’t.', like: 'A conference. The day is set, and the program keeps changing.' },
};

// The one that's picked is open: what it is, and an example. `only`: just that one.
export function wayList(now, pick, { only } = {}) {
  return [
    h('ul', { class: 'way-list' }, Object.entries(WAYS).filter(([k]) => !only || k === now).map(([k, w]) => h('li', { class: k === now ? 'on' : null },
      button([h('span', { class: 'way-name' }, h('strong', {}, w.name), w.agile && h('span', { class: 'tag' }, 'Agile')), h('span', { class: 'way-fits' }, w.fits)], () => pick(k), { 'aria-pressed': String(k === now), 'data-key': `way-${k}` }),
      k === now && h('div', { class: 'way-about' }, h('p', {}, h('b', {}, 'What it is: '), termById(k).plain), h('p', {}, h('b', {}, 'For example: '), w.like), button('The full definition', () => openWord(k), { class: 'plain', 'data-key': `define-${k}` }))))),
    h('p', { class: 'hint' }, rich(`${only ? '' : 'Scrum and Kanban are two ways to do [Agile|agile]. '}You can switch any time, and your tasks stay the same.`)),
  ];
}

// Up to three questions, and what the answers lead to: [the way, why]. `firm` is whether there's a date that can't move.
const QUESTIONS = [['arrive', 'How does the work come in?', [['one', 'It’s one project with an end'], ['stream', 'New requests keep arriving']]], ['steps', 'Do you know the steps already?', [['yes', 'Yes, most of them'], ['no', 'No, I’ll learn as I go']]], ['firm', 'Is there a date you can’t move?', [['yes', 'Yes'], ['no', 'No']]]];
export const result = a => a.arrive === 'stream' ? ['kanban', 'When work keeps arriving, a long plan is out of date by lunch. Keep a board, limit what’s going on at once, and pull the next thing when there’s room.']
  : a.steps === 'yes' ? ['waterfall', 'You know the steps, so lay them all out, find the chain that decides the date, and watch it.']
    : a.firm === 'yes' ? ['hybrid', 'The date is firm and the way there isn’t. Hold the date with milestones, and work toward it in short rounds.']
      : a.firm === 'no' ? ['scrum', 'You’ll learn as you go, so work in short rounds and change course at the end of each one.'] : null;
// The next question, for as long as the answers don't lead anywhere yet
export const nextQuestion = (answers, say) => { if (result(answers)) return null; const [key, ask, options] = QUESTIONS.find(([k]) => !answers[k]);
  return [h('p', { class: 'reading' }, ask), h('ul', { class: 'answers' }, options.map(([v, text]) => h('li', {}, button(text, () => say({ [key]: v }), { 'data-key': `${key}-${v}` }))))]; };
export function openWhich(now, use) {
  const answers = {};
  sheet({ title: 'Which one fits?', body: s => { const r = result(answers);
    return [nextQuestion(answers, a => { Object.assign(answers, a); s.draw(); }),
      r && [h('p', { class: 'big-answer' }, WAYS[r[0]].name), h('p', { class: 'reading' }, r[1]), h('p', { class: 'aside' }, 'It’s a rule of thumb. Your tasks stay the same whichever one you use, so you can switch whenever you like.'),
        h('div', { class: 'row-buttons' }, button(`${now === r[0] ? 'Keep' : 'Use'} ${WAYS[r[0]].name}`, () => closeAll(() => use(r[0])), { class: 'main' }), button('Why?', () => openLesson('fit'), { class: 'plain' }))]]; } });
}
