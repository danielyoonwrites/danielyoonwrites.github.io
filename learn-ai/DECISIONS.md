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
- Two ways around it: the front page has a line for anyone who wants to use AI today, which opens "Your first chat," and anyone who wants AI architecture first can open part 4 right away. Nothing is locked.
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
- Why: a live AI needs a server, a key and a daily limit, and it costs money. It would also answer differently each time, so a lesson couldn't count on showing what it's about. People take a request with them instead, and try it in a real chat.
- Turned down: a small server like the planner's.
- Written examples say so: "An AI might write" is on each answer that was made up for a lesson. One chat is real ("It likes to agree with you"), and it's word for word as a study printed it, down to the researchers' own "answer as concisely as possible."

### December 27, 2026: a lesson for somebody who has never opened an AI app
- What: "Your first chat" is the second lesson. It names three apps, lets the person tap through a practice chat where nothing can go wrong, and gives two habits: don't type what a stranger shouldn't read, and check what matters. The app remembers which one they picked, and puts a button that opens it beside every request.
- Why: a helper that argued against the first draft said that every lesson ended with "paste this into the AI you use," and nothing told a beginner how to get one. It was right.
- The three are ChatGPT, Claude and Gemini, in the order of the alphabet, with no ranking. Names, ages, ads and the makers' names come from the stores' and the makers' pages, opened December 27, 2026. They'll change, so they're in one place (`APPS` in `js/widgets/start.js`).
- Claude, which helped make this app, is one of the three, and 27 of the 100 sources are its maker's pages. The About page says both.
- Why second: nearly every lesson ends with something to paste into a real chat, and in an earlier draft the way to get one was ten lessons in. One look at the machine comes before it, because that's the reason for the second habit. Turned down: putting it first, which would send people off to another website before they'd learned anything here.
- It sends people to the website first, and mentions the phone app after that. Why: there's nothing to install, and no look-alike app to pick by mistake. On an Android phone, Gemini's app also takes the place of Google Assistant (https://play.google.com/store/apps/details?id=com.google.android.apps.bard, opened December 27, 2026), and that shouldn't come as a surprise.
- OpenAI's own help pages couldn't be opened from Claude's cloud computer. What the app says about ChatGPT comes from its pages in Apple's and Google's stores, and the lesson says so.
- How to paste: Google's help for Android says "Touch & hold where you want to paste," then "Tap Paste" (https://support.google.com/docs/answer/161768?hl=en&co=GENIE.Platform%3DAndroid). Apple's guide for iOS 27 says "Touch and hold where you want to paste the text or image, then tap Paste" (https://support.apple.com/guide/iphone/copy-and-paste-between-devices-iph220ea8dca/ios). Its guide for iOS 26 says to tap instead of holding (https://support.apple.com/guide/iphone/copy-and-paste-between-devices-iph220ea8dca/26/ios/26). So the app says to touch and hold, and to tap once more if Paste isn't there. All three pages were opened December 27, 2026.

### December 27, 2026: part 1 ends with saying it yourself
- What: a friend asks, "So what is ChatGPT, really?" The person says it out loud or types it, and only then sees four points to tick, each with the lesson it came from.
- Why: the first thing in `SPEC.md` that a person should be able to do at the end is to say what a language model is in their own words, and nothing in the app asked them to. What they type there isn't kept, so nobody has to feel watched.

### December 27, 2026: a study taken out, and two put in
- "Signs and locks" had a chart from a new study. Its percentages weren't possible with the number of tries it reported, so the study is out: the chart, the facts and the source.
- In its place: AgentDojo, from ETH Zurich and Invariant Labs (https://arxiv.org/abs/2406.13352, 2024), and "The Attacker Moves Second," by researchers at OpenAI, Anthropic, Google DeepMind and others (https://arxiv.org/abs/2510.09023, 2025). In the first, two written rules cut the attacks that worked from 58 in 100 to 42 and 28, and a lock on the tools cut them to 7. In the second, the same two rules failed at least 95 times in 100 on three of four models, once the attacks could keep changing. The second one is why the lesson doesn't say that a written rule cuts attacks in half.
- Worth doing with any study that isn't well known: work out whether its percentages are possible for the number of tries it reports.

### December 27, 2026: the screen about privacy says what to do
- "What to keep off the desk" quoted a company's legal terms and left people to work them out. Now it says it in plain words (people may read some of the chats, and the chats may be used for training), says where the switch is in Claude and in Gemini, and says, "If you're not sure, turn it off." It also says what the switch doesn't do.
- For ChatGPT it says only to look through the settings, because OpenAI's page couldn't be opened.

### December 27, 2026: a model can run on your own computer
- What: a screen in "What it costs" ("Or run one yourself"), a question in Practice, the word "open-weight model," a line at the end of "What to keep off the desk," and a line in the setup planner when the thing it's for can see something private.
- Why: Dan asked for "different ways to set it up." Every setup in the first draft sent what you type to a company. For notes that may not leave a building, that's the first question, and there's an answer.
- The sources are the makers' and researchers' own papers. The lesson names no program to run one with, because the pages of the best-known ones couldn't be opened from Claude's cloud computer.

### December 27, 2026: "What it's good for" opens part 3
- What: jobs you can check at a glance, with six requests to copy, each with a way to tell if it worked.
- Why: the first draft went straight to what can go wrong. Somebody new needs a good first job more than another warning.

### December 27, 2026: what to keep off the desk comes early
- Why: from part 2 on, the app asks people to paste things of their own. The lesson on what not to paste was in part 3, after they'd have done it. It's now right after "Only what's on the desk," and each request that needs something of theirs says it again in one line.

### December 27, 2026: real machines, but small ones
- Why: the first thing on the screen is a machine that really guesses the next word, by counting two books. Everything it says can be traced to a line in a book. That's the difference between being told what a language model does and seeing it.
- Turned down: running a small downloaded language model in the browser. A safety check in Claude's session refused to run the downloaded model files, so Claude left it out and didn't look for a way around. The app says that a real model learns numbers and doesn't count.

### December 27, 2026: every fact has the source's own words beside it
- Why: Dan's rule is accuracy first, and this is a subject where people repeat things that aren't so. Each lesson ends with its sources. A script opens every page and compares each quotation, word for word.
- What it can't check is whether the lesson says the right thing about the quotation. Helpers read each claim beside its source for that. In the first draft they found that 66 of the 72 sourced lines in the first sixteen lessons held as they were worded, and about 80 in the rest. Everything they found was fixed or taken out.

### December 27, 2026: where sources disagree or were corrected
- **The résumé study** ("Check what matters" and "It's still yours"): its authors corrected their numbers on August 29, 2026 (https://arxiv.org/abs/2407.20371, version 3). The app uses the new ones and tells the story, since it's a lesson in checking.
- **The consultants study** ("What to hand over"): people with AI did worse on the job that was past what it could do. The app says only that. How much worse is unsettled: the published abstract says "19% less likely" to get it right (Organization Science, 2026, https://doi.org/10.1287/orsc.2025.21838, read as an abstract only), and another paper (https://arxiv.org/abs/2607.12125) describes the 2023 draft as "19 percentage points worse," which is a bigger gap. The draft couldn't be opened from here. Unverified which one is right. To check: open the draft at https://mitsloan.mit.edu/sites/default/files/2023-10/SSRN-id4573321.pdf and look for how often each group got the harder job right.
- **The study on agreeing** ("It likes to agree with you"): its text says "47% higher," which could mean two things. Its chart settles it: people backed whoever was asking 39% of the time, and the models between about 77% and 94%. So the app says "more than twice as often" (https://arxiv.org/abs/2510.01395, Figure 2b).

### December 27, 2026: no word sums
- Taken out: "king minus man plus woman equals queen." Why: the usual demonstration isn't allowed to answer with the words you put in, and that rule does a lot of the work ("the model is forced to return a different concept than any of the original ones," https://arxiv.org/abs/1905.09866). It's a trick that would have to be explained away, so the lesson uses a map of words that are near each other.

### December 27, 2026: no streaks, points, badges or certificate, and nothing is locked
- Why: the app is for learning something, not for coming back every day. A missed day shouldn't feel like losing. "Next" works before the hands-on part is done, because a stuck beginner should be able to go on.

### December 27, 2026: how Practice chooses its questions
- The ones missed come first, then the ones never asked, then the ones it's time to see again. Each right answer makes the wait longer: 1, 3, 7, 16, then 35 days. Those numbers are Claude's guess at a sensible spacing.
- Right after a missed question comes the reason, not a score.
- Nearly every lesson has a question about a case that the lesson didn't use. Remembering an example isn't the same as being able to use the idea.

### December 27, 2026: fair questions
- In the first draft, the right answer was the longest of the three in 95 of 125 questions, so anybody could pass by choosing the longest. About 150 answers were rewritten. A saved check keeps it under a third.

### December 27, 2026: six tools to come back to
- The word machine, the piece counter, a request builder, standing instructions, a setup planner and a cost calculator. Why: these are the parts of the lessons that are useful after the lesson is over.

### December 27, 2026: the planner is rules, not an AI, and it looks for the simplest setup
- Why: the most useful advice in all the sources is to start simple and add a part only when a test fails. Rules can be checked: a saved check goes through every mix of answers, 7,200 of them.
- It asks for a guess first, in the lesson only, and then compares. Why: guessing before you're told is practice. Being handed a plan isn't.
- It knows five shapes. "A lead and helpers" and "write and check" are in "Fixed path or open road" but not here, because each is a thing to add later, not where a first setup starts.
- "It goes straight to the person who asked" is its own answer, because nobody reads it first. That changes the locks and the tests.
- Somebody's email or calendar, and the web, are two different answers, because they bring different warning signs. The planner counts the signs that come along with an answer. A beginner can't be expected to know that opening a web page can carry something out.
- With all three signs, it says to take one away, or to let nothing happen without a yes. That second way is OWASP's: "any [A,B,C] agent needs per-action human approval" (the page is in the app's list of sources, "LLM01:2026 Prompt Injection").
- It says where to start in plain words, and names no product. Google's place for this, Gems, is going away on personal accounts, starting November 2026 (https://support.google.com/gemini/answer/15146780, opened December 27, 2026), and the others will change too.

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
