// What the app remembers, kept in this browser only: nothing is sent anywhere.

const KEY = 'the-next-word-1';
const EMPTY = { done: {}, at: {}, cards: {}, kept: {}, tried: {} };
let data = { ...EMPTY };
export let saving = true;

try { data = { ...EMPTY, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { data = { ...EMPTY }; }

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(data)); saving = true; } catch { saving = false; }
}
save();

// Another tab changed something: use the newest.
addEventListener('storage', (e) => { if (e.key === KEY) { try { data = { ...EMPTY, ...JSON.parse(e.newValue || '{}') }; } catch { /* keep what we have */ } } });

export const today = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000);

export const store = {
  isDone: (id) => Boolean(data.done[id]),
  doneCount: () => Object.keys(data.done).length,
  finish(id) { data.done[id] = today(); delete data.at[id]; save(); },
  place: (id) => data.at[id] || 0,
  setPlace(id, step) { if (step) data.at[id] = step; else delete data.at[id]; data.last = id; save(); },
  last: () => data.last,
  tried: (id) => Boolean(data.tried[id]),
  setTried(id, yes) { if (yes) data.tried[id] = today(); else delete data.tried[id]; save(); },
  // Things the person writes: their requests, their standing instructions, their plan.
  kept: (name) => data.kept[name],
  keep(name, value) { if (value === undefined) delete data.kept[name]; else data.kept[name] = value; save(); },
  // Practice: each question sits in a box from 0 (missed) to 5, and comes back later the higher it is.
  card: (id) => data.cards[id],
  answer(id, right) {
    const was = data.cards[id] || { box: 0 };
    data.cards[id] = { box: right ? Math.min(5, was.box + 1) : 0, day: today() };
    save();
  },
  all: () => JSON.parse(JSON.stringify(data)),
  forget() { data = JSON.parse(JSON.stringify(EMPTY)); save(); },
};

const WAIT = [0, 1, 3, 7, 16, 35]; // days until a question comes back
export const isDue = (card) => !card || today() - card.day >= WAIT[card.box];
