// Checks the trainer: every lesson, term, question and source.
//
//   node project-planner/tests/check-trainer.mjs            the links between them (no internet needed)
//   node project-planner/tests/check-trainer.mjs FOLDER     and every quotation, word for word, against its source
//
// FOLDER holds one text file per source, named after its id (nasa.txt, scrum.txt). get-sources.mjs downloads them.

import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { SOURCES, GROUPS, sourceLink, sourceLine } from '../js/sources.js';
import { STAGES, LESSONS } from '../js/lessons.js';
import { TERMS, TERM_GROUPS } from '../js/terms.js';
import { QUESTIONS, GAPS, PRACTICE_SOURCES } from '../js/practice.js';

let passed = 0; const failed = [];
const check = (name, ok, more = '') => { if (ok) passed++; else failed.push(`${name}${more ? ': ' + more : ''}`); };
const none = (name, list) => check(name, !list.length, list.slice(0, 8).join(' | '));

const lessonIds = new Set(LESSONS.map(l => l.id)), termIds = new Set(TERMS.map(t => t.id));
const stageIds = new Set(STAGES.map(s => s.id)), groupIds = new Set(TERM_GROUPS.map(g => g.id));
const twice = list => list.filter((x, i) => list.indexOf(x) !== i);

// ---------- Everything points at something that exists ----------
none('two lessons with the same id', twice(LESSONS.map(l => l.id)));
none('two terms with the same id', twice(TERMS.map(t => t.id)));
none('two terms with the same name', twice(TERMS.map(t => t.word.toLowerCase())));
none('two questions with the same id', twice(QUESTIONS.map(q => q.id)));
none('a lesson in a stage that doesn’t exist', LESSONS.filter(l => !stageIds.has(l.stage)).map(l => l.id));
none('a stage without lessons', STAGES.filter(s => !LESSONS.some(l => l.stage === s.id)).map(s => s.id));
none('a term in a group that doesn’t exist', TERMS.filter(t => !groupIds.has(t.group)).map(t => t.id));
none('a lesson that uses a word the list doesn’t have', LESSONS.flatMap(l => l.words.filter(w => !termIds.has(w)).map(w => `${l.id} → ${w}`)));
none('a question about a lesson that doesn’t exist', QUESTIONS.filter(q => !lessonIds.has(q.lesson)).map(q => q.id));
none('a lesson without a source', LESSONS.filter(l => !l.says?.length).map(l => l.id));
none('a term without a source', TERMS.filter(t => !t.says?.length).map(t => t.id));
none('a lesson with something missing', LESSONS.filter(l => !l.title || !l.why || !l.try).map(l => l.id));
none('a term with something missing', TERMS.filter(t => !t.word || !t.plain).map(t => t.id));
none('a question without three different answers', QUESTIONS.filter(q => new Set(q.answers).size !== 3 || !q.because).map(q => q.id));
check('the gaps between questions grow', GAPS.every((g, i) => !i || g > GAPS[i - 1]));

const quotes = [
  ...LESSONS.flatMap(l => l.says.map(q => ({ ...q, where: `lesson ${l.id}` }))),
  ...TERMS.flatMap(t => t.says.map(q => ({ ...q, where: `term ${t.id}` }))),
  ...PRACTICE_SOURCES.map(q => ({ ...q, where: 'practice' })),
];
none('a quotation from a source that isn’t listed', quotes.filter(q => !SOURCES[q.from]).map(q => `${q.where} → ${q.from}`));
none('a listed source that nothing uses', Object.keys(SOURCES).filter(id => !quotes.some(q => q.from === id)));
none('a source in a group that doesn’t exist', Object.entries(SOURCES).filter(([, s]) => !GROUPS.includes(s.group)).map(([id]) => id));
none('a PDF quotation without its page', quotes.filter(q => SOURCES[q.from]?.pdf && !q.page).map(q => q.where));
none('a link that isn’t https', Object.entries(SOURCES).filter(([, s]) => !s.url.startsWith('https://')).map(([id]) => id));
none('a source line or link that comes out wrong', quotes.filter(q => /undefined|null/.test(sourceLink(q) + sourceLine(q))).map(q => q.where));

// ---------- The house style ----------
const mine = [
  ...LESSONS.flatMap(l => [l.title, l.why, l.try, l.note].filter(Boolean).map(text => ({ where: l.id, text }))),
  ...TERMS.flatMap(t => [t.word, t.plain, t.note].filter(Boolean).map(text => ({ where: t.id, text }))),
  ...QUESTIONS.flatMap(q => [q.ask, q.because, ...q.answers].map(text => ({ where: q.id, text }))),
  ...STAGES.flatMap(s => [s.title, s.about].map(text => ({ where: s.id, text }))),
];
const words = text => text.trim().split(/\s+/).length;
none('an exclamation mark', mine.filter(m => m.text.includes('!')).map(m => m.where));
none('a straight quote or apostrophe', mine.filter(m => /["']/.test(m.text)).map(m => m.where));
none('a dash used as a pause', mine.filter(m => /[—]|\s[–-]\s/.test(m.text)).map(m => m.where));
none('a reason too long for a phone (over 65 words)', LESSONS.filter(l => words(l.why) > 65).map(l => `${l.id} ${words(l.why)}`));
none('a “try this” that’s too long (over 34 words)', LESSONS.filter(l => words(l.try) > 34).map(l => `${l.id} ${words(l.try)}`));
none('a definition that’s too long (over 40 words)', TERMS.filter(t => words(t.plain) > 40).map(t => `${t.id} ${words(t.plain)}`));
none('a lesson title that’s too long (over 11 words)', LESSONS.filter(l => words(l.title) > 11).map(l => `${l.id} ${words(l.title)}`));

// ---------- The quotations, word for word ----------
const folder = process.argv[2];
if (folder) {
  const flat = s => s.replace(/[‘’]/g, '\'').replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim();
  const saved = new Map();
  const load = id => {
    if (!saved.has(id)) { const file = join(folder, `${id}.txt`); saved.set(id, existsSync(file) ? readFileSync(file, 'utf8').split('\f').map(flat) : null); }
    return saved.get(id);
  };
  let compared = 0, pages = 0; const missing = new Set();
  for (const q of quotes) {
    const text = load(q.from);
    if (!text) { missing.add(q.from); continue; }
    compared++;
    const wanted = flat(q.text);
    // A quotation may run over the end of a page, so the whole text counts too.
    const on = text.map((p, i) => p.includes(wanted) ? i + 1 : 0).filter(Boolean);
    const found = on.length || flat(text.join(' ')).includes(wanted);
    check(`${q.where}, ${q.from}: not in the source, word for word`, found, `“${q.text}”`);
    if (found && q.page && text.length > 1) { pages++; check(`${q.where}, ${q.from}: on another page`, on.includes(q.page), `says ${q.page}, found on ${on.join(', ')}`); }
  }
  none('a source with no saved text', [...missing]);
  console.log(`${compared} quotations compared with their sources, ${pages} of them on their exact page.`);
} else console.log('Links only. To compare the quotations too, give the folder of source texts (see get-sources.mjs).');

console.log(`${LESSONS.length} lessons, ${TERMS.length} words, ${QUESTIONS.length} questions, ${Object.keys(SOURCES).length} sources, ${quotes.length} quotations.`);
if (failed.length) console.log('\nFAILED\n' + failed.map(f => '  ' + f).join('\n'));
console.log(`\n${passed} passed, ${failed.length} failed`);
process.exitCode = failed.length ? 1 : 0;
