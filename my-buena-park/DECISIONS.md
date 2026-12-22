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
