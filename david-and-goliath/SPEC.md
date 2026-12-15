# David and Goliath: what it is and how it plays

A working name. Started December 15, 2026.

## What it's for

A little game for young kids: pull back David's sling, let go, and hit Goliath on the head. Dan asked (December 15, 2026): "is it possible to make a simple game, similar to angry birds mechanic, maybe we can change it a little if that is copyrighted, but for David and Goliath, trying to take down Goliath with a stone".

## Who it's for

Young kids, about 4 to 8, on a phone, with a grown-up nearby to read the few words (Dan's "Young kids", December 15, 2026). For now Dan's family tries it, on a page of the website that isn't linked from Home or Projects and isn't listed in search engines (his "a").

## How it plays

- **Aim:** put a finger anywhere on the screen and pull back. White dots show where the stone will go, and stop where a pile is in the way. Let go to throw. David's sling whirls over his head while the finger pulls, faster the farther it pulls (Dan's "Drag and let go").
- **Five stones a level**, like the five smooth stones (1 Samuel 17:40), shown at the top left. After five misses there are five more ("Five more stones"). There's no "you lose" screen.
- **A hit:** a stone that touches Goliath's head wins. The circle that counts is bigger than his drawn head, so a near miss still counts. A stone that hits his bronze armor bounces off with a clang, and the first two times in a level the game says "Aim for his head".
- **When he's hit**, he wobbles with stars around his head, drops his spear, and falls forward on his face (1 Samuel 17:49). The game stops there: no blood, and nothing from the rest of the chapter.
- **After each level:** "Goliath fell down." and a Next button. After level 10: "David won with a sling and a stone." (in plain words, from 1 Samuel 17:50; not a quotation), "1 Samuel 17", and Play again.
- **Ten levels** (five more, and real obstacles, after Dan's request of December 15, 2026: "Maybe add a few more levels with Goliath jumping up and down or moving back and forth, the jars in front don't do much of an obstacle"):
  1. Goliath alone.
  2. A tall stack of six jars in front of him.
  3. A stone wall with jars on top.
  4. Goliath on a low hill, behind a tall wooden stand with jars on it.
  5. A wooden table with jars under it and a pile of jars on top.
  6. He walks slowly back and forth, behind a big pile of jars.
  7. He jumps up and down, behind a stone wall with jars on it.
  8. He walks, behind a tall wooden gate with jars on it.
  9. He jumps on the hill, behind a tower of jars.
  10. He walks and jumps, behind a tower of jars on a stone block.
- **The piles are in the way:** each reaches about as high as Goliath's head, so the easy straight throw hits it. A child throws higher, over it, or knocks jars off first with a hard throw near the top. Jars and wood fall over; stone walls and the hill don't move. The saved check (`tests/levels-test.mjs`) tries a grid of throws on each level: each pile must block at least a fifth of the throws that would win with nothing there (today 31% to 50%), and every level must still be winnable with one stone.
- **Goliath moves on levels 6 to 10,** slowly: he walks 45 to 60 units each way and back every 7 or 8 seconds, or jumps 55 to 70 units high every 2.5 to 2.8 seconds (for scale, he is about 340 units tall). His feet take turns while he walks; while he jumps, his shadow shrinks on the ground, and he lands with a soft stomp and a puff of dust. Once hit, he stops, drops to the ground and falls as on the other levels. The saved check tries every level at six moments as he moves, and each moment must have ways to win.
- **Learning to throw:** before the first throw of level 1, a hand shows the pull and its dots, with "Pull back, then let go". It shows again after a tap that didn't pull.
- **Buttons at the top right:** start this level again, and sound on or off (remembered in the browser). A row of dots under the stones shows which level it is.
- **Back:** the phone's Back button (<) goes from any level to the first screen. Next replaces the address instead of adding one, so Back never steps through old levels.
- **Sound** is made by the browser, with no sound files: a whoosh, knocks on jars, wood and stone, a clang on armor, a bonk on the head, a soft stomp when he lands from a jump, a thud when he falls, and four rising notes. On Android the phone buzzes once when he lands.
- **Upright or sideways:** the whole scene always fits. Sideways the picture is bigger, and when the phone is upright the first screen says "Turn your phone sideways for a bigger picture."

## The look

Its own look, not the website's "Moon jar" (that rule's paths don't include this folder). A soft cartoon drawn in code, with no image files: a blue sky, green hills with the two camps' tents on either side of the valley (1 Samuel 17:3), a brook with pebbles near David (17:40), clay jars, wood, gray stone walls, and cream cards with clay-colored buttons. Goliath is big and grumpy but goofy, not scary. David has curly hair, an orange tunic and a shepherd's bag.

Nothing comes from Angry Birds: no birds or pigs, no Y-shaped slingshot (David has a sling, as in 17:40), and none of its art, sounds, names or levels.

## How it's built

- Plain files published by GitHub Pages, with no build step: `index.html`, `style.css`, `sim.js` (the levels, the physics and what counts as a hit; no drawing, so it runs in Node for the checks) and `game.js` (drawing, the finger, sound and screens).
- Physics: Matter.js 0.20.0 (MIT license), copied into `vendor/` with its license file, so nothing loads from other sites.
- The world moves in fixed steps of 1/60 of a second, so the game plays the same on 60, 90 and 120 Hz screens, and the dots use the same sums as the physics.
- Weights: a jar is about one and a half times as heavy as the stone, so a pile stops a stone instead of being shoved aside, but a hard hit near the top of a stack knocks jars flying.
- Holding still: in the physics library a tall pile slides apart very slowly, and after a hit a leftover pile can tremble for a long time. So once nothing has moved more than a tremble for a second (or slowly for three seconds) and no stone is flying, the jars and wood are held exactly still; every throw wakes them first. A falling jar is never held: the saved check makes sure every held jar touches something.
- A Goliath who walks or jumps doesn't bump into jars and wood (they're drawn in front of him), so he never shoves one into a pile. A stone still bounces off his armor.
- Once a stone comes down, it rolls to a stop quickly, so the next stone is ready in about two seconds.
- No accounts, no server, no ads and no tracking. Only the sound setting is saved, in the browser.

## Facts checked (December 15, 2026)

- The ESV's wording of 1 Samuel 17:3 (the two camps on the mountains, a valley between), 17:40 (five smooth stones from the brook, his sling in his hand), 17:49 (the stone struck his forehead, and he fell on his face to the ground) and 17:50 (with a sling and with a stone). Checked in the ESV text of a public dataset on GitHub, https://github.com/thiagobodruk/bible (`json/en_esv.json`), not on esv.org, which Claude's session can't open. The game quotes no verse.
- Matter.js: version 0.20.0 and the MIT license, from the npm registry and the `LICENSE` file inside its package.

## Not verified

- **Copyright.** The U.S. Copyright Office appears to say that copyright doesn't protect a game's idea or its method of play, only its expression (art, text). Seen only in search results: copyright.gov is blocked from Claude's session, and a request to allow it was turned down. To check: https://www.copyright.gov/register/tx-games.html. Not legal advice.
- **Games like it** (Dan asked, December 15, 2026: "also can you check to see if a game like this is already on the market?"). Several seem to exist, seen only in search results; no store page could be opened: [David and Goliath](https://play.google.com/store/apps/details?id=com.impactgamers.davidandgoliath&hl=en_CA&gl=US) (Google Play, hold to spin the sling, a head shot; a second search couldn't find it), [David vs Goliath AR](https://play.google.com/store/apps/details?id=com.missionalgeneration.ardg&hl=en_AU&gl=US), [DvG Conquering Giants](https://play.google.com/store/apps/details?id=com.dvgthegame.dvgmobile&hl=es_AR&gl=US), [David vs Goliath - Bible Story](https://apps.apple.com/us/app/id763218550) (iPhone, listed as free with in-app purchases) and a browser game, [David and Goliath Sling Game](https://germannnick.github.io/Dev-David-Goliath). None found was described as free, without ads, made for young kids and played in a phone's browser, but only descriptions were seen.
- **Not tried yet:** a real phone, Safari, the KakaoTalk in-app browser, the sounds and the buzz (the test browser plays no sound), and real kids.

## Build plan

1. The first version: five levels, upright and sideways, with its saved checks (pull request 159, merged December 15, 2026).
2. Ten levels, with piles that are really in the way and a Goliath who walks and jumps on levels 6 to 10 (Dan's request and his "Rework levels 2 to 5", December 15, 2026).
3. Dan's phone check, then his kids play. What they do and say, never their names or faces, decides what changes.

## Open questions

- The name: "David and Goliath" is a working name.
