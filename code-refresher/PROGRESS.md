# Code refresher: progress (updated December 23, 2026)

The app, once it's merged: https://danielyoonwrites.github.io/code-refresher. Read `SPEC.md`, `DECISIONS.md` and `CLAUDE.md`.

## Where it stands
- Built: 32 lessons that check typed code, practice on 57 terms, and the list of terms.
- Tested on Claude's cloud computer in Chromium, phone and computer size, light and dark: `tests/app-test.mjs`. Every lesson's answer passes, its starting code doesn't, and 37 other tries (other right answers and near misses) get what they should. An accessibility checker (axe-core) found nothing on the seven screens tried. All 84 MDN links were found in MDN's source.
- Not tested: a real phone and its keyboard, Safari, Firefox, a screen reader.

## Waiting on Dan
1. Merge pull request NNN: https://github.com/danielyoonwrites/danielyoonwrites.github.io/pull/NNN
2. Try the first lesson, on his computer or his phone. The steps are in that pull request, under "How to check it."
3. The name. "Code refresher" is only a working name.

## Next step
What he finds. After that, the likely choices are an editor with colored code, or more lessons where he gets stuck.
