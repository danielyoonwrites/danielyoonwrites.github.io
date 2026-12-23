# My Buena Park: progress (updated December 22, 2026)

The app: https://danielyoonwrites.github.io/my-buena-park. Read `SPEC.md`, `DECISIONS.md`, and `CLAUDE.md`.

## Where it stands
- Live, and on Home and on the Projects page (newest first; the order now is in `.claude/rules/website.md`): all nine screens in three languages, and scheduled bus times for 381 stops. Made December 20 to 22, 2026, in a private repository, and moved here on December 22 (pull request 176).
- On December 22, 2026, every fact in the city pack but one was read again on its official page, and every link was opened in a real browser: 84 of 85 work. The last one, the school district's Collaborative page, asks visitors to prove they're human, so Claude can't read it. A person should be able to. Because of that one, the pack's `checked` date still says December 20.
- The opening screen has real photos, and every screen has a bar at the bottom: Home, Bus, Phone, and Report (pull request 179).
- It can sit on a phone's home screen with its own icon, and it opens without internet (pull request 183): `SPEC.md`, "The icon" and "Opening without internet."
- Home shows live weather alerts from the National Weather Service (pull request 186): `SPEC.md`, "Weather alerts." The typed-in El Niño card is gone.

## What was checked, and what wasn't
- `node my-buena-park/tests/check.mjs`: 384 checks passed in Chromium on Claude's computer, December 22, 2026. They cover every screen in three languages on a small phone with larger text, 911 in view on every screen, the photos and their credits, trash holidays, old news taking itself down, library hours and closures, bus times against OCTA's printed Route 29 timetable, location (never saved or sent), the icon, the card and the steps on each kind of phone, opening without internet (during an update, on a slow connection, and on a phone with no room left), and weather alerts: each level in its place, storms that touch only part of the city, times, a feed that fails in eight ways, and harmful text.
- To test the checks, copies were broken on purpose, one way each: 73 before the weather alerts, and 61 more for them. All of them are caught.
- The weather part also ran on 3,893 real alerts from the past week, and nothing canceled was shown. Forecasters wrote an end time in 1,999 of their headlines, and 1,987 of them match the app's. Eleven of the other twelve are about an alert that was just ending, with the next one in its headline. In the last one, the Weather Service's words say 10 p.m. and its code says 7 p.m. The app goes by the code, and the words are in the fold-out. The app also showed the same alerts as the public forecast page at 47 places out of 47, and it opened with the real feed for Buena Park, which had none.
- An automated accessibility check (axe-core) found no problems on any screen, in each language, light and dark, with normal and larger text, or on any kind of weather card. It can't judge words on a photo, so those were measured: the lowest contrast is 5.43 to 1 at the top of Home, and 4.53 to 1 for the bus card's large heading.
- Not tested: a real phone, a real screen reader, 200% zoom, and other browsers (Safari, Firefox, and KakaoTalk's). Nobody has seen Chrome's own window for adding this app, or whether a phone cuts the name short under the icon. No real alert for Buena Park has shown in the app yet: there was none on December 22, 2026.

## Waiting on Dan
1. The check on his phone (Android, Chrome):
   1. Open https://danielyoonwrites.github.io/my-buena-park. The lake photo should be at the top, with the search box, the red 911 bar, and all eight colored buttons under it.
   2. Scroll to "When is the next bus?" and tap Find stops near me. When Chrome asks for his location, allow it. The closest stops should be listed first. If he's too far from Buena Park, a message says so, and he can pick a street instead.
   3. Tap a stop, then tap Text OCTA. A text message should open with the stop number filled in. It isn't sent until he sends it.
   4. Tap Home, scroll to the last card, "Keep this app on your phone," and tap Add to home screen. Chrome's own window should open: tap Install. If numbered steps show instead, they do the same thing. If the card isn't there, close the page, wait 10 minutes, and open it again: Chrome can keep the old page that long.
   5. Find the lake icon on his home screen, or among all his apps, and open it. The app should fill the screen, with no address bar.
   6. Without internet: swipe down from the top right of the screen, tap Airplane mode, and make sure Wi-Fi is off too. Open the app from its icon. It should open as usual. Then turn Airplane mode off.
2. The weather card, once pull request 186 is merged:
   1. Wait 10 minutes after merging, and open https://danielyoonwrites.github.io/my-buena-park. Under "This week," swipe the cards to the left. After the trash card comes the weather card. On a quiet day it says "No weather alerts for Buena Park right now" and when it checked. If a card about El Niño is still there, it's the old page: close it, wait a few minutes, and open it again.
   2. On that card, tap forecast.weather.gov, the Weather Service's own page for Buena Park. Alerts are in a red box there, "Hazardous Weather Conditions," above "Current conditions at." The box and the app should agree: no red box means no alerts. Two things on that page aren't alerts, so the app leaves them out: an "Outlook" inside the red box, and the link "Graphical Hazardous Weather Outlook" near the top.

## What runs out, and when
Each list stops on its last day, and the app keeps the link to the official page.
- City news: January 31, 2027.
- Bus times: February 13, 2027.
- Library events: February 16, 2027.
- Library closures: January 3, 2028.
- Phone numbers, addresses, and links have no end date. Read them again every few months. The library is in a temporary building during its renovation, so its address and hours come first.

## Next, in Dan's order (December 22, 2026)
**Search that works in all three languages.** Tested on the live app that day, with 20 everyday words Claude picked for things the app already has: it found 9 in English, 2 in Spanish, and 4 in Korean. In English it missed trash day, pothole, couch, events, library hours, permit, earthquake, sandbags, batteries, fire station, and volunteer. None of the 20 services has a Spanish or Korean name yet. The plan: everyday words for each thing, small typos and missing accents forgiven, and the services in all three languages, with every phrase compared to official pages and translated back by a separate checker.

## Known gaps
- City events aren't in the app. It links to the city's calendar, where no feed was found.
- Train times aren't in the app. Metrolink has a free schedule file, https://metrolinktrains.com/about/gtfs/. Its live data needs a key, which must never go in the page's code.
- Spanish and Korean are Claude's translations and need a native reader. A separate checker has translated the weather alerts and the card for the icon back to English. The rest of the app hasn't had that yet. Group names, services, and event and news titles are in English, as on the official pages. Some entries leave out details the English has.
- 16 Saturday trips on Route 30 differ by up to 3 minutes between OCTA's schedule file and its printed timetable. The app uses the file. Nobody has found out which is right.
- Not fully a template yet: some Buena Park details are still inside `index.html` (the name, the opening photo's address, the City Hall number in "Nothing matched," the fire services link, the trash delay rules, and the pack's name), and the icon and `manifest.webmanifest` are this city's. Fix these before adding a second city.
- The service clubs come from the city's phone directory and haven't been confirmed on their own sites. The app says so in English.
- Bus times stop on February 13, 2027, unless someone updates the file. The website's daily publish run might do it by itself. Whether GitHub's computers can reach OCTA's file is untested.
