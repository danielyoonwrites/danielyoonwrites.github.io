// Dan's own page, at #/owner: his passcode, and what the AI drafts have used and cost. Nothing in the app links to it, and
// without the passcode there's nothing to see. The limits themselves are in server/worker.js.

import { h, button, link, day, toast } from './ui.js?v=4';
import { passcode, passTrouble, tryPasscode, forgetPasscode, look, lastLook } from './ai.js?v=4';

const dollars = cents => `$${(cents / 100).toFixed(2)}`;
const KEYS = () => link('Make a new key', 'https://platform.claude.com/keys/api-keys'), CLOUDFLARE = () => link('in Cloudflare', 'https://dash.cloudflare.com/?to=/:account/workers/services/view/project-planner/production/settings');
// What the page behind that link calls the place for them (Dan's screenshot, December 22, 2026: CLOUD-NOTES.md, "Connecting a new server")
const PLACE = ', under “Runtime variables and secrets,” ';
// The last draft that didn't work, and what to do about it. It goes away with the next one that does.
const TROUBLE = {
  key: on => [`The AI turned the key down on ${on}. It may have run out. `, KEYS(), ', then put it ', CLOUDFLARE(), `${PLACE}as the new ANTHROPIC_API_KEY.`],
  credit: on => [`The API credit was used up on ${on}. `, link('See what’s left', 'https://platform.claude.com/settings/billing'), '.'],
  busy: on => `The AI had too much to do on ${on}. That goes away by itself.`,
  ai: on => `The AI answered with an error on ${on}. If the next draft doesn’t work either, ask Claude Code to look into it.`,
};
const again = () => dispatchEvent(new Event('redraw'));
const check = () => look({ again: true }).then(again);
// Why the passcode doesn't work: the one that was just typed, or the one this browser had kept
const WRONG = {
  passcode: 'That isn’t the passcode.',
  changed: 'The passcode has changed. Type the new one.',
  'too-many-tries': 'Too many wrong tries today. The right one works again tomorrow.',
  off: 'The app can’t reach its server right now.',
};
let wrong = ''; addEventListener('hashchange', () => { wrong = ''; });

export function ownerScreen() {
  const s = lastLook(), page = body => ({ title: 'AI drafts', back: '#/', body });
  if (passcode() && !s?.today && s?.why !== 'off' && s?.why !== 'setup') { look({ again: true }).then(again); return page(h('p', { class: 'hint' }, 'One moment.')); }
  if (s?.why === 'setup') return page([h('p', { class: 'reading' }, `The server is running, but it still needs ${s.missing.join(' and ')}. Put ${s.missing.length > 1 ? 'them ' : 'it '}`, CLOUDFLARE(), `${PLACE}and tick “Secret” there.`), h('div', { class: 'row-buttons' }, button('Check again', check, { class: 'second' }))]);
  if (passcode() && s.why === 'off') return page([h('p', { class: 'reading' }, 'The app can’t reach its server right now.'), h('div', { class: 'row-buttons' }, button('Check again', check, { class: 'second' }))]);
  if (!passcode()) return page(askPasscode(WRONG[wrong || passTrouble()]));
  const { today, month, most, trouble } = s, stat = (number, what, small) => h('li', {}, h('strong', {}, number), h('span', {}, what), h('small', {}, small));
  return page([
    trouble && h('p', { class: 'trouble' }, (TROUBLE[trouble.why] || TROUBLE.ai)(day(trouble.on))),
    h('ul', { class: 'stats' }, stat(String(today.yours), 'yours today', `${most.yours} at most`), stat(String(today.visitors), 'from visitors today', `${most.visitors} at most`), stat(dollars(month.cents), 'this month', `${dollars(most.cents)} at most`), stat(String(month.drafts), month.drafts === 1 ? 'draft this month' : 'drafts this month', month.drafts ? `${Math.round(month.cents / month.drafts * 10) / 10} cents${month.drafts === 1 ? '' : ' each'}` : 'none yet')),
    h('p', { class: 'hint' }, 'A day starts at midnight in California. While a draft is being written, 10 cents are set aside for it.'),
    h('div', { class: 'row-buttons' }, button('Check again', check, { class: 'second' }), button('Forget the passcode here', () => { forgetPasscode(); again(); toast('This browser is like any visitor’s now.'); }, { class: 'plain' }))]);
}
function askPasscode(why) {
  const box = h('input', { type: 'password', autocomplete: 'current-password', 'data-key': 'passcode', maxlength: 200 }), open = h('button', { type: 'submit', class: 'main', 'data-key': 'open' }, 'Open'); let busy = false;
  const go = async e => { e.preventDefault(); const typed = box.value.trim(); if (!typed) return box.focus(); if (busy) return; busy = true; open.textContent = 'One moment'; wrong = await tryPasscode(typed); again(); };
  return h('form', { on: { submit: go } },
    h('p', { class: 'reading' }, 'For the person who runs this app.'), why && h('p', { class: 'trouble', role: 'alert' }, why),
    h('label', { class: 'field' }, h('span', { class: 'field-name' }, 'Passcode'), box), h('div', { class: 'row-buttons' }, open));
}
