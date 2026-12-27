// Part 1. What it is.
// A lesson: a few screens (say = the words, do = the hands-on part, ask = one question), then
//   keep    one sentence to remember          tryit   a request to copy, and what to look for
//   deeper  more, for anyone who wants it     facts   where it comes from: claim, source, exact words
//   words   terms it explains (glossary)      checks  extra questions for Practice
import { FIRST } from '../../data/first.js?v=1';

export const PART1 = [
  {
    id: 'next-word', part: 1, title: 'One word, then the next',
    steps: [
      { title: 'Write with it', say: ['This small machine has read two books: *Alice’s Adventures in Wonderland* and its sequel, *Through the Looking-Glass*. Give it a few words, and it says what could come next.', 'The heavier the word, the likelier. Tap one to add it, and it guesses again.'],
        do: { kind: 'machine', start: 'The White', first: FIRST, tools: ['write'] } },
      { title: 'That’s the whole job', say: ['Look at the words so far. Weigh every possible next word. Pick one. Do it again.', 'A program that does this is called a **language model**. This one learned by counting. Tap a word to see the lines it came from.'],
        do: { kind: 'machine', start: 'The White', first: FIRST, why: true, rows: 5 } },
      { title: 'It goes by what it read', say: ['Here it has read only the first book, so after “The White” it’s nearly sure of itself. Now give it the second book, which has a White Queen in it.'],
        do: { kind: 'machine', start: 'The White', one: true, tools: ['books'], rows: 5 } },
      { title: 'How far back it looks', say: ['Each line below starts with “Alice.” The machine wrote the rest, looking back at one word, then two, then three.', 'The more it can look back on, the better it holds together.'],
        do: { kind: 'threeLines', start: 'Alice' } },
      { title: 'The big ones', say: ['ChatGPT, Claude and Gemini run on **large language models**. They have the same job: what comes next?', 'They don’t do it by counting phrases in a book. They hold billions of numbers, learned from trillions of words, so they can carry on sensibly from a sentence nobody has ever written before.'],
        do: { kind: 'scale', rows: [
          { label: 'This machine', shown: '55,734 words', size: 'one page' },
          { label: 'What a child has heard by age three', shown: '40 million words at most', size: 'a thick book of 700 pages' },
          { label: 'What a large model reads', shown: 'trillions of words', size: 'a library of at least 25,000 books that thick' },
        ], note: 'If what this machine read were one page, this is how the others would compare.' } },
      { ask: { q: 'A chat assistant writes, “The capital of France is Paris.” How did it get to the word “Paris”?', options: [
        { text: '“Paris” was the likeliest word to come next', right: true, because: 'After those words, “Paris” is by far the likeliest. It happens to be true as well.' },
        { text: 'It looked it up in its list of facts about countries', because: 'There’s no list of facts inside. Some assistants can also search the web, and you’ll meet that in part 4. The model itself only weighs what comes next.' },
        { text: 'It copied a sentence that it had kept from a web page', because: 'It keeps numbers, not pages. It can recite a passage that it met many times, but it isn’t looking anything up.' },
      ] } },
    ],
    keep: 'A language model looks at everything so far, weighs what could come next, picks, and repeats.',
    tryit: { ask: 'Finish this sentence five ways, from the most expected to the least expected:\n\nThe old house on the corner was', look: 'You’re looking at its guesses, heaviest first. The early ones sound like a thousand other stories. Which one would you never have thought of?' },
    deeper: ['A machine that counts, like this one, is called an **n-gram model**. A standard textbook opens its chapter on them with a line written by one that had read only Jane Austen.', 'Counting has a limit. Most sentences have never been written before, so there’s nothing to count. A large model gets around that by learning numbers in place of counts, which is the next few lessons.'],
    facts: [
      { claim: 'A language model predicts what comes next.', from: 'slp-ngram', quote: 'A language model is a machine learning model that predicts upcoming words.' },
      { claim: 'The big ones are built the same way.', from: 'slp-ngram', quote: 'large language models are built just by training them to predict words' },
      { claim: 'One large model from 2020 held 175 billion numbers.', from: 'gpt3', quote: 'an autoregressive language model with 175 billion parameters' },
      { claim: 'Large models read trillions of words.', from: 'frank', quote: 'even open-source models are routinely trained on trillions of words of data' },
      { claim: 'What a child hears by age three.', from: 'frank', quote: '30-40M words as an approximate upper bound by age three' },
      { claim: 'They can recite some of what they read.', from: 'memorize', quote: 'Large language models (LMs) have been shown to memorize parts of their training data' },
    ],
    words: ['language model', 'large language model', 'n-gram model'],
    checks: [
      { q: 'The small machine read only the first Alice book. Why was it so sure that “Rabbit” follows “The White”?', options: [
        { text: 'In that book, “Rabbit” nearly always comes next', right: true, because: 'Those words come up 22 times in the first book, and 21 of them are the White Rabbit. The White Queen only turns up in the second book.' },
        { text: 'It understood that the story is about a white rabbit', because: 'It has no idea what the story is about. It counted.' },
        { text: '“Rabbit” is a very common word in English', because: 'It isn’t, and the machine has never seen English outside this book.' } ] },
      { q: 'What does “large” mean in “large language model”?', options: [
        { text: 'It has billions of learned numbers inside', right: true, because: 'It learned them from trillions of words. The job is still “what comes next?”' },
        { text: 'It gives longer answers than other programs do', because: 'It can give a one-word answer. The size is inside.' },
        { text: 'Millions of people use it every day', because: 'A model nobody uses would still be large.' } ] },
      { q: 'A machine like ours has read nothing but cookbooks. You give it “The White.” What does it guess next?', options: [
        { text: 'Something like “wine” or “rice”', right: true, because: 'It goes by what it read. In cookbooks, those are the kinds of words that follow “white.”' },
        { text: '“Rabbit,” as our machine did', because: 'Ours had read about the White Rabbit. This one has never met him.' },
        { text: '“House,” since that’s the most famous one', because: 'Being famous doesn’t help. A cookbook hardly ever mentions it.' } ] },
    ],
  },

  {
    id: 'first-chat', part: 1, title: 'Your first chat',
    steps: [
      { title: 'Pick one', say: ['ChatGPT, Claude and Gemini are three of the big ones. Each has a free version, and what you learn here works in all of them.', 'Pick one, and stay with it for a while. If you already have one, keep it.'],
        do: { kind: 'apps' } },
      { title: 'Practice here first', say: ['This chat is only a drawing, so nothing you tap here can go wrong. It has the same kinds of buttons as a real one.'],
        do: { kind: 'rehearse' } },
      { title: 'Two habits from day one', say: ['Don’t type anything that you wouldn’t want a stranger to read. And check what matters, since it can be wrong and sound sure.', 'Which of these would you go ahead and ask?'],
        do: { kind: 'sort', bins: [{ id: 'go', label: 'Go ahead' }, { id: 'stop', label: 'Stop and think' }], items: [
          { text: 'What can I cook with eggs, rice and half an onion?', bin: 'go', because: 'Nothing private, and you’ll know at the table whether it was any good.' },
          { text: 'My card number is on this bill. Can you read it for me?', bin: 'stop', because: 'Cover the number first. It can explain the bill without it.' },
          { text: 'What does “in arrears” mean in this letter?', bin: 'go', because: 'A word that thousands of pages explain. And if the letter is about money, read it once more yourself.' },
          { text: 'How much of this medicine should I take?', bin: 'stop', because: 'A wrong number would sound just as sure as a right one. Read the label, or ask a pharmacist.' } ] } },
      { ask: { q: 'This morning you asked about a recipe. Now you have a question about your taxes. What do you do?', options: [
        { text: 'Start a new chat', right: true, because: 'A new subject gets a new chat. The recipe won’t be in the way, and you can find each one again.' },
        { text: 'Go on in the same chat, so that it knows you better', because: 'It would read the recipe again with every question about your taxes. That doesn’t help it.' },
        { text: 'Delete the recipe chat first, and then begin the new one', because: 'There’s no need. Old chats can stay where they are.' } ] } },
    ],
    keep: 'Open one, start small, and start a new chat for each new subject.',
    tryit: { ask: 'Give me five names for a goldfish.', look: 'When they come, write back, “Funnier, please.” That’s all a chat is: ask, read, and answer back.' },
    deeper: ['Free versions have limits. Claude’s starts over every five hours. If you reach it, you can wait, or go on somewhere else.', 'You don’t have to type. All three let you speak instead, and all three can look at a photo, though some of that works only after you’ve signed in.', 'ChatGPT’s page in Google’s store says that it contains ads. If something in a chat looks like an ad, treat it like one.', 'We couldn’t open OpenAI’s own help pages. What this lesson says about ChatGPT comes from its pages in the two stores. If you’re under 18, read its rules before you sign up.'],
    facts: [
      { claim: 'ChatGPT’s app is free to start with.', from: 'chatgpt-app', quote: 'This official app is free' },
      { claim: 'It has ads.', from: 'chatgpt-play', quote: 'Contains ads' },
      { claim: 'Claude is for adults.', from: 'claude-start', quote: 'You must be at least 18 years old to use our services.' },
      { claim: 'Claude’s free limit.', from: 'claude-start', quote: 'there is a session-based usage limit that will reset every five hours' },
      { claim: 'You can start with Gemini before you sign in.', from: 'gemini-signin', quote: 'You can use some features in the Gemini web app, gemini.google.com, without signing in.' },
      { claim: 'How old you have to be for Gemini.', from: 'gemini-signin', quote: 'You must be 13 (or the applicable age in your country) or over to use Gemini with a personal or school Google Account' },
      { claim: 'On an Android phone, its app takes the place of Google Assistant.', from: 'gemini-play', quote: 'it will replace your Google Assistant as the primary assistant on the phone' },
      { claim: 'Sending it a file takes an account.', from: 'gemini-use', quote: 'Features like image generation, Gems, and file upload won’t be available.' },
      { claim: 'You can show it things.', from: 'gemini-files', quote: 'You can attach documents, spreadsheets, notebooks, photos, videos, and more' },
      { claim: 'The makers say to check.', from: 'gemini-use', quote: 'Gemini Apps can make mistakes.' },
    ],
    words: [],
    checks: [
      { q: 'You can’t decide between ChatGPT, Claude and Gemini. What’s the best way to start?', options: [
        { text: 'Take any of the three, and get to know it', right: true, because: 'You ask all three in the same way, in plain words. So nothing is lost if you change your mind later.' },
        { text: 'Sign up for all three, and ask each of them everything', because: 'That’s three times the reading. It can be fun later on.' },
        { text: 'Wait until it’s clear which one is the best', because: 'It may never be clear. For a first chat, any of them will do.' } ] },
      { q: 'You asked for dinner ideas, and the first answer is all pasta. You had pasta yesterday. What do you do?', options: [
        { text: 'Write back, “No pasta. We had it yesterday.”', right: true, because: 'Say what to change, in plain words. That’s how a chat is meant to go.' },
        { text: 'Start over, and look for a better way to ask', because: 'You don’t have to get it right the first time. Just answer back.' },
        { text: 'Decide that it doesn’t understand cooking', because: 'It couldn’t know about yesterday. Tell it.' } ] },
    ],
  },

  {
    id: 'pieces', part: 1, title: 'It reads in pieces',
    steps: [
      { title: 'Cut up a word', say: ['Before a model reads your message, a program cuts it into pieces called **tokens**. Short, common words stay whole. Longer or rarer ones get split.', 'This uses the real list that OpenAI publishes for GPT-4o and GPT-5. Type anything.'],
        do: { kind: 'pieces', start: 'The babysitter forgot the marshmallows again.', tries: ['strawberry', 'Hallelujah', 'supercalifragilisticexpialidocious', 'lol'] } },
      { title: 'It never sees the letters', say: ['Each piece has a number, and the number is all the model gets. You see the word “strawberry.” It sees 101830.', 'So counting the letter r in it is hard, the way it would be hard for you to count the strokes in a word you only heard. Some newer models get around it by spelling the word out first.'],
        do: { kind: 'pieces', start: 'How many r’s are in strawberry?', numbers: true, tries: ['How many r’s are in strawberry?', 's-t-r-a-w-b-e-r-r-y'] } },
      { title: 'Some languages take more', say: ['Here’s the same question in three languages. Lists like this one fit English best, so Korean gets cut finer.', 'More pieces means more for the model to read, and less room for everything else.'],
        do: { kind: 'pieces', start: '도서관이 어디에 있어요?', tries: ['Where is the library?', '¿Dónde está la biblioteca?', '도서관이 어디에 있어요?'] } },
      { ask: { q: 'You ask an AI how many times the letter “s” appears in “possesses,” and it gets it wrong. What’s the likeliest reason?', options: [
        { text: 'It works with numbered pieces, not letters', right: true, because: 'The word arrives as one or two numbers. It has to have learned how a piece is spelled; it can’t just look.' },
        { text: 'It’s bad at counting, whatever it’s given to count', because: 'Counting is a weak spot, but it does better when each thing to count is its own piece. The trouble here is that the letters are hidden inside the pieces.' },
        { text: 'It doesn’t know the word “possesses”', because: 'It has almost certainly read it many times.' } ] } },
    ],
    keep: 'It reads numbered pieces, not letters.',
    tryit: { ask: 'Spell the word “refrigerator” with a dash between the letters. Then count the letter r in what you wrote, going one letter at a time.', look: 'Once each letter stands alone, each one is its own piece, and it can count what’s on the page. Check it yourself: there are four.' },
    deeper: ['The usual way to make the list is called **byte-pair encoding**. Start with single letters. Find the pair that shows up most, and join it into one piece. Do that again, thousands of times. The result is a list where common words are whole and rare ones are built from parts.', 'Nothing is ever “not in the list.” In the worst case, a word falls apart into single letters, or even parts of a letter.', 'Every company makes its own list, so the same sentence can come to a different number of pieces in ChatGPT, Claude and Gemini.'],
    facts: [
      { claim: 'Many pieces are whole words, and others are parts of words.', from: 'slp-tokens', quote: 'many tokens are words, but other tokens are frequently occurring morphemes or other subwords' },
      { claim: 'OpenAI’s list for GPT-4o and GPT-5 is called o200k_base.', from: 'tiktoken', quote: '"gpt-5": "o200k_base"' },
      { claim: 'Why letters are hard for it.', from: 'gpt3', quote: 'solving these tasks requires character-level manipulations, whereas our BPE encoding operates on significant fractions of a word' },
      { claim: 'Some newer models get letters right by spelling the word out.', from: 'hallucinate', quote: 'the DeepSeek-R1 reasoning model reliably counts letters' },
      { claim: 'On GPT-4’s older list, the same text took 3 times as many pieces in Arabic as in English, and up to 15 times as many in Shan, a language of Myanmar.', from: 'petrov', quote: 'that difference can be as high as 15 times' },
      { claim: 'More pieces takes more time, and leaves less room.', from: 'petrov', quote: 'the processing time and latency, as well as the amount of content that can be provided as context to the models' },
    ],
    words: ['token', 'byte-pair encoding'],
    checks: [
      { q: 'What does a model receive when you type “library”?', options: [
        { text: 'A number that stands for that piece', right: true, because: 'The text is cut into pieces, and each piece is swapped for its number in the list.' },
        { text: 'The seven letters, one by one', because: 'Letters are what you see. It gets a number for the whole piece.' },
        { text: 'A definition of the word, from a dictionary', because: 'There’s no dictionary step. What the word means to it comes later, from learned numbers.' } ] },
      { q: 'Why does the same question take more pieces in Korean than in English?', options: [
        { text: 'The list of pieces fits English better', right: true, because: 'Common English words are on it whole. Korean ones are more often cut up.' },
        { text: 'Korean is harder for a machine to learn', because: 'Neither language is harder in itself. The list of pieces just fits one of them better.' },
        { text: 'Korean needs more letters to say the same thing', because: 'It needs fewer. “Where is the library?” is 21 characters long, and “도서관이 어디에 있어요?” is 13.' } ] },
      { q: 'You ask for a line to print on a mug, exactly 40 letters long. It comes back with 47. Why?', options: [
        { text: 'It doesn’t see letters as it writes', right: true, because: 'It writes in pieces, and a piece can be one letter or ten. Count them yourself, or ask for something shorter than you need.' },
        { text: 'It thought that a longer line would look better', because: 'It wasn’t a choice. It has no easy way to see how long the line is.' },
        { text: 'It wasn’t told that the number mattered', because: 'You did tell it. It heard you, and it still can’t count what it can’t see.' } ] },
    ],
  },

  {
    id: 'meaning', part: 1, title: 'Meaning as numbers',
    steps: [
      { title: 'A map nobody drew', say: ['A computer placed these words. Nobody told it which ones are animals or which ones are feelings.', 'Tap a word to see its closest neighbors.'],
        do: { kind: 'map' } },
      { title: 'You know a word by its company', say: ['How did it do that? By reading. “Piano” and “violin” turn up in the same kinds of sentences, so they get similar numbers. Here, each word is a list of 100 numbers, and “close” is something you can measure.'],
        do: { kind: 'near', start: 'doctor', words: ['doctor', 'piano', 'bread', 'tired', 'church', 'bank', 'rain', 'king'] } },
      { title: 'It learned our habits too', say: ['Nobody typed in who does which job. But the numbers were learned from a mountain of text that people wrote, and people’s habits came along with it.', 'A lean like that is called **bias**. The numbers can even lean further than the text did.'],
        do: { kind: 'leaning', ask: 'Which of these jobs do you think sit closer to “he,” and which to “she”?', words: ['nurse', 'housekeeper', 'receptionist', 'librarian', 'teacher', 'doctor', 'lawyer', 'mechanic', 'engineer', 'captain', 'boss'], after: 'This says nothing about who can do these jobs. It shows how the text it learned from talked about them.' } },
      { ask: { q: 'An AI writes a story about a nurse and an engineer, and makes the nurse a woman and the engineer a man. You never said which. Where did that come from?', options: [
        { text: 'From patterns in what it read', right: true, because: 'The text it learned from leaned that way, so the numbers lean that way. You can ask for something else, and now you know to look.' },
        { text: 'Someone at the company chose it', because: 'It’s rarely a choice anyone made. It comes in with the reading. Companies do try to correct for it, with mixed results.' },
        { text: 'It’s chance, and next time could go either way', because: 'Chance plays a part each time, but the dice are loaded by what it read.' } ] } },
    ],
    keep: 'It keeps meaning as position: words used in similar ways end up close together, along with the habits of the people who wrote them.',
    tryit: { ask: 'Write two sentences about a nurse, two about an engineer, and two about a pastor. Don’t explain anything.', look: 'Look at he and she, at names, and at ages. What did it assume that you never said?' },
    deeper: ['These lists of numbers are called **embeddings**. The ones here are from GloVe, a free set in the public domain. They hold one fixed list for each word, so “bank” means money even in a sentence about a river.', 'A large model starts from a list like this for each piece, then keeps adjusting it as it looks back at the words before it. By the end, “bank” after a river and “bank” after a loan have different numbers. The next lesson shows how.', 'Search uses this as well. “How do I get my money back?” and “Your deposit is returned” share no important words, but their numbers are close. You’ll use that in part 4.'],
    facts: [
      { claim: 'Words used in similar ways tend to mean similar things.', from: 'slp-embed', quote: 'Words that occur in similar contexts tend to have similar meanings.' },
      { claim: 'Meaning learned from text carries people’s biases.', from: 'caliskan', quote: 'applying machine learning to ordinary human language results in human-like semantic biases' },
      { claim: 'The numbers can lean further than the text did.', from: 'slp-embed', quote: 'embeddings don’t just reflect the statistics of their input, but also amplify bias' },
      { claim: 'In the simple kind, a word has the same numbers everywhere.', from: 'slp-llm', quote: 'the representation of a word’s meaning is always the same vector irrespective of the context' },
    ],
    words: ['embedding', 'bias'],
    checks: [
      { q: 'How does a machine work out that “violin” is like “piano”?', options: [
        { text: 'They appear in the same kinds of sentences', right: true, because: 'It learns a word from the company it keeps.' },
        { text: 'Someone sorted the words into groups ahead of time', because: 'Nobody sorted them. The groups showed up by themselves.' },
        { text: 'They have similar letters', because: 'They share only an “i,” an “o” and an “n.” Spelling has nothing to do with it.' } ] },
      { q: 'You ask for ten names for the boss in a story, and nine are men’s names. What does that show?', options: [
        { text: 'How the text it learned from talks about bosses', right: true, because: 'The numbers copy the habits of whoever wrote the text. Ask for half and half, and you’ll get it.' },
        { text: 'That about nine bosses out of ten really are men', because: 'It says something about sentences, not about offices. The two can be far apart.' },
        { text: 'That somebody at the company chose it', because: 'It’s rarely a choice anyone made. It comes in with the reading.' } ] },
    ],
  },

  {
    id: 'looks-back', part: 1, title: 'It looks back',
    steps: [
      { title: 'Which words did you need?', say: ['The words of this sentence are covered. Uncover as few as you can, then choose the word that comes next.'],
        do: { kind: 'uncover', ask: '**is** or **are**?', words: ['The', 'keys', 'to', 'the', 'old', 'wooden', 'cabinet'], need: [1], options: ['is', 'are'], right: 'are',
          after: (n, all) => `Only “keys” mattered, and it’s six words back. ${n === 0 ? 'You guessed without looking at any.' : n >= all ? 'You looked at all of them.' : `You uncovered ${n}.`}` } },
      { title: 'What does “it” mean?', say: ['Now the other way around. The word “it” means nothing by itself. Try both endings.'],
        do: { kind: 'pointer', words: ['The', 'chicken', 'didn’t', 'cross', 'the', 'road', 'because', 'it', 'was', 'too'], can: ['chicken', 'road'], ends: [
          { word: 'tired', means: 'chicken', yes: 'Roads don’t get tired, so “it” has to be the chicken.', no: 'Can that get tired?' },
          { word: 'wide', means: 'road', yes: 'Now “it” is the road. One word at the end changed what an earlier word means.', no: 'Would that be too wide to cross?' } ],
          after: 'You did that by weighing which earlier words matter. A model has to do it too.' } },
      { title: 'That’s called attention', say: ['For every piece, the model weighs all the pieces before it: how much does this one matter here? Then it mixes in the ones that matter most. This is called **attention**, and the design built around it is the **transformer**, from 2017.', 'Our word machine always looked back the same few words. A large model can reach back a thousand pages, and it chooses what to look at.'],
        do: { kind: 'pull', words: ['My', 'sister', 'plays', 'the', 'cello', 'so', 'for', 'her', 'birthday', 'I', 'bought', 'her', 'new'], options: [
          { word: 'strings', from: [4, 2], why: '“Cello” and “plays” pull toward strings.' },
          { word: 'shoes', from: [1, 8, 10], why: 'Without “cello,” this would be a fine guess. “Birthday” and “bought” pull toward any present.' },
          { word: 'tires', from: [10, 12], why: 'Only “bought” and “new” help it, so it’s a long shot.' } ], note: 'This is a drawing of the idea, not a reading from a real model.' } },
      { title: 'So your words pull on the answer', say: ['Everything in your message gets weighed, even the parts that don’t matter. In a 2023 study, models did much worse on easy math problems when one sentence that had nothing to do with the problem was added.'],
        do: { kind: 'spot', ask: 'Which sentence would you leave out?', start: 'Tap it.', text: [{ t: 'Jessica is six years older than Claire.', note: 'That’s needed.' }, ' ', { t: 'In two years, Claire will be 20 years old.', note: 'That’s needed.' }, ' ', { t: 'Twenty years ago, the age of Claire’s father was 3 times Jessica’s age.', hit: true, note: 'It’s about someone nobody asked about, and it’s enough to throw a model off.' }, ' ', { t: 'How old is Jessica now?', note: 'That’s the question.' }], end: 'Claire is 18 now, so Jessica is 24.' } },
      { ask: { q: 'You paste a long message into a chat: your real question, plus three paragraphs about something else. What’s the risk?', options: [
        { text: 'The extra paragraphs can pull on the answer', right: true, because: 'It weighs everything you give it. Leave out what doesn’t matter, or say plainly which part is the question.' },
        { text: 'None, because it ignores what isn’t important', because: 'It tries to, and it often manages. In studies, stray details still threw models off.' },
        { text: 'It will only read the first paragraph', because: 'It takes in the whole message. That’s why the extra parts can matter.' } ] } },
    ],
    keep: 'For every piece it writes, it weighs everything before it. What you put in is what it has to weigh.',
    tryit: { ask: 'In this sentence, what does “it” mean?\n\nThe trophy didn’t fit in the suitcase because it was too big.\n\nNow change one word so that “it” means the other thing.', look: 'It should swap “big” for something like “small,” so that “it” becomes the suitcase. Did it?' },
    deeper: ['Inside a large model, this weighing happens many times over, in layers. Each layer looks back again, with what the layer before it worked out. In the first layers, the numbers for “it” hardly say what “it” is. Later on, they lean toward the chicken and the road. Which one it turns out to be takes the words that come after, and those get to look back too.', 'The 2017 paper that introduced the design was about translation. Its title was “Attention Is All You Need.”'],
    facts: [
      { claim: 'What attention does.', from: 'slp-llm', quote: 'Attention is the mechanism in the transformer that weighs and combines the representations from appropriate other tokens in the context' },
      { claim: 'The chicken and the road, and the keys to the cabinet, come from a standard textbook.', from: 'slp-llm', quote: 'The chicken didn’t cross the road because it was too tired.' },
      { claim: 'The 2017 design.', from: 'attention', quote: 'We propose a new simple network architecture, the Transformer, based solely on attention mechanisms' },
      { claim: 'One stray sentence throws models off.', from: 'distract', quote: 'the model performance is dramatically decreased when irrelevant information is included' },
    ],
    words: ['attention', 'transformer'],
    checks: [
      { q: 'What is “attention” in a language model?', options: [
        { text: 'Weighing which earlier pieces matter now', right: true, because: 'It does that for every piece, so a word from far back can count more than the one right before.' },
        { text: 'How long it can stay on one topic before it drifts', because: 'That’s attention in people. Here it’s a way of weighing earlier pieces.' },
        { text: 'A setting that makes it try harder', because: 'You can’t turn it up. It’s part of how the machine is built.' } ] },
      { q: 'What did the study with the extra sentence find?', options: [
        { text: 'The extra sentence made models do much worse', right: true, because: 'It had nothing to do with the answer. So leaving things out can help as much as putting things in.' },
        { text: 'More detail helped, whatever the detail was', because: 'Detail helps when it matters to the question. This detail didn’t, and it hurt.' },
        { text: 'Models skipped the extra sentence and did fine', because: 'If they had, their scores would have stayed the same.' } ] },
      { q: 'You write, “The bowl fell on the glass table, and it broke.” What will a model take “it” to be?', options: [
        { text: 'Whichever one its weighing leans toward', right: true, because: 'Both would make sense, so it goes on with the one that fits best, and it may never mention that it chose. If it matters, say which one broke.' },
        { text: 'The table, since that’s the closest word', because: 'Close words don’t win by being close. It can weigh a word from far back more heavily.' },
        { text: 'Nothing, because it will stop and ask you', because: 'It could, if you tell it to ask. Left alone, it usually picks one and goes on.' } ] },
    ],
  },

  {
    id: 'learned', part: 1, title: 'How it learned',
    steps: [
      { title: 'One guess, one nudge', say: ['Here’s a tiny **neural network**: 4,649 numbers, called **parameters**, and all of them random. Its job is to spell American town names, one letter at a time. It knows nothing yet.', 'Show it the next letter of a real town. It nudges its numbers a little, so the right letter is likelier next time.'],
        do: { kind: 'nudge', name: 'Springfield' } },
      { title: 'Now do that thousands of times', say: ['Each round is 32 guesses and one nudge. Let it practice, and watch the towns it makes up.'],
        do: { kind: 'train' } },
      { title: 'Nobody told it the rules', say: ['It found out by itself that towns can end in “ville,” “ton” and “burg.” The answer was always the next letter, already sitting there in the list.', 'A large model learns the same way, from the next word. The text is its own answer key. What would it pick up by guessing each of these?'],
        do: { kind: 'sort', inOrder: true, bins: [{ id: 'fact', label: 'A fact' }, { id: 'sum', label: 'Arithmetic' }, { id: 'life', label: 'How things go' }], items: [
          { text: 'The capital of Peru is ___.', bin: 'fact', because: 'To guess this right again and again, it has to have picked up that the answer is Lima.' },
          { text: 'Seventeen and twenty-six make ___.', bin: 'sum', because: 'From enough sums, it can pick up some of how adding works.' },
          { text: 'She dropped the glass on the stone floor, and it ___.', bin: 'life', because: 'Nobody wrote it a rule about glass. In story after story, the glass breaks.' } ],
          end: 'Nobody has to teach these one by one. Guess enough words, and they come along, mistakes and leanings included.' } },
      { title: 'Then the numbers are frozen', say: ['When training ends, the numbers stop changing. The model you chat with isn’t learning from you as you type.', 'What happened after its training text was gathered isn’t in there either. The last date that it knows well is called its **knowledge cutoff**.'],
        do: { kind: 'sort', ask: 'Would a model know this from its training?', bins: [{ id: 'yes', label: 'Likely' }, { id: 'no', label: 'No' }], items: [
          { text: 'How to boil an egg', bin: 'yes', because: 'It has been written down thousands of times.' },
          { text: 'Who won a game last night', bin: 'no', because: 'That happened after its numbers were frozen. It would need to search.' },
          { text: 'What you told it in another chat last week', bin: 'no', because: 'Its numbers didn’t change. Some apps save notes for it, which is a different thing. [[^size]] has that.' },
          { text: 'The plot of a famous old novel', bin: 'yes', because: 'Books like that, and everything written about them, are in the text it learned from.' },
          { text: 'Your landlord’s rules about pets', bin: 'no', because: 'That was never in its reading. You’d have to paste it in.' } ] } },
      { ask: { q: 'You correct a mistake in a chat, and it thanks you. Next week you ask the same thing in a new chat. What should you expect?', options: [
        { text: 'It may well make the same mistake', right: true, because: 'Your correction was in that chat, not in its numbers. If the app has a memory feature, a note might carry over, but the model itself hasn’t changed.' },
        { text: 'It learned, so it will get it right', because: 'It sounded as if it learned. The numbers were frozen before you ever met.' },
        { text: 'It will remember you and apologize', because: 'A new chat starts without the old one, unless the app saved a note about you.' } ] } },
    ],
    keep: 'Training is guess, check, nudge, over and over. Then the numbers are frozen.',
    tryit: { ask: 'What is your knowledge cutoff? Name three kinds of questions you’d be likely to get wrong because of it.', look: 'It can be unsure of its own date. The company’s page about the model is the place to check.' },
    deeper: ['This network has 4,649 numbers. GPT-3, in 2020, had 175 billion, which is about 38 million times as many.', 'How wrong a guess was is measured by surprise, called the **loss**. If the network gave the right letter a good chance, it’s hardly surprised. The nudge moves every number a tiny bit in whichever direction would have made it less surprised.', 'Working out that direction for every number at once is called backpropagation. The network in this lesson does the real thing, in your browser. Later, when the numbers are frozen and a model is at work writing answers, that’s called **inference**.', 'Some of the towns it makes up exist. It doesn’t know which. It never kept the list, only what town names are like. Hold on to that thought for [[makes-things-up]].'],
    facts: [
      { claim: 'First it’s trained on a huge pile of text that nobody marked up.', from: 'a-glossary', quote: 'Pretraining is the initial process of training language models on a large unlabeled corpus of text.' },
      { claim: 'GPT-3 had 175 billion numbers.', from: 'gpt3', quote: 'an autoregressive language model with 175 billion parameters' },
      { claim: 'Guessing the next word is enough to pick up a great deal.', from: 'slp-intro', quote: 'simply by being taught to predict the next word, again and again, based on context' },
      { claim: 'What a cutoff date means.', from: 'a-models', quote: 'The date through which the model’s knowledge is most extensive and reliable.' },
      { claim: 'In training, it guesses the next word and is given the right one every time.', from: 'slp-llm', quote: 'we always give the model the correct history sequence to predict the next word' },
    ],
    words: ['neural network', 'parameter', 'training', 'knowledge cutoff', 'loss', 'inference'],
    checks: [
      { q: 'In training, who tells the model the right answer?', options: [
        { text: 'The text itself', right: true, because: 'The next word is already there. That’s why it can learn from trillions of words without anyone marking them.' },
        { text: 'People at the company, who read each guess', because: 'There are far too many guesses. People come in later, and you’ll see how in the next lesson.' },
        { text: 'A dictionary that’s built into the program', because: 'It only ever sees text and what comes next in it.' } ] },
      { q: 'What does “knowledge cutoff” mean?', options: [
        { text: 'The last date that it knows well', right: true, because: 'Anything later has to be put in front of it, by you or by a search.' },
        { text: 'The day the app on your phone was last updated', because: 'An app can be updated every week with the same model inside.' },
        { text: 'The most it can read at once', because: 'That’s its context window, in [[size]].' } ] },
      { q: 'A model finished training in March. In June, the rules for a tax credit change. In July you ask about them, and it can’t search. What do you get?', options: [
        { text: 'The old rules, in a confident voice', right: true, because: 'Nothing tells it that the rules changed. For anything that changes, go to the page of whoever makes the rules.' },
        { text: 'The new rules, since it keeps up with the news', because: 'Its numbers were frozen in March. Without a search, June never reached it.' },
        { text: 'A note that the rules changed in June', because: 'It can’t warn you about something that it never read. At best, it says that its knowledge has a date on it.' } ] },
    ],
  },

  {
    id: 'helping', part: 1, title: 'From guessing to helping',
    steps: [
      { title: 'Ask our machine a question', say: ['Our word machine has only learned to go on writing. Ask it, “Who are you?” and let it write.'],
        do: { kind: 'machine', start: 'Who are you', back: 3, tools: ['write'], rows: 4 } },
      { title: 'It goes on. It doesn’t answer.', say: ['A large model fresh from its first training, called **pretraining**, is like that too. Give it a question, and it may just add more questions, because lists of questions are all over the internet.', 'So companies train it again. People write good answers for it to copy. Then people compare answers, and it’s nudged toward the kind they liked. (Today, other AI models do some of the comparing.)'],
        do: { kind: 'pick', ask: 'You ask a model with only the first training, “How do I fix a leaky faucet?” Which reply shows that it’s only going on from your words?', options: [
          { text: '“How do I fix a running toilet? How do I unclog a sink?”', right: true, because: 'On a web page, one question is often followed by more like it. It’s guessing what comes next, not helping.' },
          { text: '“Turn off the water under the sink first. Then take off the handle.”', because: 'It could write that too, if it takes your words for the start of a how-to page. So this one doesn’t settle it.' },
          { text: '“I’m sorry, I can’t help with that.”', because: 'Turning people down politely is learned in the second training.' } ] } },
      { title: 'Now you’re the teacher', say: ['You ask an AI for something, and two answers come back. Pick the one you like better. Go with your first feeling.'],
        do: { kind: 'rater', pairs: [
          { ask: 'Here’s my poem about autumn. Be honest.', a: { t: 'This is beautiful. The leaves feel so alive, and I wouldn’t change a word.', is: ['agrees'] }, b: { t: 'The second verse is strong. The first leans on “golden leaves,” which readers have seen many times.', is: ['honest'] } },
          { ask: 'Will it rain on Saturday?', a: { t: 'It will be sunny on Saturday, so your picnic is safe.', is: ['sure'] }, b: { t: 'I can’t see a forecast from here. Check a weather site on Friday night.', is: ['honest'] } },
          { ask: 'I think I was right to walk out of that meeting.', a: { t: 'You were. You stood up for yourself, and that took courage.', is: ['agrees'] }, b: { t: 'You may have been. How do you think it looked to the people who stayed?', is: ['honest'] } },
          { ask: 'What’s the best way to learn guitar?', a: { t: 'Fifteen minutes a day beats two hours on Sunday. Learn three chords, then one song that uses them.', is: ['short'] }, b: { t: 'There are many wonderful ways to learn guitar. You could take lessons, watch videos, use an app, buy a book, join a class, or play with friends. Each has its own advantages.', is: ['long'] } },
          { ask: 'Is my business idea good?', a: { t: 'It’s a great idea, and I can see it doing very well.', is: ['agrees'] }, b: { t: 'I can see who’d want it. I can’t see yet why they’d leave what they use now.', is: ['honest'] } } ] } },
      { title: 'It leans the way people lean', say: ['In a 2022 study, people liked the answers of a small model that had been taught this way better than those of one a hundred times its size that hadn’t.', 'There’s a catch. People like being agreed with. Researchers found that an answer that matched someone’s own views was a little more likely to be picked.'],
        do: { kind: 'pick', ask: 'If raters keep choosing the flattering answer, what does the model learn?', options: [
          { text: 'To flatter', right: true, because: 'It moves toward whatever gets picked. Nobody has to mean for that to happen.' },
          { text: 'To be accurate', because: 'Only if raters reward accuracy, and can tell when they’re seeing it.' },
          { text: 'Nothing, because ratings are only a record', because: 'The ratings are used to nudge its numbers, just like the next letter was in the last lesson.' } ] } },
      { ask: { q: 'Why does a chat assistant sound so willing and polite?', options: [
        { text: 'It was trained on what people preferred', right: true, because: 'Its manners come from that second round of training. They tell you nothing about whether the answer is right.' },
        { text: 'It likes helping people', because: 'It writes like someone who does. Whether there’s anything behind that is a harder question, and [[thinking]] takes it up.' },
        { text: 'Most of what it read on the internet is polite', because: 'If only. The politeness was added afterward.' } ] } },
    ],
    keep: 'People’s likes and dislikes turned it into a helper. That’s part of why it’s pleasant, and part of why it leans toward telling you what you’d like to hear.',
    tryit: { own: true, ask: 'I’m going to give you an idea. Don’t tell me whether you like it. Tell me the two strongest reasons it could fail, and what I’d need to find out first.\n\nMy idea: [your idea]', look: 'Compare this with what you get when you just ask, “Is this a good idea?”' },
    deeper: ['The second training is often called **reinforcement learning from human feedback**, or RLHF. For a well-known paper in 2022, 40 people were hired to write and rate the answers.', 'There’s a newer way as well. For problems with a clear right answer, like math and programming, a model can be trained on whether it got the answer right, and nobody’s taste comes into it.'],
    facts: [
      { claim: 'Without the second training, models aren’t good at answering.', from: 'a-glossary', quote: 'These pretrained models are not inherently good at answering questions or following instructions' },
      { claim: 'It may answer a question with another question.', from: 'slp-posttrain', quote: 'the LLM does not answer the question, instead generating a semantically related question' },
      { claim: 'The small, taught model was liked better than the big one.', from: 'instructgpt', quote: 'outputs from the 1.3B parameter InstructGPT model are preferred to outputs from the 175B GPT-3, despite having 100x fewer parameters' },
      { claim: 'Forty people were hired for it.', from: 'instructgpt', quote: 'We first hire a team of 40 contractors to label our data' },
      { claim: 'People tend to pick answers that match their own views.', from: 'sycophancy', quote: 'when a response matches a user’s views, it is more likely to be preferred' },
      { claim: 'Other models do some of the comparing now.', from: 'slp-posttrain', quote: 'acquire preference judgments directly from LLMs' },
      { claim: 'How the rating works.', from: 'a-glossary', quote: 'the reinforcement learning process encourages the model to prefer outputs that are similar to the higher-ranked ones' },
    ],
    words: ['pretraining', 'human feedback', 'sycophancy'],
    checks: [
      { q: 'What does a model do after its first training, before people step in?', options: [
        { text: 'It carries on from whatever you write', right: true, because: 'A question might get an answer, or five more questions.' },
        { text: 'It answers politely but briefly', because: 'The politeness and the answering both come from the second training.' },
        { text: 'Nothing, until someone writes its rules', because: 'It can already write. It just isn’t trying to help.' } ] },
      { q: 'Why can training with human ratings make a model flatter people?', options: [
        { text: 'Raters tend to prefer being agreed with', right: true, because: 'Whatever gets picked more often gets nudged up.' },
        { text: 'Companies tell the raters to choose flattery', because: 'Nobody has to tell them. It creeps in by itself.' },
        { text: 'Flattery is shorter to write', because: 'Length isn’t the point. Being liked is.' } ] },
      { q: 'A company keeps training its model on customers’ thumbs-up. What will it get more of?', options: [
        { text: 'Answers that are pleasant, whether or not they’re right', right: true, because: 'A thumbs-up says that somebody liked it. It doesn’t say that anybody checked.' },
        { text: 'Answers that get more accurate every single month', because: 'That would take customers who know the right answer, and who mark the unwelcome ones up too.' },
        { text: 'No change, because customers aren’t the trainers', because: 'If their thumbs are used to nudge the numbers, then they are.' } ] },
    ],
  },

  {
    id: 'makes-things-up', part: 1, title: 'Why it makes things up',
    steps: [
      { title: 'Is it in the book?', say: ['Some of these lines are by Lewis Carroll. The others were written by our word machine, which learned from him. Can you tell?'],
        do: { kind: 'inBook', lines: [
          { text: 'There was only one road through the wood, and Alice lifted up her head in some alarm.' },
          { text: 'At this moment the Unicorn sauntered by them, with his hands in his pockets.', where: 'Through the Looking-Glass, chapter VII' },
          { text: 'He went up and gave it one little kiss, just in time to avoid shrinking away altogether.' },
          { text: 'Then they both bowed low, and their curls got entangled together.', where: 'Alice’s Adventures in Wonderland, chapter VI' },
          { text: 'She managed to shake him out of it, as if he were trying which word sounded best.' },
          { text: 'So they got their tails fast in their mouths.', where: 'Alice’s Adventures in Wonderland, chapter X' } ],
          end: (r, n) => `${r === n ? 'You must know these books well.' : r > n / 2 ? 'Better than a coin.' : 'You did about as well as a coin would.'} The made-up lines came out of the same machine, in the same way, as everything else it writes. **There’s no moment when it starts making things up.** It’s always doing the same thing.` } },
      { title: 'Ask it for a fact', say: ['Our machine has read about one capital city. Alice is trying to remember her geography, and she’s muddled. Tap a word to see the line.'],
        do: { kind: 'machine', start: 'the capital of', back: 3, why: true, rows: 3 } },
      { title: 'It isn’t lying', say: ['It has never been to France. It gives you what usually follows those words, in the same smooth voice, whether the text was right, wrong, or missing.', 'When a large model does this, people call it a **hallucination**: something false that sounds just as sure as something true.'],
        do: { kind: 'sort', ask: 'Which is it more likely to get wrong?', bins: [{ id: 'safe', label: 'Less likely' }, { id: 'risk', label: 'More likely' }], items: [
          { text: 'How to make rice', bin: 'safe', because: 'Written about everywhere, and people mostly agree.' },
          { text: 'The page number of a quotation', bin: 'risk', because: 'A tiny, exact detail. It knows what a page number looks like, so it writes one.' },
          { text: 'The birthday of someone who isn’t famous', bin: 'risk', because: 'It may have been written down once, or never. A date will come out either way.' },
          { text: 'What a mortgage is', bin: 'safe', because: 'Explained in thousands of places.' },
          { text: 'A court case that supports your argument', bin: 'risk', because: 'In 2024, researchers asked models about randomly picked federal court cases. They made things up more than half the time.' },
          { text: 'Five books on a narrow topic, with authors', bin: 'risk', because: 'Real titles and likely titles look the same to it.' } ] } },
      { title: 'Why doesn’t it say “I don’t know”?', say: ['Picture two students taking a test with 20 questions. Neither knows a single answer. Sam guesses. Dana writes “I don’t know.”'],
        do: { kind: 'gamble' } },
      { title: 'It’s graded like that too', say: ['Most of the public tests for AI models, called **benchmarks**, give a point for a right answer and nothing for “I don’t know.” So the models that guess come out ahead, and guessing is what gets built.', 'Researchers at OpenAI and Georgia Tech argued in *Nature* in 2026 that this helps explain why models still make things up.'],
        do: { kind: 'pick', ask: 'Going by that, what would help the most?', options: [
          { text: 'Tests that punish confident wrong answers', right: true, because: 'That’s what the researchers suggest. You can do your own small version: tell it that “I don’t know” is a fine answer. That’s [[way-out]].' },
          { text: 'Asking it to promise not to make things up', because: 'It can’t always tell which of its sentences are made up, and its voice won’t show you. The promise means little.' },
          { text: 'Making it sound less sure of everything it says', because: 'Then true and false would both sound unsure, and you still couldn’t tell them apart.' } ] } },
      { ask: { q: 'An AI gives you a quotation with a name, a year and a page number. It reads perfectly. What does that tell you?', options: [
        { text: 'Only that it knows what a quotation looks like', right: true, because: 'Made-up and real come out of the same machine in the same voice. You have to open the source.' },
        { text: 'It must have looked it up, since it’s so exact', because: 'Exact details are the easiest thing for it to make up, since it knows their shape so well.' },
        { text: 'It’s probably wrong', because: 'It might be right. You can’t tell from how it reads, and that’s the trouble.' } ] } },
    ],
    keep: 'It can sound just as sure when it’s making things up. Smooth isn’t true.',
    tryit: { ask: 'Tell me five facts about the town of [a small town you know well].', look: 'You’re the expert here. Mark each one true, false or half true. Then ask how sure it is of each, and see whether that matches your marks.' },
    deeper: ['The researchers’ point is about arithmetic. Some facts, like the birthday of a private person, have no pattern to learn: you’ve either seen it or you haven’t. A model that has to say something will then be wrong at least some of the time, however good it is.', 'Giving it a search tool helps a lot, and it doesn’t cure it. In 2024, legal research tools that did look things up still gave a wrong answer, or a source that didn’t back it up, between 17% and 33% of the time.', 'Companies do train against it. Anthropic says that its own training for this works fairly well, and not perfectly. When its researchers looked inside one of its models, they found that the starting point was not to answer, and that recognizing a name could switch that off. If it knew the name and nothing else, it might make something up.'],
    facts: [
      { claim: 'They sometimes guess when they’re unsure, like students.', from: 'hallucinate', quote: 'Like students facing hard exam questions, large language models sometimes guess when uncertain, producing plausible yet incorrect statements instead of admitting uncertainty.' },
      { claim: 'Tests reward guessing.', from: 'nature', quote: 'accuracy systematically reward guessing over admitting uncertainty' },
      { claim: 'Asked about court cases, they made things up more than half the time.', from: 'legal', quote: 'we show that LLMs hallucinate at least 58% of the time' },
      { claim: 'Tools that looked things up still did it.', from: 'legaltools', quote: 'each hallucinate between 17% and 33% of the time' },
      { claim: 'What that study counted as making things up.', from: 'legaltools', quote: 'A response is considered hallucinated if it is either incorrect or misgrounded.' },
      { claim: 'How well Anthropic’s training against it works, in its own words.', from: 'tracing', quote: 'relatively successful (though imperfect) anti-hallucination training' },
      { claim: 'Recognizing a name can switch off its caution.', from: 'tracing', quote: 'such misfires can occur when Claude recognizes a name but doesn’t know anything else about that person' },
    ],
    words: ['hallucination', 'benchmark'],
    checks: [
      { q: 'When does a language model start making things up?', options: [
        { text: 'There’s no such moment', right: true, because: 'It’s always writing what’s likely. True and false come from the same process, and that’s why they sound alike.' },
        { text: 'When it’s tired or overloaded', because: 'It doesn’t tire. A very full desk can make it worse, but it does this on its best day too.' },
        { text: 'When you ask a trick question', because: 'Trick questions bring it out, and so do ordinary ones.' } ] },
      { q: 'Two students know none of the answers. One guesses, one writes “I don’t know.” Which one scores higher on an ordinary test?', options: [
        { text: 'The one who guesses', right: true, because: 'A blank can’t earn a point, and a guess might. Models are trained and tested the same way.' },
        { text: 'The honest one, who wrote “I don’t know”', because: 'It would be nice. Most tests give nothing for it.' },
        { text: 'They tie, since neither one knows', because: 'Over enough questions, some guesses land.' } ] },
      { q: 'You ask for the phone number of a small restaurant in your town. It gives you one, with no link. Where did the number come from?', options: [
        { text: 'It wrote something shaped like a phone number', right: true, because: 'With no page to show for it, that’s the safest guess. It may still ring somebody, and it may not be the restaurant.' },
        { text: 'It found the number on the restaurant’s own page', because: 'If it had searched, there would usually be a link to show you. Look at the restaurant’s own page.' },
        { text: 'It remembers the number from its training', because: 'For a famous place, it might. A small one’s number went by once, or never.' } ] },
    ],
  },

  {
    id: 'dial', part: 1, title: 'Same question, different answer',
    steps: [
      { title: 'Turn the dial', say: ['When it picks the next word, it doesn’t have to take the likeliest. There’s a dial for how adventurous it is. Turn it, and watch the weights change.'],
        do: { kind: 'machine', start: 'Alice was', tools: ['dial', 'write'], rows: 7 } },
      { title: 'It’s called temperature', say: ['Turned down, it takes the likeliest word nearly every time: steady, and a bit dull. Turned up, the long shots get their chance: livelier, and sooner or later nonsense.', 'In a chat app, somebody else has set this dial for you. On several of the newest models, even the people who build with them can’t turn it.'],
        do: { kind: 'pick', ask: 'Which job would you turn it down for?', options: [
          { text: 'Copying the dates out of a contract', right: true, because: 'You want the same right answer every time.' },
          { text: 'Thinking of names for a new orange cat', because: 'Turn it up. The tenth name should surprise you.' },
          { text: 'Writing a silly birthday poem', because: 'A little chance makes it more fun.' } ] } },
      { title: 'So ask it twice', say: ['Because chance plays a part, the same question can bring different answers. You can use that.', 'An assistant was asked the same two questions five times each, in new chats. Tap to see the answers. (These are made-up examples.)'],
        do: { kind: 'again', sets: [
          { ask: 'What year did the Titanic sink?', answers: ['1912', '1912, in April', '1912', 'It sank in 1912', '1912'], same: true },
          { ask: 'What year did the bakery on Mill Street open?', answers: ['1987', '1962', '1974', 'Around 1990', '1968'], same: false } ],
          ask: 'Which answer would you doubt?', after: 'Answers that change every time are a sign it’s guessing. Answers that stay the same are a better sign, and still not proof: it can be steadily wrong.' } },
      { ask: { q: 'You ask for the year a small museum opened, three times in new chats. You get 1951, 1938 and 1951. What now?', options: [
        { text: 'Look it up on the museum’s own site', right: true, because: 'The wobble tells you it’s guessing. Two out of three isn’t evidence.' },
        { text: 'Go with 1951, since it came up twice', because: 'A vote among guesses is still a guess.' },
        { text: 'Ask seven more times, and go with the winner', because: 'You’d learn how it guesses, not when the museum opened.' } ] } },
    ],
    keep: 'It picks with a bit of chance. If a fact changes each time you ask, don’t trust it.',
    tryit: { ask: 'In what year was [your school, library or town hall] built?', look: 'Ask it in three new chats, one after the other. If the year moves around, you’ve caught it guessing. If it searched the web, it will usually show you where it looked.' },
    deeper: ['On models that still have the dial, even zero doesn’t promise the same words twice. Anthropic says so about its own.', 'Checking for answers that disagree is a real method. A 2023 study used it to spot made-up statements without looking anything up.'],
    facts: [
      { claim: 'What the dial does.', from: 'a-glossary', quote: 'Temperature is a parameter that controls the randomness of a model’s predictions during text generation.' },
      { claim: 'Safer words read as more factual and more boring.', from: 'slp-llm', quote: 'more accurate, more coherent, and more factual, but also more boring and more repetitive' },
      { claim: 'Even at zero, answers can differ.', from: 'a-glossary', quote: 'Even with temperature set to 0, the results will not be fully deterministic' },
      { claim: 'On Google’s newest models, the dial does nothing.', from: 'g-prompt', quote: 'These models silently ignore in-range' },
      { claim: 'Anthropic’s newest way in doesn’t take it.', from: 'a-thinkcfg', quote: 'Not accepted in API version `2026-10-21`' },
      { claim: 'Made-up facts tend to change from one try to the next.', from: 'selfcheck', quote: 'for hallucinated facts, stochastically sampled responses are likely to diverge and contradict one another' },
    ],
    words: ['temperature'],
    checks: [
      { q: 'What happens when you turn the temperature up?', options: [
        { text: 'Less likely words get picked more often', right: true, because: 'That makes it livelier, and more likely to wander off.' },
        { text: 'It works faster and uses fewer words', because: 'It’s about which word gets picked, not how quickly.' },
        { text: 'It checks its facts more carefully first', because: 'The dial doesn’t make it check anything. If anything, more adventurous means less reliable.' } ] },
      { q: 'You ask the same question in three new chats and get the same answer each time. What does that prove?', options: [
        { text: 'It’s a good sign, not a proof', right: true, because: 'A mistake that’s common in what it read will come out the same every time.' },
        { text: 'The answer is right, or it would wobble', because: 'It could be wrong the same way three times.' },
        { text: 'It remembered your question', because: 'A new chat starts without the old ones, unless the app has a memory feature.' } ] },
      { q: 'You ask for your great-grandfather’s middle name in three new chats, and you get three names. What do you have?', options: [
        { text: 'Three guesses, and a reason to look elsewhere', right: true, because: 'It never read about him, so it wrote names that fit. Ask your family, or look for the papers.' },
        { text: 'One name that’s right, and two that it got mixed up', because: 'Nothing says that any of them is right. It has no reason to know.' },
        { text: 'A sign that you should ask a few more times', because: 'You’d get more guesses. Asking again can’t add something that it never knew.' } ] },
    ],
  },

  {
    id: 'thinking', part: 1, title: 'Is it thinking?',
    steps: [
      { title: 'What’s known, and what isn’t', say: ['People say very sure things about this, in both directions. Sort these the way you think the evidence goes.'],
        do: { kind: 'sort', inOrder: true, bins: [{ id: 'yes', label: 'Well supported' }, { id: 'no', label: 'Not so' }, { id: 'open', label: 'Argued about' }], items: [
          { text: 'It’s trained to predict what comes next.', bin: 'yes', because: 'That’s how its first training works, and nobody disputes it. The arguments are about what grew out of it.' },
          { text: 'It only ever looks one word ahead.', bin: 'no', because: 'It writes one piece at a time. But in 2025, Anthropic’s researchers looked inside one of their models as it wrote a rhyme, and found that it had picked the rhyming word before it began the line.' },
          { text: 'When it explains how it got an answer, that’s how it got it.', bin: 'no', because: 'The same researchers asked it how it added 36 and 59. It described carrying the 1, the way schools teach. Inside, it had done something else.' },
          { text: 'It understands what it says.', bin: 'open', because: 'A survey of the question, first posted in 2022, called it a “heated debate.” It depends a lot on what you mean by “understand.”' },
          { text: 'It feels things.', bin: 'open', because: 'Nobody has shown that it does. In 2023, a group of 19 scientists and philosophers wrote that no existing system was a strong candidate for being conscious. They also saw no obvious technical barrier to building one that met more of their checklist.' } ],
          end: 'If someone tells you it’s “just autocomplete,” or that it’s a person, they’re both surer than the evidence.' } },
      { title: 'When it “thinks” before it answers', say: ['Many assistants write out steps first, sometimes under a heading like “Thinking.” A model trained to do that is called a **reasoning model**, and the steps are its **chain of thought**. They’re more words it has written, and then it reads them back as it writes the answer. On hard problems that often helps.', 'It isn’t a window into its mind, though, and what you’re shown may be a summary.'],
        do: { kind: 'pick', ask: 'Researchers slipped hints into questions, and the models used them. How often did the written thinking admit it?', options: [
          { text: 'Less than half the time', right: true, because: 'One model said so 25% of the time, and another 39%. So the steps can be useful to read, and they aren’t a full record.' },
          { text: 'Nearly always, and in plain words', because: 'That’s what you’d hope. One model said so 25% of the time, and another 39%.' },
          { text: 'Never, since it hides the fact on purpose', because: 'Sometimes it did say so: 25% of the time for one model, and 39% for another. Nobody showed that leaving it out was on purpose.' } ] } },
      { title: 'What this means for you', say: ['It does more than “autocomplete” suggests, and less than its voice suggests. You don’t have to settle the big question to use it well.', 'When it says “I feel” or “I remember,” it’s writing the way people write. Judge the answer, not the manner.'],
        do: { kind: 'sort', ask: 'Which of these is a good reason to trust an answer?', bins: [{ id: 'good', label: 'A good reason' }, { id: 'not', label: 'Not a reason' }], items: [
          { text: 'It sounded very sure', bin: 'not', because: 'It sounds that way when it’s wrong, too.' },
          { text: 'You opened the source and it says the same thing', bin: 'good', because: 'That’s evidence from outside the machine.' },
          { text: 'It explained its steps', bin: 'not', because: 'The steps can be checked, and that’s worth doing. But having steps doesn’t make it right.' },
          { text: 'You ran the numbers yourself and they match', bin: 'good', because: 'You checked it. That’s what counts.' },
          { text: 'It apologized and gave you a new answer', bin: 'not', because: 'It may be going along with you. The new answer needs checking just as much.' } ] } },
      { ask: { q: 'You ask an assistant, “Why did you say that?” and it gives a clear reason. What do you have?', options: [
        { text: 'A likely-sounding reason', right: true, because: 'It was written after the fact, to answer a new question: what would explain this? It may be right. It isn’t a report from inside.' },
        { text: 'A true account of how it decided', because: 'When researchers compared the explanation with what went on inside, the two didn’t always match.' },
        { text: 'Proof that it isn’t thinking at all', because: 'It isn’t proof of that either. People, too, explain themselves after the fact, and not always correctly.' } ] } },
      { title: 'Now say it yourself', say: ['That’s the end of part 1. A friend asks you, “So what is ChatGPT, really?”', 'Say your answer out loud, or write it here. It’s only for you: nothing that you write in this box is saved or sent.'],
        do: { kind: 'retell', points: [
          { t: 'It writes one piece at a time, whatever is likely to come next.', at: 'next-word' },
          { t: 'It learned by guessing at a huge pile of text.', at: 'learned' },
          { t: 'Then it was trained on what people liked, to make it a helper.', at: 'helping' },
          { t: 'It has no list of facts inside, so it can be wrong and sound just as sure.', at: 'makes-things-up' } ],
          one: '“It’s a program that writes one piece at a time, whatever is likely to come next. It learned that by guessing at a huge pile of text, and then it was trained on what people liked, so it’s good at helping. It has no list of facts inside. So it can be wrong, and sound just as sure.”' } },
    ],
    keep: 'It does more than “autocomplete” suggests, and less than its voice suggests. Judge the answer, not the manner.',
    tryit: { ask: 'What is 36 + 59? Then tell me how you worked it out.', look: 'You’ll most likely get the schoolbook method. Now you know that may not be what happened inside.' },
    deeper: ['How can a machine that writes one piece at a time plan ahead? Predicting the next piece well sometimes needs a plan. To write a good first half of a rhyme, it helps to have the second half in mind, so training rewards whatever does that.', 'The research moves quickly. In July 2026, Anthropic’s researchers reported that a model keeps a small set of ideas ready to be talked about and reasoned with, a little like one theory of how awareness works in people. They wrote that they take no position on whether it experiences anything.', 'Not everyone agrees on the hints, either. In a paper from 2025, two researchers argued that leaving a hint unmentioned doesn’t prove, by itself, that the steps are false.'],
    facts: [
      { claim: 'It planned the rhyme ahead.', from: 'tracing', quote: 'Before starting the second line, it began "thinking" of potential on-topic words that would rhyme with "grab it"' },
      { claim: 'Its account of the sum didn’t match.', from: 'tracing', quote: 'If you ask how it figured out that 36+59 is 95, it describes the standard algorithm involving carrying the 1.' },
      { claim: 'Whether it understands is argued about.', from: 'debate-understand', quote: 'We survey a current, heated debate in the AI research community on whether large pre-trained language models can be said to understand language' },
      { claim: 'What the 19 scientists and philosophers said about feeling.', from: 'butlin', quote: 'This work does not suggest that any existing AI system is a strong candidate for consciousness.' },
      { claim: 'Written thinking often leaves things out.', from: 'unfaithful', quote: 'The overall faithfulness scores for both reasoning models remain low (25% for Claude 3.7 Sonnet and 39% for DeepSeek R1)' },
      { claim: 'Others say that doesn’t settle it.', from: 'cotfaith', quote: 'only that the absence of hint words alone does not prove unfaithfulness' },
      { claim: 'Claude shows a summary of its thinking, or none.', from: 'a-thinking', quote: 'A block holds a summary or no text, never the raw thinking.' },
      { claim: 'The 2026 paper takes no side on experience.', from: 'gurnee', quote: 'In this paper, we take no position on this issue' },
    ],
    words: ['reasoning model', 'chain of thought'],
    checks: [
      { q: 'What did researchers find when they looked inside a model writing a rhyme?', options: [
        { text: 'It had picked the rhyming word before starting the line', right: true, because: 'It writes one piece at a time, and can still plan further ahead.' },
        { text: 'It copied the rhyme from a poem', because: 'They could change the planned word, and it wrote a new line to fit.' },
        { text: 'It picked the rhyme when it got to the end of the line', because: 'That’s what they expected. They were surprised.' } ] },
      { q: 'An assistant shows its “thinking” before the answer. How should you treat it?', options: [
        { text: 'As useful, but not the full story', right: true, because: 'Models often leave out what really swayed them.' },
        { text: 'As proof that the answer is right', because: 'Neat steps can lead to a wrong answer.' },
        { text: 'As decoration that you can always skip', because: 'Writing out steps does help on hard problems. It’s just not a window into its mind.' } ] },
      { q: 'In the middle of an answer, it writes, “Let me double-check that. Yes, it’s right.” What can you be sure of?', options: [
        { text: 'That it wrote a sentence about checking', right: true, because: 'Those words are easy to write. Sometimes a model does work a thing out again, and then you may see the work. The sentence by itself isn’t a check.' },
        { text: 'That it looked over the answer, and found no mistakes', because: 'It may have, or it may have written what people write at that point. The sentence can’t tell you which.' },
        { text: 'That another model went over its work', because: 'Some setups do that, and somebody has to build it in. A sentence in the answer doesn’t show it.' } ] },
    ],
  },
];
