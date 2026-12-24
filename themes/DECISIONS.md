# Themes (first built as "Five ways in"): decisions

Each decision with its reason, oldest first. Only add to this file; if a decision changes, add a new entry that says which one it replaces. The entries from the first round say "room," "lobby" and `exhibit/`; since the second round (below) these are themes, in `themes/`.

### December 21, 2026: an experimental page with five designs
- Decision: build it. Dan: "I had an idea, but can I make a page on my website more experimental, like experimental layout for a website. Like art exhibit or installations. Like if you scroll down it zooms in like walking down a hall, or like zooming into a phone screen to enter menus, or even like persona style screens. Just like a collection of like 5 artistic and out there website designs"
- His three ideas became rooms 1, 2 and 3: the hall, the phone, the loud menu.

### December 21, 2026: every design shows the whole site
- Decision: each design holds the same things already on Home (his opening, three posts, three projects, About), with no new writing. Dan chose "Whole site, five ways (Recommended)."
- Why: the same content five times makes the layouts the only thing that changes, so they can be compared; and nothing new has to be written in his voice.
- Turned down: matching each design to its own kind of content (the hall for writing, the phone for apps, and so on).

### December 21, 2026: the other two rooms
- Decision: the long painting (swipe sideways) and the dark room (a light follows your finger). Dan chose "Sideways scroll painting (Recommended),Dark room with a light (Recommended),And more ideas you don't have to stick with mine".
- Claude kept his three all the same, and said why: no two of the five move the same way (forward, inward, loud cuts, sideways, uncovering), and the phone room suits his phone apps.
- On the bench, all untested: a radio dial, a receipt printer, one word at a time. He can ask for one as a sixth room or a swap.
- Cut: a book with turning pages, a night sky, a house floor plan, an elevator, falling objects, a text adventure (it would need narration in his voice), and papers on a desk (not chosen).
- Not checked: real examples of each kind of design. The example sites were blocked from Claude's cloud computer (December 21, 2026), so they were seen in search results only and never opened. No room copies one.

### December 21, 2026: Claude's choices, for Dan to look over
Dan saw screenshots before the pull request. These are Claude's, and he can change any of them.
- The name "Five ways in," the folder `exhibit/`, and every word that isn't from Home: the lobby's three lines, the door names (The hall, The phone, The loud menu, The long painting, The dark room) and their hints, "Tap the phone," the phone's app names "Hello" and "Commentary" (short for Shared Bible commentary, which shows in full inside the app), "Pick one," "Swipe sideways," "The end of the painting," "Go in," "It's dark in here," "Touch the wall," "Move your mouse," "Lights on," "Lights off," "The regular site," "The five doors," "Doors."
- Hidden for now: not in the menu, and `noindex` on every page, the same as the job search helper and David and Goliath. Why: it's an experiment, and he hasn't seen it on his phone yet.
- Each room goes in the order of his own sentences (he says "I write…" and then "And I build…"), so Writing comes before Projects. Home itself puts Projects first, for recruiters (December 19, 2026); this page isn't for them.
- The website's rule "keep pages short on a phone" (October 24, 2026) is broken here on purpose: a hall to walk down and a painting to travel across have to be long. It holds everywhere else.
- The loud menu is an original look: its own colors (black, off-white, lime, pink), its own shapes. Dan's words were "persona style screens"; Claude took that as the feeling of a loud, slanted game menu, and did not copy any game's look, colors, characters or sounds.
- Each room has its own colors and fonts, and none uses Celadon night or Moon jar. Fonts from Google Fonts: Fraunces and Inter (already on the website), Anton (the loud menu), Caveat (the sticky note in the phone room).
- One file of words, `content.js`, read by every room, and a saved check that compares it with Home, so the rooms can't drift from the front page without the check failing.
- In the dark room a first tap on a link that is still dark only brings the light. Why: the room tells you to touch the wall, and a touch that landed on a hidden link would throw you out of the room.
- The dark room has a "Lights on" switch always in the corner. Why: a dark page can simply be a bother, and nobody should be stuck in it.
- No flicker when the lights come on, only a fade: flashing can hurt people who are sensitive to it.
- Less motion: every room has a quieter version for devices that ask for it (the hall becomes a plain column; the others drop their zooms, wipes, sliding layers and gliding light).

### December 21, 2026: three themes on the main page, not a separate exhibit
- Decision: keep the loud menu, the long painting and the dark room, as three "themes" of the front page that visitors can try from Home, each with a way back to the regular site. Dan, after trying the first round on his laptop: "ok i tried it, i like the last 3 ones. The long painting though doesn't feel as responsive scrolling left to right, but that might be because i am using a trackpad on laptop. I don't like the ending of each leading towards the other exhibit pages. And I don't like this being a seperate exhibit page. Maybe on the main page, we can have an option for people to have fun and try different themes, with the last 3 being theme options. And the option to go back to the regular website?" And: "Also let's make each feel a little more polished. I like the Loud menu one's feel and polish. The long painting is good, but maybe a little more korean, the red sun feels a little japanese? but maybe that is fine". And: "Let's work a little more on this, but it is on the right track".
- Deleted, not parked: the hall, the phone, the five-doors lobby, and the list of spare ideas (a radio dial, a receipt printer, one word at a time). The folder `exhibit/` became `themes/`.
- Replaces: "an experimental page with five designs" (the collection of five), "the other two rooms" (its bench of spare ideas), and from "Claude's choices": the name "Five ways in," the lobby's words, the door names, "Doors," "The five doors," and "Hidden for now."
- Still in force from the first round: every theme shows Home's own words from one file, in the order of his sentences; each has its own look; Loud is an original look; the dark room's first-tap rule, its corner switch and no flicker; a quieter version for less motion; long pages are allowed in this folder.

### December 21, 2026: Claude's choices in the themes round, for Dan to look over
Dan saw screenshots before the pull request. These are Claude's, and he can change any of them.
- Each theme is its own page, and Home gets a picker; Home itself is not restyled. Why: Home stays light and safe (it is the page recruiters see), a fault in a theme can't break it, and to a visitor it still reads as "the same page in another look." Turned down: restyling Home in place with a switch.
- A theme doesn't stick: it lasts one visit. Why: he asked for something "to have fun and try," and nobody should come back to a dark room they forgot they chose. He can ask for it to be remembered.
- Themes cover the front page only, not Writing, Projects or About.
- Where the picker sits: the bottom of Home, after Writing and before the footer, small and quiet, three pictures side by side (on a phone 360 pixels wide it adds about 340 pixels to the page). Why: the top of Home is for his work, "See my projects" first (December 19, 2026). Turned down, and offered to him as the other choice: a small line under the two buttons at the top.
- The picker's words: "Try a different look," "The same page, three other ways. Just for fun.," and the names "Loud," "Painting," "Dark room." In each theme: "Regular site" in the corner.
- One way out of a theme, the corner link; and no theme links to another. Endings: About and "The regular site."
- The themes keep `noindex`, though they are no longer hidden: each repeats Home's words, and search engines should list Home.
- Painting, the scrolling. What the code did before: only up-and-down wheel movement was turned into sideways movement by the script, with the page's "rest at each stop" rule switched on for every device. Claude's reading of why it felt slow, not proven on a real trackpad: that rule pulls a small move back toward the nearest stop. Now, with a mouse or trackpad, the script moves the painting itself: two fingers in either direction carry it sideways and it stays where it is left; a pull with the mouse, two arrow buttons and one-stop arrow keys were added. A finger on a phone still moves it the phone's own way. Not checked on a real trackpad: only Dan's hand can say whether it feels right now.
- Painting, "a little more korean": the red sun is gone (his words: "feels a little japanese"); in its place a pale full moon with a soft halo. Added: far mountains in a pale blue; pines with bent trunks and flat clouds of needles; a pavilion with lifted roof corners; thatched houses, clay jars and a persimmon tree with a few fruit and a magpie; three poles with carved birds (sotdae); small towers of stacked stones; a scholar in a wide black hat (gat) in the boat; indigo cloth edges; persimmon brown in place of red for links and labels. Kept: the layered ink mountains, the river, the boat, the wild geese (he said "The long painting is good"). Left out because they could read as Japanese or Chinese as easily: a pagoda and cranes.
- Unverified: whether those details are right. Claude looked for sources on December 21, 2026 and could open none of them from its cloud computer (the pages were blocked), so each was seen in search results only: the sun, moon and five peaks screen behind the Joseon throne (https://en.wikipedia.org/wiki/Irworobongdo and https://artsandculture.google.com/asset/painting-of-the-sun-moon-and-five-peaks-on-six-panel-folding-screen/WAGA1YFOTJ1ndw); Jeong Seon and "true-view" paintings of real Korean mountains (https://www.metmuseum.org/en/essays/mountain-and-water-korean-landscape-painting-1400-1800); persimmons left on the tree for magpies (https://www.korea.net/NewsFocus/People/view?articleId=121876); sotdae (https://en.wikipedia.org/wiki/Sotdae and https://www.koreajoongangdaily.com/2014/01/13/features/Guardian-of-hope-Preserving-the-sotdae/2983438.html). How to check: open those links on a normal computer. Dan knows what reads as Korean better than Claude does; his eye decides.
- Offered, not built: a small red name seal in Hangul on Painting. It needs the spelling of his Korean name from him; Claude never guesses it.
- Painting, polish: the picture washes in, far mountains first; each stop comes up softly; mist drifts; links answer the mouse; the hint fades after the first move.
- Dark room, polish: the shadow under each taped page leans away from the light; dust drifts in the beam; a fine grain keeps the light's edge smooth; with a mouse the arrow hides in the dark (the light is the pointer) and returns over links; the wall switch's rocker flips; with the lights on, a soft light from overhead. Still no flicker.
- Loud: only its corner link changed. Why: Dan, "I like the Loud menu one's feel and polish."
- Fonts: Caveat is no longer loaded anywhere (it was the sticky note in the deleted phone room). Fraunces, Inter and Anton stay.
- The pictures in the picker are real screenshots of each theme (480 by 600, WebP, in `images/themes/`); the Dark room's shows the light on his name, since a picture of the dark would be a black square.

### December 21, 2026: About is inside every theme
- Decision: "About" in a theme opens About in that theme's look, never the regular About page. Dan, after trying the themes: "for the themes, I like it, but i think the about page should also match the themes, not take us back to this standard about page when clicked on".
- So themes now cover the front page and About. No theme links to the regular About, Projects or Writing page. Endings offer "The regular site" only.
- Replaces, from "Claude's choices in the themes round": "Themes cover the front page only, not Writing, Projects or About," and "Endings: About and 'The regular site.'"
- Also this round: Home's bio changed (his words, the same day; root `DECISIONS.md`), so every theme now shows three sentences, not four.

### December 21, 2026: Claude's choices in the About round, for Dan to look over
Dan saw screenshots before the pull request. These are Claude's, and he can change any of them.
- The words are the About page's own, word for word, kept in `content.js` next to Home's: the three paragraphs, "Where to find my work" with its three places, "Say hello" with its line, and his email. Nothing new is written in his voice. The saved check compares `content.js` with `about.html`, so when the About page changes the themes can't fall behind without the check failing.
- About's "Apps I've built: Projects" goes to the theme's own Projects part (Loud's Projects screen; back along the painting; back up the wall). Why: a link to the regular Projects page would be the same thing he objected to with About. Its other two places (his Substack and GitHub) leave the website, as they do on the regular About page.
- Loud: About is a fifth screen with its own address, so the phone's Back button (<) steps back to the menu like the other screens. The three paragraphs are in a smaller reading size than Loud's other cards. Why: they are 28, 54 and 39 words long, where Loud's other cards hold a name or a line or two, and long text in heavy capitals is tiring to read (Claude's reading, untested). On a phone 360 pixels wide the stack still scrolls inside the screen. Turned down: cutting the paragraphs down to fit (they are his words).
- Painting: About is four more stops after Projects (eighteen stops in all, up from fourteen): one for each paragraph, then one with the places and "Say hello." "The end of the painting" comes after it, with "The regular site" only. An address ending in `#about`, `#writing` or `#projects` opens the painting at that chapter.
- Dark room: after Projects, an "About" sign in the glow paint, the three paragraphs lettered on the wall, then one taped page with the places and "Say hello." The wall still ends with the switch.
- The picker's pictures on Home were not retaken: each shows his name, which did not change.
- Not checked: a real Android phone, a real trackpad, the KakaoTalk in-app browser, Safari, an iPhone, the live site.

### December 21, 2026: no About in the themes (pull request 173)
- Decision: About is out of all three themes. Loud's menu has three choices (Hello, Writing, Projects) and four screens. The painting has thirteen stops and ends after Projects. The Dark room's wall has two signs and ends, after Projects, with the switch. `content.js` holds Home's words only.
- Why: the website's About page was removed the same day, Dan's choice (root `DECISIONS.md`, "the website has no About page"): he turned down four drafts of a new one, then answered "a" to removing the page. A theme shows what the regular site shows, so About left the themes with it.
- Thrown away: everything built for About in pull request 172 (Loud's fifth screen and its black box; the painting's five About stops and its opening at an address ending in `#about`, `#writing` or `#projects`; the Dark room's About sign, lettered paragraphs and taped page), and the email link, which was only in About.
- Replaces: "About is inside every theme" and "Claude's choices in the About round" (both December 21, 2026, above).
- An old address ending in `loud.html#about` opens Loud's menu (the saved check tries it).
- Also fixed on the way, Claude's: in Loud the strip of small words along the bottom of the menu ("Pick one") stopped halfway across a computer screen, before this change too. It now repeats enough times to cross any screen twice over, and takes ten times as long to loop, which is the same pace.
- The saved check: its About checks are gone, and three were added (Loud's menu has three choices and no About; the painting has two chapters; the wall has two signs). When it saves screenshots it now doubles the amounts it sends for a trackpad and a mouse wheel: the test browser, drawing at double sharpness for the pictures, hands the page half of each amount, and three of Painting's checks failed for that reason alone, on the published version too.
- Loud's picture in the picker on Home (`images/themes/loud.webp`) was retaken, the same size: the old one showed "04 About" in the menu. The other two pictures show nothing of About and were left.
- Not checked: a real Android phone, a real trackpad, the KakaoTalk in-app browser, Safari, an iPhone, the live site.

### December 22, 2026: the three latest projects, and a photo credit (pull request 182)
- Decision: Home always shows the three latest projects now (Dan's; root `DECISIONS.md`), so the themes do too: My Buena Park, Bearings and the Shared Bible commentary.
- The credit, Claude's, for Dan to look over: My Buena Park's picture shows a park photo by someone else, and the photo's license asks for a credit, so each theme has Home's credit line, with its two links, near that picture. Loud: last in the list, on the lime, because each card there is one big link and can't hold others. Painting: under the project. Dark room: under the project's link, with quieter links than that one.
- How it's made: the words are in `content.js` (`credit`, in pieces), and `creditLine()` there builds the line for all three.
- Changes a rule in `CLAUDE.md`: links that leave a theme went to the regular site's Home, his Substack and the apps themselves only. The credit's two links, to the photo's page and to its license, may leave, too.
- Thrown away: the Video editor's place in the themes.
- The saved check compares the credit with Home's, looks for it in every theme, and checks that it's on the screen with nothing on top of its links. A copy with one break in each theme (no credit in Loud, one pushed off the screen in Painting, one that can't be tapped in the Dark room) fails for all three.
- Not checked: a real Android phone, the KakaoTalk in-app browser, Safari, an iPhone.

### December 22, 2026: the planner is first, and a long name in the Dark room (pull request 185)
- Decision: Assistant to the Project Manager is the first of the three projects in every theme, before My Buena Park and Bearings, as on Home (Dan; root `DECISIONS.md`). The Shared Bible commentary leaves the themes.
- Its name is the longest so far. Under its picture in the Dark room it broke into a long line and a single word, so names there now break into two lines of about the same length, and so do the small labels (`text-wrap: balance` in `dark.html`). Loud and Painting needed nothing.
- `content.js?v=7`.
- Not checked: a real Android phone, the KakaoTalk in-app browser, Safari, an iPhone.

### December 23, 2026: the kind of work he likes, in every theme (pull request 195)
- Decision: Home's new, smaller paragraph about the kind of work he likes is in each theme too, one sentence at a time, right after his opening (`work` in `content.js`), so the themes still hold what Home holds.
- Loud's boxes were colored for three sentences. More are fine now: the colors repeat, so two in a row are never the same (checked with seven).
- Each theme links the site's new tab icon. `content.js?v=8`.
- Checked: `node themes/tests/check.mjs`, 280 passed, 0 failed, and all three in pictures at 360 and 1280 pixels wide. Not checked: a real phone, Safari.

### December 23, 2026: the new opening (pull request 196)
- Decision: every theme shows Home's new opening, three sentences again. The paragraph about the kind of work he likes is gone, and so is `work` in `content.js` (`?v=9`). It replaces the entry above; Loud's repeating colors and the tab icon stay.
- Checked: `node themes/tests/check.mjs`, 255 passed, 0 failed, and all three in pictures at 360 and 1280 pixels wide. Not checked: a real phone, Safari.

### December 23, 2026: the opening is one sentence (pull request 197)
- Decision: every theme shows Home's new opening, one sentence, Dan's own words (`content.js?v=10`). It replaces the entry above.
- Checked: `node themes/tests/check.mjs`, 243 passed, 0 failed, and all three in pictures at 360 and 1280 pixels wide. Not checked: a real phone, Safari.

### December 23, 2026: Loud says the opening in six boxes (pull request PRNUM)
- Dan, after pull request 197 went live: "ok this looks better on the main page, the painting page, and the dark room. but not in LOUD. not sure how we should fix that." Loud's Hello screen was built for a stack of boxes, one to a sentence, so one sentence left one small box on an empty screen.
- Decision: shown two on the real page, he chose A ("let's do A"): the sentence, word for word, cut into six slanted boxes that step down the screen. "mental health," "and family life," and "simple apps" are big; the words between them are small.
- Turned down: B, the whole sentence in one giant box with those words highlighted. It read more like a poster than a game's menu, and on a small phone it broke "family life" and "simple apps" across two lines.
- How it's made: the pieces are `shout` in `content.js` (`?v=11`), and the page draws them as one paragraph, so a screen reader hears one sentence. The saved check compares the joined pieces with Home. The colors that repeated for any number of sentences (pull request 195) are gone with the old boxes.
- Found on the way: the first size check looked only at the screen's edges, and missed a box cut off by the list that holds it ("write about" without its "I" on a computer). The saved check looks at both now.
- Checked (December 23, 2026, on Dan's Mac, in Chrome without a window): `node themes/tests/check.mjs`, 246 passed, 0 failed; Loud's Hello in pictures at ten sizes, from 320 by 568 to 1920 by 1080, with a phone turned sideways, and while the boxes slam in. Not checked: a real phone, Safari.
