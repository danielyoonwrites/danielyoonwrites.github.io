# My Buena Park: decisions

Each decision with its reason, oldest first. Only add to this file; if a decision changes, add a new entry that says which one it replaces.

### By December 20, 2026: what it is, and what it leaves out
- Decision: a phone-friendly web app first, not an app store app. No AI and no polls in the first version. Public information only, each fact with its official page.
- It's a template: a later city gets its own file of facts and is named "My" plus the city's name.
- The colors are the blue and gold of the city's website, so it feels familiar. Red is only for 911. No city seal or logo.
- The look: polished, but simple enough for an older adult to follow. Eight large tiles, 18-pixel text, labels on every icon, and a button back to Home on every screen.

### December 22, 2026: bus times before a second city
- Decision: Dan picked bus times as the next thing to build, ahead of making the app ready for another city.
- How: OCTA's public schedule file, made into a small file by a script, for stops up to half a mile past the city's edges. Claude's choices, for Dan to look over: OC Bus only, scheduled times only, no map and no saved stops, location never saved or sent, and no times at all once the schedule ends.

### December 22, 2026: public, on the website (pull request 176)
- Decision: Dan: "Yes but this app should be public and on my portfolio site." Then, after seeing the app, its card, and its note in pictures: "Yes, make it public and open the pull request." It replaces keeping the app private.
- On the Projects page it's fourth, after the Video editor, with words Dan approved in chat (root `DECISIONS.md`, the same day).
- The code moves here from a private repository, and this folder is its only home.
- Changed for that: old news takes itself down, every fact but one was read again on its official page (`PROGRESS.md` says which), About says who made the app and how to report a mistake, and nothing calls it "open-source," because it has no license.
- Building inspections: the city's page says that number "is connected to an answering machine and should be used only to request inspections," so the app says to leave a message instead of calling a person, and links to the city's page.
- Planning: the city's request page links to a planning form that says it "does not exist." The app opens the Planning Division's own page instead, which sends people to its Ask a Planner portal.
- The name stays. Checked that day: the US trademark search has no filing for exactly "My Buena Park," and Google Play showed no app by that name in the first 30 results. Apple's store couldn't be checked. The address mybuenapark.com is someone else's, so nothing here ever uses it.

### December 22, 2026: first on the Projects page
- Decision: it's first there, because the newest app goes first (Dan's rule, pull request 177). It replaces fourth, after the Video editor. Details in the root `DECISIONS.md`.

### December 22, 2026: first on Home too (pull request 182)
- Decision: Home always shows the three latest projects now (Dan's rule), so My Buena Park is the first of them, and its phone is the one in front. The lake photo in its picture is credited there, too. It replaces "on the Projects page only." Details in the root `DECISIONS.md`.

### December 22, 2026: an opening screen with real photos (pull request 179)
- Decision: Home opens on a photo, and the app looks like an app. Dan: "i like the site, but it looks very underwhelming when we open it, can we change it, maybe with a picture of buena park, and things like that to make it look like a real app people might want to use? right now it looks like an outdates text blog." He also asked which free visuals could be used.
- Which photo: Claude showed three openings in mock-ups (a lake photo, a street map, and Grand Avenue around 1941). Dan: "use the free visuals." He didn't name one, so Claude used its pick, the lake, and told him.
- What changed: a photo with the date and the name on it, search over its bottom edge, eight colored buttons instead of eight tall tiles, "This week" as cards, a card for the next bus with the train station's sign, and a bar at the bottom of every screen. The other screens have the same frame, in blue. The blue, the gold, and the lettering stay.
- 911 moved. It was at the very top. Now it's under the search box on Home, and under the screen's name everywhere else. The checks measure that it's in view as soon as a screen opens, in every language, with larger text, and on a phone held sideways.
- Why a photo of the place: "users ignore purely decorative images that don't add real content to the page" (Nielsen Norman Group, 2010, https://www.nngroup.com/articles/photos-as-web-content/).
- Why a bar with words instead of a menu button: people use links they can see more. In a study with 179 people, "On mobile people used the hidden navigation in 57% of the cases," against 86% when some of the links showed and the rest were in a menu (Nielsen Norman Group, 2016, https://www.nngroup.com/articles/hamburger-menus/).
- Untested: whether this look makes people want to use the app.
- Thrown away: the plain blue top, the line under each tile, "A to Z" in the name of All services, and the other two openings.

### December 22, 2026: an icon for the home screen, then weather warnings, then search (pull request 183)
- Dan, after the new opening screen went live: "i like this look a lot more, what can we work on next for this app." Claude offered three things: A, search that works in all three languages (Claude's pick); B, an app icon for the phone's home screen; and C, live weather warnings on Home from the National Weather Service, in place of the typed-in El Niño card.
- Decision: "let's do B then C. Let's leave out A because i don't have language checkers, unless you do the language checking virgously yourself." Claude said it can: every Spanish and Korean phrase gets compared with official pages in that language, and a separate checker translates it back. That still isn't a native reader, and the notes say so. So the order is the icon, the weather warnings, then search, each in its own pull request.
- Left out for now, because nothing shows that people want them: train times, and a second city.
- The icon: Claude drew the lake photo at the top of the app, as three trees and their reflection, and showed Dan two skies, warm (Claude's pick, and the one that's in) and blue.
- What the icon stays away from: the city's logo, as seen on the city's own website that day (a blue ring with gold letters, a clock tower, palm trees, and clouds), so nobody takes the app for the city's. No "BP," which is an oil company. No red, which is only for 911.
- The name under it is the whole name, "My Buena Park." A phone may cut it short, but "Buena Park" alone could pass for the city's own app.
- The app opens without internet too. That wasn't in Dan's words: an icon that opens to an error page would feel broken, and someone at a bus stop with a weak signal still needs the times.
- The copy on the phone can only help. A separate reviewer filled up a real disk and found that on a phone with no room left, the first version of the helper kept opening the old facts, and lost files too. So that part was written again: nothing is ever written over, and when there's no room, the app opens from the internet.
- Stamps instead of numbers after the files' names. A number raised by hand can be forgotten, or used twice after a change is taken back, and then some phones would keep wrong facts. A stamp comes from what's in the file, and a script writes them all.
- One quiet card at the end of Home, instead of a banner on top: the phone numbers and the bus come first. No step for KakaoTalk, as in Living in the Word (Dan, October 29, 2026: "Android and iPhone is fine").
- Untested: whether people will add it to their phones.
- Thrown away: the other drawings (one tree, a gold map pin with a tree, and two earlier lakes).

### December 22, 2026: live weather alerts on Home (pull request 186)
- This is the second of the three things Dan ordered that day ("let's do B then C"): live weather warnings on Home, from the National Weather Service, in place of the typed-in El Niño card.
- A Warning goes right under 911 and above the buttons, in amber. When a flash flood is on, it matters more than a phone number. 911 never moves, and red stays only for 911. Anything milder goes first in "This week."
- On a quiet day, the weather card comes second, after trash, and says there are no alerts and when it checked. Without that card, a quiet day and a broken feed would look the same.
- The app never guesses. If it can't ask, or gets an answer that makes no sense, or the Weather Service's own list has stopped being refreshed, it says that it couldn't check. "No alerts" is never more than ten minutes old.
- It asks about a spot in the city instead of a forecast zone's code. A code can change, and then the app would say "no alerts" for good, with nobody noticing. With a spot, the Weather Service decides what applies. It also asks about the county, because a storm's shape can cover one end of the city and miss that spot.
- It gives an end time only when the Weather Service does. In a week of alerts with no end of their own, the time the message ran out wasn't the time in its words for 6 of the 14 without a shape that named a time, and for 2 of 98 with one. So the app says "Issued" for those, as the Weather Service's own headlines do. Real alerts showed this. The made-up ones Claude tested with first didn't.
- "Alerts" is the general word, because that's what the Weather Service calls all of them. "Warning" is only the most serious level.
- The official text stays in English, word for word. Safety instructions translated by a machine could be wrong. In Spanish and Korean, a sentence says how serious the alert is.
- The languages: Claude looked for every name on official pages, and two separate checkers (AI helpers, one for each language) translated the phrases back before they saw the English. The Spanish names are word for word on official pages, except "Severe Thunderstorm Watch," which joins two of their wordings. Seven Korean ones weren't found on any official page: the general word for alerts (기상 특보), and the names for freezing weather (영하 추위), frost (서리), dense fog (짙은 안개), blowing dust (먼지바람), fire weather (산불 위험 날씨), and the special statement (특별 기상 안내).
- What the checkers changed: Korean said "strong" where the federal wording says "severe" (심각한 뇌우), and its words for fire weather read as if a fire had started. In Spanish, "hasta nuevo aviso" could mean "until a new warning," so it now says that no end time was announced. In all three, the line for an advisory was too mild: the Weather Service says it can become dangerous for people who aren't careful.
- Spanish shows the English name beside the Spanish one, as Korean does, because official Spanish isn't the same everywhere (`SPEC.md`, "Weather alerts"). Two more reasons, seen only in search results because their pages don't open from Claude's computer: a 2022 study found that Spanish speakers in the United States hear "advertencia" as more urgent than "aviso" (https://repository.library.noaa.gov/view/noaa/48590), and "hasta" alone can mean "not until" in Mexico and Central America (https://www.rae.es/dpd/hasta), so the card says "Vigente hasta."
- No native reader has checked either language yet.
- Untested: whether people read the card, or act on it.
- Thrown away: the typed-in El Niño card, with its link to the city's page about sandbags.

### December 23, 2026: search that works in all three languages (pull request 189)
- This is the last of the three things Dan ordered on December 22: "let's do B then C. Let's leave out A because i don't have language checkers, unless you do the language checking virgously yourself." It replaces the first search, which only looked for a name with the typed letters in it.
- How it was measured: a separate AI helper wrote 690 searches that people might type, with the right answers. It knew what the app has, and not the app's words. Claude improved the search with one half, and scored the other half once, at the end, before reading any of it (`PROGRESS.md` has the numbers). Only then did it read what that half missed, and add the words whose answer is in the app already. So these 690 can't measure the search again: the next score needs new ones.
- One word that points to something is enough, and words the app doesn't know count for nothing. People type whole questions, and a search that wants every word to fit finds nothing for most of them.
- The words are written by hand, topic by topic, in all three languages, with slang and everyday words and nothing insulting. No AI and no outside search service: the search works without internet, and what someone types stays on the phone.
- 911 comes first when someone types what it's for, even if a few ordinary words lead there too. Missing a real emergency is worse than showing 911 once too often. "Help" alone means 911, and "help with the rent" doesn't.
- The crisis line, 988, is new, and Dan didn't ask for it. Before, "suicide" led only to 911. USAGov says, "If you or someone you know is suicidal or in emotional distress, contact the 988 Suicide & Crisis Lifeline immediately," and to call 911 if it's life-threatening (https://www.usa.gov/features/the-988-lifeline-and-other-mental-health-services, updated December 22, 2025). It's first for suicide and depression, and first among the phone numbers.
- A smell of gas is new too, for safety. The gas company's number is in the city's own phone directory (https://www.buenapark.com/residents/phone_numbers.php), and what to do is from https://www.ready.gov/safety-skills. A strange smell leads there. A bad smell or a skunk doesn't.
- When nothing fits, the app says when to call 911 and 988 before anything else. No list has every way to say that something is wrong: of the last sentences Claude made up about real trouble, the search understood about 6 in 10 the first time. For the Korean checker's last 32, it was 25. It replaces an earlier plan to leave that line out.
- Words about something else, like "airport," never hide 911, 988, or the gas company. One of the checkers found that "fire at the airport" showed nothing.
- Somebody who hasn't come home or doesn't answer the phone shows 911, and under it the police's everyday number. The first words for a missing person knew "missing" and "lost," and not "my kid didn't come back from school," which showed events and classes.
- Everyday phrases that only sound like an emergency are taken out before the words are read. That list grew the most in the last round, because the checkers wrote everyday questions that wrongly showed 911 or the crisis line, like "렌트비 더는 못내요" (I can't pay the rent any longer). In Spanish, wrong turns on their hardest 289 questions fell from 234 to 42, and in Korean on 32 new ones from 20 to 8.
- About 2,800 searches are saved with the checks (`tests/searches.json`), because a word that's added for one thing can break another. One change for Korean sent every "I want to" to the crisis line, and one for Spanish hid "mi vecino prendió la casa" (my neighbor set the house on fire). Only comparisons like these showed it, before either went out.
- The shelter was wrong, and people without a home could have gone there for nothing. The app gave the Buena Park Navigation Center's address, and the city's page says "walk-ins are not permitted" (https://www.buenapark.com/residents/navigation_center.php). Now it gives the Homeless Outreach Team's number, which is on that page, and no address.
- City Hall's hours, or the day it opens again after a holiday, show wherever the app says to call it. It's closed on some Mondays to Thursdays too, so the hours say "except on holidays."
- The date in the app is the date in Buena Park now, wherever the phone is. Before, a phone set to another time zone could be a day ahead, so an event or a trash delay could disappear a day early.
- When nothing fits, the app also offers the city's own search, with the typed words only when they can be English. Of 12 Spanish and Korean searches Claude tried there on things the app doesn't have, one found something.
- The names of services are in Spanish and Korean now, with the English under them, because the page they open is in English.
- Untested: whether people use the search, and whether they find what they need with it.
- Thrown away: the first search, the shelter's address, and the small "Pay on the city's site" tag.
- Turned down:
  - An AI, or an outside search service: it would send what people type somewhere else, and it needs internet.
  - Ignoring numbers the app doesn't know: "traffic on the 5" found the street crews. The numbers of the bus routes find the bus times instead.
  - Taking the tense off Korean verbs: it fixed 1 of 32 sentences, and sent "맞아요" (that's right) to 911.
  - Taking apart Korean that's typed with no spaces at all, like "집에불이났어요." The line with 911 and 988 is there for it.
  - Lost bags, phones, and wallets for the police's everyday number: no city page was found that says who takes lost property.
  - A fever for 911: that's a doctor's call.

### December 23, 2026: how the Spanish and Korean were checked (pull request 189)
- Claude looked for the name of every service and office on official pages in that language: the city's own notices and flyers, other California cities and counties, the state, and federal agencies. Then two AI checkers, one for each language, translated all 259 phrases back into English before they saw the original, compared the two, and read the Spanish or Korean again as someone who never sees the English. They read every changed line again, in four rounds in all, and wrote hundreds of sentences to fool the search.
- What they found: 77 things in Spanish and 89 in Korean, most of them small. None had the wrong meaning, and 21 and 17 could mislead. Nearly all are fixed, most of them in the checkers' own words.
- This isn't a native reader. Nobody who grew up with either language has checked it, and About says so in all three languages.
- Names taken from official Spanish pages:
  - "Concejo Municipal" (City Council), "Ayuntamiento" (City Hall), and "Comisión de Planificación" (Planning Commission): the city's own flyers, from 2021 and June 2022. The city's water policy says "Consejo de la Ciudad," so the search knows both.
  - "Secretaría Municipal" (City Clerk): the city's election notice from June 18, 2026, calls the clerk "Secretaria municipal" (https://www.buenapark.com/Notice%20of%20Election_Spanish.pdf).
  - "Artículos voluminosos" (large items) and "desechos domésticos peligrosos" (household hazardous waste): Garden Grove (https://ggcity.org/sites/default/files/garden-grove_rec-waste-news_spanish_spring-2025.pdf) and San Diego (https://www.sandiego.gov/sites/default/files/2025-12/esd_curbsider-2026_spanish_online.pdf).
  - "Licencia comercial" (business license): Long Beach (https://longbeach.gov/globalassets/edo/media-library/documents/business-development/bizcare/starting-a-business-in-long-beach_spanish).
  - "Línea de Prevención del Suicidio y Crisis 988": New York City (https://www.nyc.gov/assets/endgbv/downloads/pdf/understanding_strangulation_choking_spanish.pdf). Seattle's guide has it in another order, and the national site's wording was seen only in search results.
- Names taken from official Korean pages:
  - "비응급" (non-emergency), "교육구" (school district), "가정 유해 폐기물" (household hazardous waste), and "대형 폐기물" (large items): Garden Grove (https://ggcity.org/sites/default/files/garden-grove_rec-waste-news_summer-2026_korean.pdf).
  - "사업자 등록증" (business license): Seattle (https://www.seattle.gov/documents/Departments/economicDevelopment/SmallBusinessSupport/BackToBusiness/ApplicationGuide/BackToBusiness_ApplicationGuide_Korean.pdf). "면허" alone sounds like a driver's license.
  - "시 서기실" (City Clerk) and "공공 기록" (public records): San Diego (https://www.sandiego.gov/cityclerk/participate/korean).
  - "내비게이션 센터" (navigation center): the state (https://www.hcd.ca.gov/sites/default/files/docs/planning-and-community/housing-law-fact-sheets-korean.pdf).
  - "소개를 받다" (to be referred to a shelter): Seattle's guide from December 2025, pages 27 and 28 (https://www.seattle.gov/documents/Departments/HumanServices/Homeless%20services%20resources/DON_2025-12-10_CIDResourceGuide_ko.pdf).
  - "소방국" (fire authority) was seen only in search results.
- Two Korean words were changed on the checker's judgment, without a page: "지역 단체" (local groups) replaces "시민 단체," which sounds like activists, and "길 이름" (street name) replaces "거리," which also means distance.
- Two things about safety were left out, because no page that Claude could open says them for Buena Park: that pressing 2 on 988 gets a Spanish speaker (New York City says it about its own line), and that the gas company's Spanish number, 1-800-342-4545, takes emergencies.
