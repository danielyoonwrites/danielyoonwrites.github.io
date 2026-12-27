// All the lessons in order, with their numbers filled in.
// In lesson text, [[size]] becomes "lesson 26" and [[^size]] becomes "Lesson 26", so a number can't go stale.
import { PART1 } from './part1.js?v=1';
import { PART2 } from './part2.js?v=1';
import { PART3 } from './part3.js?v=1';
import { PART4 } from './part4.js?v=1';

export const PARTS = [
  { n: 1, title: 'What it is', about: 'Your first chat, what a language model does, and why it makes things up.' },
  { n: 2, title: 'Asking well', about: 'Get what you need in fewer tries, and know what to leave out.' },
  { n: 3, title: 'Using it well', about: 'What it’s good for, what to check, and what to keep for yourself.' },
  { n: 4, title: 'Setting it up', about: 'AI architecture: the parts, how they fit together, and when you need them.' },
];

const all = [...PART1, ...PART2, ...PART3, ...PART4];
const place = new Map(all.map((l, i) => [l.id, i + 1]));

function numbered(text) {
  return text.replace(/\[\[(\^?)([\w-]+)\]\]/g, (whole, up, id) => {
    if (!place.has(id)) throw new Error(`There’s no lesson called ${id}`);
    return `${up ? 'Lesson' : 'lesson'} ${place.get(id)}`;
  });
}

// Goes through a whole lesson, answers made by small functions included.
function walk(v) {
  if (typeof v === 'string') return numbered(v);
  if (typeof v === 'function') return (...given) => walk(v(...given));
  if (Array.isArray(v)) return v.map(walk);
  if (v && Object.getPrototypeOf(v) === Object.prototype) return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)]));
  return v;
}

export const LESSONS = all.map((l, i) => ({ ...walk(l), n: i + 1 }));
export const lesson = (id) => LESSONS.find((l) => l.id === id);
export const inPart = (n) => LESSONS.filter((l) => l.part === n);

// The questions for Practice: each lesson's own question, plus its extra ones.
export const CARDS = LESSONS.flatMap((l) => [
  ...l.steps.filter((x) => x.ask).map((x) => x.ask),
  ...(l.checks || []),
].map((c, i) => ({ ...c, id: `${l.id}/${i + 1}`, lesson: l.id })));
