# Job search helper: decisions

Each decision with its reason, oldest first. Only add to this file; if a decision changes, add a new entry that says which one it replaces.

## In force (December 11, 2026)

Every decision below that still holds, one line each; it's rewritten at each handoff. The log under it has each one with its reason, and is only added to.

- December 10, 2026: no AI inside the app. A free hand-off instead: the app writes a message the person pastes into the AI chat they already use (Dan's "A").
- December 10, 2026: the thinking is built in as rules: a short interview, lookup tables, and a checklist for each posting (Dan asked for "a guideline or a rubric").
- December 10, 2026: it leads with two things: the check that cuts bad postings, and job titles to search for (Dan: "Both A and B.").
- December 10, 2026: the first step is a small test page for one or two job seekers Dan knows (Dan's "A").
- December 10, 2026: it lives on the website, at https://danielyoonwrites.github.io/job-search-helper, not linked from Home or Projects and not listed in search engines (Dan's "A").
- December 10, 2026: job titles come from the O*NET 31.0 Database's downloadable files, built into the app, with O*NET's credit on the page (Claude's choice, shown to Dan with the page).
- December 10, 2026: what's on each screen, the questions' wording, the search links for Google, Indeed and LinkedIn, and the working name "Job search helper" (Claude's choices, shown to Dan in screenshots before the pull request).
- December 11, 2026: the app doesn't search for jobs itself. It writes a second message, "Have an AI chat search for you", that the person pastes into their own AI chat (Dan's "A").

## Log (oldest first)

### December 10, 2026: a free hand-off to an AI chat, not AI inside the app
- Decision: the app has no AI of its own and takes no payments. It writes the whole check as a message (the person's limits, the steps, the rules for answering), and the person pastes it into the AI chat they already use. Dan's "A".
- Why: Dan asked how paid AI checks could work and what they'd cost. Selling them would need accounts, a server holding an AI key, payments, refunds and support. The hand-off costs nothing to run and holds no one's data.
- Turned down: paid packs of checks; each person connecting their own AI account; a monthly subscription (it charges people while they're out of work); Dan paying for everyone's checks.

### December 10, 2026: the thinking as rules, with no AI
- Dan asked: "is there a way to program the thought process into the app so that if someone gives their resume or their work background, where they live, what they look for, if this app is not connected to AI or anything, maybe it can do some internal processing and then tell the user what jobs to search for, what websites might be helpful, other tips like that ... Is there a way we can internalize that, almost like a guideline or a rubric?"
- Decision: yes, in three parts. A short interview instead of a résumé upload; lookup tables inside the app (O*NET's related occupations) for job titles to search for; and a checklist for each posting, in a fixed order, that ends in apply, maybe or skip.
- Why: each part is a rule a page can follow without AI. A lookup of "Clergy" in the real O*NET file gave sensible related work (Directors, Religious Activities and Education; social workers; counselors), which showed the table works. It also showed its limit: the table knows where a job often leads, not what the person wants, so the interview asks that too.
- Turned down: résumé upload with keyword matching (unreliable without AI); a match score (it would look exact when it isn't); job listings inside the app; the live O*NET Web Services (its sign-up page says "Personal use of O*NET Web Services is not supported", and its terms ask permission for apps that need registration).

### December 10, 2026: lead with the check and the job titles
- Decision: the two things the app leads with are the check that cuts bad postings (scams, the wrong state, the wrong hours) and job titles to search for that the person hadn't thought of. Dan, asked which part matters most: "Both A and B."
- Why: his answer. The website list and the list of what a person can honestly claim stay as small supporting pieces (the search links; the optional "What have you actually done?" box), not as headline features.

### December 10, 2026: a test page first, for one or two job seekers
- Decision: the first step is a small page that one or two job seekers Dan knows can try. Dan's "A".
- Why: free job trackers already exist, and nobody has shown that people want this one. Only real people using it can show whether it helps.
- Turned down for now: more planning with no build.

### December 10, 2026: on the website
- Decision: the page lives in this repository and is published at https://danielyoonwrites.github.io/job-search-helper. It isn't linked from Home or Projects, and it asks search engines not to list it, so only people Dan sends the link to will find it. Dan's "A".
- Why: it's the routine he already uses for his other apps (a pull request, he merges, it's live), and it's free.
- What it gives up, told to Dan before he chose: this repository is public, and the O*NET credit on the page names him as the one who changed the data.
- Turned down: a separate address without his name, published from its own private repository through Cloudflare.

### December 10, 2026: O*NET's downloadable tables, built in
- Decision: job titles and related occupations come from five files of the O*NET 31.0 Database, packed into `data/onet.json` by `data/build-onet.py`. Nothing is reworded; unused columns are left out. The page carries O*NET's credit in the wording its license page gives for changed data. Claude's choice.
- Why: the database's license says "You are free to copy or adapt the information from this database" with credit (Creative Commons Attribution 4.0; https://www.onetcenter.org/license_db.html, opened December 10, 2026). A file inside the app needs no account, no key and no server, and can't be switched off.
- Detail: the search box uses the Sample of Reported Titles file (8,189 titles) plus the 923 occupation names. The larger Job Titles file (54,269 rows) was left out to keep the download small for a phone.

### December 10, 2026: the first screens (shown to Dan in screenshots)
- Decision: four rows on Home (About you, Jobs to search for, Check a posting, Your list); one question per screen; five related jobs at a time; three search links per job title (Google, Indeed, LinkedIn); every checked posting kept in a list with its answer; the Moon jar look; the working name "Job search helper". Claude's choices.
- Why: Dan's rules for apps (one thing per screen, no long lists, short pages on a phone). Keeping skipped postings with their reason means nothing is checked twice.
- Left out, and why: a pay number (the check asks "is it enough?" and stores nothing about money); a tips page (each question has its own one-line reason, and advice from memory would be unchecked); a built-in interest quiz (My Next Move's free one is linked).

### December 11, 2026: a message that asks an AI chat to search
- Dan asked whether the helper searches for jobs for the person using it, and: "How can we make it usable for them?" It didn't: it gave job titles and search links, and its one message only checked a posting the person had already found.
- Decision: the helper writes a second message from the person's own answers. They paste it into an AI chat that can search the web, and the chat looks for openings, opens each one on the employer's own website, runs the same nine checks in the same order, and lists what it couldn't open. Dan's "A", from four choices.
- Why: it costs nothing to run, holds no one's data, and keeps the December 10 decision (no AI inside the app; a free hand-off). The checks are written once in `app.js` and both messages use them, so they can't drift apart.
- What it gives up, told to Dan before he chose: the search isn't automatic (the person still pastes a message and reads the answer), and an AI chat can make up a posting. So the message demands the exact address the chat opened for every job, the screen warns about made-up jobs, and it sends the person back to Check a posting.
- Turned down: a kit each person sets up with their own accounts and a paid AI coding tool (too hard for someone who doesn't code); Dan running searches for people himself (their details would sit in his accounts, and he'd be the go-between each time); search built into the app with a server and an AI key (it costs money for each search; the paid versions were turned down on December 10).
- Claude's choices inside it, shown to Dan in screenshots: the way in is a quiet button on Jobs to search for; the message offers the first three related occupations for each past job, eight at most, as ideas only; it stops at five passes or twenty postings opened; for in-person work the screen asks for a city or area, because the app only knew the state.
- Tried once, December 11, 2026: two stand-ins inside Claude's session (not a real chat app) followed the message's rules and made up nothing, and found no job, because the session's network blocks most job sites. After that trial two lines were added: go on to the next posting when one won't open, and say so plainly when most pages won't open. A real chat app is still untested.
