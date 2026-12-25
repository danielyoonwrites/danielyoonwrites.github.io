---
paths:
  - "/*.html"
  - "/style.css"
  - "/tabs.js"
---

# The "Celadon night" design (the website's own pages)

Since December 19, 2026, for Home, Writing and Projects (`style.css`), and for About until that page was removed on December 21, 2026. It replaces "Moon jar" there (Dan, December 19, 2026: a fresh design, "visually impressive so that when people see it they can trust the work that I do," with recruiters in mind). The apps in their own folders keep their own looks. `young-adults-and-ai.html` has its own inline styles and isn't part of it.

Colors (the top of `style.css`)
- night `#10302A`: the deep celadon band at the top of every page and the footer. It carries the Moon jar's celadon forward, darker.
- mint `#9FD8C0`: buttons, links and small accents on the band.
- paper `#F6F4EE` and white: the sections below the band, alternating.
- ink `#17211E`: main text. muted `#56615C`: dates, captions, small print.
- celadon `#1E6B57`: links and buttons on light backgrounds. tint `#E4EFE9`: behind screenshots and tags. line `#E2E0D8`: card edges.

Type
- Fraunces (Google Fonts, weights 400 and 500) for the name, titles and headings. Inter (400, 500, 600) for reading text, labels and buttons. Nanum Myeongjo ExtraBold only for Korean words (the Projects page loads it).
- Labels are in sentence case, in Inter, celadon or mint; no tracked capitals.

Layout
- Every page opens with the dark band: the header (the name on the left, Writing and Projects on the right; on phones under 520 pixels the menu sits under the name), then the page's title. Home's band holds the opening: a short line ("Writer · I build apps with AI · Southern California"), the name, Dan's words exactly, two buttons ("See my projects" first, then "Read my writing"), and three phones with real app screenshots: the same three apps as the cards below, the newest in front (`website.md`, "Newest first").
- Below the band: cards with rounded corners (16 pixels) and a soft shadow. Project cards show the top of the app's first screen, framed, on pale celadon; the picture is never stretched past its real size. "This website" shows its address instead of a screenshot.
- Rows of three projects on a computer (960 pixels and wider), two from 640, one on a phone. The Writing page's posts are two across from 640.
- Space at the sides (`--edge` at the top of `style.css`): 20 pixels between the screen's edge and the page, and the same between a card's edge and its words; 16 pixels for both on phones under 360 pixels wide (since December 21, 2026). From 640 pixels the page's own edge is 32.
- A project's one line always shows whole. Only a post's opening lines stop after 3 lines with "…".
- Home's last section, "Try a different look" (December 21, 2026): white, quieter than the sections above it (a smaller heading, one muted line), with three small pictures side by side, each with rounded corners (12 pixels), a thin edge and the soft shadow, and its name under it. On a computer the words sit on the left and the pictures on the right. The themes themselves (`themes/`) have their own looks and are not part of this design.
- The footer is the same dark band: the name, Substack, GitHub, Email, and the copyright line.
- No logo image on the pages: "Daniel Yoon" is the only mark there. The browser tab has an icon (since December 23, 2026): a mint "D" in Fraunces (600) on night, `images/icon-96.png`, and `images/icon-180.png` for a phone's home screen. Home, Writing, Projects and the three themes link both.
- The picture that comes with a shared link is `images/link-preview.png` (1200 by 630): his name and the line above it on Home, on night. It has words only, so it never goes out of date and needs no photo credit. When that line on Home changes, make it again.
- Pages stay short on a phone: screenshots are short (5 by 2) there, tabs and fold-outs stay.

Screenshots
- In `images/projects/` as WebP, 484 by 760 pixels, taken December 19, 2026 from the live apps at 500 pixels wide (the browser's scroll bar cropped off). Idea board's shows a sample board with two typed notes ("Weekend plans"). Never put the kids' faces, names or schools in one.
- When an app's first screen changes a lot, take a new one, the same size.

Words
- Sentence case. No exclamation marks. No emoji.
