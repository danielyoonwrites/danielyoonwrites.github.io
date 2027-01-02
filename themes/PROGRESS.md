# Themes: progress (updated December 23, 2026)

Where to see it: the bottom of https://danielyoonwrites.github.io/ ("Try a different look"), or straight to https://danielyoonwrites.github.io/themes/loud.html, https://danielyoonwrites.github.io/themes/painting.html and https://danielyoonwrites.github.io/themes/dark.html. Read `SPEC.md`, `DECISIONS.md` and `CLAUDE.md`.

## Where it stands
- Live since December 21, 2026: three themes of the front page, opened from "Try a different look" at the bottom of Home: Loud, Painting and Dark room. Each holds what Home holds (his opening, three posts, his three latest projects), has one "Regular site" link in its corner, and has no link to another theme and no About. What each one does is in `SPEC.md`. How it got here, in four rounds that day (pull requests 169, 170, 172 and 173), is in `DECISIONS.md` and `CHANGELOG.md`.
- The projects are Home's, always the three latest (since pull request 182, December 22, 2026). Now: Assistant to the Project Manager, My Buena Park and Bearings (pull request 185). Each theme credits the park photo in My Buena Park's picture, as Home does.
- Claude's, still for Dan to look over: the picker's words, where it sits on Home, the Korean details in Painting, and where the photo credit sits in each theme.

## How to run and check it
- From the repository folder: `node themes/tests/check.mjs` (add a folder name to save screenshots there). It starts its own little server and stops it.
- December 22, 2026, on Claude's cloud computer, in a test browser (Chromium) at 360 by 740 with touch and at 1280 by 800: 255 checks passed, 0 failed, with and without screenshots. Since December 23, 2026 the opening is one sentence, and Loud shows it as six boxes; the count is 246, with Loud's boxes joined being Home's words, and each box whole, on one line and on the screen. They cover: `content.js` against Home, word for word, the photo credit and its links included; that credit in every theme, on the screen with nothing on top of its links; Home's three pictures, each opening its theme, and each theme's corner link coming back to Home; in every theme the name, the three sentences, three posts, three projects, one "Regular site" link, no link to another theme and no link to the regular Projects or Writing page or to an About page, with no script errors and nothing scrolling sideways; Loud's menu (three choices, no About), Projects opening, Back, and an old address ending in `#about` opening the menu; Painting's two chapters, and moving it by a finger drag, small trackpad moves in both directions, a mouse wheel, the arrow buttons, the arrow keys and a pull with the mouse (which must not open the link under it), and its ending; in the Dark room the first light, the leaning shadow, a tap on a dark link staying put, its two signs, and the light switch. Also every theme with "less motion" turned on.
- When the check saves screenshots it doubles the trackpad and wheel amounts it sends, because the test browser then hands the page half of each (`DECISIONS.md`). That is about the test browser only; it says nothing about a real trackpad.
- Seen in screenshots: the photo credit in each theme on small phones (320 by 568 and 360 by 640) and at 1280 by 800, December 22, 2026; Loud's menu with its strip of words, the end of the painting, and the picker on Home, December 21.
- Not checked: a real trackpad (the test browser sends trackpad-like moves, which is not the same as a hand on one), a real Android phone, the KakaoTalk in-app browser, Safari, an iPhone, the live site. Whether Painting feels responsive on Dan's laptop is his to say.
- Not verified: that the Korean details in Painting are right. The source pages could not be opened from Claude's cloud computer (`DECISIONS.md` has the leads). Dan is the judge.
- To retake a picker picture: open the theme in a test browser 400 by 500 pixels (the Dark room: 640 by 800, with the light on the name), hide the corner links, and save it as WebP at 480 by 600 in `images/themes/`. Loud's was retaken in the fourth round this way (drawn at double sharpness, then made smaller with Python's Pillow).

## Waiting on Dan
1. Go to the bottom of https://danielyoonwrites.github.io/, "Try a different look," open each theme, and go to its projects: Assistant to the Project Manager is first, then My Buena Park, with a small line crediting the park photo, and Bearings.
2. Say what he thinks, still open from December 21: whether Painting feels responsive on his trackpad and reads as Korean, whether the picker sits in the right place with the right words, and whether a theme should stick between visits.

## Next step
Whatever Dan says after trying the themes. One open offer, not built: a small red name seal in Hangul on Painting, which needs the spelling of his Korean name from him.

When Home's words, the posts or the projects change, change `themes/content.js` too and run the saved check.
