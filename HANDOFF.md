# Handoff: where everything stands

Last updated November 2, 2026, at the end of the eleventh session (with pull request 115), Living in the Word's and the website's lines on November 4, 2026, at the end of the thirteenth session (handoff notes, pull request 143), the video editor's lines on November 5, 2026, at its third session's handoff (pull request 147), the church board's lines on November 5, 2026 (pull request 149), and the website's and the Shared Bible commentary's lines on December 7, 2026 (pull requests 151 and 152), and the video editor's lines on December 7, 2026 (pull requests 153 and 154), and the job search helper's lines on December 10, 2026 (pull request 156), and Living in the Word's lines on December 13, 2026 (pull request 158), and David and Goliath's lines on December 15, 2026 (pull requests 159 and 161), and Fewer spam calls' lines on December 17, 2026 (pull request 162) and December 19, 2026 (pull request 163), and the website's lines on December 21, 2026 (pull request 171). This is a short index: where each project stands, what's waiting on Dan, and how to start the next session. Keep it under about 80 lines.

- How to work with Dan, and the rules for every project: `CLAUDE.md`.
- Each project: its folder's `PROGRESS.md` (where it stands, the next step), `DECISIONS.md` (choices and their reasons) and `SPEC.md`. The website's decisions are in the root `DECISIONS.md`.
- Blocked sites, testing tips and Notion prompts: `CLOUD-NOTES.md`.
- The full history (every pull request, and the older detailed notes for each project): `CHANGELOG.md`. Read it only when needed.

This repository is public. Keep personal details out of this file.


## The projects

- **The website** (done, live; a fresh design, "Celadon night," merged December 19, 2026, pull request 164; a new intro on Home, in Dan's own words, pull request 165, merged the same day, and its last sentence changed December 21, 2026, to the one he chose, in pull request 172, merged that day; the About page removed, his choice, in pull request 173, waiting on his merge, so the menu is Writing, Projects: a deep celadon band, Fraunces and Inter, cards with real app screenshots; `.claude/rules/celadon-night.md`, root `DECISIONS.md`): https://danielyoonwrites.github.io. Since pull request 151 (December 7, 2026): a new Home (Dan's words, two buttons, three pieces of writing and three projects; his "A, both"), a wider two-column look on a computer, a footer with Substack, GitHub and Email (no Instagram anywhere on the site, his request, pull request 152), and the Shared Bible commentary first on the Projects page. Before it: the Projects page in Dan's order, reworded to sell his work in plain words, with Quiet room off it: pull request 142, merged November 4, 2026 (check its lines with `node scripts/check-projects-page.mjs`). Since pull request 171 (December 21, 2026): the page never cuts a project's line (three were cut on phones 320 pixels wide since the redesign), and phones under 360 pixels wide get slightly smaller edges so each line fits in 3 lines. Its rules are in `.claude/rules/website.md` and `.claude/rules/celadon-night.md`, its decisions in the root `DECISIONS.md`. Ideas not done: skip post openings that start with "Disclaimer"; list First step smaller on the Projects page (after its trial, iPhone test and trademark search).
- **Shared Bible commentary** (live, working name Margin; not in this repository): https://margin-gold-nu.vercel.app. A Bible reader where a church keeps its own notes beside the text, for Dan's church first. It needs a server and a database, so it has its own private repository (with its own `CLAUDE.md` and `README.md`) and runs on Vercel. Here it has only its entry on the Projects page and on Home; when what it can do changes, update both. Since December 9, 2026 the app opens on the chapter you last read and installs from Chrome on an Android phone; the Projects page says so (pull request 155, root `DECISIONS.md`). Since December 15, 2026 a note's verses are chosen by tapping or by holding and dragging and can be changed while writing, new members land on a guide, and the phone's copy menu is off on the Bible text with a Copy link instead; the app's "How I built it" note says so (pull request 160). Keep the church's name out of this public repository.
- **Quiet room** (paused after step 1; off the Projects page since November 4, 2026, until it works): https://danielyoonwrites.github.io/quiet-room, `quiet-room/PROGRESS.md`.
- **Fewer spam calls** (built, one check left; a new look for older eyes in pull request 162, merged December 17, 2026; question 3 asks for your state, with a step for each of the ten states with its own Do Not Call list, in pull request 163, December 19, 2026; its "How I built it" note on the Projects page says both; saved check `node scripts/check-fewer-spam-calls.mjs`): https://danielyoonwrites.github.io/fewer-spam-calls, `fewer-spam-calls/PROGRESS.md`.
- **First step smaller** (built, the owner's trial next): https://danielyoonwrites.github.io/first-step-smaller, `first-step-smaller/PROGRESS.md`.
- **Living in the Word** (live; pull request 158 open, December 13, 2026: anyone can try the AI without signing in): https://danielyoonwrites.github.io/living-in-the-word, `living-in-the-word/PROGRESS.md`. The AI helper runs on Opus 5.5 (checked by Dan on November 3; its speed kept) and writes the next reading's and the next chapter's questions ahead for people signed in. Signing in is by invite (an email code, the owner's invite page, invite emails); with pull request 158 a visitor gets 2 free sets of questions a day, 20 a day for all visitors together, and example studies are built but hidden until Dan sends three real sets. Cloudflare deploys its server on every merge. The audit's ten fixes: pull requests 119 to 121, 126 to 128, 130 and 132 to 134. On the website's Projects page since 136, second in Dan's order since 142. Paused: the plan for phones and app stores, `living-in-the-word/STORE-PLAN.md`.
- **Idea board** (live with boards of notes and photos that line up on the dots, and on the Projects page from pull request 124; next the server and signing in, build step 6, then saving to an account, step 7): a little app like Apple's Freeform, built to work for everyone and used just by Dan for now, https://danielyoonwrites.github.io/idea-board, `idea-board/PROGRESS.md`.
- **Video editor** (live with one clip: the Korean looks, lighting, better sound, a line of text (pull request 139), trim and speed, the tabs in Dan's order, on the Projects page; AI captions only for Dan planned in pull request 140 and their server and passcode built in 144, then turned off for now, kept ready (his "a," the evening of November 4, Pacific: "just to keep this simple", pull request 145); the Edit tabs as buttons of one size in a row that slides sideways, his request (pull request 146); the dark look finished, his "A: dark, finished," December 7, 2026 (pull request 153): still dark, with the website's green for the main button and a start screen with three steps; the looks made to show in Safari on his Mac, his "B: make Safari work," December 7, 2026 (pull request 154, open); next shape and crop, build step 8): a simple video editor just for Dan, on his Android phone, with the videos never leaving the phone and every video made to fit Instagram, TikTok and YouTube Shorts, https://danielyoonwrites.github.io/video-editor, `video-editor/PROGRESS.md`.
- **Photo Filters** (live; choosing a photo merged in pull request 117; build step 3, Warm natural next to the original, in pull request 118): Dan's own looks on his photos, in the browser of his phone and MacBook, with the photos never leaving the device, https://danielyoonwrites.github.io/photo-filters, `photo-filters/PROGRESS.md`.
- **Family activity finder** (a working name; planned November 5, 2026, after two tests in the chat, in pull request 148; nothing built yet): free and cheap things to do with young kids nearby, from official calendars first and AI search second, with a calendar to plan a day; built to work for anyone, used just by Dan for now. `family-activity-finder/PROGRESS.md`. Keep his city and his kids' ages out of this public repository.
- **Church board** (a working name; planned November 5, 2026, in pull request 149; nothing built yet): a private board for Dan's church group, to find people to hang out with, share photos and read announcements; invite only, adults only, with phone notifications. `church-board/PROGRESS.md`. Keep the app's real name and the church's name out of this public repository (they're in his Notion notes).
- **Job search helper** (a working name; a test page built December 10, 2026, in pull request 156, live): for anyone looking for work, job titles to search for (from the U.S. Department of Labor's O*NET data), a check for each posting against the person's own limits, and two messages to paste into an AI chat (one checks a posting; one searches for openings, added December 11, 2026), with no AI, no accounts and no server; for one or two job seekers Dan knows to try. Not linked from the website and not listed in search engines. https://danielyoonwrites.github.io/job-search-helper, `job-search-helper/PROGRESS.md`. Nothing about any real person's job search goes in this public repository.
- **Bearings** (built December 19, 2026; on the website since pull request 167, merged December 19, 2026; moved first on the Projects page and Home in pull request 168, Dan's ask, waiting on his merge): for anyone overwhelmed by too many options, name what matters most, then sort each option into Focus, Park, or Cut; no AI, no accounts, saved in the browser. https://danielyoonwrites.github.io/bearings, `bearings/PROGRESS.md`.
- **David and Goliath** (a working name; the first version live December 15, 2026, pull request 159; ten levels in pull request 161, open): a little game for young kids, pull back David's sling, let go, and hit Goliath on the head; piles in the way, and on levels 6 to 10 Goliath walks or jumps; five stones a level, no "you lose" screen; a hidden page for Dan's family for now, not linked from the website and not listed in search engines. https://danielyoonwrites.github.io/david-and-goliath, `david-and-goliath/PROGRESS.md`.

- **Themes** (`themes/`; first built December 21, 2026 as "Five ways in" in pull request 169, merged and published that day; reworked the same day after Dan tried it, in pull request 170, merged and published that day; About inside each theme and Home's new bio in pull request 172, merged and published that day; About taken out again in pull request 173, with the website's About page, waiting on his merge): the front page in three other looks, opened from "Try a different look" at the bottom of Home: Loud (a loud menu), Painting (a long ink landscape that goes sideways, meant to read as Korean) and Dark room (a light follows your finger). Each has one "Regular site" link back, no link to another theme, and no link to the regular Projects or Writing page. Saved check `node themes/tests/check.mjs`. https://danielyoonwrites.github.io/ (the bottom of the page), `themes/PROGRESS.md`.


## Where things stand (November 4, 2026)

- Latest: the thirteenth session (November 3 and 4, 2026): Living in the Word's audit items 8 to 10 (pull requests 132 to 134; the audit is done), the app on the website's Projects page (136), and the Projects page in Dan's order, in plain words, without Quiet room (142). Before it, the twelfth session (November 3, 2026), Living in the Word's audit items 4 to 7 (pull requests 126 to 128 and 130). Before it, the eleventh session (November 2, 2026), Idea board pull requests 108, 109, 113 and 115: notes that line up on the dots, photos, the dots drawn exactly, and Dan's decision that Idea board is built to work for everyone, used just by him for now; then pull request 124 put it on the Projects page. At the same time other sessions built the video editor (pull requests 110 to 112, 116, 125, 129, 135, 137 to 141 and 144 to 146), Photo Filters (114 and 117) and Living in the Word's audit and its fixes (119 onward). Each session's summary is in `CHANGELOG.md` ("Session summaries"). Where each project stands is in its `PROGRESS.md`.
- Next: `/pickup idea board` (build step 6, the server and signing in). Living in the Word: Dan chooses what comes next (`/pickup living in the word`; the options are in its `PROGRESS.md`). The video editor: `/pickup video editor` (build step 8, shape and crop, or Dan's phone checks first).


## Waiting on Dan

1. Idea board: the checks, now that pull request 124 (Idea board on the Projects page) merged on November 2, 2026: the Projects page on his phone, the dots on his computer, photos on his phone. Every step is in `idea-board/PROGRESS.md` (its item 1 still starts with that merge, already done).
2. Living in the Word: merge the free sets for visitors, pull request 158 (https://github.com/danielyoonwrites/danielyoonwrites.github.io/pull/158, Conversation tab, Merge pull request, Confirm merge), then the check in a Chrome Incognito tab on his phone, which also shows whether the AI key still works. After that, three example sets from his phone, and the older checks for pull requests 119, 120, 126, 127, 128, 130, 132, 133, 134 and 136, and 77, 93 and 95. Every step is in `living-in-the-word/PROGRESS.md` ("Waiting on Dan"). The Projects page (pull request 142) on his phone: https://danielyoonwrites.github.io/projects.html.
3. The Anthropic API key's date, November 24, 2026, has passed, and no new key is recorded. Whether the live AI still answers isn't known (Claude's sessions can't open the app): the check for pull request 158 shows it. The steps to replace the key are in `living-in-the-word/PROGRESS.md` ("Waiting on Dan," item 7).
4. The other apps: Fewer spam calls: merge the state question, pull request 163 (https://github.com/danielyoonwrites/danielyoonwrites.github.io/pull/163, Conversation tab, Merge pull request, Confirm merge), then check it on his phone and computer. Samsung's own page now confirms the Samsung step, so a Samsung phone check is optional. First step smaller waits for his daily trial. Details in each `PROGRESS.md`.
5. Video editor: merge the looks in Safari, pull request 154 (https://github.com/danielyoonwrites/danielyoonwrites.github.io/pull/154, Conversation tab, Merge pull request, Confirm merge), then try the looks and "Make the video" in Safari on the Mac. Look at the finished look (pull request 153, merged) on the phone. Then the phone checks (the tabs, text, better sound, trim and speed, the looks and private test uploads). Every step is in `video-editor/PROGRESS.md`.
6. Photo Filters: merge pull request 118, build step 3 (https://github.com/danielyoonwrites/danielyoonwrites.github.io/pull/118, Conversation tab, Merge pull request, Confirm merge), then the checks on his phone and MacBook. Every step is in `photo-filters/PROGRESS.md`.
7. Family activity finder: read the plan and merge it, pull request 148 (https://github.com/danielyoonwrites/danielyoonwrites.github.io/pull/148, Conversation tab, Merge pull request, Confirm merge), then answer its first open question, the name. Every step is in `family-activity-finder/PROGRESS.md`.
8. Church board: read the plan and merge it, pull request 149 (https://github.com/danielyoonwrites/danielyoonwrites.github.io/pull/149, Conversation tab, Merge pull request, Confirm merge), then answer its first open question, replies under a post. Every step is in `church-board/PROGRESS.md`.
9. The website: merge pull request 171, every project's line whole on small phones (https://github.com/danielyoonwrites/danielyoonwrites.github.io/pull/171, Conversation tab, Merge pull request, Confirm merge), then on his phone open https://danielyoonwrites.github.io/projects.html and https://danielyoonwrites.github.io: every project's line ends with a full stop, none with "…", and the pages look as they did (the change shows only on phones narrower than 360 pixels). Pull requests 151, 152, 164, 165 and 168 are merged (checked on GitHub, December 21, 2026); no phone check of them is recorded here: Home (his words, two buttons, three project cards, three posts), Projects (Bearings first, and "Open the commentary" opens the app), and the footer (Substack, GitHub and Email). Ideas not done: a small icon for the browser tab (ask him first: the design says no logo image).
10. Job search helper: merge the search message, pull request 157 (https://github.com/danielyoonwrites/danielyoonwrites.github.io/pull/157, Conversation tab, Merge pull request, Confirm merge), then the check on his phone (the test page from pull request 156 hasn't had his phone check yet either), then send the link to one or two job seekers he knows. Every step is in `job-search-helper/PROGRESS.md`.
11. David and Goliath: merge the ten levels, pull request 161 (https://github.com/danielyoonwrites/danielyoonwrites.github.io/pull/161, Conversation tab, Merge pull request, Confirm merge), then the check on his phone, then his kids play. Every step is in `david-and-goliath/PROGRESS.md`.

12. The website without an About page (his choice, December 21, 2026): merge pull request 173 (https://github.com/danielyoonwrites/danielyoonwrites.github.io/pull/173, Conversation tab, Merge pull request, Confirm merge), then on his phone open https://danielyoonwrites.github.io/: the menu shows Writing and Projects, with no About, and at the bottom, under "Try a different look," no theme has an About. Open for him, one at a time (root `DECISIONS.md`, "the website has no About page"): whether any link of his somewhere else still points to the old About address, which now shows "not found"; whether Home's phone pictures should change (the Bible commentary is the front one); whether Home's bio should be rewritten the "marketer" way he described; and "HTML and CSS by hand" on the Projects page. Words in his voice are settled with him in chat first (`.claude/rules/website.md`, "Content"). Themes, still open from pull request 170: whether Painting feels responsive on his trackpad and reads as Korean, and whether the picker sits in the right place (`themes/PROGRESS.md`).


## Parked (raise only when it becomes relevant)

- Google sign-in (step S5) if the app ever goes to Apple's App Store: Google blocks its sign-in inside an app's built-in browser view (Google's 2021 developer blog, through search results), and Apple's rule 4.8 then asks for an equal private option like Sign in with Apple. Email codes avoid both. Raise it at S5.
- Sign-ups after S4 (built October 29, 2026): S5 and S6, then Apple sign-in, moving the app to `danielyoonwrites.com` (with a way to bring saved studies along), saved studies in the account, subscriptions, and the total daily cap at S6 (raise it to about 200, or remove it).
- The reading plan says "Psalms 23" where Bibles say "Psalm 23" (the picker already says "Psalm 23").
- An Android line in the home screen tip, Korean book names, and moving saved studies from Safari into an iPhone home screen app.
- Don't mention the domain's auto-renew until September 2027.


## Starting a new session

Open https://claude.ai/code, start a new session with this repository, set the effort (High for most work), and paste one of these:

- Continue Living in the Word:
  > /pickup living in the word

  (or, without the skill: Read HANDOFF.md, then living-in-the-word/PROGRESS.md, DECISIONS.md, AUDIT.md and CLAUDE.md. Then help me with what's waiting, one step at a time.)
- Feedback on First step smaller, after using it:
  > /pickup first step smaller

  (or: Read HANDOFF.md, then first-step-smaller/PROGRESS.md, DECISIONS.md and CLAUDE.md. Here's what I noticed while using it: [notes].)
- Continue the Quiet room:
  > /pickup quiet room

  (or: Read HANDOFF.md, then quiet-room/PROGRESS.md, DECISIONS.md and CLAUDE.md, and continue from the next step.)
- Finish the spam calls guide:
  > /pickup fewer spam calls

  (or: Read HANDOFF.md, then fewer-spam-calls/PROGRESS.md, DECISIONS.md and CLAUDE.md, and continue.)
- Continue Idea board:
  > /pickup idea board

  (or, without the skill: Read HANDOFF.md, then idea-board/PROGRESS.md, DECISIONS.md and CLAUDE.md, and continue from the next step.)
- Continue the video editor:
  > /pickup video editor

  (or, without the skill: Read HANDOFF.md, then video-editor/PROGRESS.md, DECISIONS.md and CLAUDE.md, and continue from the next step.)
- Continue Photo Filters:
  > /pickup photo filters
- Continue the family activity finder:
  > /pickup family activity finder
- Continue the church board:
  > /pickup church board
- Continue the job search helper:
  > /pickup job search helper
- Continue David and Goliath:
  > /pickup david and goliath
- Continue the themes (the front page in three other looks):
  > /pickup themes
- Something new:
  > Read HANDOFF.md first. Then help me plan [the new thing], plan only.
