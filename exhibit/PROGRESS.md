# Five ways in: progress (updated December 21, 2026)

The page: https://danielyoonwrites.github.io/exhibit/ (after pull request 169 merges). Read `SPEC.md`, `DECISIONS.md` and `CLAUDE.md`.

## Where it stands
- Built on December 21, 2026, in one session: the lobby with five doors, and all five rooms (the hall, the phone, the loud menu, the long painting, the dark room). Each room shows Home's own words from `content.js`.
- Hidden: not in the website's menu, and not listed in search engines.
- "Five ways in," `exhibit/`, and every word that isn't from Home are Claude's, for Dan to look over (the list is in `DECISIONS.md`).

## How to run and check it
- From the repository folder: `node exhibit/tests/check.mjs` (add a folder name to save screenshots there). It starts its own little server and stops it.
- December 21, 2026, on Claude's cloud computer, in a test browser (Chromium) at 360 by 740 with touch and at 1280 by 800: 307 checks passed, 0 failed. They cover: `content.js` against Home, word for word; five doors in the lobby; in every room the name, the four sentences, three posts, three projects, About and the way back, with no script errors and nothing scrolling sideways; walking to the end of the hall; going into the phone and stepping back out with Back; the loud menu and Back; the far end of the painting; and in the dark room the first light, a tap on a dark link staying in the room, and the light switch. Also every room with "less motion" turned on.
- Seen in screenshots at both sizes: every room, start to end.
- Not checked: a real Android phone, the KakaoTalk in-app browser, Safari, an iPhone. How smooth the hall, the painting and the dark room's light feel under a real finger can only be judged on a real phone.

## Waiting on Dan
1. Merge pull request 169: https://github.com/danielyoonwrites/danielyoonwrites.github.io/pull/169, the "Conversation" tab, "Merge pull request," then "Confirm merge."
2. A minute or two later, on his phone in Chrome, open https://danielyoonwrites.github.io/exhibit/ and try each door. Tap < to step back out of a room. The pull request lists what to look for in each room.
3. Say what he thinks: which rooms to keep, change or drop; the name; whether it stays hidden or gets a link from the website; and whether he wants a bench idea (a radio dial, a receipt printer, one word at a time).

## Next step
Whatever Dan says after trying it on his phone. Likely first fixes are about feel on a real phone (how fast the hall walks, how big the dark room's light is), which a test browser can't judge.

When Home's words, posts or projects change, change `exhibit/content.js` too and run the saved check.
