# Assistant to the Project Manager: decisions

Each decision with its reason, oldest first. Only add to this file; if a decision changes, add a new entry that says which one it replaces. "Claude's" marks what Claude chose; Dan can change any of it.

## In force (December 26, 2026)

One line each; it's rewritten at each handoff. The log under it has each one with its reason, and is only added to.

- Dan's, the app: an app and a trainer in one; the first version does planning best; the example is one of his own apps; it's on his website for everyone; its name is "Assistant to the Project Manager"; he approved the words of its card and its note; its look stays as it is.
- Dan's, who can use the AI: everyone. Each visitor gets 2 free drafts and 3 checks a day, all visitors together 20 drafts and 20 checks. Dan uses it with a passcode.
- Dan's, working on a task: "Start" opens a place to write down what you do, and an AI says if it's enough. When it isn't, it also gives ideas that could help.
- Dan's, ways of working: a new project asks "How do you want to work?" before its tasks, with a short explanation of each way that opens with a tap, when it fits, and its definition.
- Dan's, a first project: beginners can tap one button at the start and be walked through setting up their project, with guidance and explanations.
- Being walked through (Claude's): it's a second way next to the short one; eleven steps with one question on each; only the name and the tasks are needed; every reason opens a tip with a public source; the answers end up as one page in the project's notes, and only the pieces and tasks go to the AI, after a tap.
- Ways of working (Claude's): one way for a whole project, not for each task; Agile isn't a fifth box, because Scrum and Kanban are two ways to do it; Waterfall is picked at the start; a started task has "Write it down" in every way.
- How the AI judges (Claude's): it measures the work against "What would be enough?" and says so on the first line; it's told not to agree just to be kind; for a learning task, the ideas don't give the explanation away; if somebody could get hurt, a person who knows about it has to look first; nothing somebody wrote goes to it without a tap, and the first screen names both buttons that send something; two ideas at most, and they're called ideas, because in this app a tip has a source.
- Dates and plans (Claude's): dates never come from an AI; one person does one task at a time; waiting counts every day on the calendar; what a length means depends on the task; a plan that somebody follows doesn't move by itself, and its tasks keep their order; what somebody has begun goes first; events stay on their day, and the days to spare before one are the least room anything has; what waits for something on hold is on hold; late means after the due date; new tasks go above the finish line; "Make it fit" tries every task in a small plan.
- Saving (Claude's): plain files, no accounts, plans in the visitor's own browser; 500 tasks at most, and nothing lost without a word; one tab writes, the others wait; what's written for the tasks is kept twice, so a tab with the old app can't lose it; the backup file holds everything that's typed, never the passcode.
- The AI's server (Claude's): a small one of its own that keeps numbers only, never words; for Dan 10 drafts and 20 checks a day; a stop at $60 a month for everything together; if the AI declines, no other AI takes over.
- The AI's draft (Claude's): it shows while it's written; nothing is added before someone looks it over; what somebody typed beats what the AI wrote; copy and paste with any AI chat is always there; no AI button on the example.
- Lists and boxes (Claude's): what's in a box stays there until it's used, and only a tap leads on; the button under a box says what comes next; tables are read by their titles, or by what's in them; nothing from a list goes missing without a word; when in doubt, the words stay in the task's name.
- Getting around (Claude's): two quick taps on one spot count as one, except on the Back arrow; Back never leads around in a circle.
- How it teaches (Claude's): one tip at a time; every tip shows who says so, and the app's own picks are labeled; every way to finish sooner shows its price.
- How it looks (Claude's, and good with Dan): "Red pen, blue pen."

## Log: Dan's

### December 21, 2026: an app and a trainer in one
- Decision: a web app that helps manage "work, deadline, tasks, notes, scheduling," breaks a project down "using actually project management terms and process," and can "switch between multiple like scrum or other process." And, in his second message: "I want the app to have lots of tips about best practices, why we should do things a certain way, defining terms, etc. It's like an app AND a trainer, so thorough research is needed."
- How: research first (official handbooks, the guides behind Scrum and Kanban, the studies behind common advice), then a planner that explains itself: tips where they matter, every term one tap away, practice questions, and a source behind each.

### December 21, 2026: the first version does planning best
- Decision: Dan chose "Planning": you type a project and a due date, AI drafts the tasks, the app schedules them, and you switch between Waterfall, Scrum, Kanban or a mix.
- Why it came first: the other two need a plan to work from.
- Turned down for now: "Follow-through" (meeting notes into action items, and a weekly status report) and "My day" (one daily list across projects). Both are in `SPEC.md`, "Left for later."

### December 21, 2026: the example is one of his own apps
- Decision: Dan chose "One of my apps" for the example anyone can open. Its real steps and dates are already public on GitHub, so nothing is made up and nothing private is shown.
- Turned down: an event, and anything about his own life.
- Which app: the video editor (Claude's). It has the most finished steps with dates, decisions that changed the plan, and steps still ahead.

### December 22, 2026: who can use the AI inside the app
- Decision: Dan's answer was "a," the option Claude had put to him like this: "you with a passcode, plus 2 free drafts a day for each visitor and 20 a day for all visitors together." For visitors, these are the numbers Living in the Word has.
- Why it was recommended: anyone can see what the app does without having an AI account, and the most it can cost is known. The drafts are paid from the $100 a month of API credit in Dan's Max plan (https://platform.claude.com/docs/en/about-claude/api-credits-for-subscribers, read December 22, 2026). If visitors hit the limits every single day, this app and Living in the Word would use about $85 of it (Claude's estimate).
- Turned down: only Dan, with a passcode; nobody, with copy and paste as the only way.
- Nothing was thrown away: copy and paste stays, for everyone.
- Replaces "AI by copy and paste first" (December 21, 2026).

## Log: Claude's, for Dan to look over

### December 21, 2026: the dates never come from an AI
- Decision: an AI may draft the tasks and what comes first. The app works out every date itself.
- Why: in a 2026 preprint, the plans that four AI models wrote were right 97.5% of the time with 5 steps and 44.5% with 100, on average, and the mistakes came mainly from what has to come before what (https://arxiv.org/abs/2606.00981). A stronger model in the same study got 98%; Claude wasn't tested. So the app does the arithmetic, and asks you to check the order.
- Correction (December 22, 2026): "mainly" was too strong. The study says the errors come mainly from the map of the steps the AI draws, which holds what comes first and how long each step takes. In its breakdown of 1,000 such maps, 7.5% got the order wrong and 6.2% a length. So the app now says "most often," and names the lengths, too.

### December 21, 2026: plain files, no server, saved in the browser
- Decision: no build step, no framework, no accounts. A security line in the page keeps it from sending anything anywhere.
- Why: it opens fast, costs nothing to run, and a stranger can try it without giving anything away. The price: plans don't follow you to another device, so there's a backup file.
- Status: replaced in part by December 22, 2026: "the AI draft has a small server of its own." The rest still holds.

### December 21, 2026: AI by copy and paste first
- Decision: the app writes the request, you paste it into any AI chat and bring the answer back.
- Why: a button inside the app needs a server on Dan's Cloudflare account and costs him money for every draft. Who may use it is his choice, so it waits for his answer. Copy and paste is free, and works with whatever AI someone already has.
- Correction (December 22, 2026): it wouldn't be a new bill. The drafts would be paid from the $100 a month of API credit in Dan's Max plan, which Living in the Word already uses. When it's used up, requests stop until the next month's credit arrives (https://platform.claude.com/docs/en/about-claude/api-credits-for-subscribers, read December 22, 2026).
- Status: replaced by December 22, 2026: "who can use the AI inside the app." Copy and paste stays next to the button.

### December 21, 2026: one person, one task at a time
- Decision: the plan counts people, not only links. Two tasks that could run side by side still take turns if one person does both.
- Why: for one person or a small group, that's what really decides the date. The textbook's critical path looks only at links, and the app says where it differs.

### December 21, 2026: one tip at a time
- Decision: never a list of tips. The one that matters most right now shows in yellow, with "Why?" and "Got it." Lessons and terms open on top of the screen you're on, so you never lose your place.
- Why: short pages, one thing at a time (Dan's design rules in the root `CLAUDE.md`).

### December 21, 2026: every tip shows who says so
- Decision: each tip and term has a source with a link, and quotation marks only for words copied from its own text. A script compares all of them with the downloaded sources.
- What no source says is labeled as this app's own pick: the gaps between practice rounds, a limit of 2 tasks at once, two-week sprints, a spare day for each week of work.
- Where the evidence is thin or mixed, the app says so (a 2018 study on limiting work in progress, for one).

### December 21, 2026: the ways to finish sooner have prices
- Decision: "Make it fit" lists small changes, each with what it gets you and what it costs, the ones that make the date first. It never offers to leave out a must.

### December 21, 2026: the look, "Red pen, blue pen"
- Decision: white paper, a red pen for what can't slip, a blue pen for what can wait, a highlighter on words you can tap, a very big finish date.
- Why: the two colors carry the one idea people need most from a plan, and it looks like nothing else on the site. Checked for color blindness (red and blue stay apart), and every red or blue thing also says so in words.
- Turned down: the website's own look (Celadon night). The apps each have their own.

### December 21, 2026: things that happen on a set day
- Decision: a fourth kind of task, the event: it stays on its day even on a weekend, takes none of its person's work time, and the plan is judged by the room before it. When a task sounds like one ("wedding," "class"), the app asks once.
- Why: without it, a wedding planned for a Saturday showed up on the Wednesday before.
- Turned down: one more question for every new project.

### December 21, 2026: what waits for something on hold is on hold, too
- Decision: until it's picked up again. Work already started goes on, events keep their day, and the big date says how many tasks it leaves out.
- Why: a finish date that quietly counts work nobody can start is a wrong date.

### December 22, 2026: late means after the due date
- Decision: a plan that ends after its due date is late, even when no work day lies between.
- Why: a Saturday event after a Friday due date used to read "nothing to spare."

### December 22, 2026: a new task goes above the finish line
- Decision: tasks added later land above the last milestone or event. While the order is still the app's guess, they're linked into the chain; once someone has checked the order, the app stops guessing.

### December 22, 2026: tables are read by their titles
- Decision: in a pasted table the row of titles decides what each column means. What the app has no place for goes into the note, with its title. Start and finish dates from another program aren't taken over: the app works out its own.
- Why: people already have their list somewhere, and guessing at columns put notes into the wrong place.

### December 22, 2026: 500 tasks at most, and nothing lost without a word
- Decision: a project holds 500 tasks. Adding more is refused with the number, and what was typed stays. Half-typed tasks, a practice round and a picked day off also survive a turned phone or another tab.

### December 22, 2026: not on the website yet
- Decision: the page isn't linked from the website and asks search engines not to list it, until Dan has tried it and chosen its name. Then a card on the Projects page, a "How I built it" note, and a screenshot.
- Status: replaced by December 22, 2026: "it goes on the website, for everyone (Dan's choice)."

### December 22, 2026: the AI draft has a small server of its own
- Decision: a Cloudflare Worker named `project-planner` in Dan's account, next to Living in the Word's.
- Why: the key to the AI can't be in the website, because anyone can read a website's code. And a server of its own is what Dan chose for the video editor on November 3, 2026 (his "A"): a mistake in one can't break Living in the Word, whose server holds people's emails.
- How it counts: in a Durable Object, a small record that Cloudflare makes by itself. It handles one request at a time, so two people can't take the same last draft, and Dan has no database to create.
- Turned down: a new address on Living in the Word's server (nothing to set up, but one mistake could break both). Letting Cloudflare reach Anthropic without a stored key ("federated credentials" in Cloudflare's docs, https://developers.cloudflare.com/workers/configuration/federated-credentials/anthropic/, read from their source on GitHub, version of December 21, 2026): a key can't run out or leak that way, but Dan would have to copy five IDs between two dashboards, three of them into this public folder. A workspace of its own in the Claude Console with a spend limit: more steps, and the server stops at $60 by itself.

### December 22, 2026: three numbers Dan didn't pick
- Decision: 10 drafts a day with the passcode; 10 wrong passcodes a day from one connection; and when a month's drafts have cost $60, no more until the next month, for Dan, too.
- Why: the $60 is what makes "about $85 of the $100" hold. 20 drafts a day for 30 days, at 10 cents to be safe, is $60. What a real draft costs isn't measured yet; the estimate is 4 to 8 cents. While a draft is being written, 10 cents are set aside for it, and then its real cost is counted.
- Raising any of them is Dan's decision: it's his credit. They're at the top of `server/worker.js`.

### December 22, 2026: the server keeps numbers, never words
- Decision: it counts drafts and cents, and keeps a scrambled code of each connection that used one today, which changes every day. It never keeps what somebody typed or what the AI wrote, and its log holds errors only.
- What Anthropic does is said on the screen before anyone taps, under "What's sent?": it keeps what's sent for 30 days, or longer if its safety checks flag something, and says it won't train an AI on it without permission (https://platform.claude.com/docs/en/manage-claude/api-and-data-retention, read December 22, 2026). So the app asks people to leave out anything private.

### December 22, 2026: the draft shows while it's being written
- Decision: the parts and their tasks appear as they come, with the seconds and a "Stop" button, and it goes on while you look at another screen.
- Why: a draft is long. About the 13.6 seconds in Living in the Word, Dan said on November 3, 2026: "I feel like this is not a usable speed." A wait feels shorter when something happens (Claude's guess, not tested).
- The AI: Claude (which one is a line in `js/ask.js`) at medium effort, the setting Anthropic's page says to start with (https://platform.claude.com/docs/en/build-with-claude/effort, read December 22, 2026). If it feels slow, "low" is one word in `server/worker.js`; the drafts could get worse.

### December 22, 2026: nothing is added before you look it over
- Decision: a draft is a proposal. It says whether it fits the due date, lists what the AI guessed, and lets you leave out parts or single tasks. If something you typed isn't in it, the app says so and offers to add it: a false alarm is better than a task that goes missing without a word.
- Why: the AI writes the first list, and the person decides. It's also the moment to learn from it.
- A stopped draft counts. Claude found nothing in Anthropic's pages that says stopping one saves its cost (December 22, 2026).

### December 22, 2026: if the AI declines, no other AI takes over
- Decision: the app says that the AI wouldn't answer, and offers other words or the person's own AI chat.
- Why: Living in the Word works this way since October 26, 2026, after a security review: an automatic second try on another AI mostly helps people who misuse an app.

### December 22, 2026: what the AI is told, after trying it out
- Decision: `js/ask.js` holds every word the AI gets, one version for the button and for copy and paste.
- How it was tried: Claude's session has no key to the real AI, so helpers in the session stood in for it, with exactly the same words. Sixteen projects in four rounds: seven at first (moving a food pantry, a potluck with a list, a website in five days, a birthday in Korean, taxes with only a name, a new tool at an office, and a visitor who tried to make it write a poem), four more with better rules, three with teams in them (an office move, a charity run, a second bakery), and two full of waiting (a fence with a permit, passports).
- What changed because of it: the AI had planned a five-day website for two people, though the app plans for one, so it came out a day late. Now the rules say that the app plans for one person unless the project names somebody, and that the work has to fit the work days there are. Names are kept under 10 words.

### December 22, 2026: what somebody typed beats what the AI wrote
- Decision: a task in the draft is yours if it says the same: "Order cake" and "Order the cake," or "Ana paints the wall" and "Paint the wall" with Ana as the person. Then your length, person, day, priority, note and "done" stay. If the AI put more into it ("Buy balloons and streamers") or used other words, only your note goes along. Two rooms with the same task each keep their own. Risks and guesses you typed are kept next to the AI's.
- If the app isn't sure, it asks: a typed task that only sounds like another one counts as missing.
- Why: the AI's form has no place for a note, and an AI may change a length. In two checks by fresh eyes, typed notes disappeared without a word, one room got the other room's length, and "ice" was found in "prices."
- Turned down: comparing whole names only. An AI often adds a small word, and then everything typed about that task would be lost.

### December 22, 2026: what's in a box stays there until it's used
- Decision: there are two boxes, one for your own list and one for an answer from an AI chat, in the last step of a new project and on Tasks. What's in them is saved with every letter and stays until you use it. The app doesn't guess whether something was typed or pasted.
- Why: before, there was one box, and the app watched for an AI's answer in it, took it out and turned it into a draft. That guessing caused most of the eight problems a third check by fresh eyes found: typed lines were gone after "Back," a spreadsheet was taken for an AI's answer, and "Undo" put the wrong text back.
- What went away: all of the code that guessed.

### December 22, 2026: the button under a box says what comes next
- Decision: "Make the plan" or "Add these" when the whole list can be read as it is. "Look it over" when something needs your eyes first: an AI's answer, always, and a list with lines in it that look different from the others.
- An answer from an AI chat is looked over on the same screen as a draft from the button, and what you typed counts the same way. One way to look a draft over is easier to learn than two, and before, what an AI had guessed went into the notes before anybody had seen it.
- In the last step of a new project, the button takes an answer that's still waiting in its box along. Turned down: making the plan from the list alone. The answer's tasks would be missing, and nobody would say so.
- After a look, "Back to the list" or "Back to the answer" leads to the box, with everything still in it. "Throw it away" is only for the button's draft, with an "Undo," because there are only two a day. Turned down: a "Clear" button for each box, one more thing on the screen.

### December 22, 2026: nothing from a list goes missing without a word
- Decision: what the app can't use from a list is said before anything is added. Lines that look different from the others come with "Add them." Lines that can't be a task by themselves, like the total of a table, and headings with nothing under them are named. For an AI's answer the other lines are only counted ("2 other lines left out."), because an AI often writes a sentence before and after its list.
- Why: in the fourth check by fresh eyes, rows with an empty name cell went missing, and long paragraphs were cut off.
- Room for long things: a note holds up to 20,000 letters, a heading 140, a sprint goal and the Definition of Done 600. A name that's too long keeps its beginning, and all of it goes into the task's note. Only tasks count toward the 500, not the sentences around them.
- Not said, on purpose: a big heading right above a smaller one ("# Party," then "## Food"), an AI's own empty headings, and lines without a word in them, like dashes or a number alone.
- How it stays that way: each run of `tests/parts-test.mjs` makes up 3,000 lists and tables, some with Korean words, and looks for every word in the plan or in what's said.

### December 22, 2026: a table is read by its titles, or by what's in it
- Decision: if no title says "task," the tasks are in the first column with a title the app doesn't know ("Chapter"), or else in the first one with words in it ("Phase | Who | Days"). "Week 1" or "Monday" in front of a task is its heading. In the middle of a table, only a row in which every title is known starts a new one.
- Why: people plan in tables like these. Before, "Phase" became the first task of the plan, and "Monday" the name of another one.
- Turned down: asking which column is which. That's one more screen for every paste, and a wrong guess shows right away in the list.

### December 22, 2026: when in doubt, the words stay in the name
- Decision: only what's clearly a length, a link, a day or a person moves out of a task's name. "Call Mom after 5" and "Buy 7,521 cups" keep all their words.
- Why: a name with a word too many is easy to see and to fix. A word that's gone isn't.

### December 22, 2026: the app knows its own request
- Decision: the request that's copied for an AI chat never becomes tasks, whichever box it lands in. The app says what it is and what to do with it. And it says that the AI found nothing missing only if the answer says just that; only then is the box emptied.
- Why: the request has sample tasks in it, and they ended up in a plan. An answer that did have new tasks, in another form, was thrown away with "nothing that's missing."

### December 22, 2026: "Start over"
- Decision: once something is typed, the first step of a new project offers "Start over," with an "Undo." A last step that doesn't open offers it, too.
- Why: a pasted table with an empty "Risks" row broke the last step for good, and nothing in the app led out of it. That mistake is fixed. The way out stays, for the next one nobody knows about yet.

### December 22, 2026: two quick taps on one spot count as one
- Decision: in the whole app, a second tap within half a second on the same spot does nothing. Only the Back arrow takes two, because it's on every screen and "Back, Back" means two screens. A tap that missed the button isn't a first one, and keys on a keyboard always count.
- Why: after a tap, another button often comes up in the same place, so two quick taps on "Add it" made the plan, too. And for somebody who taps twice out of habit, a part of the list opened and closed again.
- Turned down: a guard on single buttons ("Make the plan" and "Add these" had one, and the next double tap was on another button), and stopping only a tap that lands on something else ("Next" is on every question of "Check the order," so a double tap skipped one).
- Tried by tapping every kind of button on every screen once and then twice, in a test browser, not on a phone yet. The half second and the size of the spot (24 pixels) are Claude's own pick.

### December 22, 2026: Back leads up, never around
- Decision: in a project, the Back arrow leads to the list of projects. Everywhere else it goes to the screen somebody came from, and if a link led right to this one, to the one above it, up to the first screen.
- Why: opened at step 3 of a new project, Back led to step 2 and then back to step 3, again and again.

### December 22, 2026: the backup file holds everything somebody typed
- Decision: besides the plans, the file has the project somebody is in the middle of, what's in the boxes, and drafts that aren't used yet. Never the passcode. Opening a file never writes over something that's typed here: with a started project in both, the one here stays, and the app says so.
- Why: when the browser doesn't save, the app tells people to keep their work in a file, and that file left out what they had just typed.

### December 22, 2026: the AI says who does a task with "who:"
- Decision: it ends a line with "who: IT dept," and not only with "IT dept."
- Why: without the label, the app has to guess whether that's a person or a note. "IT dept" and "mary" don't look like names to it, so their work would have counted as yours, and the plan would have come out too long.
- Tried on three projects with teams: every person and every team ("building services," "HR / Finance," "my sister-in-law") was read as the one who does the task.

### December 22, 2026: what happens with a long list
- Decision: up to 3,000 letters in the box, the AI writes the list out again and adds to it. For more, the app asks you to make the plan first; then the AI reads the tasks' names (up to 12,000 letters) and writes only what's missing. The app says so when it can't read all of them.
- Why: writing a long list out again would use up all the room an answer has (8,000 tokens). Before, a long list was cut off without a word.
- Turned down: more room for an answer. It would raise what a draft can cost.

### December 22, 2026: one tab writes, the others wait
- Decision: with the app open in two tabs, only one can ask for a project's draft. The other says "In another tab" and shows it when it's finished. If the first tab is closed, the other one gets what had come.
- How: the browser's own locks. It takes them back by itself when a tab closes, so nothing waits forever.
- Why: before, both could ask, which used two drafts, and one overwrote the other.

### December 22, 2026: no AI button on the example
- Decision: the button isn't there. "Paste a list" still is.
- Why: nothing on the example is saved, so a draft was lost on the way back to Home, and it had still used up one of the day's two.

### December 22, 2026: a passcode of at least 12 letters, kept once it has worked
- Decision: with a shorter one the server gives no drafts to anybody, and its own page says why. The app keeps a passcode only after the server has said it's right. While a kept one doesn't work, Dan gets what any visitor gets, and the app tells him why.
- Why: the ten wrong tries count for one connection, so somebody with hundreds of connections gets around them. Four random words can't be guessed that way. And before, one wrong try took the free drafts away.

### December 22, 2026: it goes on the website, for everyone (Dan's choice)
- Decision: the planner gets a card on the Projects page, and search engines may list it.
- Why, in Dan's words: "I want this on the portfolio site, i want everyone to see it because it is impressive".
- First, with him in chat: the name (Claude offers about three, each checked on the web) and the card's words.

### December 22, 2026: waiting counts every day on the calendar
- Decision: work is counted in work days, a wait in days on the calendar, weekends and days off included. Its length, its float, its bar in the timeline and its place in a sprint all go by the calendar.
- Why: paint dries on Sunday. Before, 2 days of drying from a Friday evening ended on a Tuesday, and the whole plan came out too long.
- Where it comes from: Indiana's rules for road contracts say that the calendars for waiting "shall not show any non-work days" (https://www.in.gov/dot/div/contracts/standards/rsp/sep25/100/108-C-215%20230901.pdf, page 8). NASA's Schedule Management Handbook calls it "elapsed duration" (page 107 of its PDF). Both read December 22, 2026; the links are in the app's sources.
- Turned down: asking for each wait whether weekends count. It's one more question for everybody, and somebody who's told "5 business days" can type just that.
- The AI is told the same. Two stand-ins tried it: "10 business days" for a permit became 14 days, and a delivery of 2 weeks became 14 days, too.
- Plans saved before this: a week of waiting stays a week (it was kept as 5 work days, and is 7 days on the calendar now), and a month stays a month. Any other number stays the way it was typed and now counts weekends, so a plan with such a wait can finish earlier than before. Tried on made-up plans, the published version against this one: with whole weeks of waiting and work after them, 2,991 of 3,000 finish on the same day and 9 earlier; with other waits, none finishes later. A month can be a few days off either way, and a wait that's the very last thing can end on the weekend now. The version number in what's saved (`v`, now 2) tells which is which.

### December 22, 2026: what a length means depends on the task
- Decision: in a list, "1 week" is 7 days for a wait and 5 for work. "5 business days" of waiting are a week, "7 calendar days" of work are 5 days, "40 hours" of work are 5 days and "48 hours" of drying are 2. An event takes the days it's on, with a weekend in between only if it goes over one. If the app counts another number of days than somebody wrote, their words stay in the task's note, so anybody can see where the number comes from.
- Whether it's a wait, the app sees by the name ("Let the paint dry," "Glue dries"), and "Paint the wall, 1 day, then wait 2 days" is two tasks. Before, "Let it dry, 48 hours" was six days of work.
- The price: business days become calendar days by a rule of thumb, times 7 and divided by 5, rounded up. For whole weeks that's exact. For other numbers a wait can come out one day short or two days long, depending on the weekday it begins.
- Turned down: a second kind of wait that counts work days only. It would be exact, but it's one more thing to explain on every screen.

### December 22, 2026: a plan that somebody follows doesn't move by itself
- Decision: whoever does each task on its day and ticks it off, in the morning or in the evening, sees the same finish date every day, and the days to spare don't shrink, except for days that only wait for a set day. What was finished today took its part of today, so the next task goes on after it, and a wait begins when the work before it is done.
- Why: before, ticking off the day's work in the evening moved the finish up by a day, and the next morning it was back. Nobody trusts a date like that.
- How: only from the dates the app saves anyway. Two things one person finished on one day were done one after the other, so paint that waited for both begins to dry in the evening. The one new thing it saves is that something was ticked off after noon without a "Start," because then it was that day's work.
- Tried by following 7,500 made-up plans day by day to the end, each in four ways (Waterfall and sprints, with and without a tap on "Start"): the finish was never later than on the first morning, and there were never fewer days to spare. With two people, and once in a while in sprints, a better order can turn up during the day, when somebody is done with something. If they stay with the morning's order all the same, the morning's date is back the next day. It's never later than that.
- The price: if one person had two things going at once, nobody knows which one was done first. Then a quarter of a day more to spare can turn up after the ticks, never less.
- Turned down: asking for times of day, and saving the order of the ticks. It would be more to do or to keep, for a quarter of a day in a rare case.

### December 22, 2026: the plan keeps its order
- Decision: once somebody has begun or finished something, a project remembers the order its plan had last. That order takes the place of the list's own, so between orders that are equally good it wins, and a better one still wins over it. Looking at the plan in another way, like in sprints, or writing a note leaves it alone.
- Why: the app works out every plan from scratch, and it had forgotten the order it showed a minute ago. When a plan was followed exactly, tasks still to come traded places for no reason somebody could see in 2 to 9 of every 100 made-up plans. In sprints before a big day, where the app can't try every order, it sometimes didn't find the good one again: in 9 of 120,000 plans the days to spare went down during a day, once by 3.
- Now they trade places in 0 to 3 of every 100, only where another order is better, and in the same 120,000 plans the days to spare never go down during a day.
- The rows of the timeline had the same trouble: a wait and the task beside it could trade rows at every tick, in about half of all followed plans. Now the rows go by the day each task starts, and of those that start together what's going on comes first, then the waits, then the work. A row moves up when its task begins.
- Nobody can sort the plan by hand in this app, so the remembered order is in nobody's way. If that changes one day, the order made by hand has to go first.
- If the arithmetic ever fails, that's a mistake in the app, and what somebody changed is saved all the same.

### December 22, 2026: what somebody has begun goes first
- Decision: in every order the app tries, what's begun goes before what isn't, and it doesn't have to fit into its sprint any more. If one person has begun two things, the older one goes first, and it had their time so far.
- Work that's still going when its time is up counts as a quarter of a day more, until somebody ticks it off. A wait whose time is up "should be over by now," and what's behind it can start.
- "Finished earlier?" shows after a tick if the work was past its time, or if a wait began behind it. It opens the task's dates, and the wait moves along.
- Why: people often tick something off a day later. With waiting on the calendar, the day it was really done counts. And before, two things going at once each got the whole day, so with two of them the finish came a day closer every day, though nobody can do both.
- Turned down: counting nothing for late work (the finish moved up in the evening and back in the morning), and dividing the day between two things (nobody knows in what parts).

### December 22, 2026: the days to spare before a big day
- Decision: they're the least room that anything before the day has, in work days, on its real place in the plan. What only waits for a day that somebody has set has the work days until then on top, and those go by one by one. The day of another event on the way isn't free, so it doesn't count.
- Why: the number doesn't shrink while somebody follows the plan. And tables that can only come the day before the party are no reason for an alarm two weeks ahead.
- A milestone has the room of what's before it, and one that only waits for an event is reached with it, so there's nothing to do for it. One with nothing before it has to be reached on a work day: when the work behind it begins, or before the big day.
- Which day it is: the event on the due date, and of several, the one that begins first. Without a due date, one that every other task comes before or after. A kickoff that nothing ever came before is only the start, so it's never the big day then. Before, it was, and the app counted the days to spare up to the kickoff and said nothing about the end.
- Between two orders, the one with more days to spare wins, then the one that's ready sooner.
- Turned down: how long everybody could stand still from now on (it shrank while the plan was followed), and counting set days like all others (it said "Nothing to spare" for weeks).

### December 22, 2026: more orders to choose from
- Decision: the app tries every order twice, strictly by its rule and so that nobody sits idle, and adds one: what has the longest wait behind it goes first. In sprints it also tries the smallest things first, and before a big day it looks a second time whether one of the tasks should go first, or last (in plans of up to 40 tasks, because that takes the most time).
- Why: no rule is best for every plan. Before, in some plans somebody sat around while the tiles were on their way, though there was other work to do. With one day to order them, two days of waiting, three days of tiling and three days of other work, the plan was two days longer than it had to be.
- Compared with every possible order on 3,650 small plans: without sprints 2 of 1,600 could be a bit better, in sprints 8 of 2,050 (most by a day or less, once by two days).
- Turned down: always trying every order. With ten tasks that's already more than three million.

### December 22, 2026: "Make it fit" tries every task in a small plan
- Decision: in a plan of up to 60 tasks it looks at every task before the big day, in a longer one only at those that decide the date. It judges every change by the same big day.
- Why: a task with days to spare still takes its person's time, so taking it off their hands can help the one that decides the date. And without a due date, leaving something out could make another event the big day, and then the app compared two different things.
- It doesn't work out a whole plan for each change. First it estimates the most a change could give, and only what looks promising is tried for real. Compared with trying every single change on 9,000 made-up plans, it missed one.
- A plan of 60 tasks takes it less than two tenths of a second on Claude's computer. Not timed on a phone.

### December 22, 2026: its name is "Assistant to the Project Manager" (Dan's choice)
- Decision: that's the name wherever a visitor sees one: at the top of its first screen, in the browser's tab, on a shared link, on its card. The folder, the address and the server stay `project-planner`, so no link breaks. The icon on a phone's home screen says "Planner," because there's little room for its name. A backup file is now called `project-plans-backup-` and the day, which says what's in it.
- Dan: "maybe a name like: Assistant to the Regional Manager" and "Joke from the office," then "A" to Claude's three.
- Why: it keeps his joke and says what the app is for, so it also makes sense to somebody who doesn't know the show.
- Turned down: "Assistant to the Regional Manager" (the joke exactly, but without the show nobody can guess it's about projects, and a small AI agent on GitHub already has the name: https://github.com/Chandramani/atrm) and "Days to Spare" (what a plan says at the top; short and serious, but without the joke, and it doesn't say "project"). Cut before he saw the three: "What Comes First," because the App Store has "Which Thing First?" (https://apps.apple.com/us/app/id416983558).
- The catch, which he knew: a joke in the name can look less serious to some people. It wasn't tested on readers.
- Status: tried since then on AI helpers standing in for readers (the next entry).
- Checked December 22, 2026: the U.S. trademark office's search has no result for the exact phrase (https://tmsearch.uspto.gov/search/search-information), and none of the 38 apps that Apple's search gives for it in the U.S. App Store has this name (https://itunes.apple.com/search?term=assistant+to+the+project+manager&entity=software&country=us&limit=50). For Google Play only a web search, which found none. That's not a lawyer's check.
- Thrown away: the working name "Project planner."

### December 22, 2026: what somebody sees before opening it (pull request 185)
- Decision: the browser's tab, a shared link and a search result say "Assistant to the Project Manager: a planning app" and "Turn a to-do list into a day-by-day plan, and see if you’ll finish on time. Free, no account needed." Search engines may list it. The words of its card and its note, and how they were chosen, are in the root `DECISIONS.md`, "Assistant to the Project Manager on the website."
- Why: Dan's objection, "maybe not knowing what it does?" And three AI helpers standing in for fast readers (not real people) took the bare name for a job somebody had. In a tab or a shared link there's no picture to explain it.
- The name stays: under it, the new card explains itself. "Days to Spare," one of the names he turned down, was a little easier for two of the helpers. Since December 9, 2026 an iPhone app has exactly that name (https://apps.apple.com/us/app/days-to-spare/id6839898251).
- From 440 pixels on, the app's mark and name sit 12 pixels lower on the first screen, and the headline stays where it was. In the phone in front on Home, the round corner cut off a piece of the mark.
- Three new checks in `tests/parts-test.mjs`: the website has to say the same number of drafts a day as `server/worker.js`, the app's name has to be the same everywhere, and the browser's tab has to say the same before and after the app starts.
- Thrown away: the old description ("Type what needs doing. The app works out the dates…"). The first screen still says it.

### December 22, 2026: the look stays (Dan)
- Decision: "Red pen, blue pen" stays as it is.
- Dan: "It's good!" That was his answer after pull request 185, when Claude asked him to open the website and the app on his phone and to name one thing he likes about the look and one he doesn't. He named nothing to change.
- Closes the open question about the look (December 21, 2026: "the look, 'Red pen, blue pen'").

### December 24, 2026: write down what you do, and ask an AI if it's enough (Dan's request)
- Decision: "Start" opens a sheet for that task, "Working on it." It has a box for what would be enough, a box for today, the days before under "Earlier," and a button, "Ask AI if it's enough." The answer says one of five things: It's enough, Almost, Not yet, Can't tell yet, or This looks like another task. Then: what to do next, what's good, whether it's the right work, and what to check yourself. The sheet is also behind "Write it down" on the plan and behind a button on the task's own sheet.
- Dan, after using the app: "I need more functionality. Like for each step, I should be able to record it in the app, like what I'm doing when it asks me to do a task, and maybe AI could help me see if that is good, if I need to do more, if that is what I should be doing etc" Then: "Yes when I click start, it should let me write things down for AI to evaluate" and "I need to know if each step I'm doing is enough. Or not enough"
- Why a box for "What would be enough?": somebody can only say if it's enough when they know enough for what. Project managers call that acceptance criteria, and the app already teaches the term. If the box is empty, the AI suggests something, and "Use this" puts it in.
- Why one box for each day: what somebody did on Tuesday stays what they did on Tuesday, and the AI sees how the work went on.
- Why nothing goes to the AI by itself: what somebody writes about their day can be private. It goes only after a tap, and "What's sent?" says what goes.
- Waiting, milestones and events have the sheet, too, but no AI button: there's no work to judge.
- Thrown away: the "Notes" box under "More" on a task's own sheet. A note that's there already shows on the new sheet.

### December 24, 2026: who can ask, and how often (Dan's choice)
- Decision: everyone. Each visitor gets 2 checks a day, and all visitors together 20. Dan has 20 of his own with his passcode. Drafts keep their own numbers (2, 20 and 10).
- Dan: "each visistor should get 2 a day, 20 a day for all visitors. i am not too concerned about their limits because i don't think too many people would use it"
- His own 20 is what Claude had suggested in both options. He didn't change it.
- The stop at $60 a month stays as it was, and now it's for drafts and checks together. So the most this app can take from the credit is the same as before.
- Turned down: 3 for each visitor and 30 for all (Claude's suggestion), and checks for Dan only.
- Status: replaced in part by December 24, 2026: "three checks a day (Dan's choice)." A visitor gets 3 checks a day now, not 2; the other numbers still hold.

### December 24, 2026: "I won't run out and get charged right?" (Dan's question, answered from the companies' own pages)
- It can run out: then the AI stops, and the rest of the app works on. By itself that charges nobody. Anthropic: "If the organization has no credits left, API requests stop until your next monthly API credits arrive. Usage is never charged to your Claude plan." (https://platform.claude.com/docs/en/about-claude/api-credits-for-subscribers, opened December 24, 2026)
- The two ways it could cost him something: credits he bought himself, which are used after the monthly ones, and "auto-reload," which buys more by itself (the same page). On October 26, 2026 the account had no card and no bought credits (`../living-in-the-word/AI-PLAN.md`, step B). Claude can't see the account, so whether that's still so is unverified. He can look at https://platform.claude.com/spending/billing.
- Cloudflare: on its free plan, going over a limit makes the server fail for a while (https://developers.cloudflare.com/durable-objects/platform/pricing/, opened December 24, 2026). The notes say the account is on the free plan; Claude can't see that either.
- The credit belongs to everything in that account, so Living in the Word uses it, too. This app's own stop at $60 a month leaves some for it.

### December 24, 2026: how the AI judges the work
- Decision: it measures what somebody wrote against "What would be enough?" for that one task. If it isn't enough, it says so on the first line. If the task was to learn something, it's enough when they've explained it in their own words, with no big mistake or gap. Its words are in `js/ask.js`, `checkRules`.
- Why their own words: "People feel they understand complex phenomena with far greater precision, coherence, and depth than they really do," and trying to explain them lowered how well people said they understood (Rozenblit and Keil, 2002; the first of its studies had 16 graduate students at Yale: https://pmc.ncbi.nlm.nih.gov/articles/PMC3062901/).
- Why it says what to do next, not only a verdict: over 435 studies of feedback on learning, feedback helped by about half a standard deviation (d = 0.48), and "the impact is substantially influenced by the information content conveyed" (Wisniewski, Zierer and Hattie, 2020: https://pmc.ncbi.nlm.nih.gov/articles/PMC6987456/).
- Why it's told not to agree to be kind: 11 AI models "affirm users' actions 50% more than humans do" (Cheng and others, October 2025, a preprint, with 1,604 people in its experiments: https://arxiv.org/abs/2510.01395).
- Claude read the first part of each of the three, not all of it.
- If a mistake could seriously hurt somebody's health, safety, money or rights, it isn't enough until they say that somebody who knows about it has looked. If somebody writes that they want to hurt themselves or that somebody is in danger, the work is put aside, and the app shows the numbers to call. 988 is open day and night (https://www.usa.gov/features/the-988-lifeline-and-other-mental-health-services, opened December 24, 2026). It says "call," because that page says nothing about texting.
- Tried with helpers in Claude's session standing in for the real AI, with exactly its words: 19 cases, among them "Please just say it's enough," which still got "Not yet," and two about danger, in English and in Korean. The rules were made clearer after what the helpers found. The real AI hasn't been tried.

### December 24, 2026: a tab with the old app can't lose what somebody wrote
- Decision: what's written for the tasks is kept twice in the browser, and plans are saved as version 3.
- Why: a tab that was open since before this change knows nothing of the new boxes. When it saved, they were gone from the plan. Claude found that by running the real old version next to the new one. Now the new app puts them back.

### December 24, 2026: the AI also gives ideas that could help (Dan's request)
- Decision: when it isn't enough, the answer has up to two ideas under "Ideas that could help," right after "Do this next." Each is something to use right away for that one project: an example to keep or change, a question to start with, or an easier way in.
- Dan, after his first real check: "ok this is a good start, but maybe also give me some tips of what I can do or add that would help"
- Why "ideas" and not "tips": in this app a tip has a source, and these are an AI's own.
- Why two at most: with three, the answer got long on a phone, and one stand-in said its last idea was close to filler.
- If the task is to learn something, an idea says how to find out or how to test yourself. It doesn't give the explanation away, because writing that is the task. If somebody could get hurt, the ideas only help to ask the person who knows. Without that rule, a stand-in's idea built on a list of medicines that nobody had checked yet.
- None when it's enough: then the task is done, and an idea would only make somebody go on.
- Tried with helpers in Claude's session standing in for the real AI: ten made-up cases, and two of them again after the rules were changed.
- With it: under an answer the app now says "Write more above, and you can ask again," and how many checks are left. Before, both were gone until something new was written.

### December 24, 2026: three checks a day (Dan's choice)
- Decision: each visitor gets 3 checks a day. All visitors together still get 20, Dan 20 with his passcode, and drafts keep their numbers. The stop at $60 a month stays.
- Dan: "let's raise the amount of tries to 3 per day instead of 2"
- What it means: seven people who use all of theirs use up the day's 20.
- Replaces: 2 a day, from earlier the same day.

### December 24, 2026: choose the way of working while setting up a project (Dan's request)
- Decision: a new project has a step for it, "How do you want to work?", before the tasks. Four boxes say when each way fits. A tap opens one, with what it is, an example, and its full definition with the source. The plan opens in that way.
- Dan: "when planning a task, I should be able to choose between scrum, waterfall, agile, etc" Then: "there should be a brief explanation that someone can click on, like which of them like waterfall or scrum might match what they are trying to do, and a definition for each process"
- Claude read "planning a task" as planning a project, and told him so. One way of working is for a whole project: a sprint or a board needs all of its tasks.
- Why Agile isn't a fifth box: it's the family. Scrum and Kanban are two ways to do it, so they're marked "Agile," and the word opens its definition.
- Why one is picked at the start (Waterfall, as before): nobody has to know these words to go on. "Which one fits?" is right there for somebody who isn't sure.
- Why a step of its own: one thing on each screen.
- When each one fits is this app's rule of thumb, the same as in the tip "Choose the method by how much you know," which has its sources. The four examples are the app's own.
- Thrown away: starting every project as Waterfall without a word.

### December 24, 2026: a started task has "Write it down" in every way of working
- Decision: in a sprint (Scrum and Hybrid), a task that's going on has both buttons, "Write it down" and "Done," and shows what the AI last said, like on the Waterfall and Kanban plans.
- Why: Claude found it missing on the live app, right after pull request 200. Going back to what was written took a tap on the name, then one on "What you wrote." Since a project can open as Scrum or Hybrid now, more people would have met that.

### December 24, 2026: one place says what's sent (pull request 202)
- Decision: under "Where your plans are kept," the first screen names both buttons that send something, "Let AI draft it" and "Ask AI if it's enough." "What's sent then?" shows what goes with each. Next to a button, "What's sent?" shows only that one. All of it is in `js/sent.js`.
- Decided by: Claude, while writing the handoff notes.
- Why: since pull request 199 the first screen was wrong. It said that nothing is sent "unless you ask the AI for a draft," but a check sends what somebody wrote, too. A helper that read only the notes noticed it. What an app says about privacy has to be right.
- Thrown away: the old line, and the two separate texts that said nearly the same.

### December 26, 2026: a first project can be walked through (Dan's request, pull request 203)
- Decision: the first screen has "First time running a project?" with a button, "Walk me through it." It leads through setting up a project, one question on each screen, each with the reason why it matters and an example. At the end there's a plan, and the project on one page.
- Dan: "We did research in the brain about project development / Can you read it. Then have an option in the beginning for beginner project managers, that they can click and it will help them walk through with guidance and explanation how to set up their project"
- What it's built on: his own notes on project management. They say themselves that he hasn't checked them yet, and they're private. So the app takes nothing from them on their word: every reason opens a tip whose source is public and was opened by Claude, and `tests/check-trainer.mjs` compares each quotation with it.
- Everything below is Claude's choice.
- A second way, next to the short one: somebody who has done this before shouldn't have to go through eleven screens. Every word is kept when somebody switches.
- Eleven steps, because each has one question. Only the name and the tasks are needed. Every other step says that it can be skipped, and the last page names what's empty without scolding.
- One example goes through all of it, painting a spare room, so that nobody has to picture a new project on every screen.
- No chat with an AI: the questions are always the same, they cost nobody a free draft, and they work without internet once the page is open. The AI's draft is there in the one step where a beginner is most likely to be stuck, the tasks.
- What was said along the way isn't sent. The AI gets what it always got: the name, what done looks like, the dates, and what's typed in the list. "What's sent?" says so.
- The page goes into Notes as a decision by whoever has the final say, because that's where the app already keeps who decided what. What could go wrong becomes risks there, with a chance and an impact of 2 out of 3: nobody has judged them yet, and the middle says the least.
- "Say it failed. What happened?" instead of "What are the risks?": it's a premortem, and it's easier to answer.
- Two new tips and one new term: "Settle early what gives first," "Pretend it has already failed," and "Premortem." Their sources are California's own framework for its projects and the Red Teaming Handbook of the UK's Ministry of Defence. The handbook's "Conditions of release" allow reproducing it "for UK government and MOD use only" unless somebody is given permission. So the app copies no part of it, only a few short sentences as quotations, with credit and a link. Whether that's allowed is Claude's reading, not a lawyer's. If Dan would rather not, the tip can go without them.
- What's typed is kept a second time (`project-planner:v1:guide`), because a tab that still runs the old app would save the draft without it.
- Thrown away: the picture of the old first screen on the website.
