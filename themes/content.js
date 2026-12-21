/* The words every theme shows.

   They are the same words as the Home page (../index.html) and the About page
   (../about.html), kept exactly: Dan's opening, the three "Start here" posts, the
   three projects, and everything on About.
   When Home or About changes, change this file too, then run
   `node themes/tests/check.mjs` (it compares them).

   Each theme reads this one file, so the words are written down once. */
window.SITE = {
  name: 'Daniel Yoon',
  kicker: 'Writer · I build apps with AI · Southern California',

  /* Dan's opening, one sentence at a time. Joined with spaces, it is the
     paragraph on Home, word for word. */
  intro: [
    'Korean American dad.',
    'Professional overthinker, amateur life-enjoyer, tired parent of two toddlers.',
    'I write about mental health, and I build apps with AI to help with everyday things, for me and for people I know.'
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

  /* The About page (../about.html), word for word: its paragraphs, the list of where to
     find his work, and the note with his email. A theme shows these itself, in its own look,
     so "About" never leaves the theme (Dan's ask, December 21, 2026).
     "inside" marks a link that, in a theme, goes to the theme's own part of that name
     instead of out to the regular page. */
  about: {
    title: 'About',
    paragraphs: [
      'I’m Daniel Yoon. I build apps with AI, for me and for people I know: a video editor with no music button, a way to sort too many options into Focus, Park, or Cut, and a Bible reader where my church keeps its own notes. The rest are on the Projects page.',
      'The AI writes the code. I decide what each app does, what it leaves out, and who it’s for. When my first spam-call guide was too much for seniors, I changed it to show only the steps that fit. For every project, the Projects page gives the problem, what I decided and the trade-off.',
      'For about twelve years I’ve pastored and preached, mostly to young adults in the church. I earned my MDiv at Talbot School of Theology and studied psychology in undergrad. I write about mental health in my newsletter, The Shy Korean. I’m a Korean American husband and dad of two toddlers in Southern California.'
    ],
    findTitle: 'Where to find my work',
    find: [
      { label: 'Apps I’ve built', text: 'Projects', url: '../projects.html', inside: 'projects' },
      { label: 'Code', text: 'github.com/danielyoonwrites', url: 'https://github.com/danielyoonwrites' },
      { label: 'The Shy Korean', text: 'thingsdandoes.substack.com', url: 'https://thingsdandoes.substack.com' }
    ],
    helloTitle: 'Say hello',
    helloLine: 'I’d love to hear from you about anything I’ve built or written.',
    email: 'thingsdanwrites@gmail.com'
  },

  /* Where the way out of every theme leads. */
  pages: {
    home: '../index.html'
  }
};

/* A small helper the themes share: make an element in one line.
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

/* True when the visitor's device asks for less motion. Each theme then shows a still version. */
window.wantsStill = function () {
  return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
};
