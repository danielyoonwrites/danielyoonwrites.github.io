# SPEC: Fewer spam calls

A one-page guide at https://danielyoonwrites.github.io/fewer-spam-calls that walks people through the free steps that cut down robocalls and spam calls. Built with the owner, October 2026.

## Who it's for

Anyone in the US, written so a grandparent could follow it: large text, one step at a time, no tech words. Shared with the owner's church first. People in California also see the DROP step, and people in ten states see their state's own Do Not Call list (since December 19, 2026).

## The promise

Honest: fewer spam calls, not none. No guide or tool stops them all, and the page says so.

## How the page works

Changed October 24, 2026, after the owner read the first version: a full checklist was too much text for seniors.

- Three questions first, one per screen, with big buttons:
  - What kind of phone do you have? iPhone, Samsung Galaxy, another Android phone (like a Pixel), or I'm not sure (with a hint: an apple logo on the back means iPhone)
  - Which phone company do you pay? T-Mobile, Verizon, AT&T, or another company / not sure (hint: it's on your phone bill)
  - Which state do you live in? (since December 19, 2026; it was "Do you live in California?" with Yes or No). A drop-down of the 50 states and D.C., plus "Somewhere else, or I'd rather not say," then a "Next" button. Phones open the drop-down as their own big list, so the screen stays short (no list of 51 buttons). Choosing a state doesn't move on by itself; "Next" with no state chosen shows "Choose your state from the list first." Under "Next," a note in the hint's place, for Dan's "maybe it can explain that different states have different resources to help": "States offer different help. Some keep their own free Do Not Call list, apart from the national one. California has a free tool that asks companies that sell personal information to delete yours. If your state has its own help, we'll add a step for it."
- Then only the matching steps, one per screen: "Step 1 of 4" with a bar that fills as you go, a few short numbered lines, a big "Done, next step" button and a "Back" button.
- Then "You're all set," with a check mark, the list of your steps, "Print my steps" (prints only your steps and the sources) and "Start over."
- On a computer (900 pixels and wider), a panel on the left shows your answers and your steps, with a check mark by each one done; the current screen sits in a framed card on the right, with the answer choices in two columns.
- Every step is trimmed to the essentials. Calling the Do Not Call number comes first, since it's easier than signing up online.
- Nothing is saved or sent anywhere. The page never asks for a phone number. No tracking.
- Nothing below the buttons while answering or stepping through. The sources (a fold-out "Where this comes from," with the "last checked" date) and "Made by Daniel Yoon" appear only on the last screen.
- Buttons (since December 16, 2026; the October 24 version matched the website): answers are big outlined buttons with an arrow; "Done, next step" and "Print my steps" are solid green, in normal letters, not small capitals; "Back" and "Start over" are outlined buttons, easy to find.
- File links end in `?v=5` so phones load new copies right away. GitHub Pages lets browsers keep files for 10 minutes (`cache-control: max-age=600`, checked October 24, 2026). Raise the number whenever `style.css` or `guide.js` changes.
- Without JavaScript, every step shows on one page.

## The steps

Facts rechecked October 24, 2026 by opening each official page from GitHub (through Jina Reader) and reading the exact lines, and again December 19, 2026 from Claude's session, after Dan allowed the official sites. That day, seven pages turned away automated readers (four FTC pages, the FCC's and two of California's on privacy.ca.gov), so their facts rest on October 24; the sources list on the page says so next to each. Recheck before each update.

1. **Join the Do Not Call list.** Free. Call 1-888-382-1222 (TTY 1-866-290-4236) from the phone you want to register, or use DoNotCall.gov. Online sign-up needs an email link clicked within 72 hours. Up to 31 days for sales calls to stop. Never expires. Doesn't stop scammers. (FTC, confirmed October 24, 2026. December 19: DoNotCall.gov confirms free, never expires, the 31 days ("After your number is on the registry for 31 days, you can report unwanted sales calls") and scammers' faked caller ID; "from the phone you want to register" is on the FTC's FAQ, which turned the reader away.)
2. **Phone company's spam blocking.**
   - T-Mobile: "Dial #662# from your T-Mobile device" turns on Scam Block, also on prepaid ("Enable Scam Block on Prepaid: Dial #662#"). Scam ID and Scam Block are free. (T-Mobile, confirmed December 19, 2026.) Since December 19 the step says "It works on prepaid plans too" instead of the T-Life app, which needs "A T-Mobile postpaid account" and is "Not available for T-Mobile Prepaid." The "#632# to turn off" code was not found on T-Mobile's pages and was removed.
   - Verizon: Verizon Protect app, Services, Call Filter, Manage, Spam & category filters, Spam filter switch, then "Select which risk level you want to block." Devices that can't use the app use My Verizon, but "Prepaid devices and Business Lines can't use Call Filter through My Verizon." "Call Filter is free* for Verizon customers with a compatible device" ("*Data usage applies"). (Verizon, confirmed December 19, 2026.)
   - AT&T: ActiveArmor app ("the free version"); "Fraud calls are automatically set to Block"; "On the Calls tab," spam calls can be allowed, blocked or sent to voicemail. (AT&T, confirmed December 19, 2026.) The same page says the app's tabs are "labeled Calls & Texts, Device, and ID & Passwords," so on the phone the tab may read "Calls & Texts"; the step keeps "Calls," the page's own name for it.
   - Another company: call your phone company and ask (FCC advice).
3. **Phone's own call screening.**
   - iPhone: Settings, Apps, Phone; under "Screen or silence unknown numbers": Never, Ask Reason for Calling, or Silence ("Calls from unsaved numbers will be silenced, sent to voicemail"). (Apple's guide for iOS 27, confirmed December 19, 2026.) The guide shows "Silence" only, to keep it simple. Since December 19 it says "the choices for unknown numbers," because the same screen has a separate "Unknown Callers" switch that only moves calls to a list.
   - Google's Phone app: More options, Settings, Caller ID and spam; turn on "See caller ID & spam" and "Filter spam calls." "For devices that have an automatic Call Screen feature, there's no 'Filter spam calls' option"; there, Settings, "Spam and Call Screen or Call Screen." (Google, confirmed December 19, 2026.) Since December 19 the note under the step says so; before, it said "Newer Pixel phones," but Google names both Pixel 6 and up and Pixel 5 and lower.
   - Samsung: Phone app, three dots, Settings, Caller ID and spam protection (turn it on, then "tap Agree"), "Tap the switch next to Block spam and scam calls," then "Tap Block all spam and scam calls" (or "Only block high-risk scam calls"). (Samsung's own page, confirmed December 19, 2026, the first time it opened; the Agree and "Block all" taps were added to the step that day.)
4. **California DROP.** privacy.ca.gov/drop. One request to over 600 registered data brokers (DROP's home page; an older March 2026 flyer says 500). Three steps: verify you live in California, create a profile, submit. Asks for information such as name, date of birth and email; only some is required. A DROP ID; keep it private. The ID was "8-digit" in the October check; DROP's status page says "Your ID contains 8 to 10 characters (letters and numbers)" (December 19, 2026), so the step says that now. "Over 600" and "keep it private" rest on October 24 (privacy.ca.gov turned the reader away on December 19). You may submit for someone else with their permission, after verifying their residency. Brokers process at least every 45 days starting August 1, 2026; status updates can take up to 90 days. (California, confirmed.) "About 10 minutes" was not found on DROP's pages and was removed.
4b. **Your state's own Do Not Call list** (since December 19, 2026). Ten states keep their own list, apart from the national one: Colorado, Florida, Indiana, Louisiana, Massachusetts, Missouri, Oklahoma, Pennsylvania, Tennessee and Texas. Which states have one comes from search results (December 17, 2026, saved in Dan's Notion page "Robocall app idea (Oct 2026)"); each step's facts come from the state's own pages, opened December 19, 2026. A step shows only for its state, second to last, phone sign-up first where the state offers it, then the sign-up page ("the state's sign-up page"). Under each: "It won't stop every call, so keep going." (Massachusetts: "Only you can sign up. A call or email offering to sign you up is a scam.") What each page says:
   - Colorado (Public Utilities Commission): sign up online or at 303-776-2678 or 1-800-309-7041; "There is no charge" to subscribers (the sign-up site's questions page); Colorado gathers Colorado numbers from the national registry, and "the PUC recommends that subscribers register on both." How long a sign-up lasts: not stated, so the step doesn't say.
   - Florida (Department of Agriculture and Consumer Services): "It is free to subscribe and the number remains on the list indefinitely"; the sign-up link is on that page. No phone sign-up is listed; 1-800-435-7352 is the department's "Call Us" number, shown as "Need help?"
   - Indiana (Attorney General): sign up at indonotcall.org or "call (888) 834-9969"; "You will need to update your registration(s) if your address or phone number changes." Its current page doesn't say it's free (older pages that said so now go to "page not found"), so the step doesn't say "free."
   - Louisiana (Public Service Commission): "The program is free"; online form, or 1-800-256-2397 (the FAQ; the program page gives 1-877-676-0773 instead; the 800 number shows on both pages, so the step uses it); "30 to 120 days for your number to appear on the list"; it stays "for a period of 5 years."
   - Massachusetts (Office of Consumer Affairs and Business Regulation): free for home and cell numbers "with Massachusetts area codes"; "You only need to register once"; "up to 31 days" for sales calls to stop; numbers "remain in the registry indefinitely"; help at 617-973-8787, Monday, Wednesday and Friday, 9 AM to 3 PM; a call or email offering to sign you up "is a scam." Its site turned away the plain page reader, so the page was opened in a real browser.
   - Missouri (Attorney General): "There is no cost to get on the list"; online, by mail or by phone at 866-289-9633; no expiration "If your phone number and address remain the same."
   - Oklahoma (Attorney General): "Registration is free for consumers"; Internet, mail or (405) 521-3921; it asks for "name, physical address, county and email address." The sign-up link (on powerappsportals.us) is the one the Attorney General's page links to.
   - Pennsylvania (Attorney General): "Registration is FREE and your number will remain on the list permanently"; online or 1-888-777-3406; "up to 120 days for your number to appear on the list" if you miss a quarter's deadline.
   - Tennessee (Public Utility Commission): "free"; online form only; texts since a 2023 change to the law; "in effect 30 days from the end of the month in which you registered"; stays "until you request the TPUC to remove the number or when your telephone number is disconnected."
   - Texas (Public Utility Commission and its Texas No Call site): "There is no charge to register"; "Your number(s) will remain on the list for three years"; renew "online at no charge"; it covers "text, graphic, and image messages"; online or by mail; 1-888-309-0600 for sign-up questions. An older claim of a fee for signing up by phone or mail isn't on the current pages and was left out.
   - Not given a step (search results only, not opened): Mississippi's list joined the national one on July 1, 2023; Wyoming points to a private industry list; Delaware's pages point to the national list. No other state has a live tool like California's DROP (Connecticut's must open by July 1, 2028).
5. **When one gets through.** Hang up. Don't press a number (it can lead to more robocalls). Caller ID is easy to fake. Report at DoNotCall.gov; if you lost money, ReportFraud.ftc.gov. Forward spam texts to 7726. (FTC, confirmed October 24, 2026. December 19: DoNotCall.gov and ReportFraud.ftc.gov confirm reporting, lost money and faked caller ID; 7726 is on T-Mobile's page, and the FTC page that gives it for every carrier turned the reader away.)

## Sources (opened October 24, 2026, and again December 19, 2026, except the four FTC pages, the FCC's and privacy.ca.gov's)

- FTC: National Do Not Call Registry FAQs, https://consumer.ftc.gov/articles/national-do-not-call-registry-faqs
- FTC: How to block unwanted calls, https://consumer.ftc.gov/articles/how-block-unwanted-calls
- FTC: How to recognize and report spam text messages, https://consumer.ftc.gov/articles/how-recognize-and-report-spam-text-messages
- FCC: Call blocking tools and resources, https://www.fcc.gov/call-blocking
- T-Mobile: Help with scams and spam, https://www.t-mobile.com/support/plans-features/help-with-scams-spam-and-fraud
- Verizon: Call Filter FAQs, https://www.verizon.com/support/call-filter-faqs/
- AT&T: Use the ActiveArmor app, https://www.att.com/support/article/wireless/KM1147710/
- Apple: Screen and block calls on iPhone, https://support.apple.com/guide/iphone/screen-and-block-calls-iphe4b3f7823/ios
- Google: Use caller ID and spam protection, https://support.google.com/phoneapp/answer/3459196
- Samsung: Block spam calls with Smart Call, https://www.samsung.com/us/support/answer/ANS10003438/
- California: DROP, https://privacy.ca.gov/drop/ and Help with DROP, https://privacy.ca.gov/drop/help-with-drop/
- California: DROP sign-up and terms, https://consumer.drop.privacy.ca.gov/
- FTC: Robocalls, https://consumer.ftc.gov/articles/robocalls
- T-Mobile: Block unwanted calls, https://www.t-mobile.com/support/plans-features/block-unwanted-calls
- Verizon: Enable spam filter, https://www.verizon.com/support/knowledge-base-217615/
- Added December 19, 2026: FTC: DoNotCall.gov, https://www.donotcall.gov/; Google: Screen your calls before you answer them, https://support.google.com/phoneapp/answer/9118387; California: Check DROP status, https://consumer.drop.privacy.ca.gov/dropstatus

State lists (opened December 19, 2026; each shows on the last screen only for its state):
- Colorado: https://puc.colorado.gov/coloradonocall and https://www.coloradonocall.com/Public/FAQ.aspx
- Florida: https://www.fdacs.gov/Consumer-Resources/Florida-Do-Not-Call
- Indiana: https://www.in.gov/attorneygeneral/consumers/dataprivacy-complaints/telephone-privacy
- Louisiana: https://lpsc.louisiana.gov/DNC_ConsumerFAQ (and https://lpsc.louisiana.gov/DNC_Program)
- Massachusetts: https://www.mass.gov/info-details/do-not-call-registry-for-consumers-and-businesses
- Missouri: https://ago.mo.gov/get-help/no-call/ and https://ago.mo.gov/get-help/no-call/no-call-faqs/
- Oklahoma: https://oklahoma.gov/oag/resources/telemarketer-restriction-act.html
- Pennsylvania: https://www.attorneygeneral.gov/for-the-public/do-not-call-list/frequently-asked-questions/ (and the sign-up page, https://www.attorneygeneral.gov/for-the-public/do-not-call-list/)
- Tennessee: https://www.tn.gov/tpuc/tennessee-do-not-call-program/csd-tn-do-not-call-consumer-faqs.html
- Texas: https://www.texasnocall.com/ (its questions page, and https://www.puc.texas.gov/consumer-help/telecommunications/telemarketers/)

## Design

Since December 16, 2026 (Dan's "Look B low vision font," the evening of December 16, Pacific, from two looks shown side by side; `DECISIONS.md`): its own look for older eyes, built on the website's Moon jar design (`.claude/rules/moon-jar.md`).

- Kept from Moon jar: the porcelain background (never pure white), ink for main text, Libre Baskerville Regular for the title and headings, square corners, sentence case, no emoji, no exclamation marks, no images.
- Fonts: Atkinson Hyperlegible Next (Google Fonts, Regular and Bold) for everything people read and tap. Its project's README on GitHub says the family was "developed specifically to increase legibility for readers with low vision," and that Next is "an improvement of the typeface Atkinson Hyperlegible" (https://github.com/googlefonts/atkinson-hyperlegible-next, opened December 17, 2026). The first version's README says it is named after the Braille Institute's founder and that "The Braille Institute has made this free for anyone to use" (https://github.com/googlefonts/atkinson-hyperlegible).
- Bold: the words people will see on their phone's screen ("Settings," "Call Filter"), marked in the page as `<b class="ui">`, and the main buttons.
- Colors: every piece of text reaches 7:1 contrast, WCAG's stricter level (AAA, success criterion 1.4.6), checked by script on every screen on December 17, 2026. WCAG's explanation says 7:1 was chosen for vision loss of about 20/80, and 4.5:1 for 20/40, "commonly reported as typical visual acuity of elders at roughly age 80" (https://raw.githubusercontent.com/w3c/wcag/main/understanding/20/contrast-enhanced.html). So text and buttons use a darker green, `#295548` (7.35:1 on porcelain), and a darker gray, `#4F4B45` (7.54:1). The website's celadon `#386F61` stays for lines and the progress bar; glaze `#DCE6DF` for dividers and the empty part of the bar; the outlines of "Back," "Start over" and the card are `#8C867C` (3.14:1, above the 3:1 WCAG asks of outlines that show a control).
- Sizes: text 20px (125% of the phone's setting, so it grows if someone has set bigger text); headings about 29px; answer choices 22px, about 72 pixels tall; every button at least 44 pixels tall, WCAG's stricter target size (2.5.5, https://raw.githubusercontent.com/w3c/wcag/main/guidelines/sc/21/target-size-enhanced.html).
- Steps: numbered lines, each number in a small green square; codes to dial or text (#662#, 7726) bigger, in a box; the Do Not Call number as a big "Call 1-888-382-1222" button; notes under a step set off by a green line on the left, not italic.
- The state question's drop-down looks like the answer buttons: a big box with a 2-pixel green outline and a green down arrow drawn with two borders, "Your state" above it in small bold green, and "Next" as a solid green button. Without JavaScript the drop-down is hidden, like the buttons.
- Progress: "Question 1 of 3" or "Step 2 of 5" in bold green, with a bar of square pieces (done, current, still to come). Hidden on the last screen and without JavaScript.
- Print styles: "Print my steps" prints the title, only this person's steps (numbers outlined, since printers usually skip background colors) and the sources, opened.
- Without JavaScript: every step on one page, no buttons, no progress bar.

## Not in this version

- Asking for or storing a phone number.
- Submitting anything on someone's behalf (Do Not Call, DROP or reports).
- Blocking calls itself (that needs a real phone app).
- Spanish or Korean versions (an idea for later).

## Build plan (one pull request each, each with a check the owner does)

1. This spec, plus `CLAUDE.md` for the folder. Check: read it. (Merged, pull request 20.)
2. The page with the full checklist, sources and "last checked" date, no choices yet. Check: read it on a phone; tap every link. (Built October 24, 2026; parts for one phone, carrier or state are already tagged so step 3 can hide them.)
3. Questions first, then one step at a time (replaced the optional choices; built October 24, 2026). Check: go through it on a phone with your own answers, then with "I'm not sure."
4. Final pass: recheck every fact, and check the iPhone steps on a real iPhone. Check: follow the steps for your own phone and carrier. (Facts rechecked October 24, 2026, and December 19, 2026, when Samsung's own page confirmed the Samsung steps. A check on a real iPhone isn't recorded.)
5. A new look for older eyes (Dan's request, December 16, 2026, so it reads more easily and looks better to a recruiter; his "Look B low vision font"): the design above. No fact changed; three lines changed only in form: the Do Not Call line now reads "From this phone, call this number and follow the steps:" above a "Call 1-888-382-1222" button, and "Silence" (iPhone) and "See caller ID & spam" and "Filter spam calls" (Android) lost their quotation marks when they became bold. Check: go through it on a phone and a computer, and try "Print my steps" on the computer. (Built December 17, 2026, pull request 162. The facts weren't rechecked: the official pages were blocked from that session.)
6. Your state (Dan, December 19, 2026: "yes let's do that, add a state step to replace the do you live in CA. And maybe it can explain that different states have different resources to help"): question 3 asks for your state from a drop-down, with a note that states help in different ways; a step for each of the ten states with its own Do Not Call list, from its official page; California's DROP step as before; each state's sources show only for that state. Also the fact recheck the guide's rules ask for when the page changes: six lines fixed to match the official pages (T-Mobile, Verizon, iPhone, Samsung, Google's note, California's DROP ID), "last checked December 19, 2026," with October 24 shown next to the seven sources that turned the reader away. Check: on a phone, choose your own state, then Florida or Pennsylvania, and tap the call button and the sign-up link. (Built December 19, 2026, pull request 163.)
