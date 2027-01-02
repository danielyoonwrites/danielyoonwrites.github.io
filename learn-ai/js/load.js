// Loads the bigger files only when a lesson needs them, and only once.
import { readBooks } from './machines/nextword.js?v=1';
import { loadList } from './machines/pieces.js?v=1';
import { readMeanings } from './machines/meaning.js?v=1';

const once = {};
const file = (name) => new URL(`../data/${name}?v=1`, import.meta.url);

async function get(name, how) {
  const res = await fetch(file(name));
  if (!res.ok) throw new Error(`${name}: ${res.status}`);
  return res[how]();
}

function keep(name, make) {
  if (!once[name]) once[name] = make().catch((e) => { delete once[name]; throw e; });
  return once[name];
}

export const books = () => keep('books', async () => readBooks(await get('two-books.txt', 'text')));
export const pieces = () => keep('pieces', () => loadList(file('pieces.gz')));
export const meanings = () => keep('meanings', async () => readMeanings(await get('meanings.json', 'json')));
export const noteWords = () => keep('notes', async () => readMeanings(await get('note-words.json', 'json')));
export const towns = () => keep('towns', async () => (await get('towns.txt', 'text')).trim().split('\n'));
