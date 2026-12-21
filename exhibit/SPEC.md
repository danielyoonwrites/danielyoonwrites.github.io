# Five ways in: what it is

Dan's idea (December 21, 2026): a page on his website with an experimental layout, "like art exhibit or installations," as "a collection of like 5 artistic and out there website designs."

It is a lobby with five doors. Behind each door is the whole front page again, laid out a different way.

## What every room holds

The same things as Home, from `content.js`:

- His name and the line above it.
- His opening, as four sentences. Joined together they are Home's paragraph, word for word.
- "Writing": the line under it, and Home's three posts (tag, title, opening lines, "Read on Substack").
- "Projects": Home's three projects (label, name, one line, its link, its screenshot).
- A link to About, to the regular site, and back to the five doors.

Each room goes in the order of his own sentences: who he is, then "I write…" (Writing), then "And I build…" (Projects), then About.

## Rules every room follows

- Hidden: `noindex` on every page, and no link from the website's menu.
- The "Doors" link sits in the top left corner of every room (`shared.css`).
- Where a room has levels (the phone, the loud menu), the phone's Back button (<) goes back one level, and only then leaves the room.
- When a device asks for less motion, the room shows a quieter version of itself.
- With scripts turned off, a short message and a link to the regular site.
- Phone first (360 pixels wide), then a computer (1280). Nothing scrolls sideways unless that is the room's point (the long painting).

## The lobby (`index.html`)

"An experiment" / "Five ways in" / "One website behind five doors. Every door holds the same things as the front page. Only the way through it changes." Five doors in a row, each a little open with its room's light behind it. A door swings open when tapped. Under them: "Or take the front door: the regular site."

## Room 1: the hall (`hall.html`), Dan's idea

Scrolling walks you forward down a gallery hall, drawn in real 3D. Fourteen stops: the name, his four sentences as wall texts, a "Writing" doorway, three framed posts, a "Projects" doorway, three framed screenshots, and an end wall with a lit door to About. The walk rests gently at each stop. Less motion: a plain column, no walking.

## Room 2: the phone (`phone.html`), Dan's idea

A desk with a phone on it. Tap the phone and the view zooms into its screen. The home screen has apps: Hello (his four sentences arrive as messages), Writing, and one app per project; About, Doors and Website are icons that leave. Each app grows out of its icon. Back steps out: app, home screen, desk. Less motion: no zooming, the screens just change.

## Room 3: the loud menu (`loud.html`), Dan's idea ("persona style screens")

A menu that shouts: slanted slabs, heavy capitals (Anton), hard cuts and wipes between screens, in black, off-white, lime and pink. Screens: the menu, Hello, Writing, Projects; About plays the wipe and leaves. Arrow keys move through the menu. Its look is its own, not a copy of any game's. Less motion: no wipes.

## Room 4: the long painting (`painting.html`)

One long ink landscape on old paper that goes sideways. The words sit in the sky across fourteen stops; three layers of mountains slide at different speeds behind them, and a small boat on the river shows how far along you are. The mountains, pines and birds are drawn by the script from a fixed seed, so the painting is the same on every visit. A mouse wheel and the arrow keys also move sideways. Less motion: the layers stay still.

## Room 5: the dark room (`dark.html`)

A dark room. Everything is lettered or taped along one long indigo wall, and a pool of warm light follows a finger or the mouse. The signs ("Writing," "Projects"), a small dot beside each piece and the lamp on the light switch are in glow-in-the-dark paint, so the dark is never empty. Details:

- It starts fully dark, with a glowing hint: "It's dark in here." and "Touch the wall" (or "Move your mouse").
- On a phone the light sits a little above the fingertip, and stays near the middle so a whole line of words is lit. When the finger lifts, the light stays and the wall scrolls through it.
- A first tap on a link that is still in the dark only brings the light. A second tap opens it. (Otherwise a tap meant to light the wall could leave the room.)
- With the keyboard, the light goes to whatever has the focus.
- After the light is found, "eyes adjust": the dark slowly lets a little of the wall through.
- Two switches turn the room's lights on and off: a small one always in the top right corner ("Lights on"), and a wall switch at the end.
- Less motion: the light jumps instead of gliding, and eyes don't adjust.

## Ideas kept on the bench (all untested; Dan can ask for one as a sixth room or a swap)

A radio dial (turn it to tune between stations), a receipt printer (the site prints out as one long receipt), and one word at a time.
