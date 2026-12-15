# David and Goliath: progress (updated December 15, 2026)

A little game for young kids (a working name): pull back David's sling, let go, and hit Goliath on the head. Ten levels, five stones a level, no "you lose" screen. It's at https://danielyoonwrites.github.io/david-and-goliath (not linked from the website, not listed in search engines). Read `SPEC.md`, `DECISIONS.md` and `CLAUDE.md`.

## Where things stand
- Live: the first version, pull request 159 (merged December 15, 2026): five levels, aim by pulling back anywhere, a head hit makes Goliath fall on his face, five more stones after five misses.
- Built: build step 2, ten levels, in pull request 161 (open, December 15, 2026), after Dan's "Maybe add a few more levels with Goliath jumping up and down or moving back and forth, the jars in front don't do much of an obstacle" and his "Rework levels 2 to 5".
  - Levels 2 to 5 rebuilt: a stack of six jars, a stone wall with jars, a tall wooden stand on the hill, a wooden table piled with jars.
  - Levels 6 to 10 new: Goliath walks, jumps, or both, slowly, each time behind a pile.
  - The piles reach about as high as his head, so the easy straight throw hits them: throw higher, or knock jars off first. The aiming dots stop where a pile is in the way.
  - A heavier stone, so a hard throw knocks jars flying; gray stone walls that don't move.
  - Jars are held exactly still while a child aims; a landed stone rolls to a stop, so the next one is ready in about two seconds.
- Checked in Chromium, as a Pixel 7 upright and sideways: 55 checks of the levels (`tests/levels-test.mjs`) and 54 of the page (`tests/page-test.mjs`), with real touch events, including a finger's throw that hits the walking Goliath on level 6 and the end screen after level 10. A stress test of 576 throws found no jar held in mid-air. Claude looked at the screenshots.
- Not checked: a real phone, Safari, the KakaoTalk in-app browser, the sounds and the buzz (the test browser plays no sound), real kids. Whether ten levels with real obstacles are too hard for a 4-year-old is the big unknown.
- Branch: `claude/laughing-johnson-33mtjk` (this session's), restarted from main after each merge.

## Next step
Build step 3 (`SPEC.md`, "Build plan"): Dan's phone check, then his kids play. What they do and say decides what changes. Their names and faces never go in this public repository.

## Waiting on Dan
1. Merge pull request 161: https://github.com/danielyoonwrites/danielyoonwrites.github.io/pull/161, Conversation tab, Merge pull request, Confirm merge. Publishing takes a minute or two.
2. The check on the phone (Chrome), turned sideways if it turns:
   1. Open Chrome and go to https://danielyoonwrites.github.io/david-and-goliath and tap "Play". If the old version shows, pull the page down to reload it.
   2. Level 1 is the same as before. Win it and tap "Next".
   3. Level 2 has a tall stack of jars in front of Goliath. Pull back for a flat throw: the white dots stop at the jars. A hard throw at the top of the stack knocks jars off. Then win by throwing higher, over the jars.
   4. Play on to level 6: Goliath walks back and forth. Level 7: he jumps, with a soft stomp when he lands.
   5. Play to level 10, or as far as you like. Does any level feel too hard for your kids?
   6. Tap < (the phone's Back button). It goes to the first screen.
3. Then let your kids play, and tell Claude what they did and said (not their names): which levels were fun, and where they got stuck.
4. The first open question, the name: "David and Goliath" is a working name (`SPEC.md`, "Open questions").

## How to run and check it
- The levels: `node david-and-goliath/tests/levels-test.mjs` from the repository folder. No browser; it tries a grid of 493 throws on each level (at six moments on the levels where Goliath moves), with and without the pile. Success ends "55 passed, 0 failed" (about two minutes).
- The page: `node david-and-goliath/tests/page-test.mjs` from the repository folder. It serves this folder on http://127.0.0.1:8798 (that port must be free), plays it in Chromium as a Pixel 7 upright and sideways with real touch events, and blocks every outside site. Success ends "54 passed, 0 failed" (about two minutes).
- With screenshots: add a folder, `node david-and-goliath/tests/page-test.mjs /path/to/folder`.
- After changing a level in `sim.js`, run the levels check: every level must stay winnable with one stone, and its pile must still be in the way.
