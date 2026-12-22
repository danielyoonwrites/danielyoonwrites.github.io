# Project planner (a working name)

An app and a trainer in one, for anyone with a project and a date. You type what needs doing; the app works out when each thing happens, shows what can't slip and what can wait, and switches between Waterfall, Scrum, Kanban and a mix. Along the way it explains why, one tip at a time, each with its source.

- Read `SPEC.md` (what it does and the rules), `DECISIONS.md` (choices and reasons) and `PROGRESS.md` (where it stands).
- Plain files, no build step, no server, no accounts: `index.html`, `style.css` and small modules in `js/`. Plans are saved in the visitor's own browser (`localStorage`, key `project-planner:v1`). The security line in `index.html` (CSP) keeps the page from sending anything anywhere.
- Every date comes from `js/engine.js`, by plain arithmetic. An AI may draft tasks, never dates.
- Where things are: `engine.js` (dates), `read.js` (reads a typed or pasted list, writes the request for an AI, the plan as text, the calendar file), `store.js` (checks and saves), `coach.js` (the plan check and when a tip shows), `state.js` (the one way to change a project: `change(id, fn)`), `ui.js` (the small pieces every screen uses), `app.js` (addresses and tabs), one file per screen (`home`, `plan`, `tasks`, `notes`, `learn`), `actions.js` (what buttons do), and the content: `lessons.js`, `terms.js`, `practice.js`, `sources.js`, `example.js`.
- Text goes on the page only through `h()` and `fill()`, never as HTML made from something typed.
- After any change to a file in `js/` or to `style.css`, run `node project-planner/tests/new-version.mjs`. It raises the `?v=` number in every import, so no phone mixes old files with new ones.
- Checks, from this folder: `node tests/engine-test.mjs`, `node tests/parts-test.mjs`, `node tests/new-version.mjs --check`, and `node tests/app-test.mjs` (a test browser; add part names, like `work fit`, to run only those).
- The trainer's sources: `node tests/get-sources.mjs FOLDER` downloads them, then `node tests/check-trainer.mjs FOLDER` compares every quotation with the source's own text. Run both after changing a tip, a term or a source.
- Every tip and term says who says so, with a link. Quotation marks only for words copied from a source someone opened. What no source says is labeled as this app's own pick.
- The example is the real story of the video editor. Never add anything to it that didn't happen; what was filled in for the plan is listed under "What's real here?"
- Its own look ("Red pen, blue pen"), not Moon jar or Celadon night: see `SPEC.md`, "The look."
