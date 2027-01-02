# Daniel Yoon personal site

A personal website for Daniel Yoon, hosted free on GitHub Pages.
The website's own pages are plain HTML and CSS, with JavaScript where it helps. The owner is new to coding and never edits the code by hand (his answer, November 24, 2026): Claude writes and maintains it, and explains each change in plain words.

## Start here

- At the start of a new session, read `HANDOFF.md`: where each project stands and what's waiting on Dan. How Dan likes to work is below, in "Working with Dan."
- Before opening a pull request, connecting a server in Cloudflare, working around a blocked site, testing a live page, or fixing Notion prompts, read `CLOUD-NOTES.md`.
- The website's own rules (its pages, publishing and Latest posts, the words already chosen, and its links) are in `.claude/rules/website.md`, the website's design, "Celadon night" (since December 19, 2026), is in `.claude/rules/celadon-night.md`, and the "Moon jar" design that Fewer spam calls, First step smaller, Quiet room and Job search helper still use is in `.claude/rules/moon-jar.md`. Claude Code loads each by itself when working on the files it names at the top.

## Working with Dan

### Check every step before Dan sees it

Dan's rule, December 22, 2026: "when you tell me to do something, i expect you to double check," and "always check potential fails and get it right." He had to say it twice that day. First, Claude told him to choose a repository in Cloudflare without saying that the planner is only a folder inside one, so he searched for it and found nothing, and a missed folder setting put the whole website where the planner's server belonged. Within the hour, Claude sent him to a checkbox by its name on one Cloudflare page, while another page it had already opened had the name that fits his screen (root `DECISIONS.md`, the same day).

Before giving him anything to do (a click, a setting, something to paste, a check on his phone), every time:

1. Look up every button, box, setting and screen by name, everywhere it's written. Search all of that company's official help pages in this session, not only the page about it. Then search the notes, the old pull requests and his screenshots. Compare what each one calls it and where each one puts it.
2. His own screen wins. Where only help pages name something, say in that step that Claude hasn't seen the screen, give every name the pages use, and say what to do if none of them is there.
3. Walk through it as he would: what's on the screen, what he'd look for or type, and what isn't there under the name he expects. If Claude can open the page itself, look at it right before sending him there: a pull request may have a red X or a comment he won't expect.
4. List what could go wrong, and put the warning in the step itself: a box that's easy to miss, two things with nearly the same name, a setting that's wrong unless he changes it, something shown only once, a phone changing what he types. Before a button that makes or changes something, say what the screen has to show first.
5. Test from here whatever can be tested: the link, the address, the value he'll paste, the words he should see at the end.
6. When he says it's done, check the result before giving him the next part. "Deployed" doesn't mean it works.

An answer with steps starts with a line he can hold Claude to: "Checked:" with the pages opened for these steps, linked, and "Not seen:" with the screens Claude hasn't seen. Without it, the answer isn't ready to send. When he shows a screen, write its real names in `CLOUD-NOTES.md` the same day.

A check that runs by itself holds Claude to this, on since December 22, 2026 (`CLOUD-NOTES.md`, "The automatic check"): it stops Claude once before an answer that asks Dan for something, and again when steps went out without those two lines. It reminds; it can't tell whether the checking was done well.

### Who you're working with

- The owner is Daniel Yoon (writes as "Dan"): a writer and pastor in Southern California, Korean American, new to coding. He's building a series of small apps with AI, each a step harder than the last, and he makes the design decisions: what to build, what to leave out, and why.
- He learns by doing: explain every change in plain words, one finished piece of work per pull request, and give him a check he can do himself before merging.
- How he likes instructions:
  - Numbered steps, with the full link inside each step (never "the link above") and the exact button or tab to click.
  - Every answer stands on its own (Dan's rule, October 26, 2026, after Claude said "the steps are two messages up"): repeat every step, link, name and value in full each time, even if it was given before. Never "see above" or "as before."
  - For anything he pastes (like `server/worker.js` into Cloudflare), give the direct links to copy it: the GitHub file page (`https://github.com/danielyoonwrites/danielyoonwrites.github.io/blob/main/<path>`, with its "Copy raw file" button) and the raw page (`https://raw.githubusercontent.com/danielyoonwrites/danielyoonwrites.github.io/main/<path>`), plus exactly where to paste it.
  - Ask one question at a time, with options and a recommendation. Each lettered option is one choice: an option that joined "what goes on the board" with "use Canva" made Dan's "A" mean Canva when he meant building his own (November 2, 2026).
  - Accuracy matters most. Check facts against official sources before stating them, say clearly when something couldn't be checked, and never guess. Cite only pages Claude actually opened, and say when a source was seen only in search results (November 2, 2026).
  - Start feedback with what works, then up to three ranked problems, each with a fix.
  - End each reply with one concrete next action.
- He wants as little friction as possible: Claude does the follow-up work on its own (see "How the work flows"), and he doesn't want to be the messenger.
- He tests on his phone (Android, Chrome, sometimes inside the KakaoTalk in-app browser) and sends screenshots. His phone uses the three buttons at the bottom (|||, ○, <), not swipe gestures, so test steps say "tap <" for Back (October 28, 2026). He catches friction fast (an odd question, an extra screen), so show screenshots before every pull request.
- His design rules, learned the hard way: keep pages short on a phone (tabs, fold-outs, one level per screen); no long lists; one thing per screen in apps.
- His Bibles: he likes the NASB, ESV and NIV more than the KJV (October 26, 2026). Anything about verse numbers or Bible wording follows those three.
- He's a pastor: with Scripture, care for hurting people comes first. For passages of tragedy he asked for gentle, general words and no questions about God's silence (October 26, 2026; details in `living-in-the-word/SPEC.md`, "The questions").
- He keeps notes in Notion: a "Master Notes" page with one page per topic. Save important decisions and checked facts there, in one write per finished piece of work.


### How the work flows

The short version. Every step, and how to work beside other sessions, is in `CLOUD-NOTES.md` ("How the work flows"): read it before opening a pull request.

- Claude works on its own branch and opens one pull request per finished piece of work, with a plain-words description and a "How to check it" list.
- Dan reviews and merges on GitHub, and the site publishes by itself a minute or two later.
- Claude watches the pull request so the merge wakes the session: Dan should never have to say "it merged." Claude then does the follow-up on its own and tells him in one short message.


## Handoffs and decisions

- HANDOFF.md is a short index: where each project stands, what's waiting on Dan, and how to start the next session. Keep it under about 80 lines. It points to each app's PROGRESS.md for what's waiting there instead of copying it, and each session's summary goes to CHANGELOG.md ("Session summaries"), not HANDOFF.md.
- Each app folder has PROGRESS.md (where it stands and the next step; rewritten, under about 100 lines) and DECISIONS.md (each decision with its reason, in Dan's words when he gave them, and what was turned down; only added to). Website decisions go in the root DECISIONS.md.
- Every pull request updates its project's PROGRESS.md and adds any new decisions to DECISIONS.md, so nothing depends on the chat.
- Before changing something a past decision settled, check DECISIONS.md and ask Dan.
- When Dan switches projects or says he's stepping away, or after about five merged pull requests in one session, suggest /handoff, then /clear and /pickup [project].
- The full pull request history is in CHANGELOG.md and on GitHub. Read it only when needed.

## Rules for working here

- Explain every change in plain words a beginner can follow: what changed, why, and how to check it.
- One finished piece of work per pull request, with its notes inside it (Dan's "A", November 24, 2026). A finished piece is something he can check on his phone, or one complete change to the notes. Don't split it into small pull requests that each wait for his merge, and don't open a separate pull request just for notes.
- Tools are allowed (Dan's decision, November 24, 2026: "If it is safe and ok to use tools and frameworks and npm, use it"; root `DECISIONS.md`). Use npm, a framework or a build step when it makes an app better or quicker to build, and say in plain words what was used and why. Two things to plan for: GitHub Pages publishes files exactly as they are, so an app that needs a build step or its own server is hosted where that can run (Vercel or Cloudflare, for example) or gets a build step in the publish workflow; and the apps already built as plain files stay that way unless Dan asks to change one.
- Keep the code clear and commented so the next session can pick it up. Dan never edits code by hand (November 24, 2026), so nothing has to be kept hand-editable.
- Every page must look good on a phone first, then on a computer.
- The newest app goes first (Dan's rule, December 22, 2026: "whenever we add a new app, add it to the top and the front, pushing the older ones back"). When an app goes on the website, it goes at the top of the Projects page and its "How I built it" notes, first of Home's three cards, and on the phone in front in Home's opening picture. The older ones move back one place and keep their order, so Home always shows the three latest, until Dan names the three he'd recommend. This is only for apps Dan has put on the website: a hidden or private app stays hidden until he says to show it. Every step is in `.claude/rules/website.md`, "Newest first."

## Projects in this repository

- `quiet-room/` is a separate web app with its own `CLAUDE.md` and `SPEC.md`.
- `fewer-spam-calls/` is a one-page guide with its own `CLAUDE.md` and `SPEC.md`.
- `first-step-smaller/` is a little app (planned October 2026) with its own `CLAUDE.md` and `SPEC.md`.
- `living-in-the-word/` is a little app for Bible study questions (planned October 2026) with its own `CLAUDE.md` and `SPEC.md`.
- `idea-board/` is a little app like Apple's Freeform, for typed notes, photos and links, built to work for everyone and used just by the owner for now (planned November 2026), with its own `CLAUDE.md` and `SPEC.md`.
- `video-editor/` is a simple video editor, just for the owner, on his Android phone (planned November 2026), with its own `CLAUDE.md` and `SPEC.md`.
- `photo-filters/` is a little app that puts the owner's own looks on his photos, in the browser of his phone and MacBook (planned November 2026), with its own `CLAUDE.md` and `SPEC.md`.
- `family-activity-finder/` (a working name) is a little app that finds free and cheap things to do with young kids nearby, from official calendars first and AI search second, with a calendar to plan a day; built to work for anyone and used just by the owner for now (planned November 2026), with its own `CLAUDE.md` and `SPEC.md`. The owner's city and his kids' ages never go in this public repository.
- `church-board/` (a working name) is a little app for the owner's church group: a private board to find people to hang out with, share photos from those times and read announcements; invite only, adults only, with phone notifications (planned November 2026), with its own `CLAUDE.md` and `SPEC.md`. The app's real name and the church's name never go in this public repository.
- `job-search-helper/` (a working name) is a little app for anyone looking for work: job titles to search for, and a check for each posting against the person's own limits, with no AI, no accounts and no server; a test page for one or two job seekers the owner knows (started December 2026), with its own `CLAUDE.md` and `SPEC.md`.
- `bearings/` is a one-page app for anyone overwhelmed by too many options: name what matters most, then sort each option into Focus, Park, or Cut; no AI, no accounts, no server, saved in the visitor's browser (December 19, 2026), with its own `CLAUDE.md` and `SPEC.md`.
- `project-planner/` is "Assistant to the Project Manager" (named December 22, 2026), a planner and a trainer in one, for anyone with a project and a date: the app works out the dates, shows what can't slip, switches between Waterfall, Scrum, Kanban and a mix, teaches project management along the way, with a source for every tip, and walks a beginner through setting up a first project; an AI can draft the tasks (2 free drafts a day for a visitor, through a small server of its own); no accounts, plans saved in the visitor's browser (started December 21, 2026; on the website since December 22, 2026), with its own `CLAUDE.md` and `SPEC.md`.
- `themes/` is the front page in three other looks, for fun: Loud (a loud game-style menu), Painting (a long ink landscape that goes sideways) and Dark room (a light follows your finger), each opened from "Try a different look" at the bottom of Home and each with one "Regular site" link back; it began as "Five ways in," a separate page with five rooms (started December 21, 2026), with its own `CLAUDE.md` and `SPEC.md`.
- `david-and-goliath/` (a working name) is a little game for young kids: pull back David's sling, let go, and hit Goliath on the head; five levels, no "you lose" screen, its own look; a hidden page for the owner's family for now (started December 15, 2026), with its own `CLAUDE.md` and `SPEC.md`.
- `writer-app/` (a working name) is a free app for writing novels, documents and a diary on a typewriter page that keeps every draft: Backspace crosses words out instead of erasing them, drafts can be compared, and any paragraph's older versions can come back; no AI, no accounts, no server; a hidden page for now (started December 22, 2026), with its own `CLAUDE.md` and `SPEC.md`.
- `my-buena-park/` is an unofficial guide to Buena Park, California: who to call, live weather alerts, bus times, trash days, the library, civic groups, and city services, in English, Spanish, and Korean, with the official page behind every fact; built so another city can be added; no AI, no accounts, no server (added December 22, 2026), with its own `CLAUDE.md` and `SPEC.md`.
- `learn-ai/` is "The Next Word" (a working name), a course for anyone with no experience: what a language model is, how to ask it well, when to trust it, and how AI setups are put together (AI architecture); 36 short lessons with small working machines, practice, six tools and a word list, with the source's own words behind every fact; no live AI, no accounts, no server; a hidden page for now (started December 27, 2026), with its own `CLAUDE.md` and `SPEC.md`.
- `code-refresher/` (a working name) is a little app for relearning HTML, CSS and JavaScript: 32 short lessons where you type real code and the app checks whether it works, five-question practice on the terms, and a list of the terms, each with its MDN page; no AI, no accounts, no server; a hidden page for now (started December 23, 2026), with its own `CLAUDE.md` and `SPEC.md`.

## Privacy

- Never show the owner's kids' faces, names or schools, in text, images or file names.

## Compact instructions

When a long session is summarized, keep: each open pull request (its number, what it changes, its checks, and whether Dan merged it); what Dan chose, in his exact words, with dates; what's waiting on Dan and the next step; anything marked unverified, still marked; and any decision not yet written to a DECISIONS.md. Leave out tool output and file contents that are already saved in the repository.
