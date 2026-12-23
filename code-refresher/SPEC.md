# Code refresher: spec

## Who it's for
Someone who used to write HTML, CSS and JavaScript and wants it back. It works for a beginner too, but it's brisk: it reminds more than it explains.

## Learn
- 32 lessons: HTML (7), CSS (8), JavaScript (9), newer features (5), and one small page from start to finish (3).
- One lesson is one idea: two or three short paragraphs, an example, and one thing to write. "Check my code" runs it and says, line by line, what works and what doesn't yet.
- HTML and CSS show in the preview while you type. JavaScript waits for the button.
- A hint, one way to do it, and the MDN page are fold-outs under each lesson.
- Any lesson opens at any time. The first screen offers the next one after the last one done, so skipping ahead sticks.
- "Newer features" says since when each one works in all the main browsers.
- The last three lessons build a reading list page. Each uses what was written in the one before (or that lesson's answer, if it was skipped). At the end it can be saved as one file, to open in a real code editor.

## Practice
Five questions a round: a meaning, and four words to pick from. Words missed last time come first, then words never asked, then the ones not seen for longest.

## Terms
57 words with their meanings and MDN pages, in three fold-outs, with a search.

## Rules
- Saved in this browser only (`localStorage`, key `code-refresher`, one JSON object with a version number). If saving fails, a line at the top says so.
- The code typed into a lesson runs in a page that's sealed off from the app and from the internet.
- The Tab key moves on from the editor, as everywhere else, so nobody using a keyboard gets stuck in it. A row of keys gives a phone the characters that are slow to find, and "Indent."
- Phone first, light and dark, usable by keyboard and screen reader.

## The look
The box model picture in a browser's developer tools: margin orange (#f3b27e), border yellow (#f8d77e), padding green (#b9cf86), content blue (#a5d0dd). The first screen is that picture, with the next lesson in the middle, and the same colors mark the parts of the course. Everything else is quiet. One font, Recursive (Open Font License, in `fonts/`), has both a reading voice and a code voice.

## Not in it
Accounts, streaks, points, reminders, AI, and lessons on frameworks, Git or build tools.
