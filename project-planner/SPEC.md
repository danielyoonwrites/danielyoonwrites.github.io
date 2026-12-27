# Assistant to the Project Manager: spec

The folder, the address and the server are called `project-planner`. Why the app has this name: `DECISIONS.md`, December 22, 2026.

## Who it's for

Anyone with something to finish by a certain day: a move, a class, a website, an event at work. They may never have run a project before. They want to know two things, what to do today and when they'll be done, and they'd like to learn how project managers think while they're at it.

Dan's request (December 21, 2026): a "productivity tool, helping to manage work, deadline, tasks, notes, scheduling. Maybe even finance. And use AI to break it down into scheduling chunks using actually project management terms and process. Maybe can switch between multiple like scrum or other process." And the same day: "I want the app to have lots of tips about best practices, why we should do things a certain way, defining terms, etc. It's like an app AND a trainer, so thorough research is needed."

The first version does planning best (his choice; `DECISIONS.md`).

## The screens

- **Home.** What the app does for you, "Plan a project," "Look at a real one," "Walk me through it" for a first project, a piece of the real example, the trainer, and where your plans are kept. With plans saved, it lists them, each with its finish date.
- **A new project, four short steps.** What it is, and what done looks like. When you can work on it: start, due date, weekdays, days off. How you want to work: see "Choosing a way of working." What needs doing: tap "Let AI draft it," or type one task a line, or paste a list from a spreadsheet.
- **A first project, walked through.** The same thing one question at a time, with the reason for each: see "Walk me through it."
- **Plan.** A very big finish date and how much time there is to spare. "Start with this": what to do today. It opens in the way of working you chose, and one tap switches to another, the tasks staying the same:
  - Waterfall: a timeline. Red bars can't slip; blue bars can, and the thin line behind each shows how far.
  - Scrum: two-week sprints (one to four weeks) with a goal, how full each person is, a Definition of Done, and what's next.
  - Kanban: a board with a limit on how much goes at once, and a forecast from how long your own finished tasks took.
  - Hybrid: milestones hold the dates on the outside, sprints move the work on the inside.
  - "Which one fits?" is here, too.
- **Tasks.** Quick-add, paste a list, have an AI write what's missing, check the order one link at a time, set the lengths, sort by must, should, could. A task opens on its own sheet: how long, what has to finish first, who, and the rest under "More." A button there leads to what you wrote down for it.
- **Working on it.** "Start" opens it: what would be enough, what you did today, and an AI that says if it's enough. See "Working on a task."
- **Notes.** Notes, decisions, risks (chance times impact, and what to do if it happens), problems with a name on each, and changes.
- **Coach.** The plan check, then the trainer.
- **Learn.** Practice (five questions at a time; the ones you get right come back after 1, 3, 7, 21 and 60 days, a missed one the next day), 62 tips with their reasons in the order a project happens, 91 terms, and all 40 sources with links.

On a phone the tabs are at the bottom and sheets come up from below. On a computer the tabs are at the top and sheets open on the right.

## Walk me through it

For somebody who has never set up a project. It's on the first screen, on a yellow block, until the first project is saved; after that it's a line under "Plan another." The first step of the short way leads there, too, and back. Its screens are in `js/guide.js`; what's made of the answers is in `js/charter.js`.

- **Eleven steps, one question on each.** What the project is and why; how you'll know it's done; what's not part of it; who has the final say and who else it touches; when you can work on it; what gives first if it gets tight (the date, the money, or how much gets done); how you want to work; the pieces you'll have at the end; the tasks for each piece; what could go wrong; and the whole project on one page.
- **Each question says why it matters,** on yellow, in two or three sentences. "The full tip" opens the tip with its source. The words of the trade can be tapped.
- **Every example comes from one project,** painting a spare room. It's made up, and the first step says that the examples are.
- **Only the name and the tasks are needed.** Every other step says that it can be skipped, and the last page names what was left empty.
- **How you want to work** is found with up to three questions, right on the screen. What's been said already isn't asked again: without a due date, or if the date is what gives, nobody is asked whether it's firm. All four ways can still be seen.
- **The tasks** have a box for each piece. Under it is the AI's draft, for somebody who doesn't know what goes in there. It gets the pieces and what's typed under them, and nothing else that was said along the way.
- **What could go wrong** is asked as if the project had already failed. Each answer can have a plan, "If it happens, then I'll…"
- **On the last page,** a tap on a line leads to its step, and "Back to the page" leads back. "Copy the page" is for sending it to whoever has the final say.
- **Then it's a plan like any other.** The page is in its Notes as a decision, by whoever has the final say, if there's more on it than what the plan shows anyway (why, what's not part of it, who, or what gives first). What could go wrong is there as risks, with a chance and an impact of 2 out of 3 until somebody changes them.
- It can be left at any step, and the first screen leads back to that step. Switching between the short way and this one keeps every word.

## Choosing a way of working

The third step of a new project, "How do you want to work?" All of it is in `js/ways.js`.

- Four boxes: Waterfall, Scrum, Kanban, Hybrid. Under each name is when it fits ("You already know the steps."). Scrum and Kanban are marked "Agile," and the word "Agile" under the boxes opens its definition.
- A tap picks one and opens it: what it is, and an example. "The full definition" shows the words of its source, with the link. Only the one that's picked is open.
- "Which one fits?" asks up to three questions and suggests one. One tap uses it. The app says that it's a rule of thumb.
- Waterfall is picked at the start, so "Next" is enough for somebody who doesn't care. Nothing is fixed: the plan can switch any time.
- What each one is comes from `terms.js`, with its source. When it fits is the same rule of thumb as in the tip "Choose the method by how much you know," and the examples are the app's own.

## How the dates are worked out

All of it is in `js/engine.js`, by plain arithmetic, never by an AI.

**What counts**

- **Work** counts on work days only, in quarter days. Weekends and days off are skipped. A task without a length counts as one day until you say more.
- **Waiting** (paint, a permit, a delivery) counts every day on the calendar, weekends and days off, too, and takes nobody's time. Two days of drying from a Friday evening end on Sunday evening, and the next task starts on Monday. How long a wait can take before the finish moves is counted the same way, and the app says "weekends included."
- **Milestones** take no time. One is reached the day the last thing before it is done, even on a weekend, and it's never half done. One with nothing before it has to be reached on a work day: when the work behind it begins, or before the big day.
- **Events** happen on a set day, ready or not, even on a weekend.
- **On hold.** What waits for something on hold is on hold, too, unless it has begun. The big date says how many tasks it leaves out.

**What goes first**

- A task starts when everything it needs is finished and its person is free. One person never does two tasks at once.
- What somebody has begun goes before everything that isn't begun. If they've begun two things, the older one goes first, and it had their time so far.
- For the rest, the app tries several orders and keeps the best: first, no event is missed; then the most days to spare before the big day; then the earliest finish. It tries the list's own order, the earliest start, the longest way to the end, and the longest way behind a task (so the paint that has to dry comes before the errand nothing waits for). Each of them strictly, and also so that nobody sits idle. Then each once more, by what could least afford to wait.
- **The plan keeps its order.** Once somebody has begun something, the order the plan had last takes the place of the list's own. Between orders that are equally good it wins, so the tasks still to come don't trade places for no reason. A better one still wins over it.
- **The rows** of the timeline go by the day each task starts. Of those that start together, what's going on already comes first, then what takes no time, then the waits, then the work.
- **Sprints.** A task is planned into a sprint only if it fits there whole; one that's begun just goes on. A wait can go on past the end of a sprint. So two more orders are tried, the biggest things first and the smallest first. With a big day, in a plan of up to 40 tasks, the app then looks again: would there be more room if one of the tasks went first, or last? Everything is listed in the sprint its first day falls in. Every screen shows that one plan.

**While people work**

- **A plan that somebody follows exactly doesn't move,** whether they tick things off in the morning or in the evening. What was finished today took its part of today, so the next task goes on after it, and a wait begins when the work before it is done. Nobody has to type a time of day: the app takes it that one person does one thing after the other. What's ticked off after noon without a "Start" counts as that day's work.
- With two people, and once in a while in sprints, a better order can turn up during the day, when somebody is done with something. If they stay with the morning's order all the same, they have the morning's number again by the next morning, never less.
- If one person had two things going at once, nobody knows which one was done first. Then a quarter of a day more to spare can turn up after the ticks, never less.
- **Longer than planned.** Work that's still going when its time is up has a quarter of a day left. A wait whose time is up "should be over by now," and what's behind it can start.
- **Ticked off later than it was done.** Then "Finished earlier?" opens the task's dates. A wait behind it began on the day it was really done, so it moves along.

**What can wait**

- **Float** is how long a task can wait before the finish moves. **Critical** means none. The textbook looks only at the links; here people count, too, and the app says so.
- **The big day** is the event on the due date, and of several, the one that begins first. Without a due date, it's an event that every other task comes before or after, but not a kickoff that nothing ever came before.
- **The days to spare** before it are the least room that anything before it has, in whole work days, rounded down. What only waits for a day somebody has set, like tables that can only come the day before, has the work days until then on top, and those go by one by one. A milestone has the room of what's before it. When nothing is left to do before the big day, the app says that instead of a number.
- **Late** means the plan ends after its due date, even with no work day in between.
- **Make it fit.** When a plan is late, the app tries changes and shows what each one gets you: leave out a could or a should, give a task to someone else, start one early, work a weekend day, or move the due date. It never offers to leave out a must, and every change is judged by the same big day. In a plan of up to 60 tasks it looks at every task, in a longer one at those that decide the date.
- **Baseline.** A saved copy of the plan. The timeline then shows how far each task moved.

## The list reader

- `js/read.js` reads one task a line, with a length, "after 1, 2," must/should/could, a name, headings, risks and assumptions. The tasks can be in any language; the words around them, like "2 days," are English.
- When it isn't sure, the words stay in the task's name: "after 5" in "Call Mom after 5" is a time. If a length isn't clear, the app asks instead of guessing.
- **A wait** is known by its name: "Wait for the permit," "Let the paint dry," "Glue dries, 24 hours." So "Paint the wall, 1 day, then wait 2 days" becomes two tasks, the second after the first. But in "Permit, wait 2 weeks" the wait only says how long the permit takes, so that stays one.
- **What a length means** depends on the task. For a wait, a week is 7 days, and so are "5 business days." For work it's the other way around: a week is 5 days, and so are "7 calendar days." Eight hours are a day of work, 24 hours a day of waiting. A table can say it in a title, like "Business days." Where the app counts another number of days than you wrote, or a milestone has a length, your words stay in the task's note: "40 hours" of work are 5 days, and the note says "40 hours."
- A table from a spreadsheet or a planning program is read by its row of titles, and if none of them says "task," by the first column with words in it ("Phase | Who | Days"). What the app has no place for goes into the task's note, with its title. "Week 1," "Monday" or a row in capitals is a heading for what's below it.
- An AI's answer often has a sentence before and after its list. Then only the lines in the form the app asked for count ("1 | Choose a menu | 1 day | none | must"), or its bullets if it has no such lines. If the list is in a code block, only what's in there counts.
- Nothing goes missing without a word. The app says what it left out, like the total of a table or a heading with nothing under it.

## The two boxes

In the last step of a new project (step 9 when it's walked through, with a box for each piece), and on Tasks, there's a box for your own list and one for an answer from an AI chat.

- What's in a box is saved with every letter. It stays there until you use it, even after a reload.
- The line under a box counts what it reads: tasks, lengths, risks, and the lines it leaves out. The copied request is no list, and the app says what to do with it.
- The button under a box says what comes next. "Make the plan" or "Add these": your list can be read as it is. "Look it over": something needs your eyes first. That's always so for an AI's answer, and for a list with lines in it that look different from the others or can't be a task. In the last step, an answer that's still waiting in its box comes along.
- Looking it over names the lines of your list that were left out, and offers "Add them" for the ones that may be tasks. "Back to the list" or "Back to the answer" leads to the box again, with everything still in it.
- "Undo" after adding tasks puts the text back into its box.

## The AI draft

"Let AI draft it" writes a first list: the tasks, what has to finish first, how long each takes, what could go wrong, and what it had to guess. It never writes when things happen; the app works that out.

- **Where.** In the last step of a new project, and on Tasks. A project that has a list already gets only what's missing from it. The example has no button: nothing on it is saved, so a draft would be lost.
- **What the AI sees.** The project's name, what done looks like, its dates and work days, what's been typed into the box, and the names of the tasks already on the list. Nothing else, and nothing before the tap. "What's sent?" says so on the screen, and what Anthropic keeps and for how long.
- **While it writes.** The parts and their tasks appear as they come, with the seconds and a "Stop" button. It goes on while you look at another screen, and a message says when it's ready. After a reload, what had come is still there. If the app is open in a second tab, that one says it's being written in the other, and shows it when it's finished.
- **You look it over first.** Nothing is added before that. Each part opens, so you can leave tasks out. The draft says whether it fits the due date, lists what it guessed, and asks about anything you typed that isn't in it.
- **What you typed counts.** If a task in the draft says the same as one you typed ("Order cake," "Order the cake"), your length, person, day, note and what's done already stay, whatever the AI wrote. If the AI put more into it or used other words, only your note goes along. A task you add back keeps your heading and what comes before it.
- **Long lists.** The box takes any list, but the AI can write out only about 3,000 letters of it again. For a longer one the app says so: make the plan first, then let the AI add what's missing. There it reads the names of your tasks from the top, 12,000 letters of them (about 400 short names), and the app says so when that's not all of them.
- **How many.** 2 free drafts a day for each visitor (one internet connection, so people on the same Wi-Fi share them) and 20 a day for all visitors together. The app says how many are left. When something goes wrong, it says what happened and whether the draft still counts.
- **Your own AI chat.** Always there, and the only way when the free drafts are used up or the server doesn't answer: the app writes the request, you paste it into any AI chat, and paste the answer into its box. Then you look it over the same way as a draft from the button. The app never sees your AI account.
- **Dan's own.** At `#/owner` he types his passcode once. That gives him 10 drafts a day of his own, and a page with the drafts and checks used today, what this month has cost, and what went wrong last. Under each draft he also sees how long it took and what it cost. Nothing in the app links there. The browser keeps the passcode once it has worked. If it stops working (it was changed, or ten wrong ones came from his connection), the app says so and gives him what any visitor gets.
- After an AI's list, or a list whose order the app assumed, the app asks you to go through the order once.

What leaves the app: a project's words when you tap "Let AI draft it," what you wrote for a task when you tap "Ask AI if it's enough," and the plan as text, a calendar file or a backup file when you tap for one. Asking how many drafts and checks are left sends nothing you typed.

## Working on a task

"Start" on a task opens its sheet, "Working on it." The same sheet opens from "Write it down" on the plan, in all four ways of working, and from a button on the task's own sheet, also before you start and after you're done.

- **What would be enough?** Its acceptance criteria, in your words. You can leave it empty.
- **Today.** What you did, and what came of it. Each day has its own box, and the days before are under "Earlier." You can still change them.
- It's saved half a second after the last letter, and when you close the sheet or leave the app. If the sheet stays open past midnight, what was in "Today" moves to "Earlier."
- **Waiting, a milestone or an event** has only the box for the day. In the example, everything can be tried but the AI.

**"Ask AI if it's enough"** reads what you wrote for that one task and says one of these: It's enough. Almost. Not yet. Can't tell yet. This looks like another task. Under it are what to do next (three steps at most), ideas that could help (two at most), what's good, whether it's the right work, and what to check yourself. If you haven't said what would be enough, it suggests something, and "Use this" puts it in the box.

- **What the AI sees.** The project's name and what done looks like, this task with what would be enough and its note, what you wrote for it (the newest 8,000 letters), the names of the tasks right before and after it, and its own last answer about the task. Nothing before the tap. "What's sent?" says so on the screen.
- **What it measures against.** What would be enough for this one task, not perfection. If the task was to learn something, you have to have explained it in your own words. It says "Not yet" even if somebody asks it to say yes. It gives no dates.
- **When something depends on it.** If a mistake could seriously hurt somebody's health, safety, money or rights, it isn't enough until you say that somebody who knows about it has looked. If you write that you want to hurt yourself or that somebody is in danger, the app puts the work aside and shows the numbers to call.
- **Ideas that could help.** Something you could use right away for the next step: an example made for your project, a question that gets you going, or an easier way in. They're offers, not more work. If the task is to learn something, they say how to find out or how to test yourself, and don't give the answer away. If somebody could get hurt, they only help you ask the right person. When it's enough, there are none. The next answer brings new ones.
- **After you write more,** the old answer says it's from before, and "Ask again" is there. The plan and the task's own sheet say what the last answer was. The answer changes nothing in the plan: "Done" is always yours to tap.
- **How many.** 3 free checks a day for each visitor and 20 a day for all visitors together, counted apart from the drafts. Under an answer, the app says to write more to ask again, and how many are left. Dan has 20 of his own with his passcode. When none are left, or the server doesn't answer, "Copy it for your own AI chat" copies the same question with the same rules.

## The server

The key to the AI can't be in the website, because anyone can read a website's code. So a small server holds it: `server/worker.js`, a Cloudflare Worker named `project-planner` in Dan's account, at https://project-planner.danyoonsignup.workers.dev. Cloudflare puts it online after every merge.

- It takes only the fields listed above, cuts them to a length, and writes the request itself (`js/ask.js`). What a visitor types is marked as theirs and can't change the rules, so it's no use as a free chat.
- It asks Claude (which one is a line in `js/ask.js`), at medium effort, for 8,000 tokens at most (4,000 for a check), and passes the answer on as it's written.
- It counts, one request at a time, so two people can't take the same last draft. Drafts and checks are counted apart, and their cost together. It keeps numbers only: how many of them today and this month, what they cost, what went wrong last, and a scrambled code of each connection that used one today. The code changes every day. Never what somebody typed, and never what the AI wrote.
- When a month's drafts and checks have cost $60 together, it stops until the next month, for Dan, too. After 10 wrong passcodes in a day from one connection, it takes none from there until the next day. The passcode needs at least 12 letters. Until it has that many, the server gives no drafts, and its own page says why. A day starts at midnight in California.
- A draft or a check that never came doesn't count. One that was stopped or broke off does, because the AI had started writing. That holds when somebody closes the app, too.
- If the AI declines a project, the app says so. No other AI takes over.

## The plan check

Up to three findings at a time, the most urgent first, each with one button that fixes it, a "Why?" and, where it's a matter of taste, "It's fine." It looks for: a late plan, an event that passed or won't be ready, a missed firm date, an event without a day, a problem with nobody's name on it, tasks past their time, tasks without a length, an order nobody checked, tasks stuck behind something on hold, tasks over ten work days, loose ends, more than 44 work days of float, two tasks with one name, names that don't say what to do, too many pinned dates, work with nobody's name on it, tasks too big for a sprint, more going than the board's limit, a big risk without a plan, no picture of done, too little to spare, everything a must, no risks at all, and no saved baseline.

Where a number comes from a source, the tip says which. Where it's this app's own pick (a spare day for each week of work, a limit of 2, two-week sprints), the app says that.

## The trainer

- Tips show where they matter, one at a time, with "Why?" and "Got it." A tip that needs an answer goes away only when it's answered.
- Every tip has what to do, why, one thing to try, and who says so. Every term has a plain meaning first, then the exact words of a source.
- Quotation marks only for words copied from the source's own text; the link goes to the page, for a PDF to the exact page. `tests/check-trainer.mjs` compares each quotation with the downloaded source.
- Where sources disagree, or the evidence is thin or mixed (limits on work in progress, for one), the app says so.
- The practice answers have the same sources. The gaps between rounds are this app's own pick, and the app says that.

## The example

The real story of the video editor on this website: its finished steps with their dates from GitHub, its decisions, and what's left. "What's real here?" lists what was filled in to make a plan of it (how long the remaining steps take, what waits for what, the days off, the numbers on the risks). Anything can be tried in it except the AI, and nothing is saved.

## Keeping plans

- Only in this browser, on this device. The server never gets a plan to keep.
- A backup file has everything: the plans, a project you're in the middle of, what's in the boxes, and drafts you haven't used. It opens on another device. If a plan is newer here, the app asks which copy to keep, and what you've typed here is never written over.
- A draft you haven't used yet is kept in this browser, too, until you add it or throw it away, and so is what's in the two boxes. If you delete the project and tap "Undo," all of it comes back.
- A plan from the app's first version, or a backup file from it, opens with its weeks and months of waiting as they were. That version counted waiting in work days.
- What you wrote for the tasks, and what you answered in "Walk me through it," is kept in this browser twice, so that a tab still running an older version of the app can't lose it.
- A half-typed project waits for you. "Start over" on its first step drops it, with an "Undo."
- Two tabs open at once stay in step. If the browser won't save, a strip says so on every screen, with a backup button.
- Undo takes back the last change. Half-typed text survives a turned phone or another tab.
- Two quick taps on the same spot count as one, because after the first another button often comes up right there. Only the Back arrow takes two.
- In a project, the Back arrow leads to your list of projects. Everywhere else it goes to the screen you came from, and if a link led right to this one, to the one above it, up to the first screen.
- At most 500 tasks in one project. The app says so before anything is lost.

## The look

White paper, dark ink, and the tools for marking it up: a red pen (`#D42A2A`) for what can't slip, a blue pen (`#2456D6`) for what can wait, a yellow highlighter (`#FFDF3D`) on words you can tap, pale yellow for tips. Instrument Sans, kept in `fonts/` with its license. Light only. Phone first, then a two-column layout on a computer.

## Not in it

No accounts, no plans on a server, no sharing between people, no reminders, no budget, no chat with the AI.

## Left for later

1. **Links to the tasks you have.** When an AI adds to a list, its tasks wait for each other but can't say "after the flyers" about a task that was there before. It puts that in a guess, and "Check the order" is where you set it.
2. **Follow-through**: meeting notes into action items, and a weekly status report from what you wrote down each day. (The plan as text already covers a simple weekly update, without what you wrote.)
3. **More from the AI**: the draft says for each task what would be enough, and a step the check found missing becomes a task with one tap.
4. **My day**: one daily list across all projects.
5. **Money**: a simple budget, planned against spent.
