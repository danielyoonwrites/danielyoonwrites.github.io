# My Buena Park: spec

## Who it's for
Anyone who needs something from the city and doesn't want to hunt for it: who to call, when the next bus is due, whether a holiday moved trash day. It should be simple enough for an older adult to follow, on a phone first.

It's built as a template. A later city gets its own "city pack" (one file of facts) and is named "My" plus the city's name.

## Rules
- Every fact comes from an official city, library, school, or agency page that was opened, with its link and the date it was checked. Weather alerts are the one live part, with the time they were checked.
- When two official pages disagree, go by the one closest to the source: a department's own page over the city's phone directory, and OCTA's schedule over Metrolink's note about buses.
- 911 stays alone in its own red bar on every screen: under the search box on Home, and under the screen's name everywhere else. It's in view as soon as a screen opens, on a phone held sideways too. Red is only for 911.
- No payments, accounts, sign-ins, or personal information. Every official action opens the official page. The city's request form has a robot check, so the app never fills it in or sends it.
- No city seal or logo. "Unofficial" and "Not affiliated with the City of Buena Park" stay visible.
- Don't scrape the city's site. Open a page to read it, and never copy pages in bulk.
- The app never sends anything to a phone. It shows weather alerts only while Home is open, and About says not to count on it for a warning.
- Civic groups are listed by need. The app doesn't rank or endorse anyone.
- Old news takes itself down: anything that stops being true on its own has a last day in the city pack.

## Screens
The top of every screen has "Unofficial," a button for larger text (A+), the three languages, and the screen's name. A bar stays at the bottom: Home, Bus, Phone, and Report. Every screen but Home also has a way back at the top left. On a bus screen it goes back to the stops.
1. Home: a photo with the date and the app's name on it, search, 911, eight colored buttons, "This week" (any holiday trash delay, and the weather), a card for the next bus, whose button looks for stops nearby right away, and, on a phone, a card that adds the app to its home screen. A weather warning goes right under 911, above the buttons.
2. Phone numbers: 988, the Suicide and Crisis Lifeline, then 11 local numbers, City Hall's with its hours or the day it opens again after a holiday, and the three fire stations that serve the city.
3. Report a problem: 11 choices that open to show who to contact.
4. Getting around: bus times, the Metrolink station and the buses that stop there, and senior rides.
5. Library: where it is during the renovation, hours, the next five holiday changes, catalog, and calendar.
6. Events and news: the next five library events, a link to the city's calendar, and recent city news.
7. Civic groups: under five needs (have a say, be ready for disasters, food and housing help, students and families, service clubs and veterans).
8. All services: 20 services, from A to Z in each language.
9. About this app: unofficial notice, who made it, how to report a mistake, sources, photos, accessibility, and languages.

Add to home screen, with the steps for iPhones and Android phones, opens from Home's last card and from About.

Bus times opens from the bar, from Home's bus card, and from Getting around. It's one step per screen: find a stop (by location, street, or search), pick the cross street, pick the direction, then see that stop's next buses and every time for a day.

## The opening screen
- All eight buttons fit on the first screen, because the photo gives up height on a short phone. Measured from 344 pixels wide: the window has to be at least 604 pixels tall in English and Korean, and 732 in Spanish. With larger text, the buttons go two across and need some scrolling.
- On a phone held sideways, 911 moves beside the search box and the bar gets thinner, so nothing covers 911.
- White words on a photo need a contrast of at least 4.5 to 1. The dark fade behind them is sized to the words, so it follows larger text and longer languages.
- On a computer, the photo is a card with rounded corners, and the bar floats.

## Search
- The box at the top of Home finds 50 things by everyday words, in English, Spanish, and Korean: the app's own screens, services, problems to report, civic groups, and phone numbers. "Couch" finds the pickup for large items, "pothole" finds the street department, and "쓰레기 버리는 날" finds trash day.
- It runs on the phone, with no AI and no outside search service. So it works without internet, and what someone types stays on the phone. One link can take the words along, "Search the city's website," and only when someone taps it.
- How the words count:
  - One word that points to something is enough. "How much is a passport for a baby" finds passports.
  - Words the app doesn't know count for nothing, so a long question still works.
  - General words, like "license" and "broken," count only when everything typed fits. "License" finds the business license, and "dog license" doesn't.
  - Small words, like "how" and "my," count only inside a phrase, like "things to do."
  - A few words are about something the app doesn't have, like "airport." They count against, so "airport ride" doesn't find the senior rides.
- What it forgives: small typing mistakes, spelling by ear ("bibienda," "umo"), missing accents, one or many ("computer," "computers"), other endings ("inspectors," "quemando"), and Korean words that run together, end in "을" or "에," or show respect ("넘어지셨어요"). While someone is still typing, the beginning of a word is enough. Words in another language work too, whatever language the app is in.
- Someone in trouble comes first:
  - 911 is on top when someone types what it's for, like a fire or a heart attack. 988 is on top for suicide and depression, and the gas company for a smell of gas, with nothing after 988 or the gas company, not even City Hall. The red 911 bar stays above them all.
  - Whatever else is typed, those three stay on the list. "I can't find my son at the library" shows 911 and then the library, and "fire at the airport" shows 911, although the app has nothing about airports.
  - Anyone can be the one in trouble: "mom fell," "he fell," and "my roommate fell" are the same.
  - Word order counts where it has to. "I lost my son" is 911, and "my son lost his library card" is the library.
  - Everyday phrases that only sound like an emergency don't count, like a water gun, a flu shot, or fighting a parking ticket. A few others still show 911, like "stroke rehab." That's on purpose: missing a real one is worse.
- When nothing fits, the app says so. It says when to call 911 and 988 first, because no word list has every way to say that something is wrong. Then come City Hall's number, its hours or the day it opens again after a holiday, and the link to the city's search. Under other results there's the same card without 911 and 988. The city's search finds next to nothing in Spanish or Korean, so for those words its box opens empty, ready for English ones.
- A service or an office has the name that an official page in that language gives it, when there is one. The English name is under it, because the page it opens is in English.

## The photos
Both are from Flickr, under Creative Commons licenses that allow a changed copy. The license asks for credit, a link to the license, and a note of what was changed. That's at the bottom of Home and in About. On the website, every page that shows the app's picture credits the lake photo too, because the picture shows it: Home, the Projects page, and the three themes.
- Home: "Ralph B Clark Park," by Fido, July 21, 2011, CC BY 2.0, https://www.flickr.com/photos/elfidomx/5964341533. Cropped to leave out a person at the right edge, and brightened. One tiny figure on the far shore can't be recognized. About half of the park is in Fullerton. Its only lake on the Census Bureau's 2025 map is inside Buena Park.
- The bus card: "Buena Park Station," by Adam Moss, October 5, 2016, CC BY-SA 2.0, https://www.flickr.com/photos/roadgeek/30250652672. Cropped to the sign, because the rest shows a person. A changed copy keeps the same license.
- A new photo needs a license that allows changes, its page opened and read, and nobody recognizable in it. Unsplash and Wikimedia Commons turn away programs like Claude, so a person has to look there.

## The icon
- It's a small drawing of the lake photo at the top of the app: three trees and their reflection. It has no words, because the phone writes the name under it. It has nothing from the city's logo (a ring, a clock tower, palm trees, clouds, and gold letters), and no red, which is only for 911.
- `icons/icon.svg` is the drawing. The pictures beside it are made from it: 180 pixels for iPhones, 192 and 512 for Android. They have square corners and no see-through parts, because the phone cuts the shape itself. After a change, draw it in Chromium at each size, save each as a solid PNG, and run `scripts/stamp.mjs`.
- `manifest.webmanifest` tells Chrome the name, the icons, and how the app opens. Never change its `id`: with another one, phones would see a different app.
- Home's last card shows on phones and tablets only. Its button opens Chrome's own window for adding an app, once Chrome has offered it. Until then, and on iPhones, which never offer it, the button opens the steps. The button names in the steps are Apple's and Google's own, from their help pages in each language, and the page is linked under them. On a computer, About opens the steps for both kinds of phone.
- The card goes away once the app is on the phone, and comes back when Chrome offers it again. In Safari on an iPhone, nothing tells the page that the app was added, so the card stays there.

## Opening without internet
- `sw.js` keeps a copy of the app in the browser from the first visit, whether or not someone adds the icon. The copy has everything in the app: the facts, the bus times, the photos, and the lettering. Weather alerts and links to other sites still need internet.
- Each time the app opens, it looks for the newest version first. If all of it arrives within 4 seconds, that one opens, so a correction shows right away. If not, the last whole version opens, and the new one is there the next time.
- A copy is a whole version or nothing. The last one stays until all of the new one is in, even on a phone with no room left, and a page that's still open during an update keeps its own files.
- The copy can only help. If a phone has no room for one, or can't read it, the app opens from the internet as usual.
- To take the app down one day, publish a page that says so in its place. If the page were only deleted, phones would keep opening their copy.

## Weather alerts
- They come from the National Weather Service's public feed, which needs no key. Every five minutes while Home is open, and when it comes back into view, the phone asks what covers a spot in the middle of the city (https://api.weather.gov/alerts/active?point=33.8675,-117.9981), and what covers any part of Orange County (https://api.weather.gov/alerts/active?zone=CAC059). From the county's answer the app takes only storms whose shape touches the city, because a storm can cross one end of the city and miss the middle. Alerts for the coast alone are left out.
- It asks about the city, never about the person or where they are, and it saves nothing.
- A Warning goes right under the 911 bar, in amber, and 911 never moves. A Watch, an Advisory, a Statement, or an Alert goes first in "This week." A kind the app doesn't know goes on top, with its text already open.
- Each card has the name, the time, the Weather Service's own short line (in English only), what the level means, a note if only part of the city is covered, and a fold-out with what to do and the full official text. The meanings follow the Weather Service's own: https://www.weather.gov/safety/flood-watch-warning.
- The app gives an end time only when the Weather Service gives one. Some alerts have none, just the time the message itself runs out, and that's often not the time in its words. For those, the app says when it was issued, as the Weather Service does, and shows the official headline.
- Tests, outlooks, and forecasts are left out, and so is anything canceled, replaced, or over.
- "No weather alerts" is never more than ten minutes old. If the app can't ask, or the answer makes no sense, or the Weather Service's own list is more than an hour old, Home says it couldn't check and links to the forecast page. It tries again in a minute, and any alert it already knows stays until it ends.
- An end at midnight shows as 11:59 p.m. the day before, because "until Thursday, 12:00 a.m." reads like Thursday night. Noon says noon.
- Spanish uses the Weather Service's own names: its dictionary (https://www.weather.gov/mfl/EngSpaDict), its one-page list for wind, temperature, and visibility (https://www.weather.gov/media/hazardsimplification/HazSimp%201-Pager%20NPW%20Spanish.pdf), its pages about tornadoes, heat, and hurricanes (https://www.weather.gov/wrn/tornado-espanol-sm, https://www.weather.gov/wrn/heat-espanol-sm, and https://www.weather.gov/wrn/hurricane-espanol-sm), its translation site (https://www.weather.gov/translate/), and its office in Mobile, Alabama (https://www.weather.gov/mob/translation). No Korean names were found on its pages, so Korean says what kind of weather it is.
- In both, the English name comes too, because official Spanish isn't the same everywhere. The Weather Service says "aviso" for a warning and "advertencia" for an advisory. The federal wording for alerts sent to phones says "advertencia" for a warning (https://www.govinfo.gov/content/pkg/FR-2025-12-10/pdf/2025-22434.pdf, page 57335).
- The city pack's `weather` part has the spot, the county's code, the public forecast page for the same spot, and the corners of the city's edge, from the Census Bureau's 2025 map.

## Bus times
- 381 OC Bus stops in and near Buena Park, up to half a mile past the city's edges, from OCTA's public schedule file, https://octa.net/current/google_transit.zip, linked from https://octa.net/about/about-octa/open-data.
- They're scheduled times, and the app says so, with OCTA's own advice to be at the stop at least 10 minutes early. For the live time, it shows how to text OCTA.
- Location is used on the phone only. The app never saves or sends it.
- When the schedule ends, the app shows no times at all instead of old ones.
- OCTA owns the data and gives no warranty. Its terms, https://www.octa.net/about/about-octa/terms-of-use, allow non-commercial use, so the app stays free. If anyone ever pays for it, OCTA's written permission comes first.

## How the code works
- `index.html` is the whole app. `C` is the city pack. `T` holds the interface text in three languages. `SCREENS` lists the eight buttons, with each one's icon and color, and `TABS` lists the bar at the bottom.
- `views` has one function per screen. `render()` draws the screen named after the `#` in the address, like `#numbers` or `#stop/0784`, and the top, the bar, and the bottom around it. A screen can set `top` to change its name and its way back.
- `t("key")` gets interface text, and `L(object)` picks the language from `{en, es, ko}`. Both fall back to English. In the page's HTML, `data-t="key"` fills in the text, and `data-a="key"` fills in the label a screen reader says. `esc()` makes text from a city pack safe to put on the page: always use it.
- Everything that can be found has `find`: its everyday words in each language, with commas between them. A `+` joins words that count only together, in any order, so "lot+size" isn't found by "size." A `>` joins words that come one right after the other, like "lost>WHO." `WHO` in a phrase stands for any person: mom, he, a friend. The app's own screens have their words in `OWN`, and the rest is in the city pack.
- `search()` decides what fits and puts it in order, by the rules under "Search" above. `meant()` works out which listed words a typed one stands for: the same word, another form of it, one that it's the beginning of, or one with a small mistake. `pick()` finds the listed words inside a Korean word, and `asPast()` turns the respectful form of a Korean verb into the plain one. `SMALL` has the small words, `WEAK` the general ones, `OTHER` the ones that count against, and `EVERYDAY` the phrases that only sound like an emergency.
- `hall()` gives City Hall's hours, or the day it opens again after a holiday.
- `from(url, day)` prints the small "From: site, checked date" line. Without a day it uses the pack's own `checked` date. `credit(photo)` prints a photo's credit.
- `still(item)` is true through the item's `until` day. City news uses it.
- `cityNow()` reads the clock in Buena Park, wherever the phone is, and `today()` is the date there. A bus at 12:24 a.m. belongs to the day before, so it's stored as minute 1464.
- `keepUp()` runs every 20 seconds and whenever the app comes back into view. It updates the bus times, asks about the weather if it's time to, and draws Home again when the date has changed.
- `askWeather()` asks the Weather Service, `readWarning()` takes what a card needs from one alert, and `drawWeather()` puts the cards on Home, only when something changed. What's open or in use stays that way. `NAMES` has the Spanish and Korean for each kind. A kind that isn't there shows its official English name.
- `seek` remembers that Home's bus card was tapped, so the bus screen starts looking for stops once its times have loaded.
- `offer` holds Chrome's offer to add the app, until a tap uses it. `kept` is true once the app is on the phone. `showOffer()` shows or hides the card and the button to match.
- Three settings are saved, in the visitor's browser: `mbp-lang` (language), `mbp-big` (larger text), and `mbp-kept` (the app is on this phone).

## Keep it current
Run the checks: `node my-buena-park/tests/check.mjs`. They print the last day each list covers. After that day the app leaves the item out and keeps the link to the official page, so nothing old shows. To add more:
- Library events: open https://www.buenaparklibrary.org/calendar?month=2027-02 (with the month you need) and add each event's page and title, except closures and board meetings.
- City news: open https://www.buenapark.com/newslist.php and add the newest items, each with the last day it matters as `until`.
- City Hall's holidays: its hours are on https://www.buenapark.com/residents/contact_city_hall.php. That page also says "2027 City Hall Schedule," but on December 22, 2026, those words had no link, and https://www.buenapark.com/city_departments/human_resources/employee_labor_relations/current_calendars.php had only the 2026 calendar. When the 2027 one is there, add each time that City Hall closes on a Monday, Tuesday, Wednesday, or Thursday to `closed` under `cityHall` in the city pack.
- Search words: anything new needs `find` words in all three languages, unless something with the same phone number or page already has them. The checks say what's missing. When a search leads to the wrong thing, add the typed words to the right one. If one ordinary word inside a longer phrase leads there, join the phrase with `+`, or with `>` if the order matters. If a word looks like one the app knows but means something it doesn't have, add it to `OTHER`.
- Before keeping a change to the search words, run the checks. `tests/searches.json` has about 2,800 searches in three groups: "trouble" has to lead to help, "everyday" mustn't lead to 911 or 988, and "first" lists what each search has to find first (under "", nothing). A word that's added for one thing can hide or move another, and these show it. When a search that someone really typed goes wrong, fix it, and add it there.
- Links: open every one in a real browser and read what it says. A dead page can still answer as if it were fine: the city's own request page still links to an old planning form that opens and says it "does not exist."
- Change the pack's `checked` date only after reading every page in the pack again.
- After changing any file, run `node my-buena-park/scripts/stamp.mjs`. It puts a stamp after the name of every file that the app names, like `buena-park.js?v=a9db3351`, worked out from what's in the file. Phones that keep a copy ask for a file again only when its stamp has changed, and they use the stamp to tell whether the right file arrived. The checks fail until the stamps are right.
- If Home changes a lot, take the app's picture on the website again: `images/projects/my-buena-park.webp`, 484 by 760 pixels.

## Update the bus times
Once OCTA's next schedule has started (the current one ends February 13, 2027):
1. Download https://octa.net/current/google_transit.zip.
2. Run `node my-buena-park/scripts/build-bus.mjs buena-park path/to/google_transit.zip`.
3. Read what it prints. Today should be inside the dates it covers. Each "different schedule" date should be a holiday on https://www.octa.net/getting-around/bus/oc-bus/routes-and-schedules/holiday-schedules, because the app tells people it is.
4. In `tests/check.mjs`, replace the Route 29 times and the test dates, from OCTA's new printed timetable, https://www.octa.net/ebusbook/routepdf/route029.pdf. Copy them from the PDF, not from the schedule file: they're a separate answer key.
5. Run the checks. They also fail if different routes now stop at the train station. If so, fix `buses` under `transit.station` in the city pack.
6. Open the OCTA pages linked under `transit.bus` in the city pack again, then change the `checked` date there.

## Not in it
No AI, no polls, no accounts, no alerts sent to phones, no live bus times, no map, no saved stops.
