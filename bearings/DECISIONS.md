# Bearings: decisions

Each decision with its reason, oldest first. Only add to this file; if a decision changes, add a new entry that says which one it replaces.

### December 19, 2026: built from Dan's rubric, as an app anyone can pick up
- Decision: turn Dan's "Idea and priority filter" rubric into an app. Dan: "The point is that anyone can pick this up and use this, to help them find direction for their life when they are overwhelmed by all the choices of things that can do with their lives," then "ok start building."
- How: one question at a time, big buttons, a one-line inbox, so it stays quick for someone who's overwhelmed. The scores never choose a direction: people write their own first.

### December 19, 2026: twelve life areas, plus your own
- Decision: Dan asked whether a direction like art or creativity was missing. The first ten areas came from the Valued Living Questionnaire, whose authors say the list is not exhaustive. Frisch's Quality of Life Inventory has Creativity and Money as their own areas, so both were added, and anyone can add an area of their own.
- Turned down: Frisch's Home, Neighborhood and Self-Esteem as fixed areas (self-esteem is a feeling, not a direction; the other two fit better as someone's own area).

### December 19, 2026: the name Bearings
- Decision: Dan chose "Bearings" from three ideas (Bearings, Focus Park Cut, Whittle). Searches of App Store listings on December 19, 2026 found no life or goals app by that name; it isn't a trademark search. Lodestar, Keel, North Star, Life Compass and Anchor were already taken.

### December 19, 2026: a public copy on the website, saved in the browser
- Decision: Dan's "Add it" (after asking, "it should be fine to have a copy there because Bearings doesn't use AI or anything right?"). The website copy has no AI, no server and no sign-in; each visitor's answers stay in their own browser, and clearing the browser's data erases them.
- Its place on the Projects page: after Fewer spam calls, before This website. Claude chose it; Dan named no spot.

### December 19, 2026: first on the Projects page
- Decision: Dan: "move bearings up, before the Bible one." It replaces the spot after Fewer spam calls. Details in the root `DECISIONS.md`.

### December 22, 2026: second on the Projects page
- Decision: the newest app goes first now (Dan's rule, pull request 177), so My Buena Park is before Bearings there. Bearings is still first on Home, and its phone is the one in front. It replaces first on the Projects page. Details in the root `DECISIONS.md`.

### December 22, 2026: second on Home too (pull request 182)
- Decision: Home always shows the three latest projects now (Dan's rule), so My Buena Park is first there and Bearings second, on the phone at the left. It replaces first on Home. Details in the root `DECISIONS.md`.

### December 23, 2026: a score's badge keeps its size (pull request PRNUM)
- Decision: the badge with an option's score never shrinks (`flex: none` on `.score`). Beside a long title it was squeezed to 33 pixels while "8/10" needed 38, so the score ran past the orange edge (the first card in Maya's example, on a phone and on a computer).
- Checked: every badge in Maya's and James's examples, at 320, 360, 768 and 1280 pixels wide.
