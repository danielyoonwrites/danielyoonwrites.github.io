# The Next Word: decisions

Each one says whose choice it was. "Claude's choice" means Dan hasn't looked at it yet, and can change it.

### December 27, 2026: what Dan asked for
- Dan: "Let's build an app. Look through our brain and learn about AI architecture. Then help me build an app that teaches AI architecture and it's concepts. Like different ways to set it up, things to consider, how to use it properly." "Then make it teach basic things like how to promote well, how to use AI well." "Build an app that let's people without experience really grow deep in learning how to use AI and how to use it well." "And understand what LLM actually are." Later the same day: "Use helpers if needed."
- Claude read "promote" as "prompt." If he did mean promoting something, that part is missing.
- Everything below is Claude's choice for the first version, told to Dan in the pull request.

### December 27, 2026: a full first version, built without stopping to ask
- Why: it's what he did with the code refresher on December 23. Something he can hold on his phone is easier to have an opinion about than a plan.

### December 27, 2026: start with what a language model is, and only then how to use it
- Why: the order is what it is, asking well, using it well, setting it up. "Give it a way out" and "check what matters" are only rules to memorize until you've seen why it makes things up. AI architecture comes last, because each part of a setup is an answer to a limit that the person has met by then.
- Anyone who wants AI architecture first can open part 4 right away. Nothing is locked.
- Untested: nobody new to AI has tried this order.
- Turned down: starting with prompting tips (quicker, but soon out of date), and starting with AI architecture (nothing to hang it on).

### December 27, 2026: two pictures carry it all, the machine and the desk
- Why: a beginner needs one place to put every new word. The model is a machine that guesses the next piece. The desk is what it can see. Each part of a setup either puts something on the desk or does something with the words that come out.
- The risk in the picture is that people imagine somebody sitting at the desk. The app says there's nobody there, and the real term is always given too.

### December 27, 2026: do something first, then give it a name
- Why: "grow deep" takes using it. Each lesson has something to try before the word for it appears, and questions that come back later in Practice.
- Turned down: articles to read, and videos.
- Whether people remember more this way with this app is untested.

### December 27, 2026: no live AI in the app
- Why: a live AI needs a server, a key and a daily limit, and it costs money. It would also answer differently each time, so a lesson couldn't count on showing what it's about. People take a request with them instead, and try it in the AI they already use.
- The chats in the lessons are written for them. The About page says so, and one chat that is real (lesson 19) says that it is.
- Turned down: a small server like the planner's.

### December 27, 2026: real machines, but small ones
- Why: the first thing on the screen is a machine that really guesses the next word, by counting two books. Everything it says can be traced to a line in a book. That's the difference between being told what a language model does and seeing it.
- Turned down: running a small downloaded language model in the browser. A safety check in Claude's session refused to run the downloaded model files, so Claude left it out and didn't look for a way around. The app says that a real model learns numbers and doesn't count.

### December 27, 2026: every fact has the source's own words beside it
- Why: Dan's rule is accuracy first, and this is a subject where people repeat things that aren't so. Each lesson ends with its sources. A script opens every page and compares each quotation, word for word.
- What it can't check is whether the lesson says the right thing about the quotation. Helpers read each claim beside its source for that.
- Left out because no page for it could be opened: who first named the "lethal trifecta" (lesson 31 gives the name, and says only that people who work on this use it).

### December 27, 2026: where sources disagree or were corrected
- **The résumé study** (lessons 18 and 22): its authors corrected their numbers on August 29, 2026 (https://arxiv.org/abs/2407.20371, version 3). The app uses the new ones and tells the story, since it's a lesson in checking.
- **The consultants study** (lesson 17): the app says people with AI were "19% less likely" to get the hard job right. Those are the words of the published abstract (Organization Science, 2026, https://doi.org/10.1287/orsc.2025.21838), and only the abstract could be read. Another paper (https://arxiv.org/abs/2607.12125) describes the 2023 draft as "19 percentage points worse," which is a bigger gap. The draft couldn't be opened from here. Unverified which one is right. To check: open the draft at https://mitsloan.mit.edu/sites/default/files/2023-10/SSRN-id4573321.pdf and look for how often each group got the harder job right.

### December 27, 2026: no streaks, points, badges or certificate, and nothing is locked
- Why: the app is for learning something, not for coming back every day. A missed day shouldn't feel like losing. "Next" works before the hands-on part is done, because a stuck beginner should be able to go on.

### December 27, 2026: how Practice chooses its questions
- The ones missed come first, then the ones never asked, then the ones it's time to see again. Each right answer makes the wait longer: 1, 3, 7, 16, then 35 days. Those numbers are Claude's guess at a sensible spacing.
- Right after a missed question comes the reason, not a score.

### December 27, 2026: fair questions
- In the first draft, the right answer was the longest of the three in 95 of 125 questions, so anybody could pass by choosing the longest. About 150 answers were rewritten. Now it's 16, and a saved check keeps it under a third.

### December 27, 2026: six tools to come back to
- The word machine, the piece counter, a request builder, standing instructions, a setup planner and a cost calculator. Why: these are the parts of the lessons that are useful after the lesson is over.
- The planner is rules, not an AI: seven questions, then the simplest setup that could work, with the lesson behind each reason. It warns when strangers' words, something private and a way to send things out come together.

### December 27, 2026: the pencil look
- Why: a pencil fits people who are starting to learn, and its parts already mean something. Yellow is the desk, pink is the eraser (made up or wrong), and green is the metal band (checked). The heavier a word is drawn, the likelier the machine thinks it is, and that's the one bold idea.
- It has its own look, like the other apps in this repository.
- The typeface is Atkinson Hyperlegible Next, made for easy reading by the Braille Institute. Its zero has a slash, which can't be switched off. Claude kept the typeface anyway.

### December 27, 2026: closing a lesson goes back to the list it was opened from
- Why: every screen of a lesson has its own address, so the phone's < goes back one step. Closing a lesson skips all of those steps at once.

### December 27, 2026: two quick taps on one spot count as one
- Why: after a tap, another button often comes up in the same place, and a second tap out of habit would press it. The word machine's words are the exception.

### December 27, 2026: the name is a working name
- "The Next Word" is what a language model does, one word after another. Dan names his apps himself.

### December 27, 2026: a hidden page for now
- Not linked from the website and not listed in search engines, like the other new apps, until Dan has tried it.
