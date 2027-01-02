# Writer app: spec

## Who it's for
Anyone writing a novel who wants to see how it changed, anyone who keeps a diary, and anyone with a page to write, on a phone or a computer. Free.

## The cover
- The app opens on a cover: a red typewriter with a sheet of paper in it. Typed on the paper: "What are you writing?", then Document, Novel and Diary (Dan's order), each with a dot of its own paint and a line about what's in it, then "Keep writing" and "Settings and backup."
- Document: a blank page the first time, and the list of documents after that. Novel: that novel's front page, or the list when there are several. Diary: today's page.
- "Keep writing" is one tap to the page written on last (never a diary page: the diary is one tap already).
- A tab that was closed on a page opens on that page again. The plain address always opens the cover.
- Nothing is saved by looking around. A novel or document that was started and never used isn't shown or counted, and is used the next time.

## A novel
- Its front page is a title page: the name, how many words, and the chapters typed like a table of contents, with the chapter you were in underlined in red. A novel with more than six chapters shows the five around that one, and "All 20 chapters" opens the whole list. Under them is "Add chapter." Below the title page are four cards with a count and a button: Add idea, Add research, Add character, Add place. Tap a card for its list.
- A long name gets smaller letters and more lines.
- Chapters in any order, moved up or down, taken out, and put back at any time. A chapter without a title is "Chapter 3," by its place.
- Notes (ideas, research, characters, places) are pages like any other: Backspace crosses out, and older versions are kept. Each kind has its own first line of help. A person or a place starts with its name; an idea starts with a blank line. They have no draft numbers, and they're never in the novel's word count, its record or its text file.
- A web address in a page is underlined. Tap it, then "Open the link."
- "Notes" at the top of a chapter opens the novel's notes over the page: on a phone they fill the screen, and on a computer they stay beside it. One kind is unfolded at a time.
- More than one novel. A novel or a note can be deleted for good, after asking once.

## A document
One page with a title, drafts, a record and a text file. It can be deleted for good, after asking once.

## The page
- The words start at the top of the screen. Once the line you're typing gets to about three quarters of the way down, it stays there and the paper moves up. (With "Typewriter page" off, the page only moves when it has to.)
- Crossing out: Backspace crosses out every time, the moment it's pressed, and the words stay on the page in their place. So does cutting. Two words crossed out one after the other stay two words, side by side.
- Typos: when you finish a word (a space, Enter, or a mark like a period), the letters you crossed out inside it go away if they were a typo: up to three letters, or more when the word comes out nearly the same as before (two letters' difference at most). One wrong first letter counts too. A whole word never goes away by itself.
- When the phone's keyboard changes letters by itself (correcting, or guessing again while you glide or dictate), nobody pressed Backspace, so nothing is crossed out. If its new guess is only one letter shorter, the app can't tell it from Backspace: that letter is crossed out until the word is finished.
- Tap a crossed-out word: "Put it back" (with a space after it, if another word comes next) or "Take it off the page."
- New words are red from the second draft on. In a first draft every word is new, so nothing is red.
- "Hide marks" gives a clean read. Undo and Redo are always at the bottom, because phone keyboards have none.
- The page comes out of the typewriter's roller, at the bottom of the screen. On the scale under the roller, a red pointer follows your place in the line. With the phone's keyboard up, only the bottom of the roller shows, so most of the screen is for words. Key sounds and the bell near the end of a line are off until turned on.
- A chapter shows "words today," which counts typed words only, not pasted ones. On a narrow phone it says only "12 today." Every other page shows how many words are on it.
- A page opens where you stopped, however long it is.

## Formatting
Four things, and no more: italic, bold, a list, and a scene break.
- On a phone, "Aa" at the bottom right puts the formatting buttons in place of the others, and "Done" puts them back. On a computer they're always there, with Ctrl+I and Ctrl+B (Cmd on a Mac).
- Italic and bold change the words you picked, or the word the cursor is inside of. Anywhere else, they change how the next letters look, until they're tapped again. A button that's on is filled in.
- "List" turns the lines you're on into a list, or back. Each line starts with a dash and a space, and typing those two yourself does the same. Enter starts the next one, Enter on an empty one ends the list, and Backspace right after the dash takes it away. It's in documents, notes and the diary, not in chapters, where a line may start with a dash.
- "Scene break" is only in chapters: a # in the middle of a line of its own, and the next scene starts under it. Two in a row are one. Typing # or *** alone on a line does the same.
- Crossed-out words keep their italic and bold, and have them when they're put back. So do drafts, older versions, and anything that's brought back. "Hide marks" hides only the marks.
- Words copied here keep their look when they're pasted here, and in apps that can show it. Words from other apps come in plain.
- A text file can't show italic or bold, so it marks them with stars, the way Markdown does: *italic*, **bold**.
- When a page is opened right after an italic or bold word, what you type next is plain.
- How it's kept: italic and bold are beside the text, as places and looks (`marks.looks`, `src/looks.js`), like the crossed-out words. The text itself stays plain. A list and a scene break are ordinary characters in it, so every draft, backup and text file has them as they are.
- Opening a backup compares words, not looks: a page that's already here, word for word, isn't added again when only its italics differ.

## Getting around
- Every screen has its own address, so the phone's Back goes one step back. The link at the top left goes up: a chapter to its novel, a novel to the cover. A link to a screen you came from goes back to it, so steps never pile up.
- If the open page can't be saved, the app stays on it and says so.

## Drafts (each chapter and each document has its own)
- "Finish draft 1" keeps the page with all its marks and gives a clean copy to work on as draft 2.
- The app keeps a draft by itself when you type again after a break of half an hour or more (the page as it was before the break), and before a whole draft is brought back. Never two in a row that say and look the same.
- Every older draft can be compared with the page now, read by itself, named, and brought back.
- "One paragraph" follows the paragraph at the cursor back through the drafts, and brings one version back.
- Whatever is brought back arrives as marks, and can be undone.

## The diary
- "Diary" on the cover opens today's page, ready to type.
- One page for each day, with the date typed at the top. The same page as everywhere else: Backspace crosses out, and older versions are kept after a break of half an hour. No titles, no draft numbers, nothing red.
- Looking at an empty day doesn't make a page. Coming back on another day opens that day's page, unless you were writing in the last half hour (just past midnight).
- "All days" shows every page, newest first, a month at a time with older months folded up, each with its first words. Any day up to today can be opened, to write about it later.
- No streaks, no missed days, no writing prompts, no goals. The strip shows only how many words are on the page, and nothing on an empty one.
- "Tear out this page" deletes a page for good, with its older versions, after asking once. A backup file saved before still has it.
- The diary is never in "How this novel was written," in a novel's word counts, or in its text file. It has its own text file, and it is in the backup.
- Opening a backup puts each page back on its day. If that day already has other words, they stay, and the page from the backup becomes an older version of it.
- It can have a lock (see "The diary's lock"). Without one, the app says so under "Settings and backup."

## How this novel (or document) was written
- Days, time at the page, words typed, words that came in at once, words cut, drafts. It can be saved as a text file.
- "At once" is a paste, a drop, or 8 words or more in one go (dictation, or a keyboard's clipboard). Moving your own words isn't counted.
- Time at the page counts pauses of up to two minutes.
- It says what it can't show: who thought of the words. The writer can turn it off, and then it says that it was off.

## Saving
- In this browser only (IndexedDB, database `writer-app`; settings in `localStorage`). Half a second after the last key, and at once when the app is put away. A second copy of the open page goes to `localStorage` then. At the next start it goes back to its own page first, if it's newer, whichever page opens. If the saved page says something else, that stays as an older version.
- The app asks the browser for lasting storage after the first words are saved.
- A backup is one file with everything in it. Opening one never writes over anything: a novel or document that's already here word for word is skipped, and one that has changed since comes in beside it as "(from a backup)." Opening the same file twice adds nothing twice. Once a day at most, the app reminds you when words older than 12 hours aren't in a backup.
- With the diary's lock on, its pages are saved scrambled, in a store of their own (`sealed`), and so is the second copy (`writer-app:last-diary`). The rest of the app asks `src/store.js` for pages the same way either way.
- The database is at version 2 since the lock. Never lower the number: the browser would refuse to open it.
- What the first versions saved still opens: their books are novels, and their scenes are chapters.
- One tab at a time. A second one takes over, after the first has saved. Each tab writes down that it has the turn, and every save checks it, so an old tab that a phone left asleep can't save over newer words.
- If saving fails, a line at the top says so, with a button to copy the page, and the app tries again every three seconds.
- If a tab with a version from before the lock is in the way, the new one says so, and opens once it's closed.
- It opens without internet after the first visit.

## The diary's lock
Turned on from the diary's "More," or from "Settings and backup." It covers the diary only: novels, notes and documents open with one tap as before.
- **Setting it up:** a passcode, typed twice; a recovery code of 16 letters and numbers to write on paper; then the code typed back from the paper. Only then does anything change. A passcode needs 8 letters or more and can't be only numbers. Capitals and extra spaces don't count, because phone keyboards add them.
- **What it does:** every diary page and older version is scrambled with one long random key, and that key is saved only scrambled, once with the passcode and once with the recovery code (`src/lock.js`). Not even the dates show, only how many pages there are and about how long they are. Before the readable pages are taken away, every scrambled one is opened again and compared.
- **When it locks:** when the app is closed or loaded again, after "Lock now," and after five minutes in another app or with the screen off. While the app is out of sight, the diary's page is blank. On a computer it doesn't lock while its window is showing, so "Lock now" is there for walking away.
- **Forgot the passcode:** the recovery code sets a new one. Lost both: nobody can open the diary, and the only thing left is to delete it.
- **The backup file** holds the diary still scrambled, and saving one doesn't need the passcode. Opening one asks for the passcode (or code) that file had, or leaves the diary out. In a browser with no lock, the file's lock comes along. Files saved before the lock was on can still be read by anyone, and the app says so until a new one is saved.
- **"Save the diary as a text file"** isn't locked, and says so.
- **What it can't do:** help while the diary is open on the screen; stop a phone's keyboard from learning the words you type; hide which days you opened from the browser's history (the address has the date, never a word); or clean Chrome's own files at once. In a test, words written before the lock were still in Chrome's files on disk right after locking (somebody would need the phone unlocked and special tools), and words written after it weren't.
- Rules for the code: a diary page never goes into `scenes`, `drafts`, `localStorage` or a file in the clear while there's a lock. Everything goes through `save` and `get` in `src/store.js`. If scrambling or saving fails, the page stays open and says so. The second copy has to be scrambled on the spot while the app is closing, so it's mixed with noise made ahead of time from the same key (`newPad` in `src/lock.js`), and each pad is used once.

## The look
"A, the typewriter" (Dan's choice, December 23, 2026): a real-looking typewriter, in three paints: red for a novel, blue for a document, yellow for the diary, so nobody types a diary page into their novel by mistake. Home and the settings are red.
- Three things on every screen: a painted bar on top, the same color in a paler shade behind, and white paper with a soft shadow. What you write or read is on paper. What you press is a key: ivory, or painted for the main one, and it goes down when you press it.
- The typewriter is a set of pictures in `images/`, drawn in 3D by `art/typewriter.py`. It's our own drawing, with no photo, no brand and no license to credit. `cover` is the whole machine. `roller` is only the roller, for a phone, and `wide` is a longer roller, for a computer. Each has a night version. The app makes each picture just as wide as it needs to be for the paper in it to match the page.
- Paint and paler shade: red #C63524 (#D8402F on the machine) and #F3A898, blue #3A5FC4 and #B3C5EE, yellow #F2B632 and #F9E0A0. White words on red and blue, dark words on yellow. All the colors are at the top of `style.css`.
- Three inks: black for words you keep, ribbon red (#B3182D) for new ones, carbon blue (#2C3E9E) for older drafts, because typists kept drafts as carbon copies.
- Courier Prime only on paper; Schibsted Grotesk for the bars, the keys and the explanations.
- At night, when the phone is dark: the same machine in a dim room, with dark paper and pale letters.


## Not in it yet
More formatting (headings, underlining, numbered lists, sizes, colors), and italic or bold from words pasted from another app. Opening the lock with a fingerprint, looking for a word in the diary, photos, a mark for "check this later," tapping a name to see where it appears, moving between a phone and a computer without a backup file, word goals, a Word file, comments from an editor. Not planned: AI writing, a social feed, planning boards, plot templates.

An idea of Dan's for later (December 23, 2026): "what if the version control was the saved key strokes? So they can replay it from the beginning each keystroke typed and see their book being written?" In his words, "Just an idea might not even be a good idea or worth the effort." Claude's reading: worth a small test one day, beside the drafts and never in their place. Only words typed after it's built could be replayed. It would show how a book was written, not prove that no AI was used. Keep it out of the diary.
