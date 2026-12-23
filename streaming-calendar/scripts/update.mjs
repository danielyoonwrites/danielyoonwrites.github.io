// Refreshes the three lists the page shows: coming.json, leaving.json and added.json.
// Only family and animated titles are kept. Then each one gets its official age rating (ages.json).
//
// GitHub runs this just before publishing the website (.github/workflows/publish.yml).
//   - Once a day, or on "Run workflow", it asks the Streaming Availability API for new lists.
//   - On a merge it asks for nothing: it carries over the lists that are already on the live site.
// The lists are never committed back. The live site is where the last good copy is kept, and the
// files in data/ are the starting copy, used only if the live one can't be read.
//
// The free plan gives 1,000 requests a month, so each run spends only its share of what's left,
// on whichever lists are most overdue. If anything fails, the old list stays, with its old date.
//
// The keys come from the environment variables STREAMING_API_KEY (the lists) and TMDB_READ_TOKEN
// (the age ratings). They never go into a file. The page shows no title without a rating.

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';

const DATA = fileURLToPath(new URL('../data/', import.meta.url));
const LIVE = 'https://danielyoonwrites.github.io/streaming-calendar/data/';
const API = 'https://api.movieofthenight.com/v4/changes';
const TMDB = 'https://api.themoviedb.org/3';
const DAY = 86400;

// The service's id in the API, and the part of it that comes with a plain subscription
export const SERVICES = {
  netflix: 'netflix', prime: 'prime.subscription', disney: 'disney.subscription', hbo: 'hbo.subscription',
  apple: 'apple.subscription', hulu: 'hulu.subscription', peacock: 'peacock.subscription', paramount: 'paramount.subscription',
};
// The API knows what's coming only for these. Hulu, Peacock and Paramount+ always come back empty.
const COMING = ['netflix', 'prime', 'disney', 'hbo', 'apple'];

// How often each list should be refreshed, in days
const EVERY = { coming: 1, added: 2, leaving: 4 };
const MOST_PER_RUN = 110;
const KEEP_ADDED_DAYS = 14;

/* ---------- dates ---------- */

const eastern = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' });
export const easternDay = seconds => eastern.format(new Date(seconds * 1000));

// The day something arrives. Services release at midnight Pacific or Eastern, so Eastern time gives
// the right day for both. Exactly midnight UTC means the API knows only the date, so it's read as is.
export function comingDay(seconds) {
  if (!seconds) return null;
  return seconds % DAY === 0 ? new Date(seconds * 1000).toISOString().slice(0, 10) : easternDay(seconds);
}

// The last evening you can watch something. Services take titles down between midnight and 5 a.m.
// Eastern, so six hours earlier is always the evening before.
export const lastDay = seconds => easternDay(seconds - 6 * 3600);

/* ---------- what's left out ---------- */

const LIVE_SPORTS = /\b(NFL|NBA|WNBA|MLB|NHL|UFC|WWE|AEW|NASCAR|PGA|FIFA|MLS|LaLiga)\b|Six Kings Slam|Premier League|Gameday/i;
export const isSports = show => LIVE_SPORTS.test(show.title) && !show.genres.some(g => ['documentary', 'drama', 'comedy'].includes(g.id));

// A first, loose sieve: Field of Dreams and Black Butler get through it. The age rating is the real one.
export const maybeForKids = show => show.genres.some(g => g.id === 'family' || g.id === 'animation');

const isDaily = show => show.genres.some(g => g.id === 'news' || g.id === 'talk');

// Shows still on the air drop their oldest episodes all the time (Jeopardy!, General Hospital), and
// the API then calls the whole newest season "leaving". So the newest season of such a show is left out.
export const isRolling = (show, season, year) =>
  isDaily(show) || ((show.lastAirYear ?? 0) >= year && season >= (show.seasonCount ?? 0));

/* ---------- one line of a list ---------- */

export function toItem(change, show, day) {
  return {
    id: show.id, title: show.title, year: show.releaseYear ?? show.firstAirYear ?? null,
    kind: show.showType === 'movie' ? 'movie' : 'show',
    service: change.service.id, day, seasons: change.season ? [change.season] : [],
    link: change.link ?? null, rating: show.rating || 0,
    about: shorten(show.overview ?? '', 400), poster: show.imageSet?.verticalPoster?.w480 ?? null,
    animated: show.genres.some(g => g.id === 'animation'), tmdb: show.tmdbId ?? null, age: null,
  };
}
function shorten(text, most) {
  return text.length <= most ? text : text.slice(0, most).replace(/\s+\S*$/, '') + '…';
}

// One line for each title, service and day, with its seasons together
export function together(items) {
  const lines = new Map();
  for (const item of items) {
    const key = [item.id, item.service, item.day].join('|');
    const line = lines.get(key);
    if (!line) lines.set(key, { ...item, seasons: [...item.seasons] });
    else {
      line.seasons = [...new Set([...line.seasons, ...item.seasons])].sort((a, b) => a - b);
      line.link ??= item.link;
    }
  }
  return [...lines.values()];
}

/* ---------- asking the API ---------- */

const quota = { granted: 1000, used: 0, reset: 0, spent: 0 };

async function ask(params, key) {
  const once = () => fetch(`${API}?${new URLSearchParams(params)}`, { headers: { 'X-API-Key': key }, signal: AbortSignal.timeout(75000) }); // one Disney+ request took 48 seconds
  const response = await once().catch(once); // one more try if the first gets no answer
  quota.spent += 1;
  quota.granted = Number(response.headers.get('x-quota-granted')) || quota.granted;
  quota.used = Number(response.headers.get('x-quota-used')) || quota.used + 1;
  quota.reset = Date.parse(response.headers.get('x-quota-reset')) || quota.reset;
  if (!response.ok) throw new Error(`the API answered ${response.status}`);
  return response.json();
}

async function pages(params, key, most) {
  const changes = [], shows = {};
  let cursor;
  for (let page = 0; page < most; page += 1) {
    const answer = await ask({ country: 'us', ...params, ...(cursor && { cursor }) }, key);
    changes.push(...answer.changes);
    Object.assign(shows, answer.shows);
    cursor = answer.nextCursor;
    if (!answer.hasMore) return { changes, shows };
  }
  // A cut-off list of what's leaving would look complete, so it counts as a failure
  if (params.change_type !== 'new') throw new Error('the list was longer than expected');
  return { changes, shows };
}

const fits = show => maybeForKids(show) && !isSports(show);
const getters = {
  async coming(_, key) {
    const params = { catalogs: COMING.map(s => SERVICES[s]).join(','), change_type: 'upcoming', include_unknown_dates: 'true' };
    const answers = [await pages({ ...params, item_type: 'show' }, key, 12), await pages({ ...params, item_type: 'season' }, key, 8)];
    return together(answers.flatMap(({ changes, shows }) => changes
      .filter(c => fits(shows[c.showId]))
      .map(c => toItem(c, shows[c.showId], comingDay(c.timestamp)))));
  },
  async leaving(service, key) {
    const params = { catalogs: SERVICES[service], change_type: 'expiring' };
    const movies = await pages({ ...params, item_type: 'show', show_type: 'movie' }, key, 25);
    const seasons = await pages({ ...params, item_type: 'season' }, key, 15);
    const year = new Date().getFullYear();
    return together([
      ...movies.changes.filter(c => c.timestamp && fits(movies.shows[c.showId]))
        .map(c => toItem(c, movies.shows[c.showId], lastDay(c.timestamp))),
      ...seasons.changes.filter(c => c.timestamp && !isRolling(seasons.shows[c.showId], c.season, year) && fits(seasons.shows[c.showId]))
        .map(c => toItem(c, seasons.shows[c.showId], lastDay(c.timestamp))),
    ]);
  },
  async added(service, key) {
    const params = { catalogs: SERVICES[service], change_type: 'new', order_direction: 'desc' };
    const shows = await pages({ ...params, item_type: 'show' }, key, 2);
    const seasons = await pages({ ...params, item_type: 'season' }, key, 1);
    const year = new Date().getFullYear();
    return [shows, seasons].flatMap(answer => answer.changes
      // Prime Video adds hundreds of unknown titles a day. One counts if people have rated it, or it's new this year.
      .filter(c => { const s = answer.shows[c.showId]; return fits(s) && !isDaily(s) && (s.rating > 0 || (s.releaseYear ?? s.lastAirYear) >= year); })
      .map(c => toItem(c, answer.shows[c.showId], easternDay(c.timestamp))));
  },
};

/* ---------- which lists to refresh ---------- */

// Every list with how overdue it is: 1 means due now, 2 means twice as old as it should be
export function overdue(lists, now) {
  const tasks = [{ list: 'coming', service: 'all' }];
  for (const service of Object.keys(SERVICES)) tasks.push({ list: 'added', service }, { list: 'leaving', service });
  return tasks
    .map(t => ({ ...t, late: (now - (Date.parse(lists[t.list].checked[t.service]) || 0)) / (EVERY[t.list] * DAY * 1000) }))
    .filter(t => t.late >= 0.8) // a run can start a few hours early
    .sort((a, b) => b.late - a.late || (a.list === 'coming' ? -1 : 1));
}

export function share({ granted, used, reset }, now) {
  const days = Math.max(1, Math.ceil((reset - now) / (DAY * 1000)));
  return Math.min(MOST_PER_RUN, Math.max(0, Math.floor((granted - used - 20) / days)));
}

export function putIn(list, name, service, items, now) {
  if (name === 'coming') list.items = items;
  else {
    const mine = list.items.filter(i => i.service === service);
    // Nothing at all, where there was a long list, is more likely a problem at the API than the truth
    if (!items.length && mine.length > 10) throw new Error('the new list came back empty');
    const oldest = easternDay(now / 1000 - KEEP_ADDED_DAYS * DAY);
    const fresh = name === 'added' ? together([...items, ...mine]).filter(i => i.day >= oldest) : items;
    list.items = [...list.items.filter(i => i.service !== service), ...fresh];
  }
  list.checked[service] = new Date(now).toISOString();
}

/* ---------- age ratings ---------- */

// Mildest first. When a title has several ratings, the strictest one counts.
const RATINGS = ['TV-Y', 'G', 'TV-G', 'TV-Y7', 'PG', 'TV-PG', 'PG-13', 'TV-14', 'R', 'TV-MA', 'NC-17'];

export function strictest(ratings) {
  const known = ratings.map(r => (r ?? '').replace(/-FV$/, '')).filter(r => RATINGS.includes(r));
  return known.sort((a, b) => RATINGS.indexOf(b) - RATINGS.indexOf(a))[0] ?? null;
}

// The American rating in TMDB's answer, for a movie (certification) or a show (rating)
export const ratingIn = answer => strictest((answer.results ?? []).filter(r => r.iso_3166_1 === 'US')
  .flatMap(r => r.release_dates ? r.release_dates.map(d => d.certification) : [r.rating]));

// TMDB doesn't allow keeping its data for more than six months, so a rating is asked for again after
// 90 days. One that wasn't found is asked for again after a week.
export const isStale = (entry, now) => !entry || now - Date.parse(entry.on) > (entry.age ? 90 : 7) * DAY * 1000;

export async function addAges(lists, ages, token, now, get = fetch) {
  const items = NAMES.flatMap(name => lists[name].items).filter(i => i.tmdb);
  const wanted = [...new Set(items.map(i => i.tmdb))];
  const ask = token ? wanted.filter(id => isStale(ages[id], now)) : [];
  let found = 0, problem = null;
  const worker = async () => {
    while (ask.length && !problem) {
      const id = ask.shift();
      try {
        const url = `${TMDB}/${id}/${id.startsWith('movie/') ? 'release_dates' : 'content_ratings'}`;
        const response = await get(url, { headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' }, signal: AbortSignal.timeout(15000) });
        if (response.status === 401 || response.status === 429) { problem = `TMDB answered ${response.status}`; return; }
        if (!response.ok && response.status !== 404) continue; // tried again tomorrow
        ages[id] = { age: response.ok ? ratingIn(await response.json()) : null, on: new Date(now).toISOString().slice(0, 10) };
        found += 1;
      } catch { /* tried again tomorrow */ }
    }
  };
  await Promise.all(Array.from({ length: 8 }, worker));
  // Only the ratings still in use are kept, and none past six months
  for (const id of Object.keys(ages)) if (!wanted.includes(id) || now - Date.parse(ages[id].on) > 180 * DAY * 1000) delete ages[id];
  for (const item of NAMES.flatMap(name => lists[name].items)) item.age = ages[item.tmdb]?.age ?? null;
  return { found, problem };
}

/* ---------- the run ---------- */

const EMPTY = () => ({ checked: {}, items: [] });
const NAMES = ['coming', 'leaving', 'added'];
const FILES = [...NAMES, 'ages'];

async function loadLists() {
  try {
    const got = await Promise.all(FILES.map(async name => {
      const response = await fetch(`${LIVE}${name}.json?${Date.now()}`, { signal: AbortSignal.timeout(20000) });
      if (!response.ok) throw new Error(String(response.status));
      return [name, await response.json()];
    }));
    return { lists: Object.fromEntries(got), live: true };
  } catch (error) {
    console.log(`The live lists can't be read (${error.message}), so this starts from the copy in the repository.`);
    const got = await Promise.all(FILES.map(async name => [name, JSON.parse(await readFile(`${DATA}${name}.json`, 'utf8').catch(() => 'null')) ?? (name === 'ages' ? {} : EMPTY())]));
    return { lists: Object.fromEntries(got), live: false };
  }
}

async function main() {
  const key = process.env.STREAMING_API_KEY;
  const { lists, live } = await loadLists();
  const justAMerge = process.env.GITHUB_EVENT_NAME === 'push' && live;

  if (!key) console.log('There is no key (STREAMING_API_KEY), so the lists stay as they are.');
  else if (justAMerge) console.log('This is a merge, so the lists stay as they are until the daily run.');
  else {
    const now = Date.now();
    let allowed = Infinity;
    for (const { list, service } of overdue(lists, now)) {
      if (quota.spent >= allowed) { console.log(`Used today's share (${quota.spent} requests). The rest waits for tomorrow.`); break; }
      try {
        const items = await getters[list](service, key);
        putIn(lists[list], list, service, items, now);
        console.log(`${list} / ${service}: ${items.length} titles`);
      } catch (error) {
        console.log(`${list} / ${service}: kept the old list, because ${error.message}`);
        if (/40[13]|429/.test(error.message)) break; // a wrong key, or nothing left this month
      }
      if (allowed === Infinity) allowed = share({ ...quota, used: quota.used - quota.spent }, now);
    }
    console.log(`Requests: ${quota.spent} now, ${quota.used} of ${quota.granted} this month.`);
  }
  const token = process.env.TMDB_READ_TOKEN;
  const { found, problem } = await addAges(lists, lists.ages, token, Date.now());
  if (!token) console.log('There is no TMDB token (TMDB_READ_TOKEN), so new titles stay hidden until they have an age rating.');
  else console.log(`Age ratings: ${found} looked up${problem ? `, then stopped because ${problem}` : ''}.`);
  const all = NAMES.flatMap(name => lists[name].items);
  console.log(`${all.filter(i => i.age).length} of ${all.length} titles have an age rating.`);

  await mkdir(DATA, { recursive: true });
  for (const name of FILES) await writeFile(`${DATA}${name}.json`, JSON.stringify(lists[name]));
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) await main();
