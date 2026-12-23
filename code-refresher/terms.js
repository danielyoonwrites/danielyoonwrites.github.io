// The words, by part of the course. Practice asks about them, and the Terms screen lists them.
// Each one: [the word, what it means, the end of its page's address on MDN].
// The meanings are in the app's own words, checked against that page (tests/check-mdn.mjs checks the addresses).

const html = [
  ['element', 'A piece of a page, such as a paragraph: usually an opening tag, the content, and a closing tag', 'Glossary/Element'],
  ['tag', 'The part in angle brackets that starts or ends an element in the code', 'Glossary/Tag'],
  ['attribute', 'Extra information inside an opening tag, written name="value"', 'Glossary/Attribute'],
  ['void element', 'An element that can’t hold anything, so it has no closing tag, like <img>', 'Glossary/Void_element'],
  ['semantics', 'Choosing code for what it means, not for how it looks', 'Glossary/Semantics'],
  ['doctype', 'The first line of every page, which keeps the browser out of its old “quirks mode”', 'Glossary/Doctype'],
  ['alt', 'The text that stands in for a picture when someone can’t see it', 'Web/HTML/Reference/Elements/img'],
  ['label', 'The caption that belongs to a form field', 'Web/HTML/Reference/Elements/label'],
  ['landmark', 'A big area of the page, such as <main> or <nav>, that screen readers can jump to', 'Web/HTML/Reference/Elements/main'],
  ['accessibility (a11y)', 'Making a site usable by as many people as possible, whatever their abilities', 'Glossary/Accessibility'],
  ['ARIA', 'Attributes that tell screen readers what a control is or does, when HTML alone can’t', 'Glossary/ARIA'],
  ['id', 'A name for one element that nothing else on the page may share', 'Web/HTML/Reference/Global_attributes/id'],
  ['<dialog>', 'The element for a pop-up window that the browser runs for you', 'Web/HTML/Reference/Elements/dialog'],
];

const css = [
  ['selector', 'The part of a CSS rule that says which elements it’s for', 'Glossary/CSS_Selector'],
  ['declaration', 'One line of CSS: a property, a colon, and its value', 'Web/CSS/Guides/Syntax/Introduction'],
  ['cascade', 'How the browser decides between rules that set the same property on the same element', 'Web/CSS/Guides/Cascade/Introduction'],
  ['specificity', 'How much weight a selector has: ids count most, then classes, then element names', 'Web/CSS/Guides/Cascade/Specificity'],
  ['inheritance', 'When an element takes a value, such as the text color, from its parent', 'Web/CSS/Guides/Cascade/Inheritance'],
  ['box model', 'Every element as a box: content, padding, border, margin', 'Web/CSS/Guides/Box_model/Introduction'],
  ['padding', 'The space inside the border, around the content', 'Web/CSS/Reference/Properties/padding'],
  ['margin', 'The space outside the border', 'Web/CSS/Reference/Properties/margin'],
  ['box-sizing', 'The property that decides whether width includes the padding and border', 'Web/CSS/Reference/Properties/box-sizing'],
  ['rem', 'A size unit based on the root element’s font size', 'Web/CSS/Reference/Values/length'],
  ['custom property', 'A value with a name of your own, set with two dashes and read with var()', 'Web/CSS/Guides/Cascading_variables/Using_custom_properties'],
  ['pseudo-class', 'A keyword such as :hover that picks elements by the state they’re in', 'Web/CSS/Reference/Selectors/Pseudo-classes'],
  ['flexbox', 'A layout in one direction: a row or a column', 'Glossary/Flexbox'],
  ['grid', 'A layout in rows and columns together', 'Web/CSS/Guides/Grid_layout/Basic_concepts'],
  ['fr', 'One share of the space that’s left in a grid', 'Web/CSS/Reference/Values/flex_value'],
  ['media query', 'Rules that count only when the screen or device matches, such as its width', 'Web/CSS/Guides/Media_queries/Using'],
  ['container query', 'Rules that count only when the space around an element is a certain size', 'Web/CSS/Guides/Containment/Container_queries'],
  ['mobile first', 'Designing for the smallest screens first, then adding to it for bigger ones', 'Glossary/Mobile_First'],
  ['viewport', 'The part of the page you can see right now', 'Glossary/Viewport'],
  [':focus-visible', 'Picks the focused element when the browser thinks the focus should be easy to see', 'Web/CSS/Reference/Selectors/:focus-visible'],
];

const js = [
  ['const', 'Declares a name that can’t be given a new value later', 'Web/JavaScript/Reference/Statements/const'],
  ['let', 'Declares a name that can be given a new value later', 'Web/JavaScript/Reference/Statements/let'],
  ['scope', 'Where in the code a name can be used', 'Glossary/Scope'],
  ['template literal', 'Text between backticks, which can hold values with ${}', 'Web/JavaScript/Reference/Template_literals'],
  ['function', 'Code with a name that you can run again whenever you call it', 'Glossary/Function'],
  ['parameter', 'The name a function gives to a value it expects', 'Glossary/Parameter'],
  ['argument', 'The actual value you pass to a function when you call it', 'Glossary/Argument'],
  ['arrow function', 'A shorter way to write a function, with =>', 'Web/JavaScript/Reference/Functions/Arrow_functions'],
  ['callback', 'A function you hand to another function, for it to run later or as it works', 'Glossary/Callback_function'],
  ['array', 'A list of values in order, counted from 0', 'Glossary/Array'],
  ['object', 'A set of properties, each with a name and a value', 'Glossary/Object'],
  ['method', 'A function that belongs to an object', 'Glossary/Method'],
  ['destructuring', 'Taking values out of an object or an array straight into variables', 'Web/JavaScript/Reference/Operators/Destructuring'],
  ['strict equality (===)', 'Compares two values without changing their types first', 'Web/JavaScript/Reference/Operators/Strict_equality'],
  ['truthy', 'Said of a value that counts as true in a condition, like any text that isn’t empty', 'Glossary/Truthy'],
  ['DOM', 'The page as a tree of objects that JavaScript can read and change', 'Glossary/DOM'],
  ['event', 'Something that happens on the page, like a click, that code can respond to', 'Web/API/Event'],
  ['event listener', 'A function that runs each time a certain event happens on an element', 'Web/API/EventTarget/addEventListener'],
  ['preventDefault()', 'Stops what the browser would normally do for an event, like loading a new page after a form is sent', 'Web/API/Event/preventDefault'],
  ['promise', 'An object that stands for a result that will come later', 'Glossary/Promise'],
  ['await', 'Pauses an async function until a promise is settled', 'Web/JavaScript/Reference/Operators/await'],
  ['fetch()', 'Asks a server for something over the network, and gives back a promise', 'Web/API/Window/fetch'],
  ['JSON', 'A text format for data that looks much like JavaScript objects', 'Glossary/JSON'],
  ['API', 'A set of features one piece of software offers for others to use', 'Glossary/API'],
];

const list = (part, words) => words.map(([word, meaning, mdn]) => ({ word, meaning, mdn, part }));
export const terms = [...list('html', html), ...list('css', css), ...list('js', js)];
