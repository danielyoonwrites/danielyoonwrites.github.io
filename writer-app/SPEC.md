# Writer app: spec

## Who it's for
Anyone writing a novel who wants to see how it changed, and anyone who writes to keep a diary, on a phone or a computer. Free.

## The page
- The first visit opens on an empty page, ready to type. After that, the app opens where you left off.
- Crossing out: fixing the word you're typing leaves no mark. Going back any further, or cutting anything older, crosses the words out, and they stay on the page in their place.
- Tap a crossed-out word: "Put it back" or "Take it off the page."
- New words are red from the second draft on. In a first draft every word is new, so nothing is red.
- "Hide marks" gives a clean read. Undo and Redo are always at the bottom, because phone keyboards have none.
- Typewriter page (on at first): the line you're typing keeps its height and the paper moves up. A red pointer follows your place in the line. Key sounds and the bell near the end of a line are off until turned on.
- "Words today" counts typed words only, not pasted ones.

## Drafts (each scene has its own)
- "Finish draft 1" keeps the page with all its marks and gives a clean copy to work on as draft 2.
- The app keeps a draft by itself when you type again after a break of half an hour or more (the page as it was before the break), and before a whole draft is brought back. Never two in a row that say the same.
- Every older draft can be compared with the page now, read by itself, named, and brought back.
- "One paragraph" follows the paragraph at the cursor back through the drafts, and brings one version back.
- Whatever is brought back arrives as marks, and can be undone.

## Scenes and books
Scenes in any order, moved up or down, taken out (and put back at any time; nothing deletes one for good), and more than one book.

## The diary
- "Diary" at the top opens today's page, ready to type. "Book" goes back to the book. The app opens in whichever one you left.
- One page for each day, with the date typed at the top. The same page as everywhere else: Backspace crosses out, and older versions are kept after a break of half an hour. No scene titles, no draft numbers, nothing red.
- Looking at an empty day doesn't make a page. Coming back on another day opens that day's page, unless you were writing in the last half hour (just past midnight).
- Tap the date for all the pages, newest first, a month at a time with older months folded up, each with its first words. Any day up to today can be opened, to write about it later.
- No streaks, no missed days, no writing prompts, no goals. The strip shows only how many words are on the page, and nothing on an empty one.
- "Tear out this page" deletes a page for good, with its older versions, after asking once. A backup file saved before still has it.
- The diary is never in "How this book was written," in a book's word counts, or in a book's text file. It has its own text file, and it is in the backup.
- Opening a backup puts each page back on its day. If that day already has other words, they stay, and the page from the backup becomes an older version of it.
- There's no lock, and the app says so under More, "Keep it safe."

## How this book was written
- Days, time at the page, words typed, words that came in at once, words cut, drafts. It can be saved as a text file.
- "At once" is a paste, a drop, or 8 words or more in one go (dictation, or a keyboard's clipboard). Moving your own words isn't counted.
- Time at the page counts pauses of up to two minutes.
- It says what it can't show: who thought of the words. The writer can turn it off, and then it says that it was off.

## Saving
- In this browser only (IndexedDB, database `writer-app`; settings in `localStorage`). Half a second after the last key, and at once when the app is put away. A second copy of the open page goes to `localStorage` then. At the next start it goes back to its own page first, if it's newer, whichever page opens.
- The app asks the browser for lasting storage after the first words are saved.
- A backup is one file with everything in it, the diary too. Opening one never writes over a book: it comes in as a new one. Once a day at most, the app reminds you when words older than 12 hours aren't in a backup.
- One tab at a time. A second one takes over, after the first has saved.
- If saving fails, a line at the top says so, with a button to copy the page.
- It opens without internet after the first visit.

## The look
A painted typewriter: blue-green enamel (#8FBAB5), a dark machine (#1F4344), white paper. Black ink for words you keep, ribbon red (#B3182D) for new ones, carbon blue (#2C3E9E) for older drafts, because typists kept drafts as carbon copies. Courier Prime only on paper; Archivo for the machine. Dark at night, when the phone is. The diary is a second machine, painted yellow (#D3B65C, dark parts #45370F), so nobody types a diary page into their book by mistake.

## Not in it yet
A lock on the diary, looking for a word in the diary, photos in the diary, notes beside the page, moving between a phone and a computer without a backup file, word goals, a Word file, comments from an editor. Not planned: AI writing, a social feed, planning boards.
