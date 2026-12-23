# Writer app: progress (updated December 22, 2026)

The app: https://danielyoonwrites.github.io/writer-app (a hidden page, live since pull request 187, merged December 22, 2026). Read `SPEC.md`, `DECISIONS.md` and `CLAUDE.md`.

## Where it stands
- Built: the typewriter page with crossed-out words, drafts (finished, and kept by itself), comparing, one paragraph's older versions, scenes, books, how the book was written, the text file, the backup, and opening without internet.
- Tested on Claude's cloud computer in a test browser, phone and computer size, light and dark: `tests/parts-test.mjs` (179 checks, with thousands of random edits) and `tests/app-test.mjs` (59 checks). Typing was tested with the same messages Chrome on Android sends for its keyboard.
- Claude walked through the live page in the test browser on December 22, 2026, after the merge: crossing out, finishing a draft, comparing, and opening again without internet all worked.
- Not tested: a real phone, a real keyboard (Gboard, Samsung, a Korean one), Safari, the key sounds by ear.

## Waiting on Dan
1. Try it on his phone, with words he doesn't mind losing. The seven steps are in pull request 187, under "How to check it": https://github.com/danielyoonwrites/danielyoonwrites.github.io/pull/187
2. The name. "Writer app" is only a working name.

## Next step
What he finds on his phone. After that, the likely next piece is notes beside the page, or writing on both the phone and the computer (that needs a server and signing in). Dan chooses.
