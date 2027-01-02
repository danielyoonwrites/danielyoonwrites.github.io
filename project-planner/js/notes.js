// Notes: decisions, risks, issues, changes and plain notes.

import { h, button, link, icon, rich, fold, choices, sheet, dateBox, day, toast, closeAll } from './ui.js?v=10';
import { cleanNote, LONGEST } from './store.js?v=10';
import { planFor } from './engine.js?v=10';
import { tipContext } from './coach.js?v=10';
import { tipStrip } from './plan.js?v=10';
import * as state from './state.js?v=10';

const KINDS = {
  issue: ['Issue', 'Issues', 'Something is wrong right now.', 'What’s wrong, and what does it hold up?'],
  risk: ['Risk', 'Risks', 'Something might go wrong.', 'This may happen, so that would follow.'],
  decision: ['Decision', 'Decisions', 'What was decided, and why.', 'What was decided? Why?'],
  change: ['Change', 'Changes', 'What moved, and the reason.', 'What changed, and why?'],
  note: ['Note', 'Notes', 'Anything else worth keeping.', 'Write it down before it’s gone.'],
};
const size = n => { const x = n.chance * n.impact; return x >= 6 ? 'big' : x >= 3 ? 'medium' : 'small'; };

function noteRow(p, n) {
  const about = [day(n.on), n.who, n.type === 'risk' && `chance ${n.chance}, impact ${n.impact}, a ${size(n)} risk`, n.closed && (n.type === 'issue' ? 'solved' : 'closed')].filter(Boolean).join(', ');
  return h('li', { class: n.closed ? 'closed' : '' }, button([h('span', {}, h('span', { class: 'note-text' }, n.text), h('small', {}, about)), icon('next', 20)], () => openNote(p.id, { id: n.id }), { class: 'line', 'data-key': `note-${n.id}` }));
}
export function notesScreen(id) {
  const p = state.project(id), now = state.now();
  const sorted = { issue: (a, b) => a.closed - b.closed || b.on.localeCompare(a.on), risk: (a, b) => a.closed - b.closed || b.chance * b.impact - a.chance * a.impact };
  return { title: p.name, back: '#/', project: p, tab: 'notes', body: [
    tipStrip(id, 'notes', tipContext(p, planFor(p, now), now)),
    h('p', { class: 'field-name' }, 'Write something down'),
    h('div', { class: 'chips' }, Object.entries(KINDS).map(([k, [one]]) => button(one, () => openNote(id, { type: k }), { class: 'chip', 'data-key': `add-${k}` }))),
    !p.notes.length ? h('p', { class: 'empty' }, 'Nothing here yet. After a meeting or a big choice, write one line: what was decided, and why.')
      : Object.entries(KINDS).map(([k, [, many]]) => { const list = p.notes.filter(n => n.type === k).sort(sorted[k] || ((a, b) => b.on.localeCompare(a.on))); if (!list.length) return null; const open = list.filter(n => !n.closed);
        return fold(`notes-${id}-${k}`, h('strong', {}, many), h('ul', { class: 'lines' }, list.map(n => noteRow(p, n))), { open: ['issue', 'risk'].includes(k) && open.length > 0 || p.notes.length < 6, extra: String(list.length), cls: 'wide' }); })] };
}

export function openNote(pid, { id, type = 'note', text = '' } = {}) {
  const p = state.project(pid), now = state.now(), was = p.notes.find(n => n.id === id);
  let n = was ? { ...was } : { ...cleanNote({ type, text: text || 'x', on: now }), text }, gone = false;
  const set = change => { n = { ...cleanNote({ ...n, ...change, text: n.text || 'x' }), text: n.text }; s.draw(); };
  const area = h('textarea', { rows: 4, value: n.text, maxlength: LONGEST, 'aria-label': 'What happened', on: { input: e => { n.text = e.target.value; } } });
  const level = (label, key, words) => h('div', { class: 'field' }, h('span', { class: 'field-name' }, label), choices(label, words.map((w, i) => [i + 1, w]), n[key], v => set({ [key]: v }), { key }));
  const s = sheet({ title: KINDS[n.type][0], body: () => [
    h('p', { class: 'hint' }, KINDS[n.type][2]), h('label', { class: 'field' }, h('span', { class: 'field-name' }, KINDS[n.type][3]), area),
    n.type === 'risk' && [level('How likely is it?', 'chance', ['1 Low', '2 Medium', '3 High']), level('How much would it hurt?', 'impact', ['1 Low', '2 Medium', '3 High']),
      h('p', { class: `exposure ${size(n)}` }, rich(`${n.chance} × ${n.impact} = ${n.chance * n.impact}. `), n.chance * n.impact >= 6 ? 'That’s a big one, so give it a plan today.' : n.chance * n.impact >= 3 ? 'Keep an eye on it.' : 'Good to know, and nothing to do for now.'),
      h('label', { class: 'field' }, h('span', { class: 'field-name' }, 'If it happens, then I’ll…'), h('span', { class: 'hint' }, rich('A [contingency plan|contingency-plan]. Easier to make today than on the day.')), h('textarea', { rows: 2, value: n.plan || '', maxlength: LONGEST, 'data-key': 'plan', on: { input: e => { n.plan = e.target.value; } } }))],
    n.type === 'issue' && was?.plan && h('label', { class: 'field' }, h('span', { class: 'field-name' }, 'The plan you made for this'), h('textarea', { rows: 2, value: n.plan || '', maxlength: LONGEST, 'data-key': 'plan', on: { input: e => { n.plan = e.target.value; } } })),
    ['issue', 'change', 'risk', 'decision'].includes(n.type) && h('label', { class: 'field' }, h('span', { class: 'field-name' }, { issue: 'Who’s on it?', change: 'Who agreed?', risk: 'Who’s watching it?', decision: 'Who decided?' }[n.type]), h('input', { type: 'text', maxlength: 40, value: n.who, 'data-key': 'who', on: { input: e => { n.who = e.target.value; } } })),
    h('label', { class: 'field' }, h('span', { class: 'field-name' }, 'When'), dateBox('When', n.on, v => { n.on = v; }, { required: true, 'data-key': 'on' })),
    n.link && link('Where it happened', n.link, { class: 'plain' }),
    was && h('div', { class: 'row-buttons' },
      n.type === 'risk' && !n.closed && button('It happened: make it an issue', () => { n = { ...cleanNote({ ...n, type: 'issue', on: now, text: n.text || 'x' }), text: n.text }; s.box.querySelector('h2').textContent = 'Issue'; s.draw(); }, { class: 'second' }),
      ['issue', 'risk'].includes(n.type) && button(n.closed ? 'Open it again' : n.type === 'issue' ? 'Mark it solved' : 'It can’t happen any more', () => set({ closed: !n.closed }), { class: 'second' }),
      button('Delete', () => { gone = true; closeAll(() => { const r = state.change(pid, x => ({ ...x, notes: x.notes.filter(y => y.id !== n.id) })); toast('Deleted.', ['Undo', r.undo]); }); }, { class: 'plain danger' }))],
    foot: () => h('p', {}, h('span', {}, ''), button(was ? 'Close' : 'Save', () => { if (!was && (!n.text.trim() || n.text === text)) return area.focus(); s.close(); }, { class: 'main' })),
    onClose: () => {
      const kept = cleanNote({ ...n, text: n.text.trim() || was?.text }), untouched = was ? JSON.stringify(kept) === JSON.stringify(was) : n.text === text;       // it can open with the first words already there: those alone aren't a note
      if (gone || !kept.text || untouched) return;
      const r = state.change(pid, x => ({ ...x, notes: was ? x.notes.map(y => y.id === n.id ? kept : y) : [kept, ...x.notes] })); toast(was ? 'Saved.' : 'Saved in Notes.', ['Undo', r.undo]);
    } });
  if (!was) { area.focus(); area.setSelectionRange(n.text.length, n.text.length); }
  return s;
}
