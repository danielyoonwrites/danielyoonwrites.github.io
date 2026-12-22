# Project planner: decisions

Each decision with its reason, oldest first. Only add to this file; if a decision changes, add a new entry that says which one it replaces. "Claude's" marks what Claude chose; Dan can change any of it.

## In force (December 22, 2026)

One line each; it's rewritten at each handoff. The log under it has each one with its reason, and is only added to.

- Dan's: an app and a trainer in one; the first version does planning best; the example is one of his own apps.
- How it works (Claude's): dates never come from an AI; AI by copy and paste until Dan decides who may use a button; plain files, no server, saved in the browser; one person does one task at a time; events stay on their day; what waits for something on hold is on hold; late means after the due date; new tasks go above the finish line; tables are read by their titles; 500 tasks at most, and nothing lost without a word.
- How it teaches (Claude's): one tip at a time; every tip shows who says so, and the app's own picks are labeled; every way to finish sooner shows its price.
- How it looks (Claude's): "Red pen, blue pen." Not on the website yet.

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

## Log: Claude's, for Dan to look over

### December 21, 2026: the dates never come from an AI
- Decision: an AI may draft the tasks and what comes first. The app works out every date itself.
- Why: in a 2026 preprint, the plans that four AI models wrote were right 97.5% of the time with 5 steps and 44.5% with 100, on average, and the mistakes came mainly from what has to come before what (https://arxiv.org/abs/2606.00981). A stronger model in the same study got 98%; Claude wasn't tested. So the app does the arithmetic, and asks you to check the order.
- Correction (December 22, 2026): "mainly" was too strong. The study says the errors come mainly from the map of the steps the AI draws, which holds what comes first and how long each step takes. In its breakdown of 1,000 such maps, 7.5% got the order wrong and 6.2% a length. So the app now says "most often," and names the lengths, too.

### December 21, 2026: plain files, no server, saved in the browser
- Decision: no build step, no framework, no accounts. A security line in the page keeps it from sending anything anywhere.
- Why: it opens fast, costs nothing to run, and a stranger can try it without giving anything away. The price: plans don't follow you to another device, so there's a backup file.

### December 21, 2026: AI by copy and paste first
- Decision: the app writes the request, you paste it into any AI chat and bring the answer back.
- Why: a button inside the app needs a server on Dan's Cloudflare account and costs him money for every draft. Who may use it is his choice, so it waits for his answer. Copy and paste is free, and works with whatever AI someone already has.
- Correction (December 22, 2026): it wouldn't be a new bill. The drafts would be paid from the $100 a month of API credit in Dan's Max plan, which Living in the Word already uses. When it's used up, requests stop until the next month's credit arrives (https://platform.claude.com/docs/en/about-claude/api-credits-for-subscribers, read December 22, 2026).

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
