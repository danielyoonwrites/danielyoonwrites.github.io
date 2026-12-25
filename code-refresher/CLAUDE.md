# Code refresher (a working name)

A little app for relearning HTML, CSS and JavaScript: short lessons where you type real code and the app checks whether it works, five-question practice on the terms, and a list of the terms with their MDN pages. No AI, no accounts, no server.

- Read `SPEC.md` (what it does and the rules), `DECISIONS.md` (choices and reasons) and `PROGRESS.md` (where it stands).
- Plain files, no build step: `index.html`, `style.css`, `app.js` (the screens, saving, running code), `lessons.js` (every lesson with its checks), `terms.js` (the words), `runner.html` (where the learner's code runs). The code should stay a good example of what the lessons teach, because it can be read as one.
- After changing any of them, raise the `?v=` numbers in `index.html` and at the top of `app.js`.
- `runner.html` runs in an `<iframe sandbox="allow-scripts allow-forms">`. Never add `allow-same-origin`: the learner's code could then reach the app and the rest of the website. Its security line (CSP) also stops it from loading or sending anything. Don't loosen either one.
- The browser may run that frame together with the app, so a loop that never ends froze everything. `guard()` in `runner.html` stops it from inside. Keep it.
- A lesson's checks test what the code does (sizes, colors, what a click changes), not how it's written, so any right answer passes. When you add a lesson, add near misses and other right answers to `more` in `tests/app-test.mjs`.
- Every fact comes from MDN. Its site is blocked in Claude's cloud sessions; its source is at `raw.githubusercontent.com/mdn/content/main/files/en-us/...`. Say things in the app's own words: MDN's text has a license that asks for credit and sharing alike (CC BY-SA 2.5).
- The dates in "Newer features" come from the npm package `web-features`.
- Checks: `node code-refresher/tests/app-test.mjs` (every lesson and screen, in a test browser) and `node code-refresher/tests/check-mdn.mjs` (every MDN link).
- Its own look (the box model picture from a browser's developer tools), not Moon jar or Celadon night: `SPEC.md`, "The look."
