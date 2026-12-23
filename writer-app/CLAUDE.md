# Writer app (a working name)

A free app for writing novels, documents and a diary, on a typewriter page that keeps every draft. Backspace crosses words out instead of erasing them, any two drafts can be compared, and any paragraph's older versions can come back. It opens on a cover: Document, Novel or Diary. A novel has chapters, and ideas, research, characters and places beside them.

- Read `SPEC.md` (what it does and the rules), `DECISIONS.md` (choices and reasons) and `PROGRESS.md` (where it stands). The research behind it is in Dan's private wiki, "What novelists need."
- The code is in `src/`. The website serves the built files: `app.js`, `sw.js` and the `?v=` stamps in `index.html`. After any change to `src/`, `style.css`, `index.html`, `fonts/` or `icons/`: `cd writer-app && npm install && npm run build`, and commit what it changed. Never edit `app.js` or `sw.js` at the top of this folder by hand.
- Where things are: `src/marks.js` (crossed-out and new words, the heart of it), `src/words.js` (counting, comparing, following a paragraph back), `src/store.js` (saving, the backup file), `src/kinds.js` (what a page can be, and the words for it), `src/route.js` (addresses, and how Back works), `src/screens.js` (the cover, a novel's front page, the lists, and what opens over a page), `src/app.js` (the page, typing, saving while you write), `src/sound.js`, `src/sw.js` (opens without internet).
- Built with CodeMirror 6 (MIT), jsdiff (BSD-3-Clause) and esbuild (only for the build). Fonts: Courier Prime and Archivo, both under the Open Font License, in `fonts/`.
- No AI, no accounts, no server. The page's security line (CSP) has `connect-src 'none'`: the page can't send anything to anyone. Don't loosen it without asking Dan.
- The page's text never holds crossed-out words. They're kept beside it with their place, so a phone's keyboard, undo and saving work on plain text. Keep it that way.
- Never put a new state in an old CodeMirror view (`setState`): Chrome on Android goes on typing into the last page's text. `show()` in `src/app.js` makes a new view each time.
- Never say the app proves that no AI was used. It can't: somebody can type in words an AI wrote. It shows "how this novel was written."
- What somebody writes must never be lost. Before changing `src/store.js`, or the saving in `src/app.js`, read "Saving" in `SPEC.md`. Books saved by an older version must always open.
- Every page is saved the same way, in the store called `scenes` (the name is from the first version). A note has a `kind`; a chapter or a document has none; a diary page has `book: 'diary'` and the id `diary 2026-12-22`. There's no saved book for the diary: `DIARY` in `src/app.js` stands in for it. Keep notes and the diary out of the record, a novel's counts and its file.
- Screens are drawn one at a time (`draw` in `src/screens.js`), and a page is saved and put down before another opens. Go to a screen with `go()`, never by changing the address.
- Checks: `node tests/parts-test.mjs` (no screen) and `node tests/app-test.mjs` (a test browser, phone and computer; add a folder name to get pictures).
- Its own look (a painted typewriter), not Moon jar or Celadon night: `SPEC.md`, "The look."
- Never put anything from a book of Dan's in this public repository, not in the notes, a test or a picture.
