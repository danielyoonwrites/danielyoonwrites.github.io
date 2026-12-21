# Website: decisions

Each decision about the website with its reason, oldest first. Each app keeps its own DECISIONS.md in its folder. Only add to this file; if a decision changes, add a new entry that says which one it replaces. Copied in on October 28, 2026 from CLAUDE.md, the .claude/rules files and HANDOFF.md.

## In force (built October 31, 2026, at the end of the eighth session; brought up to date November 4, 2026, at the end of the thirteenth)

Every decision below that still holds, one line each; it's rewritten at each handoff. The log under it has each one with its reason, and is only added to.

**The website**
- October 24, 2026: the website's own pages are plain HTML and CSS on GitHub Pages, with JavaScript where it helps.
- November 24, 2026: Dan never edits the code by hand; Claude writes and maintains it and explains each change in plain words.
- November 24, 2026: one finished piece of work per pull request, with its notes inside it (Dan's "A"); this replaces "one small change per pull request."
- November 24, 2026: tools are allowed: npm, frameworks and build steps where they help (Dan's decision). This replaces "no build tools" (October 24, 2026; kept November 2, 2026). The apps already built as plain files stay that way unless Dan asks.
- October 24, 2026: phone first; short pages, with tabs and fold-outs instead of long lists.
- December 21, 2026: the page never cuts a project's one line; it must fit in 3 lines on a phone 320 pixels wide, and the saved check counts them. The "…" after 3 lines is only for posts' opening lines. Phones under 360 pixels wide get 16 pixels at the edges and inside cards instead of 20.
- December 19, 2026: the "Celadon night" design for the website's own pages (`.claude/rules/celadon-night.md`): a deep celadon band, Fraunces and Inter, rounded cards with real app screenshots, "See my projects" first on Home. It replaces "Moon jar" there (October 24, 2026), which the apps keep. Waiting on Dan's review in pull request 164.
- December 21, 2026: Home ends with "Try a different look": three small pictures that open the front page in another look (Loud, Painting, Dark room; the pages in `themes/`), Dan's idea. Each theme has one "Regular site" link back, keeps `noindex`, lasts one visit, and is the one place the short-pages rule doesn't apply; the decisions are in `themes/DECISIONS.md`. Since the same day each theme also holds About in its own look, and no theme links to the regular About, Projects or Writing page (Dan: "the about page should also match the themes"). When Home's or About's words change, `themes/content.js` changes too. It replaces "Five ways in" (`exhibit/`, the same day), a hidden page with five rooms.
- October 24, 2026: never show the kids' faces, names or schools.
- October 24, 2026: the Substack's voice, for millennial Asian Christians; pastor work isn't the focus of Home or Writing. Since November 4, 2026, the Projects page sells his work in normal words, never LinkedIn's (Dan's wish), every claim still true.
- October 24, 2026: Dan's words, exactly, on Home and About; thingsdanwrites@gmail.com for readers. Home's words are his own since December 19, 2026, and their last sentence changed December 21, 2026, to the one he chose ("Say the apps help others too"; both below).
- December 7, 2026: Home shows Dan's words, two buttons, then three pieces of writing and three projects (Dan's "A, both").
- December 7, 2026: a more professional look for readers coming from his resume: on a computer a wider page with two columns; the footer links to Substack, GitHub and Email. The Moon jar design is unchanged. Dan after seeing it live: "i like this look a lot more."
- December 7, 2026: no Instagram anywhere on the website, not in the footer and not on About (Dan's request).
- October 24, 2026: a celadon Subscribe button, not Substack's form; four hand-picked posts under "Start here."
- October 24, 2026: Latest posts filled in on GitHub through Jina Reader, before each publish.
- October 24, 2026: the menu is Writing, Projects, About (no Home link); Projects lists every project first, then "How I built it" as fold-outs. Since November 4, 2026: in Dan's order, most impressive first (Video editor, Living in the Word, Idea board, Fewer spam calls, This website), each with a small "What I set out to learn" line; Quiet room off the page for now.
- December 7, 2026: the Shared Bible commentary is on the Projects page, first, before those five, as "Web app · For my church," with a link to its own address (it lives outside this repository, under the working name Margin); its code is private for now.
- November 3, 2026: the video editor is on the Projects page as a web app in progress, with a link and a gray line saying it's made for an Android phone in Chrome (Dan's "A"); its line says only what it does today.
- November 2, 2026: Idea board is on the Projects page as a web app in progress, with a link, before its polish step (Dan's wish); its line says only what it does today.
- November 4, 2026: Living in the Word is on the Projects page (second since November 4, in Dan's order), as "Web app · For my small group," with a link (Dan's wish); its line says only what it does today. Since December 13, 2026 (pull request 158) a small line says "Try it without signing in: 2 free sets of questions a day.", and its note says signing in is by invite.
- December 19, 2026: Bearings is first on the Projects page and on Home, before the Shared Bible commentary (Dan: "move bearings up, before the Bible one"), as "Web app," with a link and a line saying it's free, with no sign-in, and saved in the visitor's browser (Dan's "Add it"). Home's "What these are built with" now reads "What my projects are built with," since Living in the Word, which uses the Claude API and Cloudflare, is no longer among Home's three.
- October 24, 2026: version numbers on the stylesheet and script links, raised on every change (`style.css?v=7` since December 21, 2026).

**The notes and handoffs**
- October 24 and 28, 2026: `HANDOFF.md` is a short index read at the start of each session; each app has a `PROGRESS.md` and a `DECISIONS.md`; history is in `CHANGELOG.md`.
- October 28, 2026: the website's rules live in `.claude/rules/`, loaded only for the files they name.
- November 24, 2026: `CLAUDE.md` keeps who Dan is, how he likes to work, the rules, the projects and privacy; the mechanics of cloud sessions live in `CLOUD-NOTES.md`, with a three-line version left in `CLAUDE.md` (Dan's "A").
- October 31, 2026: leaner pickups: each fact keeps one home, nothing deleted; `CLAUDE.md` has "Compact instructions."
- October 31, 2026: `/pickup` runs the project skill in `.claude/skills/pickup/`, which reads the 3 newest decision entries in full.
- October 31, 2026: every pattern in the rules' `paths` starts with `/` (the top of the repository): the website's rules load only for its own files, the Moon jar design also for the three apps with that look, and neither for Living in the Word.

## Log (oldest first)

### October 24, 2026: plain HTML and CSS on GitHub Pages, edited by hand (pull request 1)
- Decision: a personal website, hosted free on GitHub Pages, in plain HTML and CSS. No build tools: no npm, no frameworks, no generators. The code stays simple and commented, and every page shares one stylesheet, `style.css`.
- Why: the owner is a beginner and edits the files by hand; the code stays simple and commented so the owner can edit it later.
- Status: one exception since October 29, 2026 (Dan chose it): Cloudflare runs its own deploy tool, Wrangler, on its computers to deploy Living in the Word's server (`living-in-the-word/DECISIONS.md`, "Cloudflare deploys the server by itself"). Nothing runs on Dan's computer.

### October 24, 2026: phone first (pull request 1)
- Decision: every page must look good on a phone first, then on a computer.
- Why: not recorded.

### October 24, 2026: the "Moon jar" colors (pull request 1)
- Decision: the "Moon jar" design, with five colors. Porcelain `#F1EFEA` is the background of every page, never pure white. Ink `#1E1C1A` is all main text. Celadon `#386F61` is for links, buttons and small labels, never a background behind body text. Stone `#6B655C` is for secondary text: dates, captions, small print. Glaze `#DCE6DF` is for thin divider lines only.
- Why: it's the same look as his Substack.

### October 24, 2026: Moon jar type: Libre Baskerville, never bold (pull request 1)
- Decision: all English in Libre Baskerville (Google Fonts), Regular and Italic only, never bold, including headings. Any Korean in Nanum Myeongjo ExtraBold (weight 800). The name in the header in Libre Baskerville Regular, never italic. Small labels in uppercase, with letter spacing of about 0.14em, in celadon. Starting point for sizes: body 18px, line height about 1.6, text column no wider than about 36em.
- Why: it's the same look as his Substack. The sizes are chosen for phones, not the 1080px Instagram images.

### October 24, 2026: Moon jar layout and words (pull request 1)
- Decision: left-aligned text and calm open space. Square corners on images and blocks. No logo image: "Daniel Yoon" in the header is the only mark. Real photos only (window light, ordinary things), no stock images. Sentence case, no exclamation marks, no emoji.
- Why: it's the same look as his Substack.

### October 24, 2026: privacy for the kids (pull request 1)
- Decision: never show the owner's kids' faces, names or schools, in text, images or file names.
- Why: not recorded.

### October 24, 2026: the voice and the readers (pull request 3)
- Decision: the voice is like the Substack: writing, family life, the shy Korean voice. The readers are millennial Asian Christians, and faith is part of what the site is about.
- Why: not recorded.
- Status: partly replaced by November 4, 2026: the Projects page in Dan's order, selling his work in plain words, with Quiet room off it (pull request 142): the Projects page sells his work in plain words; the rest of the site keeps this voice.

### October 24, 2026: Dan's words for the Home page (pull request 3)
- Decision: the Home page uses these words, exactly: "Korean American dad. Professional overthinker, amateur life-enjoyer, tired parent of two toddlers. A millennial Asian Christian writing the things we usually don’t say out loud."
- Why: Dan wrote them.

### October 24, 2026: a celadon Subscribe button instead of Substack's form (pull request 6)
- Decision: people sign up with a celadon Subscribe button that links to https://thingsdandoes.substack.com/subscribe.
- Why: the embed form's white box and gold button can't be restyled and clash with the design.
- Turned down: Substack's embed form.

### October 24, 2026: four hand-picked posts under "Start here" (pull requests 7 and 9)
- Decision: the Writing page has "Start here": four hand-picked posts, each with its opening lines.
- Why: not recorded.

### October 24, 2026: JavaScript where it helps (pull request 10)
- Decision: allow JavaScript where it helps. Still no build tools: no npm, no frameworks, no generators.
- Why: not recorded.

### October 24, 2026: pastor work is not the focus of Home or Writing (pull request 11)
- Decision: pastor work is not the focus of the Home or Writing pages. The About page can say more (a short paragraph). Never word it so it sounds like just a job.
- Why: not recorded.

### October 24, 2026: Dan's About page, and the email for readers (pull request 11)
- Decision: the About page is the three paragraphs in `about.html`, used exactly. The email for readers is thingsdanwrites@gmail.com, his writing email.
- Why: Dan wrote the About paragraphs. Not recorded for the email.

### October 24, 2026: Latest posts filled in on GitHub, through Jina Reader (pull request 16)
- Decision: GitHub Pages publishes through the workflow `.github/workflows/publish.yml` (Pages source: GitHub Actions) on every merge to main, once a day at 14:17 UTC, and on "Run workflow". Before publishing, `scripts/latest-posts.js` fills "Latest posts" on the Writing page with the 4 newest posts, read through Jina Reader (Substack's post list first, then the feed). It changes only the published copy, never the file in the repository. Don't edit between the `LATEST POSTS START` and `LATEST POSTS END` lines: the text there is the fallback if the posts can't be loaded. On other branches the publish step is skipped.
- Why: three approaches failed because of Substack's Cloudflare; the fourth, through Jina Reader on GitHub, works. Tested in October 2026: Substack's Cloudflare blocks GitHub's computers and Claude's sessions, and Jina Reader works from GitHub but answers 401 to visitors' browsers without a key. The publish step is skipped on other branches so the build can be tested safely.
- Turned down: the three approaches before it (pull requests 13 to 15): reading Substack straight from GitHub, then loading the posts in each visitor's browser, then Jina Reader in each visitor's browser. AllOrigins, rss2json, codetabs and corsproxy.io don't work.

### October 24, 2026: a handoff file for each new session (pull request 25)
- Decision: `HANDOFF.md` says where each project stands, and each new session reads it first. Personal details stay out of it.
- Why: so the next session can pick up without the old chat. The repository is public.

### October 24, 2026: no Home link in the menu (pull request 26)
- Decision: the menu shows Writing, Projects, About. There's no Home link: the name "Daniel Yoon" goes to Home.
- Why: four links didn't fit on one line on a small phone (360px wide, checked October 2026).

### October 24, 2026: a Projects page (pull request 26)
- Decision: a fourth page, Projects. It says once, at the top, that he builds the projects with AI. Quiet room is listed as in progress, with no link.
- Why: Quiet room has no link because the room is shared by private link. Not recorded for the rest.
- Status: partly replaced by November 4, 2026: the Projects page in Dan's order, selling his work in plain words, with Quiet room off it (pull request 142): Quiet room is off the page until it works.

### October 24, 2026: Projects: all projects first, then "How I built it" (pull request 27)
- Decision: all projects come first and stay short (label, name, one friendly line, link). The "How I built it" notes (what I wanted, the problem, what I decided, the trade-off) come after, in their own section, as fold-outs. Never put the notes inside the project list. Add each new app to both parts.
- Why: Projects is for two kinds of readers: the short list shows every project near the top, and the notes are for anyone checking how he thinks. Dan's rule (October 2026): notes inside the list push the next project out of sight.
- Turned down: the notes inside the project list.
- Status: partly replaced by November 4, 2026: the Projects page in Dan's order, selling his work in plain words, with Quiet room off it (pull request 142): each project now has a second, small "What I set out to learn" line, and the notes follow the list's order.

### October 24, 2026: short pages on a phone, with tabs and fold-outs (pull request 27)
- Decision: keep pages short on a phone, with tabs or fold-outs instead of long lists. The Writing page has two tabs, "Start here" and "Latest" (`tabs.js`); without JavaScript both lists show. On the Projects page, the "How I built it" notes are fold-outs (HTML's own `<details>`), closed until tapped. Post opening lines stop after 3 lines.
- Why: Dan's rule (October 2026): people won't scroll far. It's one of his design rules, learned the hard way.

### October 24, 2026: version numbers on the stylesheet and script links (pull request 27)
- Decision: pages link the stylesheet as `style.css?v=2` and the tabs script as `tabs.js?v=1`. Raise the number on every page whenever the file changes.
- Why: so phones don't keep an old copy: GitHub Pages lets browsers keep files for 10 minutes.

### October 28, 2026: the website's rules moved into `.claude/rules/` (pull request 81)
- Decision: the website's own rules (its pages, publishing and Latest posts, the words already chosen, and its links) moved from `CLAUDE.md` into `.claude/rules/website.md`, and the Moon jar design into `.claude/rules/moon-jar.md`. The rules for every project, and the privacy rule, stay in `CLAUDE.md`.
- Why: so they load only when Claude works on the files they name: the website's own files, and for the design also Fewer spam calls, First step smaller and Quiet room. Dan chose this notes cleanup ("A") after asking how to spend fewer tokens on reading these notes.

### October 28, 2026: short handoff notes (pull request 82)
- Decision: `HANDOFF.md` becomes a short index (under about 80 lines). Each app keeps a `PROGRESS.md` (where it stands, rewritten) and a `DECISIONS.md` (choices and reasons, only added to); the website's decisions are in this file; the full history moves to `CHANGELOG.md`, read only when needed. Sessions read only the parts of long files the task needs.
- Why: Dan's plan (his Notion page "Claude Code: handoffs and decision logs," October 27, 2026): "when a long session gets summarized, Claude Code reloads CLAUDE.md from disk, but HANDOFF.md is too big to come back." And the October 28 token check: every request sends the whole conversation again, so the notes read at the start are paid for on every request. Dan chose "A," both pull requests.
- Turned down: `@path` imports (Claude Code's docs say they don't reduce what's read); deleting old notes (everything moved instead).

### October 31, 2026: leaner pickups (pull request 98)
- Decision: nothing is deleted; each fact keeps one home. `HANDOFF.md` drops its session-by-session history (moved word for word to `CHANGELOG.md`, "Session summaries," where new sessions now go) and its copy of each app's "Waiting on Dan" (it points to each `PROGRESS.md`). Living in the Word's `PROGRESS.md` keeps one line per finished item; details only it had moved to the matching `DECISIONS.md` entries as "Result" lines, and the speed research to the October 31 entry. `CLAUDE.md` gains "Compact instructions" (what a summary of a long session must keep) and a pickup tip (list a branch's changed files first). The `/pickup` skill reads the 3 newest decision entries in full instead of 10: the "In force" list has every decision in one line, and the skill still searches for entries the next step touches. Dan pastes the new wording into the skill on his claude.ai account.
- Why: Dan, October 31, 2026: "what are ways we can streamline information without losing and detail, and without losing the "why" for decisions we made, so that handoff and pickup between new chats doesn't need such a large context window every time? ... Don't just say YES because I asked, because I would rather it takes as long time rather than losing information and detail." Claude measured the notes a Living in the Word pickup reads at about 17,000 tokens (characters divided by 4, an estimate), a small part of a whole pickup session (about 127,000 to 206,000 tokens in the October 29 test on his Notion page "Claude Code: handoffs and decision logs"). The trims save about 1,000 tokens in the notes, plus about 2,500 from the skill's wording, plus about 2,000 whenever a pickup compares branches. Dan chose "a."
- Turned down: shortening the decision entries (their quotes and "Turned down" lines are the "why"); trimming Living in the Word's `CLAUDE.md` rules (a small saving, and they're the safety rails); `@path` imports and deleting history (turned down October 28).
- To test: the website's rules (`website.md` and `moon-jar.md`) loaded in a Living in the Word session after Claude read `living-in-the-word/index.html`. Their `paths` say `*.html`, and Claude Code's memory page (read October 31, 2026) says `*.md` means "Markdown files in the project root." Test in a fresh session before changing the patterns.
- Revisit if: pickups still feel heavy (then measure with `/context`, as the Notion page suggests), or a detail turns out to be missing after a pickup.
- Status: its "Dan pastes the new wording" part was replaced by October 31, 2026: the `/pickup` skill lives in the repository (pull request 99).
- Result of "To test" (the ninth session, October 31, 2026): both files loaded after Claude read `living-in-the-word/index.html` with the Read tool. Fixed in pull request 101 ("the website's rules load only for its own files," below).

### October 31, 2026: the `/pickup` skill lives in the repository (pull request 99)
- Decision: the new `/pickup` wording (the 3 newest decision entries in full instead of 10, and listing a branch's changed files first) is a project skill at `.claude/skills/pickup/SKILL.md`. In this repository, `/pickup` runs it; the copy on Dan's claude.ai account runs here only under its full name, `/anthropic-skills:pickup`, and still works everywhere else. `/handoff` stays on his account.
- Why: Dan, after Claude asked him to paste the new wording: "can't you update the pickup skill yourself?" Claude Code's skills page (read October 31, 2026): it "downloads synced skills and never uploads them. If you or Claude edit a file under `~/.claude/skills/synced/`, the change isn't saved to your claude.ai account, and a later sync can overwrite or remove it." The same page says project skills in `.claude/skills/` load in this repository's sessions, including cloud sessions (not cloud threads in a Claude project), and a project skill with the same short name runs instead of the synced one. https://code.claude.com/docs/en/skills
- Turned down: Claude editing the downloaded copy (not saved, and overwritten by the next sync); Dan pasting the wording on claude.ai (the friction he asked to avoid).
- Revisit if: Dan starts sessions as threads in a Claude project (repository skills don't load there), or changes the account's `/pickup` and expects it here.

### October 31, 2026: the website's rules load only for its own files (pull request 101)
- Decision: every pattern in the `paths` list at the top of `.claude/rules/website.md` and `.claude/rules/moon-jar.md` starts with `/`, which means "at the top of the repository": `/*.html`, `/style.css`, `/tabs.js`, `/scripts/**` and `/.github/workflows/**`, and for the Moon jar design also `/fewer-spam-calls/**`, `/first-step-smaller/**` and `/quiet-room/**`. So the website's rules load only for the website's own files (no longer for any app's pages), the Moon jar design also for the three apps with that look, and neither for Living in the Word.
- Why: the "Leaner pickups" test, in the ninth session: reading `living-in-the-word/index.html` loaded both files, about 5,700 characters (about 1,400 tokens, by characters divided by 4, an estimate) that a Living in the Word session doesn't need. Claude Code's own code (version 2.1.316, the one installed in Claude's cloud session) drops a trailing `/**`, then matches the patterns the way `.gitignore` files do (with the `ignore` library): a pattern with no `/` in it, like `*.html` or `style.css`, matches in every folder, and a `/` at the start pins it to the top. Claude Code's memory page (https://code.claude.com/docs/en/memory, read October 31, 2026) says `*.md` matches "Markdown files in the project root," which isn't what happened here. Naming each file wouldn't have been enough: Living in the Word has its own `index.html` and `style.css`. Dan chose "A": the fix, tested by Claude in a fresh session before he merges.
- Checked: with the same `ignore` library (versions 5 and 7), against every file in the repository: `website.md` matches the four pages, `style.css`, `tabs.js`, `scripts/` and `.github/`; `moon-jar.md` matches those pages, `style.css` and `tabs.js` plus the three apps' folders; neither matches any file in `living-in-the-word/`.
- Turned down: "(b)" leaving the patterns as they were and noting it (about 1,400 tokens in each Living in the Word session, and the website's rules in the other apps' sessions); naming each file (it still matches the apps' own `index.html` and `style.css`).
- Revisit if: a new app uses the Moon jar look (add `"/its-folder/**"` to `moon-jar.md`); the website gets a new folder of its own files; or a Claude Code update changes how `paths` match (then test again in a fresh session: read `living-in-the-word/index.html`, where neither should load, then `index.html`, where both should).

### November 2, 2026: no build tools, kept after Dan asked whether the rule helps (pull request 110)
- Decision: keep "No build tools: no npm, no frameworks, no generators" (October 24, 2026, above). A library an app needs comes as a ready-made file saved in its folder (the video editor's Mediabunny) or from its maker's CDN (Quiet room's Firebase).
- Why: Dan, while planning the video editor: "why is there a no npm rule? Does that help in any way? If not then use npm." Claude's answer: it helps in three ways. (1) The files on GitHub are exactly what runs on the phone, so Dan can open any of them, read it and change it by hand, and the change is live after the publish run. (2) There's no build step, so a merge can't be held up by a build that fails. (3) There are no package updates and warnings to keep up with: a saved library changes only when an update is chosen on purpose. And npm wouldn't help the video editor much: Mediabunny comes as one ready-made file (its docs: it can be included "directly with a script tag"), and npm's one gain there, a smaller download by keeping only the parts the app uses, is small (the whole file is about 187 KB compressed, less than a phone photo).
- Turned down: npm with a build step on GitHub's computers (nothing would run on Dan's computer, but the files he reads would no longer be the files that run).
- Revisit if: an app needs a library that only works through npm, or Dan wants to learn npm and build tools as their own step.

### November 3, 2026: the video editor on the Projects page (pull request 138)
- Decision: the video editor is listed on the Projects page, between Idea board and Quiet room: the label "Web app · In progress," its name linked to the app, the line "A simple video editor: Korean-style looks, lighting, clearer sound, trim and speed.", a second line in gray, "Made for an Android phone in Chrome, so it may not work on an iPhone yet.", "Open the video editor," and a "How I built it" note with the four parts.
- Why: Dan, November 3, 2026: "Also let's add this to my website." Asked whether it should have a link anyone can open, he chose "A": a link, with a short line saying it's made for an Android phone in Chrome. The app's build plan had left the Projects page for its last step (step 9, after a week of real use).
- How the words were chosen (Claude's choices, put to Dan with the pull request and its screenshots): the line says only what works today (text, shape and crop, and several clips aren't built yet). At 83 characters it shows whole on phones 320 and 360 pixels wide (3 lines, with the site's own fonts, checked in Claude's test browser). The gray line is there because the app was built and checked only on Dan's Android phone in Chrome, never on an iPhone. The note says each new video is "checked against" the platforms' upload rules, not that the platforms accept it: Dan's real test uploads haven't been reported yet.
- Turned down: "B", no link, like Quiet room; "C", a link with nothing about phones; waiting for build step 9.
- Placed just before Idea board's entry, not at the end, so it can't clash with pull request 136 (Living in the Word on the same page), which adds its entry at the end at the same time.
- Revisit if: what the app can do changes (text, shape and crop, several clips): update its line and its note in the same pull request (`video-editor/CLAUDE.md`).
- Status: its place and line partly replaced by November 4, 2026: the Projects page in Dan's order, selling his work in plain words, with Quiet room off it (pull request 142): first in the list, with the line "A phone video editor: Korean-style looks, lighting, clearer sound, text, trim and speed." (its iPhone line stays).

### November 2, 2026: Idea board on the Projects page (pull request 124)
- Decision: Idea board is listed on the Projects page, between "This website" and "Quiet room": the label "Web app · In progress," its name linked to the app, the line "Boards for spreading out ideas: typed notes and photos that line up neatly in rows.", "Open Idea board," and a "How I built it" note with the four parts (what I wanted, the problem, what I decided, the trade-off).
- Why: Dan: "let's add this idea board to my personal web page in the projects section with a brief description of what it is and what it can do." Idea board's build plan had left this for its last step (step 9, after a week of real use); Dan chose now.
- How the words were chosen (Claude's choices, put to Dan with the pull request and its screenshots): the line says only what works today. It makes no promise about phones in general (the app was checked on Dan's Android phone in Chrome and on his computer, never on an iPhone) or about the same boards on every device (that's build step 7). At 83 characters it shows whole even on a phone 320 pixels wide, where project lines stop after 3 lines (Quiet room's is cut there). The note's trade-off says the boards stay in the browser they were made in, for now. The name check is in `idea-board/DECISIONS.md`.
- Turned down: waiting for build step 9; "on a phone or a computer" in the line (an iPhone was never tested); a longer line (it would be cut on small phones).
- Revisit if: what the app can do changes (saving to an account, links): update its line and its note in the same pull request (`idea-board/CLAUDE.md`).
- Status: its place and line partly replaced by November 4, 2026: the Projects page in Dan's order, selling his work in plain words, with Quiet room off it (pull request 142): third in the list, with the line "Boards for spreading out ideas: typed notes and photos that snap neatly into rows."

### November 4, 2026: Living in the Word on the Projects page (pull request 136)
- Decision: Living in the Word is listed first on the Projects page: the label "Web app · For my small group," its name linked to the app, the line "AI-written discussion questions for any Bible passage, and a daily reading plan.", "Open Living in the Word," and a "How I built it" note with the four parts (listed first there too).
- Why: Dan, November 4, 2026, after the app's audit was done: "Yes let's just add this to my website in projects". Listed first because it's the most finished of the apps and fits the site's readers (Claude's choice, put to Dan with the pull request and its screenshots).
- How the words were chosen (Claude's, put to Dan with the pull request): the line says only what works today, and says "AI-written" plainly. The label and the note's trade-off say who it's for: the AI is invite only for now; anyone else gets general questions, and the reading plan works for everyone (checked in the app as a visitor who isn't signed in, November 4). At 80 characters the line shows whole on a phone 320 pixels wide, in 3 lines. The note says "my own theological guidelines," never that a pastor checked each set (`living-in-the-word/DECISIONS.md`, October 29, 2026: the "check it" line). The name check is in `living-in-the-word/DECISIONS.md`.
- Turned down: a time for the wait in the note: only one passage has been timed (Dan's "A", November 3, 2026); listing it without a link, like Quiet room: anyone can use the general questions and the reading plan.
- Revisit if: what the app can do changes (the AI opening to more people, sign-ups, a store listing): update its line and its note in the same pull request (`living-in-the-word/CLAUDE.md`).
- Status: its place and line partly replaced by November 4, 2026: the Projects page in Dan's order, selling his work in plain words, with Quiet room off it (pull request 142): second in the list, with the line "An AI Bible study helper: questions for any passage, plus a daily reading plan."

### November 4, 2026: the Projects page in Dan's order, selling his work in plain words, with Quiet room off it (pull request 142)
- Decision: the projects are listed most impressive first, in Dan's order: Video editor, Living in the Word, Idea board, Fewer spam calls, This website, and the "How I built it" notes follow the same order. Quiet room is off the page (its list entry and its note) until it works. The page sells his work in normal words: the introduction is now "I build apps with AI, each one a step harder than the last. I decide what each one does, what it leaves out, and who it’s for." Dan chose it ("a") over "Real apps I’ve built with AI, from a video editor to a Bible study helper. I decide what each one does and what it leaves out." ("B") and a version closer to his original, "Small apps I build with AI for the people around me. I plan each one, decide what it does and what it leaves out, and test it on my own phone." ("C"). Each project keeps one line of what it is, reworded to sound stronger, and gets a second, small line: "What I set out to learn: ...". The page's summary for search engines and shared links matches.
- Why: Dan, November 4, 2026: "for the website projects, do Living in the Video Editor on Top, then Living in the Word, then Idea board, remove quiet room for now because it is not functional, then fewer spam calls, then this website. I want to show more impressive stuff first. Also, reword the projects sectoin, I want to make it sound more impressive, as if in linkedin or something, something to sell myself. Also, show in the desc for each project, in the one sentence summary, maybe add a second summary to show what I was trying to learn and try differently with this project" ("Living in the Video Editor" read as the video editor). Then, about the first draft's introduction: "i don't like the phraase, "web apps i design and ship with AI as my engineering partner..." I feel like that sounds too fake, please don't use linkedin language, more normal language, but still selling myself".
- How the words were chosen (Claude's, put to Dan with the pull request and its screenshots): confident, but every claim true and taken from each project's own notes (for example "a step harder" and "New skill: a small server, so the AI key stays secret" in the video editor's and Living in the Word's specs). "What I set out to learn" fits both "what I was trying to learn" and "try differently." Every line shows whole on a phone 320 pixels wide, with the site's own fonts (the video editor's first wording, "A phone video editor with ...," ran to 4 lines there and was shortened). The learning line uses the small gray style the video editor's iPhone line already used (`post-date`), so `style.css` didn't change. The "How I built it" notes keep their words.
- Turned down: the first draft's introduction, "Web apps I design and ship with AI as my engineering partner. I make every product decision, and each one takes on something I hadn’t built before." (Dan: "sounds too fake"), and its page summary ("designs and ships"); claims the projects can't back up (like "used by my small group": Living in the Word's group isn't signed in yet); a new style for the learning line (it would change `style.css` and every page's `?v=`).
- Replaces: "Quiet room is listed as in progress with no link" (October 24, 2026), and, for the Projects page only, the Substack's voice (October 24, 2026). Revisit if: Quiet room works again (it goes back with no link), or a project's abilities change (update its line, its learning line and its note together).

### November 24, 2026: tools are allowed; "no build tools" is removed
- Decision: npm, frameworks and build steps may be used when they make an app better or quicker to build. Claude says in plain words what was used and why. The apps already built as plain files stay as they are unless Dan asks to change one, and their own `SPEC.md` and `DECISIONS.md` files still describe how each was built.
- Why: Dan, November 24, 2026: "get rid of those website rules about no build tools no frameworks, i dont even know why that's even in there. If it is safe and ok to use tools and frameworks and npm, use it." It came up when a new app, a shared Bible commentary for his church, was built with npm and the framework Next.js in a session that hadn't yet read this repository's rules. The rule had been in his way before: on November 2, 2026 he asked "why is there a no npm rule? Does that help in any way? If not then use npm" (above), and his own plan for Photo Filters suggested the tools Vite and TypeScript (`photo-filters/CLAUDE.md`). The rule's first reason (October 24, 2026) was that he "edits the files by hand."
- Is it safe: yes. What changes in practice: (1) GitHub Pages only publishes files as they are, so an app with a build step or a server of its own needs a host that runs it (Vercel or Cloudflare, for example) or a build step in the publish workflow; (2) an app's packages need an update now and then; (3) the files on GitHub may no longer be exactly the files that run on the phone.
- Replaces: "No build tools: no npm, no frameworks, no generators" (October 24, 2026) and "no build tools, kept after Dan asked whether the rule helps" (November 2, 2026).
- Not decided here: whether Photo Filters, the church board or the family activity finder change how they're built. Ask Dan when each is picked up.

### November 24, 2026: Dan doesn't edit the code by hand
- Decision: the notes no longer assume the owner edits files by hand. Claude writes and maintains the code and explains each change in plain words; the code stays clear and commented so the next session can pick it up.
- Why: asked "Do you ever edit the code files by hand yourself?", Dan answered "No, never" (November 24, 2026). That assumption was the reason given for the first decision (October 24, 2026, above) and for keeping "no build tools" on November 2, 2026.
- Replaces: the reason "the owner is a beginner and edits the files by hand; the code stays simple and commented so the owner can edit it later" (October 24, 2026).
- Not changed here: `photo-filters/CLAUDE.md` still says "plain HTML, CSS and JavaScript that Dan can open and edit by hand." Photo Filters has its own open pull request, so that line is left for its next session, with the question of how it's built.

### November 24, 2026: one finished piece of work per pull request
- Decision: a pull request covers one finished piece of work, with its notes inside it. A finished piece is something Dan can check on his phone, or one complete change to the notes. No separate pull requests just for notes.
- Why: Dan chose "A" (November 24, 2026) when asked whether a pull request should cover one finished piece of work instead of one small change. Claude's reason for suggesting it: with one small change per pull request, every small step waited on him to merge it, and some pull requests held only notes. He still reviews and merges each one.
- Turned down: "B", keeping one small change per pull request (each change is easier to undo on its own, but he merges far more often).
- Replaces: "One small change per pull request" (in `CLAUDE.md` since October 2026; it had no entry of its own in this file).
- Not changed here: `photo-filters/CLAUDE.md` still says "one small change per pull request"; that file is left for Photo Filters' next session.

### November 24, 2026: a shorter `CLAUDE.md`; the mechanics of cloud sessions move to `CLOUD-NOTES.md`
- Decision: `CLAUDE.md` keeps who Dan is, how he likes to work, the rules, the list of projects and privacy. Moved to `CLOUD-NOTES.md`, word for word: "How the work flows" (every step, and working beside other sessions), the note that the session clock runs on UTC, where `/pickup` runs from, how to compare a branch with main, and what a long session costs. `CLAUDE.md` keeps a three-line version of the flow and says to read `CLOUD-NOTES.md` before opening a pull request. It went from about 2,200 words to about 1,600.
- Why: Dan chose "A" (November 24, 2026) when asked whether to shorten `CLAUDE.md` this way. Claude's reason for suggesting it: every session reads all of `CLAUDE.md`, and the parts about Dan are easier to follow when they aren't mixed in with mechanics.
- Turned down: "B", leaving it as it was (nothing could get lost in a move, but every session keeps reading all of it).
- Revisit if: a session opens a pull request without watching for the merge, or Dan has to say "it merged." Then the flow goes back into `CLAUDE.md`.

### December 7, 2026: the Shared Bible commentary on the Projects page, first (pull request 151)
- Decision: the Projects page lists the Shared Bible commentary first, before the five projects of November 4, 2026, as "Web app · For my church," with the line "A Bible reader where a church keeps its own notes beside the text.", a "What I set out to learn" line (accounts, roles and a real database, so each person sees only the notes meant for them), a gray line saying it opens on its own address under the working name Margin, and a link to https://margin-gold-nu.vercel.app. Its "How I built it" note comes first too. The small print now says the plans and code are public on GitHub "except the Bible commentary’s, which is private for now."
- Why: Dan, December 7, 2026: "let's add this app to my website here: https://danielyoonwrites.github.io/projects.html".
- Where the app lives: not in this repository. It needs a server and a database, so it has its own private repository and runs on Vercel (tools have been allowed since November 24, 2026, above). This page only links to it.
- Claude's choices, shown to Dan with screenshots before the pull request; he changed none of them: the name on the page ("Shared Bible commentary"; "Margin" is a working name Claude picked, and Dan hasn't chosen the real one); first in the order (the newest and the hardest to build: accounts, roles, a database); linking the live app, where sign-up is open to anyone; saying its code is private rather than making that repository public.
- Every claim is from the app's own notes (its `README.md`, read December 7, 2026): three kinds of members (readers, writers, admins); each note for everyone, for chosen groups, or private; notes on a verse, a range of verses, a chapter or a book's introduction, tied to the place and not to a translation's wording; the text is the Berean Standard Bible.
- Replaces: for the order, "Video editor, Living in the Word, Idea board, Fewer spam calls, This website" (November 4, 2026) now follows the commentary; and "The plans and code for all of these are public on GitHub."
- Revisit if: Dan gives the app its real name or moves it in the order; its repository becomes public; its Bible text changes (the note's trade-off names the Berean Standard Bible); what it can do changes (update its line, its learning line and its note together, and Home's copy of the line).

### December 7, 2026: Home shows writing and projects (pull request 151)
- Decision: under Dan's words (kept exactly) Home has two buttons, "Read my writing" and "See my projects," then two short lists: "Start here," the first three posts from the Writing page's "Start here," and "Projects," the first three projects in Dan's order with the same one line each as on the Projects page. Each list ends with a link to its full page. On a phone the lists follow one another; on a computer they sit side by side.
- Why: Dan, December 7, 2026: "Let's update the home page because it is too plain, maybe it can go straight to writings." Shown both as screenshots, on a phone and a computer, he chose "A, both" over "B," his words followed straight by the Writing page's tabs.
- Claude's reason for recommending A: he also said people may come to the site from his resume, and with A they see both his writing and his apps without tapping anything.
- Turned down: "B" (closest to his first words, but projects are then only reachable from the menu); sending the site's address straight to the Writing page (his own words would no longer open the site).
- New words on Home (Claude's; Dan saw them in the screenshots): the two buttons, the labels "Start here" and "Projects," "Most read," "All writing" and "All projects."
- Replaces: Home with only his words (pull request 4). Not changed: the words themselves (October 24, 2026), and the menu without a Home link.
- Revisit if: Home feels long on his phone (three rows per list is the limit), or the lists fall out of step with the Writing and Projects pages.

### December 7, 2026: a more professional look, for readers coming from his resume (pull request 151)
- Decision: on a computer (896 pixels and wider) the page is wider, the name sits on the left of the header with the menu on the right, posts and projects are in two columns, "How I built it" sits beside its fold-outs, and About's links sit beside its words. On every screen: the menu marks the current page with a thin line, links and buttons change under the mouse, there is a second, outlined button style, "read" links end with an arrow, and the footer has four links (Substack, Instagram, GitHub, Email) instead of Instagram alone. On phones 320 pixels wide the menu's links sit closer, so "About" no longer drops to a second line. Every page links `style.css?v=3`.
- Why: Dan, December 7, 2026: "Let's make the entire site look a little more professional too if people look at this site on my resume".
- Kept: the Moon jar design as it is (the five colors, Libre Baskerville never bold, left-aligned, square corners, no logo image, sentence case), phone first, and every page's words except Home's additions above.
- Checked (December 7, 2026, in the browser on Dan's Mac, with the site's fonts loaded): Home, Writing, Projects and About at 320, 360 and 1280 pixels wide; nothing scrolls sideways; every project line shows whole at 320 and 360; each project has its learning line and link; the notes follow the same order; the Writing tabs still switch. The saved check `scripts/check-projects-page.mjs` could not run there (it needs Playwright and `python3`); its `ORDER` was updated for the next session that can. Not checked: a real Android phone.
- Not done, to ask Dan about later: a small icon for the browser tab (the design says no logo image).
- Replaces: the footer with only Instagram.

### December 7, 2026: Instagram off the website (pull request 152)
- Decision: the website no longer links to Dan's Instagram. The footer on every page is Substack, GitHub and Email, and About's "Where to find my writing" lists only The Shy Korean. On phones 320 pixels wide the footer's three links sit closer, so "Email" stays on the same line (the same fix as the menu's). Every page links `style.css?v=4`.
- Why: Dan, December 7, 2026, after pull request 151 went live: "let's remove the instagram from the website. i like this look a lot more though". He gave no reason; the second half is about the new look (the entry above), which stays.
- Read as: every link to his Instagram, on all four pages (Claude's reading of "from the website"; shown to him with screenshots in the pull request's chat). Not removed: the video editor's "How I built it" note, which says each new video is checked against Instagram's, TikTok's and YouTube Shorts' upload rules. That is about the app, not a link to his account.
- Replaces: Instagram in the footer (October 2026, and one of four links since pull request 151) and on About.
- Revisit if: Dan asks for it back. Don't add it without asking.

### December 9, 2026: the commentary's entry says it opens where you stopped and installs on Android (pull request 155)
- Decision: on the Projects page, the Shared Bible commentary's grey line reads "It opens on its own address, under the working name Margin, and installs on an Android phone." Its "How I built it" note gains two sentences: under "What I decided", "It opens on the chapter you last read, and on an Android phone, Chrome can install it to the home screen like any other app."; under "The trade-off", "It needs the internet: nothing is saved for reading offline." Home is unchanged, because its one line about the commentary didn't change.
- Why: both abilities went live in the app on December 9, 2026 (Dan's choices there: "Continue where I stopped", then "Yes, make it installable"), and he installed it on his own phone that day ("ok it works"). The entry of December 7, 2026 says to update this page when what the app can do changes. Asked whether to prepare this update, he said "Yes, prepare it"; shown two phone screenshots of the wording, he said "Yes, open it".
- "Android", not "a phone": every claim on this page is true, and Chrome on Android is the only install anyone has tested. An iPhone hasn't been tried.
- Turned down: "An Android phone can add it to the home screen." as its own sentence on the grey line. It ran to four lines on a phone 320 pixels wide; the rule is three.
- Checked by hand in the browser pane at 320, 360 and 1280 pixels wide (the checking script can't run on Dan's Mac): each line whole and no more than three lines in this entry, nothing scrolling sideways, six projects and six notes in Dan's order, each with its link.
- Revisit if: the install is tested on an iPhone (then "Android" can widen); the app gains offline reading (the trade-off line goes); Dan gives the app its real name.

### December 13, 2026: Living in the Word's entry says anyone can try it without signing in (pull request 158)
- Decision: on the Projects page, under "What I set out to learn," the app's entry gains a small line: "Try it without signing in: 2 free sets of questions a day." Its "How I built it" trade-off now reads: "The AI costs money, so signing in is by invite, for my small group. Anyone else gets 2 free sets of questions a day without signing in, with a daily limit for all visitors together, so the cost stays small. After that the app gives general questions, and the reading plan works for everyone." The label stays "Web app · For my small group."
- Why: Dan, December 13, 2026: "Make sure people can try it out without signing in for the sake of the resume reviewers". The app changed in the same pull request (`living-in-the-word/DECISIONS.md`, December 13), and this page says only what works today.
- Replaces: the note's "for now it's invite only" (November 4, 2026, pull requests 136 and 142).
- True only while the app's AI key works: the pull request's phone check shows it. If the key has run out, replace it before sending the resume (`living-in-the-word/PROGRESS.md`, "Waiting on Dan," item 7).
- Checked: `node scripts/check-projects-page.mjs` ends "44 passed, 0 failed" (each line whole at 320 and 360 pixels wide).
- Revisit if: the free sets' numbers change, sign-ups open, or the example studies go in (then the line can say so).

### December 15, 2026: the commentary's note says how verses are chosen and that a guide greets new members (pull request 160)
- Decision: on the Projects page, the Shared Bible commentary's "How I built it" note gains three sentences. Under "What I decided": "To choose the verses for a note, you tap them, or hold one and drag, and you can still change them while you write. New members land on a short guide called “How it works.”" Under "The trade-off": "And because holding a verse selects it, the phone’s usual copy menu is off on the Bible text; a Copy link stands in for it." The project's lines in the list at the top and on Home are unchanged.
- Why: all of it went live in the app on December 15, 2026 (Dan's requests there that day, and his "Yes, go live"); he tried holding a verse and dragging on his own Android phone ("Yes, it works"). The entry of December 7, 2026 says to update this page when what the app can do changes. Asked whether to draft this update, he said "Yes, draft it".
- Claude's choices: which of the day's changes to mention (how verses are chosen, the guide, and the copy menu as a trade-off; not the reworded first page or sign-up pages) and every word. Nothing was added to the grey line in the list: it is already three lines on a phone 320 pixels wide, and the rule is three.
- True as far as it was checked: hold and drag on Dan's Android phone, by him; the buttons that change a note's verses and the Copy link in the live demo; new members landing on the guide only on a local copy of the app with made-up people, not on the live site. An iPhone hasn't been tried.
- Checked by hand in the browser pane at 320, 360 and 1280 pixels wide (the checking script can't run on Dan's Mac): nothing scrolling sideways with the note open or closed, six projects and six notes in Dan's order, the commentary's lines in the list whole and no more than three lines each. The open note is about 1,650 pixels tall at 320 wide, a little over two screens.
- Revisit if: the note grows again (then cut older sentences rather than add); Dan gives the app its real name.

### December 19, 2026: a fresh design for recruiters, "Celadon night" (pull request 164)
- Decision: the website's own pages (Home, Writing, Projects, About) get a new design, "Celadon night" (`.claude/rules/celadon-night.md`): a deep celadon band at the top of every page and in the footer, Fraunces for names and headings and Inter for reading text, rounded cards with soft shadows, and real screenshots of the apps (`images/projects/`). Home opens with a short line ("Writer · I build apps with AI · Southern California"), the name large, Dan's words exactly, "See my projects" before "Read my writing", and three app screenshots in phone frames; then three project cards with screenshots, a "What these are built with" list, and three posts with their opening lines. The Projects page shows every project as a card with a screenshot, three across on a computer; "How I built it" keeps its fold-outs.
- Why: Dan, December 19, 2026: "I want a lot more work to be done on my personal GitHub homepage, I want it to look a bit more impressive and care about design just in case recruiters look at it." Asked whether the site should keep the Substack's look, he answered: "we can do a fresh design, I just want it to look visually impressive so that when people see it they can trust the work that I do."
- Kept: every page's words, Dan's words on Home and About exactly, the menu (no Home link), the footer's three links, no Instagram, no logo image, sentence case, phone first, tabs and fold-outs, the Projects order and its saved check.
- Changed words (Claude's, for Dan to look over in the pull request): the line above the name; "See my projects" moved first, since recruiters come for the work; Home's section titles "Projects" and "Writing" with one line each; "What these are built with" and its six items (each checked in the code on December 19, 2026: HTML, CSS and JavaScript; the Claude API in Living in the Word's server; Cloudflare Workers and D1 for that server; Vercel for the Shared Bible commentary; GitHub Actions and Pages for publishing; Playwright for the saved checks); the Writing page's title "Writing" with "From The Shy Korean, my newsletter on Substack."; "How I built it" gets one line under it; About's side card is now "Where to find my work," adding links to Projects and GitHub. "This website" said "styled like my newsletter," which is no longer true, so it now says "My writing home and project list, with new posts added automatically."
- Replaces: the "Moon jar" design on these four pages (October 24, 2026), which matched the Substack; "Read my writing" first on Home (December 7, 2026). Moon jar stays for Fewer spam calls, First step smaller, Quiet room and Job search helper.
- Checked (December 19, 2026): the four pages in a cloud browser at 1280 and 500 pixels wide from the branch, with the site's fonts and screenshots loading. Not checked: 320 and 360 pixels (that browser can't be made narrower than 500, and this session's Playwright has no browser to run `scripts/check-projects-page.mjs`), a real Android phone, Safari.
- Revisit if: Dan wants parts of the Substack look back, a different first button, or the browser-tab icon (still open: the design says no logo image).

### December 19, 2026: a new intro on Home that says he builds apps too
- Decision: Home's opening words are now Dan's own: "Korean American dad. Professional overthinker, amateur life-enjoyer, tired parent of two toddlers. I write the things Asians usually don’t say out loud, especially about mental health. And I build apps with AI to help with little things in my everyday life." The page's description for search engines and shared links is a short form: "Korean American dad. I write the things Asians usually don’t say out loud, especially about mental health, and I build apps with AI."
- Why: Dan, December 19, 2026, quoting the old words: "Maybe less focused on just Christian and writer stuff, since I am also an APP builder." Shown three options, he first answered "Option 2," then wrote his own and said "Maybe something more like this." His words are used as he wrote them; only the apostrophe was changed to the curly one the site uses.
- Turned down: Claude's three options (option 2 was "… I write the things we usually don’t say out loud, and I build apps with AI, each one a step harder than the last.").
- Replaces: "A millennial Asian Christian writing the things we usually don’t say out loud." (October 24, 2026). The About page's words are unchanged.

### December 19, 2026: Bearings on the Projects page
- Decision: a public copy of Bearings (`bearings/`) and a card for it on the Projects page, after Fewer spam calls and before This website, with its note in "How I built it" in the same place. Dan: "Add it," after asking "it should be fine to have a copy there because Bearings doesn't use AI or anything right?"
- Why there: Dan named no spot; the order is most impressive first, and Bearings is new and simpler than the apps above it. Dan can move it.
- Not checked: `node scripts/check-projects-page.mjs` couldn't run (no test browser could be installed on Claude's cloud computer on December 19, 2026); its `ORDER` now includes Bearings.

### December 19, 2026: Bearings first
- Decision: Bearings moves to the top of the Projects page and its "How I built it" notes, before the Shared Bible commentary. Dan: "move bearings up, before the Bible one." It replaces Bearings after Fewer spam calls (December 19, 2026, pull request 167).
- So Home's three projects are now Bearings, the Shared Bible commentary and the Video editor; Living in the Word leaves Home but stays on the Projects page. Home's tools list is relabeled "What my projects are built with," so it stays true for tools only Living in the Word uses.

### December 21, 2026: "Try a different look" on Home
- Decision: Home gets a small section at the bottom, after Writing and before the footer: the heading "Try a different look," the line "The same page, three other ways. Just for fun.," and three small pictures side by side (Loud, Painting, Dark room) that open the pages in `themes/`. Each theme has one "Regular site" link back to Home.
- Why: Dan, December 21, 2026, after trying "Five ways in": "I don't like this being a seperate exhibit page. Maybe on the main page, we can have an option for people to have fun and try different themes, with the last 3 being theme options. And the option to go back to the regular website?"
- Claude's, for Dan to look over: where it sits (the bottom, because the top of Home is for his work, "See my projects" first), its words, and that it is small (three across even on a phone, about 340 pixels added to Home at 360 pixels wide). Turned down, and offered to him as the other choice: a small line under the two buttons at the top. Nothing else on Home changed.
- Replaces: "Five ways in" (`exhibit/`) as a hidden page (the "In force" line of the same day; pull request 169). The hall, the phone and the five-doors page are deleted.
- Checked (December 21, 2026): `node themes/tests/check.mjs`, 240 checks passed, 0 failed, in a test browser at 360 by 740 with touch and at 1280 by 800; Home's bottom seen in screenshots at both sizes. Not checked: a real Android phone, Safari.
- Revisit if: Dan wants it nearer the top, other words, or a theme that is remembered between visits.

### December 21, 2026: a project's line is never cut off (pull request 171)
- Decision: the website no longer cuts a project's one line after 3 lines with "…". That cut now applies only to posts' opening lines. On phones under 360 pixels wide, the space at the page's edges and inside the cards is 16 pixels instead of 20, so every project's line still fits in 3 lines at 320 pixels. No words changed.
- Why: since the redesign of December 19 (pull request 164) each project's words sit inside a card, which left a line 238 pixels on a phone 320 pixels wide. The lines of Video editor, Idea board and Fewer spam calls need 242, 244 and 241 pixels to fit in 3 lines, so they ended "trim an…", "snap neatly into…" and "for a grandparent t…". The same cut showed from 640 to 650 pixels wide (where cards first sit two across) and on Home's Video editor card. The saved check couldn't run on December 19, so it went unseen until December 21, when it ended "47 passed, 3 failed."
- The task (December 21, 2026): fix it in the layout, and don't shorten or reword the lines without asking Dan.
- Claude's choice, for Dan to look over: to remove the cut, not only make room. A project's line is one finished sentence; cut, it loses its end, and whole it costs one more line at worst. Three lines stays the rule, as a rule for writing: `scripts/check-projects-page.mjs` now counts the lines at 320 and 360 pixels and fails at 4, on the Projects page and on Home's three cards.
- Thrown away: the "…" after 3 lines on project lines. Posts keep theirs.
- Turned down: only smaller edges under 360 pixels (the cut stays from 640 to 650 pixels, and comes back with the next longer line); smaller text on small phones (harder to read); shortening the three lines (the words are settled, and Dan wasn't asked).
- Known and left: from 640 to 650 pixels wide those three lines take a fourth line; nothing is cut. Found on the way and not fixed: About's "Say hello" card sticks out past the screen's edge on screens narrower than 300 pixels, before this change and after.
- Checked (December 21, 2026, in a test browser with the site's fonts loaded): `node scripts/check-projects-page.mjs`, 78 passed, 0 failed (the same 78 checks against the old stylesheet: 70 passed, 8 failed); no project line cut at any width from 240 to 1300 pixels, on Projects and Home; `node themes/tests/check.mjs`, 240 passed, 0 failed; Home, Writing, Projects and About at 360 and 1280 pixels wide the same as before, pixel for pixel; at 320 each is a little shorter (Projects from 5,006 to 4,913 pixels). Not checked: a real phone, Safari, Firefox, the KakaoTalk in-app browser, a phone set to larger text.
- Revisit if: Dan wants the "…" back on project lines, or the old edges on small phones.

### December 21, 2026: Home's bio, a new last sentence
- Decision: Home's opening words are now: "Korean American dad. Professional overthinker, amateur life-enjoyer, tired parent of two toddlers. I write about mental health, and I build apps with AI to help with everyday things, for me and for people I know."
- Why: Dan, December 21, 2026: "Let's change my bio text: Korean American dad. Professional overthinker, amateur life-enjoyer, tired parent of two toddlers. I write about mental health and build apps with AI to help with little things in my everyday life. Something like that, help me refine it if needed." The first two sentences are his, unchanged since December 19, 2026.
- The last sentence: Claude's feedback (its reading, untested) was that "little things in my everyday life" undersells the apps to a recruiter, since the Projects page shows apps for his church and his small group. Asked which last sentence he wanted, with three choices (his text with one comma added, recommended; his text exactly as written; and Claude's wording that says the apps help others too), he chose "Say the apps help others too." That wording is Claude's, picked by him.
- Thrown away: "I write the things Asians usually don’t say out loud, especially about mental health." and "And I build apps with AI to help with little things in my everyday life." (December 19, 2026).
- Claude's, for Dan to look over: the short form for search engines and shared links, "Korean American dad. I write about mental health, and I build apps with AI to help with everyday things, for me and for people I know."
- The three themes show the same words (`themes/content.js`), as three sentences.
- Replaces: "a new intro on Home that says he builds apps too" (December 19, 2026), for the last two sentences and the short form.
- Not done yet: the About page. Dan, the same message: "Also, let's update the ABOUT page bio to reflect this. Because I want the text on the page to reflect that this page is for job recruiters to see." Its three paragraphs are still his words of October 24, 2026.
- Revisit if: he answers the one question the About rewrite waits on (what he worries a recruiter will think when reading about him). Nothing on any page says he is looking for work unless he says to write that.
- Checked (December 21, 2026): Home in a test browser at 360 by 740 and 1280 by 800, the new words showing, nothing scrolling sideways; `node themes/tests/check.mjs`, 296 checks passed, 0 failed. Not checked: a real Android phone, Safari, the live site.
