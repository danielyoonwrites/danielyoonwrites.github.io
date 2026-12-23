// Streaming calendar: draws the page from three lists that GitHub refreshes once a day
// (scripts/update.mjs makes them). Your choices stay in this browser.

const SERVICES = {
  netflix: 'Netflix', prime: 'Prime Video', disney: 'Disney+', hbo: 'HBO Max',
  apple: 'Apple TV', hulu: 'Hulu', peacock: 'Peacock', paramount: 'Paramount+',
};
// These three don't say ahead of time what's coming (the API's own rule)
const SILENT = ['hulu', 'peacock', 'paramount'];
// The API gives no leaving dates for these two
const NO_LEAVING = ['disney', 'apple'];
const WORDS = {
  coming: { empty: 'Nothing is listed as coming on these services.', count: n => `${titles(n)} coming` },
  leaving: { empty: 'Nothing is listed as leaving these services.', count: n => `Last day to watch ${titles(n)}` },
  added: { empty: 'Nothing new is listed on these services.', count: n => `${titles(n)} added` },
};
const FIRST = 12, MORE = 24;

const $ = id => document.getElementById(id);
const titles = n => `${n.toLocaleString('en-US')} ${n === 1 ? 'title' : 'titles'}`;

/* ---------- days, written as 2026-12-31 ---------- */

const at = day => new Date(`${day}T12:00:00Z`);
const plus = (day, n) => new Date(at(day).getTime() + n * 864e5).toISOString().slice(0, 10);
const say = (day, options) => at(day).toLocaleDateString('en-US', { timeZone: 'UTC', ...options });
const long = day => say(day, { weekday: 'long', month: 'long', day: 'numeric' });
const short = day => say(day, { month: 'short', day: 'numeric' });
const now = new Date();
const today = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map(n => String(n).padStart(2, '0')).join('-');

/* ---------- your choices ---------- */

function load() {
  try { return JSON.parse(localStorage.getItem('streaming-calendar')) ?? {}; } catch { return {}; }
}
const saved = load();
const state = {
  list: 'coming', day: null, shown: FIRST,
  services: new Set((Array.isArray(saved.services) ? saved.services : Object.keys(SERVICES)).filter(s => s in SERVICES)),
  kind: ['movie', 'show'].includes(saved.kind) ? saved.kind : 'all',
};
if (!state.services.size) state.services = new Set(Object.keys(SERVICES));
function save() {
  try { localStorage.setItem('streaming-calendar', JSON.stringify({ services: [...state.services], kind: state.kind })); } catch { /* a private window: the choices last until it closes */ }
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
const mine = item => state.services.has(item.service) && (state.kind === 'all' || item.kind === state.kind);
// A list can be a day or two old, so days that have passed are left out here
const current = (name, item) => name === 'added' ? item.day <= today : !item.day || item.day >= today;
const best = (a, b) => b.rating - a.rating || a.title.localeCompare(b.title);

/* ---------- drawing ---------- */

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children.filter(c => c != null));
  return node;
}

function seasonWords(seasons) {
  if (!seasons.length) return null;
  if (seasons.length === 1) return `Season ${seasons[0]}`;
  const unbroken = seasons.at(-1) - seasons[0] === seasons.length - 1;
  return unbroken ? `Seasons ${seasons[0]} to ${seasons.at(-1)}` : `Seasons ${seasons.join(', ')}`;
}

function blank(title) {
  return el('div', { className: 'poster', ariaHidden: 'true' }, [...title.replace(/^(the|a|an) /i, '')][0]?.toUpperCase() ?? '');
}

function row(item, when) {
  let poster = blank(item.title);
  if (item.poster) {
    poster = el('img', { className: 'poster', alt: '', loading: 'lazy', width: 76, height: 114, src: item.poster });
    poster.addEventListener('error', event => event.target.replaceWith(blank(item.title)));
  }
  // A show's year is the year it began, so it isn't put next to a season
  const facts = item.kind === 'show' && item.seasons.length ? seasonWords(item.seasons) : [item.kind === 'movie' ? 'Movie' : 'Show', item.year].filter(Boolean).join(', ');
  const link = item.link && /^https:\/\//.test(item.link)
    ? el('a', { href: item.link, target: '_blank', rel: 'noopener noreferrer' }, `Open in ${SERVICES[item.service]}`, el('span', { className: 'hide' }, `: ${item.title}`))
    : el('p', { className: 'facts' }, SERVICES[item.service]);
  return el('li', {}, poster, el('div', { className: 'words' },
    el('h3', {}, item.title), el('p', { className: 'facts' }, facts),
    when ? el('p', {}, when) : null,
    state.list === 'coming' && !when && item.about ? el('p', { className: 'about' }, item.about) : null, link));
}

function rows(items, whenOf = () => null) {
  const list = el('ul', { className: 'titles' });
  const box = el('div', {}, list);
  let shown = 0;
  const button = el('button', { type: 'button', className: 'more' });
  const add = n => {
    const next = items.slice(shown, shown + n);
    const from = shown;
    list.append(...next.map(i => row(i, whenOf(i))));
    shown += next.length;
    if (shown < items.length) { button.textContent = `Show more (${(items.length - shown).toLocaleString('en-US')} left)`; box.append(button); }
    else button.remove();
    return list.children[from];
  };
  button.addEventListener('click', () => { const first = add(MORE); if (first) { first.tabIndex = -1; first.focus({ preventScroll: true }); } });
  add(FIRST);
  return box;
}

function drawCalendar(byDay) {
  const box = $('calendar');
  box.replaceChildren();
  const days = [...byDay.keys()].sort();
  if (!days.length) return;
  const first = state.list === 'added' ? days[0] : today;
  const last = state.list === 'added' ? today : days.at(-1);
  const start = plus(first, -at(first).getUTCDay());
  const months = [first, last].map(d => say(d, { month: 'long' }));
  box.append(el('h2', { className: 'month' }, months[0] === months[1] ? months[0] : months.join(' and ')),
    el('div', { className: 'week names', ariaHidden: 'true' }, ...['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(n => el('span', {}, n))));
  for (let sunday = start; sunday <= last; sunday = plus(sunday, 7)) {
    const week = el('div', { className: 'week' });
    for (let n = 0; n < 7; n += 1) {
      const day = plus(sunday, n), count = byDay.get(day)?.length ?? 0;
      const cell = el(count ? 'button' : 'div', { className: `day${day === today ? ' today' : ''}` },
        el('b', {}, day.endsWith('-01') && count ? short(day) : String(Number(day.slice(8)))), count ? el('small', {}, count.toLocaleString('en-US')) : null);
      if (count) {
        cell.type = 'button';
        cell.ariaPressed = String(day === state.day);
        cell.ariaLabel = `${long(day)}, ${titles(count)}`;
        cell.addEventListener('click', () => {
          state.day = day;
          draw().then(() => { [...box.querySelectorAll('[aria-pressed="true"]')][0]?.focus({ preventScroll: true }); });
        });
      } else cell.ariaHidden = 'true';
      week.append(cell);
    }
    box.append(week);
  }
}

function drawNote() {
  const [silent, words] = state.list === 'coming' ? [SILENT, n => `${n} ${n.includes(' and ') ? 'don’t' : 'doesn’t'} say ahead of time what’s coming. Look under Added.`]
    : state.list === 'leaving' ? [NO_LEAVING, n => `There are no leaving dates for ${n}.`] : [[], null];
  const names = silent.filter(s => state.services.has(s)).map(s => SERVICES[s]);
  $('note').hidden = !names.length;
  if (names.length) $('note').textContent = words(new Intl.ListFormat('en-US').format(names));
}

function drawTools() {
  const n = state.services.size, all = Object.keys(SERVICES).length;
  $('services-button').textContent = n === all ? 'All 8 services' : n === 1 ? SERVICES[[...state.services][0]] : `My ${n} services`;
  $('kind').value = state.kind;
  for (const link of document.querySelectorAll('.sign nav a')) {
    if (link.hash === `#${state.list}`) link.setAttribute('aria-current', 'page'); else link.removeAttribute('aria-current');
  }
}

let turn = 0; // so a slow list can't draw over a newer choice
async function draw() {
  const mineNow = ++turn;
  drawTools();
  const looking = $('find').value.trim().toLowerCase();
  document.querySelector('.split').classList.toggle('finding', Boolean(looking));
  try {
    if (looking) return await drawFound(looking, mineNow);
    const data = await get(state.list);
    if (mineNow !== turn) return;
    drawNote();
    const items = data.items.filter(i => mine(i) && current(state.list, i));
    const byDay = new Map();
    for (const i of items) if (i.day) byDay.set(i.day, [...(byDay.get(i.day) ?? []), i]);
    const days = [...byDay.keys()].sort();
    if (!byDay.has(state.day)) state.day = state.list === 'added' ? days.at(-1) : days[0];
    drawCalendar(byDay);
    const box = $('list');
    box.replaceChildren();
    if (!items.length) box.append(el('p', { className: 'empty' }, WORDS[state.list].empty));
    if (state.day) {
      const those = byDay.get(state.day).sort(best);
      box.append(el('h2', {}, state.day === today ? 'Today' : long(state.day)), el('p', { className: 'count' }, WORDS[state.list].count(those.length)), rows(those));
    }
    const undated = items.filter(i => !i.day).sort(best);
    if (undated.length) box.append(el('details', { open: !state.day }, el('summary', {}, `No date yet (${undated.length})`), rows(undated)));
    const checked = Object.entries(data.checked).filter(([s]) => s === 'all' || state.services.has(s)).map(([, d]) => d).sort()[0];
    $('checked').textContent = checked ? `This list was last checked ${new Date(checked).toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}.` : '';
  } catch {
    if (mineNow !== turn) return;
    $('calendar').replaceChildren();
    $('list').replaceChildren(el('p', { className: 'empty' }, 'The list didn’t load. Check your connection, then reload the page.'));
  }
}

async function drawFound(looking, mineNow) {
  const names = ['coming', 'leaving', 'added'];
  const lists = await Promise.all(names.map(get));
  if (mineNow !== turn) return;
  $('note').hidden = true;
  $('calendar').replaceChildren();
  const found = names.flatMap((name, n) => lists[n].items
    .filter(i => mine(i) && current(name, i) && i.title.toLowerCase().includes(looking)).map(i => ({ ...i, name })))
    .sort((a, b) => b.title.toLowerCase().startsWith(looking) - a.title.toLowerCase().startsWith(looking) || best(a, b));
  const when = i => i.name === 'coming' ? (i.day ? `Coming ${short(i.day)}` : 'Coming, no date yet') : i.name === 'leaving' ? `Last day ${short(i.day)}` : `Added ${short(i.day)}`;
  $('list').replaceChildren(el('h2', {}, found.length ? titles(found.length) : 'No match'),
    found.length ? rows(found, when) : el('p', { className: 'empty' }, 'It isn’t listed as coming, leaving or just added on your services. It may still be there to watch.'));
}

/* ---------- what you tap ---------- */

function fromAddress() {
  const name = location.hash.slice(1);
  state.list = name in WORDS ? name : 'coming';
  state.day = null;
  $('find').value = '';
  draw();
}
addEventListener('hashchange', fromAddress);

$('kind').addEventListener('change', event => { state.kind = event.target.value; save(); draw(); });
let wait;
$('find').addEventListener('input', () => { clearTimeout(wait); wait = setTimeout(draw, 150); });

const dialog = $('services');
$('service-boxes').append(...Object.entries(SERVICES).map(([id, name]) => el('label', {}, el('input', { type: 'checkbox', value: id }), name)));
const boxes = [...dialog.querySelectorAll('input')];
$('services-button').addEventListener('click', () => {
  for (const box of boxes) box.checked = state.services.has(box.value);
  dialog.showModal();
});
dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
dialog.addEventListener('close', () => {
  const chosen = boxes.filter(b => b.checked).map(b => b.value);
  state.services = new Set(chosen.length ? chosen : Object.keys(SERVICES)); // none ticked means all
  save();
  draw();
});

fromAddress();
