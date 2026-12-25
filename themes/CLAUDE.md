# Themes (the front page in three other looks)

Home has a small "Try a different look" spot at the bottom, with three pictures. Each opens the same front page in another look: Loud (`loud.html`), Painting (`painting.html`) and Dark room (`dark.html`). Each shows the same things as Home (Dan's opening, three posts, three projects), and only the way through it changes. It began on December 21, 2026 as "Five ways in," a separate page with five rooms; Dan kept three and asked for themes on the main page instead (`DECISIONS.md`).

- Read `SPEC.md` (what each theme does and the rules they share), `DECISIONS.md` (choices and reasons) and `PROGRESS.md` (where it stands).
- Plain HTML, CSS and JavaScript, no libraries and no build step. One page per theme, and two shared files: `content.js` (the words) and `shared.css` (the reset and the "Regular site" link in the corner). The picker itself is on Home (`index.html`, `style.css`, pictures in `images/themes/`), so the website's own rules apply to it.
- The words live in one place, `content.js`, and they are Home's words exactly. No new writing in Dan's voice goes in a theme. When his opening changes, change `intro` there and cut it again into Loud's boxes (`shout`): joined, they must be the same words. When Home (`index.html`) changes, change `content.js`, then run the saved check (below): it compares them. A project whose picture shows someone else's photo carries the photo's credit in `credit`, the same line as on Home; `creditLine()` in `content.js` makes it, and every theme shows it with that project.
- Every theme must keep:
  - exactly one "Regular site" link, in the top left corner, back to Home;
  - no link to another theme, anywhere (Dan, December 21, 2026: "I don't like the ending of each leading towards the other exhibit pages"). Endings offer "The regular site" only;
  - no About (since December 21, 2026: the website's About page was removed, Dan's choice, and About came out of every theme with it; root `DECISIONS.md`). No theme links to the regular Projects or Writing page. Links that leave a theme go to the regular site's Home, his Substack, the apps themselves, and the two links in a photo credit (the photo's page and its license);
  - `<meta name="robots" content="noindex">`: a theme repeats Home's words, so search engines should list Home, not the copy;
  - the phone's Back button stepping back out one level at a time where a theme has levels (Loud);
  - a quieter version when the device asks for less motion;
  - the message for browsers with scripts turned off.
- A theme is one visit: it doesn't stick. Opening the website again shows the regular site. Themes cover the front page, not the Writing page or the Projects page.
- Each theme has its own look on purpose. None uses Celadon night or Moon jar. Loud is an original look in its own colors (black, off-white, lime and pink): never copy the look of a specific game. Dan likes Loud's feel and polish most: it is the bar for the other two.
- Painting is meant to read as Korean (Dan: "maybe a little more korean, the red sun feels a little japanese?"). No red sun. Which details read as Korean is Claude's choice from sources that could not be opened (unverified; the list and the leads are in `DECISIONS.md`); Dan is the judge.
- These pages break the website's "keep pages short on a phone" rule on purpose (`DECISIONS.md`). That is for this folder only; the picker on Home keeps to it (three pictures side by side).
- The picker's pictures are `images/themes/loud.webp`, `painting.webp` and `dark.webp`, 480 by 600 pixels. When a theme's first screen changes a lot, take a new one, the same size (how: `PROGRESS.md`).
- The saved check: `node themes/tests/check.mjs` from the repository folder (add a folder name to save screenshots there). Add to it instead of writing new scripts.
- Never show the owner's kids' faces, names or schools.
