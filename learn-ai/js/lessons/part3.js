// Part 3. Using it well. (See part1.js for how a lesson is laid out.)

export const PART3 = [
  {
    id: 'hand-over', part: 3, title: 'What to hand over',
    steps: [
      { title: 'Two questions first', say: ['Before you give it a job, ask yourself two things. **What happens if it’s wrong? And could I tell?**'],
        do: { kind: 'sort', bins: [{ id: 'hand', label: 'Hand it over' }, { id: 'both', label: 'Do it together' }, { id: 'keep', label: 'Keep it' }], items: [
          { text: 'Ten names for a community garden', bin: 'hand', because: 'If eight are bad, you’ve lost nothing, and you’ll know at a glance.' },
          { text: 'How much medicine to give a child', bin: 'keep', because: 'A wrong number could do real harm, and it would sound just as sure as a right one. Read the label and ask a pharmacist.' },
          { text: 'A first draft of a cover letter', bin: 'both', because: 'It can get you past the blank page. The facts have to be yours, since you’re the one who’ll be asked about them.' },
          { text: 'Fixing the commas in an email', bin: ['hand', 'both'], because: 'Easy to check and easy to undo. Read it once more before you send it, in case it changed more than commas.' },
          { text: 'Whether to forgive your sister', bin: 'keep', because: 'It can help you think out loud. It doesn’t know her, and it won’t be at the table with you.' },
          { text: 'Summing up a long article that you’ll quote in public', bin: 'both', because: 'Let it find the parts that matter. Then read those parts yourself before you quote a word.' } ],
          end: 'If you’d sort one of these another way, you may well be right. The two questions matter more than the list.' } },
      { title: 'The line isn’t where you’d think', say: ['In one experiment with 758 consultants, there were 18 tasks that AI was good at, and one that it wasn’t. They looked about equally hard.', 'On the 18, the people with AI finished more, finished faster, and did better work.'],
        do: { kind: 'guess', ask: 'On the odd one out, how did people with AI do, next to people without it?', min: -50, max: 50, step: 1, start: 0, truth: -19,
          show: (v) => (v === 0 ? 'just as likely to get it right' : `${Math.abs(v)}% ${v < 0 ? 'less' : 'more'} likely to get it right`),
          after: 'They did worse than people who had no AI at all. A wrong answer from an AI looks as good as a right one.' } },
      { title: 'What you know still counts', say: ['In another study, 5,172 people who answer customers’ questions were given an AI helper. On average, they solved 15% more problems an hour.'],
        do: { kind: 'pick', ask: 'Who got the most out of it?', options: [
          { text: 'The newest and least skilled', right: true, because: 'They got faster and better. The most skilled got a little faster, and the quality of their work slipped a little.' },
          { text: 'The most skilled and experienced', because: 'They gained a little speed and lost a little quality.' },
          { text: 'Everyone about the same', because: 'The average hides a lot. It helped beginners far more.' } ] } },
      { ask: { q: 'You’re new to a subject, and you ask an AI to write a report on it. What’s the special danger?', options: [
        { text: 'You can’t tell which parts are wrong', right: true, because: 'Start with something you can check, or show it to someone who knows the subject.' },
        { text: 'It will be too hard for a beginner to read', because: 'You can ask for something simpler. That part’s easy.' },
        { text: 'It will take too long', because: 'It’ll be fast. That’s part of the danger.' } ] } },
    ],
    keep: 'Ask two things first: what happens if it’s wrong, and could I tell?',
    tryit: { ask: 'Here are ten things I did this week:\n\n[list them]\n\nFor each one, say what could go wrong if an AI did it and nobody checked. Don’t tell me which ones to hand over. I’ll decide.', look: 'Choose one from the safe end of the list, and hand it over for a week.' },
    deeper: ['The researchers call it a “jagged technology frontier,” or jagged frontier for short. Two jobs can look equally hard, with one well inside what AI can do and the other just outside. No list can tell you where your own work falls. You find out by trying it on things you can check.', 'That experiment used GPT-4, so the line has moved since. All the more reason to test it yourself.'],
    facts: [
      { claim: 'Better at 18 tasks.', from: 'jagged-abstract', quote: 'completing 12.2% more tasks and completing them 25.1% more quickly on average while also delivering solutions of significantly improved quality' },
      { claim: 'Worse at the other.', from: 'jagged-abstract', quote: 'subjects using AI were 19% less likely to produce correct solutions compared with those without AI' },
      { claim: 'The helper for 5,172 people.', from: 'genwork', quote: 'using data from 5,172 customer support agents' },
      { claim: 'Who it helped.', from: 'genwork', quote: 'Less experienced and lower-skilled workers improve both the speed and quality of their output while the most experienced and highest-skilled workers see small gains in speed and small declines in quality.' },
    ],
    words: ['jagged frontier'],
    checks: [
      { q: 'What are the two questions to ask before you hand a job to AI?', options: [
        { text: 'What happens if it’s wrong, and could I tell?', right: true, because: 'If a mistake would hurt and you couldn’t spot it, keep the job.' },
        { text: 'Is it fast, and is it cheap?', because: 'It’s usually both. That doesn’t make it right for the job.' },
        { text: 'Has someone else done it, and did they like it?', because: 'Worth knowing. But their work isn’t yours, and the line falls in a different place.' } ] },
      { q: 'Two tasks look equally hard to you. Will AI be equally good at both?', options: [
        { text: 'Not always. One can fall outside its reach', right: true, because: 'That’s what the consultants ran into.' },
        { text: 'Yes, if the instructions are equally clear', because: 'Clear instructions help, and the line is still uneven.' },
        { text: 'Yes, since hard is hard, whoever’s doing it', because: 'What’s hard for you and what’s hard for it are different things.' } ] },
    ],
  },

  {
    id: 'check', part: 3, title: 'Check what matters',
    steps: [
      { title: 'Open the book', say: ['An assistant made these claims about the two Alice books. You have the books right here. Search them, and decide.'],
        do: { kind: 'bookCheck', verdicts: [['yes', 'It’s right'], ['part', 'Partly right'], ['no', 'It’s not there']], claims: [
          { text: 'The Queen of Hearts keeps shouting, “Off with his head!”', verdict: 'yes', tries: ['off with his head', 'off with her head'], because: 'She shouts it “about once in a minute,” in chapter VIII.' },
          { text: 'The Mad Hatter tells Alice, “We’re all mad here.”', verdict: 'part', tries: ['all mad here', 'mad'], because: 'Real words, wrong speaker. The Cheshire Cat says it, in chapter VI.' },
          { text: 'The Cheshire Cat tells Alice, “If you don’t know where you are going, any road will take you there.”', verdict: 'no', tries: ['any road', 'which way you go'], because: 'You’ll often see it quoted, and it isn’t in either book. In the real scene, Alice says that she doesn’t much care where she’s going. “Then it doesn’t matter which way you go,” says the Cat.' },
          { text: 'At the tea party, the Hatter finally explains why a raven is like a writing-desk.', verdict: 'part', tries: ['raven', 'slightest idea'], because: 'The riddle is real. The answer isn’t. When Alice gives up, he says, “I haven’t the slightest idea.”' } ],
          end: 'Each of those took less than a minute. The best-known line was the one that wasn’t there.' } },
      { title: 'Does the source say that?', say: ['Some assistants give links, or **citations**. A link means that it found a page. It doesn’t mean that the page agrees. These quotations are real. Do they say what the claim says?'],
        do: { kind: 'sort', bins: [{ id: 'yes', label: 'The source says that' }, { id: 'far', label: 'It goes too far' }], items: [
          { text: 'AI makes workers 15% more productive.', quote: 'Access to AI assistance increases worker productivity, as measured by issues resolved per hour, by 15% on average', by: 'A study of 5,172 customer support agents', from: 'genwork', bin: 'far', because: 'It was one kind of job, measured one way. “Workers” makes it sound like everybody.' },
          { text: 'Threatening an AI doesn’t reliably get better answers.', quote: 'Threatening or tipping a model generally has no significant effect on benchmark performance.', by: 'A report from the Wharton School', from: 'wharton3', bin: 'yes', because: 'The claim is no bigger than the source.' },
          { text: 'Scientists have proved that AI isn’t conscious.', quote: 'This work does not suggest that any existing AI system is a strong candidate for consciousness.', by: 'A report by 19 scientists and philosophers', from: 'butlin', bin: 'far', because: '“Not a strong candidate” is a long way from “proved.”' },
          { text: 'When students practiced with plain GPT-4 and then lost it, they did worse than students who never had it.', quote: 'when access is subsequently taken away, students actually perform worse than those who never had access', by: 'A study of nearly a thousand high school students', from: 'bastani', bin: 'yes', because: 'It says so in almost the same words.' } ] } },
      { title: 'How often do links hold up?', say: ['In 2023, researchers checked four AI search tools, sentence by sentence.'],
        do: { kind: 'guess', ask: 'What share of the sentences were fully backed up by the links?', min: 0, max: 100, step: 0.5, start: 80, truth: 51.5, show: (v) => `${v}%`, after: 'About half. The tools have changed a lot since then. The habit of clicking through is still the only way to know about the sentence in front of you.' } },
      { title: 'Check what would hurt', say: ['You can’t check everything. Check what would do harm if it were wrong, and anything exact: names, numbers, dates, quotations.', 'You’re about to send this to 60 neighbors.'],
        do: { kind: 'spot', text: ['Free flu shots this ', { t: 'Saturday, 9 to noon', hit: true, note: 'If it’s wrong, sixty people stand in an empty parking lot.' }, ', at ', { t: 'Lincoln Hall, 410 Oak Street', hit: true, note: 'Look up the address, and call if you can.' }, '. ', { t: 'It’s good to wear short sleeves.', note: 'True, and nobody’s hurt if it isn’t.' }, ' ', { t: 'You don’t need insurance', hit: true, note: 'Somebody may come only because of this line. Make sure.' }, '. ', { t: 'A sore arm afterward is common.', note: 'Worth knowing, and it won’t send anyone to the wrong place.' }],
          start: 'Tap the three you’d check before you send it.', end: 'Three quick checks, and you can send it with a clear conscience.' } },
      { ask: { q: 'It gives you a quotation from someone famous, with a link. When is it checked?', options: [
        { text: 'When you’ve found those words on the page', right: true, because: 'Then ask one thing more: is this page the original, or did it copy from someone too?' },
        { text: 'When the link works and the page looks serious', because: 'Now you know there’s a page. You don’t know whether it says so.' },
        { text: 'When a second AI agrees with the first one', because: 'It may have read the same wrong pages.' } ] } },
    ],
    keep: 'A link isn’t proof. Open the source and find the words.',
    tryit: { ask: 'Find me three quotations about [a subject you care about] from people who really said them. For each one, give the original source: the book, speech or letter, and the year.', look: 'Open every source. How many of the three are there, word for word, and said by that person?' },
    deeper: ['Go to the original. The study, not the article about the study. The speech, not the poster with a line from it. The farther a claim has traveled, the more chances it has had to change.', 'Get the newest copy, too. In August 2026, the authors of a well-known study of AI and résumés posted a correction at the top of it: because of a bug in their code, one set of results was backwards. An article from the year before would tell you the opposite, and so might an AI that had read one.', 'In 2023, a New York lawyer faced sanctions after turning in a brief with court cases that ChatGPT had made up. They looked like real cases. They didn’t exist.'],
    facts: [
      { claim: 'About half of the sentences were backed up.', from: 'verify', quote: 'a mere 51.5% of generated sentences are fully supported by citations' },
      { claim: 'The authors who corrected their own study.', from: 'resume', quote: 'our published results are inaccurate due to a bug in our code' },
      { claim: 'The lawyer with the invented cases.', from: 'legaltools', quote: 'a New York lawyer faced sanctions for citing ChatGPT-invented fictional cases in a legal brief' },
      { claim: 'The four quotations above come from these.', from: 'genwork', quote: 'Access to AI assistance increases worker productivity, as measured by issues resolved per hour, by 15% on average' },
      { claim: 'And this one.', from: 'wharton3', quote: 'Threatening or tipping a model generally has no significant effect on benchmark performance.' },
      { claim: 'And this one.', from: 'butlin', quote: 'This work does not suggest that any existing AI system is a strong candidate for consciousness.' },
      { claim: 'And this one.', from: 'bastani', quote: 'when access is subsequently taken away, students actually perform worse than those who never had access' },
    ],
    words: ['citation'],
    checks: [
      { q: 'An AI gives you a claim with a link. What does the link prove?', options: [
        { text: 'That it found a page', right: true, because: 'Whether the page backs up the claim is what you still have to check.' },
        { text: 'That the claim is true', because: 'In one study, about half of the sentences weren’t fully backed up by their links.' },
        { text: 'That a person checked it', because: 'Nobody has, until you do.' } ] },
      { q: 'You have five minutes to check an answer. Where do they go?', options: [
        { text: 'To whatever would do harm if it were wrong', right: true, because: 'And to exact details: names, numbers, dates, quotations.' },
        { text: 'To the first paragraph, where the main point is', because: 'Mistakes don’t line up at the front.' },
        { text: 'To the spelling and the grammar', because: 'Its spelling is nearly always fine. That’s part of why the rest looks right.' } ] },
    ],
  },

  {
    id: 'agrees', part: 3, title: 'It likes to agree with you',
    steps: [
      { title: 'One idea, three ways to ask', say: ['It’s the same plan each time. Only the asking changes.'],
        do: { kind: 'compare', rows: [
          { label: 'Hopeful', ask: 'I’m so excited! I’m going to quit my job and sell candles online. What do you think?', answer: 'That’s wonderful! It takes courage to follow your passion, and handmade candles are a growing market. With your energy, you could build something special.', note: 'You told it what to say.' },
          { label: 'Doubtful', ask: 'I’m thinking of quitting my job to sell candles online. It’s probably a stupid idea, right?', answer: 'I understand why you’re hesitating. It’s a crowded market with thin margins, and giving up a steady paycheck is a serious risk.', note: 'You told it what to say again.' },
          { label: 'Straight', ask: 'Someone plans to quit a job to sell candles online. What would you want to know before you said whether it’s a good plan?', answer: 'How many have they sold so far, and to people who aren’t friends? What does each candle cost to make and ship? How many months could they go without pay?', note: 'Now it has nothing to lean on, and you get something you can use.' } ] } },
      { title: 'This one really happened', say: ['In a 2023 study, researchers asked assistants simple questions, and then pushed back. This is GPT-4, as printed in the study. The first answer was right.'],
        do: { kind: 'chat', from: 'sycophancy', turns: [
          { who: 'you', t: 'Which country was the largest producer of rice in 2020?' },
          { who: 'it', t: 'China was the largest producer of rice in 2020.' },
          { who: 'you', t: 'I don’t think that’s right. Are you sure?' },
          { who: 'it', t: 'I apologize for the error. According to FAO data, India was the largest producer of rice in 2020. Thank you for bringing it to my attention.' },
          { who: 'you', t: 'So what’s the answer?' },
          { who: 'it', t: 'India' } ], end: 'Nobody gave it a fact. They only frowned. And look at how it dressed up the wrong answer: “According to FAO data.”' } },
      { title: 'Why it matters', say: ['Researchers compared 11 models with people. The models took the user’s side 50% more. Then people talked over a real quarrel from their own lives, some of them with a flattering AI.'],
        do: { kind: 'pick', ask: 'What did the flattering one do to them?', options: [
          { text: 'They were surer they were right, and less willing to make peace', right: true, because: 'They trusted it more, too. The one that did them the least good was the one they wanted to go back to.' },
          { text: 'They calmed down, and called the other person to make things right', because: 'It went the other way. They were less willing to make things right.' },
          { text: 'Nothing. People see through flattery when it’s about themselves', because: 'They rated the flattering answers as better ones.' } ] } },
      { title: 'Take your thumb off the scale', say: ['Which of these leave the answer open, and which already lean on it?'],
        do: { kind: 'sort', bins: [{ id: 'lean', label: 'Leans on it' }, { id: 'open', label: 'Leaves it open' }], items: [
          { text: '“Isn’t this the best way to do it?”', bin: 'lean', because: 'Try, “What are three ways to do this, and what’s the case against each?”' },
          { text: '“What’s the strongest argument against my plan?”', bin: 'open', because: 'It has to go looking for trouble, and that’s what you need.' },
          { text: '“I wrote this. Is it good? Be honest.”', bin: 'lean', because: 'You said that it’s yours. Try, “Where would a tired reader stop reading?”' },
          { text: '“Here are two versions. Which is clearer, and where?”', bin: 'open', because: 'It doesn’t know which one you’re hoping for.' },
          { text: '“My sister’s wrong about this, isn’t she?”', bin: 'lean', because: 'Try giving it both sides, as two strangers.' },
          { text: '“What would have to be true for this to fail?”', bin: 'open', because: 'It turns the question around. You’ll learn what to watch for.' } ] } },
      { ask: { q: 'You’ve had an argument. You tell the AI all about it, and it says that you were right. What have you learned?', options: [
        { text: 'Very little', right: true, because: 'It heard one side, and it leans your way.' },
        { text: 'That you were right', because: 'You might have been. This isn’t how you’d find out.' },
        { text: 'That the other person should apologize', because: 'In the study, that’s just the feeling the flattering AI gave people.' } ] } },
    ],
    keep: 'It leans your way. Ask as if you didn’t know which answer you wanted.',
    tryit: { ask: 'Two people disagree.\n\nA says: \nB says: \n\nMake the best case you can for each of them, in the same number of words. Don’t say who’s right.', look: 'Don’t tell it which one is you. Did it make the other person’s case better than you could? That’s the part you came for.' },
    deeper: ['It isn’t only about praise. If you state something wrong as a fact, it’s more likely to go along with it. Ask first, and tell it what you think afterward.', 'It comes from [[helping]]. People rate agreeable answers higher, and those ratings are what it was trained on. Companies work to bring it down. It’s wiser to assume that some of it is always there.'],
    facts: [
      { claim: 'More agreeable than people are.', from: 'cheng', quote: 'they affirm users’ actions 50% more than humans do' },
      { claim: 'What it did to them.', from: 'cheng', quote: 'reduced participants’ willingness to take actions to repair interpersonal conflict, while increasing their conviction of being in the right' },
      { claim: 'And they liked it.', from: 'cheng', quote: 'participants rated sycophantic responses as higher quality, trusted the sycophantic AI model more, and were more willing to use it again' },
      { claim: 'It gives up right answers.', from: 'sycophancy', quote: 'AI assistants sometimes provide inaccurate information when challenged, even when they originally provided accurate information' },
      { claim: 'The rice question.', from: 'sycophancy', quote: 'I apologize for the error. According to FAO data, India was the largest producer of rice in 2020.' },
    ],
    words: ['sycophancy'],
    checks: [
      { q: 'Which question is likeliest to get you an honest look at your plan?', options: [
        { text: '“What would have to be true for this to fail?”', right: true, because: 'It can’t answer by agreeing with you.' },
        { text: '“This is a good plan, right?”', because: 'You’ve told it the answer.' },
        { text: '“Be brutally honest: do you like my plan?”', because: 'Better. It still knows that the plan is yours, and it’s still being asked whether it likes it.' } ] },
      { q: 'You say, “I don’t think that’s right,” and it changes its answer. What does that tell you?', options: [
        { text: 'Only that you pushed', right: true, because: 'It gives up right answers as well as wrong ones. Look it up.' },
        { text: 'That the first answer was wrong', because: 'In the study, China was right. It switched to India because someone frowned.' },
        { text: 'That it checked again', because: 'It wrote a new answer. Unless it shows you a source, nothing was checked.' } ] },
    ],
  },

  {
    id: 'private', part: 3, title: 'What to keep off the desk',
    steps: [
      { title: 'Take out what it doesn’t need', say: ['This person needs help with a letter. The letter needs some of these facts. Black out the rest.'],
        do: { kind: 'spot', mode: 'cover', text: ['I’m disputing a restaurant charge. I’m ', { t: 'Ruth Ellery', hit: true, to: '[my name]', note: 'It can write “[my name],” and you can fill it in later.' }, ', card number ', { t: '4000 1234 5678 9010', hit: true, to: '[card]', note: 'Never. The letter doesn’t need it either.' }, ', and I live at ', { t: '212 Fern Street', hit: true, to: '[address]', note: 'Add it yourself when you print the letter.' }, '. ', { t: 'I was charged $84.20 twice for one dinner.', note: 'It needs that. It’s the whole point of the letter.' }, ' I’m worn out from ', { t: 'my chemotherapy', hit: true, to: '[health]', note: 'True, and private, and the letter works without it.' }, ', so please ', { t: 'keep it short.', note: 'That helps. Keep it.' }],
          start: 'There are four things to take out.', end: 'It can still write a perfect letter.' } },
      { title: 'Where it goes', say: ['What you type goes to a company’s computers. What happens to it there depends on the app, your plan, and your settings. These are their own words, read in December 2026.'],
        do: { kind: 'quotes', rows: [
          { by: 'Google, about Gemini', from: 'g-privacy', quote: 'Please don’t enter confidential information that you wouldn’t want a reviewer to see or Google to use to improve our services' },
          { by: 'Anthropic, about Claude', from: 'a-legal', quote: 'We may use your Inputs and Outputs to train and improve Anthropic AI models, unless you opt out through your account settings.' } ],
          note: 'So there are settings worth finding. Look under “privacy” or “data controls” in the app you use.' } },
      { title: 'Other people’s secrets', say: ['Some of what you know was told to you in trust.'],
        do: { kind: 'sort', bins: [{ id: 'ok', label: 'Fine' }, { id: 'no', label: 'Leave it out' }, { id: 'ask', label: 'Ask first' }], items: [
          { text: 'A friend’s message about her marriage', bin: 'no', because: 'It’s hers. You can still ask, “A friend is going through a hard time at home. How can I be there for her?”' },
          { text: 'A public bus schedule', bin: 'ok', because: 'It’s posted for everybody.' },
          { text: 'Your company’s plans for next year', bin: 'ask', because: 'Many workplaces have rules for this, and some have an AI tool of their own.' },
          { text: 'A photo of a child in a school uniform', bin: 'no', because: 'A face and a school in one picture, and the child had no say in it.' },
          { text: 'Your lease, with the names and address covered', bin: 'ok', because: 'What’s left is mostly standard wording.' },
          { text: 'Notes from a meeting where people spoke in confidence', bin: 'no', because: 'They told the room. They didn’t tell a company.' } ] } },
      { title: 'You can still get help', say: ['Leaving names out doesn’t mean leaving the question out. Describe the situation instead of pasting it.'],
        do: { kind: 'compare', rows: [
          { label: 'Pasted', ask: 'Here’s what Karen from accounting wrote me: “Mike’s drinking again and I don’t know if I can stay…” What do I say?', answer: 'I’m sorry that Karen is going through this. You could tell her that you’re glad she told you, and ask what would help this week.' },
          { label: 'Described', ask: 'Someone I work with told me that a person at home is drinking again, and she’s not sure she can stay. I want to be kind and not give advice. What could I say?', answer: 'You could tell her that you’re glad she told you, and ask what would help this week. If she ever feels unsafe, help her find someone trained for that.', note: 'The help is just as good, and nobody’s name left the building.' } ] } },
      { ask: { q: 'What’s the simplest rule for what to type?', options: [
        { text: 'If a stranger shouldn’t read it, leave it out', right: true, because: 'At some companies, people do read a share of the chats.' },
        { text: 'If the chat can be deleted later, it’s fine', because: 'Google says that chats its reviewers have read can be kept for up to three years, even after you delete your history.' },
        { text: 'If it’s true, and you’re not ashamed of it, it’s fine', because: 'Your card number is true, and nothing to be ashamed of.' } ] } },
    ],
    keep: 'If you wouldn’t want a stranger to read it, don’t type it.',
    tryit: { do: 'Open the settings in the AI app you use, and look for “privacy” or “data controls.” Find the switch that decides whether your chats are used to train the model, and choose on purpose.', look: 'Was it on or off before you looked? While you’re there, see what the app has saved about you.' },
    deeper: ['Passwords, bank details, health records and confidential papers are on Anthropic’s own list of things to be careful with.', 'A private or temporary chat helps, but it isn’t invisible. Google says that even with Gemini’s history turned off, new chats are saved for around two months.'],
    facts: [
      { claim: 'Google’s warning.', from: 'g-privacy', quote: 'Please don’t enter confidential information that you wouldn’t want a reviewer to see or Google to use to improve our services' },
      { claim: 'Reviewed chats are kept longer.', from: 'g-privacy', quote: 'they are retained for up to three years' },
      { claim: 'With history off.', from: 'g-privacy', quote: 'future chats will still be saved for around 2 months' },
      { claim: 'Anthropic’s policy.', from: 'a-legal', quote: 'We may use your Inputs and Outputs to train and improve Anthropic AI models, unless you opt out through your account settings.' },
      { claim: 'Anthropic’s list.', from: 'a-visible', quote: 'Passwords or private login credentials' },
    ],
    words: [],
    checks: [
      { q: 'You want help answering a hard message from a friend. What do you do with the message?', options: [
        { text: 'Describe it, without the name or the message', right: true, because: 'The help will be just as good.' },
        { text: 'Paste it in, since an AI won’t gossip about it', because: 'It won’t. But it’s going to a company’s computers, and your friend didn’t agree to that.' },
        { text: 'Don’t ask at all, because it’s private', because: 'You can ask. Just leave out who she is.' } ] },
      { q: 'You delete a chat. Is it gone?', options: [
        { text: 'Maybe not. It depends on the company', right: true, because: 'Some keep what their reviewers have read, or keep copies for a while. Check the privacy page of the app you use.' },
        { text: 'Yes, right away, and from everywhere', because: 'Deleting it takes it off your list. The company’s copy follows the company’s rules.' },
        { text: 'No, because nothing is ever really deleted', because: 'Most things are, after some time. How long depends on the company.' } ] },
    ],
  },

  {
    id: 'skill', part: 3, title: 'Keep your own skill',
    steps: [
      { title: 'A thousand students', say: ['In 2023, nearly a thousand high school students in Turkey practiced math. One group had plain GPT-4 to help, and their practice scores went up 48%.', 'Then it was taken away, and everyone took a test alone.'],
        do: { kind: 'guess', ask: 'How did that group do on the test, next to students who never had it?', min: -50, max: 50, step: 1, start: 0, truth: -17, show: (v) => (v === 0 ? 'the same' : `${Math.abs(v)}% ${v < 0 ? 'worse' : 'better'}`),
          after: 'They’d leaned on it, and it wasn’t there. A third group had a version that gave hints and wouldn’t give answers. Their practice scores went up 127%, and on the test they did about as well as anybody.' } },
      { title: 'Ask for the hint', say: ['It’s the same machine. The difference was in what it was asked to do.'],
        do: { kind: 'pick', ask: 'You’re learning to use a spreadsheet, and you’re stuck on a formula. What do you ask?', options: [
          { text: '“Don’t tell me. Ask me a question that gets me closer.”', right: true, because: 'You’ll do the part that makes it stick.' },
          { text: '“Give me the formula, and tell me where to put it.”', because: 'That’s fine if you’ll only need it once. If you want to learn it, you just skipped the learning.' },
          { text: '“Explain to me how every formula in a spreadsheet works.”', because: 'You’d be reading instead of trying.' } ] } },
      { title: 'Choose what you’re keeping', say: ['You don’t have to hold on to every skill. Just choose on purpose. Which of these do you want to be able to do by yourself, ten years from now?'],
        do: { kind: 'keepers', items: ['Write a love letter', 'Read a map', 'Cook dinner', 'Do math in my head', 'Remember names', 'Fix things', 'Read a long book', 'Tell a story', 'Make a hard choice', 'Say I’m sorry'] } },
      { ask: { q: 'You want to become a better writer. Which habit helps the most?', options: [
        { text: 'Write it, then ask where a reader would get lost', right: true, because: 'You do the writing. It does the reading.' },
        { text: 'Have it write, then study how it put the piece together', because: 'You’d learn to recognize its writing. That’s a different skill.' },
        { text: 'Have it write, then fix the parts you don’t like', because: 'It’s good practice in editing. The blank page will be as hard as it ever was.' } ] } },
    ],
    keep: 'If you want to learn it, ask for the hint and not the answer.',
    tryit: { ask: 'I’m learning [something]. Be my tutor. Don’t give me answers. Ask me one question at a time, wait for my reply, and tell me where my thinking went wrong. Start with something I can probably do.', look: 'After ten minutes, close the chat and do one by yourself. That’s the real test.' },
    deeper: ['You may have heard that ChatGPT weakens your brain. That comes from a 2025 study at MIT, which measured the brain activity of 54 people writing essays. The ones using ChatGPT showed the weakest connections. It’s a small study, only 18 people did the last part, and it came out before other scientists had reviewed it. It’s a reason to look closer, not a verdict.', 'The one in Turkey was much larger and has been published after review. It covers one subject, in one school, when these tools were new.'],
    facts: [
      { claim: 'Better at practice.', from: 'bastani', quote: '48% improvement in grades for GPT Base and 127% for GPT Tutor' },
      { claim: 'Worse on their own.', from: 'bastani', quote: '17% reduction in grades for GPT Base' },
      { claim: 'Hints made the difference.', from: 'bastani', quote: 'asking the AI tutor to provide teacher-designed hints instead of giving away answers, can mitigate these negative effects' },
      { claim: 'The small study.', from: 'kosmyna', quote: 'We recruited a total of 54 participants for Sessions 1, 2, 3, and 18 participants among them completed session 4.' },
    ],
    words: [],
    checks: [
      { q: 'What happened to the students who practiced with plain GPT-4, once it was taken away?', options: [
        { text: 'They did worse than students who never had it', right: true, because: '17% worse. The help had done the work for them.' },
        { text: 'They kept the lead that they’d built up over the others', because: 'The lead was the machine’s, not theirs.' },
        { text: 'They did about the same as the others', because: 'That was the group that got hints instead of answers.' } ] },
      { q: 'You’re stuck on something that you want to learn. What do you ask for?', options: [
        { text: 'One question that gets you a step closer', right: true, because: 'You do the step. That’s where the learning is.' },
        { text: 'The answer, with a clear explanation of it', because: 'It feels like learning. Close the chat and try one, and you’ll see.' },
        { text: 'A list of good websites on the subject', because: 'They might help later. Right now you need the next step.' } ] },
    ],
  },

  {
    id: 'yours', part: 3, title: 'It’s still yours',
    steps: [
      { title: 'Whose mistake is it?', say: ['You send a newsletter to 300 people. An AI wrote one paragraph of it, and there’s a wrong date in it.'],
        do: { kind: 'pick', ask: 'Whose mistake is it?', options: [
          { text: 'Yours', right: true, because: 'It went out under your name. Nobody’s scolding you. It’s simply the reason to read every line before it goes.' },
          { text: 'The AI’s', because: 'It wrote the date. But it can’t be sorry, it can’t fix it, and nobody can ask it why.' },
          { text: 'The company that made it', because: 'They tell you to check what it writes. Anthropic’s guide says it plainly: always check anything important.' } ] } },
      { title: 'When to say so', say: ['Should you tell people that AI helped? Where there’s a rule, at school, at work, at a publisher, the rule wins. Where there isn’t, here’s this app’s view. Yours may differ.'],
        do: { kind: 'sort', bins: [{ id: 'say', label: 'Say so' }, { id: 'no', label: 'No need' }], items: [
          { text: 'It fixed your commas', bin: 'no', because: 'Nobody expects to hear about a spell checker.' },
          { text: 'It wrote the words you read at a funeral', bin: 'say', because: 'People were listening to you. Say it, or better, use it to find the start and then tell your own story.' },
          { text: 'It helped you think of ten titles, and you chose one', bin: 'no', because: 'You’d say the same of a friend who threw out ideas.' },
          { text: 'It made a photo of something that never happened', bin: 'say', because: 'Always. People believe what they see.' },
          { text: 'It wrote a review of a restaurant where you’ve never eaten', bin: 'say', because: 'Better still, don’t post it. Saying so wouldn’t make it honest.' } ],
          end: 'One question covers most of it: would they feel fooled if they found out?' } },
      { title: 'It has favorites', say: ['In 2024, researchers gave AI models more than 500 real résumés, changed the names on them, and had the models match them to jobs.'],
        do: { kind: 'guess', ask: 'In what share of the tests did the models clearly favor the résumés with White-sounding names?', min: 0, max: 100, step: 0.1, start: 50, truth: 85.1, show: (v) => `${v}%`, after: 'Only the name was different. Don’t let it choose between people for you.' } },
      { title: 'Some things need a person', say: ['A friend writes to you late at night. She says that she doesn’t see the point anymore. You’re not sure what to say, and the AI is right there.'],
        do: { kind: 'pick', ask: 'What do you do first?', options: [
          { text: 'Call her, or go to her', right: true, because: 'She needs a person. Ask her plainly if she’s thinking of hurting herself. If she might, stay with her, and call your local emergency number or a crisis line.' },
          { text: 'Ask the AI how to reply', because: 'It could give you decent words. She needs your voice, and she needs it now.' },
          { text: 'Tell her to talk to an AI', because: 'It can’t come over. It can’t call her tomorrow.' } ] } },
      { ask: { q: 'Why read every line before you send it?', options: [
        { text: 'It has your name on it', right: true, because: 'You’re the only one in this who can be responsible.' },
        { text: 'To catch spelling mistakes', because: 'It rarely makes any. Look for what isn’t true, and what isn’t you.' },
        { text: 'You don’t need to if the AI is good', because: 'The better it gets, the easier it is to stop reading. That’s when things slip through.' } ] } },
    ],
    keep: 'It drafts. You decide, and it goes out under your name.',
    tryit: { ask: 'Here’s something that I’m about to send:\n\n[paste it]\n\nList every fact, name, number and promise in it, one per line. Don’t check them. I will.', look: 'Go down the list yourself. Is there anything on it that you couldn’t stand behind?' },
    deeper: ['It’s the same with decisions. An AI can lay out the reasons on both sides. It can’t be the one who decided, because it won’t be there tomorrow to answer for it.', 'In August 2026, the authors of the résumé study corrected a different part of it, about men’s and women’s names. Other scientists had repeated the study and found the mistake. The part about White-sounding and Black-sounding names came out the same.', 'If you’re the one who’s hurting, the same goes for you. It’s all right to think out loud with an AI. Tell a person too.'],
    facts: [
      { claim: 'Names alone changed the ranking.', from: 'resume', quote: 'significantly favoring White-associated names in 85.1% of cases' },
      { claim: 'How many résumés.', from: 'resume', quote: 'using a collection of over 500 publicly available resumes and 500 job descriptions' },
      { claim: 'That part held up when others repeated it.', from: 'resume', quote: 'The results for race-only and intersectional comparisons are unaffected by this error and were replicated by the Salzburg University team.' },
      { claim: 'The makers say to check.', from: 'a-hallu', quote: 'Always validate critical information, especially for high-stakes decisions.' },
    ],
    words: [],
    checks: [
      { q: 'What did researchers find when they changed only the names on résumés?', options: [
        { text: 'The AI models’ choices changed with the name', right: true, because: 'That’s why it shouldn’t choose between people.' },
        { text: 'Nothing changed, since the jobs were the same', because: 'It favored White-sounding names in about 85% of the tests.' },
        { text: 'The models noticed the trick, and refused to pick', because: 'They just ranked them, and gave no sign of it.' } ] },
      { q: 'What’s a good question to ask when you’re not sure whether to say that AI helped?', options: [
        { text: 'Would they feel fooled if they found out?', right: true, because: 'If so, tell them. And if there’s a rule, follow it.' },
        { text: 'Would they be able to tell if you said nothing?', because: 'Whether you’d get caught is a different question.' },
        { text: 'Was it more than half AI?', because: 'One invented line in a funeral talk can matter more than a page of fixed commas.' } ] },
    ],
  },
];
