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
- Home (since December 7, 2026; Dan's "A, both"): his words (below, exactly), two buttons ("Read my writing" to Writing, "See my projects" to Projects), then two short lists. "Start here" has the first three posts from the Writing page's "Start here"; "Projects" has the first three projects in Dan's order, each with the same one line as on the Projects page. Three rows each, so the page stays short on a phone. When the Writing list, the Projects order or a project's line changes, change Home too. And when anything on Home changes (his words, the line above his name, the three posts or the three projects), change `themes/content.js` too, then run `node themes/tests/check.mjs`: the three themes show Home's words, and the check compares them (December 21, 2026). Home ends with "Try a different look" (since December 21, 2026, Dan's idea): the line "The same page, three other ways. Just for fun." and three small pictures side by side, Loud, Painting and Dark room, each opening that theme in `themes/`; the pictures are in `images/themes/`. It stays small and at the bottom, after Writing, and its links never use the class `card` (the saved check counts Home's cards). Since December 19, 2026 (the redesign): "See my projects" comes first and "Read my writing" second; the three projects are cards with screenshots, followed by a short "What these are built with" list (each item checked in the code; add one only when a project really uses it); the three posts show their opening lines.
- The menu shows Writing, Projects (About was the third link until December 21, 2026). There's no Home link: the name "Daniel Yoon" goes to Home.
- Projects is for two kinds of readers. All projects come first and stay short (label, name, one line of what it is, a small "What I set out to learn" line under it, link), so every project shows near the top; each project's line must show whole on a phone 320 pixels wide, in 3 lines at most. The page never cuts a project's line (since December 21, 2026): a line that is too long takes a fourth line there, and the saved check fails until the words or the spacing are looked at again. The order is Dan's, most impressive first (November 4, 2026): Video editor, Living in the Word, Idea board, Fewer spam calls, This website. Since December 19, 2026, Bearings comes first, before the Shared Bible commentary (Dan: "move bearings up, before the Bible one"), so Home's three projects are Bearings, the Shared Bible commentary and the Video editor. Since December 22, 2026, My Buena Park is fourth, between the Video editor and Living in the Word. Since December 7, 2026 the Shared Bible commentary comes before those five (Claude put it first and showed Dan the page; he named no other spot). It isn't in this repository: it has its own private repository and its own address, https://margin-gold-nu.vercel.app (Vercel), under the working name Margin, so its link leaves the site and the small print says its code is private for now. The "How I built it" notes (what I wanted, the problem, what I decided, the trade-off) come after, in the same order, in their own section as fold-outs, for anyone checking how he thinks. Never put the notes inside the project list: they push the next project out of sight (the owner's rule, October 2026). The page says once, at the top, that he builds them with AI. Quiet room is off the page for now (Dan, November 4, 2026: "remove quiet room for now because it is not functional"); once it works, it goes back with no link, because the room is shared by private link.
- Keep pages short on a phone (the owner's rule, October 2026): people won't scroll far. Use tabs or fold-outs instead of long lists.
  - Writing: two tabs, "Start here" and "Latest" (`tabs.js`). Without JavaScript both lists show.
  - Projects: the "How I built it" notes are fold-outs (HTML's own `<details>`), closed until tapped.
  - After changing the Projects page, a project's line on Home, or the cards' look in `style.css` (their spacing, their text size), run `node scripts/check-projects-page.mjs` from the repository folder (Playwright, in Claude's sessions only; port 8795): Dan's order, every project's line whole and in 3 lines at most at 320 and 360 pixels wide, on the Projects page and on Home's three cards, a "What I set out to learn" line and a link for each project, the notes in the same order, nothing scrolling sideways. Success ends "86 passed, 0 failed" with eight projects (December 22, 2026). Why a change of look needs it too: the December 19 redesign put the words inside cards, three lines were cut off at 320 pixels wide, and it went unseen until December 21 because no test browser could run on the 19th (root `DECISIONS.md`, December 21, 2026). Change its `ORDER` when Dan changes the order. On Dan's Mac it can't run as it is (no Playwright there, and `python3` opens a macOS dialog): do the same checks by hand in the browser pane, as on December 7, 2026.
  - Post opening lines stop after 3 lines with "…" (`.posts .post-excerpt` in `style.css`). Only posts: a project's line always shows whole.
- Screen sizes (since December 19, 2026, the redesign): phones first; from 640 pixels, cards two across; from 960 pixels (a computer), Home's opening beside its phone picture, rows of three projects, and "How I built it" beside its fold-outs. Under 520 pixels the menu sits under the name. Under 360 pixels the space at the page's edges and inside the cards is 16 pixels instead of 20 (`--edge` at the top of `style.css`), so every project's line fits in 3 lines at 320. From 640 to 650 pixels, where cards first sit two across, the lines of Video editor, Idea board and Fewer spam calls take a fourth line; nothing is cut. Before the redesign: one block at 896 pixels (December 7, 2026).
- One shared stylesheet: `style.css`. Pages link it as `style.css?v=8`: raise the number on every page whenever `style.css` changes, so phones don't keep an old copy (GitHub Pages lets browsers keep files for 10 minutes). The same for `tabs.js?v=1`.

## Publishing and Latest posts

- GitHub Pages publishes through the workflow `.github/workflows/publish.yml` (Pages source: GitHub Actions). It runs on every merge to main, once a day, and on "Run workflow". On other branches the publish step is skipped, so the build can be tested safely.
- Before publishing, `scripts/latest-posts.js` fills "Latest posts" on `writing.html` with the 4 newest posts. It reads Substack's post list through Jina Reader (r.jina.ai, header `X-Return-Format: text`), then the feed through Jina. It changes only the published copy, never the file in the repository.
- Don't edit between the `LATEST POSTS START` and `LATEST POSTS END` lines. The text there is the fallback if the posts can't be loaded.
- What was tested (October 2026): Substack's Cloudflare blocks GitHub's computers and Claude's sessions. Jina Reader works from GitHub but answers 401 to visitors' browsers without a key. AllOrigins, rss2json, codetabs and corsproxy.io don't work.
- GitHub turns off scheduled workflows after 60 days without repository activity; turn it back on in the Actions tab.

## Content

- The voice is like the Substack: writing, family life, the shy Korean voice. The Projects page is the exception (Dan, November 4, 2026: "I want to make it sound more impressive, as if in linkedin or something, something to sell myself"; then, the same day: "please don't use linkedin language, more normal language, but still selling myself"): it sells his work in normal words, never LinkedIn's (no "ship," "engineering partner," "product decision"), and every claim is true.
- Readers: millennial Asian Christians. Faith is part of what the site is about.
- Pastor work is not the focus of the Home or Writing pages. Never word it so it sounds like just a job. Since December 21, 2026, with the About page gone, none of the website's own pages (Home, Writing, Projects) says he is a pastor; the apps for his church and his small group are still named on Home and Projects.
- No page says he is looking for work unless he asks for that.
- When Claude drafts words in Dan's voice (his words of December 21, 2026, turning down four drafts of an About page; root `DECISIONS.md`). Settle the words with him in chat before they go into a page, and start from his own words where he has given any:
  - A list of his apps never starts with a Bible app: "I don't want to start with the Bible app".
  - No pattern sentences: "And I hate the generic \"one is a...\" Phrasing. It's so generic."
  - Say what an app does for the person using it, never a list of its features: "No one thinks about apps like this they think about usefulness, adding value to life or helping them in some way." "Think like a marketer, like how Apple introduced its products. Market how it would make people's lives better, as if the user was the main character and they could imagine what they could do with it".
  - Words about him don't open with a scene about someone else: "Why open an about second talking about someone's grandma?"
  - He does more than choose what to leave out: "Because I do more than just notice and pick what to leave out. Strengthen that section, document what I do, how I think and make me an architect".

Words already chosen (use them exactly)
- Home (since December 21, 2026; the first two sentences are Dan's own wording of December 19, 2026, and the last is the one he chose on December 21, "Say the apps help others too"): "Korean American dad. Professional overthinker, amateur life-enjoyer, tired parent of two toddlers. I write about mental health, and I build apps with AI to help with everyday things, for me and for people I know." The page's description for search engines and shared links is a short form: "Korean American dad. I write about mental health, and I build apps with AI to help with everyday things, for me and for people I know." Before: "… I write the things Asians usually don’t say out loud, especially about mental health. And I build apps with AI to help with little things in my everyday life." (December 19, 2026).
- Email for readers: thingsdanwrites@gmail.com (his writing email).

## Links

- Substack, The Shy Korean: https://thingsdandoes.substack.com
  Sign up with a celadon Subscribe button linking to https://thingsdandoes.substack.com/subscribe. Don't use Substack's embed form: its white box and gold button can't be restyled and clash with the design.
- No Instagram anywhere on the website (Dan, December 7, 2026: "let's remove the instagram from the website"): not in the footer or anywhere else. Don't add it back without asking him.
- GitHub: https://github.com/danielyoonwrites
- The footer, the same on every page (December 7, 2026): Substack, GitHub and Email (thingsdanwrites@gmail.com), then the copyright line.
