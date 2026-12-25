// Every lesson, in order. app.js turns each one into a screen.
//
// A lesson has:
//   id, part, title   its address (#/lesson/links), its part of the course, and its name
//   say               what to remember, one paragraph per line (`words like this` show as code)
//   example           a short piece of code that shows the idea
//   task              what to do
//   file              which kind of code you write: 'html', 'css' or 'js'
//   html, css, js     the code that's already on the page and can't be changed
//   start, answer     what the editor starts with, and one way to do it
//   hint              one nudge
//   checks            what has to be true: [what the learner reads, a test, how wide the page is (800 if left out)]
//   mdn               the page that explains it in full: [its name, the end of its address on MDN]
//
// The tests don't run here. app.js sends them into runner.html, a sealed-off page where the learner's code
// is running, so `document` in a test means the learner's page. Each test gets a few helpers (see runner.html):
//   $(selector)          the first matching element
//   css(selector, name)  a computed style, such as css('h1', 'color')
//   text(selector)       an element's text, with extra spaces taken out
//   rules()              the top-level CSS rules the learner wrote
//   doc, source, logs    the HTML as the browser read it, the code as typed, and what console.log printed
//   focused()            the element the code last put the cursor in
//   wait(ms)             lets time pass

export const parts = [
  { id: 'html', name: 'HTML', about: 'What each piece of the page is' },
  { id: 'css', name: 'CSS', about: 'How it looks and where it sits' },
  { id: 'js', name: 'JavaScript', about: 'What it does' },
  { id: 'newer', name: 'Newer features', about: 'What browsers can do now without extra tools' },
  { id: 'project', name: 'Put it together', about: 'One small page, start to finish' },
];

const SOUPS = `const soups = [
  { name: "Tomato", minutes: 30 },
  { name: "Lentil", minutes: 45 },
  { name: "Miso", minutes: 10 },
];`;

// The project's page. Its CSS and JavaScript lessons use what the learner wrote, or this if they skipped ahead.
const PROJECT_HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Reading list</title>
  </head>
  <body>
    <main>
      <h1>Reading list</h1>
      <form id="add">
        <label for="book">Book title</label>
        <input id="book" name="book">
        <button>Add book</button>
      </form>
      <ul id="list"></ul>
    </main>
  </body>
</html>`;

export const lessons = [

  // ---------------------------------------------------------------- HTML

  {
    id: 'elements', part: 'html', title: 'Elements and tags',
    say: [
      'HTML says what each piece of a page is. An element is usually an opening tag, some content, and a closing tag.',
      'Headings go from `<h1>` to `<h6>`. Use one `<h1>`, for what the whole page is about.',
    ],
    example: `<h2>Before you start</h2>\n<p>Wash the lentils.</p>`,
    task: 'Make “Tomato soup” the main heading of the page, and “Ready in 30 minutes.” a paragraph.',
    file: 'html',
    start: `Tomato soup\nReady in 30 minutes.`,
    answer: `<h1>Tomato soup</h1>\n<p>Ready in 30 minutes.</p>`,
    hint: 'The main heading is `<h1>`, and a paragraph is `<p>`. The closing tag has a slash: `</p>`.',
    checks: [
      ['“Tomato soup” is an `<h1>`', ({ text }) => text('h1') === 'Tomato soup'],
      ['“Ready in 30 minutes.” is a `<p>`', ({ text }) => text('p') === 'Ready in 30 minutes.'],
    ],
    mdn: ['Headings and paragraphs', 'Learn_web_development/Core/Structuring_content/Headings_and_paragraphs'],
  },
  {
    id: 'links', part: 'html', title: 'Links and attributes',
    say: [
      'An attribute adds information to an element. It goes inside the opening tag, as `name="value"`.',
      'A link is an `<a>` element, and its `href` attribute is the address. Choose link words that make sense by themselves. “Click here” doesn’t.',
    ],
    example: `<p>Read the <a href="https://example.com/">full recipe</a>.</p>`,
    task: 'Turn the words “guide to HTML” into a link to https://developer.mozilla.org/',
    file: 'html',
    start: `<p>Start with the guide to HTML.</p>`,
    answer: `<p>Start with the <a href="https://developer.mozilla.org/">guide to HTML</a>.</p>`,
    hint: 'Put `<a href="...">` right before “guide” and `</a>` right after “HTML”. The address needs its `https://`.',
    checks: [
      ['The link’s words are “guide to HTML”', ({ text }) => text('a') === 'guide to HTML'],
      ['It goes to https://developer.mozilla.org/', ({ $ }) => $('a').href === 'https://developer.mozilla.org/'],
      ['The sentence is still one paragraph', ({ text }) => text('p') === 'Start with the guide to HTML.'],
    ],
    mdn: ['Creating links', 'Learn_web_development/Core/Structuring_content/Creating_links'],
  },
  {
    id: 'images', part: 'html', title: 'Images and alt text',
    say: [
      '`<img>` is a void element: it holds nothing, so it has no closing tag. `src` is the picture’s file.',
      '`alt` says in words what the picture shows, for people who can’t see it. If a picture is only decoration, use `alt=""`.',
      '`width` and `height` let the browser save the space, so the page doesn’t jump when the picture arrives.',
    ],
    example: `<img src="garden.jpg" alt="Tomatoes ripening on the vine"\n  width="640" height="480">`,
    task: 'Show the picture bowl.svg under the heading, 160 wide and 120 high, with alt text that describes it: a bowl of tomato soup.',
    file: 'html',
    start: `<h1>Tomato soup</h1>\n`,
    answer: `<h1>Tomato soup</h1>\n<img src="bowl.svg" alt="A bowl of tomato soup" width="160" height="120">`,
    hint: 'All four attributes go in the one tag: `src`, `alt`, `width` and `height`. Width and height are plain numbers, with no “px”.',
    checks: [
      ['There’s an image that uses bowl.svg', ({ doc }) => doc.querySelector('img').getAttribute('src') === 'bowl.svg'],
      ['Its alt text mentions the soup', ({ $ }) => /soup/i.test($('img').alt)],
      ['It’s 160 wide and 120 high', ({ doc }) => doc.querySelector('img').getAttribute('width') === '160' && doc.querySelector('img').getAttribute('height') === '120'],
    ],
    mdn: ['HTML images', 'Learn_web_development/Core/Structuring_content/HTML_images'],
  },
  {
    id: 'lists', part: 'html', title: 'Lists',
    say: [
      '`<ul>` is a list where the order doesn’t matter. `<ol>` is one where it does. Each item is an `<li>`.',
      'Only `<li>` elements go directly inside the list. Anything else goes inside an item.',
    ],
    example: `<ol>\n  <li>Chop the onion.</li>\n  <li>Fry it slowly.</li>\n</ol>`,
    task: 'Turn the three ingredients into a list where the order doesn’t matter.',
    file: 'html',
    start: `<h2>Ingredients</h2>\nTomatoes\nAn onion\nVegetable stock`,
    answer: `<h2>Ingredients</h2>\n<ul>\n  <li>Tomatoes</li>\n  <li>An onion</li>\n  <li>Vegetable stock</li>\n</ul>`,
    hint: 'One `<ul>` goes around all three, and each ingredient gets its own `<li>` and `</li>`.',
    checks: [
      ['There’s one `<ul>`', ({ doc }) => doc.querySelectorAll('ul').length === 1],
      ['It has three items: tomatoes, an onion, vegetable stock', ({ doc }) => [...doc.querySelectorAll('ul > li')].map(li => li.textContent.trim()).join('|') === 'Tomatoes|An onion|Vegetable stock'],
      ['Nothing but `<li>` sits directly in the list', ({ $ }) => [...$('ul').childNodes].every(n => n.nodeName === 'LI' || n.nodeType === 8 || !n.textContent.trim())],
    ],
    mdn: ['Lists', 'Learn_web_development/Core/Structuring_content/Lists'],
  },
  {
    id: 'landmarks', part: 'html', title: 'Semantic elements',
    say: [
      'Semantic means the element’s name says what it’s for. A `<div>` says nothing about what’s inside it.',
      '`<header>`, `<nav>`, `<main>` and `<footer>` mark the big areas of a page, so screen readers can jump straight to one.',
    ],
    example: `<main>\n  <h1>About us</h1>\n  <p>We cook on Fridays.</p>\n</main>`,
    task: 'Replace the four divs with the elements that say what they are.',
    file: 'html',
    start: `<div class="header">Soup night</div>\n<div class="menu"><a href="#soups">Soups</a></div>\n<div class="content"><h1 id="soups">This week's soups</h1></div>\n<div class="footer">Every Friday at six</div>`,
    answer: `<header>Soup night</header>\n<nav><a href="#soups">Soups</a></nav>\n<main><h1 id="soups">This week's soups</h1></main>\n<footer>Every Friday at six</footer>`,
    hint: 'A menu of links is a `<nav>`. The page’s own content is `<main>`, and a page shows only one of those. Change the closing tags too.',
    checks: [
      ['The name is in a `<header>`', ({ text }) => text('header') === 'Soup night'],
      ['The menu is in a `<nav>`', ({ $ }) => !!$('nav a')],
      ['The content is in `<main>`', ({ $ }) => !!$('main h1')],
      ['The last line is in a `<footer>`', ({ text }) => text('footer') === 'Every Friday at six'],
      ['No divs are left', ({ doc }) => !doc.querySelector('div')],
    ],
    mdn: ['Structuring documents', 'Learn_web_development/Core/Structuring_content/Structuring_documents'],
  },
  {
    id: 'forms', part: 'html', title: 'Forms and labels',
    say: [
      'Every field needs a `<label>`. The label’s `for` matches the field’s `id`. Then a tap on the words selects the field, and a screen reader reads them out.',
      '`name` is what the answer is called when the form is sent. Without it, the field’s answer isn’t sent at all.',
    ],
    example: `<label for="city">City</label>\n<input id="city" name="city">`,
    task: 'Make “Your name” a label for the field, and give the field a name so its answer is sent.',
    file: 'html',
    start: `<form>\n  Your name\n  <input>\n  <button>Sign up</button>\n</form>`,
    answer: `<form>\n  <label for="person">Your name</label>\n  <input id="person" name="person">\n  <button>Sign up</button>\n</form>`,
    hint: 'Three things go in: `<label for="person">` around the words, then `id="person"` and `name="person"` on the input.',
    checks: [
      ['“Your name” is a `<label>`', ({ text }) => text('label') === 'Your name'],
      ['The label belongs to the field', ({ $ }) => $('label').control === $('input')],
      ['The field has a `name`', ({ $ }) => $('input').name !== ''],
    ],
    mdn: ['Forms and buttons in HTML', 'Learn_web_development/Core/Structuring_content/HTML_forms'],
  },
  {
    id: 'whole-page', part: 'html', title: 'The whole page',
    say: [
      'Every page starts with `<!doctype html>`. The `<head>` holds facts about the page, and the `<body>` holds what people see.',
      'Four things to always include: the page’s language (`lang`), `charset` so every letter shows properly, the viewport line so phones don’t shrink the page, and a `<title>`.',
    ],
    example: `<!doctype html>\n<html lang="ko">\n  <head>\n    <meta charset="utf-8">\n    <meta name="viewport" content="width=device-width, initial-scale=1">\n    <title>Hello</title>\n  </head>\n  <body>\n    <p>...</p>\n  </body>\n</html>`,
    task: 'Build the whole page around these two lines. The page is in English.',
    file: 'html',
    start: `<title>Soup night</title>\n<h1>Soup night</h1>`,
    answer: `<!doctype html>\n<html lang="en">\n  <head>\n    <meta charset="utf-8">\n    <meta name="viewport" content="width=device-width, initial-scale=1">\n    <title>Soup night</title>\n  </head>\n  <body>\n    <h1>Soup night</h1>\n  </body>\n</html>`,
    hint: 'The title goes in the `<head>` and the heading goes in the `<body>`. The language code for English is `en`.',
    checks: [
      ['It starts with `<!doctype html>`', ({ source }) => /^\s*<!doctype html>/i.test(source)],
      ['The page’s language is English', ({ doc }) => /^en\b/i.test(doc.documentElement.lang)],
      ['The `charset` is utf-8', ({ doc }) => /^utf-8$/i.test(doc.head.querySelector('meta[charset]').getAttribute('charset'))],
      ['The viewport is as wide as the device', ({ doc }) => /width\s*=\s*device-width/.test(doc.head.querySelector('meta[name="viewport"]').content)],
      ['The title is in the `<head>`', ({ doc, source }) => /<head>/i.test(source) && doc.head.querySelector('title').textContent.trim() === 'Soup night'],
      ['The heading is in the `<body>`', ({ doc, source }) => /<body/i.test(source) && !!doc.body.querySelector('h1')],
    ],
    mdn: ['What’s in the head? Web page metadata', 'Learn_web_development/Core/Structuring_content/Webpage_metadata'],
  },

  // ---------------------------------------------------------------- CSS

  {
    id: 'rules', part: 'css', title: 'Selectors and rules',
    say: [
      'A CSS rule is a selector and a block. The selector picks the elements. Inside the block, each line is a property and its value.',
      '`p` picks every paragraph. `.note` picks every element with `class="note"`. `#top` picks the one with `id="top"`.',
    ],
    example: `.warning {\n  color: darkred;\n  font-style: italic;\n}`,
    task: 'Make the note dark green (`darkgreen`) and bold, and leave the other paragraph alone.',
    file: 'css',
    html: `<h1>Soup night</h1>\n<p class="note">Bring your own bowl.</p>\n<p>Doors open at six.</p>`,
    start: ``,
    answer: `.note {\n  color: darkgreen;\n  font-weight: bold;\n}`,
    hint: 'A class selector starts with a dot. The property for bold is `font-weight`.',
    checks: [
      ['The note is dark green', ({ css }) => css('.note', 'color') === 'rgb(0, 100, 0)'],
      ['The note is bold', ({ css }) => css('.note', 'font-weight') === '700'],
      ['The other paragraph hasn’t changed', ({ css }) => css('p:not(.note)', 'color') === 'rgb(0, 0, 0)' && css('p:not(.note)', 'font-weight') === '400'],
    ],
    mdn: ['Basic CSS selectors', 'Learn_web_development/Core/Styling_basics/Basic_selectors'],
  },
  {
    id: 'cascade', part: 'css', title: 'Which rule wins',
    say: [
      'When two rules set the same property on the same element, the more specific selector wins. An id beats any number of classes, and a class beats any number of element names.',
      'If they’re equally specific, the later one wins. `!important` skips all of this, which makes the next fix harder, so leave it as a last resort.',
    ],
    example: `.menu a { color: gray; }      /* a class and an element */\n.menu .new { color: green; }  /* two classes: this wins */`,
    task: '“Sign up” should be white on navy, but the menu’s rule is winning. Fix it without `!important`, and keep the other link as it is.',
    file: 'css',
    html: `<nav class="menu">\n  <a href="#soups">Soups</a>\n  <a href="#join" class="button">Sign up</a>\n</nav>`,
    start: `.menu a {\n  color: navy;\n  background: white;\n  padding: 0.5rem;\n}\n\n.button {\n  color: white;\n  background: navy;\n}`,
    answer: `.menu a {\n  color: navy;\n  background: white;\n  padding: 0.5rem;\n}\n\n.menu .button {\n  color: white;\n  background: navy;\n}`,
    hint: '`.menu a` is a class and an element. `.button` is only a class. Give the second selector a second class.',
    checks: [
      ['“Sign up” is white on navy', ({ css }) => css('.button', 'color') === 'rgb(255, 255, 255)' && css('.button', 'background-color') === 'rgb(0, 0, 128)'],
      ['“Soups” is still navy on white', ({ css }) => css('a:not(.button)', 'color') === 'rgb(0, 0, 128)' && css('a:not(.button)', 'background-color') === 'rgb(255, 255, 255)'],
      ['There’s no `!important`', ({ source }) => !/!\s*important/i.test(source)],
    ],
    mdn: ['Handling conflicts', 'Learn_web_development/Core/Styling_basics/Handling_conflicts'],
  },
  {
    id: 'box', part: 'css', title: 'The box model',
    say: [
      'Every element is a box with four layers: the content, then padding, then the border, then margin on the outside.',
      'On its own, `width` sets only the content, so padding and border make the box wider. With `box-sizing: border-box`, `width` includes them.',
    ],
    example: `.photo {\n  box-sizing: border-box;\n  padding: 8px;\n  border: 1px solid gray;\n  margin: 12px;\n}`,
    task: 'Give the card 16px of padding, a 2px solid border and a 24px margin. From border to border it has to stay 200px wide.',
    file: 'css',
    html: `<div class="card">Tomato soup</div>`,
    start: `.card {\n  width: 200px;\n}`,
    answer: `.card {\n  box-sizing: border-box;\n  width: 200px;\n  padding: 16px;\n  border: 2px solid;\n  margin: 24px;\n}`,
    hint: 'Without `box-sizing: border-box`, the card grows to 236px: 200 plus padding and border on both sides.',
    checks: [
      ['16px of padding on every side', ({ css }) => css('.card', 'padding') === '16px'],
      ['A 2px solid border', ({ css }) => css('.card', 'border-top-width') === '2px' && css('.card', 'border-left-width') === '2px' && css('.card', 'border-top-style') === 'solid'],
      ['A 24px margin', ({ css }) => css('.card', 'margin') === '24px'],
      ['The card is still 200px wide', ({ $ }) => $('.card').offsetWidth === 200],
    ],
    mdn: ['The box model', 'Learn_web_development/Core/Styling_basics/Box_model'],
  },
  {
    id: 'units', part: 'css', title: 'Sizes that follow the reader',
    say: [
      '`1rem` is the font size of the page’s root element. That’s often 16px, but people can choose a bigger one in their browser’s settings.',
      'Text sized in `rem` grows with their choice. Text sized in `px` ignores it.',
    ],
    example: `small {\n  font-size: 0.875rem; /* 14px when the root is 16px */\n}`,
    task: 'Change both sizes from px to rem, so the text looks the same now and grows when the reader’s setting does.',
    file: 'css',
    html: `<h1>Tomato soup</h1>\n<p>Ready in 30 minutes.</p>`,
    start: `h1 {\n  font-size: 32px;\n}\n\np {\n  font-size: 18px;\n}`,
    answer: `h1 {\n  font-size: 2rem;\n}\n\np {\n  font-size: 1.125rem;\n}`,
    hint: 'Divide by 16. For the paragraph, 18 ÷ 16 is 1.125.',
    checks: [
      ['The heading is still 32px at the usual setting', ({ css }) => css('h1', 'font-size') === '32px'],
      ['The paragraph is still 18px', ({ css }) => css('p', 'font-size') === '18px'],
      ['Both grow when the reader’s text size goes from 16 to 20', ({ css }) => {
        document.documentElement.style.fontSize = '20px';
        const grew = css('h1', 'font-size') === '40px' && css('p', 'font-size') === '22.5px';
        document.documentElement.style.fontSize = '';
        return grew;
      }],
    ],
    mdn: ['CSS values and units', 'Learn_web_development/Core/Styling_basics/Values_and_units'],
  },
  {
    id: 'variables', part: 'css', title: 'Custom properties',
    say: [
      'A custom property, often called a CSS variable, keeps a value in one place. Its name starts with two dashes, and `var()` reads it.',
      'Put it on `:root` and the whole page can use it.',
    ],
    example: `:root {\n  --space: 1rem;\n}\n\nmain {\n  padding: var(--space);\n}`,
    task: 'Keep the green in one custom property named `--accent`, and use it in all three rules.',
    file: 'css',
    html: `<h1>Soup night</h1>\n<p><a href="#soups">See the soups</a></p>\n<button type="button">Sign up</button>`,
    start: `h1 {\n  color: #1f6b4f;\n}\n\na {\n  color: #1f6b4f;\n}\n\nbutton {\n  color: white;\n  background: #1f6b4f;\n}`,
    answer: `:root {\n  --accent: #1f6b4f;\n}\n\nh1 {\n  color: var(--accent);\n}\n\na {\n  color: var(--accent);\n}\n\nbutton {\n  color: white;\n  background: var(--accent);\n}`,
    hint: 'Add a `:root` rule at the top with `--accent: #1f6b4f;`. Then write `var(--accent)` wherever the color was.',
    checks: [
      ['`--accent` is set on `:root`', ({ css }) => css(':root', '--accent').trim() !== ''],
      ['The page looks the same as before', ({ css }) => ['h1', 'a'].every(s => css(s, 'color') === 'rgb(31, 107, 79)') && css('button', 'background-color') === 'rgb(31, 107, 79)'],
      ['Changing `--accent` changes all three', ({ css }) => {
        document.documentElement.style.setProperty('--accent', 'rgb(200, 0, 0)');
        const changed = css('h1', 'color') + css('a', 'color') + css('button', 'background-color') === 'rgb(200, 0, 0)'.repeat(3);
        document.documentElement.style.removeProperty('--accent');
        return changed;
      }],
    ],
    mdn: ['Using CSS custom properties (variables)', 'Web/CSS/Guides/Cascading_variables/Using_custom_properties'],
  },
  {
    id: 'flexbox', part: 'css', title: 'Flexbox',
    say: [
      'Flexbox lays things out in one direction, a row or a column. `display: flex` goes on the parent, and its children line up.',
      '`justify-content` shares out the space along the row. `align-items` lines things up across it. `gap` puts space between the items.',
    ],
    example: `.buttons {\n  display: flex;\n  justify-content: center;\n  gap: 0.5rem;\n}`,
    task: 'Put the name at the left end of the row and the menu at the right end, centered on each other from top to bottom, with a gap of at least 1rem.',
    file: 'css',
    html: `<header class="top">\n  <strong>Soup night</strong>\n  <nav><a href="#soups">Soups</a></nav>\n</header>`,
    css: `strong { font-size: 1.75rem; }`,
    start: `.top {\n\n}`,
    answer: `.top {\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n  gap: 1rem;\n}`,
    hint: '`justify-content: space-between` pushes the first and last items to the ends.',
    checks: [
      ['The row uses flexbox', ({ css }) => css('.top', 'display') === 'flex'],
      ['The name is at the left end and the menu at the right', ({ $ }) => {
        const row = $('.top').getBoundingClientRect(), name = $('strong').getBoundingClientRect(), menu = $('nav').getBoundingClientRect();
        return Math.abs(name.left - row.left) < 2 && Math.abs(menu.right - row.right) < 2;
      }],
      ['They’re centered on each other', ({ $, css }) => {
        const middle = s => { const box = $(s).getBoundingClientRect(); return box.top + box.height / 2; };
        return css('.top', 'display') === 'flex' && Math.abs(middle('strong') - middle('nav')) < 1.5 && $('nav').offsetHeight < $('strong').offsetHeight;
      }],
      ['There’s a gap of at least 1rem', ({ css }) => parseFloat(css('.top', 'column-gap')) >= 16],
    ],
    mdn: ['Flexbox', 'Learn_web_development/Core/CSS_layout/Flexbox'],
  },
  {
    id: 'grid', part: 'css', title: 'Grid', wide: true,
    say: [
      'Grid lays things out in rows and columns together. `1fr` means one share of the space that’s left.',
      '`repeat(auto-fit, minmax(10rem, 1fr))` makes as many columns as fit, each at least 10rem wide. The page adapts by itself, on a phone or a computer.',
    ],
    example: `.photos {\n  display: grid;\n  grid-template-columns: 1fr 1fr;\n  gap: 0.5rem;\n}`,
    task: 'Lay the cards out in as many columns as fit, each at least 12rem wide, with a 1rem gap.',
    file: 'css',
    html: `<div class="cards">\n  <article>Tomato</article>\n  <article>Lentil</article>\n  <article>Miso</article>\n</div>`,
    css: `article { padding: 1rem; background: #dcebef; }`,
    start: `.cards {\n\n}`,
    answer: `.cards {\n  display: grid;\n  grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr));\n  gap: 1rem;\n}`,
    hint: 'It’s the same `repeat()` as above, with 12rem in it.',
    checks: [
      ['The gap is 1rem', ({ css }) => css('.cards', 'row-gap') === '16px' && css('.cards', 'column-gap') === '16px'],
      ['On a wide page, the three cards sit side by side', ({ $ }) => new Set([...document.querySelectorAll('article')].map(a => a.offsetTop)).size === 1 && $('.cards').children.length === 3],
      ['On a phone, they stack in one column', ({ css }) => css('.cards', 'display') === 'grid' && new Set([...document.querySelectorAll('article')].map(a => a.offsetTop)).size === 3, 320],
      ['Nothing is cut off on a phone', () => document.documentElement.scrollWidth <= innerWidth, 320],
    ],
    mdn: ['CSS grid layout', 'Learn_web_development/Core/CSS_layout/Grids'],
  },
  {
    id: 'media', part: 'css', title: 'Media queries, phone first', wide: true,
    say: [
      'A media query uses its rules only when the screen matches. `@media (width >= 40rem)` means 40rem wide or more. Older code says the same thing with `min-width: 40rem`.',
      'Mobile first means writing the phone’s layout as the normal rules, then adding to it for wider screens.',
    ],
    example: `h1 {\n  font-size: 1.5rem;\n}\n\n@media (width >= 40rem) {\n  h1 {\n    font-size: 2.5rem;\n  }\n}`,
    task: 'Leave the phone at one column. From 40rem up, give `.page` two columns, with the first twice as wide as the second.',
    file: 'css',
    html: `<div class="page">\n  <main>This week: tomato soup</main>\n  <aside>Every Friday at six</aside>\n</div>`,
    css: `main, aside { padding: 1rem; background: #dcebef; }`,
    start: `.page {\n  display: grid;\n  gap: 1rem;\n}`,
    answer: `.page {\n  display: grid;\n  gap: 1rem;\n}\n\n@media (width >= 40rem) {\n  .page {\n    grid-template-columns: 2fr 1fr;\n  }\n}`,
    hint: 'Inside the media query, write a whole `.page` rule again, with only what changes: `grid-template-columns`.',
    checks: [
      ['On a phone, there’s one column', ({ $ }) => $('aside').offsetTop > $('main').offsetTop && $('main').offsetWidth === $('aside').offsetWidth, 320],
      ['Just under 40rem, there’s still one column', ({ $ }) => $('aside').offsetTop > $('main').offsetTop, 630],
      ['From 40rem, they sit side by side', ({ $ }) => $('aside').offsetTop === $('main').offsetTop, 640],
      ['The first column is twice as wide', ({ $ }) => Math.abs($('main').offsetWidth / $('aside').offsetWidth - 2) < 0.05],
    ],
    mdn: ['Media query fundamentals', 'Learn_web_development/Core/CSS_layout/Media_queries'],
  },

  // ---------------------------------------------------------------- JavaScript

  {
    id: 'let-const', part: 'js', title: 'Variables and text', console: true,
    say: [
      'Use `const` for a name that keeps its value, and `let` when you’ll give it a new one. The older `var` still works, but new code seldom needs it.',
      'Text between backticks is a template literal. `${}` puts a value inside it.',
    ],
    example: "const guests = 3;\nconsole.log(`${guests} people are coming`);",
    task: '`bowls` starts at 4. Take one away. Then use a template literal with both variables to print: Tomato soup: 3 bowls left',
    file: 'js',
    start: `const soup = "Tomato soup";\nlet bowls = 4;\n\n`,
    answer: 'const soup = "Tomato soup";\nlet bowls = 4;\n\nbowls = bowls - 1;\nconsole.log(`${soup}: ${bowls} bowls left`);',
    hint: '`bowls = bowls - 1;` changes the value. The backtick is usually at the top left of a computer keyboard, and there’s one in the row of keys here on a phone.',
    checks: [
      ['`bowls` is now 3', () => bowls === 3],
      ['It prints “Tomato soup: 3 bowls left”', ({ logs }) => logs.some(line => line.trim() === 'Tomato soup: 3 bowls left')],
      ['The text is a template literal that uses both variables', ({ source }) => /`[^`]*\$\{[^`]*soup[^`]*\$\{[^`]*bowls[^`]*`/.test(source)],
    ],
    mdn: ['Storing the information you need: Variables', 'Learn_web_development/Core/Scripting/Variables'],
  },
  {
    id: 'functions', part: 'js', title: 'Functions', console: true,
    say: [
      'A function is code you can run again by its name. Parameters are the names in its brackets. Arguments are the values you give when you call it.',
      '`return` hands a value back. Without it, the function gives back `undefined`.',
    ],
    example: `function double(number) {\n  return number * 2;\n}\n\n// The same thing as an arrow function\nconst twice = (number) => number * 2;`,
    task: 'Write a function named `total` that takes a price and a count and returns the price of them all.',
    file: 'js',
    start: `\n\nconsole.log(total(3, 4)); // should print 12`,
    answer: `function total(price, count) {\n  return price * count;\n}\n\nconsole.log(total(3, 4)); // should print 12`,
    hint: 'If it prints `undefined`, the `return` is missing. If you write an arrow function, it has to come before the line that uses it.',
    checks: [
      ['`total(3, 4)` gives 12', () => total(3, 4) === 12],
      ['`total(2.5, 2)` gives 5', () => total(2.5, 2) === 5],
      ['`total(7, 0)` gives 0', () => total(7, 0) === 0],
    ],
    mdn: ['Functions: reusable blocks of code', 'Learn_web_development/Core/Scripting/Functions'],
  },
  {
    id: 'conditions', part: 'js', title: 'Making choices', console: true,
    say: [
      '`if` runs its block only when the condition is true. `else` covers everything else.',
      'Compare with `===`. The older `==` changes types to make things match, so `"0" == 0` is true. With `===` it’s false.',
    ],
    example: `if (minutes === 0) {\n  console.log("Ready");\n} else {\n  console.log("Not yet");\n}`,
    task: 'Finish `pot`. For exactly 0 people it returns "No soup", for more than 4 it returns "Big pot", and for anything else "Small pot".',
    file: 'js',
    start: `function pot(people) {\n\n}\n\nconsole.log(pot(6)); // should print Big pot`,
    answer: `function pot(people) {\n  if (people === 0) {\n    return "No soup";\n  } else if (people > 4) {\n    return "Big pot";\n  } else {\n    return "Small pot";\n  }\n}\n\nconsole.log(pot(6)); // should print Big pot`,
    hint: 'There are three answers, so it takes `if`, then `else if`, then `else`, each with its own `return`.',
    checks: [
      ['`pot(0)` gives "No soup"', () => pot(0) === 'No soup'],
      ['`pot(6)` gives "Big pot"', () => pot(6) === 'Big pot'],
      ['`pot(4)` and `pot(1)` give "Small pot"', () => pot(4) === 'Small pot' && pot(1) === 'Small pot'],
      ['It compares with `===`, so the text `"0"` isn’t the number 0', () => pot(0) === 'No soup' && pot('0') === 'Small pot'],
    ],
    mdn: ['Making decisions in your code: Conditionals', 'Learn_web_development/Core/Scripting/Conditionals'],
  },
  {
    id: 'objects', part: 'js', title: 'Objects', console: true,
    say: [
      'An object keeps related values together. Each one is a property, with a name and a value, and a dot reads it: `soup.name`.',
      'Destructuring takes several properties out at once: `const { name, minutes } = soup;`',
    ],
    example: `const book = { title: "Emma", finished: false };\n\nconsole.log(book.title);\nbook.finished = true;`,
    task: 'Finish `describe`, so it returns the soup’s name and time like this: Tomato, 30 minutes. It has to work for any soup.',
    file: 'js',
    start: `const tomato = { name: "Tomato", minutes: 30 };\n\nfunction describe(soup) {\n\n}\n\nconsole.log(describe(tomato));`,
    answer: 'const tomato = { name: "Tomato", minutes: 30 };\n\nfunction describe(soup) {\n  const { name, minutes } = soup;\n  return `${name}, ${minutes} minutes`;\n}\n\nconsole.log(describe(tomato));',
    hint: 'Inside the function, use `soup`, not `tomato`. A template literal joins the two values.',
    checks: [
      ['The tomato soup gives “Tomato, 30 minutes”', () => describe({ name: 'Tomato', minutes: 30 }) === 'Tomato, 30 minutes'],
      ['It works for another soup: “Miso, 10 minutes”', () => describe({ name: 'Miso', minutes: 10 }) === 'Miso, 10 minutes'],
    ],
    mdn: ['JavaScript object basics', 'Learn_web_development/Core/Scripting/Object_basics'],
  },
  {
    id: 'arrays', part: 'js', title: 'Arrays', console: true,
    say: [
      'An array is a list in order. The first item is number 0: `soups[0]`.',
      '`filter` makes a new array with only the items that pass a test. `map` makes a new array by changing every item. Neither one changes the original.',
    ],
    example: `const numbers = [1, 2, 3, 4];\n\n// Gives [3, 4]\nconst big = numbers.filter((n) => n > 2);\n\n// Gives [2, 4, 6, 8]\nconst doubled = numbers.map((n) => n * 2);`,
    task: 'Make an array named `quick` with only the names of the soups that take 30 minutes or less.',
    file: 'js', before: SOUPS,
    start: `\n\nconsole.log(quick); // should print Tomato and Miso`,
    answer: `const quick = soups\n  .filter((soup) => soup.minutes <= 30)\n  .map((soup) => soup.name);\n\nconsole.log(quick); // should print Tomato and Miso`,
    hint: 'First `filter` the soups by `soup.minutes`, then `map` each one to its `soup.name`. You can write one right after the other.',
    checks: [
      ['`quick` is ["Tomato", "Miso"]', () => Array.isArray(quick) && quick.join('|') === 'Tomato|Miso'],
      ['`soups` still has all three', () => soups.length === 3 && soups[0].name === 'Tomato'],
      ['It’s worked out from `soups`, not typed in', ({ source }) => /soups/.test(source) && !/["'`]Miso/.test(source)],
    ],
    mdn: ['Arrays', 'Learn_web_development/Core/Scripting/Arrays'],
  },
  {
    id: 'dom', part: 'js', title: 'Changing the page',
    say: [
      'The DOM is the page as objects that JavaScript can read and change. `document.querySelector()` finds the first element that matches a CSS selector.',
      '`textContent` sets an element’s text. It’s safer than `innerHTML` for anything a person typed, because it never treats their words as code.',
    ],
    example: `const title = document.querySelector("h1");\ntitle.textContent = "Soup night";\n\nconst note = document.createElement("p");\nnote.textContent = "See you there";\ndocument.querySelector("main").append(note);`,
    task: 'Change the status line to “Doors open at six”. Then add a third item, “Bread”, to the end of the menu.',
    file: 'js',
    html: `<p id="status">Loading</p>\n<ul id="menu">\n  <li>Tomato soup</li>\n  <li>Lentil soup</li>\n</ul>`,
    start: ``,
    answer: `const status = document.querySelector("#status");\nstatus.textContent = "Doors open at six";\n\nconst item = document.createElement("li");\nitem.textContent = "Bread";\ndocument.querySelector("#menu").append(item);`,
    hint: 'Use `#status` and `#menu` as the selectors. The new item takes three steps: create the `li`, set its text, append it.',
    checks: [
      ['The status says “Doors open at six”', ({ text }) => text('#status') === 'Doors open at six'],
      ['The menu’s third item is “Bread”', ({ text }) => text('#menu > li:nth-child(3)') === 'Bread'],
      ['The first two items are still there', ({ text }) => text('#menu > li:nth-child(1)') === 'Tomato soup' && text('#menu > li:nth-child(2)') === 'Lentil soup'],
    ],
    mdn: ['DOM scripting introduction', 'Learn_web_development/Core/Scripting/DOM_scripting'],
  },
  {
    id: 'events', part: 'js', title: 'Events',
    say: [
      'An event is something that happens on the page: a click, a key, a form being sent. `addEventListener` says which function to run when it does.',
      'You hand over the function without calling it. The browser calls it later, each time the event happens.',
    ],
    example: `const door = document.querySelector("#door");\n\ndoor.addEventListener("click", () => {\n  door.textContent = "Open";\n});`,
    task: 'Each click on the button should add 1 to the number.',
    file: 'js',
    html: `<button id="add" type="button">Add a bowl</button>\n<p>Bowls: <span id="count">0</span></p>`,
    start: `let bowls = 0;\n\n`,
    answer: `let bowls = 0;\n\nconst button = document.querySelector("#add");\nconst count = document.querySelector("#count");\n\nbutton.addEventListener("click", () => {\n  bowls = bowls + 1;\n  count.textContent = bowls;\n});`,
    hint: 'Two things happen inside the function: `bowls` goes up by 1, and the `#count` element gets the new number as its `textContent`.',
    checks: [
      ['It starts at 0', ({ text }) => text('#count') === '0'],
      ['One click makes it 1', ({ $, text }) => { $('#add').click(); return text('#count') === '1'; }],
      ['Two more make it 3', ({ $, text }) => { $('#add').click(); $('#add').click(); return text('#count') === '3'; }],
    ],
    mdn: ['Introduction to events', 'Learn_web_development/Core/Scripting/Events'],
  },
  {
    id: 'show-hide', part: 'js', title: 'Show and hide',
    say: [
      'The `hidden` attribute hides an element from everyone, screen readers included. In JavaScript it’s a property that’s true or false.',
      '`aria-expanded` on the button tells a screen reader whether the thing it controls is open. Change both together.',
    ],
    example: `const isOpen = button.getAttribute("aria-expanded") === "true";\nbutton.setAttribute("aria-expanded", !isOpen);`,
    task: 'Make the button open and close the menu, and keep `aria-expanded` right each time.',
    file: 'js',
    html: `<button id="toggle" type="button" aria-expanded="false" aria-controls="menu">Menu</button>\n<ul id="menu" hidden>\n  <li>Tomato soup</li>\n  <li>Lentil soup</li>\n</ul>`,
    start: `const button = document.querySelector("#toggle");\nconst menu = document.querySelector("#menu");\n\n`,
    answer: `const button = document.querySelector("#toggle");\nconst menu = document.querySelector("#menu");\n\nbutton.addEventListener("click", () => {\n  menu.hidden = !menu.hidden;\n  button.setAttribute("aria-expanded", !menu.hidden);\n});`,
    hint: '`!` means “not”, so `menu.hidden = !menu.hidden` flips it. After that, the menu is expanded when it’s not hidden.',
    checks: [
      ['The menu starts closed', ({ $ }) => $('#menu').hidden && $('#toggle').getAttribute('aria-expanded') === 'false'],
      ['A click opens it, and `aria-expanded` is "true"', ({ $ }) => { $('#toggle').click(); return !$('#menu').hidden && $('#toggle').getAttribute('aria-expanded') === 'true'; }],
      ['Another click closes it, and `aria-expanded` is "false"', ({ $ }) => {
        const wasOpen = !$('#menu').hidden;
        $('#toggle').click();
        return wasOpen && $('#menu').hidden && $('#toggle').getAttribute('aria-expanded') === 'false';
      }],
    ],
    mdn: ['ARIA: aria-expanded attribute', 'Web/Accessibility/ARIA/Reference/Attributes/aria-expanded'],
  },
  {
    id: 'async', part: 'js', title: 'Waiting for data',
    say: [
      'Some things take time, like asking a server for data. They give you a promise: the result, later. Inside an `async` function, `await` pauses until it’s ready.',
      'Things go wrong on the way, so put it in `try`, and say so on the page in `catch`. With a real `fetch`, check `response.ok` too: an error page from the server doesn’t count as a failure by itself.',
    ],
    example: `async function loadBooks() {\n  try {\n    const response = await fetch("/books.json");\n    if (!response.ok) throw new Error(response.status);\n    const books = await response.json();\n    console.log(books);\n  } catch (error) {\n    console.log("Couldn't load the books");\n  }\n}`,
    task: 'Finish `showSoups`. Wait for `getSoups()`, then add an `<li>` to the list for each soup’s name. If it fails, set the status to: Couldn\'t load the soups',
    file: 'js',
    html: `<p id="status"></p>\n<ul id="list"></ul>`,
    before: `// Stands in for a server: the soups arrive a moment later.\nasync function getSoups() {\n  await new Promise((done) => setTimeout(done, 200));\n  return [{ name: "Tomato" }, { name: "Miso" }];\n}`,
    start: `async function showSoups() {\n\n}\n\nshowSoups();`,
    answer: `async function showSoups() {\n  try {\n    const soups = await getSoups();\n    for (const soup of soups) {\n      const item = document.createElement("li");\n      item.textContent = soup.name;\n      document.querySelector("#list").append(item);\n    }\n  } catch (error) {\n    document.querySelector("#status").textContent = "Couldn't load the soups";\n  }\n}\n\nshowSoups();`,
    hint: '`for (const soup of soups) { ... }` runs once for each soup. Everything that could fail goes inside `try { }`.',
    checks: [
      ['The list shows Tomato and Miso', async ({ $, wait }) => {
        await wait(400);
        return [...$('#list').querySelectorAll('li')].map(li => li.textContent.trim()).join('|') === 'Tomato|Miso';
      }],
      ['If loading fails, the page says “Couldn’t load the soups”', async ({ text, wait }) => {
        const before = text('#status');
        getSoups = async () => { throw new Error('The test turned the server off'); };
        await showSoups();
        await wait(50);
        return before === '' && /^Couldn['’]t load the soups\.?$/.test(text('#status'));
      }],
    ],
    mdn: ['Making network requests with JavaScript', 'Learn_web_development/Core/Scripting/Network_requests'],
  },

  // ---------------------------------------------------------------- Newer features
  // `since` is when a feature had reached all the main browsers (its "Baseline" date), from the web-features data.
  // For ?. and ?? only the year, because MDN's own browser data gives another month.

  {
    id: 'dialog', part: 'newer', title: 'Dialogs without a library', since: 'March 2022',
    say: [
      'The `<dialog>` element is a real pop-up. `showModal()` opens it on top of everything, the page behind can’t be used until it closes, and the Esc key closes it.',
      'A button inside `<form method="dialog">` closes the dialog, with no JavaScript.',
    ],
    example: `<dialog id="hours">\n  <p>Open Fridays at six.</p>\n  <form method="dialog"><button>Close</button></form>\n</dialog>`,
    task: 'Open the dialog when the button is clicked. Closing it already works.',
    file: 'js',
    html: `<button id="open" type="button">What's in it?</button>\n<dialog id="recipe">\n  <p>Tomatoes, an onion and vegetable stock.</p>\n  <form method="dialog"><button>Close</button></form>\n</dialog>`,
    start: ``,
    answer: `const dialog = document.querySelector("#recipe");\n\ndocument.querySelector("#open").addEventListener("click", () => {\n  dialog.showModal();\n});`,
    hint: 'It’s a click event, as before. Inside the function, call `showModal()` on the dialog. (`show()` opens it too, but leaves the page behind it working.)',
    checks: [
      ['The dialog starts closed', ({ $ }) => !$('#recipe').open],
      ['The button opens it on top of the page', ({ $ }) => { $('#open').click(); return $('#recipe').matches(':modal'); }],
      ['It opens again after it’s closed', async ({ $, wait }) => {
        if (!$('#recipe').open) return false;
        $('#recipe button').click(); await wait(50);
        const closed = !$('#recipe').open;
        $('#open').click();
        return closed && $('#recipe').matches(':modal');
      }],
    ],
    mdn: ['<dialog> HTML dialog element', 'Web/HTML/Reference/Elements/dialog'],
  },
  {
    id: 'nesting', part: 'newer', title: 'CSS nesting', since: 'December 2023',
    say: [
      'You can write a rule inside another rule now, as Sass has done for years. The browser reads it as it is, with no build step.',
      '`&` stands for the outer selector. `&:hover` inside `.card` means `.card:hover`.',
    ],
    example: `.menu {\n  padding: 1rem;\n\n  li {\n    list-style: none;\n  }\n\n  &.open {\n    display: block;\n  }\n}`,
    task: 'Move the second and third rules inside the first one.',
    file: 'css',
    html: `<div class="card"><a href="#tomato">Tomato soup</a></div>`,
    start: `.card {\n  padding: 1rem;\n}\n\n.card a {\n  color: navy;\n}\n\n.card:hover {\n  background: #dcebef;\n}`,
    answer: `.card {\n  padding: 1rem;\n\n  a {\n    color: navy;\n  }\n\n  &:hover {\n    background: #dcebef;\n  }\n}`,
    hint: 'Inside `.card`, the link’s rule is just `a { }`. The hover rule needs the `&`, with no space after it.',
    checks: [
      ['There’s one outer rule, for `.card`', ({ rules }) => rules().length === 1 && rules()[0].selectorText === '.card'],
      ['The padding and the link color still work', ({ css }) => css('.card', 'padding') === '16px' && css('.card a', 'color') === 'rgb(0, 0, 128)'],
      ['The hover rule is inside, as `&:hover`', ({ rules }) => [...rules()[0].cssRules].some(rule => rule.selectorText === '&:hover' && rule.style.backgroundColor === 'rgb(220, 235, 239)')],
    ],
    mdn: ['Using CSS nesting', 'Web/CSS/Guides/Nesting/Using'],
  },
  {
    id: 'has', part: 'newer', title: 'Styling a parent with :has()', since: 'December 2023',
    say: [
      '`:has()` picks an element by what’s inside it. For years CSS had no way to do that, so it took JavaScript.',
      '`form:has(:invalid)` is a form with a wrong answer in it. `li:has(img)` is a list item with a picture.',
    ],
    example: `article:has(img) {\n  border: 1px solid gray;\n}`,
    task: 'Make a label bold when its own checkbox is ticked.',
    file: 'css',
    html: `<label><input type="checkbox" checked> Tomatoes</label><br>\n<label><input type="checkbox"> An onion</label><br>\n<label><input type="checkbox"> Vegetable stock</label>`,
    start: ``,
    answer: `label:has(input:checked) {\n  font-weight: bold;\n}`,
    hint: 'A ticked checkbox is `input:checked`. Put that inside `label:has( )`.',
    checks: [
      ['“Tomatoes” is ticked, so it’s bold', ({ css }) => css('label', 'font-weight') === '700'],
      ['The other two aren’t bold', ({ css }) => css('label:nth-of-type(2)', 'font-weight') === '400' && css('label:nth-of-type(3)', 'font-weight') === '400'],
      ['Ticking “An onion” makes it bold too', ({ $, css }) => { $('label:nth-of-type(2) input').click(); return css('label:nth-of-type(2)', 'font-weight') === '700' && css('label:nth-of-type(3)', 'font-weight') === '400'; }],
    ],
    mdn: [':has() CSS pseudo-class', 'Web/CSS/Reference/Selectors/:has'],
  },
  {
    id: 'container', part: 'newer', title: 'Container queries', since: 'February 2023', wide: true,
    say: [
      'A media query asks how wide the screen is. A container query asks how wide the space around the element is, so one card can fit a narrow column and a wide one.',
      'First make the parent a container with `container-type: inline-size`. Then use `@container` the way you’d use `@media`.',
    ],
    example: `.sidebar {\n  container-type: inline-size;\n}\n\n@container (width >= 20rem) {\n  .profile {\n    font-size: 1.25rem;\n  }\n}`,
    task: 'Make every `.slot` a container. When a slot is 25rem wide or more, its `.card` should be a flex row (`display: flex`).',
    file: 'css',
    html: `<div class="layout">\n  <div class="slot"><div class="card"><b>Tomato</b><span>Ready in 30 minutes</span></div></div>\n  <div class="slot"><div class="card"><b>Miso</b><span>Ready in 10 minutes</span></div></div>\n</div>`,
    css: `.layout { display: grid; grid-template-columns: 3fr 1fr; gap: 1rem; }\n.card { padding: 1rem; gap: 1rem; background: #dcebef; }\n.card span { display: block; }`,
    start: ``,
    answer: `.slot {\n  container-type: inline-size;\n}\n\n@container (width >= 25rem) {\n  .card {\n    display: flex;\n  }\n}`,
    hint: 'It’s two rules: `.slot` gets the `container-type`, and `.card` goes inside `@container (width >= 25rem)`.',
    checks: [
      ['Each slot is a container', ({ css }) => ['1', '2'].every(n => css(`.slot:nth-child(${n})`, 'container-type') === 'inline-size')],
      ['The card in the wide slot is a row', ({ css }) => css('.slot:nth-child(1) .card', 'display') === 'flex'],
      ['The card in the narrow slot isn’t', ({ css }) => css('.slot:nth-child(1) .card', 'display') === 'flex' && css('.slot:nth-child(2) .card', 'display') === 'block'],
      ['On a phone, where both slots are narrow, neither is', ({ css }) => css('.slot', 'container-type') === 'inline-size' && css('.slot:nth-child(1) .card', 'display') === 'block', 320],
    ],
    mdn: ['CSS container queries', 'Web/CSS/Guides/Containment/Container_queries'],
  },
  {
    id: 'defaults', part: 'newer', title: 'Safe defaults: ?. and ??', since: '2020', console: true,
    say: [
      '`?.` reads a property only if there’s something to read it from. If not, you get `undefined` and the page keeps running.',
      '`??` gives a fallback when a value is `null` or `undefined`. The older `||` also replaces `0` and empty text, which you may want to keep.',
    ],
    example: `const book = { title: "Emma" };\n\n// Gives undefined, with no error\nbook.author?.name;\n\n// Gives "Unknown"\nbook.author?.name ?? "Unknown";`,
    task: 'Finish `cityOf`. It returns the person’s `address.city`, or "No city yet" when there’s no address or no city.',
    file: 'js',
    start: `function cityOf(person) {\n\n}\n\nconsole.log(cityOf({ address: { city: "Seoul" } })); // Seoul\nconsole.log(cityOf({}));                             // No city yet`,
    answer: `function cityOf(person) {\n  return person.address?.city ?? "No city yet";\n}\n\nconsole.log(cityOf({ address: { city: "Seoul" } })); // Seoul\nconsole.log(cityOf({}));                             // No city yet`,
    hint: 'The `?.` goes right after the part that might be missing, which is `address`.',
    checks: [
      ['With a city, it gives the city', () => cityOf({ address: { city: 'Seoul' } }) === 'Seoul'],
      ['With no address, it gives "No city yet"', () => cityOf({}) === 'No city yet'],
      ['With an address but no city, the same', () => cityOf({ address: {} }) === 'No city yet'],
      ['A city that’s empty text stays empty (`??`, not `||`)', () => cityOf({ address: { city: '' } }) === ''],
    ],
    mdn: ['Nullish coalescing operator (??)', 'Web/JavaScript/Reference/Operators/Nullish_coalescing'],
  },

  // ---------------------------------------------------------------- The project

  {
    id: 'project-html', part: 'project', title: 'The page',
    say: [
      'Three lessons, one small page: a reading list you can add books to. First, the HTML, from an empty file.',
      'The CSS and JavaScript lessons after this one use the page you write here.',
    ],
    task: 'Write the whole page. In the body: a `<main>` with the heading “Reading list”, a form with the id `add`, and an empty `<ul>` with the id `list`. The form has a labeled field with the id `book`, and a button.',
    file: 'html',
    start: ``,
    answer: PROJECT_HTML,
    hint: 'Start with the parts every page needs: the doctype, `<html lang="en">`, and a head with charset, viewport and title. “The whole page” and “Forms and labels” have both halves.',
    checks: [
      ['It has a doctype, a language and a title', ({ doc, source }) => /^\s*<!doctype html>/i.test(source) && !!doc.documentElement.lang && doc.title.trim() !== ''],
      ['It has the charset and viewport lines', ({ doc }) => !!doc.querySelector('meta[charset]') && /device-width/.test(doc.querySelector('meta[name="viewport"]').content)],
      ['“Reading list” is an `<h1>` inside `<main>`', ({ text }) => text('main h1') === 'Reading list'],
      ['The form `#add` has a labeled field, `#book`', ({ $ }) => $('form#add input#book').labels.length === 1 && $('#book').labels[0].textContent.trim() !== ''],
      ['The form has a button that sends it', ({ $ }) => $('form#add button').type === 'submit' && $('form#add button').textContent.trim() !== ''],
      ['There’s an empty list, `ul#list`, inside `<main>`', ({ $ }) => $('main ul#list').children.length === 0],
    ],
    mdn: ['Structuring content with HTML', 'Learn_web_development/Core/Structuring_content'],
  },
  {
    id: 'project-css', part: 'project', title: 'The look', wide: true, uses: { html: 'project-html' },
    say: [
      'Now the CSS, for the page you just wrote. Phone first, sizes in rem, and one column that never gets too wide to read.',
      '`:focus-visible` styles the outline people see when they move through a page with the keyboard. Make it clear, and never remove it without putting something in its place.',
    ],
    task: 'Keep `<main>` to 40rem at most, and centered. Lay the form out with flexbox, with a gap, letting it wrap on a phone. Give everything a clear `:focus-visible` outline, at least 2px thick.',
    file: 'css',
    start: ``,
    answer: `body {\n  margin: 0;\n  font-family: system-ui, sans-serif;\n  line-height: 1.5;\n}\n\nmain {\n  box-sizing: border-box;\n  max-width: 40rem;\n  margin-inline: auto;\n  padding: 1rem;\n}\n\nform {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 0.5rem;\n}\n\ninput,\nbutton {\n  font: inherit;\n  padding: 0.5rem 0.75rem;\n}\n\n:focus-visible {\n  outline: 3px solid royalblue;\n  outline-offset: 2px;\n}`,
    hint: '`max-width` with `margin-inline: auto` centers a block. `flex-wrap: wrap` lets the form use a second line.',
    checks: [
      ['On a wide page, `<main>` is no wider than 40rem', ({ css }) => parseFloat(css('main', 'width')) <= 640.5],
      ['It’s centered', ({ $ }) => { const box = $('main').getBoundingClientRect(); return box.width < 750 && Math.abs(box.left - (document.documentElement.clientWidth - box.right)) < 2; }],
      ['The form is a flex row that wraps, with a gap', ({ css }) => css('form', 'display') === 'flex' && css('form', 'flex-wrap') === 'wrap' && parseFloat(css('form', 'column-gap')) > 0],
      ['The keyboard outline is at least 2px', ({ rules }) => rules().some(rule => {
        if (!rule.selectorText?.includes(':focus-visible')) return false;
        // Puts the same outline on a stand-in element, and measures it there.
        const probe = document.body.appendChild(document.createElement('i'));
        probe.style.outline = rule.style.outline;
        const { outlineStyle, outlineWidth } = getComputedStyle(probe);
        probe.remove();
        return outlineStyle !== 'none' && parseFloat(outlineWidth) >= 2;
      })],
      ['On a phone, nothing is cut off', ({ css }) => css('form', 'display') === 'flex' && document.documentElement.scrollWidth <= innerWidth, 320],
    ],
    mdn: [':focus-visible CSS pseudo-class', 'Web/CSS/Reference/Selectors/:focus-visible'],
  },
  {
    id: 'project-js', part: 'project', title: 'Making it work', uses: { html: 'project-html', css: 'project-css' },
    say: [
      'Last, the JavaScript. When a form is sent, the browser normally loads a new page. `event.preventDefault()` stops that, so your code can handle it.',
      'Listen for the form’s `submit` event, not the button’s click. Then the Enter key works too.',
    ],
    example: `form.addEventListener("submit", (event) => {\n  event.preventDefault();\n  console.log(field.value.trim());\n});`,
    task: 'When the form is sent, add the book to the list, empty the field, and put the cursor back in it. If the field is empty or only spaces, add nothing.',
    file: 'js',
    start: `const form = document.querySelector("#add");\nconst field = document.querySelector("#book");\nconst list = document.querySelector("#list");\n\n`,
    answer: `const form = document.querySelector("#add");\nconst field = document.querySelector("#book");\nconst list = document.querySelector("#list");\n\nform.addEventListener("submit", (event) => {\n  event.preventDefault();\n\n  const title = field.value.trim();\n  if (title === "") return;\n\n  const item = document.createElement("li");\n  item.textContent = title;\n  list.append(item);\n\n  field.value = "";\n  field.focus();\n});`,
    hint: '`trim()` takes the spaces off both ends, so a title of only spaces becomes `""`. A bare `return` leaves the function early.',
    checks: [
      ['Sending the form adds the book', ({ $, text }) => { $('#book').value = 'Emma'; $('#add').requestSubmit(); return $('#list').children.length === 1 && text('#list li') === 'Emma'; }],
      ['The field is empty again, with the cursor in it', ({ $, focused }) => $('#list').children.length === 1 && $('#book').value === '' && focused() === $('#book')],
      ['Only spaces adds nothing', ({ $ }) => { const before = $('#list').children.length; $('#book').value = '   '; $('#add').requestSubmit(); return before === 1 && $('#list').children.length === 1; }],
      ['A title with `<b>` in it shows as plain text', ({ $ }) => { $('#book').value = '<b>Dune</b>'; $('#add').requestSubmit(); return $('#list').lastElementChild.textContent.trim() === '<b>Dune</b>'; }],
    ],
    mdn: ['Event: preventDefault() method', 'Web/API/Event/preventDefault'],
  },
];
