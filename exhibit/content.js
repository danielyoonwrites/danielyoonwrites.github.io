/* The words every room shows.

   They are the same words as the Home page (../index.html), kept exactly:
   Dan's opening, the three "Start here" posts and the three projects.
   When Home changes, change this file too, then run
   `node exhibit/tests/check.mjs` (it compares the two).

   Each room reads this one file, so the words are written down once. */
window.SITE = {
  name: 'Daniel Yoon',
  kicker: 'Writer · I build apps with AI · Southern California',

  /* Dan's opening, one sentence at a time. Joined with spaces, it is the
     paragraph on Home, word for word. */
  intro: [
    'Korean American dad.',
    'Professional overthinker, amateur life-enjoyer, tired parent of two toddlers.',
    'I write the things Asians usually don’t say out loud, especially about mental health.',
    'And I build apps with AI to help with little things in my everyday life.'
  ],

  writingNote: 'From The Shy Korean, my newsletter on Substack.',
  posts: [
    {
      tag: 'Most read',
      title: 'Relearning wonder',
      url: 'https://thingsdandoes.substack.com/p/relearning-wonder',
      opening: 'Recently while my wife was putting balm on our daughter’s face, our daughter was fixated with the lid from the container. She stared at it from multiple angles, flipped it upside down, grabbed it in many different ways, and would not give it back: she was captivated.'
    },
    {
      tag: '',
      title: 'When an overthinker examines life',
      url: 'https://thingsdandoes.substack.com/p/joy-for-the-overthinker',
      opening: '“The unexamined life is not worth living.” Socrates (according to Plato). This is one of the most famous quotes in philosophy … I personally agree with Socrates.'
    },
    {
      tag: '',
      title: 'Letting go of the life you love so you can love life',
      url: 'https://thingsdandoes.substack.com/p/letting-go-of-the-life-you-love-so',
      opening: 'I have been thinking about what I wrote in my previous post, “When an overthinker examines life,” specifically about what it would mean to examine life like a poet rather than a logician.'
    }
  ],
  readLabel: 'Read on Substack',

  projects: [
    {
      key: 'bearings',
      label: 'Web app',
      name: 'Bearings',
      line: 'Name what matters most, then sort every option into Focus, Park, or Cut.',
      url: '../bearings/',
      open: 'Open Bearings',
      image: '../images/projects/bearings.webp'
    },
    {
      key: 'commentary',
      label: 'Web app · For my church',
      name: 'Shared Bible commentary',
      line: 'A Bible reader where a church keeps its own notes beside the text.',
      url: 'https://margin-gold-nu.vercel.app',
      open: 'Open the commentary',
      image: '../images/projects/commentary.webp'
    },
    {
      key: 'video-editor',
      label: 'Web app · In progress',
      name: 'Video editor',
      line: 'A phone video editor: Korean-style looks, lighting, clearer sound, text, trim and speed.',
      url: '../video-editor/',
      open: 'Open the video editor',
      image: '../images/projects/video-editor.webp'
    }
  ],

  /* Where the links in every room lead. */
  pages: {
    doors: './',
    home: '../index.html',
    writing: '../writing.html',
    projects: '../projects.html',
    about: '../about.html'
  }
};

/* A small helper the rooms share: make an element in one line.
   make('a', { class: 'x', href: '…' }, 'words', anotherElement) */
window.make = function (tag, attrs) {
  var node = document.createElement(tag);
  var name, i, child;
  if (attrs) {
    for (name in attrs) {
      if (attrs[name] === null || attrs[name] === undefined || attrs[name] === false) continue;
      if (name === 'class') node.className = attrs[name];
      else node.setAttribute(name, attrs[name]);
    }
  }
  for (i = 2; i < arguments.length; i++) {
    child = arguments[i];
    if (child === null || child === undefined || child === false) continue;
    node.appendChild(typeof child === 'string' ? document.createTextNode(child) : child);
  }
  return node;
};

/* True when the visitor's device asks for less motion. Each room then shows a still version. */
window.wantsStill = function () {
  return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
};
