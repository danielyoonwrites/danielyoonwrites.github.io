/* ============================================================
   Job search helper
   Three parts, with no AI and no server:
     1. About you: past jobs and limits (saved only in this browser)
     2. Jobs to search for: related job titles, looked up in the
        O*NET tables in data/onet.json
     3. Check a posting: yes/no questions in a fixed order that end
        in "Worth applying", "Maybe" or "Skip"
   Two messages the person can copy into an AI chat they already use:
   one that checks a posting, one that searches for openings.
   Each screen has its own address (the part after #), so the
   phone's Back button goes to the screen before.
   ============================================================ */

(function () {
  'use strict';

  var STORE_KEY = 'job-search-helper';
  var app = document.getElementById('app');


  /* ---------- What's saved (only in this browser) ---------- */

  function blank() {
    return {
      v: 1,
      profile: {
        past: [],     // jobs you've had: { t: the title you picked, o: its O*NET code }
        want: [],     // work you'd like to move toward, the same shape
        state: '',    // the U.S. state you live in
        city: '',     // your city or area (only asked for the search message, for in-person work)
        where: '',    // 'remote', 'near' or 'either'
        travel: '',   // 'none', 'little' or 'fine'
        hours: '',    // 'full', 'part' or 'either'
        cant: [],     // times you can't work
        claims: ''    // your own words about what you've done (only used in the AI message)
      },
      checks: [],     // every posting you've checked
      draft: null     // the check in progress
    };
  }

  var canSave = true;
  var saved = load();

  function load() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (!raw) return blank();
      var data = JSON.parse(raw);
      if (!data || data.v !== 1) return blank();
      var fresh = blank();
      data.profile = Object.assign(fresh.profile, data.profile || {});
      data.checks = Array.isArray(data.checks) ? data.checks : [];
      data.draft = data.draft || null;
      return data;
    } catch (e) {
      canSave = false;
      return blank();
    }
  }

  function save() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(saved));
    } catch (e) {
      canSave = false;
    }
  }


  /* ---------- The O*NET tables (loaded once, when first needed) ---------- */

  var onet = null;
  var onetLoading = null;

  function loadOnet() {
    if (onet) return Promise.resolve(onet);
    if (!onetLoading) {
      onetLoading = fetch('data/onet.json?v=31.0')
        .then(function (r) {
          if (!r.ok) throw new Error('not found');
          return r.json();
        })
        .then(function (data) {
          data.byCode = {};
          data.occ.forEach(function (o, i) { data.byCode[o[0]] = i; });
          onet = data;
          return data;
        })
        .catch(function (e) {
          onetLoading = null;
          throw e;
        });
    }
    return onetLoading;
  }

  /* Finds job titles that contain every word typed, best matches first. */
  function searchTitles(text) {
    var words = text.toLowerCase().split(/[^a-z0-9']+/).filter(Boolean);
    if (!words.length || !onet) return [];
    var whole = words.join(' ');
    var found = [];
    var seen = {};
    function consider(title, occIndex) {
      var low = title.toLowerCase();
      var parts = low.split(/[^a-z0-9']+/);
      var all = words.every(function (w) {
        return parts.some(function (p) { return p.indexOf(w) === 0; });
      });
      if (!all) return;
      var key = low + '|' + occIndex;
      if (seen[key]) return;
      seen[key] = true;
      // 0: the same words; 1: starts with them; 2: has them somewhere
      var rank = low === whole ? 0 : (low.indexOf(whole) === 0 ? 1 : 2);
      found.push({ t: title, i: occIndex, rank: rank });
    }
    onet.titles.forEach(function (row) { consider(row[0], row[1]); });
    onet.occ.forEach(function (o, i) { consider(o[1], i); });
    found.sort(function (a, b) {
      return a.rank - b.rank || a.t.length - b.t.length || a.t.localeCompare(b.t);
    });
    return found.slice(0, 8);
  }

  /* The titles employers use for one occupation (the ones O*NET shows in My Next Move). */
  function commonTitles(occIndex, limit) {
    var out = [];
    onet.titles.forEach(function (row) {
      if (row[1] === occIndex && row[2] === 1 && out.indexOf(row[0]) === -1) out.push(row[0]);
    });
    return out.slice(0, limit);
  }


  /* ---------- Small helpers for building the page ---------- */

  /* el('p', {class: 'note'}, 'words', anotherElement) */
  function el(tag, attrs) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        var v = attrs[k];
        if (v === null || v === undefined || v === false) return;
        if (k === 'class') node.className = v;
        else if (k === 'onclick') node.addEventListener('click', v);
        else if (k === 'oninput') node.addEventListener('input', v);
        else if (k === 'onchange') node.addEventListener('change', v);
        else node.setAttribute(k, v === true ? '' : v);
      });
    }
    for (var i = 2; i < arguments.length; i++) {
      var child = arguments[i];
      if (child === null || child === undefined || child === false) continue;
      if (Array.isArray(child)) {
        child.forEach(function (c) { if (c) node.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
      } else {
        node.appendChild(typeof child === 'string' ? document.createTextNode(child) : child);
      }
    }
    return node;
  }

  function button(cls, words, onclick, extra) {
    return el('button', Object.assign({ type: 'button', class: cls, onclick: onclick }, extra || {}), words);
  }

  function outLink(cls, words, href) {
    return el('a', { class: cls, href: href, target: '_blank', rel: 'noopener noreferrer' }, words);
  }

  function go(path) {
    location.hash = '#/' + path;
  }

  /* Replaces the screen without adding a step for the Back button. */
  function swap(path) {
    location.replace(location.pathname + location.search + '#/' + path);
  }

  function show(nodes) {
    app.textContent = '';
    nodes.forEach(function (n) { if (n) app.appendChild(n); });
    var heading = app.querySelector('h1, h2');
    if (heading) {
      heading.setAttribute('tabindex', '-1');
      heading.focus({ preventScroll: true });
    }
    window.scrollTo(0, 0);
  }

  function today() {
    var d = new Date();
    function two(n) { return (n < 10 ? '0' : '') + n; }
    return d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate());
  }

  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function niceDate(iso) {
    var p = String(iso).split('-');
    return MONTHS[Number(p[1]) - 1] + ' ' + Number(p[2]) + ', ' + p[0];
  }

  function backButton() {
    return button('quiet', 'Back', function () { history.back(); });
  }

  function homeButton() {
    return button('quiet', 'Home', function () { go(''); });
  }


  /* ---------- The words for each limit ---------- */

  var STATES = ['Alabama', 'Alaska', 'Arizona', 'Arkansas', 'California', 'Colorado', 'Connecticut', 'Delaware',
    'District of Columbia', 'Florida', 'Georgia', 'Hawaii', 'Idaho', 'Illinois', 'Indiana', 'Iowa', 'Kansas',
    'Kentucky', 'Louisiana', 'Maine', 'Maryland', 'Massachusetts', 'Michigan', 'Minnesota', 'Mississippi',
    'Missouri', 'Montana', 'Nebraska', 'Nevada', 'New Hampshire', 'New Jersey', 'New Mexico', 'New York',
    'North Carolina', 'North Dakota', 'Ohio', 'Oklahoma', 'Oregon', 'Pennsylvania', 'Rhode Island',
    'South Carolina', 'South Dakota', 'Tennessee', 'Texas', 'Utah', 'Vermont', 'Virginia', 'Washington',
    'West Virginia', 'Wisconsin', 'Wyoming'];

  var WHERE = { remote: 'Remote only', near: 'In person, close to home', either: 'Either one' };
  var TRAVEL = { none: 'No travel at all', little: 'A trip or two a year is fine', fine: 'Travel is fine' };
  var HOURS = { full: 'Full-time', part: 'Part-time', either: 'Either one' };
  var CANT = ['Saturdays', 'Sundays', 'Evenings', 'Overnight', 'Early mornings'];

  function limitsLine() {
    var p = saved.profile;
    var bits = [];
    if (p.state) bits.push(p.state);
    if (p.where) bits.push(WHERE[p.where].toLowerCase());
    if (p.hours && p.hours !== 'either') bits.push(HOURS[p.hours].toLowerCase());
    return bits.join(', ');
  }


  /* ============================================================
     Home
     ============================================================ */

  function homeScreen() {
    var p = saved.profile;
    var jobs = p.past.length + p.want.length;
    var aboutSub = jobs
      ? p.past.concat(p.want).map(function (j) { return j.t; }).join(', ') + (limitsLine() ? '. ' + limitsLine() + '.' : '')
      : 'Your past jobs and your limits. About two minutes.';
    var kept = saved.checks.filter(function (c) { return c.verdict !== 'skip'; }).length;
    var skipped = saved.checks.length - kept;

    function row(name, sub, path) {
      return el('li', null, button('row', [el('span', { class: 'row-name' }, name), el('span', { class: 'row-sub' }, sub)], function () { go(path); }));
    }

    show([
      el('h1', null, 'Job search helper'),
      el('p', null, 'Find job titles to search for, and check a posting against your own limits before you apply.'),
      el('ul', { class: 'rows' },
        row('1. About you', aboutSub, 'about/1'),
        row('2. Jobs to search for', jobs ? 'Job titles related to work you’ve done.' : 'Add a past job first.', 'titles'),
        row('3. Check a posting', saved.draft ? 'You have a check in progress.' : 'A few questions. It ends in apply, maybe or skip.', 'check'),
        row('Your list', saved.checks.length ? kept + ' kept, ' + skipped + ' skipped.' : 'Every posting you check is kept here.', 'list')
      ),
      canSave ? null : el('p', { class: 'note' }, 'This browser isn’t letting the app save, so your answers will be forgotten when you close the page.'),
      button('quiet', 'Erase what’s saved', function () { go('erase'); })
    ]);
  }


  /* ============================================================
     1. About you: eight short screens
     ============================================================ */

  var ABOUT_STEPS = 8;

  function aboutScreen(step) {
    var p = saved.profile;
    var top = el('p', { class: 'label' }, 'About you · ' + step + ' of ' + ABOUT_STEPS);
    function next() { step < ABOUT_STEPS ? go('about/' + (step + 1)) : go('titles'); }

    /* A screen of answers to tap: tapping one saves it and moves on. */
    function choice(question, why, field, options) {
      show([
        top,
        el('h2', null, question),
        why ? el('p', { class: 'why' }, why) : null,
        el('div', null, Object.keys(options).map(function (key) {
          return button('option', options[key], function () {
            p[field] = key;
            save();
            next();
          }, { 'aria-pressed': p[field] === key ? 'true' : 'false' });
        })),
        backButton()
      ]);
    }

    if (step === 1) {
      jobPicker(top, 'What jobs have you had?',
        'Type a job title and pick the closest match. Add up to five.', 'past', next, false);
    } else if (step === 2) {
      jobPicker(top, 'Is there work you’d like to move toward?',
        'This one is up to you. Skip it if you’re not sure.', 'want', next, true);
    } else if (step === 3) {
      var select = el('select', { id: 'state', onchange: function () { p.state = select.value; save(); } },
        el('option', { value: '' }, 'Choose a state'),
        STATES.map(function (s) { return el('option', { value: s, selected: p.state === s }, s); }));
      show([
        top,
        el('h2', null, 'Which state do you live in?'),
        el('p', { class: 'why' }, 'Many remote jobs only hire in some states, so the check asks about yours.'),
        el('label', { for: 'state' }, 'State'),
        select,
        button('primary', 'Continue', next),
        backButton()
      ]);
    } else if (step === 4) {
      choice('Where do you want to work?', null, 'where', WHERE);
    } else if (step === 5) {
      choice('How much travel can you take?', null, 'travel', TRAVEL);
    } else if (step === 6) {
      choice('Full-time or part-time?', null, 'hours', HOURS);
    } else if (step === 7) {
      show([
        top,
        el('h2', null, 'Are there times you can’t work?'),
        el('p', { class: 'why' }, 'Tick any that apply. Leave them all empty if none do.'),
        el('fieldset', null, CANT.map(function (name) {
          var box = el('input', {
            type: 'checkbox', id: 'cant-' + name, checked: p.cant.indexOf(name) !== -1,
            onchange: function () {
              p.cant = CANT.filter(function (n) { return n === name ? box.checked : p.cant.indexOf(n) !== -1; });
              save();
            }
          });
          return el('div', { class: 'tick' }, box, el('label', { for: 'cant-' + name }, name));
        })),
        button('primary', 'Continue', next),
        backButton()
      ]);
    } else {
      var area = el('textarea', { id: 'claims', oninput: function () { p.claims = area.value; save(); } });
      area.value = p.claims;
      show([
        top,
        el('h2', null, 'What have you actually done?'),
        el('p', { class: 'why' }, 'A few lines in your own words, only what’s true. This one is up to you: it is only used if you copy a message for an AI chat.'),
        el('label', { for: 'claims' }, 'Your experience'),
        area,
        button('primary', 'See jobs to search for', next),
        backButton()
      ]);
    }
  }

  /* The job title search, used for past jobs and for work you'd like. */
  function jobPicker(top, question, why, field, next, canSkip) {
    var list = saved.profile[field];
    var input = el('input', { type: 'text', id: 'job', autocomplete: 'off', placeholder: 'For example: cashier' });
    var matches = el('ul', { class: 'matches' });
    var picked = el('ul', { class: 'picked' });
    var status = el('p', { class: 'note', role: 'status' });

    function drawPicked() {
      picked.textContent = '';
      list.forEach(function (job, i) {
        picked.appendChild(el('li', null, el('span', null, job.t),
          button('quiet', 'Remove', function () { list.splice(i, 1); save(); drawPicked(); },
            { 'aria-label': 'Remove ' + job.t })));
      });
      input.disabled = list.length >= 5;
      status.textContent = list.length >= 5 ? 'That’s five. Remove one to add another.' : '';
    }

    function drawMatches() {
      matches.textContent = '';
      var text = input.value.trim();
      if (text.length < 2) { status.textContent = ''; return; }
      loadOnet().then(function () {
        if (input.value.trim() !== text) return;
        var found = searchTitles(text);
        matches.textContent = '';
        status.textContent = found.length ? '' : 'No match. Try a shorter or more common title.';
        found.forEach(function (m) {
          var official = onet.occ[m.i][1];
          matches.appendChild(el('li', null, button('match', [
            el('span', { class: 'row-name' }, m.t),
            m.t === official ? null : el('span', { class: 'row-sub' }, official)
          ], function () {
            var code = onet.occ[m.i][0];
            if (!list.some(function (j) { return j.o === code && j.t === m.t; })) list.push({ t: m.t, o: code });
            save();
            input.value = '';
            matches.textContent = '';
            drawPicked();
            input.focus();
          })));
        });
      }).catch(function () {
        status.textContent = 'The list of job titles didn’t load. Check your connection and try again.';
      });
    }

    input.addEventListener('input', drawMatches);
    show([
      top,
      el('h2', null, question),
      el('p', { class: 'why' }, why),
      picked,
      el('label', { for: 'job' }, 'Job title'),
      input,
      matches,
      status,
      button('primary', 'Continue', next),
      backButton(),
      canSkip ? button('quiet', 'Skip', next) : null
    ]);
    drawPicked();
  }


  /* ============================================================
     2. Jobs to search for
     ============================================================ */

  var titlesJob = 0;     // which of your jobs is showing
  var titlesShown = 5;   // how many related jobs are showing

  function titlesScreen() {
    var p = saved.profile;
    var jobs = p.past.map(function (j) { return { t: j.t, o: j.o, want: false }; })
      .concat(p.want.map(function (j) { return { t: j.t, o: j.o, want: true }; }));

    if (!jobs.length) {
      show([
        el('h2', null, 'Jobs to search for'),
        el('p', null, 'Add a job you’ve had, and this screen will list related job titles to search for.'),
        button('primary', 'Add a past job', function () { go('about/1'); }),
        homeButton()
      ]);
      return;
    }

    show([el('h2', null, 'Jobs to search for'), el('p', null, 'Loading…')]);
    loadOnet().then(function () {
      if (titlesJob >= jobs.length) titlesJob = 0;
      var job = jobs[titlesJob];
      var index = onet.byCode[job.o];
      if (index === undefined) {
        show([
          el('h2', null, 'Jobs to search for'),
          el('p', null, '“' + job.t + '” isn’t in this version of the job list. Remove it in About you and pick it again.'),
          button('primary', 'About you', function () { go('about/1'); }),
          homeButton()
        ]);
        return;
      }
      var related = onet.rel[index].slice();
      if (job.want) related.unshift(index);   // work you want: the job itself comes first
      var same = commonTitles(index, 6).filter(function (t) { return t.toLowerCase() !== job.t.toLowerCase(); });

      show([
        el('h2', null, 'Jobs to search for'),
        jobs.length > 1 ? el('div', { class: 'chips' }, jobs.map(function (j, i) {
          return button('chip', j.t, function () { titlesJob = i; titlesShown = 5; titlesScreen(); },
            { 'aria-pressed': i === titlesJob ? 'true' : 'false' });
        })) : null,
        el('p', null, job.want
          ? 'You want to move toward ' + job.t + '. Here is that work, then work related to it.'
          : 'You’ve worked as ' + job.t + '. People with that background often move into the work below.'),
        !job.want && same.length ? el('p', { class: 'why' }, 'Other names for the same work: ' + same.join(', ') + '.') : null,
        el('div', null, related.slice(0, titlesShown).map(relatedJob)),
        titlesShown < related.length ? button('primary', 'Show more', function () {
          titlesShown = titlesShown < 10 ? 10 : related.length;
          titlesScreen();
        }) : null,
        button('quiet', 'Or have an AI chat search for you', function () { go('search'); }),
        el('p', { class: 'note' }, 'These come from the U.S. Department of Labor’s O*NET® data on related occupations, in its order. It knows where a job often leads, not what you want, so skip any that don’t fit.'),
        el('p', { class: 'note' }, 'Not sure what you want? ', outLink('', 'My Next Move’s free interest quiz', 'https://www.mynextmove.org/explore/ip'), ' (U.S. Department of Labor) suggests careers from 30 questions.'),
        button('primary', 'Check a posting', function () { go('check'); }),
        homeButton()
      ]);
    }).catch(function () {
      show([
        el('h2', null, 'Jobs to search for'),
        el('p', null, 'The list of job titles didn’t load. Check your connection and try again.'),
        button('primary', 'Try again', titlesScreen),
        homeButton()
      ]);
    });
  }

  /* One related job: its name, and inside the fold-out what it is and where to search. */
  function relatedJob(occIndex) {
    var occ = onet.occ[occIndex];
    var zone = onet.zones[String(Math.max(occ[3], 2))];
    var names = commonTitles(occIndex, 5);
    if (!names.length) names = [occ[1]];
    var chosen = names[0];
    var links = el('div');
    var chips = el('div', { class: 'chips' });

    function draw() {
      chips.textContent = '';
      names.forEach(function (name) {
        chips.appendChild(button('chip', name, function () { chosen = name; draw(); },
          { 'aria-pressed': name === chosen ? 'true' : 'false' }));
      });
      links.textContent = '';
      var s = searchLinks(chosen);
      links.appendChild(outLink('go', 'Google', s.google));
      links.appendChild(outLink('go', 'Indeed', s.indeed));
      links.appendChild(outLink('go', 'LinkedIn', s.linkedin));
    }
    draw();

    return el('details', null,
      el('summary', null, occ[1]),
      el('div', { class: 'fold' },
        el('p', null, occ[2]),
        occ[3] && zone ? el('p', { class: 'note' }, 'Preparation, in O*NET’s words: ' + zone[0].replace(/^Job Zone [^:]*: /, '') + '. ' + zone[1]) : null,
        el('p', { class: 'label' }, 'Search with a title employers use'),
        chips,
        links,
        el('p', { class: 'note' }, outLink('', 'About this work on My Next Move', 'https://www.mynextmove.org/profile/summary/' + occ[0]))
      ));
  }

  /* Search addresses for one job title, using your state or "remote". */
  function searchLinks(title) {
    var p = saved.profile;
    var remote = p.where === 'remote';
    var place = remote ? 'remote' : (p.state || '');
    var enc = encodeURIComponent;
    return {
      google: 'https://www.google.com/search?q=' + enc((title + ' jobs ' + place).trim()),
      indeed: 'https://www.indeed.com/jobs?q=' + enc(title) + (place ? '&l=' + enc(place) : ''),
      linkedin: 'https://www.linkedin.com/jobs/search/?keywords=' + enc(remote ? title + ' remote' : title) +
        (p.state ? '&location=' + enc(p.state + ', United States') : '')
    };
  }


  /* ============================================================
     3. Check a posting
     Questions in a fixed order. A "fail" answer stops the check;
     a "warn" answer is kept as something to check first.
     ============================================================ */

  function checkQuestions() {
    var p = saved.profile;
    var here = p.state || 'your state';
    var q = [];

    q.push({
      id: 'open',
      ask: 'Find this job on the employer’s own website. Is it listed there today?',
      why: 'A job board can keep showing a posting after the employer has closed it. The employer’s own careers page is the one to trust.',
      answers: [
        ['Yes, it’s there', 'pass'],
        ['No, it’s gone', 'fail', 'It’s no longer on the employer’s own website.'],
        ['I can’t find the employer’s website', 'warn', 'You couldn’t find the employer’s own website. Make sure the company is real before you share anything.']
      ]
    });

    q.push({
      id: 'scam',
      ask: 'Do any of these fit?',
      signs: [
        'It asks you to pay for anything: training, equipment, a kit, a background check.',
        'It came by text, WhatsApp or Telegram, and you hadn’t applied.',
        'They send a check and ask you to buy things or send money on.',
        'No company is named.',
        'The contact’s email address doesn’t match the employer.',
        'They want your Social Security number or bank details before a real offer.'
      ],
      answers: [
        ['None of these', 'pass'],
        ['Yes, at least one', 'fail', 'It shows a sign of a scam.']
      ]
    });

    q.push({
      id: 'ghost',
      ask: 'Do any of these fit?',
      signs: [
        'It has been posted for months.',
        'It says “always hiring”, “talent pool” or “ongoing”.',
        'It lists no pay and only vague duties.'
      ],
      answers: [
        ['None of these', 'pass'],
        ['Yes, at least one', 'warn', 'It may not be a live opening. Ask the employer whether they’re hiring for it now before you spend long on it.']
      ]
    });

    q.push({
      id: 'state',
      ask: 'Does the employer hire people who live in ' + here + '?',
      why: 'Many remote jobs list the states they hire in. Look near the end of the posting, or on the application form.',
      answers: [
        ['Yes', 'pass'],
        ['No', 'fail', 'It doesn’t hire people who live in ' + here + '.'],
        ['It doesn’t say', 'warn', 'The posting doesn’t say whether it hires in ' + here + '. Ask before you apply.']
      ]
    });

    if (p.where === 'remote') {
      q.push({
        id: 'place',
        ask: 'Is the job fully remote?',
        answers: [
          ['Yes, fully remote', 'pass'],
          ['No, some or all of it is in person', 'fail', 'It isn’t fully remote.'],
          ['It doesn’t say', 'warn', 'The posting doesn’t say whether it’s fully remote. Ask before you apply.']
        ]
      });
    } else {
      q.push({
        id: 'place',
        ask: p.where === 'near' ? 'Is the workplace close enough to get to?' : 'Is it remote, or close enough to get to?',
        answers: [
          ['Yes', 'pass'],
          ['No', 'fail', 'The place doesn’t work for you.'],
          ['It doesn’t say', 'warn', 'The posting doesn’t say where the work is. Ask before you apply.']
        ]
      });
    }

    if (p.travel !== 'fine') {
      q.push({
        id: 'travel',
        ask: 'Does the job include travel?',
        answers: [
          ['No, or it doesn’t mention any', 'pass'],
          p.travel === 'none'
            ? ['A trip or two a year', 'fail', 'It includes travel, and you said none.']
            : ['A trip or two a year', 'pass'],
          ['Regular travel', 'fail', 'It needs regular travel.']
        ]
      });
    }

    if (p.hours === 'full' || p.hours === 'part') {
      var kind = p.hours === 'full' ? 'full-time' : 'part-time';
      q.push({
        id: 'hours',
        ask: 'Is it ' + kind + '?',
        answers: [
          ['Yes', 'pass'],
          ['No', 'fail', 'It isn’t ' + kind + '.'],
          ['It doesn’t say', 'warn', 'The posting doesn’t say whether it’s ' + kind + '. Ask before you apply.']
        ]
      });
    }

    if (p.cant.length) {
      q.push({
        id: 'times',
        ask: 'Does it need you at any of these times?',
        signs: p.cant.slice(),
        answers: [
          ['No', 'pass'],
          ['Only “occasionally” or “as needed”', 'warn', 'It may sometimes need you at a time you can’t work. Ask how often.'],
          ['Yes, regularly', 'fail', 'It needs you at a time you can’t work.'],
          ['It doesn’t say', 'warn', 'The posting doesn’t give the schedule. Ask before you apply.']
        ]
      });
    }

    q.push({
      id: 'need',
      ask: 'Does it require something you don’t have?',
      why: 'For example a license, a degree, a language, or a set number of years in one field. Count only what the posting calls required: “preferred” and “a plus” are not required.',
      answers: [
        ['No, I have what’s required', 'pass'],
        ['I’m close, or not sure', 'warn', 'You’re not sure you meet a requirement. Say plainly what you do have, and don’t stretch it.'],
        ['Yes, something required', 'fail', 'It requires something you don’t have.']
      ]
    });

    q.push({
      id: 'pay',
      ask: 'How does it pay?',
      answers: [
        ['A wage or salary, and it’s enough', 'pass'],
        ['It doesn’t list the pay', 'warn', 'No pay is listed. Ask early.'],
        ['A wage or salary, but too low', 'fail', 'The pay is too low for you.'],
        ['Commission only, or money I’d have to raise', 'fail', 'It doesn’t pay a wage or salary.']
      ]
    });

    return q;
  }

  /* The first screen of a check: which job is it? */
  function checkStartScreen() {
    var d = saved.draft || { title: '', employer: '', link: '', answers: {} };
    var title = el('input', { type: 'text', id: 'c-title', autocomplete: 'off' });
    var employer = el('input', { type: 'text', id: 'c-employer', autocomplete: 'off' });
    var link = el('input', { type: 'url', id: 'c-link', autocomplete: 'off', inputmode: 'url', placeholder: 'https://' });
    title.value = d.title; employer.value = d.employer; link.value = d.link;
    var status = el('p', { class: 'note', role: 'status' });

    function read() {
      return { title: title.value.trim(), employer: employer.value.trim(), link: link.value.trim(), answers: d.answers || {} };
    }

    function before() {
      var address = link.value.trim().toLowerCase();
      if (!address) return null;
      return saved.checks.filter(function (c) { return c.link && c.link.toLowerCase() === address; })[0] || null;
    }

    show([
      el('p', { class: 'label' }, 'Check a posting'),
      el('h2', null, 'Which job is it?'),
      el('label', { for: 'c-title' }, 'Job title'),
      title,
      el('label', { for: 'c-employer' }, 'Employer'),
      employer,
      el('label', { for: 'c-link' }, 'Link to the posting, if you have it'),
      link,
      status,
      button('primary', 'Start the check', function () {
        var now = read();
        if (!now.title || !now.employer) {
          status.textContent = 'Add the job title and the employer first.';
          return;
        }
        var old = before();
        if (old && !status.dataset.warned) {
          status.dataset.warned = 'yes';
          status.textContent = 'You checked this link on ' + niceDate(old.date) + ': ' + verdictWords(old) + ' Tap Start the check again to check it once more.';
          return;
        }
        now.answers = {};
        saved.draft = now;
        save();
        go('check/1');
      }),
      button('quiet', 'Copy a message for an AI chat instead', function () {
        saved.draft = read();
        save();
        go('message');
      }),
      homeButton(),
      saved.profile.state ? null : el('p', { class: 'note' }, 'Tip: fill in About you first, so the questions use your own limits.')
    ]);
  }

  function checkQuestionScreen(number) {
    var d = saved.draft;
    var questions = checkQuestions();
    if (!d || !d.title) { swap('check'); return; }
    var q = questions[number - 1];
    if (!q) { swap('check'); return; }

    show([
      el('p', { class: 'label' }, d.title + ' · ' + number + ' of ' + questions.length),
      el('h2', null, q.ask),
      q.signs ? el('ul', { class: 'signs' }, q.signs.map(function (s) { return el('li', null, s); })) : null,
      q.why ? el('p', { class: 'why' }, q.why) : null,
      el('div', null, q.answers.map(function (a, i) {
        return button('option', a[0], function () {
          d.answers[q.id] = i;
          save();
          if (a[1] === 'fail' || number === questions.length) finishCheck();
          else go('check/' + (number + 1));
        }, { 'aria-pressed': d.answers[q.id] === i ? 'true' : 'false' });
      })),
      backButton()
    ]);
  }

  /* Turns the answers into a verdict and files the posting in your list. */
  function finishCheck() {
    var d = saved.draft;
    var warnings = [];
    var reason = '';
    checkQuestions().some(function (q) {
      var a = q.answers[d.answers[q.id]];
      if (!a) return false;
      if (a[1] === 'warn') warnings.push(a[2]);
      if (a[1] === 'fail') { reason = a[2]; return true; }
      return false;
    });
    var entry = {
      id: String(Date.now()),
      title: d.title, employer: d.employer, link: d.link,
      date: today(),
      verdict: reason ? 'skip' : (warnings.length ? 'maybe' : 'apply'),
      reason: reason,
      warnings: reason ? [] : warnings,
      applied: null
    };
    saved.checks.unshift(entry);
    saved.draft = null;
    save();
    swap('result/' + entry.id);
  }

  function verdictWords(c) {
    if (c.verdict === 'skip') return 'Skip. ' + c.reason;
    if (c.verdict === 'maybe') return 'Maybe. Check ' + (c.warnings.length === 1 ? 'one thing' : c.warnings.length + ' things') + ' first.';
    return 'Worth applying.';
  }

  function resultScreen(id) {
    var c = saved.checks.filter(function (x) { return x.id === id; })[0];
    if (!c) { swap(''); return; }
    var head = c.verdict === 'skip' ? 'Skip this one' : (c.verdict === 'maybe' ? 'Maybe: check these first' : 'Worth applying');
    show([
      el('p', { class: 'label' }, c.title + ' · ' + c.employer),
      el('h2', { class: 'verdict' }, head),
      c.verdict === 'skip' ? el('p', null, c.reason) : null,
      c.verdict === 'maybe' ? el('ul', { class: 'signs' }, c.warnings.map(function (w) { return el('li', null, w); })) : null,
      c.verdict === 'apply' ? el('p', null, 'Nothing in your answers rules it out. Apply on the employer’s own website.') : null,
      el('p', { class: 'note' }, c.verdict === 'skip'
        ? 'It’s in your list under Skipped, with the reason, so you won’t check it twice.'
        : 'It’s saved in your list.'),
      button('primary', 'Check another posting', function () { go('check'); }),
      button('quiet', 'Your list', function () { go('list'); }),
      homeButton()
    ]);
  }


  /* ============================================================
     The message for an AI chat (the free hand-off)
     ============================================================ */

  /* Your limits, one line each, the way both messages state them. */
  function limitLines(forSearch) {
    var p = saved.profile;
    var city = p.city.trim();
    var lines = [];
    lines.push('- I live in ' + (p.state || '[my state]') + '.' + (forSearch && city && p.where !== 'remote' ? ' My city or area: ' + city + '.' : ''));
    if (p.where === 'remote') lines.push('- Where: remote only.');
    if (p.where === 'near') lines.push('- Where: in person, close to where I live.');
    if (p.where === 'either') lines.push('- Where: remote, or in person close to where I live.');
    if (forSearch && p.where !== 'remote' && !city) lines.push('- I haven\'t told you my city. Ask me for it before you search.');
    if (p.travel === 'none') lines.push('- Travel: none.');
    if (p.travel === 'little') lines.push('- Travel: close to none. One or two short trips a year at most.');
    if (p.hours === 'full') lines.push('- Hours: full-time.');
    if (p.hours === 'part') lines.push('- Hours: part-time.');
    if (p.cant.length) lines.push('- Times I can\'t work: ' + p.cant.join(', ') + '.');
    lines.push('- Pay: a wage or salary paid by the employer. Not commission only, and not money I would have to raise myself.');
    return lines;
  }

  /* The checks, in the checklist's order. Both messages use the same ones. */
  function checkSteps() {
    return [
      'Open today? Open the posting on the employer\'s own website or its own application system, not a job board\'s copy. Tell me the address you opened and whether the job is still open.',
      'Scam signs. Any one of these is a Fail: it asks me to pay for anything; the job reached me by text, WhatsApp or Telegram; they send a check and ask me to buy things or send money on; no company is named; a contact email address doesn\'t match the employer; it wants my Social Security number or bank details before a real offer.',
      'Ghost-job signs. Don\'t fail the job for these; warn me and keep going: it has been posted for months; it is a "pool", "continuous" or "ongoing" posting; it gives no pay and only vague duties.',
      'Does it hire people who live in my state? Many remote jobs list the states they hire in.',
      'Place: does it fit my "Where" limit?',
      'Travel.',
      'Hours and days. If the posting only says "occasionally" or "as needed", don\'t fail it: pass it and warn me.',
      'Requirements: list each thing the posting calls required, and say whether what I told you above covers it. A required license, language or number of years in a specific field that I don\'t have is a Fail. Don\'t stretch my experience to make it fit. If what I told you doesn\'t settle a requirement, write "Ask me".',
      'Pay.'
    ];
  }

  /* The message that asks an AI chat to check one posting. */
  function buildMessage() {
    var p = saved.profile;
    var d = saved.draft || {};
    var lines = [];
    lines.push('Check one job posting for me. Be strict and honest: I would rather hear "I couldn\'t check this" than a guess.');
    lines.push('');
    lines.push('THE JOB');
    if (d.title || d.employer) lines.push((d.title || 'Job') + (d.employer ? ' at ' + d.employer : ''));
    lines.push('Link: ' + (d.link || 'PASTE THE JOB LINK HERE'));
    lines.push('If you can\'t open the link, say so and stop. I\'ll paste the posting\'s text instead.');
    lines.push('');
    lines.push('MY LIMITS');
    lines = lines.concat(limitLines(false));
    lines.push('');
    if (p.past.length) {
      lines.push('JOBS I\'VE HAD');
      p.past.forEach(function (j) { lines.push('- ' + j.t); });
      lines.push('');
    }
    if (p.claims.trim()) {
      lines.push('WHAT I CAN HONESTLY CLAIM');
      lines.push(p.claims.trim());
      lines.push('');
    }
    lines.push('HOW TO CHECK, in this order. Stop at the first Fail and tell me.');
    checkSteps().forEach(function (step, i) { lines.push((i + 1) + '. ' + step); });
    lines.push('');
    lines.push('RULES');
    lines.push('- Use only what the posting and the employer\'s own pages say. Put the posting\'s own words in quotation marks.');
    lines.push('- If the posting doesn\'t say, write "Not stated". Never guess.');
    lines.push('- If you couldn\'t open a page, write "Couldn\'t open" and tell me how to check it myself.');
    lines.push('- Mark your own opinions "(my judgment)".');
    lines.push('- Don\'t write a cover letter or anything I didn\'t ask for.');
    lines.push('');
    lines.push('ANSWER IN THIS SHAPE');
    lines.push('Verdict: Worth applying / Maybe / Skip, with one sentence saying why.');
    lines.push('Then a table with three columns: Check | Pass, Warning, Fail, Not stated, Ask me or Couldn\'t open | The fact, and where you saw it.');
    lines.push('Then: up to three things I should check myself before applying.');
    return lines.join('\n');
  }

  /* Related work for the search message: the first three related occupations for each
     past job, in O*NET's order, eight at most. Needs the O*NET tables to be loaded. */
  function relatedIdeas() {
    var p = saved.profile;
    var mine = {};
    p.past.concat(p.want).forEach(function (j) { mine[j.o] = true; });
    var out = [];
    p.past.forEach(function (job) {
      var index = onet.byCode[job.o];
      if (index === undefined) return;
      var taken = 0;
      onet.rel[index].forEach(function (r) {
        var occ = onet.occ[r];
        if (taken >= 3 || out.length >= 8 || mine[occ[0]] || out.indexOf(occ[1]) !== -1) return;
        out.push(occ[1]);
        taken++;
      });
    });
    return out;
  }

  /* The message that asks an AI chat to search for openings. `ideas` is the related
     work to offer it (empty when the O*NET tables didn't load). */
  function buildSearchMessage(ideas) {
    var p = saved.profile;
    var lines = [];
    lines.push('Search for job openings for me. Be strict and honest: I would rather hear "I couldn\'t check this" than a guess.');
    lines.push('If you can\'t search the web and open pages in this chat, say so now and stop.');
    lines.push('');
    lines.push('WHAT I\'M LOOKING FOR');
    if (p.want.length) {
      lines.push('Work I\'d like to move toward:');
      p.want.forEach(function (j) { lines.push('- ' + j.t); });
    }
    if (p.past.length) {
      lines.push('Jobs I\'ve had:');
      p.past.forEach(function (j) { lines.push('- ' + j.t); });
    }
    if (ideas.length) {
      lines.push('Related work, from the U.S. Department of Labor\'s O*NET data. These are only ideas: use the ones that fit what I\'ve told you, and skip the rest.');
      ideas.forEach(function (name) { lines.push('- ' + name); });
    }
    if (!p.want.length && !p.past.length) lines.push('[Tell the chat what work you want.]');
    lines.push('Search in the order above. Employers use many names for the same work, so try other titles for it too.');
    lines.push('');
    lines.push('MY LIMITS');
    lines = lines.concat(limitLines(true));
    lines.push('');
    if (p.claims.trim()) {
      lines.push('WHAT I CAN HONESTLY CLAIM');
      lines.push(p.claims.trim());
      lines.push('');
    }
    lines.push('HOW TO SEARCH');
    lines.push('1. Look for openings that are open now. A job board is only a lead: the employer\'s own careers page or its own application system is where a job counts.');
    lines.push('2. Open each posting there. If you can\'t open it there, put it under "Couldn\'t open" with its link, say nothing else about it, and go on to the next one.');
    lines.push('3. Check each posting you opened, in this order, and drop it at the first Fail:');
    checkSteps().forEach(function (step, i) { lines.push('   ' + 'abcdefghi'.charAt(i) + '. ' + step); });
    lines.push('4. Stop when five jobs have passed, or when you have opened twenty postings, whichever comes first. If most pages won\'t open for you, tell me so plainly.');
    lines.push('');
    lines.push('RULES');
    lines.push('- Never make up a job, an employer or a link. For every job, give the exact address you opened.');
    lines.push('- Use only what the posting and the employer\'s own pages say. Put the posting\'s own words in quotation marks.');
    lines.push('- If the posting doesn\'t say, write "Not stated". Never guess.');
    lines.push('- Mark your own opinions "(my judgment)".');
    lines.push('- Don\'t apply for me, and don\'t write a cover letter or anything I didn\'t ask for.');
    lines.push('');
    lines.push('ANSWER IN THIS SHAPE');
    lines.push('1. Jobs that passed, best first, five at most. For each: the title, the employer, the address you opened, the pay, hours and place in the posting\'s own words, one sentence on why it fits, any warnings, and what I should check myself.');
    lines.push('2. Close calls you dropped: each with the one fact that decided it.');
    lines.push('3. Couldn\'t open: leads you found but couldn\'t open on the employer\'s own site, with their links.');
    lines.push('4. A count: how many postings you opened, how many passed, how many you dropped.');
    lines.push('If nothing passed, say so. Don\'t fill the list with jobs that failed.');
    return lines.join('\n');
  }

  /* A read-only box holding a message, and the button that copies it.
     `getText` is asked at the moment of the tap, so the box can change first. */
  function copyButton(area, status, getText) {
    return button('primary', 'Copy the message', function () {
      function done() { status.textContent = 'Copied. Paste it into your AI chat.'; }
      function byHand() {
        area.focus();
        area.select();
        try { document.execCommand('copy') ? done() : (status.textContent = 'Select the words in the box and copy them.'); }
        catch (e) { status.textContent = 'Select the words in the box and copy them.'; }
      }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(getText()).then(done, byHand);
      else byHand();
    });
  }

  function messageScreen() {
    var text = buildMessage();
    var area = el('textarea', { id: 'msg', readonly: true });
    area.value = text;
    var status = el('p', { class: 'note', role: 'status' });
    show([
      el('p', { class: 'label' }, 'Check a posting'),
      el('h2', null, 'A message for an AI chat'),
      el('p', null, 'Copy this and paste it into the AI chat you already use. It asks the chat to read the posting and check it against your limits.'),
      el('p', { class: 'why' }, 'An AI chat can be wrong. Open the posting yourself before you apply.'),
      copyButton(area, status, function () { return text; }),
      status,
      el('label', { for: 'msg' }, 'The message'),
      area,
      backButton(),
      homeButton()
    ]);
  }

  /* The search message's screen. In-person work needs a city, so it asks for one here. */
  function searchMessageScreen() {
    var p = saved.profile;
    if (!p.past.length && !p.want.length) {
      show([
        el('h2', null, 'Have an AI chat search for you'),
        el('p', null, 'Add a job you’ve had first, so the message can say what to search for.'),
        button('primary', 'Add a past job', function () { go('about/1'); }),
        homeButton()
      ]);
      return;
    }

    function draw(ideas) {
      var area = el('textarea', { id: 'msg', readonly: true });
      area.value = buildSearchMessage(ideas);
      var status = el('p', { class: 'note', role: 'status' });
      var city = null;
      if (p.where !== 'remote') {
        city = el('input', {
          type: 'text', id: 'city', autocomplete: 'off',
          oninput: function () {
            p.city = city.value;
            save();
            area.value = buildSearchMessage(ideas);
            status.textContent = '';
          }
        });
        city.value = p.city;
      }
      show([
        el('p', { class: 'label' }, 'Jobs to search for'),
        el('h2', null, 'Have an AI chat search for you'),
        el('p', null, 'Copy this and paste it into an AI chat that can search the web. It asks the chat to find openings, open each one on the employer’s own website, and check it against your limits.'),
        el('p', { class: 'why' }, 'An AI chat can be wrong, and it can make up a job. Open every link it gives you. If a link doesn’t show the job on the employer’s own website, drop that job.'),
        city ? el('label', { for: 'city' }, 'Your city or area, for in-person work') : null,
        city,
        copyButton(area, status, function () { return area.value; }),
        status,
        el('label', { for: 'msg' }, 'The message'),
        area,
        el('p', { class: 'note' }, 'When the chat answers, run “Check a posting” here on each job before you apply.'),
        button('quiet', 'Check a posting', function () { go('check'); }),
        backButton(),
        homeButton()
      ]);
    }

    show([el('h2', null, 'Have an AI chat search for you'), el('p', null, 'Loading…')]);
    loadOnet().then(function () { draw(relatedIdeas()); }, function () { draw([]); });
  }


  /* ============================================================
     Your list
     ============================================================ */

  var listAll = false;   // show every kept posting, or just the newest five

  function listScreen() {
    var kept = saved.checks.filter(function (c) { return c.verdict !== 'skip'; });
    var skipped = saved.checks.filter(function (c) { return c.verdict === 'skip'; });

    function entry(c) {
      var redraw = listScreen;
      return el('details', null,
        el('summary', null, c.title + ' · ' + c.employer),
        el('div', { class: 'fold' },
          el('p', null, verdictWords(c)),
          c.verdict === 'maybe' ? el('ul', { class: 'signs' }, c.warnings.map(function (w) { return el('li', null, w); })) : null,
          el('p', { class: 'note' }, 'Checked ' + niceDate(c.date) + '.' + (c.applied ? ' Applied ' + niceDate(c.applied) + '.' : '')),
          c.link && /^https?:\/\//i.test(c.link) ? el('p', null, outLink('', 'Open the posting', c.link)) : null,
          c.verdict !== 'skip' && !c.applied ? button('quiet', 'I applied', function () { c.applied = today(); save(); redraw(); }) : null,
          button('quiet', 'Remove', function () {
            saved.checks = saved.checks.filter(function (x) { return x.id !== c.id; });
            save();
            redraw();
          }, { 'aria-label': 'Remove ' + c.title })
        ));
    }

    if (!saved.checks.length) {
      show([
        el('h2', null, 'Your list'),
        el('p', null, 'Nothing yet. Every posting you check is kept here, with the answer.'),
        button('primary', 'Check a posting', function () { go('check'); }),
        homeButton()
      ]);
      return;
    }

    var showing = listAll ? kept : kept.slice(0, 5);
    show([
      el('h2', null, 'Your list'),
      el('p', { class: 'label' }, 'Kept · ' + kept.length),
      kept.length ? el('div', null, showing.map(entry)) : el('p', { class: 'note' }, 'None yet.'),
      kept.length > showing.length ? button('quiet', 'Show all ' + kept.length, function () { listAll = true; listScreen(); }) : null,
      skipped.length ? el('p', { class: 'label spaced' }, 'Skipped · ' + skipped.length) : null,
      skipped.length ? el('details', null,
        el('summary', null, 'Show what you skipped, and why'),
        el('div', { class: 'fold' }, skipped.map(entry))) : null,
      button('primary', 'Check a posting', function () { go('check'); }),
      homeButton()
    ]);
  }


  /* ============================================================
     Erase
     ============================================================ */

  function eraseScreen() {
    show([
      el('h2', null, 'Erase what’s saved'),
      el('p', null, 'This removes your answers and your list from this browser. It can’t be undone.'),
      button('primary', 'Erase everything', function () {
        try { localStorage.removeItem(STORE_KEY); } catch (e) { /* nothing was saved */ }
        saved = blank();
        swap('');
      }),
      backButton()
    ]);
  }


  /* ---------- Which screen to show, from the address after # ---------- */

  function route() {
    var parts = location.hash.replace(/^#\/?/, '').split('/');
    var name = parts[0];
    var arg = parts[1];
    if (name === 'about') {
      var step = Math.min(Math.max(parseInt(arg, 10) || 1, 1), ABOUT_STEPS);
      aboutScreen(step);
    } else if (name === 'titles') {
      titlesScreen();
    } else if (name === 'check') {
      if (arg) checkQuestionScreen(parseInt(arg, 10) || 1);
      else checkStartScreen();
    } else if (name === 'result') {
      resultScreen(arg);
    } else if (name === 'message') {
      messageScreen();
    } else if (name === 'search') {
      searchMessageScreen();
    } else if (name === 'list') {
      listScreen();
    } else if (name === 'erase') {
      eraseScreen();
    } else {
      homeScreen();
    }
  }

  window.addEventListener('hashchange', route);
  route();
})();
