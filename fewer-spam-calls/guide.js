// Fewer spam calls: shows one screen at a time.
// First three questions (phone, phone company, state), then only the steps that match
// the answers, then "You're all set."
// Nothing is saved or sent anywhere. The answers are forgotten when the page closes.

(function () {
  var answers = {};   // for example { phone: 'iphone', carrier: 'verizon', state: 'ca' }
  var answerWords = {}; // the button's words for each answer, for the panel on a computer
  var history = [];   // screens visited, so Back can go to the one before
  var steps = [];     // the steps that match the answers, in order
  var stepIndex = 0;  // which of those steps is showing

  var screens = Array.prototype.slice.call(document.querySelectorAll('[data-screen]'));
  var allSteps = Array.prototype.slice.call(document.querySelectorAll('[data-step]'));
  var stepButtons = document.querySelector('.step-buttons');
  var questionOrder = ['question-phone', 'question-carrier', 'question-state'];
  var questionNames = ['phone', 'carrier', 'state'];

  var progressLabel = document.getElementById('progress-label');
  var progressBar = document.getElementById('progress-bar');
  var journeyAnswers = document.getElementById('journey-answers');
  var journeySteps = document.getElementById('journey-steps');
  var recapList = document.getElementById('recap-list');
  var statePick = document.getElementById('state-pick');
  var stateMissing = document.getElementById('state-missing');
  var stateSources = Array.prototype.slice.call(document.querySelectorAll('.sources li[data-state]'));

  // A step's title, from its heading
  function titleOf(step) {
    return step.querySelector('h2').textContent;
  }

  // The bar under "Question 1 of 3": one piece per question or step.
  // Pieces before this one are filled, this one is darker, the rest are empty.
  function drawBar(count, current) {
    progressBar.innerHTML = '';
    for (var i = 0; i < count; i++) {
      var piece = document.createElement('span');
      if (i < current) piece.className = 'filled';
      if (i === current) piece.className = 'current';
      progressBar.appendChild(piece);
    }
  }

  // Updates the words and bar at the top, and the panel on a computer
  function updateProgress(screen) {
    var q = questionOrder.indexOf(screen.id);
    var s = steps.indexOf(screen);

    if (q !== -1) {
      progressLabel.textContent = 'Question ' + (q + 1) + ' of 3';
      drawBar(3, q);
    } else if (s !== -1) {
      progressLabel.textContent = 'Step ' + (s + 1) + ' of ' + steps.length;
      drawBar(steps.length, s);
    }

    // Panel on a computer: your answers so far
    questionNames.forEach(function (name, i) {
      var row = journeyAnswers.querySelector('[data-for="' + name + '"]');
      row.querySelector('.journey-value').textContent = answers[name] ? answerWords[name] : '';
      row.classList.toggle('now', i === q);
      row.classList.toggle('done', Boolean(answers[name]) && i !== q);
    });

    // Panel on a computer: your steps, once the questions are done
    var rows = journeySteps.querySelectorAll('li[data-step-row]');
    Array.prototype.forEach.call(rows, function (row, i) {
      row.classList.toggle('now', i === s);
      row.classList.toggle('done', screen.id === 'finished' || (s !== -1 && i < s));
    });
  }

  // Shows one screen, hides the rest, and moves the reader to its heading
  function show(screen, remember) {
    if (remember !== false) {
      var current = document.querySelector('[data-screen].active');
      if (current) history.push(current);
    }
    screens.forEach(function (s) { s.classList.remove('active'); });
    screen.classList.add('active');
    stepButtons.classList.toggle('active', screen.hasAttribute('data-step'));
    // Hide the welcome once the questions are done; hide the bar on the last screen
    document.body.classList.toggle('answered', screen.hasAttribute('data-step') || screen.id === 'finished');
    document.body.classList.toggle('finished', screen.id === 'finished');
    updateProgress(screen);
    window.scrollTo(0, 0);
    var heading = screen.querySelector('h2');
    if (heading) heading.focus({ preventScroll: true });
  }

  // Does this step match the answers? Steps with no data-phone, data-carrier
  // or data-state are for everyone.
  function matches(step) {
    var phone = step.getAttribute('data-phone');
    var carrier = step.getAttribute('data-carrier');
    var state = step.getAttribute('data-state');
    if (phone && phone !== answers.phone) return false;
    if (carrier && carrier !== answers.carrier) return false;
    if (state && state !== answers.state) return false;
    return true;
  }

  // Once the three questions are answered: pick the steps, and list them
  // in the panel on a computer and on the last screen.
  function chooseSteps() {
    steps = allSteps.filter(matches);
    // The sources list shows only this person's state, out of the states with their own step
    stateSources.forEach(function (source) {
      source.hidden = source.getAttribute('data-state') !== answers.state;
    });
    allSteps.forEach(function (step) {
      // "matched" marks the steps that "Print my steps" prints
      step.classList.toggle('matched', steps.indexOf(step) !== -1);
    });
    journeySteps.innerHTML = '';
    recapList.innerHTML = '';
    steps.forEach(function (step) {
      var row = document.createElement('li');
      row.setAttribute('data-step-row', '');
      row.textContent = titleOf(step);
      journeySteps.appendChild(row);

      var item = document.createElement('li');
      item.textContent = titleOf(step);
      recapList.appendChild(item);
    });
  }

  function showStep(index) {
    stepIndex = index;
    show(steps[index]);
  }

  // Answer buttons (questions 1 and 2): save the answer, go to the next question
  document.querySelectorAll('[data-question]').forEach(function (button) {
    button.addEventListener('click', function () {
      var name = button.getAttribute('data-question');
      answers[name] = button.getAttribute('data-answer');
      answerWords[name] = button.textContent;
      var screen = button.closest('[data-screen]');
      show(document.getElementById(questionOrder[questionOrder.indexOf(screen.id) + 1]));
    });
  });

  // Question 3: the state drop-down, then "Next". Choosing a state doesn't move on
  // by itself, so nobody is carried off while still scrolling the list.
  statePick.addEventListener('change', function () {
    stateMissing.hidden = true;
  });
  document.querySelector('[data-state-next]').addEventListener('click', function () {
    if (!statePick.value) {
      stateMissing.hidden = false;
      statePick.focus();
      return;
    }
    answers.state = statePick.value;
    answerWords.state = statePick.options[statePick.selectedIndex].textContent;
    chooseSteps();
    showStep(0);
  });

  // "Done, next step"
  document.querySelector('[data-next]').addEventListener('click', function () {
    if (stepIndex + 1 < steps.length) {
      showStep(stepIndex + 1);
    } else {
      show(document.getElementById('finished'));
    }
  });

  // Back buttons: go to the screen before this one
  document.querySelectorAll('[data-back]').forEach(function (button) {
    button.addEventListener('click', function () {
      var previous = history.pop();
      if (!previous) return;
      if (previous.hasAttribute('data-step')) stepIndex = steps.indexOf(previous);
      show(previous, false);
    });
  });

  // "Print my steps": opens the phone's or computer's print window.
  // The print styles (in style.css) print only this person's steps and the sources.
  var sources = document.querySelector('.sources');
  var sourcesWereOpen = false;
  document.querySelector('[data-print]').addEventListener('click', function () {
    window.print();
  });
  window.addEventListener('beforeprint', function () {
    sourcesWereOpen = sources.open;
    sources.open = true;
  });
  window.addEventListener('afterprint', function () {
    sources.open = sourcesWereOpen;
  });

  // "Start over"
  document.querySelector('[data-restart]').addEventListener('click', function () {
    answers = {};
    answerWords = {};
    history = [];
    steps = [];
    journeySteps.innerHTML = '<li class="journey-later">These show after the three questions.</li>';
    allSteps.forEach(function (step) { step.classList.remove('matched'); });
    statePick.value = '';
    stateMissing.hidden = true;
    show(document.getElementById('question-phone'), false);
  });

  // Start with the first question
  show(document.getElementById('question-phone'), false);
})();
