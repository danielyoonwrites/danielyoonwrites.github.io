# Assistant to the Project Manager: progress (updated December 26, 2026)

A planner and a trainer in one, in the folder `project-planner`. Live at https://danielyoonwrites.github.io/project-planner, and on the website since pull request 185. The rules for working on it are in `CLAUDE.md`, what it does is in `SPEC.md`, and every choice with its reason is in `DECISIONS.md`.

## Where things stand
Everything below is live, except pull request 203 until Dan merges it. Nothing is half-built.

- **The first version** (pull request 174, merged December 22, 2026): a new project in a few short steps; the plan as Waterfall, Scrum, Kanban or Hybrid with one tap; what to do today, what can't slip, and how to finish sooner; Tasks, Notes and a Coach that checks the plan; the trainer (now 62 tips, 91 terms, 42 practice questions and 40 sources); the video editor's real story as the example. A list or a table from almost anywhere can go in.
- **The AI draft** (175, December 22): "Let AI draft it" writes a first list of tasks while you watch, and you look it over before anything is added. When it can't answer, the app offers copy and paste. Both of the server's secrets are in Cloudflare. Dan made a plan with it on his phone that day: "Plan makes sense."
- **Better dates** (181, December 22): a wait counts every day on the calendar, work counts work days only, and a plan that somebody follows doesn't move by itself.
- **On the website, for everyone** (185, December 22): its name is Dan's choice, and he approved the words of its card and its note. About its look on his phone: "It's good!"
- **Write it down, then ask if it's enough** (199, December 24, his request): "Start" opens a sheet for the task, with what would be enough and a box for each day. "Ask AI if it's enough" says It's enough, Almost, Not yet, Can't tell yet, or This looks like another task, then what to do next. He tried it on his phone with a task of his own: "this is a good start."
- **His three requests after that try** (200 and 201, December 24): a new project asks "How do you want to work?" before its tasks; the AI's answer has up to two ideas that could help; each visitor gets 3 checks a day; and "Write it down" is there in every way of working.
- **What's sent, said right** (202, December 24): the first screen names both buttons that send something, and "What's sent then?" shows what goes with each.
- **"Walk me through it"** (203, December 26, his request): a button on the first screen for somebody who has never set up a project. Eleven screens with one question on each, the reason for it, and an example. At the end there's a plan, and the project on one page, which is kept in its notes. `SPEC.md` has a section on it.
- **The limits now**, a day: a visitor 2 drafts and 3 checks, all visitors together 20 and 20, Dan 10 and 20 with his passcode. Everything together stops at $60 a month.

Checked December 26, 2026, with pull request 203:
- All saved checks pass: 317 on the dates, 404 on reading and saving, 105 on the server, 296 on the trainer (200 quotations compared with their sources), and 1,049 in a test browser at 320, 360 and 1280 pixels.
- In the test browser, the walk was tried with every question answered and with only the two that are needed, ending in each of the four ways of working, left and picked up again, switched to the short way and back, and with an AI draft (a made-up answer, not the real AI).

Not checked:
- By Dan on his phone: "Walk me through it," choosing how to work, the AI's ideas, and the better dates from pull request 181.
- Whether a real beginner understands the questions. Nobody who has never run a project has tried it yet.
- The real AI with a list that has pieces and few tasks in it. It gets the same rules as before.
- What one check or one draft costs. Claude's guess is 2 to 4 cents and 4 to 8 cents; Dan's own page, https://danielyoonwrites.github.io/project-planner/#/owner, shows it.
- Safari, Firefox, the KakaoTalk in-app browser, a screen reader, how a phone opens the calendar file, how fast a big plan is on a real phone, and the copied request in a real ChatGPT, Gemini or Claude app.

Branch: `claude/quirky-goldberg-z4263v`. After pull request 203 is merged, nothing on it is missing from `main`. Then run `tests/live.mjs` once the page is at `?v=10`.

## Waiting on Dan
1. Merge pull request 203: open https://github.com/danielyoonwrites/danielyoonwrites.github.io/pull/203, "Conversation" tab, "Merge pull request," "Confirm merge."
2. Try "Walk me through it" on his phone with something he really has to do. Open https://danielyoonwrites.github.io/project-planner and reload it if it was open. With projects saved, "Walk me through it" is the line next to "Plan another." The question for him: was there a screen where he didn't know what to type? What his projects are about stays out of these notes, because the repository is public.
3. Still open from December 24: did "How do you want to work?" tell him enough to choose, and are the AI's ideas useful?
4. If he likes, a look at his API credit (https://platform.claude.com/spending/billing): no bought credits and no auto-reload means that the AI can stop but not charge him (`DECISIONS.md`, "I won't run out and get charged right?").
5. Later, one question: should the app's card on the website say that it walks a beginner through a first project, and that an AI can check your work? What it says now is still true. The card's words are settled with him, so ask before changing them.

## Next step
Ask Dan what he found when he tried "Walk me through it" ("Waiting on Dan," item 2), and fix that first. If he has nothing to change, offer one thing from `SPEC.md`, "Left for later," with a recommendation; none of them is chosen yet.

## Dead ends
- Guessing whether something was typed or pasted: it was wrong too often, and typed words went missing. What's in a box stays there, and only a tap leads on (`DECISIONS.md`, December 22, 2026, "what's in a box stays there until it's used").
- Counting a wait in work days: paint doesn't stop drying on a weekend (`DECISIONS.md`, "waiting counts every day on the calendar").
- Three ideas in the AI's answer: too long on a phone, and the third was close to filler. Telling the AI that one good idea is better than two: a stand-in then gave only one.
- Checking a visitor's daily limit from Claude's session by asking twice: its internet address changes with nearly every request, so the server sees a new visitor (`../CLOUD-NOTES.md`).
- Adding a button that sends something without looking at what the app promises elsewhere: that's how the line on the first screen was wrong for a few hours. It's all in `js/sent.js` now, and a check compares the two.
- Trying the steps in one way of working only: that's how pull request 200 went out with a button missing in two of the four. `tests/live.mjs` goes through all four.
- A style meant for one screen, written for every text box (`.field textarea`): the short way's list box shrank to two lines. The ones that grow have the class `fits` now.

## How to run and check it
- See it: from the repository folder, `python3 -m http.server 8123`, then http://127.0.0.1:8123/project-planner/. The server answers only the real website, so the AI buttons can't be tried there; the checks play the server's part.
- All checks, from the repository folder: `node project-planner/tests/get-sources.mjs FOLDER` once (the texts the trainer quotes, into a folder outside the repository), then `bash project-planner/tests/all.sh FOLDER`, about 70 seconds. It's good when no line says FAILED. Without the folder, everything but the trainer's quotations is checked.
- After a merge, once the page is new (its `?v=` number in `https://danielyoonwrites.github.io/project-planner/` is the one in `index.html` here): `node project-planner/tests/live.mjs`. It ends with "All of it works." It never asks the real AI: one real check after a change to what the AI is told is enough, because it costs Dan's credit, and he should hear about it.
- NASA's own link to its Work Breakdown Structure handbook stopped working, so the app links the copy at https://ntrs.nasa.gov/citations/20210023927.
- If the drafts or checks stop: https://danielyoonwrites.github.io/project-planner/#/owner says what went wrong last, and what to do about it. The names on Dan's screens in Cloudflare are in `../CLOUD-NOTES.md`, "Connecting a new server."
