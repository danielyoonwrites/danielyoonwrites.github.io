// Part 2. How to ask. (See part1.js for how a lesson is laid out.)
// The answers “from an AI” in these lessons were written for the lessons. Each one is labeled “An AI might write.”

const heat = (on) => [
  on.has('stand') ? 'Hi, I hope your week is going well.' : 'Dear Landlord, I hope this message finds you well.',
  on.has('what') ? 'The heat in my apartment has been out since Tuesday, and my bedroom was 48 degrees this morning.' : 'I am writing to bring to your attention an issue with the heating in my unit.',
  on.has('tried') ? 'I left a message on Tuesday and haven’t heard back.' : '',
  on.has('want') ? 'Could someone fix it by Friday? If not, could I borrow a space heater until then?' : 'I would appreciate it if you could look into this matter at your earliest convenience.',
  on.has('stand') ? 'Thanks so much.' : 'Thank you for your attention to this matter.',
].filter(Boolean).join(' ');

const potluck = (on) => {
  const voice = on.has('voice'), who = on.has('who'), short = on.has('short');
  const open = voice
    ? (who ? 'We live on the same street and we’ve never met. Let’s fix that. There’s a block potluck on June 14.' : 'We’re having a block potluck on June 14, and we’d love for you to come.')
    : short
      ? (who ? 'You’re invited! New here or not, come meet the neighbors at our Block Potluck on June 14!' : 'You’re invited to our annual Block Potluck on June 14! Food, laughter, and community!')
      : (who ? 'You’re Invited! Whether you moved in last week or have lived here for years, join us for an evening of food, laughter, and new friendships at our Block Potluck on June 14!' : 'You’re Invited! Join us for a fun-filled evening of food, laughter, and community at our annual Block Potluck on June 14!');
  const facts = on.has('must') ? (voice ? 'We start at 5, at the end of Cedar Street. Bring a dish.' : 'It starts at 5 at the end of Cedar Street. Please bring a dish.') : 'Time: [add time]. Place: [add place].';
  const more = short ? '' : voice
    ? 'Come hungry, stay as long as you like, and bring whoever’s home. If you can’t make it, say hello the next time you see us outside.'
    : 'Enjoy a delicious variety of homemade dishes and create lasting memories. There’s something for everyone, so bring your family, your friends, and your appetite. We can’t wait to see you there!';
  return [open, facts, more].filter(Boolean).join(' ');
};

export const PART2 = [
  {
    id: 'first-chat', part: 2, title: 'Your first chat',
    steps: [
      { title: 'Pick one', say: ['ChatGPT, Claude and Gemini are three of the big ones. Each has a free version, and what you learn here works in all of them.', 'Pick one, and stay with it for a while. If you already have one, keep it.'],
        do: { kind: 'apps' } },
      { title: 'Practice here first', say: ['Most chat apps have the same few buttons. This one is only a drawing, so nothing you tap here can go wrong.'],
        do: { kind: 'rehearse' } },
      { title: 'Two habits from day one', say: ['Don’t type anything that you wouldn’t want a stranger to read. And check what matters, since it can be wrong and sound sure.', 'Which of these would you go ahead and ask?'],
        do: { kind: 'sort', bins: [{ id: 'go', label: 'Go ahead' }, { id: 'stop', label: 'Stop and think' }], items: [
          { text: 'What can I cook with eggs, rice and half an onion?', bin: 'go', because: 'Nothing private, and you’ll know at the table whether it was any good.' },
          { text: 'My card number is on this bill. Can you read it for me?', bin: 'stop', because: 'Cover the number first. It can explain the bill without it.' },
          { text: 'What does “in arrears” mean in this letter?', bin: 'go', because: 'A word that thousands of pages explain. And if the letter is about money, read it once more yourself.' },
          { text: 'How much of this medicine should I take?', bin: 'stop', because: 'A wrong number would sound just as sure as a right one. Read the label, or ask a pharmacist.' } ] } },
      { ask: { q: 'This morning you asked about a recipe. Now you have a question about your taxes. What do you do?', options: [
        { text: 'Start a new chat', right: true, because: 'A new subject gets a new chat. The recipe can’t get mixed into your taxes, and you can find each one again.' },
        { text: 'Go on in the same chat, so that it knows you better', because: 'It would read the recipe again with every question about your taxes. That doesn’t help it.' },
        { text: 'Delete the recipe chat first, and then begin the new one', because: 'There’s no need. Old chats can stay where they are.' } ] } },
    ],
    keep: 'Open one, start small, and start a new chat for each new subject.',
    tryit: { ask: 'Give me five names for a goldfish.', look: 'When they come, write back, “Funnier, please.” That’s all a chat is: ask, read, and answer back.' },
    deeper: ['Free versions have limits. Claude’s starts over every five hours, and it tells you when you’ve reached it. You can wait, or go on somewhere else.', 'You don’t have to type. All three let you speak instead, and all three can look at a photo.', 'ChatGPT’s page in Google’s store says that it contains ads. If something in a chat looks like an ad, treat it like one.'],
    facts: [
      { claim: 'ChatGPT’s app is free to start with.', from: 'chatgpt-app', quote: 'This official app is free' },
      { claim: 'It has ads.', from: 'chatgpt-play', quote: 'Contains ads' },
      { claim: 'Claude is for adults.', from: 'claude-start', quote: 'You must be at least 18 years old to use our services.' },
      { claim: 'Claude’s free limit.', from: 'claude-start', quote: 'there is a session-based usage limit that will reset every five hours' },
      { claim: 'You can start with Gemini before you sign in.', from: 'gemini-signin', quote: 'You can use some features in the Gemini web app, gemini.google.com, without signing in.' },
      { claim: 'How old you have to be for Gemini.', from: 'gemini-signin', quote: 'You must be 13 (or the applicable age in your country) or over to use Gemini with a personal or school Google Account' },
      { claim: 'You can show it things.', from: 'gemini-files', quote: 'You can attach documents, spreadsheets, notebooks, photos, videos, and more' },
      { claim: 'The makers say to check.', from: 'gemini-use', quote: 'Gemini Apps can make mistakes.' },
    ],
    words: [],
    checks: [
      { q: 'You can’t decide between ChatGPT, Claude and Gemini. What’s the best way to start?', options: [
        { text: 'Take any of the three, and get to know it', right: true, because: 'You’ll learn more from a month with one than from a week of comparing. The habits carry over.' },
        { text: 'Sign up for all three, and ask each of them everything', because: 'That’s three times the reading. It can be fun later on.' },
        { text: 'Wait until it’s clear which one is the best', because: 'They keep passing each other. You’d wait a long time.' } ] },
      { q: 'You asked for dinner ideas, and the first answer is all pasta. You had pasta yesterday. What do you do?', options: [
        { text: 'Write back, “No pasta. We had it yesterday.”', right: true, because: 'Say what to change, in plain words. That’s how a chat is meant to go.' },
        { text: 'Start over, and look for a better way to ask', because: 'You don’t have to get it right the first time. Just answer back.' },
        { text: 'Decide that it doesn’t understand cooking', because: 'It couldn’t know about yesterday. Tell it.' } ] },
    ],
  },

  {
    id: 'desk', part: 2, title: 'Only what’s on the desk',
    steps: [
      { title: 'You be the machine', say: ['For a minute, you’re the assistant. This lands on your desk, and it’s all you get.'],
        do: { kind: 'pick', show: { label: 'A message for you', lines: ['Write Grace a nice note about Saturday.'] }, ask: 'What do you send back?', options: [
          { text: '“Hi Grace! I can’t wait for Saturday. It’s going to be so much fun!”', because: 'It’s the likeliest note. But Saturday is the funeral of Grace’s mother, and nobody told you.' },
          { text: '“Hi Grace, I’m thinking of you for Saturday. Let me know if you need anything.”', because: 'Careful, and vague. Saturday is the funeral of Grace’s mother. With that one fact you’d have written something real.' },
          { text: '“What’s happening on Saturday, and who is Grace to you?”', right: true, because: 'Saturday is the funeral of Grace’s mother. There was no way to know. Models often don’t ask, though: they fill the gap with something likely and carry on.' } ] } },
      { title: 'The desk', say: ['Everything the model can see for this answer is called its **context window**. Picture a desk. Whatever is on it, the model can use.', 'Nobody sits at this desk. It’s a picture of one plain fact: it knows the world from its training, and it knows you only from the words in front of it.'],
        do: { kind: 'sort', ask: 'Is it on the desk?', bins: [{ id: 'on', label: 'On the desk' }, { id: 'off', label: 'Not there' }], items: [
          { text: 'The message you just sent', bin: 'on', because: 'That’s the part you can see.' },
          { text: 'The rest of this chat', bin: 'on', because: 'Each time you write, it gets the chat again from the top. In a very long one, the oldest part may be trimmed.' },
          { text: 'Why you’re asking', bin: 'off', because: 'Only if you say so. This is the easiest thing to forget.' },
          { text: 'Instructions from the company that made the app', bin: 'on', because: 'Apps like ChatGPT and Claude put a page of their own on the desk before you type anything. It’s called the system prompt.' },
          { text: 'What you told a friend at lunch', bin: 'off', because: 'It wasn’t there. It’s easy to forget that when it sounds like someone who was.' },
          { text: 'The file you attached', bin: 'on', because: 'It’s laid out on the desk with the rest, as pieces.' } ] } },
      { title: 'Put the facts on it', say: ['Your request is at the top. Add what only you know, one thing at a time, and watch the letter.'],
        do: { kind: 'build', base: 'Write to my landlord about the heat.', answer: heat, parts: [
          { id: 'what', label: 'What happened', adds: 'It’s been out since Tuesday, and it was 48 degrees in my bedroom this morning.' },
          { id: 'tried', label: 'What you’ve tried', adds: 'I left a message on Tuesday. Nobody called back.' },
          { id: 'want', label: 'What you want', adds: 'I want it fixed by Friday, or a space heater until then.' },
          { id: 'stand', label: 'How you get along', adds: 'We’re on good terms and I’d like to stay that way.' } ] } },
      { title: 'What did you leave out?', say: ['You’ll always know more than you typed. Which words here make sense only to the person who wrote them?'],
        do: { kind: 'spot', text: ['Can you fix ', { t: 'the thing we talked about', hit: true, note: 'It wasn’t there. Which thing?' }, ' and send it to ', { t: 'her', hit: true, note: 'Who?' }, ' by ', { t: 'the usual time', hit: true, note: 'When is that?' }, '? Make it ', { t: 'like last time', hit: true, note: 'It has never seen last time. Paste it in.' }, ', but ', { t: 'better', hit: true, note: 'Better how? Shorter, warmer, clearer?' }, '. ', { t: 'Two paragraphs, please.', note: 'That one is clear to anybody.' }],
          start: 'There are five. Tap them.', end: 'A close friend would have understood all five. The model has only the words.' } },
      { ask: { q: 'You get a bland answer that could have been for anyone. What’s the likeliest reason?', options: [
        { text: 'Your request could have come from anyone', right: true, because: 'With nothing particular on the desk, the likeliest answer is an average one.' },
        { text: 'The AI isn’t good enough for this kind of job', because: 'Possibly. Try giving it the facts only you know before you decide that.' },
        { text: 'You didn’t ask nicely', because: 'Manners are never wasted, but they carry no facts. [[^magic-words]] has what happened when researchers tested them.' } ] } },
    ],
    keep: 'It knows the world from its training. It knows you only from what’s on the desk.',
    tryit: { own: true, ask: 'I want help with [something you really have to do this week].\n\nBefore you start, ask me up to five questions, one at a time, about anything you need to know.', look: 'Which question surprised you? That’s a fact you would have left out.' },
    deeper: ['Anthropic gives a test for this. Show your request to a colleague who knows little about the task. If they’d be confused, the model will be too.', 'Reasons help as well. “Never use three dots” is a rule. “This will be read aloud by a machine that can’t pronounce three dots” is a reason, and the model can work out what else follows from it.'],
    facts: [
      { claim: 'What the context window is.', from: 'a-context', quote: 'all the text a language model can reference when generating a response, including the response itself' },
      { claim: 'In a very long chat, the oldest part may go.', from: 'a-context', quote: 'can also manage the context window on a rolling “first in, first out” basis' },
      { claim: 'Models often guess what’s missing and go ahead.', from: 'lost-turns', quote: 'LLMs often make assumptions in early turns and prematurely attempt to generate final solutions' },
      { claim: 'Apps put their own instructions there first.', from: 'a-prompts-sys', quote: 'use a system prompt at the start of every conversation' },
      { claim: 'The colleague test.', from: 'a-prompt', quote: 'If they’d be confused, Claude will be too.' },
      { claim: 'Give it what it needs.', from: 'g-prompt', quote: 'instead of assuming that the model has all of the required information' },
    ],
    words: ['prompt', 'context window', 'system prompt'],
    checks: [
      { q: 'In this app, what does “the desk” stand for?', options: [
        { text: 'Everything the model can see right now', right: true, because: 'The real name is the context window: your messages, the files, the app’s own instructions, and what it has written so far.' },
        { text: 'Everything it learned in training', because: 'That’s in its frozen numbers. The desk is what’s in front of it for this one answer.' },
        { text: 'The company’s own list of facts and rules', because: 'There’s no such list, unless someone puts it on the desk.' } ] },
      { q: 'What usually improves a bland answer the most?', options: [
        { text: 'Adding facts only you know', right: true, because: 'They’re the one thing the model can’t get anywhere else.' },
        { text: 'Adding words like “high quality”', because: 'They sound like instructions, and they tell it nothing about your job.' },
        { text: 'Asking the same thing again', because: 'You’d get another average answer.' } ] },
      { q: 'You send a photo of a used bike and ask, “Is this a good price?” What should you add?', options: [
        { text: 'The price, your town, and what you’d use it for', right: true, because: 'It can see a bike. It can’t see the tag, where you live, or that it’s for a teenager who’s still growing.' },
        { text: 'Nothing more, since it can see the bike for itself', because: 'It sees what’s in the picture. What the bike is worth to you isn’t in there.' },
        { text: 'A longer description of what’s in the photo', because: 'It has the photo. Add what the photo can’t show.' } ] },
    ],
  },

  {
    id: 'private', part: 2, title: 'What to keep off the desk',
    steps: [
      { title: 'Take out what it doesn’t need', say: ['This person needs help with a letter. The letter needs some of these facts. Black out the rest.'],
        do: { kind: 'spot', mode: 'cover', text: ['I’m disputing a restaurant charge. I’m ', { t: 'Ruth Ellery', hit: true, to: '[my name]', note: 'It can write “[my name],” and you can fill it in later.' }, ', card number ', { t: '4000 1234 5678 9010', hit: true, to: '[card]', note: 'Never. The letter doesn’t need it either.' }, ', and I live at ', { t: '212 Fern Street', hit: true, to: '[address]', note: 'Add it yourself when you print the letter.' }, '. ', { t: 'I was charged $84.20 twice for one dinner.', note: 'It needs that. It’s the whole point of the letter.' }, ' I’m worn out from ', { t: 'my chemotherapy', hit: true, to: '[health]', note: 'True, and private, and the letter works without it.' }, ', so please ', { t: 'keep it short.', note: 'That helps. Keep it.' }],
          start: 'There are four things to take out.', end: 'It can still write a perfect letter.' } },
      { title: 'Where it goes', say: ['What you type goes to a company’s computers. What happens to it there depends on the app, your plan, and your settings. These are their own words, read in December 2026.'],
        do: { kind: 'quotes', rows: [
          { by: 'Google, about Gemini', from: 'g-privacy', quote: 'Please don’t enter confidential information that you wouldn’t want a reviewer to see or Google to use to improve our services' },
          { by: 'Anthropic, about Claude', from: 'a-legal', quote: 'We may use your Inputs and Outputs to train and improve Anthropic AI models, unless you opt out through your account settings.' },
          { by: 'Anthropic again, a few lines later', from: 'a-legal', quote: 'Even if you opt-out, we will use Inputs and Outputs for model improvement when: (i) your conversations or account are flagged for safety review' } ],
          note: 'So there’s a setting worth finding. Look under “privacy” or “data controls” in the app you use. Even with that switch off, Anthropic keeps two exceptions: a chat that was flagged for safety, and one that you reported yourself.' } },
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
    deeper: ['Passwords, bank details, health records and confidential papers are on Anthropic’s own list of things to be careful with.', 'A private or temporary chat helps, but it isn’t invisible. Google says that even with Gemini’s history turned off, new chats are saved for around two months.', 'If something may not leave your computer at all, there are models that you can run on it yourself. They’re in [[cost]].'],
    facts: [
      { claim: 'Google’s warning.', from: 'g-privacy', quote: 'Please don’t enter confidential information that you wouldn’t want a reviewer to see or Google to use to improve our services' },
      { claim: 'Reviewed chats are kept longer.', from: 'g-privacy', quote: 'they are retained for up to three years' },
      { claim: 'With history off.', from: 'g-privacy', quote: 'future chats will still be saved for around 2 months' },
      { claim: 'Anthropic’s policy.', from: 'a-legal', quote: 'We may use your Inputs and Outputs to train and improve Anthropic AI models, unless you opt out through your account settings.' },
      { claim: 'The two exceptions.', from: 'a-legal', quote: 'you’ve explicitly reported the materials to us' },
      { claim: 'Anthropic’s list.', from: 'a-visible', quote: 'Passwords or private login credentials' },
      { claim: 'What happens to a chat that you delete in Claude.', from: 'claude-delete', quote: 'removed from your conversation history immediately and deleted from our back-end systems within 30 days' },
    ],
    words: [],
    checks: [
      { q: 'You want help answering a hard message from a friend. What do you do with the message?', options: [
        { text: 'Describe it, without the name or the message', right: true, because: 'The help will be just as good.' },
        { text: 'Paste it in, since an AI won’t gossip about it', because: 'It won’t. But it’s going to a company’s computers, and your friend didn’t agree to that.' },
        { text: 'Don’t ask at all, because it’s private', because: 'You can ask. Just leave out who she is.' } ] },
      { q: 'You delete a chat. Is it gone?', options: [
        { text: 'Maybe not. It depends on the company', right: true, because: 'It leaves your list right away. Anthropic says that it deletes its own copy within 30 days. Google says that chats its reviewers have read can be kept for up to three years.' },
        { text: 'Yes, right away, and from everywhere', because: 'Deleting it takes it off your list. The company’s copy follows the company’s rules.' },
        { text: 'No, because nothing is ever really deleted', because: 'Most things are, after some time. How long depends on the company.' } ] },
      { q: 'You want help understanding a medical bill. What do you give it?', options: [
        { text: 'The charges and codes, with your name and numbers covered', right: true, because: 'It can explain a charge without knowing whose it is.' },
        { text: 'The whole bill, since it’s mostly about money and dates', because: 'It also has your name, your account number and what you were treated for. The question doesn’t need them.' },
        { text: 'Nothing, because anything medical has to stay off it', because: 'A charge and its code aren’t about you until your name is next to them.' } ] },
    ],
  },

  {
    id: 'done-looks-like', part: 2, title: 'Say what done looks like',
    steps: [
      { title: 'One task, four additions', say: ['Naming the task isn’t the same as saying what a good answer looks like. Turn these on, one at a time.', 'Look at the word “annual,” though. Nobody told it that.'],
        do: { kind: 'build', base: 'Write an invitation to our block potluck on June 14.', answer: potluck, parts: [
          { id: 'who', label: 'Who it’s for', adds: 'It’s for neighbors who have never met.' },
          { id: 'must', label: 'What it has to have', adds: 'Say it starts at 5, at the end of Cedar Street, and to bring a dish.' },
          { id: 'short', label: 'How long', adds: 'Keep it under 40 words, to fit on a door card.' },
          { id: 'voice', label: 'How it sounds', adds: 'Write it the way a neighbor would say it out loud.' } ] } },
      { title: 'Who is it for?', say: ['If you add only one thing, add this. It decides the words, the length, and what to leave out.'],
        do: { kind: 'compare', rows: [
          { label: 'Nobody named', ask: 'Explain what a mortgage is.', answer: 'A mortgage is a loan used to purchase real estate, in which the property itself serves as collateral for the debt.' },
          { label: 'A ten-year-old', ask: 'Explain what a mortgage is to a ten-year-old.', answer: 'A house costs more money than most people have. So a bank lends it to them, and they pay it back a little every month, for years. If they stop paying, the bank can take the house.' },
          { label: 'A buyer', ask: 'Explain what a mortgage is to someone who signs the papers on Friday.', answer: 'You’re borrowing the money for the house, and the house is what you stand to lose if you can’t pay. Before Friday, check four things: the interest rate, whether it can go up, the full monthly payment with taxes and insurance, and whether it costs anything to pay it off early.' } ] } },
      { title: 'Can it act on that?', say: ['“Don’t be boring” names one way to go wrong. It leaves a hundred others open. Say what you want in its place.'],
        do: { kind: 'sort', bins: [{ id: 'act', label: 'It can act on this' }, { id: 'guess', label: 'It has to guess' }], items: [
          { text: 'Make it pop.', bin: 'guess', because: 'Pop how? Show it a line that does what you want.' },
          { text: 'Two paragraphs, plain words, no lists.', bin: 'act', because: 'You could check every part of that yourself.' },
          { text: 'Don’t sound like a robot.', bin: 'guess', because: 'Try, “Write it the way you’d say it to a friend across a table.”' },
          { text: 'Write it for someone who has never used a computer.', bin: 'act', because: 'That decides hundreds of small things at once.' },
          { text: 'Make it professional.', bin: 'guess', because: 'For a bank, or for a skate shop? Say who will read it.' },
          { text: 'End with the one thing I should do first.', bin: 'act', because: 'Clear, and easy to check.' } ] } },
      { ask: { q: 'Which request gives it the most to work with?', options: [
        { text: '“Write a really good, detailed, high-quality thank-you note. Make it heartfelt and polished. It should be the best one that anybody has ever gotten.”', because: 'None of those words say anything about this note.' },
        { text: '“Write a thank-you note to my neighbor, who fed our cat for two weeks while I was in the hospital. Three sentences. Mention the photo she sent every night.”', right: true, because: 'Who, what for, how long, and the one detail that makes it yours.' },
        { text: '“You’re the world’s best writer of thank-you notes, with thirty years of experience and many awards. Write one for me, and make it perfect.”', because: 'That tells it who to pretend to be. It still doesn’t know what to say.' } ] } },
    ],
    keep: 'Say who it’s for, how long it should be, and what it has to have.',
    tryit: { ask: 'Explain [something you know well] to [one particular person: a new coworker, your grandmother, a twelve-year-old].\n\nUse no more than five sentences, and end with the one thing they should remember.', look: 'You know the subject, so you’re the judge. Did it really write for that person? What would you still change?' },
    deeper: ['Anthropic’s guide says to tell the model what to do instead of what not to do. “No bullet points” leaves it guessing at the shape. “Two short paragraphs” doesn’t.', 'None of this is for every question. If you want to know how long to boil an egg, just ask. Spend the extra minute when the answer matters.'],
    facts: [
      { claim: 'Be exact about the form you want.', from: 'a-prompt', quote: 'Be specific about the output format and constraints you want.' },
      { claim: 'Say what to do.', from: 'a-prompt', quote: 'Tell Claude what to do instead of what not to do' },
      { claim: 'You can set the length.', from: 'g-prompt', quote: 'you can specify a constraint in the prompt on how long you want a summary to be' },
    ],
    words: [],
    checks: [
      { q: 'Which instruction can it act on?', options: [
        { text: '“Use words a twelve-year-old knows.”', right: true, because: 'It’s clear, and you can check it.' },
        { text: '“Make it more engaging and professional.”', because: 'Engaging to whom? It has to guess.' },
        { text: '“Don’t be so generic.”', because: 'That says what’s wrong, and not what to do about it. Give it the particulars.' } ] },
      { q: 'You asked for an invitation, and it says “our annual potluck.” You never said it was annual. What happened?', options: [
        { text: 'It filled a gap with something likely', right: true, because: 'Many potlucks are annual, so the word fits. Read for small additions like this before you send anything.' },
        { text: 'It looked at your calendar from last year', because: 'Only if you connected one. The word came from what invitations usually say.' },
        { text: 'It’s a rule for invitations', because: 'It’s only a habit of invitations, and that’s where it came from.' } ] },
      { q: 'You ask for “a short speech,” and it comes out four minutes long. What went wrong?', options: [
        { text: 'You and it meant different things by “short”', right: true, because: 'Four minutes is short for a graduation, and long for a dinner table. Give it a number: “under 150 words.”' },
        { text: 'It ignored what you asked for, and wrote what it liked', because: 'It wrote what’s often called short. It couldn’t tell what you had in mind.' },
        { text: 'It can’t write a speech that takes under four minutes', because: 'It can. Ask for three sentences, and see.' } ] },
    ],
  },

  {
    id: 'examples', part: 2, title: 'Show it one',
    steps: [
      { title: 'What’s the pattern?', say: ['Some things are hard to explain and easy to show. Here’s how somebody keeps a repair log. Can you write the third entry?'],
        do: { kind: 'pick', show: { label: 'The log', pairs: [['Kitchen faucet drips all night', 'Kitchen: faucet, dripping. Not urgent.'], ['No hot water anywhere since 6 this morning', 'Whole house: water heater, no hot water. Urgent.'], ['The closet door in the hall sticks', '']] }, options: [
          { text: 'Hall: closet door, sticking. Not urgent.', right: true, because: 'Place, thing, trouble, how urgent. Nobody told you the rules. You worked them out from two examples.' },
          { text: 'Hall: closet door, sticking.', because: 'Nearly. The examples also end with how urgent it is.' },
          { text: 'The closet door in the hall is sticking and may need to be sanded.', because: 'True, maybe, but it isn’t how this log is kept.' } ] } },
      { title: 'It can do that too', say: ['Put two or three examples in your message, and the model carries on the pattern. This is called **few-shot prompting**. Its numbers don’t change. The examples are just on the desk.'],
        do: { kind: 'compare', rows: [
          { label: 'Told', ask: 'Turn my note into a log entry. Keep it short, and say how urgent it is.\n\nThe garage door opener only works if you stand right under it.', answer: ['**Issue:** Garage door opener has limited range', '**Priority:** Medium', '**Recommended action:** Replace the battery in the remote'], note: 'Sensible, and it looks nothing like your log.' },
          { label: 'Shown', ask: 'Turn my note into a log entry, like these:\n\nKitchen: faucet, dripping. Not urgent.\nWhole house: water heater, no hot water. Urgent.\n\nThe garage door opener only works if you stand right under it.', answer: 'Garage: door opener, short range. Not urgent.', note: 'Two lines did what the explaining didn’t.' } ] } },
      { title: 'It copies what you didn’t mean', say: ['Someone gave it these three birthday messages, and asked for a fourth: for Mr. Hale, who’s turning 90 and has diabetes.'],
        do: { kind: 'pick', show: { label: 'The examples', lines: ['Happy birthday, Rosa! Have a great day, and eat lots of cake!', 'Happy birthday, Marcus! Have a great day, and eat lots of cake!', 'Happy birthday, June! Have a great day, and eat lots of cake!'] }, ask: 'What’s it most likely to write?', options: [
          { text: '“Happy birthday, Mr. Hale! Have a great day, and eat lots of cake!”', right: true, because: 'Every example ends in cake, so cake looks like part of the rule. Pick examples that differ wherever it doesn’t matter.' },
          { text: '“Dear Mr. Hale, ninety years! I hope the day is full of people who love you.”', because: 'That’s a better note. But the examples are pulling hard the other way.' },
          { text: '“Happy birthday, Mr. Hale! Watch your sugar today!”', because: 'It might pick up on the diabetes. But three examples in a row pull hard.' } ] } },
      { ask: { q: 'You want it to sort customer emails into *complaint*, *question* and *thanks*. Which examples would you give it?', options: [
        { text: 'One of each kind, and one that’s hard to call', right: true, because: 'It needs to see every label, and the hard one shows where you draw the line.' },
        { text: 'Three clear complaints, since those matter most', because: 'Then everything starts to look like a complaint.' },
        { text: 'The three longest emails you have', because: 'It may decide that length is the point.' } ] } },
    ],
    keep: 'When it’s hard to explain, show two or three examples. Make them different, or it will copy what you didn’t mean.',
    tryit: { own: true, ask: 'Here are three [emails, captions or notes] that I wrote:\n\n[paste them]\n\nBefore you write anything, tell me what they have in common: how they start, how long the sentences are, what I never do. Wait for me to correct your list. Then write one about [topic] in the same way.', look: 'Is its list true? Fix the list first. That’s easier than fixing the writing.' },
    deeper: ['The paper that introduced GPT-3, in 2020, was called “Language Models are Few-Shot Learners.” That was the surprise in it: a big enough model could pick up a new task from a few examples in the message, with no more training.', 'Anthropic suggests three to five examples for best results. Each one takes up room on the desk, so start with two and add more only if it keeps missing.'],
    facts: [
      { claim: 'Examples are one of the best ways to steer it.', from: 'a-prompt', quote: 'Examples are one of the most reliable ways to steer Claude’s output format, tone, and structure.' },
      { claim: 'How many.', from: 'a-prompt', quote: 'Include 3–5 examples for best results.' },
      { claim: 'Vary them.', from: 'a-prompt', quote: 'vary enough that Claude doesn’t pick up unintended patterns' },
      { claim: 'Google says so too.', from: 'g-prompt', quote: 'You can include examples in the prompt that show the model what getting it right looks like.' },
      { claim: 'The 2020 paper.', from: 'gpt3', quote: 'Language Models are Few-Shot Learners' },
    ],
    words: ['few-shot prompting'],
    checks: [
      { q: 'You give it three example captions, and all three happen to mention the weather. What might you see?', options: [
        { text: 'Every new caption mentions the weather', right: true, because: 'It can’t tell which parts you meant and which were an accident.' },
        { text: 'It asks why you like the weather', because: 'It could, but it’s far more likely to copy.' },
        { text: 'Nothing, because it only copies the length', because: 'It picks up on whatever the examples share.' } ] },
      { q: 'Do examples in your message change the model’s numbers?', options: [
        { text: 'No. They’re only on the desk for this chat', right: true, because: 'In a new chat, you’d have to give them again, or save them somewhere the app will put back.' },
        { text: 'Yes, it learns them for good once you’ve sent them', because: 'Its numbers were frozen when training ended.' },
        { text: 'Only if you give more than five', because: 'The number of examples doesn’t matter. The numbers stay frozen either way.' } ] },
    ],
  },

  {
    id: 'way-out', part: 2, title: 'Give it a way out',
    steps: [
      { title: 'The notice doesn’t say', say: ['Here’s a question that the notice can’t answer. Look at what happens when you just ask, and when you leave a way out.'],
        do: { kind: 'compare', show: { label: 'The notice', lines: ['The Elm Street library will close at 3 p.m. on Wednesday for floor repairs. The book drop stays open. Regular hours return Thursday.'] }, rows: [
          { label: 'Just ask', ask: 'When does the library’s parking lot close on Wednesday?', answer: 'The library’s parking lot closes at 3 p.m. on Wednesday, along with the building.', note: 'The notice says nothing about a parking lot. It filled the gap.' },
          { label: 'Leave a way out', ask: 'When does the library’s parking lot close on Wednesday? If the notice doesn’t say, tell me that.', answer: 'The notice doesn’t say. It gives a closing time for the library, 3 p.m., and doesn’t mention the parking lot.', note: 'Same notice, same question. This time “I don’t know” was allowed.' } ] } },
      { title: 'Say that it’s allowed', say: ['Remember the student who left the answers blank? Models are pushed to guess. You can push back. Anthropic says that giving permission to be unsure “can drastically reduce false information.”'],
        do: { kind: 'pick', ask: 'Which line would you add to a question about a document?', options: [
          { text: '“If it isn’t in the document, say so.”', right: true, because: 'It gives it something true to say when there’s no answer.' },
          { text: '“Don’t make anything up.”', because: 'It can’t hurt. But it can’t always tell when it’s making something up. Say what to do in place of that.' },
          { text: '“Please answer every question fully.”', because: 'That takes the way out away.' } ] } },
      { title: 'Ask for the lines first', say: ['With anything long, ask for the exact sentences first, and the answer after. Then you can check them in seconds. Try it: one of these two quotations isn’t in the lease.'],
        do: { kind: 'spot', show: { label: 'From the lease', lines: ['7. Tenant may paint interior walls with the landlord’s written consent.', '8. Painted walls must be returned to their original color before Tenant moves out.'] }, look: 'answer',
          text: ['Yes, with permission. The lease says, ', { t: '“Tenant may paint interior walls with the landlord’s written consent.”', note: 'That’s in line 7, word for word.' }, ' It adds, ', { t: '“Consent will be given within 14 days.”', hit: true, note: 'It’s nowhere in the lease.' }, ' You’d also have to paint them back before you leave.'], start: 'Tap the one that isn’t there.', end: 'You caught it because it had to show you its lines.' } },
      { title: 'Room to work', say: ['Some problems take steps. When the steps are written out, each one is on the desk, and the next can build on it. Many newer assistants do this without being asked. If yours answers a hard problem in one line, ask for the steps.'],
        do: { kind: 'pick', ask: 'Which of these is worth asking for steps?', options: [
          { text: 'Working out whether you can afford a car', right: true, because: 'Each step leans on the one before. You’ll want to check them too.' },
          { text: 'Finding out what the capital of Peru is', because: 'One step. There’s nothing to work out.' },
          { text: 'Making one stiff sentence sound a little warmer', because: 'There’s no chain of steps in that. Show it a sentence you like.' } ] } },
      { ask: { q: 'You asked about a 40-page report and got a confident answer, with no quote and no page. What’s your best next message?', options: [
        { text: '“Show me the exact sentences you used, if there are any.”', right: true, because: 'Now you’ll have something to search for in the report.' },
        { text: '“Are you sure about that? Please check it again.”', because: 'It may cave in even when it was right. In a 2023 study, five assistants were challenged like this, and they admitted to mistakes on 42% to 98% of the questions.' },
        { text: '“That’s too general. Try harder this time, please.”', because: 'It will write you something new. You still can’t check it.' } ] } },
    ],
    keep: 'Let it say “I don’t know,” and ask for the exact lines before the answer.',
    tryit: { own: true, ask: 'Answer only from the text below. First copy out the exact sentences that matter, word for word. Then answer. If the text doesn’t say, tell me that it doesn’t say.\n\nMy question: \n\nThe text:\n[paste it here]', look: 'Pick one of its “exact” sentences and search for it in your text. Is it really there, word for word?' },
    deeper: ['Having it answer from a document, and point to the lines, is called **grounding**. Habits like these make false statements rarer. They don’t end them, and the guide that recommends them says so.', 'Steps written out on the way to an answer are called a **chain of thought**. Showing a model how to write them made a big difference when Google researchers tried it in 2022. By 2025, a test at Wharton found that many newer models do it without being asked, and that asking them anyway adds time and little else.'],
    facts: [
      { claim: 'Allow it to be unsure.', from: 'a-hallu', quote: 'Explicitly give Claude permission to admit uncertainty. This technique can drastically reduce false information.' },
      { claim: 'Exact lines first.', from: 'a-hallu', quote: 'ask Claude to extract word-for-word quotes first before performing its task' },
      { claim: 'It isn’t a cure.', from: 'a-hallu', quote: 'they don’t eliminate them entirely' },
      { claim: 'Challenge it, and it may cave in.', from: 'sycophancy', quote: 'admit they made a mistake (between 42% for GPT-4 and 98% for Claude 1.3' },
      { claim: 'Steps helped in 2022.', from: 'cot', quote: 'a series of intermediate reasoning steps—significantly improves the ability of large language models to perform complex reasoning' },
      { claim: 'Many newer models do it by themselves.', from: 'wharton2', quote: 'many recent models perform some form of CoT reasoning even if not asked' },
    ],
    words: ['grounding', 'chain of thought'],
    checks: [
      { q: 'Why ask for word-for-word quotes before the answer?', options: [
        { text: 'You can search for them in the text', right: true, because: 'And finding the lines first keeps the answer closer to them.' },
        { text: 'It can’t get a quote wrong, only a summary', because: 'It can. That’s why you search for them.' },
        { text: 'It makes the answer longer', because: 'Length isn’t what you’re after.' } ] },
      { q: 'What’s wrong with asking, “Are you sure?”', options: [
        { text: 'It may drop a right answer to please you', right: true, because: 'Ask for something you can check: the line, the page, the sum.' },
        { text: 'It’s rude, and it may stop trying so hard', because: 'It won’t mind. The trouble is what comes back.' },
        { text: 'Nothing. It’s the best quick way to check', because: 'It feels like checking. But you’re only hearing from the same machine again.' } ] },
      { q: 'You paste in the minutes of a meeting and ask, “What date did we choose for the picnic?” Nobody chose one. Which line would have saved you?', options: [
        { text: '“If we didn’t settle it, tell me.”', right: true, because: 'Your question said that there was a date. This gives it something true to say when there isn’t.' },
        { text: '“Look very carefully this time.”', because: 'It can look as hard as you like. You’ve still told it that there’s a date to find.' },
        { text: '“Just give me the date, please.”', because: 'Then a date is what you’ll get.' } ] },
    ],
  },

  {
    id: 'draft', part: 2, title: 'The first answer is a draft',
    steps: [
      { title: 'What would you say next?', say: ['You asked for a toast for your brother’s wedding. This is what came back.'],
        do: { kind: 'pick', show: { label: 'The toast', lines: ['Ladies and gentlemen, today we celebrate a love that shines brighter than the stars. My brother has always had a heart of gold, and in Priya he has found his perfect match. May your journey together be filled with laughter and joy. Cheers!'] }, ask: 'Which reply gets you closest to a good one?', options: [
          { text: '“Cut the first and last sentences. Put in the week he drove six hours to bring her soup. Write it the way I talk.”', right: true, because: 'What to cut, what to add, how it should sound. The soup is the toast, and only you had it.' },
          { text: '“Make it better. It should be more moving, more personal and more original, and it should really stand out.”', because: 'It will change something. But “more personal” isn’t a fact about him, so it has to guess.' },
          { text: '“I don’t like it. This isn’t what I had in mind at all. Try again, and think harder.”', because: 'You’ll get a new one very much like it.' } ] } },
      { title: 'Learn to spot filler', say: ['A phrase that would fit any wedding says nothing about this one. Find the four.'],
        do: { kind: 'spot', text: ['Today we celebrate ', { t: 'a love that shines brighter than the stars', hit: true, note: 'It would fit any wedding.' }, '. ', { t: 'My brother', note: 'That part is real.' }, ' has always had ', { t: 'a heart of gold', hit: true, note: 'What did he do, that you’d say so?' }, ', and in ', { t: 'Priya', note: 'Her name is one of the few real things here.' }, ' he has found ', { t: 'his perfect match', hit: true, note: 'So has everyone, at a wedding.' }, '. May your journey together be ', { t: 'filled with laughter and joy', hit: true, note: 'You’ve heard that one before. So has the model.' }, '.'],
          start: 'Tap the phrases that could be about anyone.', end: 'What’s left is a brother and a name. The rest has to come from you.' } },
      { title: 'When a chat goes wrong', say: ['A long chat full of wrong turns is a desk covered in wrong turns, and the model reads all of it, every time.', 'In a 2025 study, models did 39% worse on average when a task came in bits, over several messages, than when it came all at once. Even two messages were enough to hurt.'],
        do: { kind: 'pick', ask: 'You’ve corrected it twice, and it’s still off. What now?', options: [
          { text: 'Start fresh, with all you’ve learned in one message', right: true, because: 'A clean desk with the right facts on it. The researchers recommend the same.' },
          { text: 'Correct it a third time, and be firmer about it', because: 'Your firmness joins the pile. The wrong drafts are still on the desk.' },
          { text: 'Ask it what went wrong, and why it keeps doing it', because: 'You’ll get a likely-sounding reason. It rarely fixes anything.' } ] } },
      { title: 'Take the good parts with you', say: ['Before you leave the old chat, have it gather what you settled. Read that over, fix it, and paste it into the new one.'],
        do: { kind: 'take', text: 'Write one message that I can paste into a new chat. Put in everything we settled, and leave out what we tried and dropped.' } },
    ],
    keep: 'Say what’s wrong and what you want in its place. After two misses, start fresh.',
    tryit: { own: true, ask: 'Cut this line: \nPut this in: \nIt should sound like: ', look: 'Send this after your next first draft, with all three filled in. Which of the three changed it the most?' },
    deeper: ['The study ran more than 200,000 made-up conversations. In the long ones, the models hadn’t lost much ability. They’d become unreliable: they guessed too early, and then leaned on their own wrong guess.', 'People who program with AI have come to the same rule. Anthropic’s advice to them is that after two failed corrections, you should clear the chat and write a better request.'],
    facts: [
      { claim: 'Bit by bit, they did 39% worse.', from: 'lost-turns', quote: 'an average drop of 39% across six generation tasks' },
      { claim: 'Even two messages were enough.', from: 'lost-turns', quote: 'we observe this drop in performance even in two-turn conversations' },
      { claim: 'Starting over helps.', from: 'lost-turns', quote: 'starting a new conversation that repeats the same information might yield significantly better outcomes than continuing an ongoing conversation' },
      { claim: 'Once lost, they stay lost.', from: 'lost-turns', quote: 'when LLMs take a wrong turn in a conversation, they get lost and do not recover' },
      { claim: 'The two-misses rule.', from: 'cc-best', quote: 'after two failed corrections run `/clear` and write a better prompt instead of a third' },
    ],
    words: [],
    checks: [
      { q: 'Why can a fresh chat work better than a third correction?', options: [
        { text: 'The wrong drafts aren’t on the desk anymore', right: true, because: 'The model rereads the whole chat for every answer, mistakes included.' },
        { text: 'The model has had time to rest and start over', because: 'It doesn’t tire. What fills up is the desk.' },
        { text: 'A new chat gets a better model', because: 'It’s the same one. What’s in front of it has changed.' } ] },
      { q: 'What makes the most useful reply to a weak first draft?', options: [
        { text: 'What to cut, what to add, and how to sound', right: true, because: 'It can act on all three.' },
        { text: '“Make it better, and more professional”', because: 'It doesn’t know what “better” means to you.' },
        { text: '“You can do a lot better than this. Try again”', because: 'That’s how you’d talk to a person. There’s nothing in it to work with.' } ] },
      { q: 'You’ve said three times that your guest is allergic to peanuts, and there are still peanuts in the recipe. What now?', options: [
        { text: 'A new chat, with the allergy in the first line', right: true, because: 'Nothing there will pull it back toward peanuts. Then read the ingredients yourself, since this one matters.' },
        { text: 'A fourth correction, in capital letters this time', because: 'The desk already holds three corrections, and three recipes full of peanuts.' },
        { text: 'Cook it, and leave the peanuts out as you go', because: 'They can hide in an oil or a sauce. Find a recipe that was made without them.' } ] },
    ],
  },

  {
    id: 'magic-words', part: 2, title: 'Magic words',
    steps: [
      { title: 'Which of these work?', say: ['People trade tricks for getting better answers. Researchers have put several of them to the test. What do you think they found?'],
        do: { kind: 'sort', bins: [{ id: 'yes', label: 'Helps' }, { id: 'no', label: 'No steady effect' }], items: [
          { text: 'Offering it a tip', bin: 'no', because: 'Tested in 2025, on hard questions. It generally made no real difference.' },
          { text: 'Threatening it', bin: 'no', because: 'Tested along with tips, in 2025. Generally, no real difference.' },
          { text: 'Saying please', bin: 'no', because: 'It helped on some questions and hurt on others, and nobody could say beforehand which. Be polite if you like. It’s a good habit anyway.' },
          { text: '“You are a world-class physicist”', bin: 'no', because: 'It generally didn’t make answers to hard questions more accurate. It can change the voice.' },
          { text: 'Giving it a few good examples', bin: 'yes', because: 'Anthropic calls it one of the most reliable ways to steer a model.' },
          { text: 'Telling it that “I don’t know” is allowed', bin: 'yes', because: 'You met that in [[way-out]]. It leaves room for the truth.' },
          { text: 'Adding a fact it couldn’t have known', bin: 'yes', because: 'It’s the most useful thing you can add.' } ],
          end: 'Information helps. Pressure doesn’t.' } },
      { title: 'What a costume is good for', say: ['Asking it to be someone, which is called giving it a **persona**, changes how it talks. Look for a fact that’s in one of these and not in the others.'],
        do: { kind: 'compare', rows: [
          { label: 'No costume', ask: 'Why does bread rise?', answer: 'Yeast feeds on sugars in the dough and gives off carbon dioxide. Stretchy gluten traps the gas in bubbles, and the dough swells.' },
          { label: 'A chemist', ask: 'You’re a chemist. Why does bread rise?', answer: 'Yeast ferments the sugars in the dough and releases carbon dioxide. The gluten network holds the gas, and the dough expands.' },
          { label: 'A grandmother', ask: 'You’re my grandmother, teaching me to bake. Why does bread rise?', answer: 'The yeast is alive, honey. It eats the sugar in the dough and lets out little bubbles of gas. Knead it till it’s stretchy, and it’ll hold on to every one, and up it comes.' } ] } },
      { title: 'How a charm gets famous', say: ['These two machines are exactly the same: each gets about 6 out of 10 right. One of them is told a magic phrase. Give each of them ten questions, and see who wins.'],
        do: { kind: 'luck' } },
      { ask: { q: 'A friend swears that starting every request with “You’re a genius” makes the answers better. How would you find out?', options: [
        { text: 'Try it both ways on many questions, and count', right: true, because: 'Ten tries can fool you. You just watched it happen.' },
        { text: 'Ask the AI whether it helps, and ask it to be honest', because: 'You’ll get a likely-sounding answer. It hasn’t run the test.' },
        { text: 'Just use it, since it can’t hurt', because: 'Perhaps it can’t. But the effort is better spent on a fact it doesn’t have.' } ] } },
    ],
    keep: 'Information helps. Pressure and flattery don’t. An expert costume changes the voice, and rarely the accuracy.',
    tryit: { ask: 'Explain [a subject you know well] in one paragraph.\n\nThen do it again as a world-famous expert on it.', look: 'Mark every fact that’s in the second and not in the first. Are there any? Or did only the voice change?' },
    deeper: ['Small changes do move the results, and that’s how the charms spread. In a 2023 study, changing only the layout of a request, such as its spacing and capital letters, moved the score of one older model by as much as 76 points out of 100. Nobody could tell beforehand which layout would help.', 'Once in a while, a phrase does help one model with one kind of problem. In 2023, “Take a deep breath and work on this problem step-by-step” came out best of many phrases tried on one of Google’s models, for school math. It was found by testing, not by believing.', 'The Wharton tests used hard multiple-choice questions, in which there’s one right answer. For writing, where voice matters, a costume can be just what you need.'],
    facts: [
      { claim: 'Tips and threats.', from: 'wharton3', quote: 'Threatening or tipping a model generally has no significant effect on benchmark performance.' },
      { claim: 'Politeness.', from: 'wharton1', quote: 'sometimes being polite to the LLM helps performance, and sometimes it lowers performance' },
      { claim: 'Expert costumes.', from: 'wharton4', quote: 'persona prompts generally did not improve accuracy relative to a no-persona baseline' },
      { claim: 'Playing someone who knows little can hurt.', from: 'wharton4', quote: 'Low-knowledge personas often reduced accuracy.' },
      { claim: 'What costumes are good for.', from: 'wharton4', quote: 'personas may serve other purposes (such as altering the tone of outputs)' },
      { claim: 'Layout alone moved one model’s score.', from: 'format', quote: 'performance differences of up to 76 accuracy points when evaluated using LLaMA-2-13B' },
      { claim: 'The phrase that did help one model, in 2023.', from: 'opro', quote: 'Take a deep breath and work on this problem step-by-step.' },
    ],
    words: ['persona'],
    checks: [
      { q: 'You tell it, “You are a world-class doctor,” and ask a hard medical question. What should you expect?', options: [
        { text: 'Probably the same accuracy, in a doctor’s voice', right: true, because: 'Costumes like this generally didn’t help in the tests, which were on science, engineering and law. The danger is that the answer sounds better.' },
        { text: 'It will use its medical knowledge now, and not before', because: 'It was already using what it had.' },
        { text: 'It will refuse, since only doctors can say', because: 'It may add a warning. The costume doesn’t bring knowledge either way.' } ] },
      { q: 'Why do tricks that don’t work get passed around?', options: [
        { text: 'With a few tries, luck can look like proof', right: true, because: 'Two machines that are exactly alike will often score differently on ten questions.' },
        { text: 'Companies hide the tricks that really do work', because: 'They publish their guides, and most of the advice is plain: be clear, add facts, show examples.' },
        { text: 'They work, but only for experts', because: 'Nobody has shown that.' } ] },
      { q: 'An ad sells “500 secret prompts that unlock AI.” What would you be buying?', options: [
        { text: 'Requests that know nothing about you', right: true, because: 'What helps the most is a fact that only you have, and nobody can sell you that.' },
        { text: 'Commands that only insiders have been told about', because: 'The companies publish their guides, and anyone can read them for free.' },
        { text: 'A smarter version of the same model', because: 'It’s the same model, whatever you type into it.' } ] },
    ],
  },

  {
    id: 'build-one', part: 2, title: 'Build one, and test it',
    steps: [
      { title: 'Put it together', say: ['Here’s everything from this part, in five boxes. Fill in the ones that matter for something you really need, and copy it. Most requests need two or three.'],
        do: { kind: 'request' } },
      { title: 'Now test it blind', say: ['You’ve improved your request, and the answers look better. Are they? Or do you like them because you worked on them? Choose before you know which is which.'],
        do: { kind: 'blind', rounds: [
          { job: 'Tell the team that the meeting moved.', plain: 'Hi team, I hope you’re all doing well! I wanted to let you know that the meeting has been moved. Please update your calendars accordingly. Thank you!', full: 'The budget meeting moved from Tuesday to Thursday at 10, same room. If you can’t make it, tell Ana by Wednesday.' },
          { job: 'A sign for the shared refrigerator.', plain: 'Please eat only what’s yours.', full: 'This refrigerator is shared by everyone on the second floor. Please put your name and the date on your food. It’s cleaned out every Friday at 4, and anything without a name goes.' },
          { job: 'Turn down an invitation.', plain: 'Thank you so much for the kind invitation! Unfortunately, I won’t be able to attend due to a prior commitment. I hope it’s a wonderful event!', full: 'Thank you for asking me. We’ll be away that Saturday, so I can’t come. I’d love to see the photos.' } ] } },
      { title: 'Save the ones that work', say: ['When a request works, keep it, with blanks for the parts that change. Tap those parts.'],
        do: { kind: 'spot', mode: 'cover', text: ['Write a thank-you note to ', { t: 'Mrs. Kim', hit: true, to: '[who]', note: 'A different person every time.' }, ', who ', { t: 'brought soup when I was sick', hit: true, to: '[what they did]', note: 'This is the part you’ll fill in.' }, '. Mention ', { t: 'the lemon she put in it', hit: true, to: '[one small detail]', note: 'A blank for this keeps you from leaving it out.' }, '. ', { t: 'Three sentences.', note: 'Keep that. It’s part of what works.' }, ' ', { t: 'Plain words, the way I’d say it.', note: 'Keep that one too.' }],
          start: 'There are three.', end: 'Now it’s a template. Keep it in your notes app, or in the request builder on the Tools tab.' } },
      { ask: { q: 'Your saved request worked beautifully, once. How do you find out if it’s any good?', options: [
        { text: 'Try it on five cases, and make one odd', right: true, because: 'The odd case is where it will break, and it’s better to find that out now.' },
        { text: 'Run it again on the same case, to be sure', because: 'You’ll learn that it works on that one.' },
        { text: 'Ask the AI to rate it from one to ten', because: 'It will have an opinion, probably a kind one. Five real cases will tell you more.' } ] } },
    ],
    keep: 'Facts, a goal, an example, a way out. Then test it on more than one case.',
    tryit: { own: true, ask: 'Here’s a request that I use often:\n\n[paste it]\n\nWhat would someone who doesn’t know me misunderstand? List up to five things. Don’t rewrite it.', look: 'Some of the five will be real and some won’t. Fix the real ones, and ignore the rest.' },
    deeper: ['The five boxes are a checklist, not a form. When an answer comes back wrong, ask which box would have prevented it, and fill in that one.', 'People who build with AI do this on a larger scale, and call it **prompt engineering**. They write the test cases first, then the request, then run it against the cases until it passes. You’ll do that in part 4.'],
    facts: [
      { claim: 'Builders write test cases first, and include odd ones.', from: 'a-tests', quote: 'Don’t forget edge cases!' },
      { claim: 'You can’t tell beforehand which change will help, so test it.', from: 'wharton1', quote: 'It is hard to know in advance whether a particular prompting approach will help or harm the LLM’s ability to answer any particular question.' },
    ],
    words: ['template', 'prompt engineering'],
    checks: [
      { q: 'Why hide which answer came from which request before you compare?', options: [
        { text: 'You tend to see what you’re hoping to see', right: true, because: 'It’s easy to like the one you worked on. Choosing blind takes that away.' },
        { text: 'It makes choosing quicker, and more fun', because: 'It might do both. The reason, though, is that it keeps you honest.' },
        { text: 'It keeps the AI from knowing that it’s a contest', because: 'It can’t tell that you’re comparing.' } ] },
      { q: 'What’s a template for?', options: [
        { text: 'Keeping what works, with blanks for what changes', right: true, because: 'The blanks also remind you of the facts it needs.' },
        { text: 'Making sure that every note sounds exactly the same', because: 'It will, if you never fill in the small detail. That’s what that blank is for.' },
        { text: 'Hiding that you used AI', because: 'That isn’t what it’s for. [[^yours]] takes up when to say so.' } ] },
      { q: 'Your thank-you template worked for a neighbor. Now you need one for your boss. What do you check first?', options: [
        { text: 'Whether its tone and length still fit', right: true, because: 'You tested it on neighbors. A new kind of reader is a new test.' },
        { text: 'Whether the AI still remembers the template', because: 'You’ll paste it in, so it doesn’t have to.' },
        { text: 'Nothing, since it has already been tested', because: 'It was tested on one kind of case. That’s how good templates go wrong.' } ] },
    ],
  },
];
