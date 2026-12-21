# Themes: progress (updated December 21, 2026)

Where to see it: the bottom of https://danielyoonwrites.github.io/ ("Try a different look"), or straight to https://danielyoonwrites.github.io/themes/loud.html, https://danielyoonwrites.github.io/themes/painting.html and https://danielyoonwrites.github.io/themes/dark.html. Read `SPEC.md`, `DECISIONS.md` and `CLAUDE.md`.

## Where it stands
- December 21, 2026, first round (pull request 169, merged and published that day): "Five ways in," a separate page with five rooms.
- December 21, 2026, second round (pull request 170, merged and published that day), after Dan tried it on his laptop: three themes on the main page instead of a separate exhibit. Home has "Try a different look" at the bottom, with three pictures: Loud, Painting, Dark room. Each theme has one "Regular site" link in its corner and no link to another theme. Painting got new scrolling for a trackpad and a mouse, a moon in place of the red sun, and details meant to read as Korean. Dark room got polish.
- December 21, 2026, third round (pull request 172, merged and published that day), after Dan tried the themes: "for the themes, I like it, but i think the about page should also match the themes, not take us back to this standard about page when clicked on." Done in this round:
  - About is inside every theme, in that theme's look, with the About page's own words: a fifth screen in Loud; four more stops along the painting; a part of the wall in the Dark room.
  - No theme links to the regular About, Projects or Writing page any more. About's "Apps I've built: Projects" goes to the theme's own Projects part. Endings offer "The regular site" only.
  - Home's new bio (his words, the same day; root `DECISIONS.md`) is in every theme: three sentences now, not four.
- December 21, 2026, fourth round (pull request 173): the About page was rewritten for recruiters (root `DECISIONS.md`), and the themes show the new words, still in three paragraphs. Nothing else in the themes changed.
- Claude's, for Dan to look over: how About looks in each theme (`DECISIONS.md`). The picker's words, where it sits on Home, and the Korean details are still his to judge too.

## How to run and check it
- From the repository folder: `node themes/tests/check.mjs` (add a folder name to save screenshots there). It starts its own little server and stops it.
- December 21, 2026, on Claude's cloud computer, in a test browser (Chromium) at 360 by 740 with touch and at 1280 by 800: 296 checks passed, 0 failed, three runs in a row, and again with About's new words. They cover: `content.js` against Home and against About, word for word; Home's three pictures, each opening its theme, and each theme's corner link coming back to Home; in every theme the name, the three sentences, three posts, three projects, About's paragraphs, its two headings, its links and his email, one "Regular site" link, no link to another theme and no link to the regular About, Projects or Writing page, with no script errors and nothing scrolling sideways; Loud's menu, About opening inside it, About's "Projects" opening the Projects screen, and Back; Painting moved by a finger drag, small trackpad moves in both directions, a mouse wheel, the arrow buttons, the arrow keys and a pull with the mouse (which must not open the link under it), About's "Projects" travelling back, an address ending in `#about`, and its ending; in the Dark room the first light, the leaning shadow, a tap on a dark link staying put, About after Projects and before the switch, and the light switch. Also every theme with "less motion" turned on.
- Seen in screenshots at both sizes: Home's new bio and picker, the bio in Loud and the Dark room, and About, with its new words, in all three themes.
- Not checked: a real trackpad (the test browser sends trackpad-like moves, which is not the same as a hand on one), a real Android phone, the KakaoTalk in-app browser, Safari, an iPhone, the live site. Whether Painting feels responsive on Dan's laptop is his to say.
- Not verified: that the Korean details in Painting are right. The source pages could not be opened from Claude's cloud computer (`DECISIONS.md` has the leads). Dan is the judge.
- To retake a picker picture: open the theme in a test browser 400 by 500 pixels (the Dark room: 640 by 800, with the light on the name), hide the corner links, and save it as WebP at 480 by 600 in `images/themes/`. They were not retaken in the third round: each picture shows his name, not the bio or About.

## Waiting on Dan
1. Merge pull request 173: https://github.com/danielyoonwrites/danielyoonwrites.github.io/pull/173, the "Conversation" tab, "Merge pull request," then "Confirm merge."
2. A minute or two later, open https://danielyoonwrites.github.io/about.html and read it as a recruiter would. Then go to the bottom of https://danielyoonwrites.github.io/, "Try a different look," open each theme and choose About: the same words, inside the theme.
3. Say what he thinks: whether About reads well in each look (the paragraphs are long, so Loud sets them smaller than its other cards); and, still open from the second round, whether Painting feels responsive on his trackpad and reads as Korean, whether the picker sits in the right place with the right words, and whether a theme should stick between visits.

## Next step
Whatever Dan says after reading the new About page. If its words change, change `about.html` and `content.js` together and keep each paragraph at about 54 words or fewer (`DECISIONS.md`). One open offer, not built: a small red name seal in Hangul on Painting, which needs the spelling of his Korean name from him.

When Home's or About's words, the posts or the projects change, change `themes/content.js` too and run the saved check.
