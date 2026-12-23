# What can the kids watch? (what it does)

For parents in the United States who pay for a few streaming services and want something for their kids: what's leaving soon, what was just added, what's coming. Later, notes that any parent can write.

## The page
- **First screen:** a sentence with three purple parts to tap: who's watching, which services, and leaving soon, just added or coming soon. Under it, up to 12 posters to swipe, one in front at a time, with its name, last day, age rating and a button that opens it on the service.
- **See all:** every title that fits, by day, 24 at a time, with a search that looks in all three lists.
- **One title:** where it is and until when, what it's about, and what its age rating means.
- A title on two services is one card with both places.
- Choices stay in the browser. Light and dark.

## Which titles
- Kept by the updater: titles tagged family or animation. That tag is loose (it includes *Field of Dreams* and *Black Butler*), so the age rating decides.
- **A title with no official rating is never shown.** Nor is one rated PG-13, TV-14, R, TV-MA or NC-17. When a title has several ratings, the strictest counts.
- The family: TV-Y, G, TV-G, TV-Y7, PG, TV-PG. Little ones: TV-Y, G, TV-G. Ages 7 and up: TV-Y7, G, TV-G.
- An official rating isn't a promise that a show is calm or a good fit. The page makes no claim about that.

## Where it comes from
- **Dates, links, posters:** Streaming Availability API (Movie of the Night). Coming: only Netflix, Prime Video, Disney+, HBO Max, Apple TV. Leaving: nothing for Disney+ and Apple TV. At most 31 days ahead. Coming isn't complete (`DECISIONS.md`, "how good the dates are").
- **Age ratings:** TMDB, matched by its own number for each title, not by name. Kept 90 days, then asked for again (its terms allow six months at most, seen in search results).

## Rules for dates (each one is in the check)
- Coming: the date in Eastern time, except exactly midnight UTC, which is a bare date.
- Leaving: the last evening to watch, six hours before the cutoff, in Eastern time.
- A show is listed by season, because the API's date for a whole show is only its first episode to go.
- Left out: news, talk, live sports, and the newest season of a show still on the air, since those drop old episodes all the time. A real departure can be missed this way.

## Requests
1,000 a month, free. Each daily run spends its share of what's left, on the most overdue lists: Coming every day, Added every 2 days, Leaving every 4. If a list can't be refreshed, the old one stays, and the page says when it was last checked. One Disney+ request took 48 seconds on December 23, 2026, so each gets 75.

## The look
"Quiet" (Dan's choice, December 23, 2026): white, one color, plum `#6a2a62`, only for what you can tap, and one big poster at a time. One font, Atkinson Hyperlegible Next (SIL Open Font License, `fonts/LICENSE.txt`).
