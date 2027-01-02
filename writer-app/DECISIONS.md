# Writer app: decisions

### December 22, 2026: what Dan asked for
- Dan: "let's make a new app, a writer app. I want it to be like a free version of scrivener for writing novels." Then: "it should track changes and check for drafts, something that will help people know the writer is not using AI. like version changes. Maybe even feel like a typewriter?"
- The research came first (42 notes in his private wiki).

### December 22, 2026: drafts and history first, with the typewriter feel (Dan's choice)
- Dan: "drafts and history first, but keep the typewriter feel." The choices were drafts and history, or the typewriter page first.
- Why drafts: none of the four free writing apps' store pages Claude read mentions tracked changes or a history to share. The apps themselves weren't tried.
- Thrown away: planning boards, AI writing, and the promise of "no AI."

### December 22, 2026: "how this book was written," never "proof" (Claude's choice, told to Dan)
- Why: somebody can type in words an AI wrote, and no study was found that tests whether a draft history can tell writing from copying.

### December 22, 2026: Backspace crosses out, except in the word being typed (Claude's choice)
- Why: a typewriter can't erase, and that's the same thing as tracked changes. But marking every typo would bury the real changes.
- Turned down: marking everything (too messy), and marking only what was there in the last draft (a sentence written and cut the same day would be gone).
- Not tested on writers.

### December 22, 2026: the app keeps drafts by itself after a break of half an hour (Claude's choice)
- Why: nobody remembers to save a draft. Half an hour is a guess.

### December 22, 2026: saved only in the browser, with a backup file (Claude's choice for the first version)
- Why: no account to make, and nobody else can read the book. The catch: a book lives on one device, and it's gone if the browser's data is cleared without a backup.

### December 22, 2026: a hidden page for now
- Not linked from the website and not listed in search engines, like the other new apps, until Dan has tried it.

### December 22, 2026: a diary in the same app (Dan's idea)
- Dan: "I want it to also have a diary or journal feature. For some people like me, writing is also a form of diary so let's build that in too."
- One page for each day, one tap from the book, on a machine of another color (Claude's choices, for Dan to look over).
- Checked against a study by Lin and others, 2025: interviews with 11 students in New York, 18 to 25 years old, who mostly keep journals on paper, plus videos and posts. https://arxiv.org/html/2504.19767v1. It's small, and none of them tried this app.
  - Crossing out instead of erasing: one of them said of typing, "I guess I was just trying to make it more perfect because I was typing so you can delete stuff."
  - No writing prompts: one felt that they "became stale, making journaling feel like a chore" (the authors' words).
  - No streaks and no missed days: the authors describe "irregular writing routines." That a streak would put people off is Claude's own reading, not something they tested. Day One, a well-known journal app, does have streaks, prompts and reminders (its App Store page, read December 22, 2026).
  - An easy way back to older pages: "Participants enjoyed looking back at old entries."
- Turned down: a diary as just another book (its pages would need titles and an order, and its words would count in the record), and several entries in one day (one page a day is simpler; you go on under what you wrote).

### December 22, 2026: a diary page can be deleted for good (Claude's choice)
- Why: a scene can only be taken out and put back, but a diary is private, and somebody may need a page to be really gone. It asks once, and "Keep it" is the dark button.

### December 22, 2026: no lock yet, and the app says so (open, for Dan)
- Why it isn't in yet: a lock that only covers the screen can be opened by somebody who knows how, and one that really scrambles the words means that a forgotten passcode loses the diary for good. That's Dan's choice. On the same day he chose "A": open the pull request first and try the diary, then decide.

### December 23, 2026: the page starts at the top of the screen (Dan's choice)
- Dan: "I know I said typewriter but starting the page on the middle of the screen seems like not a good use of space."
- The line you're typing still stays put, but only once it's low on the page (about three quarters of the way down, Claude's number).
- Thrown away: the empty space above the first line.

### December 23, 2026: the app opens on a cover (Dan's idea)
- Dan: "when opening the app it should start with a cover. Like choose between writing document, novel, or diary."
- Claude added a "Keep writing" button under the three, because the cover would otherwise put two or three taps between a writer and the page. Apple's advice is to "Restore the previous state when your app restarts so people can continue where they left off." https://developer.apple.com/design/human-interface-guidelines/launching (read December 23, 2026). A cover goes against that a little, and the button makes it one tap.
- Thrown away: opening on the page itself, the Diary/Book button at the top, and the list of books.

### December 23, 2026: a novel has its own front page, with an "Add" button for each part (Dan's idea)
- Dan: "The novel section needs to make clearer like add chapter, add research, add idea etc".
- Claude chose the rest of the "etc": characters and places. In a 2025 study of what creative writers need from their tools, the most common way to plan was bullet-point notes "about the plot, characters, and setting" (22 writers answered its questions). https://arxiv.org/abs/2502.13320. In a 2022 study of nine published writers, six kept track of who's in the story in their heads, and had to go "back and forth between different parts of the story" to check. That study was about bias, not about planning. https://arxiv.org/abs/2209.00320. (Both read again December 23, 2026.) Nobody has tested these five on novelists using this app.
- "Scene" is now "chapter," Dan's word. A chapter is what a scene was: one page, in any order.
- Notes are pages, not forms, because the 2025 study says that templates "are static and may not suit everyone."
- "Notes" at the top of a chapter shows them while you write: beside the page on a computer, one tap away on a phone.
- Turned down: a plot section (an idea page can hold it), character sheets with fields to fill in, a board of cards, and folders.

### December 23, 2026: a novel, a document and a note can be deleted for good (Claude's choice)
- Why: with documents and notes, lists fill up with things nobody wants. It asks once, and "Keep it" is the dark button. A chapter is still only taken out, and can be put back.

### December 23, 2026: a real-looking typewriter on every screen (Dan's choice)
- Dan, after trying the cover and the novel's page: "the app is ugly but it works."
- Claude's own reading of why: the typewriters were flat shapes in dull colors (grey, teal, mustard), and the novel's page looked like a settings menu.
- Claude drew three looks as pictures: A, a real typewriter; B, a clothbound book, a diary and loose pages on a desk; C, big words on bold colors. Claude's pick was A, because it's the feel Dan asked for from the start ("keep the typewriter feel"). Dan: "A, the typewriter."
- The typewriter is drawn in 3D by a program in this folder, because the photo collections (Wikimedia Commons, Unsplash, Openverse, Flickr) turned Claude's programs away, and a drawing of our own has no license to follow and can be painted three colors.
- Turned down: B and C.
- Thrown away: the flat typewriters, the grey, teal and mustard colors, the list on the novel's page with its "Keep writing" button (the chapter you were in is underlined instead), and the letters called Archivo.
- Untested: whether other writers like it. Only Dan has seen it.

### December 23, 2026: a real lock on the diary (Dan's choice)
- Dan: "I want to use it, especially the diary," and "Can we make it secure?" Claude offered A, a passcode that scrambles the diary, with a recovery code to write down, and B, a passcode that only covers the screen. Claude's pick was A. Dan: "A."
- Why A: B can be opened by anybody who knows how, and the backup file would stay readable. All of Dan's apps share one web address, so they also share the browser's storage; scrambled pages can't be read by any of them.
- What it costs: losing both the passcode and the recovery code loses the diary for good. The first screen says so, and the code has to be typed back from paper before anything is locked.
- Thrown away: opening a locked diary with one tap, and the line "There's no lock."
- Turned down: B; no lock; a passcode of only numbers (a computer guesses them fast); keeping the recovery code anywhere in the app.
- Claude's choices, for Dan to look over: it locks after five minutes away, capitals don't count in the passcode, and it covers the diary but not novels.
- A second reviewer (another Claude, which hadn't written it) read the code before Dan saw it and found eight problems at the edges: typing that went nowhere after coming back to the app, an old tab that could save over newer words, and wrong messages. All were fixed, and most have a check of their own in the tests.
- Built with what the browser already has (Web Crypto), and nothing added: PBKDF2 with SHA-256 and 600,000 rounds, AES-GCM with 256 bits. OWASP, a security group, says "PBKDF2-HMAC-SHA256: 600,000 iterations (recommended)": https://raw.githubusercontent.com/OWASP/CheatSheetSeries/master/cheatsheets/Password_Storage_Cheat_Sheet.md (read December 23, 2026).

### January 1, 2027: Backspace crosses out every time, and typos go away (Dan's choice)
- Dan, trying the app: "hitting backspace does not cross the words out."
- He was right. It was Claude's own rule from December 22, 2026: erasing the word you were still typing left no mark. So the first thing anybody would try, typing a word and erasing it, looked broken, while an empty chapter says "Backspace crosses words out instead of erasing them."
- Now: every Backspace crosses out at once. For typos, Claude showed him the same diary page both ways: A, they go away when the word is finished, and B, everything stays. Claude's pick was A, because a page typed with a thumb fills up with single letters, and because the phone's keyboard sometimes takes a letter away by itself. Dan: "A, typos go away."
- Turned down: B.
- Thrown away: the December 22 rule and its tests, and the record of small typos.
- Untested: on a real phone, and whether writers like it.

### January 1, 2027: the formatting: italic, bold, a list and a scene break
- Dan, December 23, 2026: "what kind of formatting options can we add eventually it doesn't need to be a lot." Claude suggested these four. Dan, January 1, 2027: "it works on my phone, let's add the formatting options."
- Where the ideas come from: Apple's Journal app has bold, italics and lists (https://support.apple.com/en-gb/guide/iphone/iph492ee70a8/ios). The scene break is a centered #, as in William Shunn's guide to manuscripts: "you should center the character "#" on a line by itself." Shunn's own site couldn't be opened from Claude's computer, so those words are from a copy of the guide that another project uses as its test file: https://github.com/prosegrinder/pandoc-templates/blob/main/test/short/guidelines.md (read January 1, 2027).
- The same guide says that a manuscript in Courier should show italics by underlining. The app shows real italics, because it's for writing, not for sending out. Remember it if the app ever makes a file for publishers.
- Claude's choices, for Dan to look over: on a phone the buttons are behind "Aa," because the bar had no room for three more; a list in everything but chapters, and a scene break only in chapters; stars for italic and bold in the text file; "12 today" in place of "12 words today" on a narrow phone.
- Turned down: showing stars on the page, the way Markdown does, because the page should look like paper; one long bar that slides sideways, because half of it would be out of sight; headings, underlining, numbered lists, sizes and colors, because he asked for only a few.
- Thrown away: nothing that Dan had chosen.
- Untested: on a real phone, and whether these are the four that writers want.
