# My Buena Park: decisions

Each decision with its reason, oldest first. Only add to this file; if a decision changes, add a new entry that says which one it replaces.

### By December 20, 2026: what it is, and what it leaves out
- Decision: a phone-friendly web app first, not an app store app. No AI and no polls in the first version. Public information only, each fact with its official page.
- It's a template: a later city gets its own file of facts and is named "My" plus the city's name.
- The colors are the blue and gold of the city's website, so it feels familiar. Red is only for 911. No city seal or logo.
- The look: polished, but simple enough for an older adult to follow. Eight large tiles, 18-pixel text, labels on every icon, and a button back to Home on every screen.

### December 22, 2026: bus times before a second city
- Decision: Dan picked bus times as the next thing to build, ahead of making the app ready for another city.
- How: OCTA's public schedule file, made into a small file by a script, for stops up to half a mile past the city's edges. Claude's choices, for Dan to look over: OC Bus only, scheduled times only, no map and no saved stops, location never saved or sent, and no times at all once the schedule ends.

### December 22, 2026: public, on the website (pull request 176)
- Decision: Dan: "Yes but this app should be public and on my portfolio site." Then, after seeing the app, its card, and its note in pictures: "Yes, make it public and open the pull request." It replaces keeping the app private.
- On the Projects page it's fourth, after the Video editor, with words Dan approved in chat (root `DECISIONS.md`, the same day).
- The code moves here from a private repository, and this folder is its only home.
- Changed for that: old news takes itself down, every fact but one was read again on its official page (`PROGRESS.md` says which), About says who made the app and how to report a mistake, and nothing calls it "open-source," because it has no license.
- Building inspections: the city's page says that number "is connected to an answering machine and should be used only to request inspections," so the app says to leave a message instead of calling a person, and links to the city's page.
- Planning: the city's request page links to a planning form that says it "does not exist." The app opens the Planning Division's own page instead, which sends people to its Ask a Planner portal.
- The name stays. Checked that day: the US trademark search has no filing for exactly "My Buena Park," and Google Play showed no app by that name in the first 30 results. Apple's store couldn't be checked. The address mybuenapark.com is someone else's, so nothing here ever uses it.

### December 22, 2026: first on the Projects page
- Decision: it's first there, because the newest app goes first (Dan's rule, pull request 177). It replaces fourth, after the Video editor. Details in the root `DECISIONS.md`.

### December 22, 2026: first on Home too (pull request 182)
- Decision: Home always shows the three latest projects now (Dan's rule), so My Buena Park is the first of them, and its phone is the one in front. The lake photo in its picture is credited there, too. It replaces "on the Projects page only." Details in the root `DECISIONS.md`.

### December 22, 2026: an opening screen with real photos (pull request 179)
- Decision: Home opens on a photo, and the app looks like an app. Dan: "i like the site, but it looks very underwhelming when we open it, can we change it, maybe with a picture of buena park, and things like that to make it look like a real app people might want to use? right now it looks like an outdates text blog." He also asked which free visuals could be used.
- Which photo: Claude showed three openings in mock-ups (a lake photo, a street map, and Grand Avenue around 1941). Dan: "use the free visuals." He didn't name one, so Claude used its pick, the lake, and told him.
- What changed: a photo with the date and the name on it, search over its bottom edge, eight colored buttons instead of eight tall tiles, "This week" as cards, a card for the next bus with the train station's sign, and a bar at the bottom of every screen. The other screens have the same frame, in blue. The blue, the gold, and the lettering stay.
- 911 moved. It was at the very top. Now it's under the search box on Home, and under the screen's name everywhere else. The checks measure that it's in view as soon as a screen opens, in every language, with larger text, and on a phone held sideways.
- Why a photo of the place: "users ignore purely decorative images that don't add real content to the page" (Nielsen Norman Group, 2010, https://www.nngroup.com/articles/photos-as-web-content/).
- Why a bar with words instead of a menu button: people use links they can see more. In a study with 179 people, "On mobile people used the hidden navigation in 57% of the cases," against 86% when some of the links showed and the rest were in a menu (Nielsen Norman Group, 2016, https://www.nngroup.com/articles/hamburger-menus/).
- Untested: whether this look makes people want to use the app.
- Thrown away: the plain blue top, the line under each tile, "A to Z" in the name of All services, and the other two openings.
