# David and Goliath: decisions

Each decision with its reason, oldest first. Only add to this file; if a decision changes, add a new entry that says which one it replaces.

## In force (December 15, 2026)

Every decision below that still holds, one line each; it's rewritten at each handoff. The log under it has each one with its reason, and is only added to.

- December 15, 2026: a simple game where you pull back and let go to knock Goliath down with a stone, made its own: nothing taken from Angry Birds but the idea (Dan's request).
- December 15, 2026: drag back and let go, drawn as David's sling whirling over his head (Dan's "Drag and let go").
- December 15, 2026: for young kids, about 4 to 8: big targets, simple levels, no "you lose" screen (Dan's "Young kids").
- December 15, 2026: a hidden page on the website, https://danielyoonwrites.github.io/david-and-goliath, not linked from Home or Projects and not listed in search engines (Dan's "a").
- December 15, 2026: the gentle ending: Goliath falls on his face and the game stops there (Claude's choice, shown to Dan with the pull request).
- December 15, 2026: five stones a level, a generous circle for the head, the aiming dots, Matter.js for the physics, the look, the words, the sounds, and the working name "David and Goliath" (Claude's choices, shown to Dan in screenshots with pull request 159). The five levels became ten (next line).
- December 15, 2026: ten levels: five more where Goliath walks or jumps, and piles that are really in the way on every level but the first, levels 2 to 5 reworked too (Dan's request, and his "Rework levels 2 to 5").
- December 15, 2026: how the obstacles work: piles about as high as Goliath's head, checked to block at least a fifth of winning throws; a jar about one and a half times as heavy as the stone; stone walls that don't move; dots that stop at a pile; slow walking and jumping; jars that pass in front of a moving Goliath; jars held still while nothing moves (Claude's choices, shown to Dan in screenshots with the pull request).

## Log (oldest first)

### December 15, 2026: a game like Angry Birds' idea, made its own
- Dan asked: "is it possible to make a simple game, similar to angry birds mechanic, maybe we can change it a little if that is copyrighted, but for David and Goliath, trying to take down Goliath with a stone".
- Decision: yes. Pull back, let go, and knock things down, set in the Valley of Elah. Nothing from Angry Birds: no birds or pigs, no Y-shaped slingshot, none of its art, sounds, names or levels.
- Why: the U.S. Copyright Office appears to say copyright protects a game's art and text, not its idea or way of playing (seen only in search results; `SPEC.md`, "Not verified"). Not legal advice.

### December 15, 2026: drag and let go, with David's sling
- Dan's answer: "Drag and let go".
- Decision: the finger pulls back anywhere on the screen and lets go; the stone flies the opposite way. It's drawn as a sling whirling over David's head (1 Samuel 17:40 says "sling"), not a slingshot.
- Why: the easiest way to aim on a phone. The sling makes it look like the story, and unlike Angry Birds.
- Turned down: tap to time a sling that spins by itself (more like a real sling, but harder to aim, and untested on a phone).

### December 15, 2026: for young kids
- Dan's answer: "Young kids".
- Decision: for about 4 to 8. Big targets, a head circle bigger than the drawn head, dots that show where the stone will go, and no "you lose" screen: after five misses, five more stones.
- Why: a game about a Bible story fits young kids and families best, and a simple game gets onto Dan's phone soonest.
- Turned down: older kids and grown-ups (harder levels, a score, stars for fewer stones); both, with an easy and a hard mode (about twice the building and testing).

### December 15, 2026: a check for games like it
- Dan asked: "also can you check to see if a game like this is already on the market?"
- Found: several David and Goliath sling games seem to exist, on Google Play, the App Store and the web, seen only in search results (`SPEC.md`, "Not verified"). None found was described as free, without ads, for young kids and played in a phone's browser.
- What it means (Claude's reading, given to Dan): the idea isn't new. That would matter for selling it in an app store, and much less for a free game his kids play from a link. Dan then chose where it lives (below), so the build went ahead.

### December 15, 2026: a hidden page on the website
- Dan's answer: "a".
- Decision: its own link, https://danielyoonwrites.github.io/david-and-goliath, not shown on Home or Projects, and a `noindex` line so search engines don't list it, like the job search helper. His family plays it first; he puts it on Projects whenever he's happy with it.
- Turned down: on the Projects page right away (visitors would see it before his kids tested it).

### December 15, 2026: Claude's choices, shown with the first version
- The gentle ending: when hit, Goliath wobbles, drops his spear and falls on his face (1 Samuel 17:49). No blood, and nothing from the rest of the chapter, because the players are 4 to 8. Dan, as a pastor, may want it told differently.
- Five levels and five stones a level (the five smooth stones of 17:40). Every level can be won with one stone.
- The physics library Matter.js 0.20.0 (MIT license), copied into `vendor/`, so there's no build step: knocking jars over needs real physics, and writing it by hand would be slower and buggier. Turned down: planck.js (also MIT; more than this game needs).
- Its own look, not Moon jar: bright enough for kids, drawn in code with no image files. Words kept few and short for a grown-up to read aloud, with no exclamation marks, in the website's voice.
- Sounds made by the browser (no files), on by default, with a button to turn them off.
- The working name "David and Goliath" and the folder name `david-and-goliath/`.

### December 15, 2026: more levels, with a Goliath who moves and piles that are in the way
- Dan asked, after playing the first version: "Maybe add a few more levels with Goliath jumping up and down or moving back and forth, the jars in front don't do much of an obstacle".
- Claude's finding: he was right. The stone leaves the sling above David's head and climbs toward Goliath's head, so a pile shorter than about 175 units could never be in its way, and the jars were lighter than the stone, so it shoved through. A check with the piles taken out showed the same number of winning throws on most levels.
- Claude asked whether to rework levels 2 to 5 too. Dan's answer: "Rework levels 2 to 5".
- Decision: ten levels. Levels 2 to 5 rebuilt with piles that are in the way; levels 6 to 10 new, with Goliath walking back and forth, jumping, or both, each behind a pile. Still for young kids: the big head circle, the dots and five stones a level stay, and every level can be won with one stone.
- Turned down: leaving levels 2 to 5 as they were and making only the new levels harder.
- This replaces the five levels in "Claude's choices, shown with the first version" (the five stones a level stay).

### December 15, 2026: how the obstacles work (Claude's choices, shown with the pull request)
- Piles about as high as Goliath's head, standing close in front of him, so the easy straight throw hits them; a child throws higher, or knocks jars off first. The saved check makes each pile block at least a fifth of the throws that would win with nothing there (today 31% to 50%), so they can't quietly stop mattering again.
- Weights: the stone made twice as heavy, so a jar is about one and a half times the stone. A pile stops a stone, but a hard throw near the top of a stack knocks jars flying (about three jars on level 2). With the jars three times the stone, the first try, a hard throw moved almost nothing.
- Level 2 is one stack of six jars, not two columns: two columns blocked as well, but a stone couldn't knock them over.
- Gray stone walls that don't move (levels 3, 7 and 10), so some obstacles must be thrown over, not knocked down.
- The aiming dots stop where the stone would first hit something, so a child sees when a pile is in the way.
- Goliath moves slowly: he walks 45 to 60 units each way and back every 7 or 8 seconds, and jumps 55 to 70 units high every 2.5 to 2.8 seconds, with a shadow, a puff and a soft stomp. The saved check tries each moving level at six moments, and each must have ways to win.
- A moving Goliath doesn't bump jars and wood (they pass in front of him): a check found he could shove a fallen jar into a pile.
- Jars and wood are held exactly still while nothing is moving and no stone flies, and every throw wakes them. The physics library's piles slid apart a few units over half a minute, and trembled after a hit, which a child would see while aiming. The library's own "sleeping" left a jar asleep in mid-air in a check, so the game uses its own rule, and the saved check makes sure no held jar is in mid-air.
- A stone that has come down rolls to a stop quickly, so the next stone is ready in about two seconds instead of up to seven.

