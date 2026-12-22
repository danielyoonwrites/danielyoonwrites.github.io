# Project planner: progress (updated December 22, 2026)

A planner and a trainer in one ("Project planner" is a working name). Live at https://danielyoonwrites.github.io/project-planner. Not linked from the website yet, and search engines are asked not to list it. Read `SPEC.md`, `DECISIONS.md` and `CLAUDE.md`.

## Where it stands
- **The first version** (pull request 174, merged December 22, 2026): a new project in three short steps; the plan as Waterfall, Scrum, Kanban or Hybrid with one tap; what to do today, what can't slip, and how to finish sooner; Tasks, Notes and a Coach that checks the plan; the trainer with 60 tips, 90 terms, 42 practice questions and 38 sources; the video editor's real story as the example.
- **The AI inside the app** (pull request 175, merged December 22, 2026, Dan's "a"): "Let AI draft it" writes a first list of tasks while you watch, and you look it over before anything is added. 2 free drafts a day for each visitor, 20 for all of them together, 10 for Dan with his passcode, and a stop at $60 a month. It works: both secrets have been in Cloudflare since that day. When it can't answer, the app offers copy and paste.
- **The dates, worked out better** (pull request 181, merged December 22, 2026). A wait counts every day on the calendar: paint that dries for 2 days from a Friday evening is dry on Sunday, and the next task starts on Monday. Work still counts work days only. And a plan that somebody follows doesn't move by itself, neither its finish nor the days to spare, whether they tick things off in the morning or in the evening. The order of what's left stays, too, unless a better one turns up. The reasons are in the last eight entries of `DECISIONS.md`.
- **Six fresh looks**: an AI that hadn't seen the code looked for problems, four times at the AI drafting and twice at the new dates. It found twelve, ten, eight, ten, twelve and twelve in the app, none in the spending limits (only the first two looks were at the server, too). All are fixed but two, which stay on purpose: "1 week" of work that's switched to Waiting stays 5 days, and the app offers 7; and business days become calendar days by a rule of thumb.
- **Lists**: a list or a table from almost anywhere can go in, and nothing from it goes missing without a word.
- **Checks**, all passing on December 22, 2026: 317 on the dates (with thousands of made-up projects), 370 on reading and saving, 81 on the server, 831 in a test browser at 320, 360 and 1280 pixels, 290 on the trainer. To test the checks themselves, mistakes are put into the code on purpose, one at a time (more than 260 of them on December 22, 2026): a check has to notice each one.
- **Longer tests, by a script**: 7,500 made-up plans, followed day by day to the end, and no finish was ever later than on the first morning. 60,000 odd plans, and none stopped the app. And more than 4,000 random taps, typed words and pasted lists in two open tabs: it found one lost line, now fixed, and nothing typed has gone missing since.
- **Tried out**: sixteen projects drafted by helpers in Claude's session, standing in for the real AI with exactly its words (`DECISIONS.md`, "what the AI is told").
- **With the real AI**, December 22, 2026: the first draft came back in 11.8 seconds ("Clean out the garage," tried as a visitor by another of Dan's sessions): 25 tasks in 7 parts, with 5 guesses and 4 risks. Then Dan made a plan with it on his phone: "Plan makes sense." After pull request 181 went online, one more as a visitor, a fence with a permit: 26 tasks in 16.2 seconds, and "10 business days" for the permit became 14 days on the calendar.
- **Not checked**: what a draft costs (Dan's own page shows it); the new dates on a real phone, and how fast a big plan is there; Safari and Firefox; the KakaoTalk in-app browser; a screen reader; how a phone opens the calendar file; the copied request in a real ChatGPT, Gemini or Claude app.

## Waiting on Dan
1. The questions below, one at a time.
2. If he likes, the new dates on his phone: two short checks, in pull request 181 under "How to check it." Claude did both on the live page the same day, in a test browser.

## Open questions, one at a time
1. The name. Dan's idea (December 22, 2026): "maybe a name like: Assistant to the Regional Manager" ("Joke from the office"). Asked the same day, with a picture of each: A "Assistant to the Project Manager" (Claude's pick), B his idea, C "Days to Spare," which is what a plan says at the top. Opened the same day: a small AI agent on GitHub is already called "Assistant to the Regional Manager" (https://github.com/Chandramani/atrm), and the U.S. trademark office's search has no results for any of the three as an exact phrase (https://tmsearch.uspto.gov/search/search-information). Seen in search results only: Deloitte's "Assistant Project Manager." Cut: "What Comes First," because the App Store has "Which Thing First?" (https://apps.apple.com/us/app/id416983558). None of the names was tested on readers. An "A" that came in while Claude was working was meant for another chat, so the question is still open.
2. The words for its card on the Projects page.
3. The look: what he likes and what he doesn't.

## Next step
**On the website, for everyone** (Dan, December 22, 2026: "I want this on the portfolio site, i want everyone to see it because it is impressive"): the name and the card's words, settled with him in chat first (`.claude/rules/website.md`). Then the card, at the top of the Projects page, because the newest app goes first (`CLAUDE.md`), with a picture and a "How I built it" note, and the `noindex` line in `index.html` comes out. Its address stays, whatever name he picks.

Rehearsed in a separate copy on December 22, 2026, with every check passing; nothing of it is on the website or in this branch yet. The planner goes first on the Projects page and in its notes, first of Home's three cards, on the middle phone, and first in the three other looks, and the video editor leaves Home. What the rehearsal showed: a long name needs two lines in the app's header at 320 pixels (more room above and below, both lines about the same length); wider side margins from 440 pixels on keep the app's mark clear of the round corner of Home's phone; and `check-projects-page.mjs` ends with "96 passed, 0 failed" with nine projects.

Then whatever Dan finds on his phone. Later ideas are in `SPEC.md`, "Left for later."

## How to run and check it
- See it: from the repository folder, `python3 -m http.server 8123`, then http://127.0.0.1:8123/project-planner/. The server answers only the real website, so the AI button can't be tried there; the checks play the server's part.
- All checks: the commands are in `CLAUDE.md`. They can run at the same time; together they take about a minute.
- The trainer's sources aren't kept in the repository: `get-sources.mjs` downloads them. NASA's own link to its Work Breakdown Structure handbook stopped working, so the app links the copy at https://ntrs.nasa.gov/citations/20210023927.
- If the drafts stop: https://danielyoonwrites.github.io/project-planner/#/owner says what went wrong last, and what to do about it. The names on Dan's screens in Cloudflare are in `CLOUD-NOTES.md`, "Connecting a new server."
