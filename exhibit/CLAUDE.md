# Five ways in (the exhibit)

An experiment: one website behind five doors. Each door opens a room that shows the same things as Home (Dan's opening, three posts, three projects, About), and only the way through it changes. "Five ways in" and `exhibit/` are Claude's working names; Dan hasn't chosen a name.

- Read `SPEC.md` (what each room does and the rules they share), `DECISIONS.md` (choices and reasons) and `PROGRESS.md` (where it stands).
- A hidden page for now: not in the website's menu, and every page asks search engines not to list it (`<meta name="robots" content="noindex">`). Don't link it from the website unless Dan asks.
- Plain HTML, CSS and JavaScript, no libraries and no build step. One page per room (`hall.html`, `phone.html`, `loud.html`, `painting.html`, `dark.html`), the lobby (`index.html`), and two shared files: `content.js` (the words) and `shared.css` (the reset and the "Doors" link in the corner).
- The words live in one place, `content.js`, and they are Home's words exactly. No new writing in Dan's voice goes in a room. When Home changes, change `content.js`, then run the saved check (below): it compares the two.
- Each room has its own look on purpose. None uses Celadon night or Moon jar. The loud menu is an original look in its own colors (black, off-white, lime and pink): never copy the look of a specific game.
- These pages break the website's "keep pages short on a phone" rule on purpose (`DECISIONS.md`). That is for this folder only.
- Every room must keep: the "Doors" link back to the lobby, a link to the regular site, the phone's Back button stepping back out one level at a time (where a room has levels), a quieter version when the device asks for less motion, and the message for browsers with scripts turned off.
- The saved check: `node exhibit/tests/check.mjs` from the repository folder (add a folder name to save screenshots there). Add to it instead of writing new scripts.
- Never show the owner's kids' faces, names or schools.
