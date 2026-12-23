# Writer app (a working name)

A free app for writing novels, on a typewriter page that keeps every draft. Backspace crosses words out instead of erasing them, any two drafts can be compared, and any paragraph's older versions can come back. It also has a diary, with one page for each day.

- Read `SPEC.md` (what it does and the rules), `DECISIONS.md` (choices and reasons) and `PROGRESS.md` (where it stands). The research behind it is in Dan's private wiki, "What novelists need."
- The code is in `src/`. The website serves the built files: `app.js`, `sw.js` and the `?v=` stamps in `index.html`. After any change to `src/`, `style.css`, `index.html`, `fonts/` or `icons/`: `cd writer-app && npm install && npm run build`, and commit what it changed. Never edit `app.js` or `sw.js` at the top of this folder by hand.
- Where things are: `src/marks.js` (crossed-out and new words, the heart of it), `src/words.js` (counting, comparing, following a paragraph back), `src/store.js` (saving, the backup file), `src/panels.js` (every screen over the page), `src/app.js` (the page, typing, saving while you write), `src/sound.js`, `src/sw.js` (opens without internet).
- Built with CodeMirror 6 (MIT), jsdiff (BSD-3-Clause) and esbuild (only for the build). Fonts: Courier Prime and Archivo, both under the Open Font License, in `fonts/`.
- No AI, no accounts, no server. The page's security line (CSP) has `connect-src 'none'`: the page can't send anything to anyone. Don't loosen it without asking Dan.
- The page's text never holds crossed-out words. They're kept beside it with their place, so a phone's keyboard, undo and saving work on plain text. Keep it that way.
- Never put a new state in an old CodeMirror view (`setState`): Chrome on Android goes on typing into the last scene's text. `show()` in `src/app.js` makes a new view each time.
- Never say the app proves that no AI was used. It can't: somebody can type in words an AI wrote. It shows "how this book was written."
- What somebody writes must never be lost. Before changing `src/store.js`, or the saving in `src/app.js`, read "Saving" in `SPEC.md`. Books saved by an older version must always open.
- A diary page is saved like a scene (`book: 'diary'`, id `diary 2026-12-22`), so typing, saving and backups work the same. There's no diary in the list of books: `DIARY` in `src/app.js` is made up when the app opens. Keep the diary out of the record, a book's counts and a book's file.
- Checks: `node tests/parts-test.mjs` (no screen) and `node tests/app-test.mjs` (a test browser, phone and computer; add a folder name to get pictures).
- Its own look (a painted typewriter), not Moon jar or Celadon night: `SPEC.md`, "The look."
- Never put anything from a book of Dan's in this public repository, not in the notes, a test or a picture.
