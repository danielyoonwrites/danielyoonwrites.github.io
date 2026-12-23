# Writer app: progress (updated December 23, 2026)

The app: https://danielyoonwrites.github.io/writer-app (a hidden page, live since pull request 187, merged December 22, 2026). Read `SPEC.md`, `DECISIONS.md` and `CLAUDE.md`.

## Where it stands
- Live: the typewriter page with crossed-out words, drafts, comparing, one paragraph's older versions, how the book was written, the text file, the backup, opening without internet, and the diary (pull request 188, merged December 23, 2026).
- Dan tried the first version on his phone (Android, Chrome): "It works on my phone" (December 22, 2026).
- Live since pull request 191, merged December 23, 2026: the page starts at the top, a cover to choose Document, Novel or Diary, and a front page for a novel with Add chapter, idea, research, character and place. All the screens around the page were rewritten for it (`src/screens.js`, `src/route.js`, `src/kinds.js`); typing, marks and drafts weren't. Claude walked through the live page in the test browser that morning, at phone and computer size and without internet, and every step worked.
- Live since pull request 192, merged December 23, 2026: the new look, "A, the typewriter," on every screen: a real-looking typewriter drawn in 3D, in red, blue and yellow, for phone and computer, day and night. What the app does is the same, except that a novel's front page is now a title page with its chapters typed on it. Saving, typing, marks and drafts weren't touched. Claude walked through the live page in the test browser right after, at phone and computer size and without internet, and every step worked.
- Tested on Claude's cloud computer in a test browser: `tests/parts-test.mjs` (194 checks) and `tests/app-test.mjs` (214 checks, at 320 and 360 wide and computer size, light and dark, with a check that no words are too faint to read). Words, drafts, a note, a document and a diary page written in the version before were all there after switching to this one, also without internet. Closing the app in the middle of a word 40 times lost nothing.
- Dan on the version before this one (December 23, 2026): "the app is ugly but it works." Not tested: the new look on a real phone, a Korean keyboard, Safari, the key sounds by ear.

## Waiting on Dan
1. Try the new look on his phone: the five steps under "How to check it" in pull request 192, https://github.com/danielyoonwrites/danielyoonwrites.github.io/pull/192. He chose it on December 23, 2026 ("A, the typewriter"), saw the pictures, and merged it.
2. Which lock the diary gets. Dan, December 23, 2026: "I want to use it, especially the diary," and "Can we make it secure?" Offered: A, a passcode that scrambles the diary, with a recovery code to write down (Claude's pick; losing both loses the diary for good); B, a passcode that only covers the screen. Tried on the live page: the browser can do A by itself (PBKDF2, then AES-GCM), with nothing added and nothing sent. The backup file has to be scrambled too: today anybody can read it.
3. The name. "Writer app" is only a working name.

## Next step
The lock, then the formatting. Dan, the same message: "what kind of formatting options can we add eventually it doesn't need to be a lot." Suggested: italic, bold, a scene break, and a simple list for the diary (untested). Also "Can we add the type writer sound": it's already there, off, under "Settings and backup," "Key sounds." Dan hasn't heard it yet. In the test browser, 51 letters played 51 key sounds and the bell.

Tried on the live page that day: 30 evenings of diary pages, the app closed right after the last letter each time: all 30 were whole, and the same after moving them to an empty browser with a backup file.
