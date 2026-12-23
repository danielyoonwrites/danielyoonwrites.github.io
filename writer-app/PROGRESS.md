# Writer app: progress (updated December 23, 2026)

The app: https://danielyoonwrites.github.io/writer-app (a hidden page, live since pull request 187, merged December 22, 2026). Read `SPEC.md`, `DECISIONS.md` and `CLAUDE.md`.

## Where it stands
- Live: the typewriter page with crossed-out words, drafts, comparing, one paragraph's older versions, how the book was written, the text file, the backup, opening without internet, and the diary (pull request 188, merged December 23, 2026).
- Dan tried the first version on his phone (Android, Chrome): "It works on my phone" (December 22, 2026).
- Live since pull request 191, merged December 23, 2026: the page starts at the top, a cover to choose Document, Novel or Diary, and a front page for a novel with Add chapter, idea, research, character and place. All the screens around the page were rewritten for it (`src/screens.js`, `src/route.js`, `src/kinds.js`); typing, marks and drafts weren't. Claude walked through the live page in the test browser that morning, at phone and computer size and without internet, and every step worked.
- Built, in pull request 192 (December 23, 2026), live once Dan merges it: the new look, "A, the typewriter," on every screen: a real-looking typewriter drawn in 3D, in red, blue and yellow, for phone and computer, day and night. What the app does is the same, except that a novel's front page is now a title page with its chapters typed on it. Saving, typing, marks and drafts weren't touched.
- Tested on Claude's cloud computer in a test browser: `tests/parts-test.mjs` (194 checks) and `tests/app-test.mjs` (214 checks, at 320 and 360 wide and computer size, light and dark, with a new check that no words are too faint to read). Words, drafts, a note, a document and a diary page written in the live version were all there after switching to this one, also without internet. Closing the app in the middle of a word 40 times lost nothing.
- Dan tried the version that's live on his phone, and it works (December 23, 2026). Not tested: the new look on a real phone, a Korean keyboard, Safari, the key sounds by ear.

## Waiting on Dan
1. Merge the new look, pull request 192: https://github.com/danielyoonwrites/danielyoonwrites.github.io/pull/192 (Conversation tab, Merge pull request, Confirm merge), then the five steps under "How to check it" there. He chose the look on December 23, 2026 ("A, the typewriter"), saw the pictures, and said yes to the pull request.
2. A lock on the diary: yes or no, and which kind (`DECISIONS.md`, "no lock yet").
3. The name. "Writer app" is only a working name.

## Next step
After the merge, Claude checks the live page. Then the lock.
