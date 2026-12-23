# Writer app: progress (updated December 22, 2026)

The app, once it's merged: https://danielyoonwrites.github.io/writer-app. Read `SPEC.md`, `DECISIONS.md` and `CLAUDE.md`.

## Where it stands
- Built: the typewriter page with crossed-out words, drafts (finished, and kept by itself), comparing, one paragraph's older versions, scenes, books, how the book was written, the text file, the backup, and opening without internet.
- Tested on Claude's cloud computer in a test browser, phone and computer size, light and dark: `tests/parts-test.mjs` (179 checks, with thousands of random edits) and `tests/app-test.mjs` (59 checks). Typing was tested with the same messages Chrome on Android sends for its keyboard.
- Not tested: a real phone, a real keyboard (Gboard, Samsung, a Korean one), Safari, the key sounds by ear.

## Waiting on Dan
1. Merge pull request 187: https://github.com/danielyoonwrites/danielyoonwrites.github.io/pull/187
2. Try it on his phone, with words he doesn't mind losing. The seven steps are in that pull request, under "How to check it."
3. The name. "Writer app" is only a working name.

## Next step
What he finds on his phone. After that, the likely next piece is notes beside the page, or writing on both the phone and the computer (that needs a server and signing in). Dan chooses.
