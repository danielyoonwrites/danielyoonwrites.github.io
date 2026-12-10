# Job search helper: progress (updated December 10, 2026)

A little app for anyone looking for work (a working name): job titles to search for, and a check for each posting against the person's own limits, with no AI, no accounts and no server. It will be live at https://danielyoonwrites.github.io/job-search-helper once pull request PRNUMBER is merged (not linked from the website, not listed in search engines). Read `SPEC.md`, `DECISIONS.md` and `CLAUDE.md`.

## Where things stand
- In progress: pull request PRNUMBER, build step 1, the test page:
  - **About you:** eight short screens (past jobs from a search box, work you'd like, state, remote or in person, travel, full-time or part-time, times you can't work, your own words).
  - **Jobs to search for:** related job titles from the U.S. Department of Labor's O*NET 31.0 data, five at a time, each with what the work is, the preparation it needs, the titles employers use, and search links for Google, Indeed and LinkedIn.
  - **Check a posting:** up to ten questions, one per screen, worded with the person's own limits. It stops at the first fail and ends in "Worth applying", "Maybe: check these first" or "Skip this one".
  - **Your list:** every posting checked, with its answer. Also "Copy a message for an AI chat instead" and "Erase what's saved".
- Checked in Chromium: 138 saved checks pass, at 320, 360 and 1280 pixels wide. Claude looked at the screenshots.
- Not checked: the Google, Indeed and LinkedIn links (those sites can't be opened from Claude's session); My Next Move's interest quiz link; the message for an AI chat in a real chat app; Safari; a real phone; any real job seeker.
- Branch: `claude/optimistic-gauss-3z84ig` (this session's), restarted from main after each merge.
- Open pull requests: pull request PRNUMBER.

## Next step
Build step 2 (`SPEC.md`, "Build plan"): Dan's phone check, then one or two job seekers he knows try it. Their words, never their names or their postings, decide what changes.

## Waiting on Dan
1. Merge pull request PRNUMBER: https://github.com/danielyoonwrites/danielyoonwrites.github.io/pull/PRNUMBER, Conversation tab, Merge pull request, Confirm merge. Publishing takes a minute or two.
2. The check on the phone (Chrome):
   1. Open Chrome and go to https://danielyoonwrites.github.io/job-search-helper
   2. Tap "1. About you". Type a job you've had, tap the closest match, then tap "Continue" and answer the other seven screens.
   3. On "Jobs to search for", tap the first job in the list. It opens to show what the work is and three buttons.
   4. Tap "Google". A new tab opens with a search for that job title. Go back to the app's tab, then do the same for "Indeed" and "LinkedIn". Tell Claude if any of the three doesn't open a search for the title.
   5. Tap "My Next Move's free interest quiz" near the bottom. It should open the quiz's start page.
   6. Go back to the app's tab and tap "Check a posting". Fill in a real posting you know well, tap "Start the check", and answer the questions.
   7. On any question, tap < (the phone's Back button). It goes to the question before, not out of the app.
   8. After the result, tap "Your list". The posting is there with its answer.
3. Then: send the link to one or two job seekers you know, and tell Claude what they said, in their words, without their names.
4. The first open question, the name: "Job search helper" is a working name (`SPEC.md`, "Open questions").

## How to run and check it
- Saved checks: `node job-search-helper/tests/app-test.mjs` from the repository folder. It serves this folder on http://127.0.0.1:8797 (that port must be free), runs Chromium at 360, 320 and 1280 pixels wide, and blocks every outside site. Success ends "138 passed, 0 failed" (under a minute).
- With screenshots: add a folder, `node job-search-helper/tests/app-test.mjs /path/to/folder`. Then the real font is loaded through the session's proxy.
- Rebuilding the data from a newer O*NET release: the steps are at the top of `data/build-onet.py`.
