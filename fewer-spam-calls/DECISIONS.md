# Fewer spam calls: decisions

Each decision with its reason, oldest first. Only add to this file; if a decision changes, add a new entry that says which one it replaces. Copied in on October 28, 2026 from SPEC.md and the root HANDOFF.md.

### October 2026: a free guide for anyone in the US, written for a grandparent (pull request 20)
- Decision: a one-page guide to the free steps that cut down robocalls and spam calls. It's for anyone in the US, written so a grandparent could follow it: large text, one step at a time, no tech words, short sentences, one action per line. Shared with the owner's church first. Californians also see the DROP step.
- Why: not recorded.

### October 2026: an honest promise (pull request 20)
- Decision: fewer spam calls, not none, and the page says so.
- Why: no guide or tool stops them all.

### October 2026: every fact from an official source (pull request 20)
- Decision: every fact on the page comes from an official source (the FTC, the FCC, the phone company, the phone maker, the State of California), checked when the page changes, with the "Last checked" date and the sources list updated each time. A fact that can't be checked is left out or marked, never guessed.
- Why: menu paths on phones change often.

### October 2026: nothing personal asked for, saved or sent (pull request 20)
- Decision: the page never asks for, sends or stores a phone number or any other personal information. Nothing is saved or sent anywhere. No analytics or tracking.
- Why: not recorded.

### October 2026: the Moon jar design, made easier for older readers (pull request 20)
- Decision: the website's Moon jar design, with body text at 20px instead of 18px, buttons and choices at least 48px tall, numbered steps with one short instruction per line, and print styles that hide the choices and keep the steps and sources.
- Why: for older readers.

### October 2026: left out of this version (pull request 20)
- Decision: no submitting anything on someone's behalf (Do Not Call, DROP or reports), no blocking calls itself, and no Spanish or Korean versions yet (an idea for later).
- Why: blocking calls itself needs a real phone app. For the others, not recorded.

### October 24, 2026: questions first, then one step at a time (pull request 22)
- Decision: three questions first, one per screen, with big buttons: what kind of phone (iPhone, Samsung Galaxy, another Android phone like a Pixel, or "I'm not sure," with a hint), which phone company you pay (T-Mobile, Verizon, AT&T, or another company / not sure, with a hint), and whether you live in California. Then only the matching steps, one per screen, with "Done, next step" and "Back," then "You're all set," with "Start over." Without JavaScript, every step shows on one page.
- Why: the owner read the first version, and a full checklist was too much text for seniors.
- Turned down: the full checklist (the first version, pull request 21) and the optional choices first planned for build step 3, which this replaced.

### October 24, 2026: every step trimmed to the essentials (pull request 22)
- Decision: each step keeps only the essentials. For the Do Not Call list, calling the number comes first. The iPhone step shows only "Silence" for unknown callers.
- Why: calling is easier than signing up online; showing only "Silence" keeps it simple.
- Turned down: showing all of iPhone's choices for unknown callers (Never, Ask Reason for Calling, Silence).

### October 24, 2026: buttons that match the website (pull request 23)
- Decision: answer choices look like the Writing page's "Start here" list, with thin lines and a small arrow; "Done, next step" looks like the website's Subscribe button; "Back" is a small gray label.
- Why: the owner found the first buttons ugly.

### October 24, 2026: nothing below the buttons until the last screen (pull request 23)
- Decision: nothing shows below the buttons while answering or stepping through. The sources (a fold-out, "Where this comes from," with the "last checked" date) and "Made by Daniel Yoon" appear only on the last screen.
- Why: not recorded.

### October 24, 2026: a version number on the file links (pull request 23)
- Decision: the links to `style.css` and `guide.js` end in `?v=2`; raise the number whenever either file changes.
- Why: so phones load new copies right away. GitHub Pages lets browsers keep files for 10 minutes (`cache-control: max-age=600`, checked October 24, 2026).

### October 24, 2026: every fact rechecked on the official page (pull request 24)
- Decision: each fact is checked by opening the official page (from GitHub, through Jina Reader) and reading the exact lines, and rechecked before each update. What wasn't there came out: T-Mobile's "#632# to turn off" code and DROP's "About 10 minutes." DROP reaches "over 600" data brokers. Facts that rest only on search results are marked: the Samsung steps, and "free" for Verizon and AT&T.
- Why: the "#632#" code wasn't found on T-Mobile's pages, and "About 10 minutes" wasn't found on DROP's; "over 600" is on DROP's home page (an older March 2026 flyer says 500); Samsung's site blocked the page reader.

### October 2026: Korean and Spanish versions delayed (no pull request)
- Decision: delayed by Dan. When resumed: a language choice on the first screen, one page per language, phone menu words taken from Apple, Google and Samsung's own Korean and Spanish help pages, and a native speaker reviews each version before it's shared.
- Why: not recorded.

### December 16, 2026: a new look for older eyes, look B (pull request 162)
- Decision: Dan asked: "for the fewer spam calls web app, can you make it looks more impressive? I know it is for senior citizens, but maybe make it more appropriate for them, easier to read, something visually more appealing and clear so that when a recruiter sees it, it looks more impressive". Claude built one new layout and showed it in two looks, side by side with today's page; he chose "Look B low vision font" (the evening of December 16, 2026, Pacific). The details are in `SPEC.md` ("Design"):
  - Both looks: a progress bar under "Question 1 of 3" and "Step 2 of 5" (normal letters, not small capitals); numbered lines in each step; a big "Call 1-888-382-1222" button; codes to dial or text in a box; "Back" as an outlined button; darker green and gray so all text reaches 7:1 contrast; on a computer, a panel of your answers and steps beside a framed card; a last screen with a check mark, the list of your steps and "Print my steps"; print styles that print only your steps and the sources.
  - Look B only: Atkinson Hyperlegible Next for everything people read and tap (the title and headings stay in Libre Baskerville), and bold for the words people will see on their phone and for the main buttons.
- Why: for older readers, and so it looks finished to a recruiter. What was checked, December 16 and 17, 2026:
  - Opened: WCAG says its 7:1 contrast level (AAA) "compensated for the loss in contrast sensitivity usually experienced by users with vision loss equivalent to approximately 20/80 vision," and that 20/40 "is commonly reported as typical visual acuity of elders at roughly age 80" (https://raw.githubusercontent.com/w3c/wcag/main/understanding/20/contrast-enhanced.html). WCAG's stricter target size is "at least 44 by 44 CSS pixels" (https://raw.githubusercontent.com/w3c/wcag/main/guidelines/sc/21/target-size-enhanced.html). The font's own README says it was "developed specifically to increase legibility for readers with low vision" (https://github.com/googlefonts/atkinson-hyperlegible-next).
  - Seen only in search results, not opened (the sites were blocked from the session, and a request to allow them was rejected): an archived National Institute on Aging checklist (about 2001 to 2009) that says to use a sans serif typeface and medium or bold type; a 2001 study (Bernard, Liao and Mills) where older adults read 14-point type more easily than 12-point, while a related paper found no effect of typeface; and Health.gov's Health Literacy Online, which reportedly calls the research on serif versus sans serif inconclusive. So the font's main gain is its design for low vision and the bold words, not a proven speed gain.
- Replaces: from "the Moon jar design, made easier for older readers" (October 2026), the fonts, the never-bold rule and the lighter green and gray for text; from "buttons that match the website" (October 24, 2026), "Done, next step" in small capitals and "Back" as a small gray label (the answer choices keep their outline and arrow); from "a version number on the file links," `?v=2` is now `?v=4`. Steps are numbered again, as the October design asked (the page had bullets), and print styles are back (the October design had them; the page didn't).
- Turned down: look A, the same layout in the website's font with no bold (the words to look for on the phone couldn't stand out). Left out, untested or unverified: phone company logos (trademarks); a link that dials #662# by itself (whether iPhones allow # in such a link wasn't checked); a text-size button (two sources reportedly recommend one, seen only in search results, and it adds a control to every screen).
- Not rechecked: the facts on the page (the official pages were blocked from the session). No fact changed; "last checked October 24, 2026" stays.

### December 19, 2026: your state instead of "Do you live in California?" (pull request 163)
- Decision: Dan asked on December 17, 2026: "Can you research and check all the states to see if they have local things that might help, like California does, to help with spam calls," and chose "Free tools only (Recommended)": a state's own Do Not Call list, or a state tool that deletes your data like California's DROP. The research (search results only, saved in his Notion page "Robocall app idea (Oct 2026)") found ten states with their own list and no other live tool like DROP. Asked whether to add a state step, he said (December 19, 2026): "yes let's do that, add a state step to replace the do you live in CA. And maybe it can explain that different states have different resources to help". So:
  - Question 3 is "Which state do you live in?": a drop-down of the 50 states and D.C., plus "Somewhere else, or I'd rather not say," then "Next." A note under "Next" says states offer different help, names the two kinds, and says a step is added if your state has one (his "explain" idea).
  - A step, "Join [state]'s own Do Not Call list," for Colorado, Florida, Indiana, Louisiana, Massachusetts, Missouri, Oklahoma, Pennsylvania, Tennessee and Texas, second to last, where California's DROP step already was. Each step's facts come from the state's own pages, opened December 19, 2026 (`SPEC.md`, "The steps," 4b). The sources list on the last screen shows only your state's sources.
- Why: a drop-down keeps the screen short (Dan's rule: no long lists; phones open it as their own big list), and "Next" instead of moving on at once means nobody is carried off while still scrolling. The note sits under "Next," where the other questions have their "Not sure?" help, because above the drop-down it pushed the drop-down below the fold on a phone. The state step goes in the DROP step's place so a state's own help is always in the same spot; phone sign-up comes first where a state offers it, as with the national list (October 24, 2026). Links say "the state's sign-up page" rather than each address, since some sign-up sites aren't on a .gov address and one name for all is simpler.
- Left out, with reasons: "free" for Indiana (its current page doesn't say; the older pages that did now go to "page not found"); how long a Colorado sign-up lasts (not on its pages); Texas's fee for signing up by phone or mail (not on its current pages); a step for states without their own list (it would be a screen with nothing to do, and saying a state has none would rest on search results only); the "Scammers ignore this list too" line (only Massachusetts says so; every state's page says the list won't stop every call, so each step says that instead).
- Replaces: from "questions first, then one step at a time" (October 24, 2026), the third question, "whether you live in California." From "a version number on the file links," `?v=4` is now `?v=5`.
- Turned down: 51 buttons (too long); a typed state name (harder for seniors); moving on as soon as a state is picked.

### December 19, 2026: six lines fixed after the fact recheck (pull request 163)
- Decision: the guide's rule is that every fact is checked when the page changes, so the state step brought a recheck of every step. Six lines now match the official pages: T-Mobile says "It works on prepaid plans too" instead of the T-Life app (T-Life needs "A T-Mobile postpaid account"); Verizon adds "Then choose which risk level to block," and its My Verizon note says it isn't for prepaid plans; the iPhone line says "the choices for unknown numbers" (the same screen has a separate "Unknown Callers" switch); the Samsung step adds "Agree" and "Block all spam and scam calls" from Samsung's own page, which opened for the first time; the Google note says phones with automatic Call Screen have no "Filter spam calls" switch (not "Newer Pixel phones"); California's DROP ID is "8 to 10 letters and numbers," not 8 digits. The sources list says "last checked December 19, 2026," with "(last opened October 24, 2026)" next to the seven pages that turned the reader away (four FTC pages, the FCC's and two on privacy.ca.gov), and three new sources: DoNotCall.gov, Google's Call Screen page and DROP's status page.
- Why: each line said something its official page doesn't, or left out a screen the page shows. Exact words in `SPEC.md`, "The steps."
- Kept: AT&T's "tap Calls" (the page says "On the Calls tab," though it also names a tab "Calls & Texts"); "7726" for every carrier (only T-Mobile's page opened with it; the FTC's page that gives it for all carriers was last opened October 24).
- Replaces: from "every step trimmed to the essentials" (October 24, 2026), nothing but these lines. The Samsung steps no longer rest on search results, so build plan step 4 no longer waits on a Samsung phone check.
