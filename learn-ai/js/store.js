// What the app remembers, kept in this browser only: nothing is sent anywhere.

const KEY = 'the-next-word-1';
const blank = () => ({ done: {}, at: {}, cards: {}, kept: {} }); // a new one each time, so nothing old can hide in it
const read = (text) => { try { return { ...blank(), ...JSON.parse(text || '{}') }; } catch { return blank(); } };
let data = blank();
export let saving = true;

// Some private windows don't let a page save. Find out at the start, so the app can say so.
try { data = read(localStorage.getItem(KEY)); localStorage.setItem(`${KEY}-try`, '1'); localStorage.removeItem(`${KEY}-try`); } catch { saving = false; }

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(data)); saving = true; } catch { saving = false; }
}

// Another tab changed something: use the newest.
addEventListener('storage', (e) => { if (e.key === KEY) data = read(e.newValue); });

export const today = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000);

export const store = {
  isDone: (id) => Boolean(data.done[id]),
  doneCount: () => Object.keys(data.done).length,
  finish(id) { data.done[id] = today(); delete data.at[id]; save(); },
  place: (id) => data.at[id] || 0,
  setPlace(id, step) { if (step) data.at[id] = step; else delete data.at[id]; data.last = id; save(); },
  last: () => data.last,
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
  forget() { data = blank(); try { localStorage.removeItem(KEY); } catch { /* nothing was saved */ } },
};

const WAIT = [0, 1, 3, 7, 16, 35]; // days until a question comes back
export const isDue = (card) => !card || today() - card.day >= WAIT[card.box];
