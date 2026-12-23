// What a page can be, and the words for it. A document is one page. A novel has chapters, and four kinds of
// notes beside them. The diary has a page for each day.
import { fromKey, shortDate } from './dom.js';

export const KINDS = {
  chapter: { many: 'Chapters', hint: 'The novel itself', start: 'Start typing. Backspace crosses words out instead of erasing them.' },
  idea: { many: 'Ideas', hint: 'Lines, scenes, what-ifs', title: 'Idea', start: 'Type it before it gets away.' },
  research: { many: 'Research', hint: 'Facts and links', title: 'What it’s about', start: 'Type or paste what you found, and where you found it. Tap a link to open it.' },
  character: { many: 'Characters', hint: 'Who’s in it', title: 'Their name', start: 'What do they always try to do? What would they never do?' },
  place: { many: 'Places', hint: 'Where it happens', title: 'Its name', start: 'What do you see and hear there?' },
};
export const NOTES = ['idea', 'research', 'character', 'place'];
export const isNote = page => NOTES.includes(page.kind);
// Books saved by the first versions have no kind: they're novels, and their pages are chapters.
export const kindOf = book => book.id === 'diary' ? 'diary' : book.kind === 'document' ? 'document' : 'novel';
export const pageKind = (page, book) => page.date ? 'diary' : isNote(page) ? page.kind : kindOf(book) === 'document' ? 'document' : 'chapter';

export const hasWords = page => !!page && (!!page.text.trim() || page.marks.ghosts.some(g => g.text.trim()));
export const isUsed = page => !!page.title.trim() || hasWords(page);

const firstWords = text => { const line = text.trim().split('\n')[0]; return line.length > 48 ? `${line.slice(0, 46).trimEnd()}…` : line; };
export function pageName(page, book) {
  if (page.date) return shortDate(fromKey(page.date));
  const kind = pageKind(page, book), at = kind === 'chapter' ? book.order.indexOf(page.id) : -1;
  return page.title.trim() || (at >= 0 ? `Chapter ${at + 1}` : firstWords(page.text) || `Untitled ${kind}`);
}
export const bookName = book => kindOf(book) === 'diary' ? 'Diary' : book.title.trim() || `Untitled ${kindOf(book)}`;

// Web addresses in a page's text: [where it starts, where it ends, the address].
export function links(text) {
  return [...text.matchAll(/(?:https?:\/\/|www\.)[^\s<>"“”]*[^\s<>"“”.,;:!?)\]'’]/gi)]
    .map(m => [m.index, m.index + m[0].length, /^www/i.test(m[0]) ? `https://${m[0]}` : m[0]]);
}
