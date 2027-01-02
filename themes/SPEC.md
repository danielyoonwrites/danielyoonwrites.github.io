# Themes: what it is

Dan's idea, in two steps (both December 21, 2026). First: a page with an experimental layout, "like art exhibit or installations," as "a collection of like 5 artistic and out there website designs." After trying it: "Maybe on the main page, we can have an option for people to have fun and try different themes, with the last 3 being theme options. And the option to go back to the regular website?"

So: a small spot at the bottom of Home, "Try a different look," with three pictures. Each opens the front page again in another look. Each look has one link back to the regular site.

For a few hours that day each look also held the About page, at his ask ("the about page should also match the themes, not take us back to this standard about page when clicked on"). Then the website's About page was removed, his choice (root `DECISIONS.md`), and About came out of the themes with it.

## The picker on Home

- After Writing and before the footer: the heading "Try a different look," the line "The same page, three other ways. Just for fun.", and three small pictures side by side, named Loud, Painting and Dark room.
- Small and quiet on purpose: it is a bit of fun, not a main section. Three across even on a small phone, so Home stays short.
- A picture opens its theme. Nothing is remembered: the next visit to the website is the regular site.

## What every theme holds

The same things as Home, from `content.js`:

- His name and the line above it.
- His opening, one sentence at a time (just one since December 23, 2026): Home's words, exactly.
- "Writing": the line under it, and Home's three posts (tag, title, opening lines, "Read on Substack").
- "Projects": Home's three projects (label, name, one line, its link, its screenshot), and the credit for a photo in a screenshot when it needs one, the same line as on Home.
- The way back to the regular site.

Each theme goes in the order of his own sentence: who he is, then "I write…" (Writing), then "I build…" (Projects).

## Rules every theme follows

- One way out: a "Regular site" link in the top left corner (`shared.css`). No theme links to another theme. Where a theme has an ending, it offers "The regular site," nothing else.
- No theme links to the regular Projects or Writing page, and no theme has an About.
- `noindex` on every theme page, because each repeats Home's words.
- Where a theme has levels (Loud), the phone's Back button (<) goes back one level, and only then leaves.
- When a device asks for less motion, the theme shows a quieter version of itself.
- With scripts turned off, a short message and a link to the regular site.
- Phone first (360 pixels wide), then a computer (1280). Nothing scrolls sideways unless that is the theme's point (Painting).

## Loud (`loud.html`), from Dan's "persona style screens"

A menu that shouts: slanted slabs, heavy capitals (Anton), hard cuts and wipes between screens, in black, off-white, lime and pink. Screens: the menu, Hello, Writing and Projects. Each screen has its own address (`loud.html#projects`), so the phone's Back button (<) steps back to the menu. Hello is his opening cut into slanted boxes that step down the screen and slam in one after another: the words to shout ("mental health," "and family life," and "simple apps") are big, the ones between them small. Joined, the boxes are Home's sentence, word for word (`shout` in `content.js`). A strip of small words ("Pick one") runs along the bottom of the menu, right across the screen. Arrow keys move through the menu. On the menu the corner link reads "Regular site"; on the inner screens "Back" takes its place. The photo credit comes last in the list of projects, black on the lime, because each card there is one big link and can't hold others; on a very small phone it scrolls with the cards. Its look is its own, not a copy of any game's. Less motion: no wipes.

## Painting (`painting.html`)

One long ink landscape on old paper that goes sideways, meant to read as Korean. The words sit in the sky across thirteen stops; three layers of mountains slide at different speeds behind them, and a small boat on the river shows how far along you are. Everything in the picture is drawn by the script from a fixed starting number, so it is the same on every visit.

- In the picture: a pale full moon with a soft halo (no red sun); far mountains in a pale blue; pines with bent trunks and flat clouds of needles; a pavilion with lifted roof corners; a village of thatched houses with clay jars, three poles with carved birds (sotdae) and a persimmon tree with a few fruit and a magpie; small towers of stacked stones; wild geese; and in the boat, a boatman with a pole and a scholar in a wide black hat (gat). Indigo cloth edges above and below; one warm accent, persimmon brown.
- Moving it on a phone: swipe sideways, the phone's own way, resting gently at each stop.
- Moving it with a mouse or trackpad: two fingers in either direction (up-down or left-right) carry it sideways and it stays exactly where it is left; a mouse wheel glides it; take hold with the mouse and pull, and it keeps going a little when let go; two arrow buttons in the corner and the arrow keys go one stop at a time; Home and End go to the ends.
- Touches: the picture washes in, far mountains first; each stop comes up softly as it arrives; mist drifts along the feet of the mountains; the boat rocks.
- The photo credit sits under its project, as wide as the project's words and picture together.
- After Projects it ends with "The end of the painting" and "The regular site."
- Less motion: the layers stay still, nothing drifts or fades in, and the arrows jump.

## Dark room (`dark.html`)

A dark room. Everything is lettered or taped along one long indigo wall, and a pool of warm light follows a finger or the mouse. The signs ("Writing," "Projects"), a small dot beside each piece and the lamp on the light switch are in glow-in-the-dark paint, so the dark is never empty. Details:

- It starts fully dark, with a glowing hint: "It's dark in here." and "Touch the wall" (or "Move your mouse").
- On a phone the light sits a little above the fingertip, and stays near the middle so a whole line of words is lit. When the finger lifts, the light stays and the wall scrolls through it.
- A first tap on a link that is still in the dark only brings the light. A second tap opens it. (Otherwise a tap meant to light the wall could leave the page.)
- With the keyboard, the light goes to whatever has the focus. With a mouse, the light is the pointer: the arrow hides in the dark and comes back over links.
- After the light is found, "eyes adjust": the dark slowly lets a little of the wall through.
- Touches: the shadow under each taped page leans away from the light; specks of dust drift through the beam; a fine grain keeps the edge of the light smooth.
- Two switches turn the room's lights on and off: a small one always in the top right corner ("Lights on"), and a wall switch at the end whose rocker flips. With the lights on, a soft pool of light comes from overhead.
- The photo credit is lettered on the wall under its project's link, with quieter links than that one.
- After Projects the wall ends with the switch and "The regular site."
- Less motion: the light jumps instead of gliding, eyes don't adjust, and there is no dust.
