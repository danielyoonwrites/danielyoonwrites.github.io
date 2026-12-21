# Themes: what it is

Dan's idea, in two steps (both December 21, 2026). First: a page with an experimental layout, "like art exhibit or installations," as "a collection of like 5 artistic and out there website designs." After trying it: "Maybe on the main page, we can have an option for people to have fun and try different themes, with the last 3 being theme options. And the option to go back to the regular website?"

So: a small spot at the bottom of Home, "Try a different look," with three pictures. Each opens the front page again in another look. Each look has one link back to the regular site.

And, the same day, after trying the themes: "for the themes, I like it, but i think the about page should also match the themes, not take us back to this standard about page when clicked on." So each look also holds the About page, in that look.

## The picker on Home

- After Writing and before the footer: the heading "Try a different look," the line "The same page, three other ways. Just for fun.", and three small pictures side by side, named Loud, Painting and Dark room.
- Small and quiet on purpose: it is a bit of fun, not a main section. Three across even on a small phone, so Home stays short.
- A picture opens its theme. Nothing is remembered: the next visit to the website is the regular site.

## What every theme holds

The same things as Home, and then About, from `content.js`:

- His name and the line above it.
- His opening, as three sentences. Joined together they are Home's paragraph, word for word.
- "Writing": the line under it, and Home's three posts (tag, title, opening lines, "Read on Substack").
- "Projects": Home's three projects (label, name, one line, its link, its screenshot).
- "About": the About page's three paragraphs, word for word; "Where to find my work" with its three places (The Shy Korean, Apps I've built, Code); and "Say hello" with its line and his email. "Apps I've built: Projects" goes to the theme's own Projects part, not to the regular Projects page.
- The way back to the regular site.

Each theme goes in the order of his own sentence: who he is, then "I write…" (Writing), then "I build…" (Projects), then About.

## Rules every theme follows

- One way out: a "Regular site" link in the top left corner (`shared.css`). No theme links to another theme. Where a theme has an ending, it offers "The regular site," nothing else.
- No theme links to the regular About, Projects or Writing page. "About" always opens About inside the theme.
- `noindex` on every theme page, because each repeats Home's and About's words.
- Where a theme has levels (Loud), the phone's Back button (<) goes back one level, and only then leaves.
- When a device asks for less motion, the theme shows a quieter version of itself.
- With scripts turned off, a short message and a link to the regular site.
- Phone first (360 pixels wide), then a computer (1280). Nothing scrolls sideways unless that is the theme's point (Painting).

## Loud (`loud.html`), from Dan's "persona style screens"

A menu that shouts: slanted slabs, heavy capitals (Anton), hard cuts and wipes between screens, in black, off-white, lime and pink. Screens: the menu, Hello, Writing, Projects and About. About is a stack of slanted cards like the others: its three paragraphs in a smaller reading size (they are long), then a black box with "Where to find my work" and "Say hello." On a small phone the stack scrolls inside the screen. Each screen has its own address (`loud.html#about`), so the phone's Back button (<) steps back to the menu. Arrow keys move through the menu. On the menu the corner link reads "Regular site"; on the inner screens "Back" takes its place. Its look is its own, not a copy of any game's. Less motion: no wipes.

## Painting (`painting.html`)

One long ink landscape on old paper that goes sideways, meant to read as Korean. The words sit in the sky across eighteen stops; three layers of mountains slide at different speeds behind them, and a small boat on the river shows how far along you are. Everything in the picture is drawn by the script from a fixed starting number, so it is the same on every visit.

- In the picture: a pale full moon with a soft halo (no red sun); far mountains in a pale blue; pines with bent trunks and flat clouds of needles; a pavilion with lifted roof corners; a village of thatched houses with clay jars, three poles with carved birds (sotdae) and a persimmon tree with a few fruit and a magpie; small towers of stacked stones; wild geese; and in the boat, a boatman with a pole and a scholar in a wide black hat (gat). Indigo cloth edges above and below; one warm accent, persimmon brown.
- Moving it on a phone: swipe sideways, the phone's own way, resting gently at each stop.
- Moving it with a mouse or trackpad: two fingers in either direction (up-down or left-right) carry it sideways and it stays exactly where it is left; a mouse wheel glides it; take hold with the mouse and pull, and it keeps going a little when let go; two arrow buttons in the corner and the arrow keys go one stop at a time; Home and End go to the ends.
- Touches: the picture washes in, far mountains first; each stop comes up softly as it arrives; mist drifts along the feet of the mountains; the boat rocks.
- After Projects the painting goes on into About: a chapter stop, one stop for each of its three paragraphs, then one stop with "Where to find my work" and "Say hello." Its "Projects" link travels back along the painting to the Projects chapter. An address ending in `#writing`, `#projects` or `#about` opens the painting at that chapter.
- It ends with "The end of the painting" and "The regular site."
- Less motion: the layers stay still, nothing drifts or fades in, and the arrows jump.

## Dark room (`dark.html`)

A dark room. Everything is lettered or taped along one long indigo wall, and a pool of warm light follows a finger or the mouse. The signs ("Writing," "Projects," "About"), a small dot beside each piece and the lamp on the light switch are in glow-in-the-dark paint, so the dark is never empty. Details:

- It starts fully dark, with a glowing hint: "It's dark in here." and "Touch the wall" (or "Move your mouse").
- On a phone the light sits a little above the fingertip, and stays near the middle so a whole line of words is lit. When the finger lifts, the light stays and the wall scrolls through it.
- A first tap on a link that is still in the dark only brings the light. A second tap opens it. (Otherwise a tap meant to light the wall could leave the page.)
- With the keyboard, the light goes to whatever has the focus. With a mouse, the light is the pointer: the arrow hides in the dark and comes back over links.
- After the light is found, "eyes adjust": the dark slowly lets a little of the wall through.
- Touches: the shadow under each taped page leans away from the light; specks of dust drift through the beam; a fine grain keeps the edge of the light smooth.
- Two switches turn the room's lights on and off: a small one always in the top right corner ("Lights on"), and a wall switch at the end whose rocker flips. With the lights on, a soft pool of light comes from overhead.
- After Projects comes About: its sign, its three paragraphs lettered on the wall, then one taped page with "Where to find my work" and "Say hello." Its "Projects" link scrolls back up the wall to the Projects sign.
- The wall ends with the switch and "The regular site."
- Less motion: the light jumps instead of gliding, eyes don't adjust, and there is no dust.
