# David and Goliath

Read `PROGRESS.md` first (where it stands and the next step), then `DECISIONS.md` (choices and their reasons) and `SPEC.md`.

A little game for young kids (a working name; started December 15, 2026): pull back David's sling, let go, and hit Goliath on the head. It lives in this folder and is published at https://danielyoonwrites.github.io/david-and-goliath (not linked from the website and not listed in search engines while Dan's family tries it).

## Rules for working here

- Same rules as the website's `CLAUDE.md`: plain words for a beginner, one finished piece of work per pull request with a check Dan does, phone first, and screenshots before every pull request.
- It has its own look (`SPEC.md`, "The look"), not the website's Moon jar.
- For young kids, about 4 to 8 (Dan's "Young kids"). Keep it gentle and easy: no "you lose" screen, no blood, nothing scary. Goliath falls on his face and the game stops there. Words are few and short, for a grown-up to read aloud.
- Take nothing from Angry Birds but the idea: no birds, pigs, Y-shaped slingshot, or its art, sounds, names or levels.
- Bible: quote no verse in the game; say things in plain words and name the chapter. Check any detail against the ESV (Dan reads the NASB, ESV and NIV). esv.org is blocked from Claude's sessions; the ESV text is in https://github.com/thiagobodruk/bible (`json/en_esv.json`), and the notes must say it was checked there.
- No accounts, server, ads, analytics or tracking. Only the sound setting is saved, in the browser (`localStorage`, key `david-and-goliath-sound`).
- `sim.js` has the levels, the physics and what counts as a hit, with no drawing; `game.js` draws and reads the finger. Keep them apart, so the levels check runs in Node.
- Matter.js 0.20.0 is copied into `vendor/` with its license file. To update it: `npm pack matter-js@<version>` in a scratch folder, copy `build/matter.min.js` and `LICENSE`, change the `?v=` on its script line in `index.html`, and run both checks.
- The page has a Content-Security-Policy near the top of `index.html`: it may only use its own files. No inline scripts or `style="..."` attributes.
- Run both saved checks after any change (`PROGRESS.md`, "How to run and check it"); each must end "0 failed". After changing a level, every level must still be winnable with one stone, and its pile must still be in the way (Dan found the first version's jars weren't; `DECISIONS.md`).
- Raise the `?v=` number on the links in `index.html` whenever `style.css`, `sim.js` or `game.js` changes.
- This repository is public. Never put the owner's kids' names, faces or schools here, in text, images or file names, and no screenshots or recordings of real people playing.
