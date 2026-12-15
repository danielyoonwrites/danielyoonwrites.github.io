# David and Goliath: progress (updated December 15, 2026)

A little game for young kids (a working name): pull back David's sling, let go, and hit Goliath on the head. Five levels, five stones a level, no "you lose" screen. It will be at https://danielyoonwrites.github.io/david-and-goliath once pull request 159 merges (not linked from the website, not listed in search engines). Read `SPEC.md`, `DECISIONS.md` and `CLAUDE.md`.

## Where things stand
- Built: build step 1, the first version, in pull request 159 (open, December 15, 2026).
  - Aim by pulling back anywhere and letting go, with dots that show where the stone will go; David's sling whirls while you pull.
  - Five levels: Goliath alone, three jars, a pile of six jars, Goliath on a hill, a wooden stand with jars.
  - A head hit makes Goliath wobble and fall on his face; a hit on his armor bounces off, with "Aim for his head".
  - After five misses, five more stones. A hand shows how to pull back on level 1.
  - Start-again and sound buttons; the phone's Back button goes to the first screen.
- Checked in Chromium, as a Pixel 7 upright and sideways: 12 checks of the levels (`tests/levels-test.mjs`) and 46 of the page (`tests/page-test.mjs`), with real touch events. Claude looked at the screenshots.
- Not checked: a real phone, Safari, the KakaoTalk in-app browser, the sounds and the buzz (the test browser plays no sound), real kids.
- Branch: `claude/laughing-johnson-33mtjk` (this session's), restarted from main after each merge.

## Next step
Build step 2 (`SPEC.md`, "Build plan"): Dan's phone check, then his kids play. What they do and say decides what changes. Their names and faces never go in this public repository.

## Waiting on Dan
1. Merge pull request 159: https://github.com/danielyoonwrites/danielyoonwrites.github.io/pull/159, Conversation tab, Merge pull request, Confirm merge. Publishing takes a minute or two.
2. The check on the phone (Chrome):
   1. Open Chrome and go to https://danielyoonwrites.github.io/david-and-goliath
   2. The first screen says "David and Goliath". Tap "Play".
   3. A hand shows the pull. Put your finger anywhere, pull back toward the bottom left, and watch the white dots. Let go.
   4. Hit Goliath on the head. He wobbles and falls on his face, and "Goliath fell down." shows. Tap "Next".
   5. On purpose, hit his body. It clangs and says "Aim for his head". Does the sound play?
   6. Tap < (the phone's Back button). It goes to the first screen.
   7. If your phone turns the screen when you turn it, turn it sideways and play a level. The picture is bigger.
   8. Tap the speaker button at the top right. The sound turns off, and stays off next time.
3. Then let your kids play, and tell Claude what they did and said (not their names).
4. The first open question, the name: "David and Goliath" is a working name (`SPEC.md`, "Open questions").

## How to run and check it
- The levels: `node david-and-goliath/tests/levels-test.mjs` from the repository folder. No browser; it tries 903 throws on each level. Success ends "12 passed, 0 failed" (about 10 seconds).
- The page: `node david-and-goliath/tests/page-test.mjs` from the repository folder. It serves this folder on http://127.0.0.1:8798 (that port must be free), plays it in Chromium as a Pixel 7 upright and sideways with real touch events, and blocks every outside site. Success ends "46 passed, 0 failed" (about a minute).
- With screenshots: add a folder, `node david-and-goliath/tests/page-test.mjs /path/to/folder`.
- After changing a level in `sim.js`, run the levels check: every level must stay winnable with one stone.
