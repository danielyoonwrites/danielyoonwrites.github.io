// Where you are in the app. Every screen has its own address (#/novel/…), so the phone's Back button goes one
// step back. Each step remembers the ones before it, so a link to a screen you came from goes back to it
// instead of piling another copy on top.
//
//   #/                          the cover
//   #/documents  #/novels       the lists
//   #/novel/ID                  a novel's front page; /chapters /idea /research /character /place are its lists,
//                               /more /record /delete its other screens
//   #/page/ID  #/diary/today    a page to write on; /notes /drafts /more and others open over it
//   #/settings
//   #/lock                      the diary's lock; /new /code /check turn it on, /passcode /renew /forgot /off /delete change it
//   #/backup                    a backup file whose diary needs a passcode
let draw = async () => {}, arrived = null;
export const now = () => location.hash || '#/';
const trail = () => history.state && Array.isArray(history.state.trail) ? history.state.trail : [];
// The screen you came from, if there is one.
export const before = () => trail()[trail().length - 1] || '';

export function start(does) {
  draw = does;
  addEventListener('popstate', () => { const drawn = draw(false); if (arrived) { arrived(drawn); arrived = null; } });
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href^="#/"]');
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault(); go(a.getAttribute('href'));
  });
  return draw(true);
}
// Goes there, and is done once it's on the screen.
export function go(to) {
  const steps = trail(), at = steps.lastIndexOf(to);
  if (to === now()) return draw(false);
  if (at >= 0) return new Promise(ok => {
    arrived = ok; history.go(at - steps.length);
    // If the browser doesn't go back, go there anyway, so no button ever stops working.
    setTimeout(() => { if (arrived === ok) { arrived = null; history.replaceState({ trail: steps.slice(0, at) }, '', to); ok(draw(false)); } }, 900);
  });
  history.pushState({ trail: [...steps, now()].slice(-40) }, '', to);
  return draw(true);
}
// The same step, with another address.
export const swap = to => history.replaceState({ trail: trail() }, '', to);
export const redraw = () => draw(false);
