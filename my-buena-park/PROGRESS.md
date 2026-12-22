# My Buena Park: progress (updated December 22, 2026)

The app: https://danielyoonwrites.github.io/my-buena-park. Read `SPEC.md`, `DECISIONS.md`, and `CLAUDE.md`.

## Where it stands
- Live, and on Home and on the Projects page (newest first; the order now is in `.claude/rules/website.md`): all nine screens in three languages, and scheduled bus times for 381 stops. Made December 20 to 22, 2026, in a private repository, and moved here on December 22 (pull request 176).
- On December 22, 2026, every fact in the city pack but one was read again on its official page, and every link was opened in a real browser: 84 of 85 work. The last one, the school district's Collaborative page, asks visitors to prove they're human, so Claude can't read it. A person should be able to. Because of that one, the pack's `checked` date still says December 20.
- The opening screen has real photos, and every screen has a bar at the bottom: Home, Bus, Phone, and Report (pull request 179, December 22, 2026). What it has and why: `SPEC.md`, "The opening screen" and "The photos," and `DECISIONS.md`.
- Tested in Chromium on Claude's computer, December 22, 2026: `node my-buena-park/tests/check.mjs`, 230 checks passed. They cover every screen in three languages on a small phone with larger text, 911 in view on every screen (with a phone upright and sideways), the photos and their credits, trash holidays, old news taking itself down, library hours and closures, bus times against OCTA's printed Route 29 timetable, and location (allowed, refused, not found, rough, and never saved or sent).
- To test the checks, 45 copies were broken on purpose, one way each, and all 45 are caught.
- An automated accessibility check (axe-core) found no problems on any screen, in each language, light and dark, with normal and larger text. It can't judge words on a photo, so those were measured: the lowest contrast is 5.43 to 1 at the top of Home, and 4.53 to 1 for the bus card's large heading.
- Not tested: a real phone, a real screen reader, 200% zoom, and other browsers (Safari, Firefox, and KakaoTalk's).

## Waiting on Dan
1. The check on his phone (Android, Chrome):
   1. Open https://danielyoonwrites.github.io/my-buena-park. The lake photo should be at the top, with the search box, the red 911 bar, and all eight colored buttons under it. If the old blue top shows, pull the page down to refresh it.
   2. Scroll down to "When is the next bus?" and tap Find stops near me. When Chrome asks for his location, allow it.
   3. The closest stops should be listed first. If he's too far from Buena Park, a message says so, and he can pick a street instead.
   4. Tap a stop, then tap Text OCTA. A text message should open with the stop number filled in. It isn't sent until he sends it.

## What runs out, and when
Each list stops on its last day, and the app keeps the link to the official page.
- City alert (El Niño) and city news: January 31, 2027.
- Bus times: February 13, 2027.
- Library events: February 16, 2027.
- Library closures: January 3, 2028.
- Phone numbers, addresses, and links have no end date. Read them again every few months. The library is in a temporary building during its renovation, so its address and hours come first.

## Known gaps
- City events aren't in the app. It links to the city's calendar, where no feed was found.
- Train times aren't in the app. Metrolink has a free schedule file, https://metrolinktrains.com/about/gtfs/. Its live data needs a key, which must never go in the page's code.
- Spanish and Korean are draft translations and need a native reader. Group names, services, and event and news titles are in English, as on the official pages. Some entries leave out details the English has.
- Search on Home matches plain text inside names. It doesn't handle typos, and it can't find a service by its Spanish or Korean name.
- 16 Saturday trips on Route 30 differ by up to 3 minutes between OCTA's schedule file and its printed timetable. The app uses the file. Nobody has found out which is right.
- Not fully a template yet: some Buena Park details are still inside `index.html` (the name, the opening photo's address, the City Hall number in "Nothing matched," the fire services link, the trash delay rules, and the pack's name). Fix these before adding a second city.
- The service clubs come from the city's phone directory and haven't been confirmed on their own sites. The app says so in English.

## Next step
The check on Dan's phone. Nothing else is being built. Ideas, none chosen:
- An app icon, so the app can be added to a phone's home screen like other apps.
- Let the website's daily publish run fetch new bus times by itself, so they don't stop on February 13, 2027. Whether GitHub's computers can reach OCTA's file is untested.
- A link checker, train times, or a second city.
