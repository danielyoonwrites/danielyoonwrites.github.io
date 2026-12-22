# My Buena Park: spec

## Who it's for
Anyone who needs something from the city and doesn't want to hunt for it: who to call, when the next bus is due, whether a holiday moved trash day. It should be simple enough for an older adult to follow, on a phone first.

It's built as a template. A later city gets its own "city pack" (one file of facts) and is named "My" plus the city's name.

## Rules
- Every fact comes from an official city, library, school, or agency page that was opened, with its link and the date it was checked.
- When two official pages disagree, go by the one closest to the source: a department's own page over the city's phone directory, and OCTA's schedule over Metrolink's note about buses.
- 911 stays alone in its red bar at the top of every screen, apart from every other number.
- No payments, accounts, sign-ins, or personal information. Every official action opens the official page. The city's request form has a robot check, so the app never fills it in or sends it.
- No city seal or logo. "Unofficial" and "Not affiliated with the City of Buena Park" stay visible.
- Don't scrape the city's site. Open a page to read it, and never copy pages in bulk.
- The app doesn't send emergency alerts of its own.
- Civic groups are listed by need. The app doesn't rank or endorse anyone.
- Old news takes itself down: anything that stops being true on its own has a last day in the city pack.

## Screens
Home has eight large tiles, a search box, and a "This week" section. Every other screen has a button back to Home.
1. Home: search, tiles, any holiday trash delay, and one city alert.
2. Phone numbers: 11 non-emergency numbers and the three fire stations that serve the city.
3. Report a problem: 10 choices that open to show who to contact.
4. Civic groups: under five needs (have a say, be ready for disasters, food and housing help, students and families, service clubs and veterans).
5. Events and news: the next five library events, a link to the city's calendar, and recent city news.
6. Getting around: bus times, the Metrolink station and the buses that stop there, and senior rides.
7. Library: where it is during the renovation, hours, the next five holiday changes, catalog, and calendar.
8. All services A to Z: 20 services.
9. About this app: unofficial notice, who made it, how to report a mistake, sources, accessibility, and languages.

Bus times opens from Getting around, one step per screen: find a stop (by location, street, or search), pick the cross street, pick the direction, then see that stop's next buses and every time for a day.

## Bus times
- 381 OC Bus stops in and near Buena Park, up to half a mile past the city's edges, from OCTA's public schedule file, https://octa.net/current/google_transit.zip, linked from https://octa.net/about/about-octa/open-data.
- They're scheduled times, and the app says so, with OCTA's own advice to be at the stop at least 10 minutes early. For the live time, it shows how to text OCTA.
- Location is used on the phone only. The app never saves or sends it.
- When the schedule ends, the app shows no times at all instead of old ones.
- OCTA owns the data and gives no warranty. Its terms, https://www.octa.net/about/about-octa/terms-of-use, allow non-commercial use, so the app stays free. If anyone ever pays for it, OCTA's written permission comes first.

## How the code works
- `index.html` is the whole app. `C` is the city pack. `T` holds the interface text in three languages. `views` has one function per screen. `render()` draws the screen named after the `#` in the address, like `#numbers` or `#stop/0784`.
- `t("key")` gets interface text, and `L(object)` picks the language from `{en, es, ko}`. Both fall back to English. `esc()` makes text from a city pack safe to put on the page: always use it.
- `from(url, day)` prints the small "From: site, checked date" line. Without a day it uses the pack's own `checked` date.
- `still(item)` is true through the item's `until` day. The alert and city news use it.
- `cityNow()` reads the clock in Buena Park, wherever the phone is. A bus at 12:24 a.m. belongs to the day before, so it's stored as minute 1464.
- Only two settings are saved, in the visitor's browser: `mbp-lang` (language) and `mbp-big` (larger text).

## Keep it current
Run the checks: `node my-buena-park/tests/check.mjs`. They print the last day each list covers. After that day the app leaves the item out and keeps the link to the official page, so nothing old shows. To add more:
- Library events: open https://www.buenaparklibrary.org/calendar?month=2027-02 (with the month you need) and add each event's page and title, except closures and board meetings.
- City news: open https://www.buenapark.com/newslist.php and add the newest items, each with the last day it matters as `until`.
- City alert: replace it, or let it run out.
- Links: open every one in a real browser and read what it says. A dead page can still answer as if it were fine: the city's own request page still links to an old planning form that opens and says it "does not exist."
- Change the pack's `checked` date only after reading every page in the pack again.
- Browsers keep a copy of each file for a while. After changing `cities/buena-park.js`, raise its `?v=` number in `index.html`. After changing `cities/buena-park-bus.js`, raise its number in the city pack (`transit.bus.data`), and then the pack's own.

## Update the bus times
Once OCTA's next schedule has started (the current one ends February 13, 2027):
1. Download https://octa.net/current/google_transit.zip.
2. Run `node my-buena-park/scripts/build-bus.mjs buena-park path/to/google_transit.zip`.
3. Read what it prints. Today should be inside the dates it covers. Each "different schedule" date should be a holiday on https://www.octa.net/getting-around/bus/oc-bus/routes-and-schedules/holiday-schedules, because the app tells people it is.
4. In `tests/check.mjs`, replace the Route 29 times and the test dates, from OCTA's new printed timetable, https://www.octa.net/ebusbook/routepdf/route029.pdf. Copy them from the PDF, not from the schedule file: they're a separate answer key.
5. Run the checks. They also fail if different routes now stop at the train station. If so, fix `buses` under `transit.station` in the city pack.
6. Open the OCTA pages linked under `transit.bus` in the city pack again, then change the `checked` date there.

## Not in it
No AI, no polls, no accounts, no live bus times, no map, no saved stops.
