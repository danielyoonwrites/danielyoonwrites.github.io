# Themes: progress (updated December 21, 2026)

Where to see it: the bottom of https://danielyoonwrites.github.io/ ("Try a different look"), or straight to https://danielyoonwrites.github.io/themes/loud.html, https://danielyoonwrites.github.io/themes/painting.html and https://danielyoonwrites.github.io/themes/dark.html. Read `SPEC.md`, `DECISIONS.md` and `CLAUDE.md`.

## Where it stands
- December 21, 2026, first round (pull request 169, merged and published that day): "Five ways in," a separate page with five rooms.
- December 21, 2026, second round (pull request 170, merged and published that day), after Dan tried it on his laptop: three themes on the main page instead of a separate exhibit. Home has "Try a different look" at the bottom, with three pictures: Loud, Painting, Dark room. Each theme has one "Regular site" link in its corner and no link to another theme. Painting got new scrolling for a trackpad and a mouse, a moon in place of the red sun, and details meant to read as Korean. Dark room got polish.
- December 21, 2026, third round (pull request 172, merged and published that day): About inside every theme, at Dan's ask, and Home's new bio (three sentences, not four).
- December 21, 2026, fourth round (pull request 173): About is out of every theme again, because the website's About page was removed (Dan's choice, "a"; root `DECISIONS.md`, "the website has no About page"). Each theme now holds what Home holds: his opening, three posts, three projects. In this round:
  - Loud: three choices on the menu (Hello, Writing, Projects), four screens. Its picture on Home was retaken, since the old one showed "About."
  - Painting: thirteen stops, ending after Projects with "The end of the painting" and "The regular site."
  - Dark room: two signs (Writing, Projects), then the switch and "The regular site."
  - Fixed on the way: Loud's strip of words along the bottom ("Pick one") now reaches right across a computer screen.
- Claude's, still for Dan to look over: the picker's words, where it sits on Home, and the Korean details in Painting.

## How to run and check it
- From the repository folder: `node themes/tests/check.mjs` (add a folder name to save screenshots there). It starts its own little server and stops it.
- December 21, 2026, on Claude's cloud computer, in a test browser (Chromium) at 360 by 740 with touch and at 1280 by 800: 242 checks passed, 0 failed, with and without screenshots. They cover: `content.js` against Home, word for word; Home's three pictures, each opening its theme, and each theme's corner link coming back to Home; in every theme the name, the three sentences, three posts, three projects, one "Regular site" link, no link to another theme and no link to the regular Projects or Writing page or to an About page, with no script errors and nothing scrolling sideways; Loud's menu (three choices, no About), Projects opening, Back, and an old address ending in `#about` opening the menu; Painting's two chapters, and moving it by a finger drag, small trackpad moves in both directions, a mouse wheel, the arrow buttons, the arrow keys and a pull with the mouse (which must not open the link under it), and its ending; in the Dark room the first light, the leaning shadow, a tap on a dark link staying put, its two signs, and the light switch. Also every theme with "less motion" turned on.
- When the check saves screenshots it doubles the trackpad and wheel amounts it sends, because the test browser then hands the page half of each (`DECISIONS.md`). That is about the test browser only; it says nothing about a real trackpad.
- Seen in screenshots at both sizes: Loud's menu with three choices and its strip of words, the end of the painting, and Home's picker with Loud's new picture.
- Not checked: a real trackpad (the test browser sends trackpad-like moves, which is not the same as a hand on one), a real Android phone, the KakaoTalk in-app browser, Safari, an iPhone, the live site. Whether Painting feels responsive on Dan's laptop is his to say.
- Not verified: that the Korean details in Painting are right. The source pages could not be opened from Claude's cloud computer (`DECISIONS.md` has the leads). Dan is the judge.
- To retake a picker picture: open the theme in a test browser 400 by 500 pixels (the Dark room: 640 by 800, with the light on the name), hide the corner links, and save it as WebP at 480 by 600 in `images/themes/`. Loud's was retaken in the fourth round this way (drawn at double sharpness, then made smaller with Python's Pillow).

## Waiting on Dan
1. Merge pull request 173: https://github.com/danielyoonwrites/danielyoonwrites.github.io/pull/173, the "Conversation" tab, "Merge pull request," then "Confirm merge."
2. A minute or two later, go to the bottom of https://danielyoonwrites.github.io/, "Try a different look," and open each theme: no About in any of them.
3. Say what he thinks, still open from the second round: whether Painting feels responsive on his trackpad and reads as Korean, whether the picker sits in the right place with the right words, and whether a theme should stick between visits.

## Next step
Whatever Dan says after trying the themes. One open offer, not built: a small red name seal in Hangul on Painting, which needs the spelling of his Korean name from him.

When Home's words, the posts or the projects change, change `themes/content.js` too and run the saved check.
