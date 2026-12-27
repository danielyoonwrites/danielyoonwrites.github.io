# The Next Word: progress (updated December 27, 2026)

The app, once it's merged: https://danielyoonwrites.github.io/learn-ai. Read `SPEC.md`, `DECISIONS.md` and `CLAUDE.md`.

## Where it stands
- Built: 36 short lessons in four parts (what it is, asking well, using it well, setting it up), practice with questions that come back, six tools, a word list, and an About page. Every fact has its source's own words beside it.
- Read by helpers before Dan saw it: two compared every claim with its page, and one argued against the whole thing. What they found is fixed. What changed because of them is in `DECISIONS.md`.
- Tested on Claude's cloud computer in Chromium: every lesson and screen, used the way a person would, at phone, small phone and computer size, light and dark (`tests/app-test.mjs`); an accessibility checker (axe-core) on every screen; and every quotation and price against its own page.
- Not tested: a real phone, Safari, Firefox, a screen reader, and anyone who is new to AI. Whether it teaches what it means to is only a hope until somebody tries it.

## Waiting on Dan
1. Merge pull request 204 (https://github.com/danielyoonwrites/danielyoonwrites.github.io/pull/204, Conversation tab, Merge pull request, Confirm merge), and wait about 3 minutes.
2. On his phone: open https://danielyoonwrites.github.io/learn-ai, tap "Rabbit," then "Start the first lesson," and go through it with "Next." Then "Your first chat," which comes next. Then "Tools" at the bottom, and "Plan a setup," with one real job in mind. Was there a screen where he didn't know what it meant, or what to do next?
3. The name. "The Next Word" is only a working name.
4. "How to promote well" was read as "how to prompt well." If he meant promoting something, that part is missing.

## Next step
What he finds. After that, the most useful thing would be to watch one person who has never used AI go through the first four lessons, without helping. Where they stop is where the app needs work.

## Unsettled
- Whether touching and holding brings up Paste on an iPhone, as the line after "Copy this" says. Google's page confirms it for Android; Apple's page doesn't say. How to check is in `DECISIONS.md`, "a lesson for somebody who has never opened an AI app."
- What OpenAI's own pages say about ChatGPT's ages, ads and privacy switch. They couldn't be opened, and the app says so.
- How much worse people with AI did in the consultants study. The lesson only says that they did worse. Where to look is in `DECISIONS.md`, "where sources disagree or were corrected."
