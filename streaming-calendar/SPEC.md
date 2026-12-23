# Streaming calendar: what it does

For anyone in the United States who pays for a few streaming services and wants to know what to watch before it goes, and what's coming.

## The page
- Three lists: Coming, Leaving, Added. Each has a calendar; tap a day to see its titles, best rated first, 12 at a time.
- Pick your services (Netflix, Prime Video, Disney+, HBO Max, Apple TV, Hulu, Peacock, Paramount+), and movies, shows or both. Saved in the browser.
- "Find a title" looks through all three lists at once. It doesn't search everything a service has.
- Each title links to its page on the service.
- "No date yet" folds out under Coming.

## What the API can and can't tell (tested December 23, 2026)
- Coming: Netflix, Prime Video, Disney+, HBO Max, Apple TV only. The page says so for Hulu, Peacock and Paramount+.
- Leaving: nothing came back for Disney+ and Apple TV. The page says so.
- Both look at most 31 days ahead.
- Coming isn't complete. See `DECISIONS.md`, "how good the dates are."

## Rules for dates (each one is in the check)
- Coming: the date in Eastern time, except exactly midnight UTC, which is a bare date.
- Leaving: the last evening to watch, six hours before the cutoff, in Eastern time.
- A show is listed by season, because the API's date for a whole show is only its first episode to go.
- Left out: news and talk shows, and the newest season of a show still on the air, since those drop old episodes all the time. A real departure can be missed this way.
- Left out: live sports.

## Requests
1,000 a month, free. Each daily run spends its share of what's left, on the most overdue lists: Coming every day, Added every 2 days, Leaving every 4. If a list can't be refreshed, the old one stays, and the page says when it was last checked.

## The look
Airport signs: yellow, near-black, arrows for arriving and departing. Barlow, a free font (SIL Open Font License, `fonts/LICENSE.txt`). Light and dark.
