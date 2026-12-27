# The Next Word: the plan

A working name. Dan names his apps himself.
Started December 27, 2026. A hidden page for now: https://danielyoonwrites.github.io/learn-ai

## What Dan asked for (December 27, 2026)

> "Let's build an app. Look through our brain and learn about AI architecture. Then help me build an app that teaches AI architecture and it's concepts. Like different ways to set it up, things to consider, how to use it properly."

> "Then make it teach basic things like how to promote well, how to use AI well"

> "Build an app that let's people without experience really grow deep in learning how to use AI and how to use it well"

> "And understand what LLM actually are"

"How to promote well" is read as "how to prompt well." "Our brain" is Dan's private notes. What's in them stays there: everything in the app comes from public pages that were opened again.

## Who it's for

Anyone with no experience: no code, no math, no AI account needed to start. It's for adults and older students, on a phone first.

## What a person can do at the end

1. Say in their own words what a language model is, and why it makes things up.
2. Ask it for something and get what they needed, with fewer tries.
3. Decide what to hand over, what to check, and what to keep to themselves.
4. Look at any AI setup and name its parts, and choose the simplest setup that does a job.

Whether it really does that for anyone is untested. Nobody but Claude and its helpers has used it yet.

## The two pictures that hold it together

- **The machine** is the model. It looks at everything so far, weighs every possible next piece, picks one, and repeats.
- **The desk** is the context window. The machine can only use what's on the desk, and what it writes lands on the desk too.

Every idea in AI architecture is one of two things: a way to put something on the desk (instructions, files, looked-up pages, memory, tool results), or something done with the words that come out (shown to you, carried out as an order, passed to another desk, checked). The app says plainly that nobody is sitting at the desk, and always gives the real term too.

## The lessons (34)

Each lesson is three to seven short screens. The person does something first, then the idea gets its name. Nearly every lesson has a question near the end. The last screen has one sentence to keep, one thing to try for real (most of them in the AI chat they already use), the new words, a "Go deeper" fold-out, and "Where this comes from," with the sources' own words.

**Part 1. What it is**
1. One word, then the next (the word machine, on two books)
2. It reads in pieces (the real list of pieces)
3. Meaning as numbers (words as places on a map, and the bias in them)
4. It looks back (which earlier words matter: attention)
5. How it learned (a tiny network learns on the phone)
6. From guessing to helping (the person is the rater)
7. Why it makes things up (real lines and made-up lines)
8. Same question, different answer (the dial)
9. Is it thinking? (what's known, what's argued about)

**Part 2. Asking well**
10. Only what's on the desk
11. Say what done looks like
12. Show it one
13. Give it a way out
14. The first answer is a draft
15. Magic words
16. Build one, and test it

**Part 3. Using it well**
17. What to hand over
18. Check what matters
19. It likes to agree with you
20. What to keep off the desk
21. Keep your own skill
22. It's still yours

**Part 4. Setting it up** (AI architecture)
23. The model is one part
24. How big is the desk?
25. Standing instructions
26. Give it your papers
27. Give it hands
28. Let it run
29. Fixed path or open road
30. One desk or many
31. Signs and locks
32. Try it before you trust it
33. What it costs
34. Draw your own

Lessons can be opened in any order. Nothing is locked, and Next works before the hands-on part is done.

## The other tabs

- **Practice**: five questions at a time, from the lessons the person has done (or from anywhere, before the first one). The ones missed come first, then the ones never asked, then the ones it's time to see again.
- **Tools** (six): the word machine, the piece counter, the request builder, standing instructions, the setup planner, and the cost calculator.
- **Words**: every term in a plain sentence or two, with the lesson that shows it.
- **About**: what's real and what isn't, what's saved and a button that erases it, every source, and thanks.

## The machines are real

Nothing on screen is faked to look like AI.
- The word machine counts what follows what in two public-domain books by Lewis Carroll. "See why" shows the real lines.
- The piece reader uses the list of pieces OpenAI publishes for GPT-4o and GPT-5.
- The tiny network really learns, on the phone, from American town names.
- The word meanings and the search by meaning use real, public word vectors (GloVe).
- The planner is a set of rules from the lessons, not an AI.
- The example answers from an AI chat are written for the lessons, and the app says so. One chat is real and comes from a study (lesson 19).

## What it leaves out, and why

- **No live AI.** It stays free and private, with no key and no account. The person practices in the AI chat they already use, with requests they can copy.
- **No accounts, no server, no tracking.** Progress is saved in the browser.
- **No streaks, points or badges.**
- **No certificate.**
- **No news and no "best AI" list.** They'd be wrong within weeks. Prices and sizes carry the date they were checked.

## Accuracy

Every fact in a lesson has a source that was opened, and a quotation from it. `tests/check-quotes.mjs` opens every page again and compares each quotation with it, word for word; it checks the prices in lesson 33 too. Where experts disagree, the lesson says so. Findings from one study say which study, when, and on whom.

A quotation that matches only shows that the words are there. Whether the lesson says the right thing about them takes a reader, so a new lesson, or a changed fact, gets a fresh helper that reads the claim beside its source.

## The words

`tests/content-test.mjs` holds most of these.
- Say "you." Use plain words and short sentences, and sentence case everywhere. A term comes after the thing it names, never before.
- No more than 70 words to read on a screen, and far fewer is better. The hands-on part explains the rest.
- No exclamation marks in the app's own voice, no emoji, no dash as a pause, no arrows, no words in capitals (except short names like RAG and API). Curly quotes.
- Never write as if the machine wants, knows or feels something without saying what that stands for. Nobody is sitting at the desk.
- A button starts with a verb and says what it does.
- Questions are fair: three answers, one right, a reason with each, and nothing given away by length. Being wrong is never scolded.
- Every term in Words is said in the lesson it points to.

## The look: a pencil

- Pencil yellow is the desk: whatever is on yellow is what the machine can see, or what the person can touch.
- White paper for reading, graphite for ink. White slips on the desk are the person's words. The machine's words are written straight on the yellow.
- Eraser pink means made up or wrong. The green of the pencil's metal band means checked.
- One typeface, Atkinson Hyperlegible Next, made for easy reading by the Braille Institute. Its zero has a slash, and that can't be switched off.
- **The heavier the word, the likelier.** The weight of the letters shows how likely the machine thinks a word is. It's the one bold idea, and it's on the first screen.
- Dark mode is a slate board. The machine's words are yellow there.
