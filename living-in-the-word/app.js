// Living in the Word: shows one screen at a time. It writes 3 to 5 questions for a Bible
// passage with the AI helper (they stay only while the page is open), and keeps a
// daily reading plan (saved on this phone).
// Only the passage name is sent to the app's own small server (the AI helper, see
// AI-PLAN.md), and to sign in, the email address you type (see "Signing in" below). On the
// owner's page, the addresses and names he types go there too (see "The owner's page").
// See SPEC.md for the plan.


// ---------- General questions ----------
// Shown when the AI helper can't answer. The same order the AI follows (see server/worker.js):
// what it says, what it shows about God, our hearts, one response, prayer. Edit the wording here.
const GENERAL_QUESTIONS = [
  'What stands out to you in this passage?',
  'What does this passage show about God?',
  'How does it speak to what we love, trust or hope in?',
  'What is one way you will respond to it this week?',
  'What can we pray about together from this passage?',
];


// ---------- Example studies ----------
// For visitors without an invite (the AI helper is invite only): a few sets the app's own AI
// helper wrote earlier, to open from the start screen or the sign-in screen. Opening one never
// asks the AI and sends nothing anywhere (see "Example studies" further down).
// Each entry is a real set, copied here word for word from the app after the owner read it
// (he reviews everything before it's shared), with the day it was written. Never write one by
// hand: the screen says "shown as it wrote them."
// With no entries, the start screen's row and the sign-in screen's link stay hidden.
// To change one, replace its whole entry:
//   { passage: 'Psalm 23', written: '2026-12-14', note: 'The note for the leader.', questions: ['...', '...', '...'] },
const EXAMPLES = [
];


// ---------- What's being worked on (only while the page is open) ----------
let passage = '';        // the passage typed, like "John 4:1-26"
let questions = [];      // the questions on screen, with any edits
let leaderNote = '';     // the AI's commentary for the leader, if it wrote one
let questionsFor = '';   // the passage those questions belong to
let edited = false;      // true once the leader changes, removes or adds a question
let visited = [];        // screens visited, so Back can go to the one before

const screens = [...document.querySelectorAll('.screen')];


// ---------- Screens ----------

function show(id) {
  const now = screens.find((screen) => screen.classList.contains('active'));
  if (now && now.id !== id) visited.push(now.id);
  if (id === 'home') {
    updatePlanStatus();   // the start screen always shows where the plan is,
    updateAccount();      // and who's signed in
  }
  if (id === 'passage') updateGuestTip();   // "Demo version: no sign-in needed", only for a visitor
  screens.forEach((screen) => screen.classList.toggle('active', screen.id === id));
  window.scrollTo(0, 0);

  // Screens for typing put the cursor in the box; the others move to the heading
  const screen = document.getElementById(id);
  screen.querySelectorAll('.gentle-error').forEach((note) => { note.hidden = true; });
  const typing = ['passage', 'passcode', 'sign-in', 'sign-in-code', 'invite'].includes(id);
  const target = typing ? screen.querySelector('input') : screen.querySelector('h1, h2');
  if (target) target.focus({ preventScroll: true });

  // Once this tap's work is done (so changes to "visited" right after this count too),
  // keep the phone's back gesture in step. See "The back gesture" below.
  queueMicrotask(matchBackGesture);
}

function goBack() {
  const previous = visited.pop();
  if (!previous) return;
  show(previous);
  visited.pop();   // show() just added the screen we left; going Back shouldn't come back to it
}


// ---------- The back gesture ----------
// On Android, the back gesture (and the browser's own Back button) goes back through the
// page's history, and closes the app when there's nothing to go back to. This app changes
// screens without loading new pages, so it adds one history entry for each screen in
// "visited", and takes entries away when "visited" gets shorter (like "Back to the start").
// Then the back gesture works like the Back button, and closes the app only from the start
// screen. See STORE-PLAN.md, step 1.
// Entries are added only after a tap, never right after a back gesture: Chrome treats a page
// that adds entries by itself as a trap, and makes the gesture skip them.

window.history.scrollRestoration = 'manual';   // show() starts each screen at the top itself
let steps = 0;            // history entries this app has added; kept equal to visited.length
let catchingUp = false;   // true while the app takes its own entries away

function matchBackGesture() {
  if (catchingUp) return;   // wait until the last change has finished (see "popstate" below)
  while (steps < visited.length) {
    steps += 1;
    window.history.pushState({ step: steps }, '');
  }
  if (steps > visited.length) {
    catchingUp = true;
    window.history.go(visited.length - steps);
  }
}

// The browser moved through the history: the back gesture, the browser's Back or Forward
// button, or the app taking its own entries away
window.addEventListener('popstate', (event) => {
  const step = (event.state && event.state.step) || 0;
  steps = step;
  if (catchingUp) {
    catchingUp = false;
    matchBackGesture();   // in case the screens changed again meanwhile
  } else if (step < visited.length) {
    while (visited.length > step) goBack();   // back one screen (more, if they went further)
  } else if (step > visited.length) {
    // Forward: the app can't go forward again, so it stays where it is
    catchingUp = true;
    window.history.go(visited.length - step);
  }
});

// After the page reloads (or the phone reopens it), the app starts again at the start screen,
// but its old entries are still in the history. Go back past them, so that the back gesture
// still closes the app from the start screen.
const stepAtStart = (window.history.state && window.history.state.step) || 0;
if (stepAtStart > 0) {
  steps = stepAtStart;
  catchingUp = true;
  window.history.go(-stepAtStart);
  // If the browser didn't keep the old entries, nothing happens: start counting afresh
  setTimeout(() => {
    if (!catchingUp) return;
    catchingUp = false;
    steps = 0;
    window.history.replaceState({ step: 0 }, '');
    matchBackGesture();
  }, 1000);
}

// Fills every element matching the selector with the same words
function fill(selector, text) {
  document.querySelectorAll(selector).forEach((el) => { el.textContent = text; });
}


// ---------- The questions screen ----------

// Draws the list of questions, each in its own box you can type in
function showQuestions() {
  const list = document.querySelector('.question-list');
  list.textContent = '';

  questions.forEach((question, index) => {
    const item = document.createElement('li');

    const box = document.createElement('textarea');
    box.value = question;
    box.rows = 1;
    box.setAttribute('aria-label', 'Question ' + (index + 1));
    box.addEventListener('input', () => {
      questions[index] = box.value;
      edited = true;
      fitHeight(box);
      updateSaveButton();
    });
    item.append(box);

    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'quiet remove';
    remove.textContent = 'Remove';
    remove.setAttribute('aria-label', 'Remove question ' + (index + 1));
    remove.addEventListener('click', () => {
      questions.splice(index, 1);
      edited = true;
      showQuestions();
    });
    item.append(remove);

    list.append(item);
  });

  document.querySelector('.no-questions').hidden = questions.length > 0 || asking;
  list.querySelectorAll('textarea').forEach(fitHeight);

  // The AI's commentary for the leader, if it wrote one (a fold-out; see openLeaderNote)
  document.querySelector('.leader-note').hidden = !leaderNote;
  fill('.leader-note-text', leaderNote);
  updateSaveButton();
}

// Makes a question's box as tall as its words, so nothing hides inside it
function fitHeight(box) {
  box.style.height = 'auto';
  box.style.height = box.scrollHeight + 2 + 'px';   // + 2 for the thin top and bottom lines
}

// Turning the phone sideways changes the width, so the boxes measure again
window.addEventListener('resize', () => {
  document.querySelectorAll('.question-list textarea').forEach(fitHeight);
});

// The commentary for the leader starts open for each new set of questions (the owner's
// choice, October 28, 2026: it reads well enough to show right away). Tap it to close it.
function openLeaderNote() {
  document.querySelector('#questions .leader-note').open = true;
}

// The general questions, when the AI helper can't answer
function useGeneralQuestions() {
  questions = GENERAL_QUESTIONS.slice();
  leaderNote = '';
  edited = false;
  showQuestions();
}


// ---------- Which passage? ----------

document.querySelector('#passage form').addEventListener('submit', (event) => {
  event.preventDefault();
  const box = document.getElementById('passage-text');
  const text = tidyPassage(box.value.trim().replace(/\s+/g, ' '));
  if (!text) {
    document.querySelector('#passage .gentle-error').hidden = false;
    box.focus();
    return;
  }
  box.value = text;   // the box shows the full name too, like "Philippians 2"
  startStudy(text);
});

// A short or lowercase book name, written out the way Bibles print it (the owner asked,
// October 28, 2026, after "Phil 2" stayed "Phil 2"): "phil 2" becomes "Philippians 2",
// "1 cor 13" becomes "1 Corinthians 13", "Psalms 23" becomes "Psalm 23". The same rules
// as the server's passage check (looksLikePassage in server/worker.js); keep OTHER_NAMES
// the same in both. Anything it doesn't recognize, or more than one passage at once
// (like "John 3; Romans 5"), stays exactly as typed.
const OTHER_NAMES = {
  gn: 'genesis', lv: 'leviticus', nm: 'numbers', dt: 'deuteronomy',
  jgs: 'judges', jdg: 'judges', jdgs: 'judges', sm: 'samuel', kgs: 'kings', jb: 'job',
  pss: 'psalms', prv: 'proverbs', qoh: 'ecclesiastes', qoheleth: 'ecclesiastes',
  sg: 'songofsolomon', songofsongs: 'songofsolomon', cant: 'songofsolomon', canticles: 'songofsolomon',
  dn: 'daniel', jl: 'joel', hb: 'habakkuk', hg: 'haggai',
  mt: 'matthew', mk: 'mark', mrk: 'mark', lk: 'luke', jn: 'john', jhn: 'john',
  phil: 'philippians', phlm: 'philemon', phm: 'philemon', tm: 'timothy',
  jas: 'james', pt: 'peter', rv: 'revelation', revelations: 'revelation',
};
const NUMBER_WORDS = { first: '1', '1st': '1', i: '1', second: '2', '2nd': '2', ii: '2', third: '3', '3rd': '3', iii: '3' };

function tidyPassage(text) {
  const match = /^(?:(first|second|third|1st|2nd|3rd|i{1,3})\s+|([123])\s*)?([a-z][a-z.\s]*?)\.?\s*(\d[\d\s:,–—-]*)?$/i.exec(text);
  if (!match) return text;
  const [, numberWord, digit, nameWords, place] = match;
  const number = digit || NUMBER_WORDS[(numberWord || '').toLowerCase()] || '';
  const name = nameWords.toLowerCase().replace(/[^a-z]/g, '');
  const keys = BOOKS.map(([book]) => book.toLowerCase().replace(/[^a-z0-9]/g, ''));
  let index = keys.indexOf(number + name);
  if (index < 0 && OTHER_NAMES[name]) index = keys.indexOf(number + OTHER_NAMES[name]);
  if (index < 0 && name.length >= 2) {
    // The start of exactly one book's name, like "gen" or "1 cor" ("jo" could be five books)
    const starts = keys.filter((key) => key.startsWith(number + name));
    if (starts.length === 1) index = keys.indexOf(starts[0]);
  }
  if (index < 0) return text;
  const numbers = (place || '').trim();
  let book = BOOKS[index][0];
  // One psalm is "Psalm 23"; several are "Psalms 1–3"
  if (book === 'Psalms' && /^\d+(\s*:.*)?$/.test(numbers)) book = 'Psalm';
  return numbers ? book + ' ' + numbers : book;
}

// Opens the questions for a passage, typed in the box or chosen from the Bible
function startStudy(text) {
  setShareStatus('');

  // The passage already on screen (even typed as "john 15"): back to its questions as they are
  if (questionsFor && samePassage(text, questionsFor)) {
    show('questions');
    showQuestions();   // after the screen shows, so each box can measure its words
    // Ask the AI only if there are no questions yet and it isn't already writing them
    if (!questions.length && !(asking && samePassage(askingFor, passage))) writeQuestions();
    return;
  }

  // A saved passage opens its saved questions, without asking the AI
  const study = findStudy(text);
  if (study) {
    openStudy(study);
    return;
  }

  // A new passage starts fresh, with its questions at once if they were written ahead
  // (see "Next chapter ahead"). If the AI is still writing another passage's questions, that
  // answer is ignored, as when a saved study opens, so the ready set is used, not paid for
  // again (AUDIT.md, item 7)
  const ready = takeReadyAhead(text);
  if (ready && asking) stopAsking();
  showNotFound(false);
  passage = text;
  fill('.passage-name', passage);
  questions = ready ? ready.questions : [];
  leaderNote = ready ? ready.note : '';
  openLeaderNote();
  edited = false;
  questionsFor = passage;
  setStatus(ready ? CHECK_IT.study : '');
  document.querySelector('.test-cost').hidden = true;
  showPassageText('questions', passage);
  show('questions');
  showQuestions();
  if (ready) {
    showTestLine(null);
    prepareStudyAhead(passage);   // and the chapter after it
    return;
  }
  // Ask the AI, unless it's already writing for this same passage (Back, then the button again)
  if (!(asking && samePassage(askingFor, passage))) writeQuestions();
}

// Asks the AI helper for questions. A phone that isn't signed in and has no passcode asks
// too, as a visitor: the server gives each visitor a few free sets a day (see "Visitors
// without an invite"). Until December 13, 2026 it was sent to the sign-in screen instead.
function writeQuestions() {
  if (!SERVER_URL) {
    useGeneralQuestions();
    return;
  }
  requestSuggestions();
}


// ---------- Buttons ----------

const actions = {
  back: goBack,

  // The start screen's two buttons
  study() {
    show('passage');
  },
  reading() {
    if (readSaved().plan) showToday();
    else showSetup();
  },
  home: goHome,
  saved: showSavedList,

  // Saves this study's questions on this phone, or saves the changes to them
  save() {
    const ready = readyQuestions();
    if (!ready.length) {
      setShareStatus('Add a question first.');
      return;
    }
    const saved = readSaved();
    const others = (saved.studies || []).filter((study) => !samePassage(study.passage, passage));
    saved.studies = [{ passage, questions: ready, note: leaderNote, saved: today() }, ...others];
    if (!writeSaved(saved)) {
      setShareStatus(SAVE_BLOCKED);
      return;
    }
    edited = false;   // nothing unsaved now, so writing new questions won't lose anything
    setShareStatus('Saved on this phone. Find it under Saved studies on the start screen.');
    updateSaveButton();
  },

  // Takes this study off the saved list (its questions stay on screen until you leave)
  unsave() {
    if (!window.confirm('Remove ' + passage + ' from your saved studies?')) return;
    const saved = readSaved();
    saved.studies = (saved.studies || []).filter((study) => !samePassage(study.passage, passage));
    writeSaved(saved);
    setShareStatus('Removed from saved studies.');
    updateSaveButton();
  },

  // Adds an empty question at the end, with the cursor in it
  add() {
    questions.push('');
    edited = true;
    showQuestions();
    const boxes = document.querySelectorAll('.question-list textarea');
    boxes[boxes.length - 1].focus();
  },

  // Sends the study through the phone's share menu, for example to a KakaoTalk group chat
  async share() {
    setShareStatus('');
    const text = studyText();
    if (!text) return;
    try {
      await navigator.share({ text });
      setShareStatus('');
    } catch (error) {
      // Closing the share menu without choosing an app isn't a problem
      if (error.name !== 'AbortError') setShareStatus('Sharing didn’t work here. Try Copy instead.');
    }
  },

  // Copies the study, to paste anywhere
  async copy() {
    const text = studyText();
    if (!text) return;
    let copied = false;
    try {
      await navigator.clipboard.writeText(text);
      copied = true;
    } catch (error) {
      copied = copyTheOldWay(text);
    }
    const box = document.querySelector('.share-text');
    box.hidden = copied;
    if (copied) {
      setShareStatus('Copied. Paste it into your group chat.');
    } else {
      // Some apps' built-in browsers block copying: show the text to select by hand
      box.value = text;
      fitHeight(box);
      setShareStatus('Copying didn’t work here. Press and hold the text below to select it.');
    }
  },

  // "Write new questions": asks the AI helper again (asks first if the leader changed anything)
  suggest() {
    if (asking) return;
    if (edited && !window.confirm('Replace these questions with new ones? Your changes will be lost.')) return;
    writeQuestions();
  },
};

// ---------- Share and Copy ----------

// The study as plain text: the passage, then the numbered questions.
// The note for the leader is never included. Empty questions are left out.
function studyText() {
  const ready = questions.map((question) => question.trim()).filter(Boolean);
  if (!ready.length) {
    setShareStatus('Add a question first.');
    return '';
  }
  return passage + '\n\n' + ready.map((question, index) => (index + 1) + '. ' + question).join('\n\n');
}

function setShareStatus(text) {
  const status = document.querySelector('.share-status');
  status.textContent = text;
  status.hidden = !text;
  if (!text) document.querySelector('.share-text').hidden = true;
}

// For browsers without the newer copy feature
function copyTheOldWay(text) {
  const box = document.createElement('textarea');
  box.value = text;
  box.setAttribute('readonly', '');
  box.style.position = 'fixed';
  box.style.opacity = '0';
  document.body.append(box);
  box.select();
  let copied = false;
  try {
    copied = document.execCommand('copy');
  } catch (error) {
    copied = false;
  }
  box.remove();
  return copied;
}

// Phones that can't share (and most computers) get Copy only
if (!navigator.share) {
  document.querySelector('[data-action="share"]').hidden = true;
  document.querySelector('.share-pair').classList.add('single');
}



// ---------- The AI helper ----------

// The AI helper's address: the Cloudflare Worker (see AI-PLAN.md), set up October 26, 2026.
// Set it back to '' to turn the AI helper off in the app. If the address ever changes,
// change it in the Content-Security-Policy line in index.html too, or the browser blocks it.
const SERVER_URL = 'https://living-in-the-word.danyoonsignup.workers.dev/';

// The ESV text is on hold (the owner's choice, October 26, 2026; SPEC.md, "The Bible text"),
// so the app doesn't ask the server for it: the code stays, switched off. With it on, every
// study and reading sent one more request, and with a wrong or old passcode each open counted
// as two wrong tries (found in the audit, November 2, 2026: AUDIT.md, item 3). To turn the
// text on, set ESV_TEXT to true and save the ESV_API_KEY secret in Cloudflare.
const ESV_TEXT = false;

// The passcode, or the sign-in, is saved on this phone only, under the app's own name in the
// browser's storage. A phone that's signed in sends its session key (see "Signing in")
// instead of the passcode; signing in replaces the passcode on that phone.
const STORAGE_KEY = 'living-in-the-word';
let passcode = readSaved().passcode || '';
let session = readSaved().session || '';     // this phone's session key, once signed in
let signedInAs = readSaved().email || '';    // the email address it's signed in with
let owner = readSaved().owner;               // true if that's the owner's address (see "The owner's page")
let asking = false;   // true while waiting for the AI
let latestRequest = 0;   // counts requests, so only the newest one changes the screen
let askingFor = '';      // the passage the AI is writing for, while asking
let studyAhead = null;   // { passage, answer, taken } while the next chapter's questions are written ahead

// The test link (the address with ?test) shows what each answer cost, and how long it took
const testMode = new URLSearchParams(window.location.search).has('test');

// Fills in the test line under the questions. Added October 31, 2026 (the owner's choice: see
// how long the questions take before changing anything). `waited` is in seconds, from "Go deeper
// with AI" until the questions came; the server says how long the AI's part took (aiSeconds).
// With no answer (result null), the questions were written ahead and showed at once.
function showTestLine(result, waited, fromAhead) {
  if (!testMode) return;
  const line = document.querySelector('.test-cost');
  if (!result) {
    line.textContent = 'Written ahead, so no wait.';
  } else {
    const ai = typeof result.aiSeconds === 'number' ? result.aiSeconds.toFixed(1) : '';
    let wait = 'You waited ' + waited.toFixed(1) + ' seconds';
    if (ai && fromAhead) wait += '; it was already being written ahead (the AI took ' + ai + ' in all).';
    else if (ai) wait += '; the AI took ' + ai + ' of them.';
    else wait += '.';   // an older copy of the server, before aiSeconds
    const who = MODEL_NAMES[result.model] ? MODEL_NAMES[result.model] + '. ' : '';
    line.textContent = who + result.inputTokens.toLocaleString() + ' tokens in, ' +
      result.outputTokens.toLocaleString() + ' out. About ' +
      (result.cost * 100).toFixed(2) + ' cents. ' + wait;
  }
  line.hidden = false;
}

// For the test line: which AI wrote the questions (MODEL in server/worker.js; Opus 5.5 since
// November 2, 2026, the owner's choice)
const MODEL_NAMES = { 'claude-opus-5-5': 'Opus 5.5', 'claude-sonnet-5-5': 'Sonnet 5.5' };

// True if this phone asks the AI helper as someone invited: it's signed in, or it has the
// passcode. False for a visitor, who can still ask, a few times a day (see "Visitors without
// an invite"), but for whom nothing is asked without a tap: no questions written ahead, and
// no Bible text.
function canAsk() {
  return Boolean(session || passcode);
}

// Sends a message to the AI helper, with this phone's session key if it's signed in
// (in a header, never in the address), or else with the passcode. With neither, the
// message goes as it is, and the server counts it as a visitor's.
function askServer(message, signal) {
  const headers = { 'content-type': 'application/json' };
  if (session) headers.authorization = 'Bearer ' + session;
  else if (passcode) message = { ...message, passcode };
  return fetch(SERVER_URL, { method: 'POST', headers, body: JSON.stringify(message), signal });
}


// ---------- Visitors without an invite ----------
// The owner asked (December 13, 2026): "Make sure people can try it out without signing in",
// for people who open the app from his resume. A phone that isn't signed in and has no
// passcode can ask the AI helper for a few sets of questions a day. The server does the
// counting (GUEST_LIMIT_EACH for each visitor's internet connection and GUEST_LIMIT_ALL for
// all visitors together, in server/worker.js) and says how many are left with each answer
// (freeLeft). This phone never decides by itself that a visitor's sets are used up: it
// always asks, and the server's "guest-limit" answer costs nothing.

// How many free sets a visitor gets a day, for the app's words. Keep it the same as
// GUEST_LIMIT_EACH in server/worker.js (the saved checks compare the two).
const FREE_SETS = 2;
fill('.free-sets', String(FREE_SETS));

// What a visitor reads when today's free sets are used up (theirs, or all visitors')
const GUEST_FULL = 'Today’s free sets of questions are used up';

// The visitor's words on the questions screen ('questions') or the reading screen ('today').
// text: how many free sets are left, like "1 free set of questions left today." ('' hides it).
// withLinks: the ways to go on when the sets are used up, "Have an invite? Sign in" and, on
// the questions screen, "See example studies" if there are any. Never both at once: the line
// comes with an answer, the links with a refusal.
function setGuestNote(screenId, text, withLinks = false) {
  const screen = document.getElementById(screenId);
  const note = screen.querySelector('.guest-note');
  note.textContent = text;
  note.hidden = !text;
  screen.querySelector('.guest-links').hidden = !withLinks;
  const examples = screen.querySelector('[data-action="guest-examples"]');
  if (examples) examples.hidden = !EXAMPLES.length;
}

// The words for how many free sets are left today
function freeLeftWords(left) {
  if (left <= 0) return 'That was today’s last free set of questions. More tomorrow.';
  return left === 1 ? '1 free set of questions left today.' : left + ' free sets of questions left today.';
}

// After an answer that says how many free sets are left (only a visitor's does): the line
function showFreeLeft(screenId, result) {
  if (typeof result.freeLeft === 'number') setGuestNote(screenId, freeLeftWords(result.freeLeft));
}

// What tells a visitor this is the demo version, before anything is asked for: the start
// screen's note ("Demo version", a fold-out that lists what's limited; its words are in
// index.html) and the passage screen's line ("Demo version: no sign-in needed. You get 2 free
// sets of questions a day."). Neither shows to someone signed in or with the passcode.
function updateGuestTip() {
  const visitor = Boolean(SERVER_URL) && !canAsk();
  document.querySelector('.demo').hidden = !visitor;
  document.querySelector('.guest-tip').hidden = !visitor;
}

// What's saved on this phone, as one piece of JSON:
//   { version: 1, passcode: '...', session: '...', email: '...', owner: true, studies: [ ... ], plan: { ... },
//     ahead: { passage: 'Philippians 2', questions: [ ... ], note: '...' } }
//   (studies are described in "Saved studies", the plan in the reading plan part, ahead in "Next chapter ahead")
function readSaved() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && saved.version === 1) return tidySaved(saved);
  } catch (error) {
    // Nothing saved yet, or this browser won't let the app save
  }
  return { version: 1 };
}

// Keeps only what's in the shape the app expects, so a damaged entry (from a bug, or
// another page of the website) is skipped instead of stopping the app from working
function tidySaved(saved) {
  const clean = { version: 1 };
  const text = (value) => (typeof value === 'string' ? value : '');
  const onlyText = (list) => list.filter((item) => typeof item === 'string');
  if (typeof saved.passcode === 'string') clean.passcode = saved.passcode;
  if (typeof saved.session === 'string') clean.session = saved.session;
  if (typeof saved.email === 'string') clean.email = saved.email;
  if (typeof saved.owner === 'boolean') clean.owner = saved.owner;
  if (Array.isArray(saved.studies)) {
    clean.studies = saved.studies
      .filter((study) => study && typeof study.passage === 'string' && Array.isArray(study.questions))
      .map((study) => ({ passage: study.passage, questions: onlyText(study.questions), note: text(study.note), saved: text(study.saved) }));
  }
  const ahead = saved.ahead;
  if (ahead && typeof ahead.passage === 'string' && Array.isArray(ahead.questions)) {
    clean.ahead = { passage: ahead.passage, questions: onlyText(ahead.questions), note: text(ahead.note) };
  }
  const plan = saved.plan;
  if (plan && typeof plan.book === 'string' && typeof plan.start === 'string'
      && Number.isInteger(plan.perDay) && plan.perDay > 0 && Number.isInteger(plan.done) && plan.done >= 0) {
    clean.plan = { ...plan, questions: {} };
    Object.entries(plan.questions && typeof plan.questions === 'object' ? plan.questions : {}).forEach(([key, entry]) => {
      if (entry && Array.isArray(entry.questions)) {
        clean.plan.questions[key] = { questions: onlyText(entry.questions), note: text(entry.note) };
      }
    });
  }
  return clean;
}

// What Save and "Start the plan" say when this browser won't save
const SAVE_BLOCKED = 'This browser wouldn’t save it. In a private window, nothing can be kept.';

// Returns false if this browser won't save (a private window, for example)
function writeSaved(saved) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
    return true;
  } catch (error) {
    // This browser won't save; things are kept until the page closes
    return false;
  }
}

function savePasscode(code) {
  passcode = code;
  const saved = readSaved();
  if (code) saved.passcode = code;
  else delete saved.passcode;
  writeSaved(saved);
}

// The passcode screen: from "Have a passcode?" on the sign-in screen, or when a saved
// passcode stops working (wrong: true, then: what to do once a new one is typed)
function askPasscode(wrong, then) {
  if (then) rememberSignInFrom(then);
  document.getElementById('passcode-text').value = '';
  show('passcode');
  document.querySelector('#passcode .wrong-passcode').hidden = !wrong;
}

document.querySelector('#passcode form').addEventListener('submit', (event) => {
  event.preventDefault();
  const code = document.getElementById('passcode-text').value.trim();
  if (!code) {
    document.querySelector('#passcode .wrong-passcode').hidden = true;
    document.querySelector('#passcode .empty-passcode').hidden = false;
    return;
  }
  savePasscode(code);
  finishSignIn();   // back to where it was asked for, and on with what was asked
});

// The "check it" line, shown with the AI's words. Anthropic's Commercial Terms (section D.3)
// say the people using the app must be told to check the AI's facts, and its Usage Policy
// asks chatbots and AI agents to say that people are dealing with AI. The owner's choice,
// October 29, 2026.
// ("Guidelines by a pastor" was left out: it could sound like a pastor checked each set.)
const CHECK_IT = {
  study: 'Written by AI, which can make mistakes. Check what it says against your Bible, and change anything before you use it.',
  reading: 'Written by AI, which can make mistakes. Check what it says against your Bible.',
};

// Also clears the visitor's line and links: they belong to the answer before
function setStatus(text) {
  const status = document.querySelector('.suggest-status');
  status.textContent = text;
  status.hidden = !text;
  setGuestNote('questions', '');
}

// Kind words for each problem the AI helper can report
const PROBLEMS = {
  'limit-reached': 'This month’s AI limit is reached, so these are general questions.',
  'daily-limit': 'Today’s AI limit is reached, so these are general questions. It starts again tomorrow.',
  'too-many-tries': 'Too many wrong passcodes were tried from this internet connection today, so these are general questions. Try again tomorrow.',
  'not-set-up': 'The AI helper isn’t fully set up yet, so these are general questions.',
  'too-long': 'This passage was too long for the AI to answer, so these are general questions. Try a shorter passage.',
  declined: 'The AI couldn’t write questions for this one, so these are general questions.',
  // Anthropic was busy for a moment (a rate limit or overloaded): not this month's limit
  busy: 'The AI is busy right now, so these are general questions. Try again in a minute.',
  offline: 'Couldn’t reach the AI helper, so these are general questions. Check your connection and try again.',
  other: 'The AI helper couldn’t answer just now, so these are general questions. Try again in a moment.',
};

// While the AI writes, the screen shows five quiet placeholder lines instead of the
// questions, so it never looks blank (style.css, "writing")
function showWriting(screenId, on) {
  document.getElementById(screenId).classList.toggle('writing', on);
}

// A passage that isn't recognized shows only the message and "Change the passage"
// (style.css, "not-found")
function showNotFound(on) {
  document.getElementById('questions').classList.toggle('not-found', on);
}

async function requestSuggestions() {
  showNotFound(false);
  asking = true;
  askingFor = passage;
  const thisRequest = ++latestRequest;
  const button = document.querySelector('[data-action="suggest"]');
  button.disabled = true;
  button.textContent = 'Writing questions…';
  setStatus('Writing questions for ' + passage + '. This can take up to a minute.');
  document.querySelector('.test-cost').hidden = true;
  showWriting('questions', true);
  showQuestions();

  // Remember what was asked, in case the leader moves on while waiting
  const forPassage = passage;
  const asVisitor = !canAsk();   // not signed in and no passcode: one of the day's free sets

  let result = null;
  let fromAhead = false;
  const started = Date.now();   // for the test line: how long the wait was
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), 120000);   // give up after 2 minutes
  try {
    if (studyAhead && samePassage(studyAhead.passage, forPassage)) {
      // Already being written ahead (after the chapter before it): wait for that answer
      studyAhead.taken = true;
      fromAhead = true;
      result = await studyAhead.answer;
    } else {
      const response = await askServer({ passage: forPassage, method: 'study' }, stop.signal);
      result = await response.json();
    }
  } catch (error) {
    result = { error: 'offline' };
  }
  clearTimeout(timer);
  const waited = (Date.now() - started) / 1000;

  // A newer request started while waiting (a new passage was typed): it changes the screen instead
  if (thisRequest !== latestRequest) return;

  asking = false;
  button.disabled = false;
  button.textContent = 'Write new questions';
  showWriting('questions', false);

  // The leader typed a new passage while waiting: these questions don't belong anymore
  if (questionsFor !== forPassage) {
    setStatus('');
    return;
  }

  if (result.error === 'wrong-passcode') {
    setStatus('');
    if (!questions.length) useGeneralQuestions();
    if (asVisitor) {
      // No passcode was sent, so this is an older copy of the server, from before visitors'
      // free sets (the app and the server update a minute or two apart): sign in, as before
      startSignIn(requestSuggestions);
      return;
    }
    savePasscode('');
    askPasscode(true, requestSuggestions);
    return;
  }
  // A visitor's free sets for today are used up (their own, or all visitors' together): the
  // general questions, or the ones already on screen, with the ways to go on
  if (result.error === 'guest-limit') {
    const kept = questions.length > 0;
    if (kept) showQuestions();
    else useGeneralQuestions();
    setStatus(GUEST_FULL + (kept ? ', so these questions stay as they are.' : ', so these are general questions.') + ' More tomorrow.');
    setGuestNote('questions', '', true);
    return;
  }
  // This phone's sign-in ran out (after about 90 days) or was turned off: sign in again
  if (result.error === 'signed-out') {
    forgetSignIn();
    setStatus('');
    if (!questions.length) useGeneralQuestions();
    startSignIn(requestSuggestions, true);
    return;
  }
  if (!result.error && !result.knownPassage) {
    setStatus('The AI didn’t recognize that passage. Go back and check it, like “John 4:1-26.”');
    showQuestions();
    showNotFound(true);
    return;
  }
  if (result.error || !Array.isArray(result.questions) || !result.questions.length) {
    // Keep questions already on screen; otherwise show the general ones
    if (!questions.length) useGeneralQuestions();
    else showQuestions();
    setStatus(PROBLEMS[result.error] || PROBLEMS.other);
    showFreeLeft('questions', result);   // a visitor's set is counted even when the AI couldn't answer
    return;
  }

  questions = result.questions;
  leaderNote = result.leaderNote || '';
  openLeaderNote();
  edited = false;
  setStatus(CHECK_IT.study);
  showFreeLeft('questions', result);
  showQuestions();

  showTestLine(result, waited, fromAhead);
  prepareStudyAhead(forPassage);   // then the next chapter's, quietly
}


// ---------- Next chapter ahead ----------
// For a group that goes through a book chapter by chapter (the owner's choice, October 31,
// 2026): once the AI's questions for a whole chapter show, it quietly writes the next
// chapter's and keeps them on this phone, so that chapter opens at once. Only one set is
// kept, and it's used once. Not after some verses (like John 4:1-26): the next passage
// can't be guessed. Each set counts toward the daily limits like any other.

// The chapter after a whole chapter, like "Philippians 2" after "Philippians 1" or "Psalm 24"
// after "Psalm 23"; '' for anything else (some verses, several chapters, a book's last chapter)
function nextChapter(text) {
  const match = /^(.+) (\d+)$/.exec(text);
  if (!match) return '';
  const book = BOOKS.find(([name]) => name === (match[1] === 'Psalm' ? 'Psalms' : match[1]));
  const chapter = Number(match[2]);
  return book && chapter < book[1] ? match[1] + ' ' + (chapter + 1) : '';
}

// The questions written ahead for this passage, if there are any (they're used once)
function takeReadyAhead(text) {
  const saved = readSaved();
  const ready = saved.ahead;
  if (!ready || !samePassage(ready.passage, text) || !ready.questions.length) return null;
  delete saved.ahead;
  writeSaved(saved);
  return ready;
}

function prepareStudyAhead(fromPassage) {
  const next = nextChapter(fromPassage);
  if (!next || !SERVER_URL || !canAsk() || studyAhead || findStudy(next)) return;
  const kept = readSaved().ahead;
  if (kept && samePassage(kept.passage, next)) return;   // already ready
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), 120000);   // give up after 2 minutes
  const answer = askServer({ passage: next, method: 'study' }, stop.signal)
    .then((response) => response.json())
    .catch(() => ({ error: 'offline' }));
  const mine = { passage: next, answer, taken: false };
  studyAhead = mine;
  answer.then((result) => {
    clearTimeout(timer);
    studyAhead = null;
    // Opened while it was written (it's on screen already), or it didn't work: nothing to keep
    if (mine.taken || result.error || !result.knownPassage || !Array.isArray(result.questions) || !result.questions.length) return;
    const saved = readSaved();
    saved.ahead = { passage: next, questions: result.questions, note: result.leaderNote || '' };
    writeSaved(saved);
  });
}



// ---------- Signing in ----------
// Sign-up step S3 (see SIGNUP-PLAN.md): type your email address, get a 6-digit code by
// email, and type it here. Only the owner and the people he invites can sign in. The server
// checks, and answers the same way for any address, so nobody can find out who's invited.
// A phone that's signed in has its own daily limit and stays signed in for about 90 days.
// While sign-ups are being built, a phone can still use the passcode instead.

let signInFrom = null;        // the screen (and its Back list) to return to after signing in
let afterSignIn = () => {};   // then what to do, like writing the questions that were asked for
let codeSentTo = '';          // the address the code was sent to

// Kind words for each problem with signing in
const SIGN_IN_PROBLEMS = {
  'bad-email': 'That doesn’t look like an email address. Check it and try again.',
  'too-many-codes': 'Too many codes were asked for today. Try again tomorrow.',
  'not-set-up': 'Signing in by email isn’t set up yet.',
  'email-failed': 'The email couldn’t be sent just now. Try again in a minute.',
  'code-expired': 'That code has run out. Tap “Send a new code” to get another.',
  'too-many-tries': 'Too many wrong codes were tried from this internet connection today. Try again tomorrow.',
  // An older copy of the server (before sign-ins) answers this to everything about signing in
  'wrong-passcode': 'Signing in by email isn’t set up yet.',
  offline: 'Couldn’t reach the AI helper. Check your connection and try again.',
  other: 'Something went wrong. Try again in a moment.',
};

// Remembers where signing in was asked for, so it can come back there
function rememberSignInFrom(then) {
  const now = screens.find((screen) => screen.classList.contains('active'));
  signInFrom = { screen: now ? now.id : 'home', visited: visited.slice() };
  afterSignIn = then;
}

// Opens the sign-in screen. again: true when this phone's sign-in ran out
function startSignIn(then, again = false) {
  rememberSignInFrom(then);
  document.getElementById('sign-in-email').value = codeSentTo || signedInAs;
  show('sign-in');
  if (again) signInMessage('sign-in', 'You’ve been signed out. Sign in again to keep using the AI helper.');
}

// A gentle message on a sign-in screen ('' hides it)
function signInMessage(screenId, text) {
  const note = document.querySelector('#' + screenId + ' .sign-in-message');
  note.textContent = text;
  note.hidden = !text;
}

// Back to the screen where signing in was asked for, then on with what was asked
function finishSignIn() {
  const from = signInFrom || { screen: 'home', visited: [] };
  const then = afterSignIn;
  signInFrom = null;
  afterSignIn = () => {};
  setGuestNote('questions', '');   // no longer a visitor
  setGuestNote('today', '');
  show(from.screen);
  visited = from.visited;
  then();
  retryPassageText();   // the passage text waits for signing in too
}

// Keeps the sign-in on this phone. It replaces the passcode, which this phone no longer needs.
// isOwner: true or false from the server (an older server doesn't say)
function keepSignIn(key, email, isOwner) {
  session = key;
  signedInAs = email;
  owner = typeof isOwner === 'boolean' ? isOwner : undefined;
  passcode = '';
  const saved = readSaved();
  delete saved.passcode;
  saved.session = key;
  saved.email = email;
  if (owner === undefined) delete saved.owner;
  else saved.owner = owner;
  writeSaved(saved);
}

// Forgets the sign-in on this phone. Saved studies and the reading plan stay.
function forgetSignIn() {
  if (!codeSentTo) codeSentTo = signedInAs;   // to fill in the address next time
  session = '';
  signedInAs = '';
  owner = undefined;
  const saved = readSaved();
  delete saved.session;
  delete saved.email;
  delete saved.owner;
  writeSaved(saved);
}

// The start screen's last line: who's signed in on this phone, with Sign out (and "Invite
// people" for the owner), or Sign in. message replaces it for now, like "Signed out."
function updateAccount(message = '') {
  const status = document.querySelector('.account-status');
  // A visitor reads "No sign-in needed" in the demo note at the top of the screen, not here
  status.textContent = message || (session ? 'Signed in as ' + signedInAs + '.' : '');
  status.hidden = !status.textContent;
  document.querySelector('[data-action="sign-in"]').hidden = Boolean(session) || !SERVER_URL;
  document.querySelector('[data-action="people"]').hidden = !mayOpenPeople();
  document.querySelector('[data-action="sign-out"]').hidden = !session;
  updateExamples();   // "See an example" shows only for a visitor
  updateGuestTip();   // and so does the demo note
}

// Sends a sign-in message to the server (never with the session key or the passcode)
async function signInRequest(message) {
  try {
    const response = await fetch(SERVER_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(message),
    });
    return await response.json();
  } catch (error) {
    return { error: 'offline' };
  }
}

// Asks the server to email a code. Returns true if it's on its way.
async function sendCode(email, screenId, button) {
  const words = button.textContent;
  button.disabled = true;
  button.textContent = 'Sending…';
  const result = await signInRequest({ action: 'send-code', email });
  button.disabled = false;
  button.textContent = words;
  if (!result.sent) {
    // On the test link, the email service's own reason too, like an address that isn't verified yet
    const detail = testMode && result.detail ? ' (Resend: ' + result.detail + ')' : '';
    signInMessage(screenId, (SIGN_IN_PROBLEMS[result.error] || SIGN_IN_PROBLEMS.other) + detail);
    return false;
  }
  codeSentTo = email;
  fill('.code-sent-to', email);
  return true;
}

// The first sign-in screen: the email address
document.querySelector('#sign-in form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const email = document.getElementById('sign-in-email').value.trim();
  if (!email) {
    signInMessage('sign-in', 'Type your email address first.');
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    signInMessage('sign-in', SIGN_IN_PROBLEMS['bad-email']);
    return;
  }
  signInMessage('sign-in', '');
  const sent = await sendCode(email, 'sign-in', document.querySelector('#sign-in [type="submit"]'));
  // (only if the person is still on this screen, and didn't go Back while it was sending)
  if (sent && document.getElementById('sign-in').classList.contains('active')) {
    document.getElementById('sign-in-code-text').value = '';
    show('sign-in-code');
  }
});

// The second sign-in screen: the code from the email
document.querySelector('#sign-in-code form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const code = document.getElementById('sign-in-code-text').value.replace(/\D/g, '');
  if (code.length !== 6) {
    signInMessage('sign-in-code', 'Type the 6-digit code from the email.');
    return;
  }
  signInMessage('sign-in-code', '');
  const button = document.querySelector('#sign-in-code [type="submit"]');
  button.disabled = true;
  button.textContent = 'Signing in…';
  const result = await signInRequest({ action: 'check-code', email: codeSentTo, code });
  button.disabled = false;
  button.textContent = 'Sign in';
  if (result.session) {
    keepSignIn(result.session, result.email || codeSentTo, result.owner);
    finishSignIn();
    return;
  }
  if (result.error === 'wrong-code') {
    signInMessage('sign-in-code', result.triesLeft > 0
      ? 'That code didn’t work. Check it and try again.'
      : 'That code didn’t work, and it can’t be tried again. Tap “Send a new code” to get another.');
    return;
  }
  signInMessage('sign-in-code', SIGN_IN_PROBLEMS[result.error] || SIGN_IN_PROBLEMS.other);
});

Object.assign(actions, {
  // "Sign in" on the start screen
  'sign-in'() {
    startSignIn(() => {});
  },

  // "Sign out" on the start screen: this phone forgets its key, and the server stops accepting it
  async 'sign-out'() {
    const key = session;
    forgetSignIn();
    updateAccount('Signed out. Your saved studies and reading plan are still on this phone.');
    try {
      await fetch(SERVER_URL, {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: 'Bearer ' + key },
        body: JSON.stringify({ action: 'sign-out' }),
      });
    } catch (error) {
      // Without reception the server isn't told, but the phone has forgotten the key,
      // and the server stops accepting it after 90 days anyway
    }
  },

  // "Have a passcode? Use it instead" (until sign-ups are finished, in step S6)
  'use-passcode'() {
    askPasscode(false);
  },

  // "Send a new code" (the earlier code stops working)
  async 'new-code'() {
    signInMessage('sign-in-code', '');
    if (await sendCode(codeSentTo, 'sign-in-code', document.querySelector('[data-action="new-code"]'))) {
      document.getElementById('sign-in-code-text').value = '';
      signInMessage('sign-in-code', 'A new code is on its way. The earlier one no longer works.');
    }
  },
});

updateAccount();


// ---------- The owner's page (sign-up step S4) ----------
// Only the owner sees "Invite people" on the start screen, under "Signed in as ...". It opens
// the list of the people he invited, with how many sets of questions each used today, and
// "Turn off" for each. "Invite someone" adds a person, who can sign in with that address right
// away. The app doesn't email them: "Send the app's link" opens the phone's share menu, to send
// it in a message. The server checks that it's the owner on every request (see "The owner's
// page" in server/worker.js). Nothing about a person is sent to the AI.

// Kind words for each problem on the owner's page
const PEOPLE_PROBLEMS = {
  'bad-email': 'That doesn’t look like an email address. Check it and try again.',
  'is-owner': 'That’s your own address. You can always sign in.',
  'not-owner': 'Only the app’s owner can open this page.',
  offline: 'Couldn’t reach the server. Check your connection and try again.',
  other: 'Something went wrong. Try again in a moment.',
};

// What the invite email's problems mean, for the message after inviting
const INVITE_EMAIL_PROBLEMS = {
  'too-many-emails': 'today’s email limit is reached',
  'not-set-up': 'email isn’t set up',
  'email-failed': 'the email couldn’t be sent',
};

// The message after inviting: whether the invite email went (an older server sends none)
function invitedWords(result, who) {
  if (result.emailed) return 'Invited ' + who + ', and emailed them the app’s link and how to sign in.';
  if (!result.problem) return 'Invited ' + who + '. They can sign in now.';
  // On the test link, the email service's own reason too
  const detail = testMode && result.detail ? ' (Resend: ' + result.detail + ')' : '';
  return 'Invited ' + who + ', but ' + (INVITE_EMAIL_PROBLEMS[result.problem] || INVITE_EMAIL_PROBLEMS['email-failed']) +
    detail + '. Tap “Send the app’s link” to send it yourself.';
}

// The server says whether someone is the owner when they sign in. A phone signed in before
// this page existed (October 2026) doesn't know yet. Only the owner could sign in then, so it
// shows "Invite people", and the server checks anyway.
function mayOpenPeople() {
  return Boolean(session) && owner !== false;
}

// Remembers what the server said: this phone is signed in as the owner, or not
function keepOwner(isOwner) {
  owner = isOwner;
  const saved = readSaved();
  saved.owner = isOwner;
  writeSaved(saved);
  updateAccount();
}

// A message on the list screen, like "Invited Sarah." ('' hides it)
function setPeopleStatus(text) {
  const status = document.querySelector('.people-status');
  status.textContent = text;
  status.hidden = !text;
}

// A gentle message on the invite screen ('' hides it)
function inviteMessage(text) {
  const note = document.querySelector('#invite .gentle-error');
  note.textContent = text;
  note.hidden = !text;
}

// Sends a message for the owner's page, with this phone's session key
async function askPeople(message) {
  try {
    const response = await askServer(message);
    return await response.json();
  } catch (error) {
    return { error: 'offline' };
  }
}

// Answers any request on this page can get. Returns true if signing in again is needed
// (then: what to do after that).
function peopleProblem(result, then) {
  if (result.error === 'signed-out') {
    forgetSignIn();
    startSignIn(then, true);
    return true;
  }
  if (result.error === 'not-owner') keepOwner(false);   // hides "Invite people"
  return false;
}

// The list: one row for each person, with today's use, and Turn off (or Turn on)
function showPeople(result) {
  const list = document.querySelector('.people-list');
  list.textContent = '';
  result.people.forEach((person) => {
    const who = person.name || person.email;
    const item = document.createElement('li');
    item.classList.toggle('is-off', !person.on);
    const name = document.createElement('span');
    name.className = 'person-name';
    name.textContent = who;
    item.append(name);
    if (person.name) {
      const email = document.createElement('span');
      email.className = 'person-text';
      email.textContent = person.email;
      item.append(email);
    }
    const use = document.createElement('span');
    use.className = 'person-text';
    use.textContent = person.on ? 'Used ' + person.today + ' of ' + result.each + ' today' : 'Turned off';
    item.append(use);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'quiet';
    button.textContent = person.on ? 'Turn off' : 'Turn on';
    button.setAttribute('aria-label', button.textContent + ' ' + who);
    button.addEventListener('click', () => turnPerson(person, button));
    item.append(button);
    list.append(item);
  });
  document.querySelector('.no-people').hidden = result.people.length > 0;
  // "Daily AI limits": the words are in index.html; the numbers come from the server
  fill('.limit-each', String(result.each));
  fill('.limit-all', String(result.all));
  fill('.used-you', String(result.you));
  fill('.used-all', String(result.everyone));
  // Visitors without an invite (an older copy of the server doesn't say)
  const knows = typeof result.guests === 'number';
  document.querySelector('.guest-use').hidden = !knows;
  if (knows) {
    fill('.guest-each', String(result.guestEach));
    fill('.guest-all', String(result.guestAll));
    fill('.guest-used', String(result.guests));
  }
  document.querySelector('.people-limits').hidden = false;
}

// Asks the server for the list
async function loadPeople() {
  setPeopleStatus('Loading…');
  const result = await askPeople({ action: 'people' });
  if (!document.getElementById('people').classList.contains('active')) return;   // they've left this screen
  if (peopleProblem(result, loadPeople)) return;
  if (!Array.isArray(result.people)) {
    setPeopleStatus(PEOPLE_PROBLEMS[result.error] || PEOPLE_PROBLEMS.other);
    return;
  }
  if (owner !== true) keepOwner(true);
  setPeopleStatus('');
  showPeople(result);
}

// "Turn off" (after asking first) or "Turn on" on a person's row
async function turnPerson(person, button) {
  const who = person.name || person.email;
  if (person.on && !window.confirm('Turn off ' + who + '? They’ll be signed out, and can’t sign in until you turn them back on.')) return;
  button.disabled = true;
  button.textContent = person.on ? 'Turning off…' : 'Turning on…';
  const result = await askPeople({ action: person.on ? 'turn-off' : 'turn-on', email: person.email });
  if (!document.getElementById('people').classList.contains('active')) return;
  if (peopleProblem(result, loadPeople)) return;
  if (!Array.isArray(result.people)) {
    button.disabled = false;
    button.textContent = person.on ? 'Turn off' : 'Turn on';
    setPeopleStatus(PEOPLE_PROBLEMS[result.error] || PEOPLE_PROBLEMS.other);
    return;
  }
  showPeople(result);
  setPeopleStatus(person.on ? who + ' is turned off.' : who + ' can sign in again.');
}

// The invite screen: their email address, and a name so the owner knows who it is
document.querySelector('#invite form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const email = document.getElementById('invite-email').value.trim().toLowerCase();
  const name = document.getElementById('invite-name').value.trim();
  if (!email) {
    inviteMessage('Type their email address first.');
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    inviteMessage(PEOPLE_PROBLEMS['bad-email']);
    return;
  }
  inviteMessage('');
  const button = document.querySelector('#invite [type="submit"]');
  button.disabled = true;
  button.textContent = 'Inviting…';
  const result = await askPeople({ action: 'invite', email, name });
  button.disabled = false;
  button.textContent = 'Invite';
  if (!document.getElementById('invite').classList.contains('active')) return;
  // (after signing in again, it comes back here with the words still typed in)
  if (peopleProblem(result, () => {})) return;
  if (!Array.isArray(result.people)) {
    inviteMessage(PEOPLE_PROBLEMS[result.error] || PEOPLE_PROBLEMS.other);
    return;
  }
  document.getElementById('invite-email').value = '';
  document.getElementById('invite-name').value = '';
  goBack();   // to the list
  showPeople(result);
  const saved = result.people.find((person) => person.email === email);   // its name, even if none was typed now
  setPeopleStatus(invitedWords(result, (saved && saved.name) || email));
});

Object.assign(actions, {
  // "Invite people" on the start screen (only for the owner)
  people() {
    document.querySelector('.people-list').textContent = '';
    document.querySelector('.no-people').hidden = true;
    document.querySelector('.people-limits').hidden = true;
    show('people');
    loadPeople();
  },

  // "Invite someone": the invite screen
  invite() {
    setPeopleStatus('');
    show('invite');
  },

  // "Send the app's link": through the phone's share menu, or copied where there isn't one
  async 'send-link'() {
    const link = new URL('./', window.location.href).href;   // the app's address, without "?test"
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Living in the Word', url: link });
        return;
      } catch (error) {
        if (error.name === 'AbortError') return;   // closing the share menu without choosing is fine
      }
    }
    let copied = false;
    try {
      await navigator.clipboard.writeText(link);
      copied = true;
    } catch (error) {
      copied = copyTheOldWay(link);
    }
    setPeopleStatus(copied ? 'Copied the app’s link. Paste it into a message to them.' : 'The app’s link: ' + link);
  },
});



// ---------- Saved studies ----------
// Tap Save under the questions to keep them on this phone, in the browser's storage with
// the rest of the app's things (see readSaved). One saved study per passage: saving it again
// keeps the newest. They're listed on the "Saved studies" screen, and typing a saved passage
// opens its saved questions instead of asking the AI. Only the questions and the note for
// the leader are saved, never the Bible text.

// Saved studies, newest first: [{ passage: 'John 15', questions: [...], note: '', saved: '2026-10-26' }]
function savedStudies() {
  return readSaved().studies || [];
}

// "John 15" and "john  15" are the same passage
function samePassage(a, b) {
  const tidy = (text) => text.toLowerCase().replace(/[–—]/g, '-').replace(/\s+/g, ' ').trim();
  return tidy(a) === tidy(b);
}

function findStudy(name) {
  return savedStudies().find((study) => samePassage(study.passage, name));
}

// The questions worth keeping, without empty ones
function readyQuestions() {
  return questions.map((question) => question.trim()).filter(Boolean);
}

// The Save button says what it saves: "Save these questions for John 1", then
// "Saved on this phone", or "Save your changes" after an edit
function updateSaveButton() {
  const button = document.querySelector('[data-action="save"]');
  const study = findStudy(passage);
  const unchanged = study && JSON.stringify(study.questions) === JSON.stringify(readyQuestions()) &&
    (study.note || '') === leaderNote;
  // (a no-break space keeps "1 Corinthians" together if the words wrap)
  button.textContent = !study ? 'Save these questions for ' + passage.replace(/^(\d) /, '$1\u00a0')
    : unchanged ? 'Saved on this phone' : 'Save your changes';
  button.classList.toggle('is-saved', Boolean(unchanged));
  document.querySelector('[data-action="unsave"]').hidden = !study;
}

// Stops waiting for the AI's answer for another passage: when it comes, it's ignored
// (requestSuggestions checks latestRequest), and the button and the screen are ready again
function stopAsking() {
  latestRequest++;
  asking = false;
  const button = document.querySelector('[data-action="suggest"]');
  button.disabled = false;
  button.textContent = 'Write new questions';
  showWriting('questions', false);
}

// Opens a saved study's questions, ready to use, change or share
function openStudy(study) {
  showNotFound(false);
  stopAsking();   // if the AI is still writing for another passage, its answer is ignored

  passage = study.passage;
  questions = study.questions.slice();
  leaderNote = study.note || '';
  openLeaderNote();
  edited = false;
  questionsFor = passage;
  fill('.passage-name', passage);
  setShareStatus('');
  setStatus('Saved ' + showDate(study.saved) + '. Change anything, or write new questions.');
  document.querySelector('.test-cost').hidden = true;
  showPassageText('questions', passage);
  show('questions');
  showQuestions();
}

// The "Saved studies" screen: one row per study, newest first
function showSavedList() {
  const list = document.querySelector('.saved-list');
  list.textContent = '';
  const studies = savedStudies();
  studies.forEach((study) => {
    const item = document.createElement('li');
    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'row';
    const title = document.createElement('span');
    title.className = 'row-title';
    title.textContent = study.passage;
    const text = document.createElement('span');
    text.className = 'row-text';
    const count = study.questions.length;
    text.textContent = (count === 1 ? '1 question' : count + ' questions') + '. Saved ' + showDate(study.saved) + '.';
    row.append(title, text);
    row.addEventListener('click', () => openStudy(study));
    item.append(row);
    list.append(item);
  });
  document.querySelector('.no-saved').hidden = studies.length > 0;
  show('saved');
}


// ---------- Example studies ----------
// The sets in EXAMPLES (at the top), for visitors without an invite: "See an example" on the
// start screen and "No invite? See example studies" on the sign-in screen open a short list,
// and each one opens on the questions screen like a saved study, to read, change, save or
// share. The AI is never asked, so it costs nothing and works without reception.

// The start screen's row shows only on a phone that can't ask the AI helper (not signed in and
// no passcode); the sign-in screen's link shows to anyone there. Neither shows without examples.
function updateExamples() {
  const count = EXAMPLES.length;
  document.querySelector('[data-action="examples"]').hidden = !count || canAsk();
  document.querySelector('[data-action="examples-instead"]').hidden = !count;
  const studies = ['', 'One study', 'Two studies', 'Three studies', 'Four studies', 'Five studies'][count] || count + ' studies';
  fill('.examples-count', studies + ' the AI helper wrote. Open ' + (count === 1 ? 'it' : 'one') + ' without signing in.');
}

// A date like 2026-12-14 shown as "December 14, 2026"
function longDate(isoDate) {
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
}

// The "Example studies" screen: one row per example
function showExamples() {
  const list = document.querySelector('.example-list');
  list.textContent = '';
  EXAMPLES.forEach((example) => {
    const item = document.createElement('li');
    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'row';
    const title = document.createElement('span');
    title.className = 'row-title';
    title.textContent = example.passage;
    const text = document.createElement('span');
    text.className = 'row-text';
    const count = example.questions.length;
    text.textContent = (count === 1 ? '1 question' : count + ' questions') +
      (example.note ? ', with a note for the leader.' : '.');
    row.append(title, text);
    row.addEventListener('click', () => openExample(example));
    item.append(row);
    list.append(item);
  });
  show('examples');
}

// Opens an example's questions, like a saved study. The line above them says it's an example,
// the day it was written, and the same "check it" words as any set the AI writes.
function openExample(example) {
  showNotFound(false);
  stopAsking();   // if the AI is still writing for another passage, its answer is ignored

  passage = example.passage;
  questions = example.questions.slice();
  leaderNote = example.note || '';
  openLeaderNote();
  edited = false;
  questionsFor = passage;
  fill('.passage-name', passage);
  setShareStatus('');
  setStatus('An example from ' + longDate(example.written) + '. ' + CHECK_IT.study);
  document.querySelector('.test-cost').hidden = true;
  showPassageText('questions', passage);
  show('questions');
  // Coming by way of the sign-in screen, the questions screen is already in the Back list
  // (with the general questions for the passage that was typed). It shows this example now,
  // so Back goes to the list of examples and then past it, without stopping here twice.
  visited = visited.filter((id) => id !== 'questions');
  showQuestions();
}

Object.assign(actions, {
  // "See an example" on the start screen
  examples: showExamples,

  // "No invite? See example studies" on the sign-in screen. Back from the list then skips
  // the sign-in screen, to wherever signing in was asked for.
  'examples-instead'() {
    showExamples();
    visited.pop();
  },
});



// ---------- The Bible text (ESV) ----------
// The passage itself, in a fold-out above the questions and on today's reading. It comes
// through the app's own server from Crossway's free ESV API (see "The Bible text" in SPEC.md).
// It's kept only while the page is open, never saved: Crossway allows storing no more than
// 500 verses. If it can't come (no passcode yet, no connection, too long), a link to
// esv.org shows instead.

// Crossway's copyright notice, shown under the text (their wording, from api.esv.org)
const ESV_NOTICE = 'Scripture quotations are from the ESV® Bible (The Holy Bible, English Standard Version®), ' +
  '© 2001 by Crossway, a publishing ministry of Good News Publishers. Used by permission. All rights reserved. ' +
  'The ESV text may not be quoted in any publication made available to the public by a Creative Commons license. ' +
  'The ESV may not be translated into any other language. ' +
  'Users may not copy or download more than 500 verses of the ESV Bible or more than one half of any book of the ESV Bible.';

const textFor = { questions: '', today: '' };      // the passage each screen's text is for (shown or coming)
const textWanted = { questions: '', today: '' };   // the passage each screen last asked for

// esv.org's own page for a passage, like https://www.esv.org/John+4:1-26/
function esvLink(name) {
  const clean = name.replace(/[–—]/g, '-').replace(/[^A-Za-z0-9:;,\- ]/g, '').trim();
  return 'https://www.esv.org/' + clean.replace(/\s+/g, '+') + '/';
}

async function showPassageText(screenId, name) {
  textWanted[screenId] = name;
  if (textFor[screenId] === name) return;   // already showing, or on its way
  textFor[screenId] = name;

  const screen = document.getElementById(screenId);
  const box = screen.querySelector('.scripture');
  const linkOnly = screen.querySelector('.esv-only');
  const ownBible = screen.querySelector('.read-own');
  screen.querySelectorAll('.esv-link').forEach((link) => { link.href = esvLink(name); });
  linkOnly.querySelector('a').textContent = 'Read ' + name + ' on esv.org';
  box.hidden = true;
  box.open = false;
  linkOnly.hidden = true;
  if (ownBible) ownBible.hidden = false;

  let result = { error: 'not-connected' };
  if (ESV_TEXT && SERVER_URL && canAsk()) {
    try {
      const response = await askServer({ passage: name, want: 'text' });
      result = await response.json();
    } catch (error) {
      result = { error: 'offline' };
    }
  }
  if (textFor[screenId] !== name) return;   // the screen moved on to another passage

  if (result.error || typeof result.text !== 'string') {
    textFor[screenId] = '';   // try again next time this passage shows
    linkOnly.hidden = false;
    return;
  }
  box.querySelector('.scripture-title').textContent = 'Read ' + name;
  fillScripture(box.querySelector('.scripture-text'), result.text);
  box.querySelector('.scripture-notice').textContent = ESV_NOTICE;
  box.hidden = false;
  if (ownBible) ownBible.hidden = true;
}

// Puts the words on screen as plain text (never as code), with verse numbers like [12] made small
function fillScripture(target, text) {
  target.textContent = '';
  text.split(/\[(\d+)\]/).forEach((part, index) => {
    if (index % 2 === 0) {
      target.append(part);
      return;
    }
    const number = document.createElement('sup');
    number.className = 'verse-number';
    number.textContent = part;
    target.append(number);
  });
}

// After signing in (or typing the passcode), the screen showing now tries its text again
function retryPassageText() {
  const screenId = document.getElementById('today').classList.contains('active') ? 'today' : 'questions';
  if (!textWanted[screenId]) return;
  textFor[screenId] = '';
  showPassageText(screenId, textWanted[screenId]);
}



// ---------- The reading plan ----------

// The 66 books and how many chapters each has. Checked October 25, 2026: two
// independent datasets agree on every book (66 books, 1,189 chapters):
// github.com/thiagobodruk/bible and github.com/scrollmapper/bible_databases
const BOOKS = [
  ['Genesis', 50], ['Exodus', 40], ['Leviticus', 27], ['Numbers', 36], ['Deuteronomy', 34],
  ['Joshua', 24], ['Judges', 21], ['Ruth', 4], ['1 Samuel', 31], ['2 Samuel', 24],
  ['1 Kings', 22], ['2 Kings', 25], ['1 Chronicles', 29], ['2 Chronicles', 36], ['Ezra', 10],
  ['Nehemiah', 13], ['Esther', 10], ['Job', 42], ['Psalms', 150], ['Proverbs', 31],
  ['Ecclesiastes', 12], ['Song of Solomon', 8], ['Isaiah', 66], ['Jeremiah', 52], ['Lamentations', 5],
  ['Ezekiel', 48], ['Daniel', 12], ['Hosea', 14], ['Joel', 3], ['Amos', 9],
  ['Obadiah', 1], ['Jonah', 4], ['Micah', 7], ['Nahum', 3], ['Habakkuk', 3],
  ['Zephaniah', 3], ['Haggai', 2], ['Zechariah', 14], ['Malachi', 4],
  ['Matthew', 28], ['Mark', 16], ['Luke', 24], ['John', 21], ['Acts', 28],
  ['Romans', 16], ['1 Corinthians', 16], ['2 Corinthians', 13], ['Galatians', 6], ['Ephesians', 6],
  ['Philippians', 4], ['Colossians', 4], ['1 Thessalonians', 5], ['2 Thessalonians', 3], ['1 Timothy', 6],
  ['2 Timothy', 4], ['Titus', 3], ['Philemon', 1], ['Hebrews', 13], ['James', 5],
  ['1 Peter', 5], ['2 Peter', 3], ['1 John', 5], ['2 John', 1], ['3 John', 1],
  ['Jude', 1], ['Revelation', 22],
];
const NEW_TESTAMENT_STARTS = 39;   // Matthew is the 40th book

// Questions to think about each day, shown when the AI helper isn't set up or can't answer.
// The same order the AI follows for personal reading (see server/worker.js). Edit them here.
const READING_QUESTIONS = [
  'What stands out to you in today’s reading?',
  'What does it show you about God?',
  'How does it speak to what you love, trust or hope in?',
  'What is one way you can live it out today?',
  'What do you want to say to God about it?',
];

// Where a reading's AI questions are saved, by reading number, like "five-2".
// ("five" is from when the AI wrote exactly 5 questions; questions saved before that were
// left unused, so a reading opened before that change was written once more. Since
// October 26, 2026, the AI writes 3 to 5 under the same name, so saved readings stay.)
function questionsKey(n) {
  return 'five-' + n;
}

// The saved plan: { book: 'Matthew', perDay: 1, start: '2026-11-01', done: 2,
//                   lastDone: '2026-11-02', questions: { 'five-2': { questions: [...], note: '' } } }
//   done is how many readings are finished; lastDone is the date of the last "Done for today";
//   questions holds the AI's questions for each reading (by reading number, starting at 0),
//   so a reading is never paid for twice.
let readingAhead = false;   // true after "Read the next one now", until the page closes
let shownReading = null;    // the reading number on the "today" screen
let readingRequest = null;  // the reading number the AI is writing questions for, if any
// Readings whose AI questions failed while the page is open: they aren't asked for again
// by themselves (each try can cost), only when "Questions for this reading" is tapped
const readingFailed = new Set();
// Goes up each time a plan ends or starts, so an answer that arrives for an old plan changes
// nothing: not the new plan's "writing" lines, and not its place in line (AUDIT.md, item 6)
let planCount = 0;

// A plan ended or a new one started: questions still being written belong to the old plan,
// and the old plan's failed readings say nothing about the new one's
function leavePlan() {
  planCount += 1;
  readingRequest = null;
  readingFailed.clear();
}

// Today's date as 2026-10-25, in this phone's own time zone
function today() {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

// A date like 2026-11-01 shown as "Sun, Nov 1", optionally some days later
function showDate(isoDate, addDays = 0) {
  const [y, m, d] = isoDate.split('-').map(Number);
  const date = new Date(y, m - 1, d + addDays);
  return date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

function chaptersIn(bookName) {
  const book = BOOKS.find(([name]) => name === bookName);
  return book ? book[1] : 0;
}

function readingsIn(plan) {
  return Math.ceil(chaptersIn(plan.book) / plan.perDay);
}

// Reading number n (starting at 0) as a passage, like "Matthew 3" or "Matthew 3–4".
// Books with one chapter are just the book's name, like "Jude".
function readingName(plan, n) {
  const chapters = chaptersIn(plan.book);
  if (chapters === 1) return plan.book;
  const first = n * plan.perDay + 1;
  const last = Math.min(first + plan.perDay - 1, chapters);
  return plan.book + ' ' + (first === last ? first : first + '–' + last);
}

// The setup screen: fills in the books once, starts today
function showSetup() {
  const select = document.getElementById('plan-book');
  if (!select.options.length) {
    [['Old Testament', BOOKS.slice(0, NEW_TESTAMENT_STARTS)], ['New Testament', BOOKS.slice(NEW_TESTAMENT_STARTS)]].forEach(([title, books]) => {
      const group = document.createElement('optgroup');
      group.label = title;
      books.forEach(([name]) => group.append(new Option(name, name)));
      select.append(group);
    });
    select.value = 'Matthew';
  }
  document.getElementById('plan-start').value = today();
  updateSummary();
  show('plan-setup');
}

// "28 readings. If you read every day, you'll finish Sat, Nov 28."
function updateSummary() {
  const plan = setupChoices();
  const readings = readingsIn(plan);
  const finish = showDate(plan.start, readings - 1);
  fill('.plan-summary', readings === 1
    ? 'One reading, on ' + showDate(plan.start) + '.'
    : readings + ' readings. If you read every day, you’ll finish ' + finish + '.');
}

function setupChoices() {
  return {
    book: document.getElementById('plan-book').value,
    perDay: Number(document.querySelector('#plan-setup input[name="pace"]:checked').value),
    start: document.getElementById('plan-start').value || today(),
    done: 0,
  };
}

document.querySelector('#plan-setup form').addEventListener('change', updateSummary);
document.querySelector('#plan-setup form').addEventListener('submit', (event) => {
  event.preventDefault();
  const saved = readSaved();
  saved.plan = setupChoices();
  // If this browser won't save (a private window, for example), say so under the button,
  // as Save does, and stay here: a plan that isn't kept can't open (AUDIT.md, item 9).
  // The note hides again when this screen opens again (see show).
  if (!writeSaved(saved)) {
    const note = document.querySelector('#plan-setup .gentle-error');
    note.textContent = SAVE_BLOCKED;
    note.hidden = false;
    note.scrollIntoView({ block: 'nearest' });   // on a small phone it's below the bottom edge
    return;
  }
  leavePlan();
  readingAhead = false;
  visited = ['home'];   // Back from today's reading goes to the start, not to setup
  showToday(false);
});

// Today's reading, or "Done for today" if today's is finished
function showToday(keepHistory = true) {
  const plan = readSaved().plan;
  const readings = readingsIn(plan);

  if (plan.done >= readings) {
    showFinished(plan);
    return;
  }
  if (plan.lastDone === today() && !readingAhead) {
    showDoneToday(plan, keepHistory);
    prepareAhead();   // tomorrow's questions, if they aren't ready yet
    return;
  }

  fill('.reading-count', 'Reading ' + (plan.done + 1) + ' of ' + readings);
  fill('.reading-name', readingName(plan, plan.done));
  showPassageText('today', readingName(plan, plan.done));
  const early = document.querySelector('.reading-early');
  early.hidden = plan.start <= today();
  early.textContent = 'Your plan starts ' + showDate(plan.start) + '. You can read ahead, or come back then.';

  // The AI's questions for this reading if they're saved; otherwise the general ones,
  // and the AI is asked (when it's set up and this phone is signed in or has the passcode)
  shownReading = plan.done;
  const writing = readingRequest === plan.done;   // still writing this one's questions (maybe ahead of time)?
  showWriting('today', writing);
  const saved = plan.questions && plan.questions[questionsKey(plan.done)];
  showReflect(saved ? saved.questions : READING_QUESTIONS, saved ? saved.note : '', Boolean(saved));
  setReadingStatus(writing ? writingText(readingName(plan, plan.done)) : '');
  document.querySelector('.reading-ai').hidden = true;
  if (!saved && SERVER_URL) {
    if (canAsk() && !readingFailed.has(plan.done)) fetchReadingQuestions(plan.done);
    else document.querySelector('.reading-ai').hidden = false;
  }
  prepareAhead();   // the next reading's questions, quietly

  if (!keepHistory) screens.forEach((screen) => screen.classList.remove('active'));
  show('today');
}

// Shows the questions to think about, the AI's note if there is one, and the "check it"
// line when the AI wrote them (byAI)
function showReflect(questions, note, byAI) {
  const list = document.querySelector('.reflect-list');
  list.textContent = '';
  questions.forEach((question) => {
    const item = document.createElement('li');
    item.textContent = question;
    list.append(item);
  });
  const noteBox = document.querySelector('.reading-note');
  noteBox.hidden = !note;
  noteBox.open = true;    // open each time a reading shows, like "For the leader" (the owner's choice, October 28, 2026)
  fill('.reading-note-text', note || '');

  // The "check it" line, only when the AI wrote these (not with the general questions)
  const check = document.querySelector('.reading-check');
  check.textContent = byAI ? CHECK_IT.reading : '';
  check.hidden = !byAI;
}

// Also clears the visitor's line and link: they belong to the answer before
function setReadingStatus(text) {
  const status = document.querySelector('.reading-status');
  status.textContent = text;
  status.hidden = !text;
  setGuestNote('today', '');
}

function writingText(name) {
  return 'Writing questions for ' + name + '. This can take up to a minute.';
}

// Asks the AI helper for questions on reading number n, and saves them with the plan.
// Only the reading on screen shows that the AI is writing; the next one (prepareAhead) is quiet.
async function fetchReadingQuestions(n) {
  if (readingRequest === n) return;
  readingRequest = n;
  const forPlan = planCount;   // the plan this request belongs to (see leavePlan)
  const plan = readSaved().plan;
  const name = readingName(plan, n);
  const key = questionsKey(n);
  const asVisitor = !canAsk();   // not signed in and no passcode: one of the day's free sets
  if (shownReading === n) {
    document.querySelector('.reading-ai').hidden = true;
    setReadingStatus(writingText(name));
    showWriting('today', true);
  }

  // Like a study, give up after 2 minutes: a connection that hangs would otherwise leave
  // "Writing questions…" on screen and block every later reading (AUDIT.md, item 5)
  let result;
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), 120000);   // give up after 2 minutes
  try {
    const response = await askServer({ passage: name, method: 'personal' }, stop.signal);
    result = await response.json();
  } catch (error) {
    result = { error: 'offline' };
  }
  clearTimeout(timer);
  // The plan ended (or a new one started) while waiting: this answer belongs to the old plan,
  // so it changes nothing, even when the new plan is waiting for the same reading number
  if (forPlan !== planCount) return;
  if (readingRequest === n) readingRequest = null;
  if (shownReading === n) showWriting('today', false);

  // The saved plan was ended or changed some other way while waiting (like in another tab):
  // these questions don't belong anymore
  const saved = readSaved();
  const now = saved.plan;
  if (!now || now.book !== plan.book || now.perDay !== plan.perDay || now.start !== plan.start) return;
  const onScreen = shownReading === n && document.getElementById('today').classList.contains('active');

  if (result.error === 'wrong-passcode' && asVisitor) {
    // No passcode was sent, so this is an older copy of the server, from before visitors'
    // free sets: sign in, as before
    if (onScreen) {
      document.querySelector('.reading-ai').hidden = false;
      startSignIn(() => fetchReadingQuestions(n));
    }
    return;
  }
  // A visitor's free sets for today are used up: the general questions stay, with the
  // sign-in link. The button stays too: it works again tomorrow.
  if (result.error === 'guest-limit') {
    if (onScreen) {
      setReadingStatus(GUEST_FULL + '. More tomorrow.');
      setGuestNote('today', '', true);
      document.querySelector('.reading-ai').hidden = false;
    }
    return;
  }
  if (result.error === 'wrong-passcode' || result.error === 'signed-out') {
    if (result.error === 'signed-out') forgetSignIn();
    else savePasscode('');
    if (onScreen) {
      setReadingStatus(result.error === 'signed-out' ? 'You’ve been signed out. Sign in again to get questions for this reading.' : 'The passcode didn’t work.');
      document.querySelector('.reading-ai').hidden = false;
    }
    return;
  }
  if (result.error || !result.knownPassage || !Array.isArray(result.questions) || !result.questions.length) {
    // Without reception, the next visit tries again by itself; otherwise only when tapped
    if (result.error !== 'offline') readingFailed.add(n);
    if (onScreen) {
      setReadingStatus(PROBLEMS[result.error] || PROBLEMS.other);
      showFreeLeft('today', result);   // a visitor's set is counted even when the AI couldn't answer
      if (result.error !== 'offline') document.querySelector('.reading-ai').hidden = false;
    }
    return;
  }

  now.questions = now.questions || {};
  now.questions[key] = { questions: result.questions, note: result.leaderNote || '' };
  writeSaved(saved);
  if (onScreen) {
    showReflect(result.questions, result.leaderNote || '', true);
    setReadingStatus('');
    showFreeLeft('today', result);
  }
  prepareAhead();   // then the next reading's, quietly
}

// Questions ready ahead (the owner's choice, October 31, 2026): once the open reading's
// questions are saved, the AI quietly writes the next reading's too, so it opens with them
// ready instead of a wait of up to a minute. Only one reading ahead, so ending a plan early
// leaves at most one set unused. Each set still counts toward the daily limits.
function prepareAhead() {
  const plan = readSaved().plan;
  if (!plan || !SERVER_URL || !canAsk() || readingRequest !== null) return;
  const questions = plan.questions || {};
  const doneToday = plan.lastDone === today() && !readingAhead;
  // The open reading comes first: wait until its questions are saved
  if (!doneToday && !questions[questionsKey(plan.done)]) return;
  // After "Done for today", the next reading is tomorrow's; otherwise it's the one after this
  const next = doneToday ? plan.done : plan.done + 1;
  if (next >= readingsIn(plan) || questions[questionsKey(next)] || readingFailed.has(next)) return;
  fetchReadingQuestions(next);
}

function showDoneToday(plan, keepHistory = true) {
  fill('.done-title', 'Done for today.');
  fill('.done-next', readingName(plan, plan.done) + ' is next. It’ll be here tomorrow.');
  document.querySelector('.next-now').hidden = false;
  document.querySelector('.new-plan').hidden = true;
  if (!keepHistory) screens.forEach((screen) => screen.classList.remove('active'));
  show('reading-done');
}

function showFinished(plan) {
  fill('.done-title', 'You finished ' + plan.book + '.');
  const readings = readingsIn(plan);
  fill('.done-next', readings === 1 ? 'Well done.' : readings + ' readings, one day at a time.');
  document.querySelector('.next-now').hidden = true;
  document.querySelector('.new-plan').hidden = false;
  show('reading-done');
}

// What the start screen says: today's date at the top, like "Monday" and "October 26",
// and where the plan is, under "Bible reading plan companion" (nothing until a plan is set up)
function updatePlanStatus() {
  fill('.today-day', new Date().toLocaleDateString('en-US', { weekday: 'long' }));
  fill('.today-date', new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric' }));
  const count = savedStudies().length;
  fill('.saved-count', count === 0 ? 'Save a study’s questions to keep them here, on this phone.'
    : (count === 1 ? '1 study' : count + ' studies') + ' saved on this phone.');
  const plan = readSaved().plan;
  let text = '';
  if (plan) {
    const readings = readingsIn(plan);
    if (plan.done >= readings) text = 'You finished ' + plan.book + '.';
    else if (plan.lastDone === today()) text = 'Done for today. Next: ' + readingName(plan, plan.done) + '.';
    else text = 'Next: ' + readingName(plan, plan.done) + '. Reading ' + (plan.done + 1) + ' of ' + readings + '.';
  }
  fill('.plan-status', text);
}

function goHome() {
  visited = [];
  updatePlanStatus();
  show('home');
  visited = [];
}

Object.assign(actions, {
  'done-reading'() {
    const saved = readSaved();
    saved.plan.done += 1;
    saved.plan.lastDone = today();
    writeSaved(saved);
    readingAhead = false;
    showToday();
    visited = ['home'];   // Back goes to the start
  },

  'read-ahead'() {
    readingAhead = true;
    showToday();
    visited = ['home'];
  },

  'new-plan'() {
    const saved = readSaved();
    delete saved.plan;
    writeSaved(saved);
    leavePlan();   // a set still being written belonged to the old plan
    showSetup();
    visited = ['home'];
  },

  // "Questions for this reading": asks the AI. For a visitor (not signed in, no passcode)
  // this tap uses one of the day's free sets; nothing is asked for them without it.
  'reading-ai'() {
    readingFailed.delete(shownReading);   // asked for on purpose: try again
    fetchReadingQuestions(shownReading);
  },

  // "Have an invite? Sign in", under "used up" on the questions screen and the reading
  // screen. Once signed in, the AI writes what the visitor was refused: this passage's
  // questions (unless they've changed the ones on screen since: "Write new questions" asks
  // first), or this reading's (unless it has them by now).
  'guest-sign-in'() {
    if (document.getElementById('today').classList.contains('active')) {
      const reading = shownReading;
      startSignIn(() => {
        const plan = readSaved().plan;
        if (plan && !(plan.questions && plan.questions[questionsKey(reading)])) fetchReadingQuestions(reading);
      });
      return;
    }
    startSignIn(() => { if (!edited) requestSuggestions(); });
  },

  // "See example studies", under "used up" on the questions screen
  'guest-examples': showExamples,

  'end-plan'() {
    if (!window.confirm('End this plan? Where you are in it will be cleared.')) return;
    const saved = readSaved();
    delete saved.plan;
    writeSaved(saved);
    leavePlan();   // a set still being written belonged to the old plan
    goHome();
  },
});

updatePlanStatus();


// ---------- Choose from the Bible (the passage picker) ----------
// For anyone who'd rather not type the passage (the owner's request, October 26, 2026):
// Old or New Testament, then the book, the chapter, and the whole chapter or some verses,
// one screen each. The choice goes into the typing box and starts the study, the same as
// typing it.

// How many verses each chapter has: one list per book, in the same order as BOOKS. Each line
// holds 20 chapters, so Genesis 24 is the 4th number on the 2nd line of Genesis.
// The numbers follow the NASB, ESV and NIV, the owner's Bibles (his choice, October 26, 2026),
// not the KJV. Checked October 26, 2026 against github.com/thiagobodruk/bible (its NASB 2020,
// ESV, NIV and KJV) and github.com/scrollmapper/bible_databases (KJV): every chapter ends on the
// same verse in all of them, except 3 John, which has 15 verses in the NASB, ESV and NIV
// (14 in the KJV). Never type these from memory.
const VERSES = [
  // Genesis
  [31, 25, 24, 26, 32, 22, 24, 22, 29, 32, 32, 20, 18, 24, 21, 16, 27, 33, 38, 18,
   34, 24, 20, 67, 34, 35, 46, 22, 35, 43, 55, 32, 20, 31, 29, 43, 36, 30, 23, 23,
   57, 38, 34, 34, 28, 34, 31, 22, 33, 26],
  // Exodus
  [22, 25, 22, 31, 23, 30, 25, 32, 35, 29, 10, 51, 22, 31, 27, 36, 16, 27, 25, 26,
   36, 31, 33, 18, 40, 37, 21, 43, 46, 38, 18, 35, 23, 35, 35, 38, 29, 31, 43, 38],
  // Leviticus
  [17, 16, 17, 35, 19, 30, 38, 36, 24, 20, 47, 8, 59, 57, 33, 34, 16, 30, 37, 27,
   24, 33, 44, 23, 55, 46, 34],
  // Numbers
  [54, 34, 51, 49, 31, 27, 89, 26, 23, 36, 35, 16, 33, 45, 41, 50, 13, 32, 22, 29,
   35, 41, 30, 25, 18, 65, 23, 31, 40, 16, 54, 42, 56, 29, 34, 13],
  // Deuteronomy
  [46, 37, 29, 49, 33, 25, 26, 20, 29, 22, 32, 32, 18, 29, 23, 22, 20, 22, 21, 20,
   23, 30, 25, 22, 19, 19, 26, 68, 29, 20, 30, 52, 29, 12],
  // Joshua
  [18, 24, 17, 24, 15, 27, 26, 35, 27, 43, 23, 24, 33, 15, 63, 10, 18, 28, 51, 9,
   45, 34, 16, 33],
  // Judges
  [36, 23, 31, 24, 31, 40, 25, 35, 57, 18, 40, 15, 25, 20, 20, 31, 13, 31, 30, 48,
   25],
  // Ruth
  [22, 23, 18, 22],
  // 1 Samuel
  [28, 36, 21, 22, 12, 21, 17, 22, 27, 27, 15, 25, 23, 52, 35, 23, 58, 30, 24, 42,
   15, 23, 29, 22, 44, 25, 12, 25, 11, 31, 13],
  // 2 Samuel
  [27, 32, 39, 12, 25, 23, 29, 18, 13, 19, 27, 31, 39, 33, 37, 23, 29, 33, 43, 26,
   22, 51, 39, 25],
  // 1 Kings
  [53, 46, 28, 34, 18, 38, 51, 66, 28, 29, 43, 33, 34, 31, 34, 34, 24, 46, 21, 43,
   29, 53],
  // 2 Kings
  [18, 25, 27, 44, 27, 33, 20, 29, 37, 36, 21, 21, 25, 29, 38, 20, 41, 37, 37, 21,
   26, 20, 37, 20, 30],
  // 1 Chronicles
  [54, 55, 24, 43, 26, 81, 40, 40, 44, 14, 47, 40, 14, 17, 29, 43, 27, 17, 19, 8,
   30, 19, 32, 31, 31, 32, 34, 21, 30],
  // 2 Chronicles
  [17, 18, 17, 22, 14, 42, 22, 18, 31, 19, 23, 16, 22, 15, 19, 14, 19, 34, 11, 37,
   20, 12, 21, 27, 28, 23, 9, 27, 36, 27, 21, 33, 25, 33, 27, 23],
  // Ezra
  [11, 70, 13, 24, 17, 22, 28, 36, 15, 44],
  // Nehemiah
  [11, 20, 32, 23, 19, 19, 73, 18, 38, 39, 36, 47, 31],
  // Esther
  [22, 23, 15, 17, 14, 14, 10, 17, 32, 3],
  // Job
  [22, 13, 26, 21, 27, 30, 21, 22, 35, 22, 20, 25, 28, 22, 35, 22, 16, 21, 29, 29,
   34, 30, 17, 25, 6, 14, 23, 28, 25, 31, 40, 22, 33, 37, 16, 33, 24, 41, 30, 24,
   34, 17],
  // Psalms
  [6, 12, 8, 8, 12, 10, 17, 9, 20, 18, 7, 8, 6, 7, 5, 11, 15, 50, 14, 9,
   13, 31, 6, 10, 22, 12, 14, 9, 11, 12, 24, 11, 22, 22, 28, 12, 40, 22, 13, 17,
   13, 11, 5, 26, 17, 11, 9, 14, 20, 23, 19, 9, 6, 7, 23, 13, 11, 11, 17, 12,
   8, 12, 11, 10, 13, 20, 7, 35, 36, 5, 24, 20, 28, 23, 10, 12, 20, 72, 13, 19,
   16, 8, 18, 12, 13, 17, 7, 18, 52, 17, 16, 15, 5, 23, 11, 13, 12, 9, 9, 5,
   8, 28, 22, 35, 45, 48, 43, 13, 31, 7, 10, 10, 9, 8, 18, 19, 2, 29, 176, 7,
   8, 9, 4, 8, 5, 6, 5, 6, 8, 8, 3, 18, 3, 3, 21, 26, 9, 8, 24, 13,
   10, 7, 12, 15, 21, 10, 20, 14, 9, 6],
  // Proverbs
  [33, 22, 35, 27, 23, 35, 27, 36, 18, 32, 31, 28, 25, 35, 33, 33, 28, 24, 29, 30,
   31, 29, 35, 34, 28, 28, 27, 28, 27, 33, 31],
  // Ecclesiastes
  [18, 26, 22, 16, 20, 12, 29, 17, 18, 20, 10, 14],
  // Song of Solomon
  [17, 17, 11, 16, 16, 13, 13, 14],
  // Isaiah
  [31, 22, 26, 6, 30, 13, 25, 22, 21, 34, 16, 6, 22, 32, 9, 14, 14, 7, 25, 6,
   17, 25, 18, 23, 12, 21, 13, 29, 24, 33, 9, 20, 24, 17, 10, 22, 38, 22, 8, 31,
   29, 25, 28, 28, 25, 13, 15, 22, 26, 11, 23, 15, 12, 17, 13, 12, 21, 14, 21, 22,
   11, 12, 19, 12, 25, 24],
  // Jeremiah
  [19, 37, 25, 31, 31, 30, 34, 22, 26, 25, 23, 17, 27, 22, 21, 21, 27, 23, 15, 18,
   14, 30, 40, 10, 38, 24, 22, 17, 32, 24, 40, 44, 26, 22, 19, 32, 21, 28, 18, 16,
   18, 22, 13, 30, 5, 28, 7, 47, 39, 46, 64, 34],
  // Lamentations
  [22, 22, 66, 22, 22],
  // Ezekiel
  [28, 10, 27, 17, 17, 14, 27, 18, 11, 22, 25, 28, 23, 23, 8, 63, 24, 32, 14, 49,
   32, 31, 49, 27, 17, 21, 36, 26, 21, 26, 18, 32, 33, 31, 15, 38, 28, 23, 29, 49,
   26, 20, 27, 31, 25, 24, 23, 35],
  // Daniel
  [21, 49, 30, 37, 31, 28, 28, 27, 27, 21, 45, 13],
  // Hosea
  [11, 23, 5, 19, 15, 11, 16, 14, 17, 15, 12, 14, 16, 9],
  // Joel
  [20, 32, 21],
  // Amos
  [15, 16, 15, 13, 27, 14, 17, 14, 15],
  // Obadiah
  [21],
  // Jonah
  [17, 10, 10, 11],
  // Micah
  [16, 13, 12, 13, 15, 16, 20],
  // Nahum
  [15, 13, 19],
  // Habakkuk
  [17, 20, 19],
  // Zephaniah
  [18, 15, 20],
  // Haggai
  [15, 23],
  // Zechariah
  [21, 13, 10, 14, 11, 15, 14, 23, 17, 12, 17, 14, 9, 21],
  // Malachi
  [14, 17, 18, 6],
  // Matthew
  [25, 23, 17, 25, 48, 34, 29, 34, 38, 42, 30, 50, 58, 36, 39, 28, 27, 35, 30, 34,
   46, 46, 39, 51, 46, 75, 66, 20],
  // Mark
  [45, 28, 35, 41, 43, 56, 37, 38, 50, 52, 33, 44, 37, 72, 47, 20],
  // Luke
  [80, 52, 38, 44, 39, 49, 50, 56, 62, 42, 54, 59, 35, 35, 32, 31, 37, 43, 48, 47,
   38, 71, 56, 53],
  // John
  [51, 25, 36, 54, 47, 71, 53, 59, 41, 42, 57, 50, 38, 31, 27, 33, 26, 40, 42, 31,
   25],
  // Acts
  [26, 47, 26, 37, 42, 15, 60, 40, 43, 48, 30, 25, 52, 28, 41, 40, 34, 28, 41, 38,
   40, 30, 35, 27, 27, 32, 44, 31],
  // Romans
  [32, 29, 31, 25, 21, 23, 25, 39, 33, 21, 36, 21, 14, 23, 33, 27],
  // 1 Corinthians
  [31, 16, 23, 21, 13, 20, 40, 13, 27, 33, 34, 31, 13, 40, 58, 24],
  // 2 Corinthians
  [24, 17, 18, 18, 21, 18, 16, 24, 15, 18, 33, 21, 14],
  // Galatians
  [24, 21, 29, 31, 26, 18],
  // Ephesians
  [23, 22, 21, 32, 33, 24],
  // Philippians
  [30, 30, 21, 23],
  // Colossians
  [29, 23, 25, 18],
  // 1 Thessalonians
  [10, 20, 13, 18, 28],
  // 2 Thessalonians
  [12, 17, 18],
  // 1 Timothy
  [20, 15, 16, 16, 25, 21],
  // 2 Timothy
  [18, 26, 17, 22],
  // Titus
  [16, 15, 15],
  // Philemon
  [25],
  // Hebrews
  [14, 18, 19, 16, 14, 20, 28, 13, 28, 39, 40, 29, 25],
  // James
  [27, 26, 18, 17, 20],
  // 1 Peter
  [25, 25, 22, 19, 14],
  // 2 Peter
  [21, 22, 18],
  // 1 John
  [10, 29, 24, 21, 21],
  // 2 John
  [13],
  // 3 John
  [15],
  // Jude
  [25],
  // Revelation
  [20, 29, 22, 11, 14, 17, 17, 13, 21, 11, 19, 17, 18, 20, 8, 21, 18, 24, 21, 15,
   27, 21],
];

// Verses the ESV and NIV have only in a footnote (checked October 26, 2026, in the same
// datasets). The verse numbers stay, so the ESV and NIV go from Matthew 17:20 to 17:22.
// The picker shows these lighter, with a note. Matthew 12:47 isn't here: only the ESV
// leaves it out, and the NIV and NASB have it.
const IN_FOOTNOTES = {
  'Matthew 17': [21], 'Matthew 18': [11], 'Matthew 23': [14],
  'Mark 7': [16], 'Mark 9': [44, 46], 'Mark 11': [26], 'Mark 15': [28],
  'Luke 17': [36], 'Luke 23': [17], 'John 5': [4],
  'Acts 8': [37], 'Acts 15': [34], 'Acts 24': [7], 'Acts 28': [29],
  'Romans 16': [24],
};

// What's being chosen: the book (its place in BOOKS), the chapter, and the first and
// last verse (0 until a verse is tapped)
const pick = { book: 0, chapter: 1, first: 0, last: 0 };

// A chapter's name, like "John 3". Bibles say "Psalm 23" for one psalm,
// and a book of one chapter is just its name, like "Jude".
function chapterName(book, chapter) {
  const [name, chapters] = BOOKS[book];
  if (chapters === 1) return name;
  return (name === 'Psalms' ? 'Psalm' : name) + ' ' + chapter;
}

// One box in a grid: a book's name, or a chapter or verse number
function gridButton(text, onTap) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = text;
  button.addEventListener('click', onTap);
  return button;
}

// The books of the Old or the New Testament
function showBooks(newTestament) {
  const first = newTestament ? NEW_TESTAMENT_STARTS : 0;
  const books = newTestament ? BOOKS.slice(NEW_TESTAMENT_STARTS) : BOOKS.slice(0, NEW_TESTAMENT_STARTS);
  fill('.pick-testament-name', newTestament ? 'New Testament' : 'Old Testament');
  const grid = document.querySelector('.book-grid');
  grid.textContent = '';
  books.forEach(([name], index) => {
    // (a no-break space keeps "1 Thessalonians" together, so the 1 never sits alone)
    grid.append(gridButton(name.replace(/^(\d) /, '$1\u00a0'), () => showChapters(first + index)));
  });
  show('pick-book');
}

// The chapters of a book. A book of one chapter (like Jude) goes straight to its verses.
function showChapters(book) {
  const [name, chapters] = BOOKS[book];
  if (chapters === 1) {
    showVerses(book, 1);
    return;
  }
  fill('.pick-book-name', name);
  fill('.pick-chapter-question', name === 'Psalms' ? 'Which psalm?' : 'Which chapter?');
  const grid = document.querySelector('.chapter-grid');
  grid.textContent = '';
  for (let chapter = 1; chapter <= chapters; chapter++) {
    grid.append(gridButton(chapter, () => showVerses(book, chapter)));
  }
  show('pick-chapter');
}

// The verses of a chapter, with nothing chosen yet
function showVerses(book, chapter) {
  Object.assign(pick, { book, chapter, first: 0, last: 0 });
  const [name, chapters] = BOOKS[book];
  fill('.pick-chapter-name', chapterName(book, chapter));
  fill('.whole-chapter', chapters === 1 ? 'The whole book' : name === 'Psalms' ? 'The whole psalm' : 'The whole chapter');

  const footnotes = IN_FOOTNOTES[name + ' ' + chapter] || [];
  const grid = document.querySelector('.verse-grid');
  grid.textContent = '';
  for (let verse = 1; verse <= VERSES[book][chapter - 1]; verse++) {
    const button = gridButton(verse, () => tapVerse(verse));
    if (footnotes.includes(verse)) {
      button.classList.add('in-footnote');
      button.setAttribute('aria-label', verse + ', only in a footnote in the ESV and NIV');
    }
    grid.append(button);
  }
  const note = document.querySelector('.footnote-note');
  note.hidden = !footnotes.length;
  note.textContent = footnotes.length === 1
    ? 'Verse ' + footnotes[0] + ' is lighter because the ESV and NIV have it only in a footnote.'
    : 'Verses ' + footnotes.join(' and ') + ' are lighter because the ESV and NIV have them only in footnotes.';

  updatePick();
  show('pick-verses');
}

// Tap the first verse, then the last (in either order). After that, a tap starts again.
function tapVerse(verse) {
  const oneChosen = pick.first > 0 && pick.first === pick.last;
  if (oneChosen && verse !== pick.first) {
    pick.first = Math.min(pick.first, verse);
    pick.last = Math.max(pick.last, verse);
  } else {
    pick.first = verse;
    pick.last = verse;
  }
  updatePick();
}

// The chosen passage, like "John 3:16–21", "John 3:16", "John 3" (the whole chapter) or "Jude 3–5"
function pickName() {
  const name = chapterName(pick.book, pick.chapter);
  if (pick.first === 1 && pick.last === VERSES[pick.book][pick.chapter - 1]) return name;
  const verses = pick.first === pick.last ? pick.first : pick.first + '–' + pick.last;
  return BOOKS[pick.book][1] === 1 ? name + ' ' + verses : name + ':' + verses;
}

// Shows what's chosen: the verses shaded (the first and last filled in), and at the
// bottom the passage's name with "Go deeper with AI"
function updatePick() {
  document.querySelectorAll('.verse-grid button').forEach((button, index) => {
    const verse = index + 1;
    button.setAttribute('aria-pressed', String(verse >= pick.first && verse <= pick.last));
    button.classList.toggle('end', verse === pick.first || verse === pick.last);
  });
  const whole = pick.first === 1 && pick.last === VERSES[pick.book][pick.chapter - 1];
  document.querySelector('.whole-chapter').setAttribute('aria-pressed', String(whole));
  document.querySelector('.pick-bar').hidden = !pick.first;
  fill('.pick-choice', pick.first ? pickName() : '');
}

Object.assign(actions, {
  // "Choose from the Bible" on the passage screen
  choose() {
    show('pick-testament');
  },
  'pick-old'() {
    showBooks(false);
  },
  'pick-new'() {
    showBooks(true);
  },
  'pick-whole'() {
    pick.first = 1;
    pick.last = VERSES[pick.book][pick.chapter - 1];
    updatePick();
  },
  // Puts the choice in the typing box and starts the study, as if it were typed
  'pick-go'() {
    const name = pickName();
    document.getElementById('passage-text').value = name;
    startStudy(name);
  },
});


// ---------- Works without reception ----------
// sw.js keeps a copy of the app on the phone, so it opens without reception.
// Writing new questions still needs the internet. See SPEC.md.

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(() => {});   // if it fails, the app works as before
}

// Asks the phone to keep saved studies even when it's short on space. Some phones say no; that's fine.
if (navigator.storage && navigator.storage.persist) {
  navigator.storage.persist().catch(() => {});
}

// The home screen tip isn't needed once the app is opened from the home screen
const fromHomeScreen = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const installTip = document.querySelector('.install-tip');
if (installTip) installTip.hidden = fromHomeScreen;


// ---------- Install help (store plan step 2) ----------
// In Chrome, "Install the app" on the start screen opens Chrome's own install window. Chrome
// offers it with its "beforeinstallprompt" event, which never comes on iPhones, in Firefox or
// inside KakaoTalk, and the window can only open from a tap (Chromium's source code).
// Everywhere else, "Add the app to your home screen" shows the steps for this phone.
// Neither shows once the app is opened from the home screen, or just after it's installed.

let installWindow = null;        // Chrome's offer to install, kept until the button is tapped
let installed = fromHomeScreen;

function updateInstallButtons() {
  document.querySelector('[data-action="install-now"]').hidden = installed || !installWindow;
  document.querySelector('[data-action="install-how"]').hidden = installed || Boolean(installWindow);
}

window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();   // the button shows instead of Chrome's own small banner
  installWindow = event;
  updateInstallButtons();
});

window.addEventListener('appinstalled', () => {
  installed = true;
  installWindow = null;
  updateInstallButtons();
});

updateInstallButtons();

// The steps for this phone, the iPhone's or Android's; on a computer, both. Each starts with
// opening the page in Safari or Chrome, which also covers a link opened inside another app.
function showInstallHelp() {
  const agent = navigator.userAgent;
  const iphone = /iPhone|iPad|iPod/.test(agent);
  const android = /Android/.test(agent);
  document.querySelector('.install-iphone').hidden = android;
  document.querySelector('.install-android').hidden = iphone;
  show('install');
}

Object.assign(actions, {
  // Opens Chrome's install window (each offer opens only once; if it's closed, the steps show instead)
  async 'install-now'() {
    const offer = installWindow;
    if (!offer) return;
    installWindow = null;
    try {
      await offer.prompt();
    } catch (error) {
      // Chrome didn't open it this time
    }
    updateInstallButtons();
  },
  'install-how': showInstallHelp,
});


document.addEventListener('click', (event) => {
  const button = event.target.closest('[data-action]');
  if (button && actions[button.dataset.action]) actions[button.dataset.action]();
});
