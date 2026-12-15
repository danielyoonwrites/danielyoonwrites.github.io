# David and Goliath: decisions

Each decision with its reason, oldest first. Only add to this file; if a decision changes, add a new entry that says which one it replaces.

## In force (December 15, 2026)

Every decision below that still holds, one line each; it's rewritten at each handoff. The log under it has each one with its reason, and is only added to.

- December 15, 2026: a simple game where you pull back and let go to knock Goliath down with a stone, made its own: nothing taken from Angry Birds but the idea (Dan's request).
- December 15, 2026: drag back and let go, drawn as David's sling whirling over his head (Dan's "Drag and let go").
- December 15, 2026: for young kids, about 4 to 8: big targets, simple levels, no "you lose" screen (Dan's "Young kids").
- December 15, 2026: a hidden page on the website, https://danielyoonwrites.github.io/david-and-goliath, not linked from Home or Projects and not listed in search engines (Dan's "a").
- December 15, 2026: the gentle ending: Goliath falls on his face and the game stops there (Claude's choice, shown to Dan with the pull request).
- December 15, 2026: five levels, five stones a level, a generous circle for the head, the aiming dots, Matter.js for the physics, the look, the words, the sounds, and the working name "David and Goliath" (Claude's choices, shown to Dan in screenshots with the pull request).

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
