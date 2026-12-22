# Project planner: progress (updated December 22, 2026)

A planner and a trainer in one ("Project planner" is a working name). Live at https://danielyoonwrites.github.io/project-planner. Not linked from the website yet, and search engines are asked not to list it. Read `SPEC.md`, `DECISIONS.md` and `CLAUDE.md`.

## Where it stands
- **The first version** (pull request 174, merged December 22, 2026): a new project in three short steps; the plan as Waterfall, Scrum, Kanban or Hybrid with one tap; what to do today, what can't slip, and how to finish sooner; Tasks, Notes and a Coach that checks the plan; the trainer with 60 tips, 90 terms, 42 practice questions and 38 sources; the video editor's real story as the example.
- **The AI inside the app** (pull request 175, merged December 22, 2026, Dan's "a"): "Let AI draft it" writes a first list of tasks while you watch, and you look it over before anything is added. 2 free drafts a day for each visitor, 20 for all of them together, 10 for Dan with his passcode, and a stop at $60 a month. It works once the two secrets below are in Cloudflare; until then the app offers copy and paste.
- **The dates, worked out better** (pull request 181). A wait counts every day on the calendar: paint that dries for 2 days from a Friday evening is dry on Sunday, and the next task starts on Monday. Work still counts work days only. And a plan that somebody follows doesn't move by itself, neither its finish nor the days to spare, whether they tick things off in the morning or in the evening. The order of what's left stays, too, unless a better one turns up. The reasons are in the last eight entries of `DECISIONS.md`.
- **Six fresh looks**: an AI that hadn't seen the code looked for problems, four times at the AI drafting and twice at the new dates. It found twelve, ten, eight, ten, twelve and twelve in the app, none in the spending limits (only the first two looks were at the server, too). All are fixed but two, which stay on purpose: "1 week" of work that's switched to Waiting stays 5 days, and the app offers 7; and business days become calendar days by a rule of thumb.
- **Lists**: a list or a table from almost anywhere can go in, and nothing from it goes missing without a word.
- **Checks**, all passing on December 22, 2026: 314 on the dates (with thousands of made-up projects), 364 on reading and saving, 81 on the server, 824 in a test browser at 320, 360 and 1280 pixels, 290 on the trainer. To test the checks themselves, mistakes are put into the code on purpose, one at a time (257 of them on December 22, 2026): a check has to notice each one.
- **Longer tests, by a script**: 7,500 made-up plans, followed day by day to the end, and no finish was ever later than on the first morning. 60,000 odd plans, and none stopped the app. And more than 4,000 random taps, typed words and pasted lists in two open tabs: it found one lost line, now fixed, and nothing typed has gone missing since.
- **Tried out**: sixteen projects drafted by helpers in Claude's session, standing in for the real AI with exactly its words (`DECISIONS.md`, "what the AI is told").
- **Not checked**: a real draft, its time and its cost (the server in Dan's account answers, but it has no key yet); a real phone, and how fast the plan is there; Safari and Firefox; the KakaoTalk in-app browser; a screen reader; how a phone opens the calendar file; the copied request in a real ChatGPT, Gemini or Claude app.

## Waiting on Dan
1. **The setup of the AI, once** (under way since December 22, 2026, in a chat of its own). Done: the server is connected in Cloudflare, its folder is set, and it answers in its own words. Left are its two secrets. The names on his screens are in `CLOUD-NOTES.md`, "Connecting a new server."
   1. The passcode: one of his own, four or more random words with at least 12 letters in all. In Cloudflare its name is `PASSCODE`.
   2. The key. Open https://platform.claude.com/keys/api-keys and choose "Create key." If it first offers other ways to connect, choose "Somewhere else." Name it `project-planner`. "Linked account": himself. "Scope": the default workspace. Expiration: "Never," so it can't run out without a word. (These names are from Anthropic's help pages, read December 22, 2026; nobody has seen the screens yet.) That tab stays open until the key is in Cloudflare. Its name there is `ANTHROPIC_API_KEY`.
   3. Then https://project-planner.danyoonsignup.workers.dev says: "The Project planner’s server is running. Both secrets are in place." Until then it says which one is missing.
2. **Merge the new dates**: https://github.com/danielyoonwrites/danielyoonwrites.github.io/pull/181, "Merge pull request," then "Confirm merge." A check for his phone is in the pull request.
3. **The check of the AI on his phone** (Chrome):
   1. Open https://danielyoonwrites.github.io/project-planner/#/owner, type the passcode, and tap "Open." It says "0 yours today."
   2. Open https://danielyoonwrites.github.io/project-planner and tap "Plan a project" ("Plan another," if there's a project already). Type the name of something he really has to do and what done looks like, tap "Next," set the day it's due, and tap "Next."
   3. Tap "Let AI draft it." The parts appear one after another. Then it says "Here’s a draft," and under it how long it took and what it cost. Those two numbers are worth sending to Claude.
   4. Open a part, leave one task out, and tap "Make the plan." Does the plan make sense?
   5. Tap "Look at a real one" on the first screen, then "Scrum," "Kanban," "Hybrid," "Waterfall": the tasks stay the same, and the plan looks different each time.
4. The questions below, one at a time.

## Open questions, one at a time
1. The name. Dan's idea (December 22, 2026): "maybe a name like: Assistant to the Regional Manager" ("Joke from the office"). Claude recommends "Assistant to the Project Manager." Two more to choose from: "Days to Spare" and "What Comes First." Looked up the same day, in search results only: an AI helper on GitHub is already called "Assistant to the Regional Manager" (https://github.com/Chandramani/atrm). Nothing turned up with exactly one of the other three names; the closest is Deloitte's "Assistant Project Manager." The trademark office's own database wasn't searched.
2. The words for its card on the Projects page.
3. The look: what he likes and what he doesn't.

## Next step
**On the website, for everyone** (Dan, December 22, 2026: "I want this on the portfolio site, i want everyone to see it because it is impressive"): the name and the card's words, settled with him in chat first (`.claude/rules/website.md`). Then the card, at the top of the Projects page, because the newest app goes first (`CLAUDE.md`), with a picture and a "How I built it" note, and the `noindex` line in `index.html` comes out. Its address stays, whatever name he picks.

Then whatever Dan finds on his phone. Later ideas are in `SPEC.md`, "Left for later."

## How to run and check it
- See it: from the repository folder, `python3 -m http.server 8123`, then http://127.0.0.1:8123/project-planner/. The server answers only the real website, so the AI button can't be tried there; the checks play the server's part.
- All checks: the commands are in `CLAUDE.md`. They can run at the same time; together they take about a minute.
- The trainer's sources aren't kept in the repository: `get-sources.mjs` downloads them. NASA's own link to its Work Breakdown Structure handbook stopped working, so the app links the copy at https://ntrs.nasa.gov/citations/20210023927.
- If the drafts stop: https://danielyoonwrites.github.io/project-planner/#/owner says what went wrong last, and what to do about it.
