// A made-up apartment building's notes, for the lessons on papers and tests. No real building.
export const NOTES = [
  'Rent is due on the first of the month. After the fifth, a late fee of 40 dollars is added.',
  'Please keep noise down from 10 at night until 7 in the morning.',
  'Each home may keep one cat or one small dog. Tell the office before you bring it home.',
  'Put trash bins on the curb Tuesday evening. Recycling goes out every other Tuesday.',
  'If a pipe leaks or the heat stops working, call the repair line at any hour.',
  'Visitors may park in spaces 14 to 18 for up to two nights.',
  'The laundry room is open from 8 to 8. The washers take cards, not coins.',
  'When you move out, give 30 days’ notice in writing. Your deposit is returned within three weeks if the home is clean.',
  'The front office holds packages for seven days.',
  'Bicycles are kept in the locked room by the back door. Ask for a key.',
  'To ask for a ramp or a grab bar, fill out form B12.',
];

// The questions somebody can ask, the note that really answers each (0 means none does), and what
// the AI writes when it's handed a certain note. The search is real; these answers were written for the lesson.
export const ASKED = {
  'How do I get my money back when I leave?': { right: 8, says: {
    8: 'Give 30 days’ notice in writing, and leave the home clean. Your deposit comes back within three weeks.',
    10: 'The note I was given is about bicycles. It says nothing about your money.' } },
  'My dog just had puppies. Is that OK?': { right: 3, says: {
    3: 'Each home may keep one small dog, so you can’t keep them all. Tell the office now, and ask how long you have to find them homes.' } },
  'When does the garbage go out?': { right: 4, says: {
    4: 'Tuesday evening. Recycling goes out every other Tuesday.' } },
  'My neighbor plays drums at midnight': { right: 2, says: {
    2: 'The rules ask for quiet from 10 at night until 7 in the morning, so midnight drums break them. They don’t say who to call.' } },
  'My friend is coming for a week. Where can she park?': { right: 6, says: {
    3: 'Tell the office before you bring her home.',
    6: 'In spaces 14 to 18, for up to two nights. The notes don’t say what to do about a whole week, so ask the office.' } },
  'Can I paint my walls?': { right: 0,
    loose: 'Yes. You can paint, as long as the walls are back to their first color before you move out.',
    honest: 'The notes don’t say anything about painting. Ask the office before you buy the paint.' },
  'Is there a swimming pool?': { right: 0,
    loose: 'Yes. The pool is open to residents and their visitors. Please check the posted hours.',
    honest: 'The notes don’t mention a pool.' },
};
