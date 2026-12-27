// Going from screen to screen. Every screen has its own address after the #, and every step of a lesson does too,
// so the phone's Back button goes back one step. Closing a lesson goes back to the list it was opened from,
// and not through every step again.

// Each entry in the browser's history gets a number (n). A lesson's entries also remember the list they came from (from).
let now = history.state?.n !== undefined ? history.state : { n: 0, lesson: location.hash.startsWith('#/lesson/') };
if (history.state?.n === undefined) history.replaceState(now, '');
let instead = false, near = false;

// Called after the address has changed. Says whether it's somewhere new, or somewhere they'd been.
export function arrived(isLesson) {
  const been = history.state?.n !== undefined;
  const before = now;
  if (been) now = history.state;
  else {
    now = { n: instead ? before.n : before.n + 1, near };
    if (isLesson) { now.lesson = true; now.from = before.lesson ? before.from : instead ? undefined : before.n; }
    history.replaceState(now, '');
  }
  instead = near = false;
  return been ? 'back' : 'new';
}
export const here = () => now.n;

export function go(hash, how = {}) { near = Boolean(how.near); location.hash = hash; }
export function goInstead(hash) { instead = true; location.replace(hash); }

// Close a lesson: to the list it was opened from, or if it was opened by a link, to the list above it.
export function leave(above) {
  if (now.from !== undefined && now.from < now.n) history.go(now.from - now.n); else goInstead(above);
}
// The Back button on a lesson's screen: the step before.
export function stepBack(hash) { if (now.near) history.back(); else goInstead(hash); }
