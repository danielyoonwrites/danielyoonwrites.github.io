# Writer app: progress (updated December 23, 2026)

The app: https://danielyoonwrites.github.io/writer-app (a hidden page, live since pull request 187, merged December 22, 2026). Read `SPEC.md`, `DECISIONS.md` and `CLAUDE.md`.

## Where it stands
- Built: the typewriter page with crossed-out words, drafts (finished, and kept by itself), comparing, one paragraph's older versions, scenes, books, how the book was written, the text file, the backup, and opening without internet.
- Dan tried the first version on his phone (Android, Chrome): "It works on my phone" (December 22, 2026).
- The diary (December 22, 2026): live since pull request 188, merged December 23, 2026. Claude walked through the live page in the test browser that morning, and every step worked. One page for each day, one tap from the book, on a yellow machine. It keeps crossed-out words and older versions like the book, and it's in the backup.
- Tested on Claude's cloud computer in a test browser, phone and computer size, light and dark: `tests/parts-test.mjs` (184 checks) and `tests/app-test.mjs` (96 checks, 37 of them for the diary: midnight, the next day, backups, tearing out a page). Words written in the first version were all there after switching to this one. Closing the diary in the middle of a word lost nothing in 30 tries.
- Not tested: the diary on a real phone, a Korean keyboard, Safari, the key sounds by ear.

## Waiting on Dan
1. Try the diary on his phone, with nothing private in it yet. The seven steps are in pull request 188, under "How to check it": https://github.com/danielyoonwrites/danielyoonwrites.github.io/pull/188
2. A lock on the diary: yes or no, and which kind (`DECISIONS.md`, "no lock yet").
3. The name. "Writer app" is only a working name.

## Next step
What he finds on his phone, and the lock. After that, notes beside the page, or writing on both the phone and the computer (that needs a server and signing in). Dan chooses.
