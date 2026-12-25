# Assistant to the Project Manager: progress (updated December 22, 2026)

A planner and a trainer in one, in the folder `project-planner`. Live at https://danielyoonwrites.github.io/project-planner, and on the website since pull request 185. Read `SPEC.md`, `DECISIONS.md` and `CLAUDE.md`.

## Where it stands
- **The first version** (pull request 174, merged December 22, 2026): a new project in three short steps; the plan as Waterfall, Scrum, Kanban or Hybrid with one tap; what to do today, what can't slip, and how to finish sooner; Tasks, Notes and a Coach that checks the plan; the trainer with 60 tips, 90 terms, 42 practice questions and 38 sources; the video editor's real story as the example.
- **The AI inside the app** (pull request 175, merged December 22, 2026, Dan's "a"): "Let AI draft it" writes a first list of tasks while you watch, and you look it over before anything is added. 2 free drafts a day for each visitor, 20 for all of them together, 10 for Dan with his passcode, and a stop at $60 a month. It works: both secrets have been in Cloudflare since that day. When it can't answer, the app offers copy and paste.
- **The dates, worked out better** (pull request 181, merged December 22, 2026). A wait counts every day on the calendar: paint that dries for 2 days from a Friday evening is dry on Sunday, and the next task starts on Monday. Work still counts work days only. And a plan that somebody follows doesn't move by itself, neither its finish nor the days to spare, whether they tick things off in the morning or in the evening. The order of what's left stays, too, unless a better one turns up. The reasons are in the last eight entries of `DECISIONS.md`.
- **On the website, for everyone** (pull request 185, merged December 22, 2026; Dan: "i want everyone to see it because it is impressive"): first on the Projects page, with a "How I built it" note, and first on Home and in the three themes. Its name is his choice, and he approved the words of its card and its note. They answer his own objection, "maybe not knowing what it does?" (root `DECISIONS.md`). Search engines may list it now, and a shared link says that it's a planning app. Minutes after the merge, Claude went through the steps of Dan's check on the live site, in a test browser at phone size: all of them work, and the server says its new name. Then Dan was asked to do them on his phone and to say what he thinks of the look: "It's good!"
- **Six fresh looks**: an AI that hadn't seen the code looked for problems, four times at the AI drafting and twice at the new dates. It found twelve, ten, eight, ten, twelve and twelve in the app, none in the spending limits (only the first two looks were at the server, too). All are fixed but two, which stay on purpose: "1 week" of work that's switched to Waiting stays 5 days, and the app offers 7; and business days become calendar days by a rule of thumb.
- **Lists**: a list or a table from almost anywhere can go in, and nothing from it goes missing without a word.
- **Checks**, all passing on December 22, 2026: 317 on the dates (with thousands of made-up projects), 373 on reading and saving, and on what the website says about it, 81 on the server, 831 in a test browser at 320, 360 and 1280 pixels, 290 on the trainer. To test the checks themselves, mistakes are put into the code on purpose, one at a time (more than 260 of them on December 22, 2026): a check has to notice each one.
- **Longer tests, by a script**: 7,500 made-up plans, followed day by day to the end, and no finish was ever later than on the first morning. 60,000 odd plans, and none stopped the app. And more than 4,000 random taps, typed words and pasted lists in two open tabs: it found one lost line, now fixed, and nothing typed has gone missing since.
- **Tried out**: sixteen projects drafted by helpers in Claude's session, standing in for the real AI with exactly its words (`DECISIONS.md`, "what the AI is told").
- **With the real AI**, December 22, 2026: the first draft came back in 11.8 seconds ("Clean out the garage," tried as a visitor by another of Dan's sessions): 25 tasks in 7 parts, with 5 guesses and 4 risks. Then Dan made a plan with it on his phone: "Plan makes sense." After pull request 181 went online, one more as a visitor, a fence with a permit: 26 tasks in 16.2 seconds, and "10 business days" for the permit became 14 days on the calendar.
- **Not checked**: what real people make of its card; what a draft costs (Dan's own page shows it); the new dates on a real phone, and how fast a big plan is there; Safari and Firefox; the KakaoTalk in-app browser; a screen reader; how a phone opens the calendar file; the copied request in a real ChatGPT, Gemini or Claude app.

## Waiting on Dan
One question at a time, before anything is drawn or built:
1. A real moment: which task was he on, what would he have written down, and what did he want to know? Asked December 24, 2026. His answer is also the first test for the AI. What the project is about stays out of these notes: the repository is public.
2. Then the limits. Every look the AI takes costs money, like a draft, so how many a day for him and for visitors is his decision.

If he likes, two short checks of the new dates on his phone, in pull request 181 under "How to check it."

## Next step
Write down what you're doing on each task, and let an AI look at it. Dan, December 24, 2026, after using the app: "I think, at least when I use it, I need more functionality. Like for each step, I should be able to record it in the app, like what I'm doing when it asks me to do a task, and maybe AI could help me see if that is good, if I need to do more, if that is what I should be doing etc"

What the app has now (checked in the code that day): a task has one "Notes" box, but it's inside "More" on the task's own sheet, and nothing leads there when you tap "Start" or "Done." The AI never sees it: it gets the project's name, what done looks like, the dates, the names of the tasks, and what's typed in the draft's box (`js/ask.js`, `about`). It can write a list, and that's all it can do.

Other ideas are in `SPEC.md`, "Left for later."

## How to run and check it
- See it: from the repository folder, `python3 -m http.server 8123`, then http://127.0.0.1:8123/project-planner/. The server answers only the real website, so the AI button can't be tried there; the checks play the server's part.
- All checks: the commands are in `CLAUDE.md`. They can run at the same time; together they take about a minute.
- The trainer's sources aren't kept in the repository: `get-sources.mjs` downloads them. NASA's own link to its Work Breakdown Structure handbook stopped working, so the app links the copy at https://ntrs.nasa.gov/citations/20210023927.
- If the drafts stop: https://danielyoonwrites.github.io/project-planner/#/owner says what went wrong last, and what to do about it. The names on Dan's screens in Cloudflare are in `CLOUD-NOTES.md`, "Connecting a new server."
