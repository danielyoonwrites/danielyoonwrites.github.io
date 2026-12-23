# Code refresher: decisions

### December 23, 2026: what Dan asked for
- Dan: "Build a simple app that can help me relearn the skills and terms and how to use it again. Follow best practices and documentation" (about HTML, CSS and JavaScript).
- Everything below is Claude's choice for the first version, told to Dan in the pull request.

### December 23, 2026: typing code and answering questions, not reading
- Why: "how to use it again" takes using it. For the terms, research on memory points the same way: a 2023 paper by Ferreira and Wimber (https://pmc.ncbi.nlm.nih.gov/articles/PMC10519161/) says in its introduction that being tested helps long-term memory more than studying again. Claude has this from a helper's summary of the paper, and it's about memory, not about code. Whether these lessons work for Dan is untested.
- Turned down: a cheat sheet to read, and videos.

### December 23, 2026: the checks look at what the code does
- Why: there's more than one right way to write almost anything, and "wrong" on code that works would be discouraging and untrue. The exceptions are lessons about how something is written (template literals, no `!important`, nesting).

### December 23, 2026: a part on newer features
- Why: someone who has been away gains most from what changed. Chosen: dialogs, nesting, `:has()`, container queries, `?.` and `??`, all in every main browser by the end of 2023.
- When Dan last did this work isn't known, so some may not be new to him.

### December 23, 2026: plain files, a plain text box for the editor
- Why: the app is made of what it teaches, so its own code can be read as an example, and there's nothing to build.
- Turned down for now: an editor with colored code (CodeMirror, as in the writer app). It would be nicer to type in, but it needs a build step.

### December 23, 2026: the learner's code is sealed off, and endless loops are stopped
- Why: code typed by hand goes wrong. In testing, `while (true) {}` froze the whole app, so each loop now counts its turns and stops.

### December 23, 2026: a hidden page for now
- Not linked from the website and not listed in search engines, like the other new apps, until Dan has tried it.
