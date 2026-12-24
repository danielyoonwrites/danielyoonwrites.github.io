/* The words every theme shows.

   They are the same words as the Home page (../index.html), kept exactly:
   Dan's opening, the three "Start here" posts and the three projects.
   When Home changes, change this file too, then run
   `node themes/tests/check.mjs` (it compares the two).

   Each theme reads this one file, so the words are written down once. */
window.SITE = {
  name: 'Daniel Yoon',
  kicker: 'Writer · I build apps with AI · Southern California',

  /* Dan's opening, one sentence at a time. Joined with spaces, it is the
     paragraph on Home, word for word. */
  intro: [
    'Korean American dad.',
    'Professional overthinker, amateur life-enjoyer, tired parent.',
    'I write about mental health, and I build apps with AI to help with everyday things, for me and for people I know.'
  ],

  /* The work he has done: the smaller paragraph under the opening on Home, one
     sentence at a time. Each theme shows it right after the opening. */
  work: [
    'For four years I worked on the web content team at Extron, which makes audiovisual equipment.',
    'I built about 40 new product pages, looked after more than 100, and checked the names, photos, and links before they went live.',
    'My favorite kind of work is taking something confusing and making it easy to use.'
  ],

  writingNote: 'From The Shy Korean, my newsletter on Substack.',
  posts: [
    {
      tag: 'Most read',
      title: 'Relearning wonder',
      url: 'https://thingsdandoes.substack.com/p/relearning-wonder',
      opening: 'Recently, while my wife was applying balm to our daughter’s face, our daughter became fascinated with the lid of the container. She turned it over, examined it from different angles, tried holding it in different ways, and refused to give it back. She was captivated.'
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
      key: 'project-planner',
      label: 'Planning app · For anyone with a deadline',
      name: 'Assistant to the Project Manager',
      line: 'Turn a to-do list into a day‑by‑day plan, and see if you’ll finish on time.',
      url: '../project-planner/',
      open: 'Open the planner',
      image: '../images/projects/project-planner.webp'
    },
    {
      key: 'my-buena-park',
      label: 'Web app · Unofficial',
      name: 'My Buena Park',
      line: 'Find who to call, when the next bus is due, and if a holiday moved trash day.',
      url: '../my-buena-park/',
      open: 'Open My Buena Park',
      image: '../images/projects/my-buena-park.webp',
      /* This picture shows a photo by someone else, and the photo's license asks for a credit
         with these two links wherever the picture shows. It's the line on Home, in pieces;
         creditLine() below puts it together, and each theme shows it with this project. */
      credit: [
        'The park photo in My Buena Park’s picture is ',
        { words: 'Ralph B Clark Park', url: 'https://www.flickr.com/photos/elfidomx/5964341533' },
        ' by Fido (',
        { words: 'CC BY 2.0', url: 'https://creativecommons.org/licenses/by/2.0/deed.en' },
        '), cropped, with colors adjusted.'
      ]
    },
    {
      key: 'bearings',
      label: 'Web app',
      name: 'Bearings',
      line: 'Name what matters most, then sort every option into Focus, Park, or Cut.',
      url: '../bearings/',
      open: 'Open Bearings',
      image: '../images/projects/bearings.webp'
    }
  ],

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

/* A project's photo credit as one small paragraph with its links, or null when its picture needs none.
   (draggable is off so that Painting can still be pulled along by a link.) */
window.creditLine = function (project) {
  if (!project.credit) return null;
  var line = window.make('p', { class: 'credit' });
  project.credit.forEach(function (part) {
    line.appendChild(typeof part === 'string' ? document.createTextNode(part)
      : window.make('a', { href: part.url, draggable: 'false' }, part.words));
  });
  return line;
};

/* True when the visitor's device asks for less motion. Each theme then shows a still version. */
window.wantsStill = function () {
  return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
};
