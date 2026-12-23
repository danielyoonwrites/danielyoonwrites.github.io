# My Buena Park: progress (updated December 23, 2026)

The app: https://danielyoonwrites.github.io/my-buena-park. Read `SPEC.md`, `DECISIONS.md`, and `CLAUDE.md`.

## Where it stands
- Live, and on Home and on the Projects page (newest first; the order now is in `.claude/rules/website.md`): all nine screens in three languages, and scheduled bus times for 381 stops. Made December 20 to 22, 2026, in a private repository, and moved here on December 22 (pull request 176).
- The opening screen has real photos, and every screen has a bar at the bottom: Home, Bus, Phone, and Report (pull request 179).
- It can sit on a phone's home screen with its own icon, and it opens without internet (pull request 183): `SPEC.md`, "The icon" and "Opening without internet."
- Home shows live weather alerts from the National Weather Service (pull request 186): `SPEC.md`, "Weather alerts."
- Search takes everyday words in all three languages, and someone in trouble sees 911 or the crisis line first (pull request 189): `SPEC.md`, "Search." The services have Spanish and Korean names now, and City Hall's hours show wherever the app says to call it. That's the last of the three things Dan ordered on December 22: the icon, the weather, and search.
- On December 22, 2026, every fact in the city pack but one was read again on its official page, and every link was opened in a real browser: 84 of 85 work. The last one, the school district's Collaborative page, asks visitors to prove they're human, so Claude can't read it. A person should be able to. Because of that one, the pack's `checked` date still says December 20. The seven links that search added were opened on December 23.

## What was checked, and what wasn't
- `node my-buena-park/tests/check.mjs`: 742 checks passed in Chromium on Claude's computer, December 23, 2026. They cover every screen in three languages on a small phone with larger text, 911 in view on every screen, search, trash holidays, old news taking itself down, library hours and closures, bus times against OCTA's printed Route 29 timetable, location (never saved or sent), the icon and its steps, opening without internet, and weather alerts.
- To test the checks, copies were broken on purpose, one way each: 134 before search, and 74 more for it. All of them are caught.
- Search, on the half of the 690 made-up searches that Claude hadn't read yet (`DECISIONS.md` says how they were made):

| | The new search puts the right thing first | The first search did | Finds nothing for what isn't in the app |
|---|---|---|---|
| English | 66 of 83 (80%) | 1 of 83 | 21 of 24 |
| Spanish | 73 of 89 (82%) | 3 of 89 | 24 of 27 |
| Korean | 68 of 89 (76%) | 1 of 89 | 24 of 25 |

- Two Korean searches that Claude had seen too early were left out. After that score, Claude read what it missed and added the words whose answer is in the app already. So a new score needs new searches.
- Those searches are an AI helper's, and so are the answers it counted as right. No native reader has looked at them, and nobody knows yet what people in Buena Park will really type.
- New sentences about real trouble, written on the last day to fool the search: it understood about 6 in 10 of Claude's on the first try, and 25 of the Korean checker's 32. For the rest, the screen that says nothing was found gives 911 and 988 first. Nearly every one that failed was fixed and saved.
- The weather part ran on 3,893 real alerts from one week, and nothing canceled was shown. No real alert for Buena Park has shown in the app yet: there was none on December 22, 2026.
- An automated accessibility check (axe-core) found no problems on any screen, in each language, light and dark, with normal and larger text. It can't judge words on a photo, so those were measured: the lowest contrast is 5.43 to 1 at the top of Home, and 4.53 to 1 for the bus card's large heading.
- Not tested: a real phone, a real screen reader, 200% zoom, and other browsers (Safari, Firefox, and KakaoTalk's). Nobody has seen whether Chrome on Android shows the small x that clears the search box, Chrome's own window for adding this app, or whether a phone cuts the name short under the icon.

## Waiting on Dan
The check on his phone (Android, Chrome):
1. Wait 10 minutes after merging pull request 189, and open https://danielyoonwrites.github.io/my-buena-park. The lake photo should be at the top, with the search box, the red 911 bar, and all eight colored buttons under it.
2. Search: type each of these in the box at the top, and look at the first result. "couch": Large items to throw away. "librery hours," wrong on purpose: Buena Park Library. "쓰레기 버리는 날": Trash pickup. "dog license": nothing matches, with 911, 988, City Hall's number, and the city's own search. "fire": Someone is in danger, or there is a fire or crime happening now. He shouldn't tap its red 911 button, because that opens the phone's dialer. Then 한국어 at the top right, and "소파 버리기": 버려야 할 큰 물건 (대형 폐기물).
3. The weather card: under "This week," swipe the cards to the left. After the trash card, it says "No weather alerts for Buena Park right now" on a quiet day, and when it checked. Tap forecast.weather.gov on it: no red box on that page means no alerts, so the two agree.
4. Scroll to "When is the next bus?" and tap Find stops near me. When Chrome asks for his location, allow it. The closest stops should be listed first. If he's too far from Buena Park, a message says so, and he can pick a street instead. Tap a stop, then tap Text OCTA: a text message should open with the stop number filled in. It isn't sent until he sends it.
5. The icon: scroll to Home's last card, "Keep this app on your phone," and tap Add to home screen. Chrome's own window should open: tap Install. If numbered steps show instead, they do the same thing. Open the app from its new icon, with the trees and the lake. It should fill the screen, with no address bar.
6. Without internet: swipe down from the top right of the screen, tap Airplane mode, and make sure Wi-Fi is off too. Open the app from its icon. It should open as usual, and the weather card says it couldn't check. Then turn Airplane mode off.

## What runs out, and when
Each list stops on its last day, and the app keeps the link to the official page.
- City Hall's holiday closure: January 4, 2027. The city hadn't posted its 2027 calendar on December 22, 2026, so later closures aren't in the app yet (`SPEC.md`, "Keep it current").
- City news: January 31, 2027.
- Bus times: February 13, 2027. The search knows the bus routes' numbers from `routes` in the city pack, so check that list too.
- Library events: February 16, 2027.
- Library closures: January 3, 2028.
- Phone numbers, addresses, and links have no end date. Read them again every few months. The library is in a temporary building during its renovation, so its address and hours come first.

## Next: Dan chooses
What he ordered on December 22 is done. Claude's pick for the next piece is the first gap below: more of what people ask a city about.

## Known gaps
- Things people ask a city about that aren't in the app: 2-1-1, animal control and dog licenses, building permits, parking tickets, street sweeping, street lights, graffiti's own number, voting, parks and swimming, emergency alerts by phone (AlertOC), sandbags, birth and marriage certificates, a place for old paint and TVs, tires, noise, towed cars, fingerprints, lost property, immigration, and fireworks. The city's phone directory, https://www.buenapark.com/residents/phone_numbers.php, has a number for almost all of them, but some look out of date (it still names an old trash company), so each needs a second official page. This would help most in Spanish and Korean, because the city's own search finds next to nothing in them.
- For 2-1-1, the second page is there: the county's booklets in Spanish and Korean give "211 or 714-646-4357" (https://www.ssa.ocgov.com/sites/ssa/files/2025-07/Spanish_Resources_Booklet_2025_07.pdf).
- The city has passport videos in Spanish and Korean on YouTube, and its passport page links to them. The app doesn't.
- City events aren't in the app. It links to the city's calendar, where no feed was found.
- Train times aren't in the app. Metrolink has a free schedule file, https://metrolinktrains.com/about/gtfs/. Its live data needs a key, which must never go in the page's code.
- The Spanish and Korean need a native reader. Two AI checkers have read all of it (`DECISIONS.md`, December 23). Some entries leave out details the English has.
- Two numbers for Spanish speakers were left out until an official page says so: pressing 2 on 988, and the gas company's 1-800-342-4545 for emergencies.
- 16 Saturday trips on Route 30 differ by up to 3 minutes between OCTA's schedule file and its printed timetable. The app uses the file. Nobody has found out which is right.
- Not fully a template yet: some Buena Park details are still inside `index.html` (the name, the opening photo's address, the fire services link, the trash delay rules, and the pack's name), and the icon and `manifest.webmanifest` are this city's. Fix these before adding a second city.
- The service clubs come from the city's phone directory and haven't been confirmed on their own sites. The app says so in English.
- Bus times stop on February 13, 2027, unless someone updates the file. The website's daily publish run might do it by itself. Whether GitHub's computers can reach OCTA's file is untested.
