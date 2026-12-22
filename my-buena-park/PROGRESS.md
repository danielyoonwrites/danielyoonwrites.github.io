# My Buena Park: progress (updated December 22, 2026)

The app: https://danielyoonwrites.github.io/my-buena-park. Read `SPEC.md`, `DECISIONS.md`, and `CLAUDE.md`.

## Where it stands
- Live, and first on the Projects page (newest first, root `DECISIONS.md`): all nine screens in three languages, and scheduled bus times for 381 stops. Made December 20 to 22, 2026, in a private repository, and moved here on December 22 (pull request 176).
- On December 22, 2026, every fact in the city pack but one was read again on its official page, and every link was opened in a real browser: 84 of 85 work. The last one, the school district's Collaborative page, asks visitors to prove they're human, so Claude can't read it. A person should be able to. Because of that one, the pack's `checked` date still says December 20.
- Tested in Chromium at phone size, December 22, 2026: `node my-buena-park/tests/check.mjs`, 192 checks passed. They cover every screen in three languages on a small phone with larger text, trash holidays, old news taking itself down, library hours and closures, bus times against OCTA's printed Route 29 timetable, and location (allowed, refused, not found, rough, and never saved or sent). To test the checks, 23 copies were broken on purpose, one way each, and all 23 are caught. An automated accessibility check (axe-core) found no problems on any screen, in each language, light and dark.
- Not tested: a real phone, a real screen reader, 200% zoom, and other browsers.

## Waiting on Dan
1. On his phone (Android, Chrome), open https://danielyoonwrites.github.io/my-buena-park, tap Getting around, then Find bus times, then Find stops near me, and allow location. It should list the closest stops first, or say he's outside the area. Then tap a stop, and tap Text OCTA: a text message should open with the stop number filled in. It isn't sent until he sends it.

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
- Not fully a template yet: some Buena Park details are still inside `index.html` (the name, the City Hall number in "Nothing matched," the fire services link, the trash delay rules, and the pack's name). Fix these before adding a second city.
- The service clubs come from the city's phone directory and haven't been confirmed on their own sites. The app says so in English.

## Next step
A new opening screen. Dan, December 22, 2026: "it looks very underwhelming when we open it, can we change it, maybe with a picture of buena park, and things like that to make it look like a real app people might want to use?" Three mock-ups are with him, with one question: which opening picture. Nothing in the app changes until he picks.

The layout is the same in all three. From top to bottom:
1. The picture, across the whole screen. On it: "Unofficial," larger text, the three languages, the date, and the app's name.
2. Search, over the picture's bottom edge.
3. 911, alone in its red bar.
4. The eight choices as colored buttons, four across.
5. "This week" as cards, then a card for the next bus.
6. A bar that stays at the bottom: Home, Bus, Phone, and Report.

The picture is 300 pixels tall, and shorter on a short phone, so all eight buttons fit on the first screen (measured from 360 by 640 pixels up). White words on a picture need a contrast of at least 4.5 to 1, so the picture is darkened behind them.

The pictures:
- A, Claude's pick: the lake at Ralph B. Clark Regional Park, by Fido, taken July 21, 2011, CC BY 2.0: https://www.flickr.com/photos/elfidomx/5964341533. About half of the park is in Fullerton, but the lake is inside Buena Park on the Census Bureau's 2025 map.
- B: a map of the city's streets, drawn from the Census Bureau's 2025 files, https://www2.census.gov/geo/tiger/TIGER2025/. They're free to use, and the Bureau asks to be named as the source: https://www2.census.gov/geo/pdfs/maps-data/data/tiger/tgrshp2025/TGRSHP2025_TechDoc_Ch1.pdf.
- C: Grand Avenue, around 1941, from the Orange County Archives, CC BY 2.0, with the line "Photo courtesy Orange County Archives": https://www.flickr.com/photos/ocarchives/48724404397.
- The next bus card, in all three: the "Buena Park" sign at the train station, by Adam Moss, CC BY-SA 2.0: https://www.flickr.com/photos/roadgeek/30250652672. It's cropped so that nobody is in it. A changed copy of this photo keeps the same license.
- In the app, every photo needs its credit, a link to its license, and a note of what was changed.
- Unsplash and Wikimedia Commons stop programs like Claude, so nothing here comes from them. A person can open both.

Other ideas, none chosen: let the website's daily publish run fetch new bus times by itself, so they don't stop on February 13, 2027 (whether GitHub's computers can reach OCTA's file is untested); a link checker; train times; a second city.
