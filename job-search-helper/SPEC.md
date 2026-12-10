# Job search helper: what it is and how it works

A working name. Started December 10, 2026.

## What it's for

Someone looking for work gets two things most free tools don't give together:

1. **Job titles to search for** that they may not have thought of, from the work they've already done.
2. **A check for each posting** against their own limits (scams, the wrong state, the wrong hours), before they spend an evening applying.

Dan chose these two to lead (December 10, 2026: "Both A and B."). It runs with no AI, no accounts and no server, so it costs nothing to run and holds no one's data.

## Who it's for

Anyone looking for work in the United States (the data and the state question are U.S. ones). For now: one or two job seekers Dan knows, as a test (his "A", December 10, 2026).

## The four parts

Each screen has its own address (the part after `#`), so the phone's Back button goes to the screen before.

1. **About you** (eight short screens): jobs you've had (a search box over O*NET's job titles, up to five); work you'd like to move toward (optional); your state; remote, in person or either; how much travel; full-time, part-time or either; times you can't work; and a few lines on what you've actually done (optional, only used in the message for an AI chat).
2. **Jobs to search for**: for each job you picked, O*NET's related occupations in O*NET's own order, five at a time ("Show more" gives ten, then all twenty). Each one folds out to show its description, how much preparation it needs (O*NET's Job Zone, in O*NET's words), the titles employers use for it, and search links for Google, Indeed and LinkedIn that carry the chosen title and "remote" or the person's state. A link to the occupation's page on My Next Move, and a link to My Next Move's interest quiz for people who aren't sure what they want.
3. **Check a posting**: the job's title, employer and link, then one question per screen in a fixed order (below). A failing answer stops the check. The result is "Worth applying", "Maybe: check these first" (with each warning) or "Skip this one" (with the reason).
4. **Your list**: every posting checked, kept or skipped, with its answer and date, so nothing is checked twice. "I applied" records the date. A link checked before is noticed when it's entered again.

Also: "Copy a message for an AI chat instead" builds a message from the person's limits that asks an AI chat to read the posting and run the same check. Dan chose this free hand-off over selling AI checks (his "A", December 10, 2026). "Erase what's saved" clears the browser's copy.

## The check's questions, in order

Pass moves on, Warn is kept as something to check first, Fail stops the check. The questions and their order are Dan's checklist.

| # | Question | Fails when | Warns when |
|---|---|---|---|
| 1 | Is the job on the employer's own website today? | it's gone | the employer's site can't be found |
| 2 | Scam signs (asks you to pay; came by text, WhatsApp or Telegram unasked; sends a check to spend or forward; no company named; email doesn't match the employer; wants Social Security number or bank details before a real offer) | any one fits | |
| 3 | Signs it isn't a live opening (posted for months; "always hiring", "talent pool", "ongoing"; no pay and vague duties) | | any one fits |
| 4 | Does it hire people who live in your state? | no | it doesn't say |
| 5 | Place (worded from the person's answer: fully remote, close enough, or either) | it doesn't fit | it doesn't say |
| 6 | Travel (skipped if travel is fine) | regular travel, or any travel when they said none | |
| 7 | Full-time or part-time (skipped if either is fine) | it's the other kind | it doesn't say |
| 8 | Times they can't work (skipped if none) | it needs them regularly | "occasionally" or "as needed"; or it doesn't say |
| 9 | Does it require something you don't have? | yes, something required | close, or not sure |
| 10 | Pay | too low; commission only or money they'd raise | no pay listed |

## The data

`data/onet.json` (about 590 KB; about 180 KB when compressed) is built by `data/build-onet.py` from five files of the O*NET 31.0 Database (U.S. Department of Labor, Employment and Training Administration): Occupation Data, Related Occupations, Sample of Reported Titles, Job Zones and Job Zone Reference. It holds 923 occupations (every one that has related occupations), their 20 related occupations each, 8,189 reported job titles, and the Job Zone names and education lines, word for word. To move to a newer O*NET release, download the same five Excel files and run the script again (the steps are at the top of the script), then change the version number in the credit in `index.html` and in `app.js`'s `data/onet.json?v=` link.

What's saved in the browser (`localStorage`, key `job-search-helper`): one JSON object, `{ v: 1, profile, checks, draft }`. Keep `v` and add a step that upgrades old copies if the shape ever changes.

## The look

Moon jar, like the website: porcelain background, celadon buttons, Libre Baskerville, square corners, no bold, sentence case. One thing per screen.

## Left out on purpose

- Reading a résumé. Rules can't do it reliably; the person picks job titles instead.
- A match score. It would look exact when it isn't.
- Job listings inside the app. The person searches on the job sites themselves.
- A built-in interest quiz. My Next Move's free one is linked instead.
- A pay number. The check asks "is it enough?" and stores nothing about money.
- A tips page. Each question carries its own one-line reason instead.
- The live O*NET Web Services. Its sign-up page says "Personal use of O*NET Web Services is not supported"; the downloaded tables need no account.

## Facts checked (December 10, 2026, on the makers' own pages)

- The O*NET 31.0 Database is under Creative Commons Attribution 4.0: "You are free to copy or adapt the information from this database", with credit to the O*NET 31.0 Database and the U.S. Department of Labor, Employment and Training Administration, a link to the license, and a note where changes were made. The page gives the credit wording used at the bottom of the app (https://www.onetcenter.org/license_db.html).
- Related Occupations: "For each O*NET-SOC code included, 10 primary and 10 supplemental related O*NET-SOC codes are listed." (https://www.onetcenter.org/database.html)
- The O*NET Interest Profiler's web version on My Next Move is the 30-question form (https://www.onetcenter.org/IP.html). The link https://www.mynextmove.org/explore/ip sent the reader on to another address that this session couldn't open; Dan taps it to check.
- A My Next Move career page opens at `https://www.mynextmove.org/profile/summary/<O*NET code>` (opened for 21-2011.00).

## Not verified

- The search addresses for Google, Indeed and LinkedIn were written from memory; those sites couldn't be opened from the session. Dan taps each once on his phone.
- The message for an AI chat is a general version of one that was tested on three postings; the general version is untested.
- The scam signs are Dan's checklist. The Federal Trade Commission's job-scam page (https://consumer.ftc.gov/articles/job-scams) couldn't be opened from the session, so the app doesn't cite it.
- Whether any job seeker finds it useful. No one has used it yet.

## Build plan

1. **The test page** (this pull request): the four parts above, saved checks, notes.
2. **Dan's phone check**, then one or two job seekers he knows try it. Their words (never their names or their postings) decide what changes.
3. After the test, Dan decides: keep going, change it, or stop. Ideas held for then, none decided: a real name; a place on the Projects page; a backup file.

## Open questions (ask one at a time)

1. The name. "Job search helper" is a working name.
