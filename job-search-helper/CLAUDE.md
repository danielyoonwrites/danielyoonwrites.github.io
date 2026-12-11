# Job search helper

Read `PROGRESS.md` first (where it stands and the next step), then `DECISIONS.md` (choices and their reasons) and `SPEC.md`.

A little app for anyone looking for work (a working name; started December 10, 2026). It suggests job titles to search for and checks a job posting against the person's own limits, with no AI, no accounts and no server. It also writes two messages a person can paste into the AI chat they already use: one checks a posting, one searches for openings. It lives in this folder and is published at https://danielyoonwrites.github.io/job-search-helper (not linked from the website and not listed in search engines while it's being tried out).

## Rules for working here

- Same rules as the website's `CLAUDE.md`: plain words for a beginner, one finished piece of work per pull request with a check Dan does, Moon jar design (in `.claude/rules/moon-jar.md`, which Claude Code loads by itself when working in this folder), phone first, and screenshots before every pull request.
- No AI and no server. The app works from its own files: `data/onet.json` (job titles and related occupations) and the questions written in `app.js`. Ask Dan before adding anything that calls a service.
- Never send what people type anywhere. Save it only in the browser (`localStorage`, key `job-search-helper`). No accounts, analytics or tracking. Words leave the page only two ways: a search link the person taps, which opens that site with the job title in it (the page says so), and a message the person copies and pastes somewhere themselves.
- Free only. Never add anything that could cost Dan money.
- Accuracy first. Every fact the app shows comes from the O*NET data or from Dan's checklist. Don't add advice, numbers or tips from memory: check the source, or leave it out. `SPEC.md` ("Facts checked") lists what was opened and what wasn't.
- Keep O*NET's credit at the bottom of the page, in the wording its license page gives, with the database's version number. Don't reword O*NET's titles or descriptions; `data/build-onet.py` only leaves columns out.
- It is not career counseling and promises no job. The check's answer is the person's own answers added up; say so plainly and never dress it up as a score.
- One thing per screen, big buttons, short sentences. No long lists: five rows, then "Show more".
- The page has a Content-Security-Policy near the top of `index.html`: it may only use its own files and Google's fonts. Put words into the page with `textContent` (the `el()` helper in `app.js` does), never as HTML, and no inline scripts or `style="..."` attributes.
- Run the saved checks after any change: `node job-search-helper/tests/app-test.mjs` from the repository folder (it must end "0 failed"). The names and employers in them are made up; keep it that way.
- Raise the `?v=` number on the links in `index.html` whenever `style.css` or `app.js` changes.
- This repository is public. Nothing about any real person's job search goes in this folder: no real postings Dan or a tester checked, no tester's name or answers.
