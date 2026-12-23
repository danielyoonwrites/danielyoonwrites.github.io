// What can the kids watch? Draws the page from three lists that GitHub refreshes once a day
// (scripts/update.mjs makes them). Your choices stay in this browser.

const SERVICES = {
  netflix: 'Netflix', prime: 'Prime Video', disney: 'Disney+', hbo: 'HBO Max',
  apple: 'Apple TV', hulu: 'Hulu', peacock: 'Peacock', paramount: 'Paramount+',
};
// Only titles with one of these official ratings are ever shown. No rating found means not shown.
const KIDS = {
  family: { name: 'the family', ages: ['TV-Y', 'G', 'TV-G', 'TV-Y7', 'PG', 'TV-PG'], about: 'Everything here, including PG and TV-PG. Look those up before little ones watch.' },
  little: { name: 'little ones', ages: ['TV-Y', 'G', 'TV-G'], about: 'Rated TV-Y, G or TV-G.' },
  seven: { name: 'ages 7 and up', ages: ['TV-Y7', 'G', 'TV-G'], about: 'Rated TV-Y7, G or TV-G. No PG.' },
};
const MEANS = {
  'TV-Y': 'Made for all children, including ages 2 to 6.',
  'TV-Y7': 'Made for children 7 and older.',
  'TV-G': 'Most parents would find it suitable for all ages. It isn’t always made for children.',
  'TV-PG': 'It may have things you’d find unsuitable for younger children.',
  G: 'Nothing in it that should offend parents if younger children watch. It isn’t always a children’s movie.',
  PG: 'Some of it may not suit children, so look into it first.',
};
const WHEN = {
  leaving: { name: 'leaving soon', title: 'Leaving soon', about: 'Watch these before they’re gone. There are no dates for Disney+ or Apple TV.', blind: ['disney', 'apple'], none: 'There are no leaving dates for' },
  added: { name: 'just added', title: 'Just added', about: 'New in the last two weeks.', blind: [] },
  coming: { name: 'coming soon', title: 'Coming soon', about: 'On the way in the next month. Hulu, Peacock and Paramount+ don’t say ahead of time.', blind: ['hulu', 'peacock', 'paramount'], none: 'We can’t see what’s coming to' },
};
const ON_HOME = 12, IN_GRID = 24, SOON = 14; // SOON: days ahead that count as soon on the first screen

const $ = id => document.getElementById(id);
const and = names => new Intl.ListFormat('en-US').format(names);

/* ---------- days, written as 2026-12-31 ---------- */

const at = day => new Date(`${day}T12:00:00Z`);
const plus = (day, n) => new Date(at(day).getTime() + n * 864e5).toISOString().slice(0, 10);
const say = (day, options) => at(day).toLocaleDateString('en-US', { timeZone: 'UTC', month: 'long', day: 'numeric', ...options });
const now = new Date();
const today = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map(n => String(n).padStart(2, '0')).join('-');

/* ---------- your choices ---------- */

const saved = (() => { try { return JSON.parse(localStorage.getItem('kids-watch')) ?? {}; } catch { return {}; } })();
const every = Object.keys(SERVICES);
const state = {
  kids: Object.hasOwn(KIDS, saved.kids) ? saved.kids : 'family',
  when: Object.hasOwn(WHEN, saved.when) ? saved.when : 'leaving',
  services: every.filter(s => !Array.isArray(saved.services) || saved.services.includes(s)),
};
if (!state.services.length) state.services = every;
function save() {
  try { localStorage.setItem('kids-watch', JSON.stringify(state)); } catch { /* a private window: the choices last until it closes */ }
}

/* ---------- the lists ---------- */

const loading = {};
function get(name) {
  loading[name] ??= fetch(`data/${name}.json`, { cache: 'no-cache' }).then(r => {
    if (!r.ok) throw new Error(r.status);
    return r.json();
  }).catch(error => { delete loading[name]; throw error; });
  return loading[name];
}

// One title can be on several services, or go in parts. It's shown once, with all of its places.
function together(items, name) {
  const found = new Map();
  for (const i of items) {
    if (!KIDS.family.ages.includes(i.age)) continue;
    if (name === 'added' ? i.day > today : i.day && i.day < today) continue; // a list can be a day or two old
    if (!found.has(i.id)) found.set(i.id, { ...i, name, places: [] });
    found.get(i.id).places.push({ service: i.service, day: i.day, seasons: i.seasons, link: i.link });
  }
  for (const t of found.values()) t.places.sort((a, b) => (a.day ?? '9').localeCompare(b.day ?? '9'));
  return [...found.values()];
}
const best = (a, b) => b.rating - a.rating || a.title.localeCompare(b.title);
const byDay = way => (a, b) => way * (a.places[0].day ?? '9').localeCompare(b.places[0].day ?? '9') || best(a, b);

// The titles that fit the sentence. On the first screen the near ones for children come first, best rated first.
async function fitting(name) {
  const titles = together((await get(name)).items, name)
    .filter(t => KIDS[state.kids].ages.includes(t.age))
    .map(t => ({ ...t, places: t.places.filter(p => state.services.includes(p.service)) }))
    .filter(t => t.places.length);
  if (name === 'added') titles.sort((a, b) => byDay(-1)(a, b));
  else titles.sort(byDay(1));
  return titles;
}
function first(titles, name) {
  if (name === 'coming') return titles.slice(0, ON_HOME);
  // Audiences rate It's a Wonderful Life highest of all, so what's animated or made for children goes first
  const made = t => t.animated || /^TV-Y/.test(t.age);
  const near = name === 'added' ? titles : titles.filter(t => t.places[0].day <= plus(today, SOON));
  return [...(near.length ? near : titles)].sort((a, b) => made(b) - made(a) || best(a, b)).slice(0, ON_HOME);
}

/* ---------- words ---------- */

function seasonWords(seasons) {
  if (!seasons.length) return '';
  if (seasons.length === 1) return `season ${seasons[0]}`;
  const unbroken = seasons.at(-1) - seasons[0] === seasons.length - 1;
  return `seasons ${unbroken ? `${seasons[0]} to ${seasons.at(-1)}` : and(seasons.map(String))}`;
}
function dayWords(name, day) {
  if (!day) return 'No date yet.';
  const words = day === today ? 'today' : say(day);
  return { leaving: `Last day is ${words}.`, added: `Added ${words}.`, coming: `Coming ${words}.` }[name];
}
// "Peacock and Paramount+. Last day is December 31."
function placeLines(title) {
  const lines = new Map();
  for (const p of title.places) {
    const key = JSON.stringify([p.day, p.seasons]);
    lines.set(key, [...(lines.get(key) ?? []), p]);
  }
  return [...lines.values()].map(([p, ...rest]) => {
    const where = and([...new Set([p, ...rest].map(x => SERVICES[x.service]))]);
    return `${[where, seasonWords(p.seasons)].filter(Boolean).join(', ')}. ${dayWords(title.name, p.day)}`;
  });
}
const servicesWords = () => state.services.length === every.length ? 'any service' : state.services.length === 1 ? SERVICES[state.services[0]] : `our ${state.services.length} services`;

/* ---------- pieces of the page ---------- */

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children.filter(c => c != null));
  return node;
}
function poster(title, eager) {
  const words = () => el('div', { className: 'poster', ariaHidden: 'true' }, title.title);
  if (!title.poster) return words();
  const image = el('img', { className: 'poster', alt: '', loading: eager ? 'eager' : 'lazy', width: 240, height: 360, src: title.poster });
  image.addEventListener('error', () => image.replaceWith(words()));
  return image;
}
const address = title => `#${title.name}/${encodeURIComponent(title.id)}`;
function openers(title, most) {
  const seen = new Set();
  return title.places.filter(p => /^https:\/\//.test(p.link ?? '') && !seen.has(p.service) && seen.add(p.service)).slice(0, most)
    .map(p => el('a', { className: 'main', href: p.link, target: '_blank', rel: 'noopener noreferrer' }, `Open in ${SERVICES[p.service]}`));
}
const failed = () => el('p', { className: 'none' }, 'The titles didn’t load. Check your connection, then reload the page.');

/* ---------- the first screen ---------- */

let shown = [], total = 0, current = -1, turn = 0; // turn: so a slow list can't draw over a newer choice

async function drawHome() {
  const mine = ++turn;
  $('kids-button').textContent = KIDS[state.kids].name;
  $('services-button').textContent = servicesWords();
  $('when-button').textContent = WHEN[state.when].name;
  try {
    const titles = await fitting(state.when);
    if (mine !== turn) return;
    shown = first(titles, state.when); total = titles.length; current = -1;
    $('row').replaceChildren(...shown.map((t, n) => {
      const link = el('a', { href: address(t), ariaLabel: t.title }, poster(t, n < 2));
      // Tapping a poster at the side brings it forward. Tapping the one in front opens it.
      link.addEventListener('click', event => { if (n !== current) { event.preventDefault(); bring(n); } });
      link.addEventListener('focus', () => { if (link.matches(':focus-visible')) bring(n); });
      return el('li', {}, link);
    }));
    $('row').hidden = !shown.length;
    document.querySelector('.turn').hidden = shown.length < 2;
    $('row').scrollLeft = 0;
    if (shown.length) front(0);
    else {
      const when = WHEN[state.when], blind = state.services.filter(s => when.blind.includes(s));
      $('now').replaceChildren(el('h2', {}, 'Nothing to show'),
        el('p', {}, blind.length === state.services.length ? `${when.none} ${and(blind.map(s => SERVICES[s]))}.` : `We found nothing ${when.name} for ${KIDS[state.kids].name} on ${servicesWords()}.`),
        el('p', {}, 'Tap a purple word above to change it.'));
    }
    const checked = Object.entries((await get(state.when)).checked).filter(([s]) => s === 'all' || state.services.includes(s)).map(([, d]) => d).sort()[0];
    $('checked').textContent = checked ? `This list was last checked ${new Date(checked).toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}.` : '';
  } catch {
    if (mine !== turn) return;
    $('row').replaceChildren(); $('now').replaceChildren(failed());
  }
}
// Writes about the poster in front
function front(n) {
  if (n === current || !shown[n]) return;
  current = n;
  const t = shown[n];
  $('now').replaceChildren(el('h2', {}, t.title), ...placeLines(t).slice(0, 2).map(line => el('p', {}, line)), el('p', {}, `Rated ${t.age}.`), ...openers(t, 1),
    el('div', { className: 'also' }, el('a', { href: address(t) }, 'About it'), total > 1 ? el('a', { href: '#all' }, `See all ${total}`) : null));
  $('before').disabled = n === 0; $('after').disabled = n === shown.length - 1;
}
const step = () => { const [a, b] = $('row').children; return b ? b.offsetLeft - a.offsetLeft : 1; };
const calm = matchMedia('(prefers-reduced-motion: reduce)');
function bring(n) { $('row').scrollTo({ left: n * step(), behavior: calm.matches ? 'instant' : 'smooth' }); }
$('row').addEventListener('scroll', () => { if ($('row').offsetParent) front(Math.min(shown.length - 1, Math.max(0, Math.round($('row').scrollLeft / step())))); }, { passive: true });
$('before').addEventListener('click', () => bring(current - 1));
$('after').addEventListener('click', () => bring(current + 1));

/* ---------- every title ---------- */

function grid(titles, line) {
  return el('ul', { className: 'grid' }, ...titles.map(t => el('li', {}, el('a', { href: address(t) }, poster(t), el('h3', {}, t.title), el('p', {}, line(t))))));
}
let room = IN_GRID; // how many are open on the "every title" screen
async function drawAll() {
  const mine = ++turn, looking = $('find').value.trim().toLowerCase(), when = WHEN[state.when];
  $('all-title').textContent = looking ? 'Find a title' : when.title;
  $('all-for').textContent = `For ${KIDS[state.kids].name}, on ${servicesWords()}.`;
  try {
    const names = looking ? Object.keys(WHEN) : [state.when];
    const titles = (await Promise.all(names.map(fitting))).flat().filter(t => t.title.toLowerCase().includes(looking));
    if (mine !== turn) return;
    const box = $('found'), some = titles.slice(0, room);
    box.replaceChildren();
    if (looking) {
      box.append(titles.length ? grid(some, t => `${SERVICES[t.places[0].service]}. ${dayWords(t.name, t.places[0].day)}`)
        : el('p', {}, 'It isn’t listed as leaving, just added or coming with these choices. It may still be there to watch.'));
    } else {
      const days = new Map();
      for (const t of some) days.set(t.places[0].day, [...(days.get(t.places[0].day) ?? []), t]);
      for (const [day, those] of days) {
        box.append(el('h2', {}, dayWords(state.when, day).replace(/\.$/, '')),
          grid(those, t => and([...new Set(t.places.filter(p => p.day === day).map(p => SERVICES[p.service]))])));
      }
      if (!titles.length) box.append(el('p', {}, 'Nothing to show. Go back and change a purple word.'));
    }
    if (titles.length > room) {
      const more = el('button', { type: 'button', className: 'main' }, `Show more (${titles.length - room} left)`);
      more.addEventListener('click', async () => { const from = room; room += IN_GRID; await drawAll(); box.querySelectorAll('.grid a')[from]?.focus({ preventScroll: true }); });
      box.append(more);
    }
  } catch { if (mine === turn) $('found').replaceChildren(failed()); }
}
let wait;
$('find').addEventListener('input', () => { clearTimeout(wait); wait = setTimeout(() => { room = IN_GRID; drawAll(); }, 150); });

/* ---------- one title ---------- */

async function drawOne(name, id) {
  const mine = ++turn, box = $('one');
  const back = el('a', { className: 'back', href: '#' }, 'Back');
  back.addEventListener('click', event => { if (cameFrom) { event.preventDefault(); history.back(); } });
  try {
    const t = together((await get(name)).items, name).find(x => x.id === id);
    if (mine !== turn) return;
    if (!t) { box.replaceChildren(back, el('h1', { tabIndex: -1 }, 'It’s no longer on the list')); return; }
    const kind = [t.kind === 'movie' ? 'Movie' : 'Show', t.year].filter(Boolean).join(', ');
    box.replaceChildren(back,
      el('div', { className: 'top' }, poster(t, true), el('div', {}, el('h1', { tabIndex: -1 }, t.title), el('p', { className: 'quiet' }, kind))),
      el('div', { className: 'where' }, ...placeLines(t).map(line => el('p', {}, line))), ...openers(t),
      t.about ? el('p', { className: 'about' }, t.about) : '',
      el('h2', {}, `Rated ${t.age}`), el('p', {}, MEANS[t.age]));
    document.title = `${t.title}: What can the kids watch?`;
  } catch { if (mine === turn) box.replaceChildren(back, failed()); }
}

/* ---------- moving between screens ---------- */

let cameFrom = false; // true once there's a screen of ours to go back to
const places = new Map(); // where you had scrolled to on each screen
let here = null;
async function go() {
  if (here !== null) { places.set(here, [scrollY, $('row').scrollLeft]); cameFrom = true; }
  const was = here;
  here = location.hash.slice(1);
  const [name, id] = here.split('/');
  const screen = id && Object.hasOwn(WHEN, name) ? 'one' : name === 'all' ? 'all' : 'home';
  for (const s of ['home', 'all', 'one']) $(s).hidden = s !== screen;
  document.title = 'What can the kids watch?';
  if (screen === 'one') await drawOne(name, decodeURIComponent(id));
  else if (screen === 'all') await drawAll();
  else if (was === null || !$('row').childElementCount) await drawHome();
  const [y, x] = (screen !== 'one' && places.get(here)) || [0, 0];
  if (screen === 'home' && x) $('row').scrollLeft = x;
  scrollTo(0, y);
  if (was !== null && screen !== 'home' && !y) $(screen).querySelector('h1')?.focus({ preventScroll: true });
}
addEventListener('hashchange', go);

/* ---------- changing the sentence ---------- */

function changed() { save(); room = IN_GRID; $('find').value = ''; places.clear(); drawHome(); }
for (const [name, choices] of Object.entries({ kids: KIDS, when: WHEN })) {
  const dialog = $(name), box = dialog.querySelector('.choices');
  $(`${name}-button`).addEventListener('click', () => {
    box.replaceChildren(...Object.entries(choices).map(([id, c]) => {
      const button = el('button', { value: id }, el('b', {}, c.name[0].toUpperCase() + c.name.slice(1)), el('small', {}, c.about));
      if (id === state[name]) button.setAttribute('aria-current', 'true');
      return button;
    }));
    dialog.returnValue = '';
    dialog.showModal();
    box.querySelector('[aria-current]').focus();
  });
  dialog.addEventListener('close', () => {
    if (!Object.hasOwn(choices, dialog.returnValue) || dialog.returnValue === state[name]) return;
    state[name] = dialog.returnValue; changed();
  });
}
$('boxes').append(...Object.entries(SERVICES).map(([id, name]) => el('label', {}, el('input', { type: 'checkbox', value: id }), name)));
const boxes = [...$('boxes').querySelectorAll('input')];
$('services-button').addEventListener('click', () => {
  for (const box of boxes) box.checked = state.services.includes(box.value);
  $('services').returnValue = '';
  $('services').showModal();
});
$('services').addEventListener('submit', () => {
  const chosen = boxes.filter(b => b.checked).map(b => b.value);
  state.services = chosen.length ? chosen : every; // none ticked means all
  changed();
});
for (const dialog of document.querySelectorAll('dialog')) dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });

go();
