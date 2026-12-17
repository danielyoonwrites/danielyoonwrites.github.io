# Fewer spam calls: progress (updated December 17, 2026)

The guide: https://danielyoonwrites.github.io/fewer-spam-calls. Read `SPEC.md` (what it does and why), `DECISIONS.md` (choices and their reasons) and `CLAUDE.md`.

## Where it stands
- Built, with one fact check left (the Samsung steps). Pull requests 20 to 24 built it: the spec, the first version, the questions-first redesign, button and caching fixes, and a full fact check. Build plan steps 1 to 3 are done; step 4, the final pass, waits on the Samsung check.
- New look for older eyes, build plan step 5 (Dan's "Look B low vision font," the evening of December 16, 2026, Pacific): built December 17, 2026, in a pull request waiting for his merge. A font made for readers with low vision, bold for the words to look for on the phone, all text at 7:1 contrast, a progress bar, numbered steps, a big call button, a real Back button, a panel of answers and steps on a computer, and "Print my steps" at the end. Details in `SPEC.md` ("Design") and `DECISIONS.md`.
- A guide for anyone in the US, written for seniors. Three big-button questions (phone, phone company, California), then only the matching steps, one per screen, then "You're all set." Nothing is saved; it never asks for a phone number.
- Facts were checked on every official page on October 24, 2026 (FTC, FCC, T-Mobile, Verizon, AT&T, Apple, Google, California's DROP), by opening each page from GitHub through Jina Reader and reading the exact lines. They were not rechecked for the new look (no fact changed; the official pages were blocked from the session on December 16 and 17, 2026, and a request to allow them was rejected). Recheck them before the next change.
- Not confirmed directly:
  - The Samsung steps. Samsung's site couldn't be read, so they rest on search results of Samsung's Smart Call page.
  - "Free" for Verizon and AT&T, which comes from their pages as quoted in search results.
- Not recorded either way: build plan step 4 also says to check the iPhone steps on a real iPhone. The notes list only the Samsung check as left.
- Delayed by Dan (no reason recorded): Korean and Spanish versions. When resumed: a language choice on the first screen, one page per language, phone menu words taken from Apple, Google and Samsung's own Korean and Spanish help pages, and a native speaker reviews each version before it's shared.

## Waiting on Dan
1. Merge the new look: its pull request on GitHub (Conversation tab, Merge pull request, Confirm merge). The link is in the pull request list: https://github.com/danielyoonwrites/danielyoonwrites.github.io/pulls
2. After the merge, a minute or two later, on his phone (Chrome): open https://danielyoonwrites.github.io/fewer-spam-calls, answer the three questions, tap "Done, next step" through every step, and tap < to check that Back works. On his computer: open the same link, check the panel on the left, and on the last screen tap "Print my steps" (the print preview should show only his steps).
3. The Samsung check, on a real Samsung Galaxy phone: on that phone, open https://danielyoonwrites.github.io/fewer-spam-calls, tap "Samsung Galaxy," answer the other two questions, then tap "Done, next step" until the Samsung step shows. Do what it says in that phone's own Phone app: the three dots, Settings, Caller ID and spam protection, Block spam and scam calls. Tell Claude whether each name matches what the phone shows (a screenshot of each screen helps).

## Next step
After the merge: a fact recheck on every official page (it needs the official sites, blocked from the December 16 and 17 session), then finish build plan step 4 with Dan's Samsung check. If the phone shows different names, fix the Samsung step, then update the "Last checked" date and the sources list (rules in `CLAUDE.md`). Step 4 also names a check of the iPhone steps on a real iPhone that no note records as done: ask Dan about it. The Korean and Spanish versions wait until Dan resumes them.

## Dead ends
- Reading Samsung's help page (https://www.samsung.com/us/support/answer/ANS10003438/) through the page reader, Jina Reader on GitHub, on October 24, 2026: Samsung blocked it.
- December 16 and 17, 2026: health.gov, nia.nih.gov, nngroup.com, brailleinstitute.org, fonts.google.com, pmc.ncbi.nlm.nih.gov, acl.gov, govinfo.gov and webarchive.library.unt.edu were blocked from the session (curl and the page reader); the request to allow them and the official fact pages was rejected. What opened: WCAG's own files on raw.githubusercontent.com (w3c/wcag), and the fonts' READMEs and descriptions on GitHub (googlefonts, google/fonts).

## How to check it works
- On a phone, open https://danielyoonwrites.github.io/fewer-spam-calls and go through it with your own answers, then again with "I'm not sure."
- Nothing shows below the buttons until the last screen, "You're all set." That screen has the list of your steps, "Print my steps," "Start over," the sources (a fold-out, "Where this comes from," with the "last checked" date) and "Made by Daniel Yoon."
- On a computer (900 pixels and wider), a panel on the left lists your answers and steps; on the last screen the card doesn't repeat the list.
- Tap every link once, and follow the steps for your own phone and phone company.
- Without JavaScript, every step shows on one page.
- Claude's saved check (December 17, 2026): from the repository folder, `node scripts/check-fewer-spam-calls.mjs` (Playwright, in Claude's sessions only; port 8796). At 320, 360 and 1280 pixels wide, for four sets of answers: the right steps in order, Back and Start over, every piece of text at 7:1 contrast or more on every screen, every button at least 44 pixels tall, no sideways scrolling, printing only that person's steps; and without JavaScript, every step on one page. Success ends "359 passed, 0 failed". With the old lighter gray put back for a moment, it failed 62 checks, so it does catch low contrast.
- After a change to `style.css` or `guide.js`, raise the `?v=` number on their file links (now `?v=4`), or phones may keep the old copy for up to 10 minutes.
