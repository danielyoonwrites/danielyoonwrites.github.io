// The planner's small server. It asks the AI two things: for a first list of tasks (a draft), and whether what somebody wrote down about one
// task is enough (a check). It passes the answer on while the AI is still writing. It works out no dates: the app does that.
//
//   GET  /status                           how many free drafts and checks this visitor has left
//   POST /draft   { project, passcode? }   the AI's answer, as it comes
//   POST /check   { work, passcode? }      the same
//   POST /owner   { passcode }             what was used today and this month
//   GET  /                                 for Dan, in a browser: is it running, and are both secrets there?
//
// It runs in Dan's Cloudflare account as a Worker named “project-planner.” Cloudflare puts this file there after every merge.
// Two secrets live only in Cloudflare's dashboard, never in this file, because everyone can read it:
//   ANTHROPIC_API_KEY   the key to the AI
//   PASSCODE            what Dan types to use his own drafts
//
// What it keeps: numbers. How many drafts and checks today and this month, what they cost, and a scrambled code for each connection that
// used one today. Never what anybody typed, and never what the AI wrote.

import { DurableObject } from 'cloudflare:workers';
import { AI, MOST, WORK, whatFits, newestDays, rules, question, checkRules, checkQuestion, centsFor } from '../js/ask.js';

const SITE = 'https://danielyoonwrites.github.io';

// Dan's limits. Everything is paid from the $100 a month of API credit in his plan, which Living in the Word uses, too. Raising any of these is his decision.
//   each       free ones a day for one visitor (one internet connection)
//   everyone   free ones a day for all visitors together
//   owner      a day with the passcode
//   aside      cents set aside for one while it's being written, until its real cost is known
//   room       how much the AI may write, in tokens, its thinking included
const LIMITS = {
  draft: { each: 2, everyone: 20, owner: 10, aside: 10, room: 8000 },          // December 22, 2026
  check: { each: 3, everyone: 30, owner: 20, aside: 5, room: 4000 },           // SUGGESTED, not decided yet
};
const MONTH = 6000;         // cents. When a month's drafts and checks have cost $60 together, nobody gets another one until the next month.
const TRIES = 10;           // wrong passcodes a day from one connection
const LETTERS = 12;         // at least, in the passcode. Somebody with many connections gets around the ten tries, but nobody guesses four random words.

// ---------- The counts ----------
// One small record for the whole app. Everything in here runs one at a time, so two visitors can never take the same last draft.
export class Counts extends DurableObject {
  // Today's numbers and this month's. A new day or a new month starts at zero. Drafts and checks are counted apart, and their cost together.
  page() {
    const was = this.ctx.storage.kv.get('page') || {}, day = today(), month = day.slice(0, 7), d = was.day === day ? was : {}, m = was.month === month ? was : {};
    const tally = (d = {}, m = {}) => ({ free: d.free || 0, owner: d.owner || 0, people: d.people || {}, month: m.month || 0, cents: m.cents || 0 });
    return { day, wrong: d.wrong || {}, month, cents: m.cents || 0, trouble: was.trouble || null,
      draft: tally(d.draft || d, m.draft || { month: m.drafts, cents: m.cents }), check: tally(d.check, m.check) };          // before there were checks, the numbers of the drafts stood by themselves
  }
  keep(page) { this.ctx.storage.kv.put('page', page); }

  // what: 'draft' or 'check'. pass: 'right', 'wrong', or '' for a visitor. Says why there's none left, or '' if there is one.
  why(p, what, who, pass) {
    const has = LIMITS[what], used = p[what];
    if (pass && (p.wrong[who] || 0) >= TRIES) return 'too-many-tries';
    if (pass === 'wrong') return 'passcode';
    if (p.cents + has.aside > MONTH) return 'month';
    if (pass) return used.owner >= has.owner ? 'you' : '';
    return (used.people[who] || 0) >= has.each ? 'you' : used.free >= has.everyone ? 'everyone' : '';
  }
  left(p, what, who, pass) { const has = LIMITS[what], used = p[what]; return this.why(p, what, who, pass) ? 0 : pass ? has.owner - used.owner : Math.min(has.each - (used.people[who] || 0), has.everyone - used.free); }
  // A wrong passcode counts. The list stays short: at 500 connections, the one that's been on it longest makes room.
  missed(p, who) { if (Object.keys(p.wrong).length >= 500 && !p.wrong[who]) delete p.wrong[Object.keys(p.wrong)[0]]; p.wrong[who] = (p.wrong[who] || 0) + 1; this.keep(p); }

  look(who, pass) {
    const p = this.page(), left = what => ({ left: this.left(p, what, who, pass), why: this.why(p, what, who, pass) }), draft = left('draft');
    if (draft.why === 'passcode') this.missed(p, who);
    if (!pass) return { ...draft, checks: left('check') };
    if (pass === 'wrong' || draft.why === 'too-many-tries') return draft;
    const day = what => ({ today: { yours: p[what].owner, visitors: p[what].free } }), most = what => ({ yours: LIMITS[what].owner, visitors: LIMITS[what].everyone });
    return { ...draft, ...day('draft'), month: { drafts: p.draft.month, cents: p.cents }, most: { ...most('draft'), cents: MONTH }, trouble: p.trouble,
      checks: { ...left('check'), ...day('check'), month: { checks: p.check.month, cents: p.check.cents }, most: most('check') } };
  }
  // Takes one, and sets its money aside.
  take(what, who, pass) {
    const p = this.page(), why = this.why(p, what, who, pass), used = p[what], { aside } = LIMITS[what];
    if (why === 'passcode') this.missed(p, who);
    if (why) return { why };
    if (pass) used.owner++; else { used.free++; used.people[who] = (used.people[who] || 0) + 1; }
    used.month++; used.cents = round(used.cents + aside); p.cents = round(p.cents + aside); this.keep(p);
    return { ticket: { what, day: p.day, month: p.month, who, pass } };
  }
  // What became of it. If the cost isn't known, the money set aside stays on the books. `back`: the AI never wrote anything, so it doesn't count.
  settle({ what, day, month, who, pass }, { cents = LIMITS[what].aside, back = false, trouble = null }) {
    const p = this.page(), used = p[what], more = (back ? 0 : cents) - LIMITS[what].aside;
    if (p.month === month) { p.cents = round(p.cents + more); used.cents = round(used.cents + more); if (back) used.month--; }
    if (p.day === day && back) { if (pass) used.owner--; else { used.free--; used.people[who]--; } }
    p.trouble = trouble && { why: trouble, on: p.day }; this.keep(p);
  }
}
const round = cents => Math.max(0, Math.round(cents * 100) / 100);
// The day in California, where Dan lives: the counts start over at midnight there.
const today = () => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(Date.now())).map(x => [x.type, x.value])); return `${p.year}-${p.month}-${p.day}`; };

// ---------- Who's asking ----------
const scramble = async text => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))].map(b => b.toString(16).padStart(2, '0')).join('');
// The same home or phone can have countless of the newer, long addresses. Their first half says which connection it is.
export function connection(address) {
  if (!address.includes(':')) return address;
  const [a, b] = address.split('::'), start = a ? a.split(':') : [], end = b ? b.split(':') : [];
  return [...start, ...(b === undefined ? [] : Array(Math.max(0, 8 - start.length - end.length)).fill('0')), ...end].slice(0, 4).map(x => x.replace(/^0+(?=.)/, '').toLowerCase()).join(':');
}
const whoIs = async (request, env) => (await scramble(`${env.PASSCODE}|${today()}|${connection(request.headers.get('CF-Connecting-IP') || '')}`)).slice(0, 20);
const passOf = async (typed, env) => !typed ? '' : await scramble(String(typed).trim()) === await scramble(env.PASSCODE.trim()) ? 'right' : 'wrong';

// ---------- What comes in ----------
// Only these fields, only this long. Nothing else a visitor sends ever reaches the AI, so this can't be used as a chat.
const text = (v, most) => typeof v === 'string' ? v.replace(/[<>]/g, ' ').replace(/\r\n?/g, '\n').trim().slice(0, most).toWellFormed() : '';
const line = (v, most) => text(v, 1000).replace(/\s+/g, ' ').slice(0, most).toWellFormed();
const date = v => { try { return v >= '2000-01-01' && v <= '2099-12-31' && new Date(`${v}T00:00:00Z`).toISOString().slice(0, 10) === v ? v : ''; } catch { return ''; } };
export function clean(p) {
  if (!p || typeof p !== 'object') return null;
  const name = line(p.name, MOST.name), start = date(p.start); if (!name || !start) return null;
  const have = whatFits((Array.isArray(p.have) ? p.have : []).slice(0, 1000).map(x => line(x, MOST.each)).filter(Boolean));
  return { name, goal: text(p.goal, MOST.goal), start, due: date(p.due), workdays: [...new Set(Array.isArray(p.workdays) ? p.workdays : [])].filter(d => Number.isInteger(d) && d >= 0 && d <= 6).sort(),
    room: Number.isInteger(p.room) && p.room > 0 && p.room < 1e5 ? p.room : 0, typed: text(p.typed, MOST.typed), have };
}
// What somebody wrote about one task
export function cleanWork(w) {
  if (!w || typeof w !== 'object') return null;
  const some = (v, most) => (Array.isArray(v) ? v : []).filter(x => x && typeof x === 'object').slice(-most), project = line(w.project, MOST.name), task = line(w.task, WORK.task);
  const days = newestDays(some(w.days, 400).map(d => ({ on: date(d.on), text: text(d.text, WORK.wrote) })).filter(d => d.on && d.text)); if (!project || !task || !days.length) return null;
  const last = w.last && typeof w.last === 'object' ? { on: date(w.last.on), text: text(w.last.text, WORK.last) } : {};
  return { project, task, days, goal: text(w.goal, MOST.goal), part: line(w.part, WORK.task), doneWhen: text(w.doneWhen, WORK.doneWhen), note: text(w.note, WORK.note),
    before: some(w.before, WORK.near).map(t => ({ name: line(t.name, WORK.task), done: t.done === true })).filter(t => t.name),
    after: (Array.isArray(w.after) ? w.after : []).slice(0, WORK.near).map(x => line(x, WORK.task)).filter(Boolean), last: last.on && last.text ? last : null };
}
async function bodyOf(request) {
  const words = await request.text(); if (words.length > 40000) return null;            // more than everything above can be, together
  try { const body = JSON.parse(words); return body && typeof body === 'object' ? body : null; } catch { return null; }
}

// ---------- Asking the AI ----------
// While it thinks, it can say in a few words what it's working on (“titles”). They're a beta: if Anthropic ever turns them down, it goes on without.
// The rules go in one place, and what somebody typed in another.
const ASK = { draft: p => [rules(p), question(p)], check: w => [checkRules(), checkQuestion(w)] };
const ask = (what, [system, content], env, titles) => fetch('https://api.anthropic.com/v1/messages', {
  method: 'POST',
  headers: { 'content-type': 'application/json', authorization: `Bearer ${env.ANTHROPIC_API_KEY.trim()}`, 'anthropic-version': '2026-10-21', ...(titles ? { 'anthropic-beta': 'thinking-display-titles-2026-12-01' } : {}) },
  body: JSON.stringify({ model: AI.model, max_tokens: LIMITS[what].room, stream: true, output_config: { effort: 'medium' }, ...(titles ? { thinking: { type: 'adaptive', display: 'titles' } } : {}), system, messages: [{ role: 'user', content }] }),
});
// Why the AI said no, in one word. credit: the month's money is gone. busy: too much going on right now. key: the key is wrong or has run out.
async function whyNot(answer) {
  let error = {}; try { error = (await answer.json()).error || {}; } catch { /* no reason given */ }
  console.error(`The AI said no: ${answer.status} ${error.type || ''} ${String(error.message || '').slice(0, 200)}`);
  if (error.details?.error_code === 'enforced_spend_limit_reached' || /usage limits|credit balance/i.test(error.message || '')) return 'credit';
  return answer.status === 429 || answer.status === 529 ? 'busy' : answer.status === 401 || answer.status === 403 ? 'key' : 'ai';
}
// What an answer cost, from the answer itself: the first event says how much the AI read, and one near the end how much it wrote.
// Without both (it broke off), the cost isn't known.
export function costIn(answer) {
  const said = kind => [...answer.matchAll(new RegExp(`^event: ${kind}\\r?\\ndata: (.+)$`, 'gm'))].map(m => JSON.parse(m[1])).pop(), first = said('message_start'), last = said('message_delta');
  return first && last ? centsFor({ ...first.message.usage, ...last.usage }) : undefined;
}

// ---------- What it does ----------
async function answerTo(what, body, who, pass, env, ctx, hungUp, reply) {
  const about = what === 'draft' ? clean(body.project) : cleanWork(body.work); if (!about) return reply({ error: 'project' }, 400);
  const counts = env.COUNTS.getByName('all'), { why, ticket } = await counts.take(what, who, pass);
  if (why) return reply({ error: why }, why === 'passcode' ? 403 : 429);
  // From here on it's on the books, so what became of it has to get there, too. A visitor may hang up before the AI has begun, and
  // then Cloudflare stops everything that isn't in waitUntil.
  return new Promise(answer => ctx.waitUntil(write(ASK[what](about), ticket, counts, env, hungUp, (...x) => answer(reply(...x))).catch(e => { console.error(e); answer(reply({ error: 'server' }, 500)); })));
}
async function write(words, ticket, counts, env, hungUp, answer) {
  let ai, trouble = 'ai';
  try { ai = await ask(ticket.what, words, env, true); if (ai.status === 400) ai = await ask(ticket.what, words, env, false); if (!ai.ok) trouble = await whyNot(ai); } catch { ai = null; }
  if (!ai?.ok) { await counts.settle(ticket, { back: true, trouble }); return answer({ error: trouble }, trouble === 'busy' || trouble === 'credit' ? 429 : 502); }
  // One copy goes to the phone as it comes. The other one is read for its cost, but only after the phone has everything (or hung up):
  // reading both at once held the phone's copy back until the very end (measured in Cloudflare's runtime, December 22, 2026).
  const [copy, second] = ai.body.tee(), { readable: toPhone, writable } = new IdentityTransformStream();
  answer(toPhone, 200, { 'content-type': 'text/event-stream; charset=utf-8' });
  await copy.pipeTo(writable, { preventCancel: true, signal: hungUp }).catch(() => {});
  await counts.settle(ticket, { cents: await new Response(second).text().then(costIn).catch(() => undefined) });
}

export default {
  async fetch(request, env, ctx) {
    const path = new URL(request.url).pathname, mine = request.headers.get('Origin') === SITE;
    const headers = { 'cache-control': 'no-store', vary: 'Origin', ...(mine ? { 'access-control-allow-origin': SITE } : {}) };
    const reply = (what, status = 200, more = { 'content-type': 'application/json' }) => new Response(what === null || what instanceof ReadableStream ? what : JSON.stringify(what), { status, headers: { ...headers, ...(what === null ? {} : more) } });
    const asks = path === '/draft' || path === '/check', missing = [!env.ANTHROPIC_API_KEY?.trim() && 'ANTHROPIC_API_KEY', !(env.PASSCODE?.trim().length >= LETTERS) && `a PASSCODE with at least ${LETTERS} letters`].filter(Boolean);
    if (path === '/' && request.method === 'GET') return new Response(`The server of Assistant to the Project Manager is running. ${missing.length ? `Still missing in Cloudflare: ${missing.join(' and ')}.` : 'Both secrets are in place.'}`, { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } });
    if (!mine) return reply({ error: 'site' }, 403);
    if (request.method === 'OPTIONS') { Object.assign(headers, { 'access-control-allow-methods': 'GET, POST', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400' }); return reply(null, 204); }
    if (request.method !== (path === '/status' ? 'GET' : 'POST') || !['/status', '/draft', '/check', '/owner'].includes(path)) return reply({ error: 'address' }, 404);
    if (missing.length) return reply({ left: 0, why: 'setup', error: 'setup', missing }, asks ? 503 : 200);
    try {
      const who = await whoIs(request, env);
      if (path === '/status') return reply(await env.COUNTS.getByName('all').look(who, ''));
      const body = await bodyOf(request); if (!body) return reply({ error: 'project' }, 400);
      const pass = await passOf(body.passcode, env);
      return asks ? await answerTo(path.slice(1), body, who, pass, env, ctx, request.signal, reply) : reply(await env.COUNTS.getByName('all').look(who, pass || 'wrong'));
    } catch (e) { console.error(e); return reply({ error: 'server' }, 500); }
  },
};
