# The Next Word (a working name)

A course for people with no experience: what a language model is, how to ask it for things, when to trust it, and how AI setups are put together (AI architecture). 36 short lessons, practice, six tools and a word list. No live AI, no accounts, no server.

- Read `SPEC.md` (the plan, and the rules for the words and the look), `DECISIONS.md` (choices and reasons) and `PROGRESS.md` (where it stands).
- Plain files, no build step. `index.html`, `style.css`, `js/app.js` (starts it, shows the screen for the address), `js/screens.js` (every screen), `js/lessons/` (the lessons, one file for each part), `js/widgets/` (the hands-on parts), `js/machines/` (the small machines: counting words, cutting text into pieces, the tiny network, meanings), `js/sources.js` (every source), `js/glossary.js` (the words), `js/store.js` (what the browser remembers), `js/path.js` (Back, and closing a lesson).
- After changing any file, run `node learn-ai/tests/new-version.mjs`. It raises the `?v=` number everywhere, so phones don't keep an old copy.
- Every fact in a lesson has a source in `js/sources.js` and the source's own words beside it (`facts`). Open the page before you write the claim. If it can't be opened, the claim doesn't go in. A study says when and on whom.
- The facts were last looked at on the date in `READ_ON` (`js/sources.js`). This field moves fast. When that date is a few months old, run `check-quotes.mjs` again, and read three things against the companies' own pages: the sizes in "How big is the desk?", the prices in "What it costs" (near the end of `js/widgets/setup.js`), and the three apps in "Your first chat" (`APPS` in `js/widgets/start.js`: names, addresses, ages, ads, the makers' names in the stores).
- Nothing on screen may pretend to be a live AI. An answer that was written for a lesson gets the label "An AI might write" (`WRITTEN` in `js/widgets/basic.js`), and the About page says so.
- A request to copy that needs something of the person's own is marked `own: true`, which adds the line about leaving out private things.
- In these notes, call a lesson by its title. Its number changes when a lesson is added.
- The security line in `index.html` lets the page load its own files and nothing else. Set styles from scripts with `el.style`, never with a `style="..."` attribute.
- Run all the checks after any change. Say so in the pull request if one couldn't run:
  - `node learn-ai/tests/content-test.mjs` (links between lessons, fair questions, the writing rules; a second)
  - `node learn-ai/tests/machines-test.mjs` (the small machines, the searches, the prices, all 5,760 ways to answer the planner; a few seconds)
  - `node learn-ai/tests/app-test.mjs` (every lesson and screen, used the way a person would; about a minute; also `WIDTH=320`, `WIDTH=1280` and `DARK=1`)
  - `node learn-ai/tests/check-quotes.mjs <a scratch folder>` (every quotation against its page; four minutes the first time)
  - `node learn-ai/tests/axe-check.mjs <path to axe.min.js>` (accessibility; the file's first lines say how to get axe)
- It's a hidden page. When Dan puts it on the website, take out the `noindex` line in `index.html` and its check in `content-test.mjs`, and follow `.claude/rules/website.md`, "Newest first."
- Its own look (a pencil), not Moon jar or Celadon night: `SPEC.md`, "The look."
