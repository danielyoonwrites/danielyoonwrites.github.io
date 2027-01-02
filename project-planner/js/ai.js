// The one place where this app sends anything: to its own small server (server/worker.js), which asks the AI.
// Something typed goes out only when somebody taps “Let AI draft it” or “Ask AI if it’s enough.” Asking how many are left sends nothing that was typed.

import { centsFor } from './ask.js?v=10';

export const SERVER = 'https://project-planner.danyoonsignup.workers.dev';
const send = (where, body, more = {}) => fetch(SERVER + where, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), ...more });

// ---------- The passcode ----------
// Only Dan has one, typed in at #/owner. It's kept once the server has said it's right, and apart from the plans, so it never ends up in a backup file.
const PASS = 'project-planner:passcode';
let pass = '', trouble = ''; try { pass = localStorage.getItem(PASS) || ''; } catch { /* this browser doesn't let pages save */ }
const keepPass = v => { pass = v; try { if (v) localStorage.setItem(PASS, v); else localStorage.removeItem(PASS); } catch { /* then it's gone when the page closes */ } };
// Why a passcode that worked before doesn't right now. Until it does again, this browser gets what any visitor gets.
//   changed          the server has another one now, so this one is forgotten
//   too-many-tries   ten wrong ones came from this connection today, from anybody. It's kept for tomorrow.
export const passTrouble = () => trouble;
export const passcode = () => trouble ? '' : pass;
export function forgetPasscode() { keepPass(''); trouble = ''; forget(); }

// ---------- How many are left ----------
// What the server said last: { left, why } for drafts, the same for looks at somebody's work in `checks`, and for Dan the numbers, too.
// `why` says why there's none left: you, everyone, month or credit (used up), setup (a secret is missing), off (no answer at all).
let known = null, asking = null;
export const lastLook = () => known;
const learn = said => known = { ...said, at: performance.now() }, forget = () => { known = asking = null; };          // an answer that's still on its way is old, too
async function ask(where, body) {
  const signal = AbortSignal.timeout?.(10000);
  try { const said = await (await (body ? send(where, body, { signal }) : fetch(SERVER + where, { signal }))).json(); if (Number.isInteger(said.left)) return said; } catch { /* no answer */ }
  return { left: 0, why: 'off' };
}
async function count() {
  if (pass) {
    const said = await ask('/owner', { passcode: pass }); trouble = { passcode: 'changed', 'too-many-tries': 'too-many-tries' }[said.why] || '';
    if (!trouble) return said; if (trouble === 'changed') keepPass('');
  }
  return ask('/status');
}
// What it said counts for five minutes. When there was no answer, it asks again after 20 seconds.
export function look({ again = false } = {}) {
  if (known && !again && performance.now() - known.at < (known.why === 'off' ? 2e4 : 3e5)) return Promise.resolve(known);
  if (!asking) { const mine = asking = count().then(said => { if (asking === mine) { asking = null; learn(said); } return known; }); }
  return asking;
}
// Tries a passcode that was just typed. Gives back '' when it's right, or why it isn't: passcode, too-many-tries, setup or off.
export async function tryPasscode(typed) {
  const said = await ask('/owner', { passcode: typed });
  if (said.today) { keepPass(typed); trouble = ''; }
  if (said.today || said.why === 'setup') { forget(); learn(said); }
  return said.today ? '' : said.why;
}

// ---------- One answer ----------
// Reads the AI's events out of whatever pieces the network brings (https://platform.claude.com/docs/en/build-with-claude/streaming).
// `got` fills up with how much was used and how it stopped. No word about how it stopped means that it broke off.
export function listener({ onTitle = () => {}, onText = () => {} } = {}) {
  let rest = ''; const got = { stop: '', usage: {} };
  const event = e => {
    if (e.type === 'message_start') got.usage = { ...e.message.usage };
    else if (e.type === 'content_block_delta' && e.delta.type === 'text_delta') onText(e.delta.text);
    else if (e.type === 'content_block_delta' && e.delta.type === 'thinking_delta' && e.delta.thinking.trim()) onTitle(e.delta.thinking.trim());
    else if (e.type === 'message_delta') { got.stop = e.delta.stop_reason; got.usage = { ...got.usage, ...e.usage }; }
  };
  const take = piece => { const lines = (rest + piece).split('\n'); rest = lines.pop(); for (const l of lines) if (l.startsWith('data:')) { let e; try { e = JSON.parse(l.slice(5)); } catch { continue; } event(e); } };
  return { take, got };
}

// Asks, and hands the answer on as it's written. Gives back { end, seconds, cents }, and `why` when the AI never began. `end` is
//   done       cut: it ran out of room       declined: the AI said no       lost: it broke off       stopped       none
// `stop` is an AbortController. 45 seconds without a sound from the server count as broken off (while it thinks, the AI sends
// something about once a second). They're counted in ticks and not on the clock, so a phone that slept for a while doesn't give up as it wakes.
const QUIET = 45;
export const getDraft = (project, how) => getAnswer('/draft', { project }, how);
export const getCheck = (work, how) => getAnswer('/check', { work }, how);
async function getAnswer(where, what, { stop, onTitle, onText }) {
  const began = performance.now(), stopped = () => stop.signal.aborted && stop.signal.reason !== 'quiet'; let still = 0;
  const watch = setInterval(() => { if ((still += 5) >= QUIET) stop.abort('quiet'); }, 5000), after = more => { clearInterval(watch); return { seconds: Math.round((performance.now() - began) / 1000), cents: null, ...more }; };
  let answer = null; try { answer = await send(where, { ...what, ...(passcode() ? { passcode: passcode() } : {}) }, { signal: stop.signal }); } catch { /* no answer, or somebody tapped Stop */ }
  forget();                                     // it may have counted, even without an answer: the next look asks how many are left now
  if (!answer) return after({ end: stopped() ? 'stopped' : 'none', why: 'off' });
  if (!answer.ok) {
    let why = 'server'; try { why = (await answer.json()).error || why; } catch { /* it didn't say */ }
    if (where === '/draft' && ['you', 'everyone', 'month', 'credit'].includes(why)) learn({ left: 0, why });
    return after({ end: 'none', why });
  }
  const { take, got } = listener({ onTitle, onText }), reader = answer.body.getReader(), words = new TextDecoder();
  try { for (;;) { const { value, done } = await reader.read(); if (done) break; still = 0; take(words.decode(value, { stream: true })); } } catch { /* the connection broke off, or somebody tapped Stop */ }
  return after({ end: stopped() ? 'stopped' : !got.stop ? 'lost' : got.stop === 'refusal' ? 'declined' : got.stop === 'max_tokens' ? 'cut' : 'done', cents: got.stop ? centsFor(got.usage) : null });
}
