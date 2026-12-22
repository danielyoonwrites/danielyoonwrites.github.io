# Project planner: progress (updated December 22, 2026)

A planner and a trainer in one ("Project planner" is a working name). Its address, once pull request 174 is merged: https://danielyoonwrites.github.io/project-planner. Not linked from the website yet, and search engines are asked not to list it. Read `SPEC.md`, `DECISIONS.md` and `CLAUDE.md`.

## Where it stands
- Built, December 21 and 22, 2026, in pull request 174 (open): the first version, which does planning best (Dan's choice).
  - A new project in three short steps, with tasks typed, pasted from a spreadsheet, or drafted by any AI chat (copy the request, paste the answer).
  - The plan as Waterfall, Scrum, Kanban or Hybrid, with one tap; what to do today; what can't slip; how to finish sooner, with the price of each way.
  - Tasks, Notes (decisions, risks, problems, changes) and a Coach that checks the plan.
  - The trainer: 60 tips with their reasons, 89 terms, 41 practice questions, 38 sources with links.
  - The example: the real story of the video editor.
- Saved checks, all passing on December 22, 2026: the dates (165), reading, saving and the plan check (128), the app in a test browser at 320, 360 and 1280 pixels wide (417), the trainer (286: every quotation compared with its source's own text). 70 deliberate mistakes put into a copy of the code, one at a time, were all caught by the checks.
- The dates: on 300 small made-up projects, compared with trying every possible order, the plan was the best possible in 295, and at most 17% longer in the other 5.
- The code was looked over three times by a fresh reader; the 28 problems found are fixed.
- Two rounds of real AI answers (from helpers inside Claude's session, not a chat app) read correctly.
- Not checked: a real phone; Safari and Firefox; the KakaoTalk in-app browser; the request in a real ChatGPT, Gemini or Claude app; a screen reader; how a phone opens the calendar file. On a computer, Google Calendar's own help says it imports such files (https://support.google.com/calendar/answer/37118).

## Waiting on Dan
1. Merge pull request 174: https://github.com/danielyoonwrites/danielyoonwrites.github.io/pull/174, Conversation tab, Merge pull request, Confirm merge. Publishing takes a minute or two.
2. The check on his phone (Chrome):
   1. Open https://danielyoonwrites.github.io/project-planner. It says "Know what to do today, and when you’ll be done."
   2. Tap "Look at a real one." It's the video editor. In the yellow strip tap "Why?", then tap <.
   3. Tap "Scrum," then "Kanban," then "Hybrid," then "Waterfall." The tasks stay the same, and the plan looks different each time.
   4. Tap <. The first screen comes back.
   5. Tap "Plan a project." Type the name of something you really have to do, tap "Next," set the day it's due, and tap "Next."
   6. Tap "Let AI draft it," then "Copy the request." Open the Claude app, paste it, send it, and copy the whole answer. Come back, paste it into the box, and tap "Make the plan."
   7. Does the plan make sense? Tap "Tasks," tap a task, and change how long it takes. The line at the bottom says how the finish moves. Tap "Close."
   8. Close the tab, then open https://danielyoonwrites.github.io/project-planner again. Your plan is still there.
3. The questions below, one at a time.

## Open questions, one at a time
1. The AI inside the app (one button instead of copy and paste). Who can use it? It needs a small server on his Cloudflare account and an AI key, and each draft costs him an estimated 10 cents or less (Claude's estimate from the price list, not measured).
   - Recommended: Dan with a passcode, and visitors with 2 free drafts a day each, 20 a day for everyone together, like Living in the Word. Thrown away: nothing; copy and paste stays for everyone else.
   - Only Dan, with a passcode.
   - Nobody: copy and paste stays the only way. Thrown away: the button.
2. The name. Claude offers about three, each checked on the web first.
3. The look: what he likes and what he doesn't.

## Next step
Whatever Dan finds on his phone first. Then the AI inside the app, if he wants it. Then a card on the Projects page with a "How I built it" note (the words settled with him in chat first, `.claude/rules/website.md`) and a screenshot, and the `noindex` line in `index.html` comes out. Later ideas are in `SPEC.md`, "Left for later."

## How to run and check it
- See it: from the repository folder, `python3 -m http.server 8123`, then http://127.0.0.1:8123/project-planner/.
- All checks: the commands are in `CLAUDE.md`. They can run at the same time; together they take about half a minute.
- The trainer's sources aren't kept in the repository: `get-sources.mjs` downloads them. NASA's own link to its Work Breakdown Structure handbook stopped working, so the app links the copy at https://ntrs.nasa.gov/citations/20210023927.
