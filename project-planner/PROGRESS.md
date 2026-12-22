# Project planner: progress (updated December 22, 2026)

A planner and a trainer in one ("Project planner" is a working name). Live at https://danielyoonwrites.github.io/project-planner. Not linked from the website yet, and search engines are asked not to list it. Read `SPEC.md`, `DECISIONS.md` and `CLAUDE.md`.

## Where it stands
- **The first version** (pull request 174, merged December 22, 2026): a new project in three short steps; the plan as Waterfall, Scrum, Kanban or Hybrid with one tap; what to do today, what can't slip, and how to finish sooner; Tasks, Notes and a Coach that checks the plan; the trainer with 60 tips, 89 terms, 41 practice questions and 38 sources; the video editor's real story as the example.
- **The AI inside the app** (pull request PRNUMBER, Dan's "a"): "Let AI draft it" writes a first list of tasks while you watch, and you look it over before anything is added. 2 free drafts a day for each visitor, 20 for all of them together, 10 for Dan with his passcode, and a stop at $60 a month. It works once Dan has done the setup below; until then the app offers copy and paste, as before.
- **Four fresh looks before it went out**: an AI that hadn't seen the code looked for problems, four times, and found twelve, ten, eight and ten in the app. None were in the spending limits (the last two looks were only at the app's newest changes, not at the server). All are fixed, each with a check of its own. Most of the third look's eight had one cause, the app's guessing whether a list was typed or pasted, so that part was built again from scratch, and the fourth look was at the new version (`DECISIONS.md`, December 22, 2026).
- **Lists**: a list or a table from almost anywhere can go in, and nothing from it goes missing without a word. Claude's own tests found the last few mistakes there after the fourth look, and two in getting around: a double tap that skipped a question, and a Back that could go in circles.
- **Checks**, all passing on December 22, 2026: 166 on the dates (with more than 7,000 made-up projects), 315 on reading and saving, 81 on the server, 763 in a test browser at 320, 360 and 1280 pixels, 286 on the trainer. To test the checks themselves, 331 mistakes were put into the code on purpose, one at a time: nearly nine out of ten were noticed right away, and almost all of the others led to a new check or to simpler code.
- **Random taps**: a script tapped, typed and pasted at random in two open tabs, more than 4,000 times. It found one lost line, now fixed, and since then nothing typed has gone missing.
- **Tried out**: fourteen projects drafted by helpers in Claude's session, standing in for the real AI with exactly its words (`DECISIONS.md`, "what the AI is told").
- **Not checked**: a real draft, its time and its cost; the server in Dan's own account (its checks also pass in Cloudflare's own program on Claude's computer); a real phone; Safari and Firefox; the KakaoTalk in-app browser; a screen reader; how a phone opens the calendar file; the copied request in a real ChatGPT, Gemini or Claude app.

## Waiting on Dan
Button names are from Anthropic's and Cloudflare's own help pages, read December 22, 2026. If a screen says something else, a screenshot is enough.

1. **Merge the pull request**: https://github.com/danielyoonwrites/danielyoonwrites.github.io/pull/PRNUMBER, "Merge pull request," then "Confirm merge." Nothing breaks if he stops here.
2. **The setup, once.** On the computer is easier.
   1. The key. Open https://platform.claude.com/keys/api-keys and choose "Create key." If it first offers other ways to connect, choose "Somewhere else." Name it `project-planner`. "Linked account": himself. "Scope": the default workspace. Expiration: "Never," so it can't run out without a word. Copy the key, and leave that tab open until step 4 is done.
   2. The server. Open https://dash.cloudflare.com/?to=/:account/workers-and-pages and choose "Create application," then "GitHub," then the repository `danielyoonwrites.github.io`. The name has to be exactly `project-planner`. Open "Advanced settings" and type `project-planner/server` into "Path" (another page of Cloudflare's help calls it "Root directory"). Leave the rest as it is. Choose "Deploy" (or "Save and Deploy").
   3. When it's done, open the new `project-planner`, then "Settings," then "Build," then "Branch control," and untick "Enable Preview Builds." Then only what he has merged goes online.
   4. The two secrets. Still in "Settings," under "Variables and Secrets," choose "Add." Type: "Secret." Variable name: `ANTHROPIC_API_KEY`. Value: the key. Then "Add variable." Type: "Secret." Variable name: `PASSCODE`. Value: a passcode of his own, four or more random words with at least 12 letters in all. Then "Deploy."
   5. Open https://project-planner.danyoonsignup.workers.dev. It should say: "The Project planner’s server is running. Both secrets are in place."
3. **The check on his phone** (Chrome):
   1. Open https://danielyoonwrites.github.io/project-planner/#/owner, type the passcode, and tap "Open." It says "0 yours today."
   2. Open https://danielyoonwrites.github.io/project-planner and tap "Plan a project." Type the name of something he really has to do and what done looks like, tap "Next," set the day it's due, and tap "Next."
   3. Tap "Let AI draft it." The parts appear one after another. Then it says "Here’s a draft," and under it how long it took and what it cost. Those two numbers are worth sending to Claude.
   4. Open a part, leave one task out, and tap "Make the plan." Does the plan make sense?
   5. Tap "Look at a real one" on the first screen, then "Scrum," "Kanban," "Hybrid," "Waterfall": the tasks stay the same, and the plan looks different each time.
4. The questions below, one at a time.

## Open questions, one at a time
1. The name. Dan's idea (December 22, 2026): "maybe a name like: Assistant to the Regional Manager" ("Joke from the office"). Claude recommends "Assistant to the Project Manager." Two more to choose from: "Days to Spare" and "What Comes First." Looked up the same day, in search results only: an AI helper on GitHub is already called "Assistant to the Regional Manager" (https://github.com/Chandramani/atrm). Nothing turned up with exactly one of the other three names; the closest is Deloitte's "Assistant Project Manager." The trademark office's own database wasn't searched.
2. The words for its card on the Projects page, and where the card goes in the list.
3. The look: what he likes and what he doesn't.

## Next step
**On the website, for everyone** (Dan, December 22, 2026: "I want this on the portfolio site, i want everyone to see it because it is impressive"): the name and the card's words, settled with him in chat first (`.claude/rules/website.md`). Then the card on the Projects page, with a picture and a "How I built it" note, and the `noindex` line in `index.html` comes out.

Before the card goes up, its own pull request: **waiting is counted in work days, so it comes out too long.** Paint that dries for 2 days from a Friday evening is dry on Sunday, but the plan says Tuesday. The dates are never too early because of it. Waits should count every day on the calendar.

Then whatever Dan finds on his phone. Later ideas are in `SPEC.md`, "Left for later."

## How to run and check it
- See it: from the repository folder, `python3 -m http.server 8123`, then http://127.0.0.1:8123/project-planner/. The server answers only the real website, so the AI button can't be tried there; the checks play the server's part.
- All checks: the commands are in `CLAUDE.md`. They can run at the same time; together they take about a minute.
- The trainer's sources aren't kept in the repository: `get-sources.mjs` downloads them. NASA's own link to its Work Breakdown Structure handbook stopped working, so the app links the copy at https://ntrs.nasa.gov/citations/20210023927.
- If the drafts stop: https://danielyoonwrites.github.io/project-planner/#/owner says what went wrong last, and what to do about it.
