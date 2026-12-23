# Streaming calendar: decisions

## December 23, 2026: movies and shows, no sports
Dan: "let's leave out sports, let's focus on movies, shows, and maybe calendars on what's coming in soon and what's leaving. Let's make a real site." Sports data by channel was thin or cost money.

## December 23, 2026: Movie of the Night's API
- Why: it lists what's coming and leaving, with dates and links, free for 1,000 requests a month. Dan made the account and saved the key.
- Turned down: Watchmode (the full leaving list starts at $349 a month, from search results); TMDB (no coming or leaving dates found).
- Not read: their Terms & Conditions, blocked from Claude's session. The README asks for a credit; the page has one. Their pricing page's words on keeping data and commercial use were seen only in search results.

## December 23, 2026: no server
GitHub refreshes the lists once a day as it publishes, so visitors never touch the API and the key stays secret. Turned down: a Cloudflare server (more to set up, nothing gained); committing the lists every day (over a megabyte each time).

## December 23, 2026: how good the dates are
- Right: Harry Potter (December 25) and Neuromancer (January 22, Apple's own page), once time zones were read properly.
- Compared with published lists for Netflix's January (seen in search results only): The Twin, Knives Out, 3 Body Problem, The Take and Ginny & Georgia match. Missing: Schindler's List, Blade Runner 2049, SCHOOLED! and The Body at the Mansion. Bride of the Barrier Master differs: January 20 here, January 6 there.
- So the page tells people to check the service.

## December 23, 2026: Claude's choices, for Dan to look over
The working name, the airport-sign look, the eight services, best rated first, opening with all services on.
