// “Walk me through it”: a new project for somebody who has never run one. Eleven screens with one question on each, why it matters, and an example.
// The reasons come from the tips (lessons.js), so each one has its source behind “The full tip.” What's said along the way is saved in the draft
// (`guide`, see store.js), and charter.js puts it on one page. The dates, the ways of working, the tasks and the making of the plan are the same ones
// as in the short way (home.js).

import { h, button, link, icon, rich, day, count, toast, copyText, goInstead, behind } from './ui.js?v=10';
import { openLesson } from './learn.js?v=10';
import { wayList, result, nextQuestion } from './ways.js?v=10';
import { listStep, stage } from './draft.js?v=10';
import { piecesOf, listOf, pageOf, pageText, guideNotes, isMe, GIVES } from './charter.js?v=10';
import { GUIDE, soFar, notThisStep, startOverButton, whenFields, whenDone, howOf, madeOf, makePlan } from './home.js?v=10';
import * as state from './state.js?v=10';

const LAST = 11, NEEDED = [1, 9, LAST];          // the steps that can't be skipped
const none = { on: true, at: 1, why: '', out: '', say: '', touches: '', gives: '', arrive: '', steps: '', firm: '', risks: [] };
let allWays = false;          // somebody wanted to see all four ways of working

// Why it matters, on yellow, like every tip in the app
const tip = (text, lesson) => h('aside', { class: 'tip walk-tip' }, h('p', {}, rich(text)), lesson && h('div', { class: 'tip-buttons' }, button('The full tip', () => openLesson(lesson), { class: 'plain', 'data-key': 'full-tip' })));
const field = (name, example, el, hint) => h('label', { class: 'field' }, h('span', { class: 'field-name' }, name), hint && h('span', { class: 'hint' }, hint), example && h('span', { class: 'hint' }, 'For example: ', example), el);
const line = (value, input, props) => h('input', { type: 'text', autocomplete: 'off', value, ...props, on: { input: e => input(e.target.value) } });
const lines = (value, input, props) => h('textarea', { rows: 3, class: 'fits', value, ...props, on: { input: e => input(e.target.value) } });

export function guideScreen(step) {
  const other = notThisStep(step, GUIDE); if (other) return other;
  const fromPage = behind() === `${GUIDE}/${LAST}`;          // somebody tapped a line on the last step to change it, and goes back there right after
  const all = soFar(), { d, keep, again } = all, g = { ...none, ...d.guide }, set = change => { Object.assign(g, change); keep({ guide: g }); }, setAgain = change => { set(change); dispatchEvent(new Event('redraw')); };
  const to = n => { set({ on: true, at: n }); allWays = false; if (fromPage) history.back(); else location.hash = `${GUIDE}/${n}`; };
  const next = (go = () => to(step + 1)) => h('div', { class: 'row-buttons' }, button(fromPage ? 'Back to the page' : 'Next', go, { class: 'main', 'data-key': 'next' }));
  const head = [h('p', { class: 'kicker' }, `Step ${step} of ${LAST}`, !NEEDED.includes(step) && '. You can skip this one.'), h('div', { class: 'walk-bar', 'aria-hidden': 'true' }, h('i', { style: { width: `${step / LAST * 100}%` } }))];
  const screen = (title, ...body) => ({ title, back: step === 1 ? '#/' : step === 2 ? GUIDE : `${GUIDE}/${step - 1}`, exact: step > 1 && !fromPage, body: [head, ...body] });

  if (step === 1) return screen('What’s the project?',
    h('p', { class: 'reading gap' }, 'One question on each screen. Only the name and the tasks are needed. The examples all come from one project, painting a spare room.'),
    tip('Write down the reason, too. When you have to choose between two ways of doing something, the reason settles it.', 'why'),
    h('form', { on: { submit: e => { e.preventDefault(); if (!d.name.trim()) { toast('Give it a name first.'); return e.target.querySelector('input').focus(); } to(2); } } },
      field('Name', 'Paint the spare room', line(d.name, name => keep({ name, guide: Object.assign(g, { on: true }) }), { maxlength: 80, enterkeyhint: 'next', 'data-key': 'name' })),
      field('Why are you doing it?', 'so that my sister can stay over in March', lines(g.why, why => set({ why }), { rows: 2, maxlength: 600, 'data-key': 'why' })),
      h('div', { class: 'row-buttons' }, h('button', { type: 'submit', class: 'main', 'data-key': 'next' }, fromPage ? 'Back to the page' : 'Next'), startOverButton(d))),
    h('p', { class: 'aside' }, 'Done this before? ', button('Use the short way', () => { if (state.draft()) set({ on: false }); goInstead('#/new'); }, { class: 'plain', 'data-key': 'short' }), '. It has four steps.'));

  if (step === 2) return screen('How will you know it’s done?',
    tip('Say this before you list any tasks. Until you can say when you’re finished, you can’t tell which tasks belong on the list.', 'done'),
    field('It’s done when…', 'the walls are blue and a guest can sleep in there', lines(d.goal, goal => keep({ goal }), { maxlength: 600, 'data-key': 'goal' }), 'Something a friend could check just by looking.'), next());

  if (step === 3) return screen('What’s not part of it?',
    tip('The line around the work is called the [scope|scope]. Without it, small extras keep getting added while the date stays the same. That’s [scope creep|scope-creep].', 'edges'),
    field('We won’t…', 'paint the ceiling', lines(g.out, out => set({ out }), { maxlength: 1000, 'data-key': 'out' }), 'Things people might expect, one on each line.'), next());

  if (step === 4) return screen('Who’s part of it?',
    tip('Somebody who has to approve it, pay for it, or live with it can stop it late if nobody asked them early. They’re called [stakeholders|stakeholder]. One of them should have the final say.', 'people'),
    field('Who has the final say?', 'Me, or somebody’s name', line(g.say, say => set({ say }), { maxlength: 40, 'data-key': 'say' }), 'One person, even if several of you talk it over.'),
    field('Who else does it touch?', 'the landlord, who has to say yes to the color', lines(g.touches, touches => set({ touches }), { maxlength: 1000, 'data-key': 'touches' }), 'Whoever helps, uses it, pays for it, or lives with it. One on each line.'), next());

  if (step === 5) return screen('When can you work on it?',
    tip('Only put in a date that’s really fixed, like a wedding or the day you move out. The app works out all the others from your tasks, and tells you if they fit.', 'fixed'), whenFields(d, all), next(() => whenDone(d, all, () => to(6))));

  if (step === 6) return screen('If it gets tight, what gives first?',
    tip('Time, money, and the amount of work pull on each other. It’s called the [triple constraint|triple-constraint]. Settle now which one can change, and ask whoever has the final say if they agree.', 'gives'),
    h('ul', { class: 'way-list' }, Object.entries(GIVES).map(([k, [name, means]]) => h('li', { class: k === g.gives ? 'on' : null }, button([h('span', { class: 'way-name' }, h('strong', {}, name)), h('span', { class: 'way-fits' }, means)], () => setAgain({ gives: k === g.gives ? '' : k }), { 'aria-pressed': String(k === g.gives), 'data-key': `gives-${k}` })))), next());

  if (step === 7) {
    // The last question is whether there's a date that can't move. With no due date, or with what gives first, they've said that already.
    const answers = () => ({ arrive: g.arrive, steps: g.steps, firm: g.firm || (!g.steps ? '' : !d.due || g.gives === 'date' ? 'no' : g.gives ? 'yes' : '') }), fits = result(answers()), pick = method => again({ method });
    return screen('How do you want to work?',
      tip('If you know the steps, plan them all first. If you’ll learn as you go, work in short rounds. A question or two, and the app picks a way that fits.', 'fit'),
      fits || allWays ? [fits && !allWays && fits[0] === d.method && h('p', { class: 'reading' }, h('b', {}, 'This one fits. '), fits[1]), wayList(d.method, pick, { only: !allWays }),
        !allWays && h('div', { class: 'row-buttons tight' }, button('See all four', () => { allWays = true; dispatchEvent(new Event('redraw')); }, { class: 'plain', 'data-key': 'all-ways' }), button('Ask me again', () => setAgain({ arrive: '', steps: '', firm: '' }), { class: 'plain', 'data-key': 'ask-again' }))]
        : [nextQuestion(answers(), said => { Object.assign(g, said); const r = result(answers()); again({ guide: g, ...(r && { method: r[0] }) }); }), h('p', { class: 'row-buttons tight' }, button('See all four', () => { allWays = true; dispatchEvent(new Event('redraw')); }, { class: 'plain', 'data-key': 'all-ways' }))], next());
  }

  if (step === 8) {
    const parts = piecesOf(d.list), loose = parts.filter(p => !p.name), rows = parts.filter(p => p.name), EXAMPLES = ['an empty room', 'blue walls', 'a bed for a guest'], box = h('div', { class: 'pieces' });
    const row = (p, i) => line(p.name, name => { p.name = name; keep({ list: listOf([...loose, ...rows]) }); }, { maxlength: 80, 'aria-label': `Piece ${i + 1}`, 'data-key': `piece-${i}` });
    const more = focus => { const p = { name: '', text: '' }; rows.push(p); const el = row(p, rows.length - 1); box.append(el); if (focus) el.focus(); };
    rows.forEach((p, i) => box.append(row(p, i))); while (rows.length < 3) more();
    return screen('What will you have at the end?',
      tip('Name the big pieces first, and their tasks after that. Pick things you could point to. Nobody can say when “planning” is over, but everybody can see a guest list. A piece like that is called a [deliverable|deliverable].', 'pieces'),
      h('div', { class: 'field' }, h('span', { class: 'field-name' }, 'The big pieces'), h('span', { class: 'hint' }, 'For example: ', EXAMPLES.join(', ')), box), h('p', { class: 'row-buttons tight' }, button('Add another piece', () => more(true), { class: 'plain', 'data-key': 'more' })), next());
  }

  if (step === 9) return { ...screen('What does each piece take?'), body: [head, stage(d.id) === 'ask' && tip('Start every task with a verb, like “call” or “buy.” Add how long it takes if you know. Think of the last time you did something like it, and go by how long that really took.', 'last'),
    listStep(d, howOf(d), { keep, goalAt: `${GUIDE}/2`, walk: 'One task on each line. For example: Take down the shelves, half a day', then: { label: fromPage ? 'Back to the page' : 'Next', go: () => madeOf(d).tasks.length ? to(10) : (toast(stage(d.id) === 'look' ? 'Keep at least one task.' : 'Type at least one task.'), document.querySelector('[data-key=list]')?.focus()) } })] };

  if (step === 10) {
    const rows = g.risks.map(r => ({ ...r })), box = h('div', { class: 'risks' }), its = madeOf(d).notes.filter(n => n.type === 'risk').length;
    const write = () => set({ risks: rows.filter(r => r.text.trim() || r.plan.trim()).map(r => ({ ...r })) });
    const more = (r, focus) => { const i = rows.indexOf(r), text = lines(r.text, v => { r.text = v; write(); }, { rows: 2, maxlength: 1000, 'data-key': `risk-${i}` });
      box.append(h('div', { class: 'risk-pair' }, field('What went wrong?', !i && 'the landlord said no to blue, so I had to paint it twice', text), field('If it happens, then I’ll…', !i && 'paint it white instead', lines(r.plan, v => { r.plan = v; write(); }, { rows: 2, maxlength: 1000, 'data-key': `plan-${i}` })))); if (focus) text.focus(); };
    if (!rows.length) rows.push({ text: '', plan: '' }); rows.forEach(r => more(r));
    return screen('Say it failed. What happened?',
      tip(`Pretend it’s ${d.due ? day(d.due) : 'the last day'}, and the project has failed. What went wrong? Write it down while you can still change the plan. It’s called a [premortem|premortem].`, 'premortem'),
      its > 0 && h('p', { class: 'reading' }, `The AI’s draft has ${count(its, 'risk')} in it already. Add what it can’t know.`), box, h('p', { class: 'row-buttons tight' }, button('Add another', () => { const r = { text: '', plan: '' }; rows.push(r); more(r, true); }, { class: 'plain', 'data-key': 'more' })),
      h('p', { class: 'hint gap' }, 'Is there something you can do about it now? ', link('Add it to your tasks', `${GUIDE}/9`), '.'), next());
  }

  const { tasks } = madeOf(d), page = pageOf(d, tasks), said = page.filter(([, v]) => v.length), empty = page.filter(([, v]) => !v.length), change = n => { location.hash = `${GUIDE}/${n}`; };
  return screen('Your project on one page',
    tip(isMe(g.say) ? 'This page is your [project charter|charter]. The final say is yours, so read it once as if somebody else had written it. Is anything missing?' : `This page is your [project charter|charter]. Copy it, send it to ${g.say.trim()}, and ask for a clear yes. Keep the answer.`),
    h('section', { class: 'one-page' }, h('h2', {}, d.name.trim()), h('ul', { class: 'lines' }, said.map(([name, v, at]) => h('li', {}, button([h('span', {}, h('small', {}, name), Array.isArray(v) ? v.map(x => h('span', { class: 'said' }, x)) : h('span', { class: 'said' }, v)), icon('next', 20)], () => change(at), { class: 'line', 'data-key': `page-${at}-${name}` }))))),
    empty.length > 0 && h('p', { class: 'hint left-empty' }, 'Left empty: ', empty.map(([name, , at], i) => [i > 0 && ', ', button(name.toLowerCase(), () => change(at), { class: 'plain', 'data-key': `page-${at}-${name}` })]), '.'),
    h('div', { class: 'row-buttons' }, button('Make the plan', () => { if (tasks.length) makePlan(d); else { change(9); toast('Type at least one task.'); } }, { class: 'main', 'data-key': 'make' }), button('Copy the page', async () => toast(await copyText(pageText(d, tasks)) ? 'Copied. Paste it into a message.' : 'It wouldn’t copy.'), { class: 'second', 'data-key': 'copy-page' })),
    h('p', { class: 'hint gap' }, 'The plan works out the dates, and then asks what has to wait for what.', guideNotes(d, tasks).some(n => n.type === 'decision') && ' This page goes into its notes.'));
}
