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

## December 23, 2026: it becomes a site for parents, and anyone can write a note
- Dan's idea: "add a review or note feature. Kinda like letterbox, but the main thing is that what if this was for parents finding something for their kids to watch." Asked who should write the notes, he chose "C": anyone. Claude had recommended parents he invites. Turned down: only invited parents; only himself.
- Known before he chose: Common Sense Media has parent reviews with filters for age, interest and streaming service (its App Store page), and TV Tantrum scores 950+ kids' shows for stimulation (seen in search results only). C starts out empty, and somebody has to read the notes.
- So, Claude's suggestions, not decided: most of a note is taps, not writing; notes are read before they show; a child's age, never a name.
- No stimulation score that sounds scientific: a 2024 review of 15 studies (PMC11044375) found conflicting results on pacing, and a study of 218 children aged 4 to 7 (PMC8392582) found no effect from pacing. Parents say what they saw instead.
- The feed has no age ratings, so ages need a second source (TMDB has them, from its forum, seen in search results only).

## December 23, 2026: the airport look goes
Dan: "i don't know about the generic look and color." Two new looks were drawn for him to choose between, from the design notes in his wiki: Korean patchwork (jogakbo) and Quiet.

## December 23, 2026: the look is Quiet
- Dan's choice: "b", from two mock-ups. Turned down: Korean patchwork, which Claude had recommended.
- Thrown away: the airport look, the calendar as the main screen, titles for grown-ups, the movies/shows filter.
- Changed from the mock-up: the sentence said "any age," which could read as "right for any age" while PG titles were in it. It says "the family" now. Claude also added "See all" with a search, because swiping through every title one by one is slow.
- The page goes first, then the notes, so no note button shows until notes work.

## December 23, 2026: no official age rating, no showing
- Claude's rule, because a guess here could put a grown-up cartoon in front of a child. The feed has no ratings, and its family and animation tags include *Black Butler* and *Blue Eye Samurai*.
- Ratings come from TMDB by title number. Turned down: Apple's store lookup, which gave nothing for movies, refused some requests, and matches only by name.

## December 23, 2026: could it make money? (open)
- Dan: "i would like the site to make money in the future." Not decided: free for now, or paid from the start.
- Costs, seen in search results only: TMDB staff say a published app may use the free key while it earns nothing, and that "as soon as you decide to earn some revenue" it needs the commercial plan, $149 a month. Its API terms also count intended use. Movie of the Night allows commercial use on every plan, the free one too. Watchmode's paid plans start at $349 a month.
- So: no ads, affiliate links or fees on this page before TMDB's paid plan is in place.

## December 23, 2026: free for now
- Dan's answer to "A, free for now" (Claude's pick) or "B, built to earn from the start": "ok lets do that." Turned down: paying TMDB $149 a month before anyone uses it.
- The test: about 10 parents try it for two weeks. If several come back without a reminder, money is worth another look.
- Before he checks TMDB's box ("exclusively for personal, non-commercial purposes"), he asks TMDB whether a free public page fits, since he may want to earn from it later.

## December 23, 2026: what the real ratings showed
- TMDB says its data is 100% user contributed (its guidelines, search results only), so the footer says a rating can be wrong and to check it on the service.
- The first screen was sorted by audience score, which put *It's a Wonderful Life* first. Animated titles and shows rated TV-Y or TV-Y7 go first now. The rest are still under "See all."
- Still loose: some family movies aren't for children (*Mr. Holmes*, *Holiday Baking Championship*). A rating can't tell; parents' notes could.
