# Assistant to the Project Manager: progress (updated December 24, 2026)

A planner and a trainer in one, in the folder `project-planner`. Live at https://danielyoonwrites.github.io/project-planner, and on the website since pull request 185. The rules for working on it are in `CLAUDE.md`, what it does is in `SPEC.md`, and every choice with its reason is in `DECISIONS.md`.

## Where things stand
Everything below is live, except pull request 202 until Dan merges it. Nothing is half-built.

- **The first version** (pull request 174, merged December 22, 2026): a new project in a few short steps; the plan as Waterfall, Scrum, Kanban or Hybrid with one tap; what to do today, what can't slip, and how to finish sooner; Tasks, Notes and a Coach that checks the plan; the trainer with 60 tips, 90 terms, 42 practice questions and 38 sources; the video editor's real story as the example. A list or a table from almost anywhere can go in.
- **The AI draft** (175, December 22): "Let AI draft it" writes a first list of tasks while you watch, and you look it over before anything is added. When it can't answer, the app offers copy and paste. Both of the server's secrets are in Cloudflare. Dan made a plan with it on his phone that day: "Plan makes sense."
- **Better dates** (181, December 22): a wait counts every day on the calendar, work counts work days only, and a plan that somebody follows doesn't move by itself.
- **On the website, for everyone** (185, December 22): its name is Dan's choice, and he approved the words of its card and its note. About its look on his phone: "It's good!"
- **Write it down, then ask if it's enough** (199, December 24, his request): "Start" opens a sheet for the task, with what would be enough and a box for each day. "Ask AI if it's enough" says It's enough, Almost, Not yet, Can't tell yet, or This looks like another task, then what to do next. He tried it on his phone with a task of his own: "this is a good start."
- **His three requests after that try** (200, December 24): a new project asks "How do you want to work?" before its tasks, with a short explanation of each way, its full definition, and "Which one fits?"; the AI's answer has up to two ideas that could help; and each visitor gets 3 checks a day.
- **"Write it down" in every way of working** (201, December 24): it was missing on a started task in the Scrum and Hybrid plans.
- **What's sent, said right** (202): the first screen said that nothing is sent "unless you ask the AI for a draft." Since pull request 199 that left out "Ask AI if it's enough." Now it names both buttons, and "What's sent then?" shows what goes with each. The handoff notes and the two scripts `tests/all.sh` and `tests/live.mjs` are in the same pull request.
- **The limits now**, a day: a visitor 2 drafts and 3 checks, all visitors together 20 and 20, Dan 10 and 20 with his passcode. Everything together stops at $60 a month.

Checked December 24, 2026, after pull request 201 was online:
- All saved checks pass: 317 on the dates, 390 on reading and saving, 105 on the server, 290 on the trainer, 925 in a test browser at 320, 360 and 1280 pixels (with pull request 202).
- `tests/live.mjs` went through the live app at phone size, once in each of the four ways of working: all of it works.
- The real AI, once after each of pull requests 199 and 200, with a made-up task as a visitor: "Not yet" both times, in 5.2 and 5.7 seconds, with next steps that fit, and the second time with two ideas made for it. Two real drafts took 11.8 and 16.2 seconds (December 22).

Not checked:
- By Dan on his phone: choosing how to work, the AI's ideas, and the better dates from pull request 181.
- What one check or one draft costs. Claude's guess is 2 to 4 cents and 4 to 8 cents; Dan's own page, https://danielyoonwrites.github.io/project-planner/#/owner, shows it.
- Safari, Firefox, the KakaoTalk in-app browser, a screen reader, how a phone opens the calendar file, how fast a big plan is on a real phone, and the copied request in a real ChatGPT, Gemini or Claude app.

Branch: `claude/quirky-goldberg-z4263v`, the last session's. After pull request 202 is merged, nothing on it is missing from `main`.

Open pull requests for this app: 202, unless Dan has merged it. After the merge, run `tests/live.mjs` once the page is at `?v=9`.

## Waiting on Dan
1. Merge pull request 202: open https://github.com/danielyoonwrites/danielyoonwrites.github.io/pull/202, "Conversation" tab, "Merge pull request," "Confirm merge."
2. Try his three requests on his phone. Open https://danielyoonwrites.github.io/project-planner, reload it if it was open, and tap "Plan another." (If it says "Finish the one you started," that opens the project he had begun.) Type a name, tap "Next" twice, and on "How do you want to work?" tap each box. Then "Next," a few tasks on lines of their own, "Make the plan," "Start" next to the first task, a line under "Today," and "Ask AI if it's enough." The question he was asked: did the four boxes tell him enough to choose? And after that: are the ideas useful? What his projects are about stays out of these notes, because the repository is public.
3. If he likes, a look at his API credit (https://platform.claude.com/spending/billing): no bought credits and no auto-reload means that the AI can stop but not charge him (`DECISIONS.md`, "I won't run out and get charged right?").
4. Later, one question: should the app's card on the website say that an AI can check your work, too? Now it says "2 free drafts a day," which is still true. The card's words are settled with him, so ask before changing them.

## Next step
Ask Dan what he found when he tried it on his phone ("Waiting on Dan," item 2), and fix that first. If he has nothing to change, offer one thing from `SPEC.md`, "Left for later," with a recommendation; none of them is chosen yet.

## Dead ends
- Guessing whether something was typed or pasted: it was wrong too often, and typed words went missing. What's in a box stays there, and only a tap leads on (`DECISIONS.md`, December 22, 2026, "what's in a box stays there until it's used").
- Counting a wait in work days: paint doesn't stop drying on a weekend (`DECISIONS.md`, "waiting counts every day on the calendar").
- Three ideas in the AI's answer: too long on a phone, and the third was close to filler. Telling the AI that one good idea is better than two: a stand-in then gave only one.
- Checking a visitor's daily limit from Claude's session by asking twice: its internet address changes with nearly every request, so the server sees a new visitor (`../CLOUD-NOTES.md`).
- Adding a button that sends something without looking at what the app promises elsewhere: that's how the line on the first screen was wrong for a few hours. It's all in `js/sent.js` now, and a check compares the two.
- Trying the steps in one way of working only: that's how pull request 200 went out with a button missing in two of the four. `tests/live.mjs` goes through all four.

## How to run and check it
- See it: from the repository folder, `python3 -m http.server 8123`, then http://127.0.0.1:8123/project-planner/. The server answers only the real website, so the AI buttons can't be tried there; the checks play the server's part.
- All checks, from the repository folder: `node project-planner/tests/get-sources.mjs FOLDER` once (the texts the trainer quotes, into a folder outside the repository), then `bash project-planner/tests/all.sh FOLDER`, about 70 seconds. It's good when no line says FAILED. Without the folder, everything but the trainer's quotations is checked.
- After a merge, once the page is new (its `?v=` number in `https://danielyoonwrites.github.io/project-planner/` is the one in `index.html` here): `node project-planner/tests/live.mjs`. It ends with "All of it works." It never asks the real AI: one real check after a change to what the AI is told is enough, because it costs Dan's credit, and he should hear about it.
- NASA's own link to its Work Breakdown Structure handbook stopped working, so the app links the copy at https://ntrs.nasa.gov/citations/20210023927.
- If the drafts or checks stop: https://danielyoonwrites.github.io/project-planner/#/owner says what went wrong last, and what to do about it. The names on Dan's screens in Cloudflare are in `../CLOUD-NOTES.md`, "Connecting a new server."
