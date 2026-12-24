---
paths:
  - "/*.html"
  - "/style.css"
  - "/tabs.js"
  - "/scripts/**"
  - "/.github/workflows/**"
---

# The website's own rules

Moved from `CLAUDE.md` on October 28, 2026, so that they load only when Claude works on the website's own files (the pages at the top of the repository, `style.css`, `tabs.js`, `scripts/` and `.github/workflows/`). The rules for every project, and the privacy rule, stay in `CLAUDE.md`. The design is "Celadon night," in `celadon-night.md`, next to this file (since December 19, 2026; before that, "Moon jar," `moon-jar.md`, which the apps still use).

Each pattern in `paths` at the top starts with `/`, which means "at the top of the repository." Without it, a pattern like `*.html` or `style.css` matches in every folder (Claude Code matches them the way `.gitignore` files do), so these rules also loaded for the apps' pages (October 31, 2026; root `DECISIONS.md`).

## Pages

- Home (`index.html`), Writing (`writing.html`), Projects (`projects.html`).
- There is no About page (since December 21, 2026, Dan's choice; root `DECISIONS.md`, "the website has no About page"). Who he is is said on Home, in his own words; what he builds, and how he decides, is on Projects. Don't add an About page back, and don't draft one, unless he asks.
- Home, from top to bottom. Each list has three items, so the page stays short on a phone (Dan's "A, both," December 7, 2026; this look since December 19, 2026):
  - His words (below, exactly), a smaller paragraph about the kind of work he likes (below, exactly), two buttons ("See my projects," then "Read my writing"), and three phones with real screenshots: the same three apps as the cards below, the newest in front.
  - On a phone or tablet (under 960 pixels) the work paragraph sits under the buttons, so "See my projects" stays on the first screen; on a computer it sits between his words and the buttons.
  - "Projects": three cards with screenshots, always the three latest: the first three on the Projects page ("Newest first," below), each with the same one line as there. Under them, a small line credits the photo in My Buena Park's picture, as long as that picture shows. Then a short "What my projects are built with" list: each item is checked in the code, and one is added only when a project really uses it.
  - "Writing": the first three posts from the Writing page's "Start here," with their opening lines.
  - "Try a different look" (Dan's idea, December 21, 2026): the line "The same page, three other ways. Just for fun." and three small pictures side by side, Loud, Painting and Dark room, each opening that theme in `themes/`; the pictures are in `images/themes/`. It stays small and at the bottom, and its links never use the class `card` (the saved check counts Home's cards).
  - When the Writing list, the first three projects or a project's line changes, change Home too. When anything on Home changes (his words, the work paragraph, the line above his name, the three posts, the three projects or the photo credit), change `themes/content.js` too, then run `node themes/tests/check.mjs`: the three themes show Home's words, and the check compares them.
- The menu shows Writing, Projects (About was the third link until December 21, 2026). There's no Home link: the name "Daniel Yoon" goes to Home.
- Projects is for two kinds of readers. All projects come first and stay short (a screenshot, a label, the name, one line of what it is, a small "What I set out to learn" line, a link), so every project shows near the top. The "How I built it" notes (what I wanted, the problem, what I decided, the trade-off) come after, in the same order, in their own section as fold-outs, for anyone checking how he thinks. Never put the notes inside the project list: they push the next project out of sight (the owner's rule, October 2026). There's no introduction over the projects, on this page or in Home's "Projects": the title, then the projects (Dan, December 22, 2026: "just take it out"). Don't write a new one unless he asks. So nothing on this page says that he builds with AI; Home does, above his name and in his bio.
  - Each project's line must show whole on a phone 320 pixels wide, in 3 lines at most. The page never cuts a project's line (since December 21, 2026): a line that is too long takes a fourth line there, and the saved check fails until the words or the spacing are looked at again.
  - The Shared Bible commentary isn't in this repository: it has its own private repository and its own address, https://margin-gold-nu.vercel.app (Vercel), under the working name Margin, so its link leaves the site and the small print says its code is private for now.
  - My Buena Park's picture shows a photo by someone else, and the photo's license (CC BY 2.0) asks for a credit. So every page that shows the picture has one, with a link to the photo and to the license: in the small print on Projects, under the three cards on Home, and with the project in each of the three themes (`credit` in `themes/content.js`). The credit comes and goes with the picture, and the saved checks hold that.
  - The planner's card and its note say how many AI drafts a visitor gets a day. The number itself is in `project-planner/server/worker.js`. When it changes, change both; the planner's own checks (`node project-planner/tests/parts-test.mjs`) fail until they match.
  - Quiet room is off the page for now (Dan, November 4, 2026: "remove quiet room for now because it is not functional"); once it works, it goes back with no link, because the room is shared by private link.
- Newest first (Dan's rule, December 22, 2026: "whenever we add a new app, add it to the top and the front, pushing the older ones back"). The order now: Assistant to the Project Manager, My Buena Park, Bearings, Shared Bible commentary, Video editor, Living in the Word, Idea board, Fewer spam calls, This website. When Dan puts a new app on the website:
  1. The Projects page: its card goes at the top of the list, and its note goes first in "How I built it." The older ones move back one place and keep their order.
  2. Home always shows the three latest, the first three on the Projects page, so the new app is the first of the three cards. On the three phones, the newest is in front (the second one in `index.html`), the next is on the left (the first one there), and the third is on the right. The app that was third leaves Home and stays on the Projects page.
  3. The three themes show the same three projects as Home: change `themes/content.js`.
  4. The saved check: put its name first in `ORDER` in `scripts/check-projects-page.mjs`, then run that check and `node themes/tests/check.mjs`. It takes Home's three from the top of `ORDER`, and fails until Home shows them.
  - It's only for apps Dan has put on the website. A hidden or private app stays hidden until he says to show it.
  - If the newest is a Bible app, ask him first where it goes: "I don't want to start with the Bible app" (December 21, 2026).
  - Home shows the three latest until Dan names the three himself (December 22, 2026: "in the future i will choose which three to recommend, but for now, our latest will naturally be our most complex so do that"). Then his three go on Home, in the themes, and in `HOME` in the saved check, and the lines here that say "the three latest" change with them.
- Keep pages short on a phone (the owner's rule, October 2026): people won't scroll far. Use tabs or fold-outs instead of long lists.
  - Writing: two tabs, "Start here" and "Latest" (`tabs.js`). Without JavaScript both lists show.
  - Projects: the "How I built it" notes are fold-outs (HTML's own `<details>`), closed until tapped.
  - After changing the Projects page, the projects or phones on Home, or the cards' look in `style.css` (their spacing, their text size), run `node scripts/check-projects-page.mjs` from the repository folder (Playwright, in Claude's sessions only; port 8795). At 320 and 360 pixels wide it checks the order, every project's line whole and in 3 lines at most (on the Projects page and on Home's cards), Home's three cards (the first three on the Projects page) and its phones, the photo credit on both pages, a "What I set out to learn" line and a link for each project, the notes in the same order, and nothing scrolling sideways. Success ends "102 passed, 0 failed" with nine projects (December 22, 2026). Why a change of look needs it too: the December 19 redesign put the words inside cards, three lines were cut off at 320 pixels wide, and it went unseen until December 21 because no test browser could run on the 19th (root `DECISIONS.md`, December 21, 2026). On Dan's Mac it can't run as it is (no Playwright there, and `python3` opens a macOS dialog): do the same checks by hand in the browser pane, as on December 7, 2026.
  - Post opening lines stop after 3 lines with "…" (`.posts .post-excerpt` in `style.css`). Only posts: a project's line always shows whole.
- Screen sizes (since December 19, 2026, the redesign): phones first; from 640 pixels, cards two across; from 960 pixels (a computer), Home's opening beside its phone picture, rows of three projects, and "How I built it" beside its fold-outs. Under 520 pixels the menu sits under the name. Under 360 pixels the space at the page's edges and inside the cards is 16 pixels instead of 20 (`--edge` at the top of `style.css`), so every project's line fits in 3 lines at 320. From 640 to 650 pixels, where cards first sit two across, the lines of Video editor, Idea board and Fewer spam calls take a fourth line; nothing is cut. Before the redesign: one block at 896 pixels (December 7, 2026).
- One shared stylesheet: `style.css`. Pages link it as `style.css?v=9`: raise the number on every page whenever `style.css` changes, so phones don't keep an old copy (GitHub Pages lets browsers keep files for 10 minutes). The same for `tabs.js?v=1`.

## Publishing and Latest posts

- GitHub Pages publishes through the workflow `.github/workflows/publish.yml` (Pages source: GitHub Actions). It runs on every merge to main, once a day, and on "Run workflow". On other branches the publish step is skipped, so the build can be tested safely.
- Before publishing, `scripts/latest-posts.js` fills "Latest posts" on `writing.html` with the 4 newest posts. It reads Substack's post list through Jina Reader (r.jina.ai, header `X-Return-Format: text`), then the feed through Jina. It changes only the published copy, never the file in the repository.
- Don't edit between the `LATEST POSTS START` and `LATEST POSTS END` lines. The text there is the fallback if the posts can't be loaded.
- What was tested (October 2026): Substack's Cloudflare blocks GitHub's computers and Claude's sessions. Jina Reader works from GitHub but answers 401 to visitors' browsers without a key. AllOrigins, rss2json, codetabs and corsproxy.io don't work.
- GitHub turns off scheduled workflows after 60 days without repository activity; turn it back on in the Actions tab.

## Content

- The voice is like the Substack: writing, family life, the shy Korean voice. The Projects page is the exception (Dan, November 4, 2026: "I want to make it sound more impressive, as if in linkedin or something, something to sell myself"; then, the same day: "please don't use linkedin language, more normal language, but still selling myself"): it sells his work in normal words, never LinkedIn's (no "ship," "engineering partner," "product decision"), and every claim is true.
- Readers: millennial Asian Christians. Faith is part of what the site is about.
- Pastor work is not the focus of the Home or Writing pages. Never word it so it sounds like just a job. Since December 21, 2026, with the About page gone, none of the website's own pages (Home, Writing, Projects) says he is a pastor; the apps for his church and his small group are still named on Projects (not on Home since December 22, 2026, when the planner came and the Shared Bible commentary left).
- No page says he is looking for work unless he asks for that.
- When Claude drafts words in Dan's voice (his words of December 21, 2026, turning down four drafts of an About page; root `DECISIONS.md`). Settle the words with him in chat before they go into a page, and start from his own words where he has given any:
  - A list of his apps never starts with a Bible app: "I don't want to start with the Bible app".
  - No pattern sentences: "And I hate the generic \"one is a...\" Phrasing. It's so generic."
  - Say what an app does for the person using it, never a list of its features: "No one thinks about apps like this they think about usefulness, adding value to life or helping them in some way." "Think like a marketer, like how Apple introduced its products. Market how it would make people's lives better, as if the user was the main character and they could imagine what they could do with it".
  - A project's card says first what the thing is, then what you put in and what you get back. Asked what would make him scroll past an app on someone else's site, he answered: "maybe not knowing what it does?" (December 22, 2026). A name that's a joke or a picture needs it most.
  - Words about him don't open with a scene about someone else: "Why open an about second talking about someone's grandma?"
  - He does more than choose what to leave out: "Because I do more than just notice and pick what to leave out. Strengthen that section, document what I do, how I think and make me an architect".

Words already chosen (use them exactly)
- Home (since December 22, 2026, when Dan shortened it, "Shorten my bio"; the first two sentences are his own, and the last is the one he chose on December 21, "Say the apps help others too"): "Korean American dad. Professional overthinker, amateur life-enjoyer, tired parent. I write about mental health, and I build apps with AI to help with everyday things, for me and for people I know." Don't add to it unless he asks. The page's description for search engines and shared links is a short form: "Korean American dad. I write about mental health, and I build apps with AI to help with everyday things, for me and for people I know."
- Home, the work paragraph (since December 23, 2026; "for now," he said, so ask him again before treating it as final): "My favorite kind of work is taking something confusing and making it easy to use. It’s the one place where being an overthinker actually helps. I worry about every spot where you might get stuck, and I keep fixing it until you don’t. I do the overthinking so you don’t have to." In `themes/content.js` it is `work`. No job history or numbers there: "i don't want this to read like a resume" (Dan, the same day).
- Email for readers: thingsdanwrites@gmail.com (his writing email).

## Links

- Substack, The Shy Korean: https://thingsdandoes.substack.com
  Sign up with a celadon Subscribe button linking to https://thingsdandoes.substack.com/subscribe. Don't use Substack's embed form: its white box and gold button can't be restyled and clash with the design.
- No Instagram anywhere on the website (Dan, December 7, 2026: "let's remove the instagram from the website"): not in the footer or anywhere else. Don't add it back without asking him.
- GitHub: https://github.com/danielyoonwrites
- The footer, the same on every page (December 7, 2026): Substack, GitHub and Email (thingsdanwrites@gmail.com), then the copyright line.
