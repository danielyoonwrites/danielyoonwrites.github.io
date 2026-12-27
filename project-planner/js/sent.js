// “What’s sent?”: the one place that says what goes to the AI, and when. If a new button ever sends something, it belongs
// in here, and in the line on the first screen, "Where your plans are kept" (home.js).

import { h, link, sheet } from './ui.js?v=10';

const BUTTONS = {
  draft: ['Let AI draft it', ['The project’s name, and what done looks like', 'Its dates and work days', 'The pieces and tasks you’ve typed so far', 'The names of the tasks that are on its list already']],
  check: ['Ask AI if it’s enough', ['The project’s name, and what done looks like', 'This task, what would be enough, and its note', 'What you wrote down for it, the newest 8,000 letters', 'The names of the tasks right before and after it', 'The AI’s last answer about it']],
};
const list = things => h('ul', { class: 'dots' }, things.map(x => h('li', {}, x)));

// which: 'draft' or 'check', next to one of the buttons. Without it, both.
export const openSent = which => sheet({ title: 'What’s sent?', body: () => [
  (which ? [BUTTONS[which]] : Object.values(BUTTONS)).map(([name, things], i) => [h('p', { class: i ? 'reading gap' : 'reading' }, `${i ? 'When' : 'Nothing by itself. When'} you tap “${name},” only this:`), list(things)]),
  h('p', { class: 'reading gap' }, 'It goes to this app’s own server, and from there to Claude, an AI made by Anthropic.'),
  h('p', { class: 'reading gap' }, `This app doesn’t keep any of it. It only counts the ${{ draft: 'drafts', check: 'checks' }[which] || 'drafts and checks'}, with a scrambled code of your internet connection that changes every day.`),
  h('p', { class: 'reading gap' }, 'Anthropic keeps it for 30 days, or longer if its safety checks flag something, and says it won’t train an AI on it without permission. ', link('Read that on Anthropic’s page', 'https://platform.claude.com/docs/en/manage-claude/api-and-data-retention'), '.'),
  h('p', { class: 'reading gap' }, h('b', {}, 'So leave out anything private,'), ' like a password or somebody’s health.')] });
