# Bearings: progress (updated December 19, 2026)

The app: https://danielyoonwrites.github.io/bearings (after the pull request that adds it merges). Read `SPEC.md`, `DECISIONS.md` and `CLAUDE.md`.

## Where it stands
- Built: Direction, Options, Review and About, with the Maya and James examples. Saved in the visitor's browser only.
- Tested in a stand-in browser (jsdom) on Claude's cloud computer, December 19, 2026: every outcome for Maya and James matches the rubric; the full flow, swap, undo, compare, the three-month re-cut, reload, adding your own area and the examples saving nothing all passed. Not tested: a real phone, Safari, a real Chrome.
- On the website since pull request 167 (merged December 19, 2026; the publish run succeeded). Before the Shared Bible commentary since pull request 168 (Dan: "move bearings up, before the Bible one"): first on Home, and second on the Projects page since December 22, 2026, when the newest app started going first (root `DECISIONS.md`).

## Waiting on Dan
1. On his phone (Chrome): open https://danielyoonwrites.github.io/bearings, tap "See an example: Maya," look at the Options tab, then tap "Leave the example," start his own direction, add one option and score it. Close the tab, open the link again: the option should still be there.

## Next step
Ideas, none chosen: a way to copy your board as text (to keep it elsewhere); an AI helper that sorts a brain dump into options (it would need a server and a paid AI key).
