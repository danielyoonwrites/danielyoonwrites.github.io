# Living in the Word: decisions

The "In force" list right below is every decision that still holds, one line each; it's rewritten at each handoff. The log under it has each decision with its reason, oldest first, and is only added to: if a decision changes, add a new entry that says which one it replaces, and one "Status" line on the old entry. The decisions from before October 27, 2026 were copied in on October 28, 2026 from the root `HANDOFF.md` ("Project 5"), `SPEC.md`, `AI-PLAN.md` and `SIGNUP-PLAN.md`; those files keep their own text too. When the notes give no reason, an entry says "not recorded."

## In force (rewritten November 3, 2026, at the end of the twelfth session; brought up to date November 4, 2026, at the end of the thirteenth)

**Who it's for, and how the work goes**
- October 25, 2026: stages: Dan's small group first, then anyone online later (stage 3). Dan reviews every question, and nothing is shared on its own.
- December 13, 2026: anyone can try the AI without signing in (Dan: "Make sure people can try it out without signing in for the sake of the resume reviewers"): 2 free sets of questions a day for each visitor's internet connection, 20 a day for all visitors together, counted apart from the group's limits (pull request 158). The start screen tells a visitor it's the "Demo version" and, in a fold-out, what's limited (Dan: "let them know they are using a demo version and what the limitations are"). Example studies anyone can open come with it (his earlier "Both, examples first"), hidden until he sends three real sets.
- October 25, 2026: the name "Living in the Word"; a trademark search before any public launch or store listing. On the website's Projects page since November 4, 2026, after a name check through search results (no live US trademark found; the trademark office's own search not checked).
- October 25, 2026: Claude's effort: High for most steps; Extra high was for building the AI helper.
- October 29, 2026: the checks live in `living-in-the-word/tests/`; run them after any change to `app.js` or `server/worker.js`.
- November 2, 2026: perfect what's built: the audit's fixes come first, one pull request each, in `AUDIT.md`'s order.

**The questions and the AI**
- October 25, 2026: the AI gets only the passage name and whether it's for a group study or the reading plan: no Bible text, nothing personal.
- October 25, 2026: Dan's own theological guidance goes with every request (in `server/worker.js`, `GUIDANCE`).
- October 26, 2026: no study methods; the AI writes right away, in a set order: what it says, God, the heart, a response, prayer.
- October 26, 2026: 3 to 5 questions, always the first and the last; short, one thing each, no quotes, correct grammar.
- October 26, 2026: passages of suffering get pastoral care; general words like "sexual violence," never graphic terms; only what the passage itself shows about God.
- October 31, 2026: don't draw attention to something the text itself doesn't (a genealogy's names don't bring in the sins in those people's stories); the leader's heads-up is only for hard things the passage itself tells of.
- October 26, 2026: no questions about God's silence, where God was, or why he didn't stop it (Dan: such questions "can hurt people's faith").
- October 28, 2026: the commentary for the leader (about 100 words, written with the questions) and the reading's note start open.
- November 2, 2026: Opus 5.5 writes every set, at `medium` effort and normal speed (no fast mode: "quite expensive"); it replaces Sonnet 5.5 at `high` (October 29). Uneven sets still get guidance fixes.
- November 3, 2026: the speed stays as it is (Dan's "C"; about 13 to 16 seconds, almost all of it the AI). If speed comes up again: `low` effort is the free test, fast mode the sure one at twice the price.
- November 3, 2026: the waiting words stay "This can take up to a minute" until Dan has seen 3 or 4 more waits in the `?test` line (his "A").
- October 29, 2026: question 2 asks why what the passage shows about God matters there.
- October 29, 2026: the "check it" line wherever the AI's words show; a "pastor wrote the guidelines" line may go on the start screen, never inside that warning.
- October 26, 2026: the ESV text is on hold: only a "Read it on esv.org" button. Don't ask Dan to set up the key. Since November 2, 2026 the app doesn't ask the server for the text either (`ESV_TEXT` off in `app.js`; the code stays).

**The look and the screens**
- October 26, 2026: the "Paper and ink" look; October 28, 2026: the magazine layout, and no text under 13 pixels except verse numbers.
- October 26, 2026: Dan's own words on the start screen, exactly (`SPEC.md`, "Words on the start screen").
- October 26, 2026: "Go deeper with AI," a loading screen with placeholder lines, and a clean screen when a passage isn't recognized.
- October 26, 2026: saved studies stay on the phone; the Save button says what it saves; "Remove" sits under the Save bar.
- October 31, 2026: the reading plan writes the next reading's questions ahead, quietly, one reading ahead only.
- November 3, 2026: a reading's questions give up after 2 minutes, like a study's; an answer for an ended plan changes nothing in the next one; if the browser won't save, "Start the plan" says so in Save's words and stays on the setup screen.
- October 31, 2026: "Prepare for a Bible study" writes the next chapter's questions ahead after a whole chapter (one set kept on the phone, used once); since November 3, 2026 the set opens at once even while the AI writes another passage, whose answer is then ignored.
- October 31, 2026: the test link (`?test`) shows how long the wait was and the AI's part of it, and since November 2 which AI wrote the set; the wait is measured before changing anything about speed.
- October 26, 2026: the home screen icon is the full name in EB Garamond, and the name under it is "In the Word."
- October 26, 2026: verse numbers follow the NASB, ESV and NIV; "Choose from the Bible" sits above the typing box.
- October 28, 2026: typed short names are written out in full ("Phil 2" becomes "Philippians 2").
- October 25, 2026: a daily reading plan with no streaks or guilt, with AI questions for each reading, saved with the plan.
- October 25, 2026: Share and Copy first; "Lead the study" (one question at a time) and a printable page are still to build.

**Safety, limits and sign-ups**
- October 26, 2026: only real Bible passages reach the AI (the server checks first); no automatic retry on another model.
- November 3, 2026: "This month's AI limit is reached" only for Anthropic's monthly spend cap, a Console spend limit or used-up credits; a rate limit (429) or an overload (529) says the AI is busy.
- October 28, 2026: daily limits: 20 sets a day for each signed-in person (or each connection using the passcode), 60 for everyone, and 10 wrong passcodes or codes a day for each connection. The counts start over at midnight Pacific time. Since November 3, 2026, a set counts toward everyone's 60 only within the person's own 20, and an invite email toward the day's 90 emails only within the address's 3 (pull request 132).
- October 26, 2026: signing in is invite only, with an email code (built) or Google (step S5, later); Apple only if wanted. The passcode goes away at step S6. Since December 13, 2026 the AI itself isn't invite only: a visitor gets 2 free sets a day (the line under "Who it's for").
- October 28, 2026: sign-in codes have 6 digits and last 10 minutes or 5 tries; a phone stays signed in 90 days; the app never says whether an address is invited.
- November 2, 2026: every address asking for a code is counted and gets a scrambled code the same way (kept under the address scrambled); only invited ones are emailed; the day's emails count only emails that go.
- October 26, 2026: emails go through Resend, from `sign-in@mail.danielyoonwrites.com`. Dan's web address `danielyoonwrites.com` has auto-renew off and expires October 26, 2027: remind him once, in September 2027 (sign-in and invite emails depend on it).
- October 29, 2026: the owner's page ("Invite people"), only for Dan: two screens; "Turn off" signs someone out everywhere; rows stay in place.
- October 29, 2026: "Daily AI limits" explained on the owner's page; no "testing only" note (only Dan sees it).
- October 29, 2026: each tap of "Invite" emails the person in Dan's words, with replies going to his address; at most 3 a day to one address.

**Phones, stores and the server**
- October 27 and 28, 2026: no app store for now; the free steps of `STORE-PLAN.md` first, in its order.
- October 28, 2026: Android's back gesture goes back one screen, like Back.
- October 29, 2026: install help: "Install the app" in Chrome, or the steps for iPhone and Android; no KakaoTalk step.
- November 2, 2026: the offline helper takes the phone's exact copy of a versioned file (`app.js?v=…`) at once; every change to app.js or style.css gets a new `?v=` (the VERSIONS check). Since November 3, 2026, the fonts too (their instructions are fetched again quietly, for next time).
- October 29, 2026: Cloudflare deploys the server on every merge (Workers Builds, settings in `server/wrangler.jsonc`, build watch paths `*`): the one exception to "no npm." Preview builds stay off.
- November 3, 2026: the server makes its tables in one trip and reads a session and its invitation in one trip; the read before the count stays, so the owner's list never shows more than 20 for anyone.
- December 22, 2026: a one-time reminder for the API key, which expires January 11, 2027 (Dan: "Remind me in January"): Tuesday, January 5, 2027, 10 a.m. Pacific.

## Log (oldest first)

### October 25, 2026: first for Dan's small group, then anyone online (pull request 36)
- Decision: stage 1, Dan uses the app to prepare his small group's studies, with no AI; stage 2 adds AI questions written for the passage; stage 3 opens it to anyone online, like other small group leaders. Dan reviews every question before anyone sees it, and nothing is shared on its own. Stage 1 sends nothing anywhere and keeps studies only on the phone (no accounts, analytics or tracking), and shows no Bible text until translation rules are checked.
- Why: not recorded for the stages. Dan reviews everything because AI can misquote Scripture or add interpretations.
- Turned down: accounts and collecting group members' answers, for stage 1.

### October 25, 2026: share first, then lead the study (pull request 36)
- Decision: "Share" (Dan's first pick) sends the passage and questions as plain text through the phone's share menu, for example to a KakaoTalk group chat, with "Copy" in case sharing doesn't work. "Lead the study" (his other pick) shows one question at a time in big text. A page that prints cleanly comes later (Dan's "maybe also").
- Why: not recorded.

### October 25, 2026: the name "Living in the Word" (pull request 36)
- Decision: the app is called "Living in the Word" (Dan's choice).
- Why: not recorded.
- Revisit if: the app opens to anyone (stage 3): search again and do a trademark search first. A web search found no app with this name, but there's a sermon podcast called "Living in the Word" and a ministry called "Life in the Word."

### October 25, 2026: Extra high effort for the AI helper (pull request 36)
- Decision: Claude's effort is Extra high for stage 2, the AI helper (Dan asked), and High for most other steps.
- Why: not recorded.
- Turned down: Max, because Claude Code's docs say it "may show diminishing returns and is prone to overthinking."

### October 25, 2026: a daily reading plan, with no streaks or guilt (pull request 37)
- Decision: a reading plan (Dan's idea): set it once, like "Matthew, one chapter a day," and each day the app shows today's reading with questions to meditate on and "Done for today." A missed day just waits. In the build plan it comes right after saving (Dan's choice).
- Why: not recorded for the plan itself. No streaks and no guilt follow the same kindness rule as First step smaller.
- Turned down: reminders or notifications for the reading plan, for stage 1.

### October 25, 2026: the AI helper comes next (pull request 39)
- Decision: the AI helper (stage 2) moves up to come right after build step 2. Its questions follow the chosen study method and replace the general ones as drafts.
- Why: after trying step 2, Dan pointed out that questions that are the same for every passage could just be printed once. Questions written for the passage are what make the app worth using.

### October 25, 2026: Claude's API on a small free server, with a passcode (pull request 39)
- Decision: the questions come from the Claude API, with the key kept on a free Cloudflare Worker (one file, `server/worker.js`, with no secrets in it). A passcode, typed once on each phone, lets the app use it; other leaders can get their own later.
- Why: the website is public, so anyone can read its code, and a key in the app could be copied and used on Dan's bill. Without the passcode, the server refuses before the AI is asked, so it costs nothing.

### October 25, 2026: the model is chosen after a side-by-side test (pull request 39)
- Decision: Opus 5.5, Sonnet 5.5 and Haiku 5.5 are tried on the same passage, with the cost of each answer shown, before one is chosen.
- Why: Dan wanted to see quality and cost together and compare them himself.

### October 25, 2026: the AI gets only the passage name (pull request 39)
- Decision: the app sends only the passage name and whether it's for a group study or the reading plan: no Bible text and nothing personal. The AI points to verse numbers instead of quoting verses.
- Why: stage 1 shows no Bible text, and translations have usage rules.
- Revisit if: Dan wants the AI to work from the real words instead of memory (fewer mistakes, about half a cent more per request, Claude's estimate). The Berean Standard Bible, which is public domain, may be sent to an AI.

### October 25, 2026: Dan's own theological guidance for the AI (pull request 41)
- Decision: a page of guidance goes with every AI request (Dan's idea). Claude drafted one, and Dan wrote his own: Reformed and evangelical, the Bible inspired and inerrant, careful grammatical-historical reading, grace before effort, for a group where some grew up with faith as duty or shame. After Claude's review he added a short "note for the leader" in each answer (never shared with the group) and the line "Follow their tone and care, not their positions on the debated topics below."
- Why: not recorded for the guidance. The tone line is there because Piper and Carson, named in it, are known for one side of a debated topic the guidance stays neutral on.

### October 25, 2026: the reading plan built early (pull request 43)
- Decision: at Dan's request, the reading plan was built right away, ahead of saving studies: a book, 1 to 3 chapters a day and a start date. Replaces its place right after saving (pull request 37).
- Why: not recorded.

### October 25, 2026: AI questions for each day's reading (pull request 44)
- Decision: opening a day's reading asks the AI for 3 or 4 questions written for one person's quiet time (Dan's choice), saved with the plan.
- Why: Dan likes it (no other reason recorded). The reading shows only the passage name, with no Bible text, so there's no copyright concern, and saving the questions means the same reading never costs twice.

### October 25, 2026: Dan's names for the study methods (pull request 46)
- Decision: the three study methods the app offered get Dan's names: Discover, Look, think, live, and Light, question, arrow, with the usual names (Discovery Bible Study; Observe, Interpret, Apply; the Swedish method) in small print.
- Why: not recorded.

### October 25, 2026: a question style for each reading plan (pull request 47)
- Decision: a reading plan's style is chosen at setup (Quiet time, Discover, Look, think, live, or Light, question, arrow), with "Change" on each day's screen; the AI writes that style's questions for one person.
- Why: not recorded.

### October 26, 2026: short questions, no quotes, correct grammar (pull request 49)
- Decision: Dan added three lines to the guidance: short questions that ask one thing; no quotes, "not even short phrases"; and correct grammar.
- Why: in the first real test (John 1, with Opus 5.5), the questions followed the guidance and every verse reference checked out, but they were long, quoted "come and see," and had one grammar slip.

### October 26, 2026: no study methods; the AI writes the questions right away (pull request 50)
- Decision: no study methods or reading plan styles (Dan's choice). As soon as a passage is typed, the AI writes exactly 4 questions in a set order: what the passage says, God, the heart, a response; the reading plan gets 4 too. Replaces the October 25 choices: the AI following the chosen method (pull request 39), the method names (pull request 46) and the reading plan styles (pull request 47).
- Why: Dan: "they will all be written by AI anyway." When the AI writes for each passage, the questions won't fit a method's mold.
- Revisit if: Dan asks for a method again (the sources checked for the methods are kept in `SPEC.md`).

### October 26, 2026: Sonnet 5.5 writes the questions (pull request 50)
- Decision: Sonnet 5.5 becomes the only model, and the test link (`?test`) shows only the cost of each answer.
- Why: not recorded. Dan picked it after trying John 1 with all three models.
- Turned down: Opus 5.5 and Haiku 5.5.
- Status: the test link also shows how long the wait was since October 31, 2026 ("measure the wait before changing anything," pull request 102).

### October 26, 2026: 5 questions, the fifth about praying together (pull request 51)
- Decision: 5 questions instead of 4, the 5th about praying together (Dan's choice); the reading plan gets 5 too (one way to live it out today, then prayer). Replaces the 4 questions of pull request 50. The button says "Write questions with AI," with a line under it saying it writes 5 new study questions.
- Why: not recorded for the fifth question. The line under the button is there because Dan asked for it to be clear what the button does.

### October 26, 2026: the "Paper and ink" look (pull request 52)
- Decision: the app gets its own look, "Paper and ink" (Dan picked it from two mockups): warm paper, black ink, EB Garamond for reading and Jost for small labels and buttons. Replaces the website's Moon jar design, which the app used before.
- Why: Dan asked for a big visual update: the app doesn't have to look like his website; it should look like a real app, clean like Kinfolk magazine, so people like to look at it and use it.
- Turned down: the other mockup, which kept his celadon green.

### October 26, 2026: a loading screen, and "Go deeper with AI" (pull request 53)
- Decision: while the AI writes, the screen says so and shows five numbered placeholder lines that gently fade in and out (Dan asked). The button says "Go deeper with AI" (Dan's words), replacing "Write questions with AI" (pull request 51).
- Why: the screen looked blank whenever the phone already had the passcode. No reason recorded for the new button words.

### October 26, 2026: the passage shown in the ESV (pull request 54)
- Decision: the passage shows in the ESV (Dan's choice), in a fold-out above the questions and on today's reading, from Crossway's free ESV API through the Worker, under Crossway's rules. The AI is never sent the ESV text. Replaces the choice of no Bible text for now (pull request 36).
- Why: Dan wanted the passage shown in the app if it was free and not hard.

### October 26, 2026: the ESV on hold (pull request 55)
- Decision: no ESV key is set, so the app shows only a "Read it on esv.org" link; the code stays. Replaces the ESV choice of pull request 54, for now.
- Why: Dan may let people subscribe to the app someday, and Crossway's free terms are only for non-commercial apps (Crossway licenses only organizations, not individuals).
- Revisit if: Dan brings it up (don't ask him to set up the key otherwise). If a paid app is still possible, look at the Berean Standard Bible first.

### October 26, 2026: Dan's words on the start screen (pull request 56)
- Decision: the start screen uses Dan's own words, exactly: "Prepare for a Bible study" and "Bible reading plan companion," each with his one-line description (`SPEC.md`, "Words on the start screen"). Sentence case was his choice when asked (he typed them with capitals first).
- Why: not recorded.

### October 26, 2026: a bigger esv.org link (pull request 56)
- Decision: the esv.org link became a big row, "Read John 15 on esv.org," instead of small grey text (Dan asked); in pull request 58 it became a boxed button.
- Why: not recorded.

### October 26, 2026: Dan's next wishes, in his order (no pull request)
- Decision: Dan's next big wishes, in his order: (1) saving studies (built in pull request 57), (2) working without reception (pull request 59), (3) a passage picker (pull request 66).
- Why: he wanted the app to remember studies and work where there's no reception, like an app on a phone, and a way to pick the passage instead of always typing it.

### October 26, 2026: the Save button says what it saves (pull request 58)
- Decision: "Save these questions for John 1," then "Saved on this phone," or "Save your changes" after any change (Dan asked), across the bar's full width, with Share and Copy under it.
- Why: not recorded.

### October 26, 2026: the home screen icon and its name (pull request 59)
- Decision: the icon is the full name, "Living in the Word," in EB Garamond on the paper color (Dan's pick of four), and the name under it is "In the Word" (Dan's pick).
- Why: not recorded.

### October 26, 2026: a plainer leader box, and "Remove" moved up (pull request 60)
- Decision: the "For the leader" box no longer says "Not shared with the group," and "Remove from saved studies" sits right under the Save bar instead of at the bottom of the page (Dan asked, from his Android phone).
- Why: the line wasn't needed. No reason recorded for the move.

### October 26, 2026: security and limits first, then sign-ups (no pull request)
- Decision: Dan chose "security and limits first," then a sign-up plan, then sign-ups; subscriptions last.
- Why: he asked for sign-ups so people don't need the shared passcode, a limit for each person so nobody can spam the AI and waste credits, maybe subscriptions someday, and checks so nobody can misuse the AI or break the app. The reason for the order isn't recorded.

### October 26, 2026: only real Bible passages reach the AI (pull request 61)
- Decision: the server checks every passage (a book of the Bible, then chapter and verse numbers) before anything costs money (Dan's request). Anything else gets "The AI didn't recognize that passage," and the AI is never asked.
- Why: Dan asked for checks so nobody can misuse the AI.

### October 26, 2026: no automatic retry on another model (pull request 61)
- Decision: the server no longer asks Anthropic to retry a declined request on another model; a decline shows the general questions.
- Why: a fix found by an independent security review (a separate Claude agent). For Sonnet 5.5 the retry only covered declines about cybersecurity or building other AI models, so it never helped Bible questions and could only help someone misusing the app.

### October 26, 2026: daily limits, with Dan's numbers (pull request 62)
- Decision: 20 sets of questions a day for each internet connection, 60 for everyone together, and a lockout after 10 wrong passcodes in a day from one connection. The counts start over at midnight Pacific time and keep only a scrambled code for each connection, never the internet address, for today and yesterday.
- Why: so nobody can spam the AI and waste credits. The lockout was the security review's top finding: with no limit, a short passcode could be guessed by a program trying thousands a day.
- Revisit if: sign-up step S6: raise the 60 for everyone to about 200, or remove it.

### October 26, 2026: sign-ups, invite only at first (pull request 64)
- Decision: only people Dan invites (his small group and people he chooses) can use the AI helper. At step S6, each person gets their own daily limit (20, the same number as now), everyone together keeps 60, and the shared passcode goes away: sign-ups replace the passcode of pull request 39.
- Why: Dan asked for sign-ups so people don't need the shared passcode. No reason recorded for invite only.
- Revisit if: Dan wants it open to anyone, maybe with subscriptions.
- Status: changed in part on December 13, 2026 (the entry "anyone can try the AI without signing in"): a visitor without an invite gets 2 free sets of questions a day. Signing in is still by invite, and invited people keep their 20 a day.

### October 26, 2026: sign in with an email code or Google; Apple later (pull request 64)
- Decision: sign in with a code sent by email and typed into the app, or with "Continue with Google"; Sign in with Apple only later, if wanted. A code lasts 10 minutes and 5 wrong tries, and a phone stays signed in about 90 days.
- Why: Dan chose them after asking for more research when he saw the costs; they're the usual ways people expect to sign in. Typed codes work inside the home screen app, even on an iPhone. Apple needs its developer membership, 99 USD a year.
- Turned down: Firebase Authentication (its email links open in the browser, so on an iPhone people could end up signed in in Safari instead), and Supabase, Clerk and Auth0 (each adds an outside service with its own screens).
- Revisit if: the app goes to Apple's App Store: there, Google sign-in also needs an equal private option, like Sign in with Apple (rule 4.8). Raise it at step S5.

### October 26, 2026: Dan's own web address, danielyoonwrites.com (pull request 64)
- Decision: Dan's own web address, about $11 a year. He named it `danielyoonwrites.com` (step S1) and bought it at Cloudflare the same day ($10.46 a year).
- Why: sign-in emails come from it and the AI helper's server can live at it; it's also needed for Google's sign-in screen and later for subscriptions.

### October 26, 2026: sign-in emails through Resend (pull request 64)
- Decision: the sign-in codes go out through Resend, free up to 3,000 emails a month and 100 a day, from an address on Dan's web address.
- Why: Resend's free plan is far more than a small group needs.
- Turned down: Cloudflare's own email sending, which is in public beta and needs the paid Workers plan.

### October 26, 2026: a cleaner screen when a passage isn't recognized (pull request 65)
- Decision: the screen shows only the passage name, the message and a "Change the passage" button, with nothing else underneath (Dan asked after seeing "Write me a poem" turned away live).
- Why: not recorded.

### October 26, 2026: auto-renew stays off for danielyoonwrites.com (no pull request)
- Decision: the web address's auto-renew stays off, by Dan's choice. It expires October 26, 2027.
- Why: Dan: "stop asking until like Sept next year."
- Revisit if: it's September 2027: remind him once. Don't bring it up before then.

### October 26, 2026: verse numbers follow the NASB, ESV and NIV (pull request 66)
- Decision: the passage picker's verse numbers follow the NASB, ESV and NIV (Dan asked while it was being built): 3 John has 15 verses, and the 16 verses the ESV and NIV keep only in footnotes (like Matthew 17:21) show lighter, with a note.
- Why: Dan likes those three more than the KJV.
- Turned down: the KJV's numbering (it keeps 3 John's last greeting in verse 14).

### October 26, 2026: "Choose from the Bible" above the typing box (pull request 67)
- Decision: "Choose from the Bible" moved above the typing box, as a box with an arrow, with "Or type it" between them (Dan asked after trying it in KakaoTalk's browser). Replaces its first place under the box (pull request 66).
- Why: under the box, it looked like a choice between "Choose from the Bible" and "Go deeper with AI."

### October 26, 2026: pastoral care for passages of suffering, violence or evil (pull request 68)
- Decision: a new section in the AI's guidance (Dan's request): name what happened soberly, without graphic detail, and stay with it; make room for lament (added to the reading plan's prayer question too); notice how the author presents it; care for the people in the room; honest hard questions; a response that fits; and a heads-up for the leader. For every passage, a question never offers a list of options. The line that God's judgments aren't a pattern for us was Claude's, for Dan to review.
- Why: a Matthew 2 question named the children killed in Bethlehem, then turned in the same breath to praying "for those who don't yet know Jesus." Dan asked that passages like Exodus 1, Matthew 2, Esther 9 and Judges 19 never be taken lightly or glossed over, but handled gracefully and tactfully.
- Status: since October 31, 2026, the heads-up for the leader is only for hard things the passage itself tells of (October 31, 2026: "don't draw attention to something the text itself doesn't," pull request 95).

### October 26, 2026: 3 to 5 questions (pull request 69)
- Decision: the AI writes 3 to 5 questions instead of exactly 5 (Dan's rule), leaving out any that would repeat another or don't fit the passage. The first (what it says) and the last (prayer) are always written: Claude's choice, which Dan merged without changes. On the start screen, "five questions" became "three to five questions." Replaces the 5 questions of pull request 51.
- Why: on Judges 19, questions 1 and 2 repeated each other, and a question was forced that didn't fit. The rule is so the AI doesn't repeat itself or make up questions that don't fit.

### October 26, 2026: general words for hard things, and only what the passage shows about God (pull request 69)
- Decision: the questions and the note for the leader use general words like "sexual violence," never graphic terms, and show only what the passage itself shows about God (Dan's feedback).
- Why: in Dan's Judges 19 test, the note for the leader used a graphic term, and a question claimed the passage shows "God's care for the weak" (copied from the guidance's own example list) when God is silent there.

### October 26, 2026: no questions about God's silence (pull request 70)
- Decision: in passages of tragedy or trauma, no questions about God's silence, where God was, or why he didn't stop it (Dan's rule). Show only what the passage shows of God, like his protection of the child Jesus in Matthew 2; where it shows little of God (Judges 19), leave the question about God out. Replaces the wording from pull requests 68 and 69 that invited honest questions "like where God was."
- Why: Dan: such questions "can hurt people's faith." The live Judges 19 test asked about God's silence, which Claude's own wording had invited.

### October 26, 2026: a short commentary for the leader, folded (pull request 71)
- Decision: Dan chose "Short commentary, folded": one paragraph of about 100 words (the main point, the background, anything to be ready for), written in the same answer as the questions, in a fold-out, "For the leader," closed until tapped. The reading plan's "A note on this reading" is a fold-out too. Replaces the short note for the leader (pull request 41).
- Why: Dan first thought of dropping the note, then asked about a paragraph if costs stay low. Written in the same request as the questions to keep costs down, it adds only about 0.2 to 0.5 cent a set (Claude's estimate).
- Turned down: removing the note, keeping it as it was, and a separate commentary button (about 1 cent each time).

### October 27, 2026: no app store for now (no pull request)
- Decision: stay with the free home-screen web app; start on sign-ups instead.
- Why: Dan asked what extra work the Google Play and Apple stores need. Both need sign-ups instead of the shared passcode, account deletion, a privacy policy and a report button; Apple also needs a Mac, 99 USD a year, and may reject a wrapped website (guideline 4.2). Dan: "I have a MacBook. Let's start working on the signups then and built in limits per account for now, since I am not charging yet."
- Turned down: listing in the stores now, because sign-ups come first either way.
- Revisit if: sign-ups are done and Dan wants the app public. The research is in his Notion page "Living in the Word app (Oct 2026)."

### October 28, 2026: each signed-in person has their own daily limit, starting with S3 (pull request 73)
- Decision: 20 sets of questions a day per signed-in person, wherever they are; 60 for everyone together; phones with the passcode still count by connection.
- Why: Dan: "built in limits per account for now, since I am not charging yet."
- Turned down: waiting for step S6, as the plan first said.
- Revisit if: the app goes public or paid (the 60 total was planned to rise to about 200 at S6).

### October 28, 2026: sign-in details (pull request 73)
- Decision: an email code (6 digits, 10 minutes, 5 tries), a phone stays signed in 90 days, "Sign in" shows on the start screen for everyone not signed in, the app never says whether an address is invited, and signing in replaces the passcode on that phone.
- Why: the code rules and 90 days come from the plan Dan approved (`SIGNUP-PLAN.md`). The other three were Claude's choices, listed in pull request 73 for Dan to change; he merged without changes. Not saying who's invited keeps anyone from finding out who's in his group.
- Turned down: a "not invited" message, because it would reveal who's invited.
- Revisit if: people get confused by the "If ... is invited" wording.

### October 28, 2026: Opus 5.5 writes the questions (pull request 74)
- Decision: `MODEL` in `server/worker.js` is `claude-opus-5-5` (it was Sonnet 5.5 since October 26).
- Why: Dan: "I am not happy with the depth of these questions right now." After trying Romans 14: "ok I think this is better."
- Turned down: Sonnet 5.5, for the depth. It costs about half as much (about 1.5 cents a set instead of 3).
- Revisit if: costs matter when the app goes public. Dan said he "can't afford that much," so once it goes live for everyone he'll think about pricing to cover the costs. Other levers before switching back: the effort setting (now "medium") or a line in the guidance on what "deeper" means.

### October 28, 2026: the commentary for the leader starts open (pull request 75)
- Decision: the "For the leader" fold-out is open each time; a tap closes it. Replaces the October 26 choice of "closed until tapped."
- Why: Dan: "the 'for the leader' sections are better written now so maybe we can keep that text box open instead of closed."

### October 28, 2026: the magazine look, with readability fixes (pull request 76)
- Decision: the "Magazine" mockup: a dateline and centered title on the start screen, the choices like a table of contents, centered headings with a short rule, questions numbered i., ii., iii., notes in a shaded box. Also a darker grey (#57524A) and no text under 13 pixels except verse numbers (12).
- Why: Dan wanted it to "feel and look more like kinfolk," "this clean and pretty look," and asked whether the contrast was good enough. The colors passed; the small text (about 11 pixels) was the weak spot (Apple's guidelines: 11 points minimum, larger for thin fonts).
- Turned down: "Quiet column" (today's layout with more space), Claude's recommendation for the questions screen; and copying Kinfolk's tiny grey print, because it hurts readability.
- Revisit if: Dan gives his own words for the start-screen title.

### October 28, 2026: typed names written out in full; the reading's note open (pull request 77)
- Decision: "Phil 2" becomes "Philippians 2" (and similar) before anything is sent; "A note on this reading" starts open.
- Why: Dan: "I typed in Phil 2 instead of Philippians 2... it writes it as Phil 2 instead of autocorrect to Philippians," and "the 'for the leader' tab is open for the Bible study but the 'note on this reading' is closed for daily Bible reading."
- Turned down: nothing recorded.

### October 28, 2026: the plan for phones and app stores, free steps first (pull request 79)
- Decision: `STORE-PLAN.md` sets the order. First the free steps that help on every path (the back gesture, install help, a tidier app description with screenshots, the "check it" line, a privacy page, a backup for saved studies, "Delete my account," "Report this question," a review account). Then maybe Google Play's internal testing, and Apple's App Store only if iPhone members ask for it. Dan merged it after asking for a double-check.
- Why: Dan asked to "prepare this app even more for eventually phone download and then eventually for app stores," then: "I really want to make sure app development for Android and Apple go right so double check and research again." The research found the home-screen web app is already a complete way to have the app, and that store apps now fall under state age laws that need native code (Texas now; California and Alabama from January 1, 2027).
- Turned down (in the plan): TestFlight as the lasting way to share the app (its builds expire after 90 days); Capacitor (it needs npm, against this repository's rules, and moves saved studies to a new address); an email link as the "Report" button (Google wants reporting without leaving the app).
- Revisit if: Dan decides to go to the stores. Then the owner's decisions in `STORE-PLAN.md` ("Decisions only the owner makes") come first, one at a time.

### October 28, 2026: Android's back gesture goes back one screen (pull request 80)
- Decision: the app adds one history entry for each screen in its Back list (`visited` in `app.js`, renamed from `history`) after a tap, and takes entries away when the list gets shorter. The back gesture then goes back one screen, like the Back button, and closes the app only from the start screen.
- Why: Dan chose it first ("A") after the store plan's double-check found that the back gesture closed the installed app from any screen.
- Turned down: adding one entry again right after each back gesture (simpler, but Chrome then marks it skippable, so the next gesture closes the app: seen in Chromium's code and in a test); the CloseWatcher API (Chrome only, not Safari or Firefox).
- Revisit if: the gesture skips a screen or closes the app early on Dan's phone.

### October 28, 2026: Sonnet 5.5 again, at high effort with one line from Anthropic's guide (pull request 84)
- Decision: `MODEL` in `server/worker.js` is `claude-sonnet-5-5` again, with `EFFORT` `high` (both models ran at `medium` before) and "Think the problem through before you answer." at the very end of the guidance (`THINK_FIRST`). `MAX_TOKENS` is 8,000 (it was 4,000), so the most one answer can cost stays about 8 cents.
- Why: Dan: "Opus answers are good but it is expensive and takes a while to load. Is it possible to update the guidelines and possibly use sonnet to get similar results?" Claude's research on Anthropic's pages (October 28, 2026): Sonnet 5.5 costs half as much per token; with JSON answers it "often answers without thinking first, particularly at `low` and `medium` effort"; the suggested fix is `high` effort plus that line. Dan chose "B" from Claude's options: "Skip the test. Switch to Sonnet with the two fixes now, and switch back if you don't like it."
- Turned down: a blind side-by-side test first (Claude's recommendation, about 5 cents a passage); staying with Opus 5.5; Opus 5.5 at `low` effort (effort doesn't change the cost of reading the guidance, 1.85 of the 2.96 cents for Romans 14).
- Revisit if: the questions feel shallower than Opus's, the cost line isn't clearly under about 3 cents, it isn't faster, or a hard passage gets declined (Sonnet's `general_harms` safety check). Going back to Opus is four lines in `server/worker.js`: `MODEL`, `EFFORT`, `THINK_FIRST` and `MAX_TOKENS` (back to 4,000, to keep the 8-cent cap).

### October 29, 2026: Sonnet 5.5 stays, and uneven sets get a guidance fix (no pull request)
- Decision: keep Sonnet 5.5 at `high` effort, and even out the sets through the guidance, starting with question 2 (next entry).
- Why: Dan, after pasting pull request 84: "hmmm the questions are a bit inconsistent, some better than others, but it seems useable." Then he chose "A": send a weaker and a stronger set so Claude could suggest a guidance line. Its real cost on Romans 14: about 2.32 and 2.21 cents a set (Opus: 2.96).
- Turned down: keeping it as it is ("B"); `xhigh` effort ("C": more tokens, so it costs more and is slower); going back to Opus ("D").
- Status: replaced by November 2, 2026: Opus 5.5 writes every set (pull request 122).

### October 29, 2026: question 2 asks why what the passage shows about God matters there (pull request 85)
- Decision: question 2 in `PATTERNS` (`server/worker.js`) gets one more sentence. Group study: "Guide the group a bit: not just who God is, but why that matters in this specific passage." Reading plan: "Guide the reader a bit: not just who God is, but why that matters in this specific reading."
- Why: Dan, about two Sonnet sets for Romans 14: "These are all ok, but I think question 2 is a little weak, not much guidance in what they should be thinking about Christ in light of the context. So I think a better way is to try to guide them a bit, not just looking at who Jesus is, but why that matters in this specific context." He chose "A": both the group study and the reading plan.
- Turned down: the group study only ("B"); a line for every question (one prayer question could fit any passage, "How can we pray for our church to welcome one another across our differences?", but the other set's was tied to verse 17; left for later).
- Revisit if: question 2 starts repeating question 3 (the heart question), or prayer questions keep fitting any passage.
- Result: Dan, after trying it: "ok romans 14 is better now."

### October 29, 2026: the "check it" line (pull request 86)
- Decision: wherever the AI's words show, a small line in italics: "Written by AI, which can make mistakes. Check what it says against your Bible, and change anything before you use it." (group study, replacing "Written for this passage. Read each one, and change anything before you use it."). The reading plan's shorter version, "Written by AI, which can make mistakes. Check what it says against your Bible.", sits just above "A note on this reading." Only when the AI wrote the questions; `CHECK_IT` in `app.js`.
- Why: store plan step 4. Anthropic's Commercial Terms, section D.3: the customer "must notify its Users, that factual assertions in Outputs should not be relied upon without independently checking their accuracy". Anthropic's Usage Policy (effective November 12, 2026) asks consumer-facing chatbots and AI agents to tell people they're dealing with AI. Dan chose "A" (short and plain), then: "I just want to make sure we are doing everything right according to what is needed, and that it won't confuse anyone. If it might, then let's take out the pastor line."
- Turned down: "Guidelines by a pastor, words by AI." (Dan's idea, so people know it isn't only AI; left out because it could sound like a pastor checked each set, which works against checking); the store plan's example, "Written by AI. Check them against Scripture before you use them." (it doesn't say the AI can make mistakes, and "them" could sound like only the questions).
- Revisit if: Dan wants people to know a pastor wrote the guidelines; that could go on the start screen, apart from the warning.
- Result: checked; Dan: "that's good."

### October 29, 2026: install help, for Android and iPhone (pull request 87)
- Decision: one quiet button at the bottom of the start screen. In Chrome it says "Install the app" and opens Chrome's own install window; elsewhere it says "Add the app to your home screen" and opens a short screen with the steps for iPhone or Android (both on a computer). Neither shows once the app is opened from the home screen. The Saved studies tip points to the start screen.
- Why: store plan step 2; Dan chose it ("a") after the "check it" line. A button plus its own screen keeps the start screen short, one thing per screen (his design rules), and reaches iPhone people too, who never get Chrome's install window.
- Turned down: a KakaoTalk step (in the store plan). Dan: "im confused, why is this downloading into kakaotalk? I never mentioned wanting that. Android and iPhone is fine." The steps' first line, opening the page in Chrome or Safari, covers a link opened inside KakaoTalk. Also turned down: putting the steps only in the Saved studies tip (the plan's first idea), where few would see them.
- Revisit if: the menu names on the steps screen don't match Dan's phone (they come from search results), or iPhone people in the group get stuck.
- Result: Dan installed the app from Chrome on his phone (October 29, 2026). How updates reach it (nothing to download again; up to 10 minutes; close and reopen) is on his Notion page.

### October 29, 2026: the owner's page, sign-up step S4 (pull request 89)
- Decision: "Invite people" at the bottom of the start screen, only for the owner. Two screens: the list (each person's use today, "Turn off" or "Turn on," "Invite someone," "Send the app's link") and the invite form (their email address, and a name only he sees). Invited people can sign in right away, and no email goes to them. "Turn off" asks first, signs them out on every phone and stops any code they asked for; their row stays in its place, in grey.
- Why: Dan chose "a" (S4) from three next steps, then "A" after seeing the screenshots. The details were Claude's choices, listed with the screenshots for him to change: no invite email, so people hear about it from him and the app sends fewer emails; two screens, for his "one thing per screen" rule; the app learns he's the owner the first time he opens the page, so he doesn't have to sign out and in again.
- Turned down: an email to each invited person (more emails from the app, and more wording to approve); the list and the form on one long screen; moving turned-off people to the end of the list (in testing, the row jumped away from where it was tapped, and the message about it was out of sight at the top); asking Dan to sign out and in again so the app knows he's the owner.
- Revisit if: people in the group miss the link or ask for an email, or the list gets long.
- Status: its "no email to invited people" part was replaced by October 29, 2026: the invite email (pull request 93).
- Result: checked October 29, 2026 on Dan's phone (his screenshot: "Invite people" with "No one invited yet" and today's use). Inviting a real person: not checked.

### October 29, 2026: Cloudflare deploys the server by itself (pull request 90)
- Decision: Cloudflare's own GitHub connection (Workers Builds) deploys `server/` after each merge to main. The settings are in `server/wrangler.jsonc`: the Worker's name, `worker.js`, the compatibility date 2026-10-26 (from Dan's dashboard), the `DB` database (`living-in-the-word-limits`, its ID from Dan), logs on, and dashboard variables kept. Secrets stay in the dashboard. Build watch paths stay at `*`, so every merge builds: Cloudflare's docs don't say whether the paths count from the top of the repository or from the root directory, and a wrong guess would quietly stop every build. A build takes about a minute of the 3,000 free minutes a month (Claude's estimate). Dan connected it on October 29, 2026, just after pull request 90 merged, so the first automatic deploy is pull request 91.
- Why: Dan, after pasting `worker.js` by hand for pull request 89: "Is there a way to connect Claude to cloud flare to automate this update every time". He chose "A" from three options. Cloudflare's docs (read as their source on GitHub, October 29, 2026): it deploys on each push to the chosen branch, the free plan has 3,000 build minutes a month, it makes its own API key, and Wrangler never deletes secrets. This runs Cloudflare's npm tool, Wrangler, on Cloudflare's computers: an exception to the repository's "no npm" rule, which Claude named before Dan chose (the root `CLAUDE.md` says so now).
- Turned down: "B", a GitHub Actions workflow (Dan would create a Cloudflare API token and keep it, with his account ID, in GitHub's secrets); "C", pasting by hand each time.
- Revisit if: builds fail, the free build minutes run short, or a setting is changed in Cloudflare's dashboard (the next deploy replaces it with `wrangler.jsonc`).
- Result: pull request 91's merge was the first automatic deploy (build 70ac8d9c succeeded, October 29, 2026). Checked October 29, 2026: Cloudflare built and deployed the server by itself on the merges of pull requests 91 (build 70ac8d9c), 92 (24524aac) and 93, each a green "Workers Builds: living-in-the-word" check on GitHub; preview builds off (no preview build ran on Claude's branch pushes since).

### October 29, 2026: Cloudflare's preview builds off (no pull request)
- Decision: Dan turned off preview builds (builds of branches other than `main`).
- Why: they run `npx wrangler preview`, which failed on Claude's branch: "Your Wrangler configuration is missing a `previews` block" (Dan's screenshot of the build log). The app doesn't use preview copies of the server.
- Turned down: adding a `previews` block, as the error suggested: it would point preview copies of the server, running unmerged code, at the live database.

### October 29, 2026: the daily limits explained on the owner's page (pull request 92)
- Decision: a "Daily AI limits" section above the list: "To keep the AI's cost safe, each person can write up to 20 sets of questions a day, and everyone together up to 60. A set is one Bible study, one reading-plan day, or one tap of "Write new questions." The counts start over at midnight Pacific time." Then "Today you've used 13 of your 20. Everyone together has used 13 of 60, counting phones that use the passcode." The words are in `index.html`; the numbers come from the server.
- Why: Dan, about "Today you've used 13 of your 20 sets of questions. Everyone together: 13 of 60.": "give more context than that." He chose "A." He also asked for a note that it's "only for testing purposes for now and will be removed when the real app is done" if everyone can see it. Only the owner sees this page (the server checks), so there's no note.
- Turned down: "B," a shorter line ("each study or reading counts as one ... Resets at midnight Pacific time"); the testing note.
- Next: Dan: "Finally I wish sending an invite would email the person the invite." That reverses the S4 choice of no invite email, in its own pull request, with his words.

### October 29, 2026: the invite email (pull request 93)
- Decision: each tap of "Invite" emails the person, in Dan's words (his choice "A"). Subject "Dan invited you to Living in the Word", then: "Hi Sarah, I'd like to invite you to Living in the Word, a small app I made for our Bible studies. It prepares discussion questions for a passage, and it can keep a daily reading plan with you." Then three steps (open the link, tap "Sign in," type this address and the code), signed "Dan." It's sent from the sign-in address, and replies go to Dan's own address (`OWNER_EMAIL`; Claude's choice, put to Dan with the pull request). One address gets at most 3 invite emails a day, within the day's 90 emails (shared with sign-in codes). If it can't be sent, the person is still invited, and the app says to send the link yourself. "Send the app's link" stays, for KakaoTalk or a text.
- Why: Dan: "Finally I wish sending an invite would email the person the invite." It reverses the S4 choice of no invite email (Claude's, in the screenshots he approved). Replies to an email signed "Dan" would otherwise go to the sign-in address, which has no inbox for them. The `reply_to` field was read in Resend's own library (github.com/resend/resend-node, October 29, 2026).
- Turned down: "B," the shortest words ("Dan invited you to Living in the Word, an app for Bible study questions...").
- Revisit if: invitees reply and Dan would rather not share that address, or the emails land in spam.
- Status: Dan merged it as is, replies to his address included (October 29, 2026). Not checked with a real email yet.

### October 29, 2026: the checks saved in the repository (pull request 94)
- Decision: Claude's checks are saved in `living-in-the-word/tests/`: `server-test.mjs` (74 checks of `server/worker.js`, with stand-ins for the database, Resend and the AI) and `app-test.mjs` (76 checks of the app in Chromium). Each runs with one command from the repository folder (`PROGRESS.md`, "How to run and check it").
- Decided by: Dan's handoff instructions ("If you wrote checks this session (tests, Playwright scripts), save them in the project"); the files are Claude's.
- Why: until now each session rewrote its checks ("the scripts aren't in the repository"), which costs time and tokens, and old checks can catch a change that breaks something.
- Turned down: keeping them out of the repository, the earlier habit (Why: not recorded).
- Note: like every file here, they're published with the website. They hold only stand-in values (made-up keys, addresses and passcode).

### October 31, 2026: don't draw attention to something the text itself doesn't (pull request 95)
- Decision: one more rule in the AI's guidance (`GUIDANCE` in `server/worker.js`, step 7 of "How to read the passage"): "Don't draw attention to something the text itself doesn't draw attention to. When a passage only names someone, as a genealogy does, don't bring up sins, abuse or violence from their story elsewhere in the Bible, in the questions or in the commentary for the leader. This isn't hiding anything; it lets the passage's own emphasis lead." The heads-up for the leader now says "when the passage itself tells of things like the death of children or sexual violence." For the group study and the reading plan (the guidance is shared).
- Why: the reading plan's note on Matthew 1 said several of the genealogy's stories "involve sexual sin, abuse of power, or violence. David's treatment of Bathsheba and Uriah is one example, so be ready to treat it soberly if it comes up." Dan: "we don't need to include the mention of sexual sin and abuse of power because that isn't even a prominent part of the genealogy, so don't draw attention to something that the text does not necessarily draw attention to. Of course that does not mean to ignore it or anything, but just that we don't need to draw attention to everything that the text itself does not."
- Decided by: Dan (the rule, October 31, 2026); the wording is Claude's, in his words where possible, for him to change.
- Turned down: nothing else was offered.
- Revisit if: a passage that does tell of hard things (Matthew 2, Judges 19) stops getting its heads-up, or questions start skipping what a passage does stress.

### October 31, 2026: the reading plan's questions ready ahead (pull request 96)
- Decision: once the open reading's questions are saved, the app quietly asks the AI for the next reading's too and saves them with the plan, so the next reading opens with its questions ready (`prepareAhead` in `app.js`). Only one reading ahead. Nothing shows on screen while it's written, unless that reading is opened first ("Read the next one now"), which then shows the usual "Writing questions for ..." until they arrive. Same sign-in, same daily limits; no change to the server or the AI's settings.
- Why: Dan, October 31, 2026: "I noticed this sonnet version is still quite slow, maybe as slow as Opus... Is it my guidelines and directions that is causing this? How can I fix that and improve it for speed without losing the accuracy and the good question generation I currently have? If there is not a way, then don't change anything." Claude found the wait is mostly the AI's hidden thinking (the "high" effort and "Think the problem through" line since October 28), not the guidance's length, and that lowering effort would lower quality (Anthropic's Sonnet 5.5 guide, read October 31, 2026). Of the three options, Dan chose "(a)," Claude's recommendation: "Let's do a."
- Turned down: "(b)" Opus 5.5 in fast mode (up to 2.5 times faster writing, but about 6 cents a set instead of about 2.3, by Claude's estimate, and it needs the Start tier or higher); "(c)" changing nothing; `medium` effort, Haiku 5.5, streaming and a shorter guidance (Claude didn't recommend them; reasons in "Research" below).
- Cost: the same per reading, since each reading's questions are written once either way. If a plan ends early, at most one set goes unused. If the app is closed within about half a minute of opening a reading, the next one's set may not arrive; then it's written when that reading opens, as before (that set may still be billed).
- Revisit if: the wait for "Prepare for a Bible study" still bothers Dan (then fast mode, option "(b)"), or sets written ahead often go unused.
- Result: Dan, October 31, 2026, after trying it: "It works."
- Research (Claude, October 31, 2026, from Anthropic's docs and the Romans 14 costs; moved here from `PROGRESS.md`): the guidance's length isn't the main cause; most of the wait is the AI's hidden thinking. At `high` effort with `THINK_FIRST`, Sonnet wrote about 1,300 to 1,400 tokens for Romans 14, Opus at `medium` about 550 (Claude's estimate from the costs). Anthropic's models page rates Sonnet 5.5 "Fast" and Opus 5.5 "Moderate," so the extra thinking uses up Sonnet's speed. Fast mode on Opus 5.5: `speed: "fast"`, no beta header; up to 2.5 times faster writing, not a faster start; $8 / $40 per million tokens, about 6 cents a set by Claude's estimate; needs the Start tier or higher, not the Evaluation tier new accounts may start in (https://platform.claude.com/usage/limits). Not recommended: `medium` effort (Anthropic's Sonnet 5.5 guide: lower accuracy on JSON answers, and with structured outputs it "occasionally keeps thinking until it reaches `max_tokens`"; Dan found Sonnet at `medium` too shallow on October 28), Haiku 5.5 (turned down October 26), streaming (the hidden thinking still comes first), and a shorter guidance.

### October 31, 2026: the next chapter's questions ready ahead, for group studies (pull request 97)
- Decision: in "Prepare for a Bible study," once the AI's questions for a whole chapter show (like Philippians 1), the app quietly asks for the next chapter's (Philippians 2) and keeps them on the phone (`ahead` in the saved data; `prepareStudyAhead` in `app.js`). Typing or choosing that chapter shows them at once; "Write new questions" still writes a fresh set. One set kept, used once. Not after some verses (like John 4:1-26), and not past a book's last chapter. If that chapter is opened while it's still being written, the app waits for that answer instead of asking twice.
- Why: Dan, after the reading plan's questions ready ahead worked: "Now how can we make this faster? Can we preload or pre write questions for passages and chapters and then just reference that?" Claude advised against pre-writing all 1,189 chapters: about $27, or about $14 with Anthropic's batch discount (Claude's estimate); whole chapters only; out of date after each change to what the AI is told (11 pull requests since October 26); too many sets to check. Asked how his group chooses passages, Dan: "A usually but sometimes B" (A: a book, chapter by chapter; B: section by section). Then: "A, build it now."
- Turned down: pre-writing every chapter; keeping every answer on the server; Opus 5.5 in fast mode for group studies (still the option for section-by-section weeks); book summaries to make it faster (Dan's idea: "writing some helpful summaries of each book so that doesn't need to be thought out every time"). Claude found summaries unlikely to speed things up much: Anthropic calls effort "the main control for how much Claude Sonnet 5.5 thinks," and most of the thinking is about the chapter itself. They could still help consistency, tested on one book first ("(B)" in Claude's question; not chosen for now).
- Cost: the same per study; about 2 cents wasted when the next chapter isn't used.
- Revisit if: the section-by-section weeks' wait bothers Dan (then fast mode), or sets written ahead often go unused.
- Result: Dan, October 31, 2026, after trying Philippians 1 and then 2: "Yes it works thank you." The first chapter still felt slow (next entry).

### October 31, 2026: measure the wait before changing anything (pull request 102)
- Decision: the test link (`?test`) also says how long the wait was, after the cost, like "You waited 41.3 seconds; the AI took 39.8 of them." The app times from "Go deeper with AI" until the questions come (`showTestLine` in `app.js`); the server times only its own request to the AI and sends that back as `aiSeconds` (`askClaude` in `server/worker.js`). A set written ahead says "Written ahead, so no wait."; one opened while it's still being written ahead says so, with the AI's whole time. Only in "Prepare for a Bible study," like the cost (the reading plan shows no test line). Nothing about the questions or the AI changes.
- Why: Dan, after the next chapter opened at once: "Yes it works thank you. I still feel like the questions for Philippians 1 really take very long to load." No wait had been timed before (the October 28 and 31 speed choices went by feel), so the seconds show how long "very long" is, whether the AI's part is most of it, and give a before-and-after if anything changes. Claude offered "(a)" Opus 5.5 in fast mode only for the set someone waits for (Claude's recommendation), "(b)" measuring first, and "(c)" leaving it. Dan chose "B".
- Checked for the options (Anthropic's reference in Claude Code's claude-api skill, last updated October 6, 2026): fast mode on Opus 5.5 is $8 / $40 per million tokens (twice Opus 5.5's $4 / $20), "up to 2.5x higher output tokens per second", a research preview, on Claude's own API only; Sonnet 5.5 is $2 / $10. Not re-checked: that fast mode needs the Start tier or higher (the morning's research, in pull request 96's entry). For the timing, Cloudflare's docs (`cloudflare/cloudflare-docs` on GitHub, `workers/runtime-apis/performance.mdx`, read October 31, 2026): a Worker's timers "only advance or increment after I/O occurs," and wrapping a subrequest in them measures it, so the server's clock times just the AI's request.
- Turned down for now: "(a)" fast mode for the set someone waits for (about 6 cents a set instead of about 2.3, by Claude's estimate from the Romans 14 costs; Dan found Opus's questions deeper on October 28, but the first chapter's set could read differently from the ones written ahead on Sonnet); "(c)" leaving it.
- Revisit when: Dan has the seconds for a first chapter or two. Then "(a)" or "(c)".
- Result (November 1 and 2, 2026): Romans 16, "You waited 15.0 seconds; the AI took 13.8 of them." Then fast mode was built and tested but not used ("quite expensive"), and Opus 5.5 at normal speed writes every set instead (the entry "Opus 5.5 writes every set," November 2, 2026).
- Correction (November 2, 2026): Anthropic's live fast mode page (https://platform.claude.com/docs/en/build-with-claude/fast-mode, read November 2, 2026) lists fast mode on Opus 5.5 as "Available," not a research preview (that's Opus 5 and Opus 4.8 only), with no beta header for Opus 5.5. The Start tier requirement is confirmed there: "Organizations in the Evaluation tier can use fast mode with Claude Opus 5.5 once they move to the Start, Build, or Scale tier." The skill's reference cached October 6 was out of date.

### November 2, 2026: perfect what's built: an audit, then its fixes in order
- Decision: an audit of Living in the Word by three separate reviewers (security and privacy, reliability and bugs, speed and cost), every finding checked by Claude against the code. The list, with each item's status, is `AUDIT.md`. The fixes go one small pull request each, in its order: 1 (the offline helper), 2 (sign-in privacy and the email budget), 3 (the Bible-text request), then fast mode if Dan wants it, then 4 to 10.
- Why: Dan, November 2, 2026, after the Romans 16 wait: "Can we audit our code to check for reliability, bugs, security issues, and speed? Can we work on perfecting it not just building it". No high-severity problems were found; the three medium ones were proved by running them. The order is Claude's (Claude had said anything serious from the audit goes first), told to Dan with "unless you say otherwise."
- Revisit if: a new finding is more serious than the one in progress, or Dan wants fast mode sooner.

### November 2, 2026: the offline helper uses the phone's exact copy of a versioned file at once (pull request 119)
- Decision: in `sw.js`, a file with a version number in its address (`app.js?v=36`, `style.css?v=25`) is taken from the phone at once when the phone has that exact version, without the internet. If the internet hangs and then fails after the 4-second wait, any version of the file is used, as without reception. The page and the fonts still try the internet first. A saved check ("VERSIONS" in `tests/app-test.mjs`) fails when app.js or style.css changes without a new `?v=` number, and the saved checks now test the offline helper (section SW), which they used to turn off.
- Why: `AUDIT.md`, item 1, proved by running: right after an update, if the page took more than 4 seconds, the helper showed the copy of the old page, which asked for its old script; GitHub Pages ignores `?v=`, so the new app.js came back, didn't fit the old page, and no button worked for that open. Of the 19 updates since the offline helper (pull request 59), 3 would have done it (pull requests 73, 87 and 89). And on the second open after a first visit, a connection that hung and then dropped left the page without its script. The new checks SW2 and SW3 fail on the old `sw.js` with exactly these problems.
- Turned down: only lowering the 4-second wait to 2 (the speed review's smallest change): shorter waits, but the old page could still get the new script.
- Cost of the change: a file changed without a new `?v=` number would now never reach installed phones (before, within about 10 minutes). The VERSIONS check catches it in Claude's sessions; the rule is in `CLAUDE.md`.
- Revisit if: the app ever needs to change a file without a new number.

### November 2, 2026: sign-in answers the same for every address (pull request 120)
- Decision: in `sendCode` (`server/worker.js`), every address is counted and gets a code the same way, invited or not, and only an invited address is emailed. The code is kept under the address scrambled (`codeKey`), so the database never keeps an address someone only typed; the day's email budget (90) is checked the same way for any address but counted only when an email goes; and the answer no longer carries Resend's reason (the owner still sees it when an invite email fails).
- Why: `AUDIT.md`, item 2, proved by running. Someone who knew an address could tell whether it was invited: "check a code" answered "wrong code, 4 tries left" for an invited address and "code expired" for any other, and the 6th code of a day was refused only for an invited one. That broke the October 28, 2026 rule that the app never says who's invited. And because the day's 90 emails were counted before the 5-a-day limit for one address refused, 100 requests for one invited address (the owner's is the reply-to on every invite) used up the day's sign-in emails for everyone. The new checks (`tests/server-test.mjs`, section 22) fail 7 times on the old code.
- Turned down: answering "sent" when an email fails (the person would wait for a code that never comes); waiting a fixed time before every answer to hide the email's speed (slower for everyone, for a small gain).
- Accepted (low): an invited address still answers a little slower; during an outage at Resend only an invited address answers "email-failed"; anyone who knows an address can use up its 5 codes a day.
- On the day it's deployed, a code asked for just before won't work (it was kept under the old name): ask for a new one.

### November 2, 2026: the app stops asking for the Bible text while the ESV is on hold (pull request 121)
- Decision: an on/off switch, `ESV_TEXT = false`, near the top of the AI helper part of `app.js`. While it's off, `showPassageText` doesn't ask the server for the passage's text; the "Read ... on esv.org" row shows at once, as it did after the request failed. The code stays, as the October 26, 2026 decision (pull request 55) says; turning the text on takes the switch and the `ESV_API_KEY` secret.
- Why: `AUDIT.md`, item 3, found by two of the audit's reviewers. With no ESV key, every study and reading sent a request that could only fail, and the server checks the passcode before it looks at what's asked. So each open with a wrong or old passcode counted as two wrong tries, and a few group phones with an old passcode on one church Wi-Fi could reach the 10 a day and block everyone there, email sign-in too, until midnight Pacific. Section E of `tests/app-test.mjs`: with the switch on, the run asked for the text 16 times and an old passcode counted 2 wrong tries per open; with it off, none and 1.
- Turned down: not counting wrong passcodes on text requests on the server (it would let someone guess the passcode through that route).

### November 2, 2026: Opus 5.5 writes every set, at normal speed, and no fast mode (pull request 122)
- Decision: `MODEL` in `server/worker.js` is `claude-opus-5-5` again, with `EFFORT` `medium` (Opus 5.5's own default), no `THINK_FIRST` line (it's for Sonnet) and `MAX_TOKENS` 4,000 (at most 8 cents of writing, the same cap as before). Every set uses it: the ones someone waits for and the ones written ahead. The test link (`?test`) now starts with the model's name, like "Opus 5.5.", so it shows which AI wrote a set.
- Why: Dan, November 2, 2026, after asking whether fast mode is the regular Opus or a separate Opus he'd pay for (it's the same model on a faster setup, at twice Opus's price): "I have Max account. I'll try opus but not fast mode because that is quite expensive." Asked which sets Opus should write, he chose "A": all of them (Claude's recommendation: one style every week, and without fast mode, splitting saves little and isn't faster). On October 28, 2026 he had found Opus's questions deeper: "ok I think this is better."
- Expected: about 3 cents a set instead of about 2.4 (Romans 14 cost 2.96 cents with Opus on October 28); probably no shorter wait (on October 28 Dan said Opus "takes a while to load," and on October 31 that Sonnet was "maybe as slow as Opus"). The `?test` line shows each set's real cost and seconds, to compare with Romans 16's 15.0.
- Turned down: Opus 5.5 in fast mode for the sets someone waits for ("quite expensive": about 6 cents a set, twice Opus's price; it was built and tested, then removed unused); Opus for the waited sets only ("(b)": different styles from week to week, and no faster without fast mode).
- Also: Dan has a Max plan, which includes $100 a month of credit for Anthropic's API (https://platform.claude.com/docs/en/about-claude/api-credits-for-subscribers, read November 2, 2026), claimed by linking the Console organization that holds the app's key, on claude.ai under Settings, Billing. Not linked yet as far as Claude knows; optional.
- Revisit if: Opus's sets aren't clearly better than Sonnet's, the wait bothers Dan more, or the cost line is clearly over about 3 cents. Going back to Sonnet is the four lines named in `server/worker.js`.
- Correction (November 2, 2026, at the handoff): the Max plan's credit was already linked on October 26, 2026 (`AI-PLAN.md`, step B: "The Claude Console org gets $100 a month of API credits from the owner's Max plan"), so the app's AI is paid from it. The "Not linked yet as far as Claude knows" above was wrong.
- Result (November 3, 2026): Dan's check, Romans 16, twice: about 16 seconds, then "You waited 13.6 seconds; the AI took 13.1 of them" (4,768 tokens in, 1,141 out, about 4.19 cents). Dan: "Opus questions are better." The cost is over the "about 3 cents" expected; he kept Opus as it is (next entry).

### November 3, 2026: the speed stays as it is (no pull request)
- Decision: Opus 5.5 stays at `medium` effort and normal speed: no lower effort and no fast mode for now.
- Why: Dan, after his Opus check: "I feel like this is not a usable speed, is there any way for us to speed up the code? Or is it just going to be the opus speed bottleneck no matter what we do". Claude's answer: the code isn't where the time goes. Of the 13.6 seconds, the AI took 13.1, so everything else (the phone, the trip to the server, its sign-in and limit checks, the screen) is about half a second. Most of the AI's time is its hidden thinking before it writes (Claude's estimate from the length: the questions and the leader's note are about a quarter to a third of the 1,141 tokens), and Sonnet 5.5 was no faster (15.0 seconds on Romans 16, at `high`). Claude's options: "A" `low` effort for every set (Claude's recommendation: free to try and undone in one line; the risk is shallower questions, like Sonnet's at `medium` on October 28, a setting where Anthropic says it often skips thinking), "B" fast mode for the sets someone waits for (about 8.4 cents instead of 4.2 for Romans 16), "C" leave it. Dan chose "C".
- Checked (Anthropic's pages, read November 3, 2026): at `low`, "Claude minimizes thinking. Skips thinking for simple tasks where speed matters most." (https://platform.claude.com/docs/en/build-with-claude/adaptive-thinking), with "Significant token savings with some capability reduction." (https://platform.claude.com/docs/en/build-with-claude/effort). On Opus 5.5, "Requests that set `thinking: {"type": "disabled"}` return a 400 error at every effort level", so effort is the only control. Fast mode (https://platform.claude.com/docs/en/build-with-claude/fast-mode): "There is no change to intelligence or capabilities"; "Up to 2.5x higher output tokens per second compared to standard speed", focused on output speed, "not time to first token (TTFT)"; $8 / $40 per million tokens on Opus 5.5, twice its $4 / $20 (https://platform.claude.com/docs/en/about-claude/pricing); "Available" on Opus 5.5, for an account in the Start, Build or Scale tier (Dan's tier wasn't checked).
- Turned down: "A" and "B" for now. Also, from Claude's answer: speeding up the code (about half a second of the 13.6); showing words as they're written (streaming: the thinking comes first, so it would save only the last few seconds); Haiku 5.5 (Anthropic's fastest, aimed at simpler tasks); shorter questions.
- Revisit if: Dan asks about speed again. "A" is the free test to try first (`EFFORT` in `server/worker.js`), "B" the sure one at twice the price.

### November 3, 2026: a busy moment says the AI is busy, not "this month's limit" (pull request 126)
- Decision: `askClaude` in `server/worker.js` tells the AI's problems apart. "This month's AI limit is reached, so these are general questions." (`limit-reached`) shows only for Anthropic's monthly spend cap (HTTP 429 with `error_code` `enforced_spend_limit_reached`), a spend limit set in the Claude Console (HTTP 400, "You have reached your specified API usage limits") or used-up credits ("Your credit balance is too low to access the Anthropic API."). Any other 429 (a rate limit) or a 529 (Anthropic overloaded) is `busy`, and the app says "The AI is busy right now, so these are general questions. Try again in a minute." An answer that isn't JSON is judged by its status number. Other problems stay "The AI helper couldn't answer just now, so these are general questions. Try again in a moment."
- Why: `AUDIT.md`, item 4: every 429 said "This month's AI limit is reached," though a rate limit passes in seconds, so Dan's group would think the AI was off for the month. Anthropic's pages (read November 3, 2026): the errors page lists 429 `rate_limit_error` for a rate limit or the tier's monthly spend cap, and 529 `overloaded_error`, "The API is temporarily overloaded." (https://platform.claude.com/docs/en/api/errors); the rate limits page shows the spend cap's 429 with `error_code` `enforced_spend_limit_reached`: "Use it to tell this response apart from a rate limit." (https://platform.claude.com/docs/en/api/rate-limits). The credits message is from https://platform.claude.com/docs/en/about-claude/api-credits-for-subscribers. A 529 used to say "couldn't answer just now"; it now says "busy," like a rate limit.
- Checks: section 24 of `tests/server-test.mjs` (nine problems; the 4 "busy" checks fail on the old code) and section BUSY of `tests/app-test.mjs` (the words on the screen, and a phone screenshot).
- Turned down: recognizing the spend cap by its missing `retry-after` header (Anthropic: "Not every 429 carries it"); trying again by itself after a busy answer (a longer wait; "Write new questions" is one tap).
- Not changed: "Today's AI limit is reached," which the app's own daily counts give.

### November 3, 2026: a reading's questions give up after 2 minutes, like a study's (pull request 127)
- Decision: `fetchReadingQuestions` in `app.js` gives up after 2 minutes, with the same timer as a study (`requestSuggestions`) and the next chapter written ahead (`prepareStudyAhead`). Then the reading shows the general questions with "Couldn’t reach the AI helper, so these are general questions. Check your connection and try again.", as without reception, and opening the reading again asks again.
- Why: `AUDIT.md`, item 5. With no timer, a connection that hung (no answer and no error) left "Writing questions for …" on the reading for as long as the app stayed open, and blocked every later reading's questions too, including the one written ahead, because only one reading is asked for at a time (`readingRequest`).
- Checks: section HANG of `tests/app-test.mjs`: the phone's 2-minute timer shortened to 1.5 seconds for that check only, and a stand-in server that never answers. On the old code, 2 of its checks fail.
- Not changed: what a reading does without reception (no "Questions for this reading" button; the next visit asks again by itself).

### November 3, 2026: an answer for an ended plan changes nothing in the next one (pull request 128)
- Decision: `app.js` keeps a plan counter, `planCount`. It goes up each time a plan ends or starts (`leavePlan`, called by "End this plan," "Start a new plan" and the plan setup), and `leavePlan` also clears the reading the AI is writing (`readingRequest`) and the readings that failed (`readingFailed`). `fetchReadingQuestions` remembers the counter when it asks; if it changed by the time the answer comes, the answer changes nothing.
- Why: `AUDIT.md`, item 6. Ending a plan while its first reading was being written, then starting another, let the old plan's late answer clear the new plan's place in line and hide its "Writing questions" lines, because both plans' first readings are number 0. Opening the new reading again then asked the AI a second time, so it was paid for twice. And a reading that failed in the old plan wasn't asked for by itself in the new one.
- Checks: sections W9 and W10 of `tests/app-test.mjs`, with two answers held back at once (`held`). On the old code, 4 of their checks fail.
- Kept: the check of the saved plan when an answer comes, for a plan changed some other way (like in another tab).

### November 3, 2026: a chapter written ahead opens at once, even while the AI writes another passage (pull request 130)
- Decision: `startStudy` in `app.js` takes the chapter written ahead whenever it's there. If the AI is still writing another passage's questions, `stopAsking` makes that answer be ignored, as opening a saved study already did (`openStudy` now uses `stopAsking` too).
- Why: `AUDIT.md`, item 7. The ready set was skipped while the AI was writing anything else, so the chapter was asked for again (paid twice) and the ready set was later replaced unused. The ready set couldn't simply be shown before, because the other answer would then have cleared its "check it" line when it came; `stopAsking` makes that answer change nothing.
- Checks: section Y9 of `tests/app-test.mjs` (Titus 1, then Hosea 1 held back, then Titus 2). On the old code, 2 of its checks fail.
- Not changed: the other passage's request isn't stopped, only ignored, the same as when a saved study opens (whether stopping it on the phone would save its cost wasn't checked).

### November 3, 2026: one person's requests sent all at once use up only their own 20, never everyone's 60 (pull request 132)
- Decision: `addOne` in `server/worker.js` adds to a person's own count first, then to everyone's only while the person's own count is within their 20, in the same step (one D1 batch). The invite email's counts work the same way: an address's 3 a day first, then the day's 90 emails only within it. The limits themselves don't change (20 each, 60 for everyone, 3 invites to one address, 90 emails a day).
- Why: `AUDIT.md`, item 8. Requests sent at the same moment can all read their counts before any of them adds one, so 60 at once from one signed-in person (or one connection with the passcode) all passed the first check. Only 20 reached the AI, but each added one to everyone's count, so everyone else was refused until midnight Pacific. And each tap of Invite past 3 for one address still used one of the day's 90 emails (`AUDIT.md`, "Notes for later"), which sign-in codes need too.
- Checks: section 25 of `tests/server-test.mjs`. The stand-in database can now hold every batch (`hold()` and `waiting()` in `makeD1`), so all 60 requests read their counts before any adds one, as can happen on Cloudflare, where each step is a trip over the network. On the old code, 4 of its checks fail.
- Not changed: a person's own count still goes up for each request that passes the first check, so after many requests at once the owner's list could show more than 20 for them (as before). The read before the count stays; `AUDIT.md` item 10 decides that.

### November 3, 2026: if the browser won't save, "Start the plan" says so (pull request 133)
- Decision: when the plan can't be saved (a private window, or a full phone), the setup screen stays, and a line under "Start the plan" says what Save says in the same case: "This browser wouldn’t save it. In a private window, nothing can be kept." Both use one shared line in `app.js` (`SAVE_BLOCKED`). On a small phone the screen scrolls just enough to show the whole line (at 360 by 740 its second line was below the bottom edge), and the line hides when the screen opens again.
- Why: `AUDIT.md`, item 9. The app ignored the failed save, then tried to open a plan that was never kept, and stopped on a script error: the tap did nothing, with no word why. The audit's fix was "the same gentle message Save shows," so the words are Save's, not new ones.
- Checks: section NOSAVE of `tests/app-test.mjs`: a phone whose storage refuses every save (signed in earlier, through `window.realSetItem`). On the old code, 3 of its checks fail. It also checks that Save still says the same words.
- Not changed: the reading plan's other saves ("Done for today," the questions kept with the plan, and ending a plan) still don't say anything if the browser won't save; the audit didn't list them, and a plan can't start in such a browser now.

### November 3, 2026: small speed fixes, the audit's last item (pull request 134)
- Decision: three of `AUDIT.md` item 10's speed details. The server makes its 4 tables in one trip to the database (a batch) on a fresh copy, and reads a signed-in person's session and invitation in one trip (a join) instead of two, with the same rule as before (the owner always; anyone else only while invited and turned on). The offline helper uses the phone's copy of the fonts at once, and fetches the fonts' instructions again quietly, for next time.
- Why: Dan, November 2, 2026: "Can we work on perfecting it not just building it". The two server trips are small (the audit estimated 0.01 to 0.25 seconds for all its server details). The fonts matter more: the page doesn't show until it has the fonts' instructions, so on a weak connection the helper's 4-second wait held up every open.
- Checks: server section 26 (the stand-in database counts its trips; 2 checks fail on the old code), app section SW4 (a stand-in Google Fonts slowed to 6 seconds; with the old helper the page waited 4,055 milliseconds). The batch and the join were also tried in Cloudflare's local runtime (Wrangler's local mode, with a local database): the 4 tables were made, and the owner, an invited person, a turned-off person and someone not on the list got the same answers as before.
- Left out: counting first, instead of reading the counts and then adding one. It would save one quick trip per set, but someone who keeps trying after their 20 would then show more than 20 on the owner's list (since item 8, it could no longer use up everyone's). The words "This can take up to a minute": Dan's choice, asked November 3 (Claude's recommendation: keep them until he has seen 3 or 4 more waits in the `?test` line; only Romans 16 has been measured, 13.6 to 16 seconds).
- Not changed: the page itself is still asked for from the internet first (up to 4 seconds), so a new version reaches phones.

### November 3, 2026: the waiting words stay "up to a minute" for now (no pull request)
- Decision: Dan chose "A": keep "This can take up to a minute." (on "Prepare for a Bible study," and in the line while the AI writes a study's or a reading's questions) until he has seen 3 or 4 more waits in the `?test` line; then he chooses the words.
- Why: only Romans 16 has been timed (13.6 seconds on November 3, 15.0 on November 1), too few to promise a shorter time, and a promise that's sometimes broken feels worse than a long one that's usually beaten (Claude's recommendation, which Dan chose).
- Turned down for now: "This usually takes 15 to 30 seconds" ("B"), and his own words now ("C").

### November 4, 2026: on the website's Projects page, and the name check (pull request 136)
- Decision: the app is listed on the website's Projects page; the words and their reasons are in the root `DECISIONS.md`. The name stays "Living in the Word," and the AI stays invite only.
- Why: Dan: "Yes let's just add this to my website in projects".
- The name check, November 4, 2026, through search results only (no page below was opened):
  - No US trademark for "Living in the Word" turned up, in searches for the phrase with "trademark," "USPTO," "serial number" and "owner," including on Justia's, Trademarkia's and uspto.report's trademark pages.
  - The closest: "THE LIVING WORD IN 3D" (serial number 87058311; a series of books in biblical studies, filed June 2, 2016), shown as abandoned on April 27, 2017, on Justia's page in search results.
  - No app called "Living in the Word" turned up in a search for Bible study apps. (October 25, 2026: a sermon podcast called "Living in the Word" and a ministry called "Life in the Word" were found.)
  - Not checked: the US trademark office's own search (Trademark Search, https://tmsearch.uspto.gov), and other countries.
  - Claude's view, not legal advice: fine for a free, invite-only app on a personal website. Before stage 3 (anyone online), any store listing or charging, do a proper trademark search, as the October 25 decision says.
- Turned down: renaming it (nothing found that calls for it).

### November 4, 2026: no scheduled reminder for the API key (no pull request)
- Decision: no scheduled reminder for the Anthropic API key (`ANTHROPIC_API_KEY`, saved in Cloudflare), which expires November 24, 2026. Dan will remember it himself. If a session falls between November 10 and 24, mention it once, with every step (`PROGRESS.md`, "Waiting on Dan").
- Why: Dan chose "C" ("no, you'll remember it yourself") when Claude asked. His reason: not recorded.
- Turned down: a reminder on Tuesday, November 17, 2026, at 10 a.m. Pacific, as a new session in the Claude app with every step ("A," Claude's recommendation); the same on another day ("B").
- Status: replaced December 22, 2026. The key that expires January 11, 2027 has a reminder (that day's entry).

### December 13, 2026: Opus 5.5 stays for now; Sonnet was asked about, not chosen (no pull request)
- Asked: Dan, December 13, 2026: "what thought level is this app using again? Opus? if so, we can move it to sonnet. can you check for me".
- What was checked: `server/worker.js` on main has `MODEL = 'claude-opus-5-5'`, `EFFORT = 'medium'`, `MAX_TOKENS = 4000`. Prices on Anthropic's pricing page (https://platform.claude.com/docs/en/about-claude/pricing, read December 13, 2026): Opus 5.5 at 4 dollars for a million tokens in and 20 out; Sonnet 5.5 at 2 and 10. Both are still the current Opus and Sonnet (https://platform.claude.com/docs/en/models/overview, the same day).
- Claude's recommendation: keep Opus 5.5. Dan's own check on November 3 ("Opus questions are better."), a saving of only about 1.80 dollars for every 100 sets (his measured Romans 16: 4.19 cents on Opus, 2.42 on Sonnet at `high`), and Sonnet wasn't faster (15.0 seconds against 13.6).
- Decision: none yet. Nothing was switched, and Dan went on to the next question without choosing. The November 2 decision (Opus 5.5 for every set) still holds. The steps back to Sonnet are in the comment above `MODEL` in `server/worker.js`.
- Revisit if: Dan asks again, or the free tries for strangers (below) cost more than he likes: Sonnet for guests only would halve their cost.

### December 13, 2026: strangers can try the app: example studies first, then a few free tries (pull request 158)
- Decision: Dan, December 13, 2026: "Yes there needs to be a way for strangers who see the resume to be able to try it out". Asked what a stranger should be able to do with the AI, he chose "Both, examples first (Recommended)": first, 2 or 3 ready-made sets they open in one tap, free and instant; second, in its own pull request, 2 free tries a day on their own passage, capped at 20 a day for all strangers together (about 85 cents if all 20 are used, from his Anthropic credit).
- Why: Claude's review for resume visitors the same day (he had asked what would show "that I put a lot of thought into this app, not just what it does, but how it feels and looks and performs"). Its first problem: a stranger who types a passage and taps "Go deeper with AI" lands on "Sign in" and never sees what the AI writes. The examples show the quality in one tap and still work when a day's free tries are used up or the AI is down; the free tries show it's real.
- Turned down: examples only; free tries only.
- What this does to "invite only" (October 26, 2026, pull request 64): nothing yet. The examples never ask the AI. The second pull request opens the AI to strangers for those few tries; add a "Status" line to the October 26 entry then.
- How the examples work (the first pull request):
  - They're `EXAMPLES` at the top of `app.js`: real sets from the app's own AI, copied word for word after Dan read each one on his phone (he reviews everything before it's shared), with the day it was written. Never written or changed by hand: the list says "shown as it wrote them."
  - "See an example" is a fourth row on the start screen, only on a phone that can't ask the AI (not signed in and no passcode), so the group's phones don't get a longer list. "No invite? See example studies" is a link on the sign-in screen, above the email box: under the box, the phone's keyboard covered it (measured at 360 by 740 with 400 pixels showing).
  - An example opens on the questions screen like a saved study: its questions, "For the leader" open, Save, Share and Copy. The line above says "An example from December 14, 2026." (its own day) and then the same "check it" words as any set the AI writes (October 29, 2026). Nothing is sent to the server, so it costs nothing and works without reception.
  - Coming from the sign-in screen, Back from the list skips the sign-in screen, and opening an example takes the earlier questions screen out of the Back list, so Back never shows the same screen twice.
  - With no examples in the list, the row and the link stay hidden.
- The words (Claude's, shown to Dan in the pull request's screenshots; his to change): "See an example" / "Three studies the AI helper wrote. Open one without signing in."; "Example studies" / "Sets of questions the AI helper wrote. Tap one to open it."; each row, like "5 questions, with a note for the leader."; under the list, "Written by AI, and shown as it wrote them. To get questions for your own passage, sign in: the AI helper is invite only for now."; "No invite? See example studies". On the website's Projects page: "The AI is invite only for now, with example studies anyone can open." and, in "How I built it," "Anyone else can open example studies the AI wrote, gets general questions for a passage of their own, and the reading plan works for everyone."
- Turned down (how it's built): Claude writing the examples itself (they wouldn't be what the app's AI wrote); Dan pasting an API key into Claude's session so it could run the server's own code (a secret to handle, and it wouldn't show whether the live app still answers; his phone does both, and he reads each set as he makes it); examples kept on the server and picked by the owner in the app (more to build, and no examples whenever the server is down); a separate file for the examples (the offline helper and its checks would need it too; the app's other words live in `app.js`); opening an example by itself when a visitor types its passage (hidden, and it would clash with the free tries).
- Checks: app section EX (EX0 checks the real examples' shape and that the server knows each passage; EX1 to EX7 use stand-in examples, so they don't depend on the real words). The Projects page's own check still ends "44 passed, 0 failed".
- Revisit if: Dan wants different passages or more of them (no more than 5: no long lists), or wants the row on the group's phones too.
- Status: the order changed the same day (the next entry): Dan asked for the free tries right away, so they were built first and both went into one pull request. The example studies are in it too, hidden while the list is empty. Three of this entry's words changed with it: under the list, "Written by AI, and shown as it wrote them. You can also get questions for your own passage: 2 free sets a day, no sign-in needed."; the Projects page's two lines (the next entry); and the sign-in screen is no longer reached by typing a passage, so "No invite? See example studies" is seen from the start screen's "Sign in" or from "Have an invite? Sign in."

### December 13, 2026: anyone can try the AI without signing in: 2 free sets a day (pull request 158)
- Decision: Dan, December 13, 2026: "Make sure people can try it out without signing in for the sake of the resume reviewers". A phone that isn't signed in and has no passcode now gets the AI's questions for a passage it types, with no sign-in screen: 2 sets a day for each visitor's internet connection, and 20 a day for all visitors together. The numbers are the ones he chose earlier that day ("2 free tries a day on their own passage, capped at 20 a day for all strangers together").
- Why: his resume. Someone who opens the app from it and taps "Go deeper with AI" landed on "Sign in" and never saw what the AI writes. The example studies (the entry above) wait for three sets from his phone; the free sets don't wait for anything, so Claude built them first.
- What it changes: "invite only" (October 26, 2026, pull request 64) now means signing in, not the AI. Invited people keep their own 20 a day and everyone's 60. And the order "examples first" (the entry above).
- The cost (from his Max plan's 100 dollars a month of API credit; requests stop if it runs out): at most 20 visitors' sets a day, about 84 cents at 4.19 cents a set (his measured Romans 16, November 3), so about 25 dollars in a month if all 20 were used every single day. If every set reached the server's 4,000-token ceiling: about 10 cents a set, 2 dollars a day.
- How it works, the server (`server/worker.js`, "Daily limits"):
  - A request with no sign-in and no passcode is a visitor's. A passcode that was typed is still checked, and a wrong one is still refused and counted; a made-up sign-in key is still "signed-out."
  - Its counts are `guest:<the connection's scrambled code>` (up to `GUEST_LIMIT_EACH`, 2) and `guests` (up to `GUEST_LIMIT_ALL`, 20), apart from `everyone`: visitors can't use up the group's 60, and the group can't use up theirs. Past either one the answer is `guest-limit`, and the AI isn't asked.
  - Everything else is as for anyone: only the app's own address, only a Bible passage of 80 characters or fewer (`looksLikePassage`), and a set is counted even if the AI then fails. Requests sent at the same moment can't get past the 2 or the 20 (the same read, add, check again as November 3's fix).
  - Each answer to a visitor says how many free sets are left today (`freeLeft`): their own, or fewer when all visitors' are nearly used up.
  - What a visitor doesn't get: the Bible text (on hold anyway) and the owner's page.
  - What the server keeps about a visitor: only that day's count under the scrambled code for their connection, the same as for a phone with the passcode (never the address; gone after yesterday). Nothing new.
  - The owner's page says what visitors used today ("Visitors without an invite each get 2 free sets a day, up to 20 for all of them together, counted apart from the numbers above. Today they've used 8 of 20.").
- How it works, the app (`app.js`, "Visitors without an invite"):
  - "Go deeper with AI" and "Write new questions" ask the server whoever is asking. The phone never decides by itself that a visitor's sets are used up: its day and the server's (Pacific time) differ, so someone in Korea would be told "used up" for hours after the count had started over. The server's refusal costs nothing.
  - With an answer: "1 free set of questions left today." or "That was today's last free set of questions. More tomorrow.", right under "Write new questions," the button that uses one.
  - With a refusal: the general questions (or the ones already on screen), "Today's free sets of questions are used up, so these are general questions. More tomorrow.", and under it "Have an invite? Sign in" and, if there are examples, "See example studies." Signing in from there writes the passage's questions.
  - The reading plan: nothing is asked for a visitor until they tap "Questions for this reading" (opening a reading would otherwise spend a free set without a word). The same lines show there.
  - Nothing is written ahead for a visitor (it would double the cost), and nothing about being a visitor is saved on the phone.
  - Before asking, a visitor reads "No sign-in needed to try it: 2 free sets of questions a day." on the start screen (above "Sign in") and "No sign-in needed. You get 2 free sets of questions a day." under "Go deeper with AI." Someone signed in or with the passcode sees neither.
  - If an older copy of the server answers a visitor "wrong-passcode" (the app and the server update a minute or two apart), the app opens the sign-in screen, as before.
- The words (Claude's, in the pull request's screenshots; Dan's to change): the ones above; the sign-in screen's "Signing in is by invite for now. Without one, you still get 2 free sets of questions a day."; on the website's Projects page, "Try it without signing in: 2 free sets of questions a day." and, in "How I built it," "The AI costs money, so signing in is by invite, for my small group. Anyone else gets 2 free sets of questions a day without signing in, with a daily limit for all visitors together, so the cost stays small. After that the app gives general questions, and the reading plan works for everyone."
- Turned down: counting visitors within everyone's 60 (a few strangers could use up the group's day); the visitor's line above the questions (on a phone it pushed the questions further down; first built that way, then moved); the links after the last free set (they show only with a refusal); remembering "used up" on the phone (above); giving a set back when the AI can't answer (the count is what keeps the cost safe); asking by itself when a visitor opens a reading; the Bible text for visitors.
- What to know (told to Dan): one person with a script, or a busy day, can use up all 20, and then a visitor gets general questions until midnight Pacific time; the example studies are what such a visitor can still open, once Dan sends them. The server's "only from the app's own address" check doesn't stop a program that pretends; the limits do. It works only while the Anthropic key works (`PROGRESS.md`, "Waiting on Dan"). `STORE-PLAN.md`'s open items "Who is it for?" and the privacy page matter more now that anyone can reach the AI: not decided here.
- Checks: server section 27 (44 checks: the 2 and the 20, apart from everyone's 60 both ways, what stays closed, an AI problem, 30 requests at once from one visitor and from 30); app section G (the screens, the words, Back, signing in from a refusal, the reading plan, an older server) and Y8; the app's number is compared with the server's (G0). Each of four breaks made on purpose failed its checks: visitors counted with everyone, a typed wrong passcode treated as a visitor, the own limit not checked after adding, the "free sets left" line dropped.
- Revisit if: the cost is more than Dan likes (Sonnet for visitors only would halve it; fewer than 20 a day); he wants more than 2 for a visitor; the 20 are often used up (his page shows the day's number); sign-ups open to anyone.
- Status: two of its lines changed the same day (the next entry): the start screen's line moved from the bottom ("No sign-in needed to try it...", above "Sign in") into a "Demo version" note under the title, and the passage screen's line now starts "Demo version:".

### December 13, 2026: a visitor is told it's the demo version, and what's limited (pull request 158)
- Decision: Dan, December 13, 2026, after seeing the free sets' screenshots: "For the demo version let them know they are using a demo version and what the limitations are". A visitor (not signed in, no passcode) now reads it on the start screen, before asking for anything.
- What a visitor sees: under the title, above the three choices, a soft shaded box like "For the leader": "DEMO VERSION", then "No sign-in needed. You get 2 free sets of AI questions a day. See what's limited" and a +. A tap opens it:
  - "The AI costs money for each set of questions, so the demo has limits:"
  - "After your 2 sets, you get general questions that fit any passage, until tomorrow."
  - "All visitors share one daily limit, so the free sets can run out sooner."
  - "Signing in is by invite for now."
  - "Everything else is open to you: the reading plan, changing and sharing the questions, and saved studies."
- Also: the passage screen's line is now "Demo version: no sign-in needed. You get 2 free sets of questions a day." The bottom of the start screen no longer repeats it for a visitor (just "Sign in"). Someone signed in or with the passcode sees none of it; signing out brings it back.
- Why there, and closed: it's the first screen a resume reviewer sees, and the old line sat below the three choices, a scroll away on a phone. Closed, it's three lines, the main limit is already in them, and the first choice still shows without scrolling; open, it's most of a screen (Dan's rule: short pages on a phone, fold-outs).
- The words are Claude's, in the pull request's screenshots, and Dan's to change. "Demo version" is his. They say only what's true of a visitor today (`SPEC.md`, "Visitors without an invite"): the 2 comes from `FREE_SETS`; the 20 for all visitors isn't written, so the words don't go stale if he changes it; "more tomorrow" is midnight Pacific time. If a limit or what a visitor gets changes, change these words in the same pull request.
- Turned down: open from the start (it pushes the three choices off the first screen); a "Demo" screen before the app (an extra screen and an extra tap for every visitor); a "Demo" line on every screen (the questions screen already says how many free sets are left, right under the button that uses one); listing that nothing is written ahead for a visitor (true, but a visitor can't see it); "demo" on the website's Projects page (he asked about the app; its line already says "Try it without signing in: 2 free sets of questions a day.").
- Checks: app section G1 (the words, where it sits, closed and open, big enough to tap, no sideways scroll), G7 (gone once signed in, back after "Sign out") and G12 (not with the passcode); G0 counts the five places the page writes the number. A break made on purpose (the note shown to everyone) failed G7 and G12.
- Revisit if: Dan wants other words, or wants it open from the start; a limit changes; sign-ups open to anyone (then it isn't a demo).

### December 22, 2026: a reminder for the API key, January 5, 2027 (no pull request)
- Decision: a one-time reminder to swap the Anthropic API key, which expires January 11, 2027. It replaces November 4, 2026's "no scheduled reminder." On Tuesday, January 5, 2027, at 10 a.m. Pacific, a new session gives Dan every step, and a notification goes to his phone.
- Why: Dan chose "Remind me in January" when Claude asked whether to swap the key that day or be reminded. His reason: not recorded. The day and the hour are Claude's picks: six days before the key ends, so there's time to fix a mistake.
- Not decided: how long the next key lasts. Claude recommends "Never": Dan's money is protected by the $100 a month of credits, and each end date is a day the app can stop without anyone noticing. A custom date about a year away works too.
- Turned down for now: swapping the key on December 22, 2026.
- Revisit if: he swaps the key before January 5 (then delete the scheduled task, "Reminder: swap the AI key for Living in the Word").
