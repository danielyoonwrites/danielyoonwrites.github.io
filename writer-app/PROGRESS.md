# Writer app: progress (updated December 23, 2026)

The app: https://danielyoonwrites.github.io/writer-app (a hidden page, live since pull request 187, merged December 22, 2026). Read `SPEC.md`, `DECISIONS.md` and `CLAUDE.md`.

## Where it stands
- Live: the typewriter page with crossed-out words, drafts, comparing, one paragraph's older versions, how the book was written, the text file, the backup, opening without internet, and the diary (pull request 188, merged December 23, 2026).
- Dan tried the first version on his phone (Android, Chrome): "It works on my phone" (December 22, 2026).
- Live since pull request 191, merged December 23, 2026: the page starts at the top, a cover to choose Document, Novel or Diary, and a front page for a novel with Add chapter, idea, research, character and place. All the screens around the page were rewritten for it (`src/screens.js`, `src/route.js`, `src/kinds.js`); typing, marks and drafts weren't. Claude walked through the live page in the test browser that morning, at phone and computer size and without internet, and every step worked.
- Tested on Claude's cloud computer in a test browser, phone and computer size, light and dark: `tests/parts-test.mjs` (194 checks) and `tests/app-test.mjs` (205 checks). Words, drafts and a diary page written in the live version were all there after switching to this one. Closing the app in the middle of a word lost nothing in 80 tries (chapter, idea, document and diary).
- Not tested: this version on a real phone, a Korean keyboard, Safari, the key sounds by ear.

## Waiting on Dan
1. Try the cover, the novel page and the diary on his phone, with nothing private in the diary yet. The seven steps are in pull request 191, under "How to check it": https://github.com/danielyoonwrites/danielyoonwrites.github.io/pull/191
2. A lock on the diary: yes or no, and which kind (`DECISIONS.md`, "no lock yet").
3. The name. "Writer app" is only a working name.

## Next step
What he finds on his phone, then the lock.
