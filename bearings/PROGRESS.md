# Bearings: progress (updated December 22, 2026)

The app: https://danielyoonwrites.github.io/bearings. Read `SPEC.md`, `DECISIONS.md` and `CLAUDE.md`.

## Where it stands
- Built: Direction, Options, Review and About, with the Maya and James examples. Saved in the visitor's browser only.
- Tested in a stand-in browser (jsdom) on Claude's cloud computer, December 19, 2026: every outcome for Maya and James matches the rubric; the full flow, swap, undo, compare, the three-month re-cut, reload, adding your own area and the examples saving nothing all passed. Not tested: a real phone, Safari, a real Chrome.
- On the website since pull request 167 (merged December 19, 2026; the publish run succeeded). The newest app goes first there, so it moves back as others come; the order now is in `.claude/rules/website.md`, "Newest first."
- December 23, 2026 (pull request PRNUM): a score no longer spills out of its badge beside a long title.

## Waiting on Dan
1. On his phone (Chrome): open https://danielyoonwrites.github.io/bearings, tap "See an example: Maya," look at the Options tab, then tap "Leave the example," start his own direction, add one option and score it. Close the tab, open the link again: the option should still be there.

## Next step
Ideas, none chosen: a way to copy your board as text (to keep it elsewhere); an AI helper that sorts a brain dump into options (it would need a server and a paid AI key).
