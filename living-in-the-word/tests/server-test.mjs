// Checks for the server (server/worker.js): signing in, the owner's page (sign-up step S4)
// and the invite email, with stand-ins for Cloudflare D1 (Node's own SQLite), Resend and
// Anthropic. Nothing real is called. Written October 29, 2026; see PROGRESS.md, "How to run
// and check it." Run from the repository folder: node living-in-the-word/tests/server-test.mjs
// Needs Node 22 or newer (for node:sqlite). Success ends with "... passed, 0 failed".
import { DatabaseSync } from 'node:sqlite';
import { copyFileSync, mkdtempSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';

// worker.js is copied to a temporary folder as a module (.mjs), so Node can load it
const source = fileURLToPath(new URL('../server/worker.js', import.meta.url));
const work = mkdtempSync(path.join(os.tmpdir(), 'living-in-the-word-tests-'));
copyFileSync(source, path.join(work, 'worker.mjs'));

// ---- D1 stand-in: prepare/bind/first/run/all, and batch as one transaction.
// hold() makes every batch wait until the function it returns is called, and waiting() says
// how many are waiting. So requests sent at the same moment can all read their counts before
// any of them adds one, as on Cloudflare, where each step is a trip over the network (section 25).
// trips() counts the trips to the database: each first, run, all or batch (section 26).
export function makeD1() {
  const db = new DatabaseSync(':memory:');
  let gate = null;   // while set, every batch waits for it
  let waiting = 0;
  let trips = 0;
  class Statement {
    constructor(sql, params = []) { this.sql = sql; this.params = params; }
    bind(...params) { return new Statement(this.sql, params); }
    runNow() {
      const statement = db.prepare(this.sql);
      if (/^\s*select/i.test(this.sql)) return { results: statement.all(...this.params).map((row) => ({ ...row })), success: true };
      const info = statement.run(...this.params);
      return { results: [], success: true, meta: { changes: info.changes } };
    }
    async first() {
      trips += 1;
      const row = db.prepare(this.sql).get(...this.params);
      return row ? { ...row } : null;
    }
    async run() { trips += 1; return this.runNow(); }
    async all() { trips += 1; return this.runNow(); }
  }
  return {
    prepare: (sql) => new Statement(sql),
    async batch(statements) {
      trips += 1;
      if (gate) { waiting += 1; await gate; waiting -= 1; }
      db.exec('BEGIN');
      try {
        const results = statements.map((statement) => statement.runNow());
        db.exec('COMMIT');
        return results;
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },
    hold() {
      let open;
      gate = new Promise((resolve) => { open = resolve; });
      return () => { gate = null; open(); };
    },
    waiting: () => waiting,
    trips: () => trips,
    raw: db,
  };
}

// ---- Stand-ins for Resend and Anthropic
export const mail = [];
export const ai = { calls: 0, delay: 0, fail: null };   // delay: milliseconds the stand-in AI takes (for the timing checks)
// fail: { status, body, headers }: the stand-in AI answers with that problem instead (section 24)
globalThis.fetch = async (url, init) => {
  if (String(url).startsWith('https://api.resend.com/')) {
    const body = JSON.parse(init.body);
    if (body.to && body.to[0] === 'fail@example.com') {
      return new Response(JSON.stringify({ message: 'The to address is not allowed (key re_abc123secret)' }), { status: 422 });
    }
    mail.push(body);
    return new Response(JSON.stringify({ id: 'email-1' }), { status: 200 });
  }
  if (String(url).startsWith('https://api.anthropic.com/')) {
    ai.calls += 1;
    ai.last = JSON.parse(init.body);   // what the server sent, for the guidance checks
    if (ai.delay) await new Promise((resolve) => setTimeout(resolve, ai.delay));
    if (ai.fail) {
      const body = typeof ai.fail.body === 'string' ? ai.fail.body : JSON.stringify(ai.fail.body);
      return new Response(body, { status: ai.fail.status, headers: ai.fail.headers || {} });
    }
    const answer = { known_passage: true, leader_note: 'A short note.', questions: ['What stands out?', 'What does it show about God?', 'How will you respond?'] };
    return new Response(JSON.stringify({
      model: ai.last.model, stop_reason: 'end_turn',   // answers as the model it was asked for
      content: [{ type: 'text', text: JSON.stringify(answer) }],
      usage: { input_tokens: 100, output_tokens: 50 },
    }), { status: 200 });
  }
  throw new Error('Unexpected fetch: ' + url);
};

let copies = 0;
export async function freshWorker() {
  copies += 1;
  // A fresh copy each time: the Worker remembers it already made its tables
  return (await import(pathToFileURL(path.join(work, 'worker.mjs')).href + '?copy=' + copies)).default;
}

export function makeEnv(db = makeD1()) {
  return { DB: db, OWNER_EMAIL: ' Owner@Example.com ', RESEND_API_KEY: 're_test123', PASSCODE: 'quiet river morning', ANTHROPIC_API_KEY: 'sk-test' };
}

export const ORIGIN = 'https://danielyoonwrites.github.io';

export async function call(worker, env, body, { key = '', origin = ORIGIN, ip = '203.0.113.7' } = {}) {
  const headers = { 'content-type': 'application/json', Origin: origin, 'CF-Connecting-IP': ip };
  if (key) headers.Authorization = 'Bearer ' + key;
  const response = await worker.fetch(new Request('https://living-in-the-word.example.workers.dev/', {
    method: 'POST', headers, body: JSON.stringify(body),
  }), env);
  return { status: response.status, body: await response.json() };
}

// Signs in with an email code; returns the check-code answer
export async function signIn(worker, env, email, ip) {
  const before = mail.length;
  const asked = await call(worker, env, { action: 'send-code', email }, { ip });
  if (mail.length === before) return { status: 0, body: { noEmail: true, asked } };
  const code = mail[mail.length - 1].subject.slice(0, 6);
  return call(worker, env, { action: 'check-code', email, code }, { ip });
}

// ---- The checks
let passed = 0;
let failed = 0;
function check(what, ok, detail = '') {
  if (ok) passed += 1;
  else { failed += 1; console.log('FAIL:', what, detail); }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const worker = await freshWorker();
  const env = makeEnv();

  // 1. The owner signs in: the answer says owner: true
  const ownerIn = await signIn(worker, env, 'owner@example.com');
  check('owner signs in', ownerIn.status === 200 && /^[0-9a-f]{64}$/.test(ownerIn.body.session), JSON.stringify(ownerIn));
  check('owner: true on sign-in', ownerIn.body.owner === true, JSON.stringify(ownerIn.body));
  const ownerKey = ownerIn.body.session;

  // 2. An address that isn't invited gets no email (and the same answer as anyone)
  const before = mail.length;
  const notInvited = await call(worker, env, { action: 'send-code', email: 'sarah@example.com' });
  check('not invited: same answer', notInvited.status === 200 && notInvited.body.sent === true);
  check('not invited: no email sent', mail.length === before);

  // 3. The empty list
  const empty = await call(worker, env, { action: 'people' }, { key: ownerKey });
  check('empty list', empty.status === 200 && Array.isArray(empty.body.people) && empty.body.people.length === 0, JSON.stringify(empty));
  check('limits in the answer', empty.body.each === 20 && empty.body.all === 60 && empty.body.you === 0 && empty.body.everyone === 0, JSON.stringify(empty.body));

  // 4. Invite Sarah, with a name; the address is cleaned (spaces, capitals)
  const invited = await call(worker, env, { action: 'invite', email: '  Sarah@Example.COM ', name: '  Sarah   Kim ' }, { key: ownerKey });
  check('invite answers with the list', invited.status === 200 && invited.body.people.length === 1, JSON.stringify(invited));
  const sarahRow = invited.body.people[0] || {};
  check('invited address cleaned', sarahRow.email === 'sarah@example.com', JSON.stringify(sarahRow));
  check('name cleaned', sarahRow.name === 'Sarah Kim', JSON.stringify(sarahRow));
  check('invited is on, 0 today', sarahRow.on === true && sarahRow.today === 0);
  check('invited date is a day', /^\d{4}-\d{2}-\d{2}$/.test(sarahRow.invited || ''), sarahRow.invited);
  const inviteMail = mail[mail.length - 1];
  check('invite: emailed', invited.body.emailed === true, JSON.stringify(invited.body));
  check('invite email: to and from', JSON.stringify(inviteMail.to) === JSON.stringify(['sarah@example.com']) && inviteMail.from === 'Living in the Word <sign-in@mail.danielyoonwrites.com>', JSON.stringify(inviteMail));
  check('invite email: replies go to the owner', inviteMail.reply_to === 'owner@example.com', inviteMail.reply_to);
  check('invite email: subject', inviteMail.subject === 'Dan invited you to Living in the Word', inviteMail.subject);
  check('invite email: words', inviteMail.text === 'Hi Sarah Kim,\n\nI’d like to invite you to Living in the Word, a small app I made for our Bible studies. It prepares discussion questions for a passage, and it can keep a daily reading plan with you.\n\nTo start:\n1. Open https://danielyoonwrites.github.io/living-in-the-word/\n2. Tap “Sign in” at the bottom of the start screen.\n3. Type this email address, sarah@example.com, then the 6-digit code that arrives by email.\n\nDan', JSON.stringify(inviteMail.text));

  // 5. Sarah signs in: owner: false
  const sarahIn = await signIn(worker, env, 'sarah@example.com', '198.51.100.20');
  check('Sarah signs in', sarahIn.status === 200 && Boolean(sarahIn.body.session), JSON.stringify(sarahIn));
  check('owner: false for Sarah', sarahIn.body.owner === false, JSON.stringify(sarahIn.body));
  const sarahKey = sarahIn.body.session;

  // 6. Sarah can't use the owner's page, in any way
  for (const action of ['people', 'invite', 'turn-off', 'turn-on']) {
    const tried = await call(worker, env, { action, email: 'mallory@example.com', name: 'M' }, { key: sarahKey });
    check('Sarah refused: ' + action, tried.status === 403 && tried.body.error === 'not-owner', JSON.stringify(tried));
  }
  const malloryRow = env.DB.raw.prepare("SELECT * FROM people WHERE email = 'mallory@example.com'").get();
  check('Sarah could not invite anyone', !malloryRow);

  // 7. No sign-in, or only the passcode: signed-out, never the list
  const noKey = await call(worker, env, { action: 'people' });
  check('no session: signed-out', noKey.status === 401 && noKey.body.error === 'signed-out', JSON.stringify(noKey));
  const withPasscode = await call(worker, env, { action: 'people', passcode: env.PASSCODE });
  check('passcode alone: signed-out', withPasscode.status === 401 && withPasscode.body.error === 'signed-out', JSON.stringify(withPasscode));
  const madeUpKey = await call(worker, env, { action: 'people' }, { key: 'a'.repeat(64) });
  check('made-up key: signed-out', madeUpKey.status === 401 && madeUpKey.body.error === 'signed-out');
  const otherSite = await call(worker, env, { action: 'people' }, { key: ownerKey, origin: 'https://evil.example' });
  check('another website: refused', otherSite.status === 403 && otherSite.body.error === 'not-allowed');

  // 8. Sarah writes questions twice; the owner once: the counts show
  await call(worker, env, { passage: 'John 15', method: 'study' }, { key: sarahKey });
  await call(worker, env, { passage: 'Romans 14', method: 'study' }, { key: sarahKey });
  await call(worker, env, { passage: 'Psalm 23', method: 'study' }, { key: ownerKey });
  await call(worker, env, { passage: 'Psalm 1', method: 'study', passcode: env.PASSCODE }, { ip: '192.0.2.50' });
  const counts = await call(worker, env, { action: 'people' }, { key: ownerKey });
  check('Sarah used 2 today', counts.body.people[0].today === 2, JSON.stringify(counts.body));
  check('owner used 1 today', counts.body.you === 1, JSON.stringify(counts.body));
  check('everyone together 4 (passcode too)', counts.body.everyone === 4, JSON.stringify(counts.body));
  check('the AI was asked 4 times', ai.calls === 4, String(ai.calls));
  // The guidance goes with every request, with the owner's rule of October 31, 2026
  const guidance = (ai.last && ai.last.system) || '';
  check('guidance: no attention the text itself doesn\'t draw', guidance.includes('Don\'t draw attention to something the text itself doesn\'t draw attention to.'));
  check('guidance: heads-up only for what the passage itself tells', guidance.includes('heads-up when the passage itself tells of'));
  check('the AI gets only the passage name', JSON.stringify(ai.last.messages) === JSON.stringify([{ role: 'user', content: 'Passage: Psalm 1' }]), JSON.stringify(ai.last && ai.last.messages));

  // 9. Errors when inviting
  const bad = await call(worker, env, { action: 'invite', email: 'not an address' }, { key: ownerKey });
  check('bad address', bad.status === 400 && bad.body.error === 'bad-email');
  const self = await call(worker, env, { action: 'invite', email: 'OWNER@example.com' }, { key: ownerKey });
  check('own address', self.status === 400 && self.body.error === 'is-owner');
  const noEmail = await call(worker, env, { action: 'invite' }, { key: ownerKey });
  check('no address', noEmail.status === 400 && noEmail.body.error === 'bad-email');
  const notText = await call(worker, env, { action: 'invite', email: 'x@example.com', name: { a: 1 } }, { key: ownerKey });
  check('a name that isn\'t text is left blank', notText.status === 200 && notText.body.people.find((p) => p.email === 'x@example.com').name === '');
  check('invite email without a name starts "Hi,"', mail[mail.length - 1].text.startsWith('Hi,\n\n') && notText.body.emailed === true, JSON.stringify(mail[mail.length - 1].text.slice(0, 20)));

  // 10. Inviting again: keeps the name if none is typed, changes it if one is
  await call(worker, env, { action: 'invite', email: 'sarah@example.com' }, { key: ownerKey });
  check('invite again without a name: the email still greets her by name', mail[mail.length - 1].text.startsWith('Hi Sarah Kim,\n'), JSON.stringify(mail[mail.length - 1].text.slice(0, 20)));
  let row = env.DB.raw.prepare("SELECT * FROM people WHERE email = 'sarah@example.com'").get();
  check('invite again without a name keeps it', row.name === 'Sarah Kim', JSON.stringify(row));
  await call(worker, env, { action: 'invite', email: 'sarah@example.com', name: 'Sarah K.' }, { key: ownerKey });
  row = env.DB.raw.prepare("SELECT * FROM people WHERE email = 'sarah@example.com'").get();
  check('invite again with a name changes it', row.name === 'Sarah K.');
  const peopleCount = env.DB.raw.prepare('SELECT COUNT(*) AS n FROM people').get().n;
  check('no double rows', peopleCount === 2, String(peopleCount));

  // 11. Long names, line breaks and emoji
  const long = await call(worker, env, { action: 'invite', email: 'long@example.com', name: 'A'.repeat(100) }, { key: ownerKey });
  check('long name cut to 60', long.body.people.find((p) => p.email === 'long@example.com').name.length === 60);
  const odd = await call(worker, env, { action: 'invite', email: 'odd@example.com', name: 'Line\none\ttab \u0007bell 🙂' }, { key: ownerKey });
  check('line breaks and control characters become spaces', odd.body.people.find((p) => p.email === 'odd@example.com').name === 'Line one tab bell 🙂',
    JSON.stringify(odd.body.people.find((p) => p.email === 'odd@example.com')));
  const emoji = await call(worker, env, { action: 'invite', email: 'emoji@example.com', name: '🙂'.repeat(70) }, { key: ownerKey });
  const emojiName = emoji.body.people.find((p) => p.email === 'emoji@example.com').name;
  check('emoji kept whole at 60', Array.from(emojiName).length === 60 && emojiName === '🙂'.repeat(60));
  const html = await call(worker, env, { action: 'invite', email: 'html@example.com', name: '<img src=x onerror=alert(1)>' }, { key: ownerKey });
  check('a name that looks like code is kept as plain text', html.body.people.find((p) => p.email === 'html@example.com').name === '<img src=x onerror=alert(1)>');

  // 12. Turn Sarah off: her phone is signed out, she can't get a code, and the list says so
  const invitedOrder = (await call(worker, env, { action: 'people' }, { key: ownerKey })).body.people.map((p) => p.email);
  const off = await call(worker, env, { action: 'turn-off', email: 'Sarah@example.com' }, { key: ownerKey });
  const offRow = off.body.people.find((p) => p.email === 'sarah@example.com');
  check('turned off in the list', off.status === 200 && offRow.on === false, JSON.stringify(off.body));
  check('turned off stays in its place (by name)', JSON.stringify(off.body.people.map((p) => p.email)) === JSON.stringify(invitedOrder), JSON.stringify(off.body.people.map((p) => p.email)));
  const sarahAsks = await call(worker, env, { passage: 'John 3', method: 'study' }, { key: sarahKey });
  check('turned off: signed out', sarahAsks.status === 401 && sarahAsks.body.error === 'signed-out', JSON.stringify(sarahAsks));
  const sessionsLeft = env.DB.raw.prepare("SELECT COUNT(*) AS n FROM sessions WHERE email = 'sarah@example.com'").get().n;
  check('turned off: her sessions deleted', sessionsLeft === 0);
  const mailBefore = mail.length;
  const sarahCode = await call(worker, env, { action: 'send-code', email: 'sarah@example.com' }, { ip: '198.51.100.20' });
  check('turned off: same answer for a code', sarahCode.body.sent === true);
  check('turned off: no email', mail.length === mailBefore);

  // A code sent before she was turned off stops working
  await call(worker, env, { action: 'turn-on', email: 'sarah@example.com' }, { key: ownerKey });
  await call(worker, env, { action: 'send-code', email: 'sarah@example.com' }, { ip: '198.51.100.21' });
  const pendingCode = mail[mail.length - 1].subject.slice(0, 6);
  await call(worker, env, { action: 'turn-off', email: 'sarah@example.com' }, { key: ownerKey });
  const lateCode = await call(worker, env, { action: 'check-code', email: 'sarah@example.com', code: pendingCode }, { ip: '198.51.100.21' });
  check('turned off: an earlier code stops working', lateCode.status === 401 && lateCode.body.error === 'code-expired', JSON.stringify(lateCode));

  // 13. Turn her back on: she signs in again with a new code
  const on = await call(worker, env, { action: 'turn-on', email: 'sarah@example.com' }, { key: ownerKey });
  check('turned on in the list', on.body.people.find((p) => p.email === 'sarah@example.com').on === true);
  const oldKeyAgain = await call(worker, env, { passage: 'John 3', method: 'study' }, { key: sarahKey });
  check('turned on: the old phone key still doesn\'t work', oldKeyAgain.status === 401 && oldKeyAgain.body.error === 'signed-out');
  const sarahBack = await signIn(worker, env, 'sarah@example.com', '198.51.100.22');
  check('turned on: signs in again', sarahBack.status === 200 && Boolean(sarahBack.body.session), JSON.stringify(sarahBack));

  // 14. Inviting someone who was turned off turns them back on
  await call(worker, env, { action: 'turn-off', email: 'sarah@example.com' }, { key: ownerKey });
  const reinvite = await call(worker, env, { action: 'invite', email: 'sarah@example.com' }, { key: ownerKey });
  check('invite again turns on', reinvite.body.people.find((p) => p.email === 'sarah@example.com').on === true);
  check('fourth invite email to one address in a day: not sent', reinvite.body.emailed === false && reinvite.body.problem === 'too-many-emails', JSON.stringify({ emailed: reinvite.body.emailed, problem: reinvite.body.problem }));
  const inviteCount = env.DB.raw.prepare("SELECT count FROM usage WHERE who = 'invites:sarah@example.com'").get();
  check('invite emails counted for the address', inviteCount && inviteCount.count === 4, JSON.stringify(inviteCount));

  // Resend refuses an address: the person is still invited, the reason comes back without the key
  const refused = await call(worker, env, { action: 'invite', email: 'fail@example.com', name: 'Fail' }, { key: ownerKey });
  check('failed email: still invited', refused.status === 200 && refused.body.people.some((p) => p.email === 'fail@example.com' && p.on), JSON.stringify(refused));
  check('failed email: says so', refused.body.emailed === false && refused.body.problem === 'email-failed', JSON.stringify(refused.body.problem));
  check('failed email: no key in the reason', /not allowed/.test(refused.body.detail || '') && !/abc123secret/.test(refused.body.detail || ''), refused.body.detail);

  // 15. Turning off or on an address that isn't on the list changes nothing
  const ghost = await call(worker, env, { action: 'turn-off', email: 'ghost@example.com' }, { key: ownerKey });
  check('unknown address: list unchanged', ghost.status === 200 && !ghost.body.people.some((p) => p.email === 'ghost@example.com'));
  const badTurn = await call(worker, env, { action: 'turn-off', email: 'nope' }, { key: ownerKey });
  check('turn off with a bad address', badTurn.status === 400 && badTurn.body.error === 'bad-email');

  // 16. The owner can't be turned off or on, and stays signed in
  const ownerOff = await call(worker, env, { action: 'turn-off', email: 'Owner@Example.com' }, { key: ownerKey });
  check('turning off the owner refused', ownerOff.status === 400 && ownerOff.body.error === 'is-owner', JSON.stringify(ownerOff));
  const ownerOn = await call(worker, env, { action: 'turn-on', email: 'owner@example.com' }, { key: ownerKey });
  check('turning on the owner refused', ownerOn.status === 400 && ownerOn.body.error === 'is-owner');
  const ownerStill = await call(worker, env, { action: 'people' }, { key: ownerKey });
  check('owner stays signed in', ownerStill.status === 200, JSON.stringify(ownerStill));
  check('the owner is never in the list', !ownerStill.body.people.some((p) => p.email === 'owner@example.com'));

  // 17. Sorting: by name (or address), whether on or off
  const sorted = ownerStill.body.people.map((p) => p.name || p.email);
  check('everyone sorted by name, on or off', JSON.stringify(sorted) === JSON.stringify([...sorted].sort((a, b) => a.localeCompare(b))), JSON.stringify(sorted));

  // 18. Signing out ends the owner's page too
  await call(worker, env, { action: 'sign-out' }, { key: ownerKey });
  const afterOut = await call(worker, env, { action: 'people' }, { key: ownerKey });
  check('after sign out: signed-out', afterOut.status === 401 && afterOut.body.error === 'signed-out');

  // 19. Without OWNER_EMAIL, nobody is the owner
  const worker2 = await freshWorker();
  const env2 = makeEnv();
  const ownerIn2 = await signIn(worker2, env2, 'owner@example.com');
  env2.OWNER_EMAIL = '';
  const noOwner = await call(worker2, env2, { action: 'people' }, { key: ownerIn2.body.session });
  check('no OWNER_EMAIL: the owner\'s session stops (owner can\'t sign in)', noOwner.status === 401, JSON.stringify(noOwner));

  // 19b. Without Resend's key: invited, but no email
  const worker4 = await freshWorker();
  const env4 = makeEnv();
  const owner4 = (await signIn(worker4, env4, 'owner@example.com')).body.session;
  delete env4.RESEND_API_KEY;
  const noKeyInvite = await call(worker4, env4, { action: 'invite', email: 'nokey@example.com' }, { key: owner4 });
  check('no email key: still invited', noKeyInvite.status === 200 && noKeyInvite.body.people.some((p) => p.email === 'nokey@example.com'), JSON.stringify(noKeyInvite));
  check('no email key: says so', noKeyInvite.body.emailed === false && noKeyInvite.body.problem === 'not-set-up');

  // 20. The old passcode path and sign-in still work as before
  const worker3 = await freshWorker();
  const env3 = makeEnv();
  const viaPasscode = await call(worker3, env3, { passage: 'John 1', method: 'study', passcode: env3.PASSCODE });
  check('passcode still writes questions', viaPasscode.status === 200 && viaPasscode.body.questions.length === 3, JSON.stringify(viaPasscode));
  const wrongPasscode = await call(worker3, env3, { passage: 'John 1', method: 'study', passcode: 'nope' });
  check('wrong passcode still refused', wrongPasscode.status === 401 && wrongPasscode.body.error === 'wrong-passcode');
  const preflight = await worker3.fetch(new Request('https://w.example/', { method: 'OPTIONS', headers: { Origin: ORIGIN } }), env3);
  check('preflight allows the Authorization header', preflight.status === 204 && /authorization/.test(preflight.headers.get('Access-Control-Allow-Headers')));

  // 21. How long the AI took (aiSeconds, for the test link): in seconds, to one decimal place
  check('aiSeconds: about 0 when the AI answers at once', viaPasscode.body.aiSeconds >= 0 && viaPasscode.body.aiSeconds < 0.5, JSON.stringify(viaPasscode.body));
  ai.delay = 1200;
  const timed = await call(worker3, env3, { passage: 'John 2', method: 'study', passcode: env3.PASSCODE });
  ai.delay = 0;
  const seconds = timed.body.aiSeconds;
  check('aiSeconds: 1.2 seconds is about 1.2', seconds >= 1.1 && seconds < 2.5, JSON.stringify(timed.body));
  check('aiSeconds: one decimal place', Number.isInteger(Math.round(seconds * 10)) && String(seconds).split('.')[1]?.length <= 1, String(seconds));

  // 22. Sign-in answers are the same for any address, and the day's emails can't be used up
  // by asking for one address again and again (AUDIT.md, item 2; November 2, 2026)
  const worker5 = await freshWorker();
  const env5 = makeEnv();
  const owner5 = (await signIn(worker5, env5, 'owner@example.com', '198.51.100.70')).body.session;
  await call(worker5, env5, { action: 'invite', email: 'member@example.com', name: 'Member' }, { key: owner5 });
  await call(worker5, env5, { action: 'invite', email: 'second@example.com' }, { key: owner5 });
  const db5 = env5.DB.raw;
  const emailsToday = () => (db5.prepare("SELECT count FROM usage WHERE who = 'emails'").get() || { count: 0 }).count;
  const send5 = (email, ip) => call(worker5, env5, { action: 'send-code', email }, { ip });
  const check5 = (email, ip) => call(worker5, env5, { action: 'check-code', email, code: '000000' }, { ip });

  const mailBefore5 = mail.length;
  const sentMember = await send5('member@example.com', '198.51.100.71');
  const sentStranger = await send5('stranger@example.com', '198.51.100.71');
  check('same answers: "send a code"', JSON.stringify([sentMember.status, sentMember.body]) === JSON.stringify([sentStranger.status, sentStranger.body]), JSON.stringify([sentMember, sentStranger]));
  check('same answers: only the invited address is emailed', mail.length === mailBefore5 + 1 && mail[mail.length - 1].to[0] === 'member@example.com');
  const wrongMember = await check5('member@example.com', '198.51.100.72');
  const wrongStranger = await check5('stranger@example.com', '198.51.100.72');
  check('same answers: a wrong code', JSON.stringify([wrongMember.status, wrongMember.body]) === JSON.stringify([wrongStranger.status, wrongStranger.body])
    && wrongMember.body.error === 'wrong-code' && wrongMember.body.triesLeft === 4, JSON.stringify([wrongMember, wrongStranger]));
  for (let i = 0; i < 4; i += 1) { await send5('member@example.com', '198.51.100.73'); await send5('stranger@example.com', '198.51.100.73'); }
  const sixthMember = await send5('member@example.com', '198.51.100.73');
  const sixthStranger = await send5('stranger@example.com', '198.51.100.73');
  check('same answers: the 6th code of the day', JSON.stringify([sixthMember.status, sixthMember.body]) === JSON.stringify([sixthStranger.status, sixthStranger.body])
    && sixthMember.body.error === 'too-many-codes', JSON.stringify([sixthMember, sixthStranger]));

  const emailsBefore = emailsToday();
  for (let i = 0; i < 100; i += 1) await send5('owner@example.com', '198.51.100.' + (80 + (i % 4)));   // 25 from each of 4 connections
  check('the day\'s emails: 100 asks for one address count only the emails sent', emailsToday() <= emailsBefore + 4, emailsBefore + ' then ' + emailsToday());
  const mailBefore2 = mail.length;
  const secondCode = await send5('second@example.com', '198.51.100.90');
  check('the day\'s emails: someone else still gets a code', secondCode.body.sent === true && mail.length === mailBefore2 + 1, JSON.stringify(secondCode));

  await call(worker5, env5, { action: 'invite', email: 'fail@example.com' }, { key: owner5 });
  const failed5 = await send5('fail@example.com', '198.51.100.91');
  check('a failed email: says so, with no reason from Resend', failed5.status === 502 && failed5.body.error === 'email-failed' && !('detail' in failed5.body), JSON.stringify(failed5));

  const keptCodes = db5.prepare('SELECT email FROM codes').all().map((row) => row.email);
  const keptCounts = db5.prepare("SELECT who FROM usage WHERE who LIKE 'codes:%'").all().map((row) => row.who);
  check('no typed address is kept with the codes or their counts', keptCodes.length > 0 && !keptCodes.concat(keptCounts).some((name) => name.includes('@')), JSON.stringify(keptCodes.concat(keptCounts)));
  const codeName = (email) => createHash('sha256').update('code|' + email).digest('hex');
  check('a code is kept under the scrambled address', keptCodes.includes(codeName('stranger@example.com')));
  await call(worker5, env5, { action: 'turn-off', email: 'member@example.com' }, { key: owner5 });
  check('turning someone off deletes their code', !db5.prepare('SELECT email FROM codes').all().some((row) => row.email === codeName('member@example.com')));

  // 23. Opus 5.5 writes every set, at normal speed (the owner's choice, November 2, 2026)
  const opus = await call(worker3, env3, { passage: 'John 8', method: 'study', passcode: env3.PASSCODE });
  const sent = ai.last;
  check('Opus 5.5 at medium effort, 4,000 tokens, normal speed', sent.model === 'claude-opus-5-5' && sent.output_config.effort === 'medium' && sent.max_tokens === 4000 && !('speed' in sent), JSON.stringify([sent.model, sent.output_config.effort, sent.max_tokens, sent.speed]));
  check('no Sonnet-only "think" line at the end of the guidance', !sent.system.includes('Think the problem through before you answer.'));
  check('the answer says Opus 5.5, priced at $4 / $20 per million', opus.body.model === 'claude-opus-5-5' && Math.abs(opus.body.cost - (100 * 4 + 50 * 20) / 1e6) < 1e-12, JSON.stringify(opus.body));

  // 24. The AI's problems: a busy moment isn't "this month's limit" (AUDIT.md, item 4; November 3,
  // 2026). Anthropic's answers as its pages show them (read November 3, 2026; links in askClaude in
  // worker.js). The spend cap and credit messages, and the start of the Console limit's, are
  // Anthropic's own words; the rest are stand-ins.
  const problemBody = (type, message, details) => ({ type: 'error', error: details ? { type, message, details } : { type, message }, request_id: 'req_test' });
  const problems = [
    ['a rate limit (429, with retry-after) is busy', 'busy',
      { status: 429, headers: { 'retry-after': '20' }, body: problemBody('rate_limit_error', 'A rate limit was exceeded (stand-in wording).') }],
    ['a 429 without retry-after (like an acceleration limit) is busy', 'busy',
      { status: 429, body: problemBody('rate_limit_error', 'Too many requests (stand-in wording).') }],
    ['Anthropic overloaded (529) is busy', 'busy',
      { status: 529, body: problemBody('overloaded_error', 'Overloaded') }],
    ['a 529 that isn\'t JSON is still busy', 'busy',
      { status: 529, body: '<html>Overloaded</html>' }],
    ['the usage tier\'s monthly spend cap (429) is this month\'s limit', 'limit-reached',
      { status: 429, body: problemBody('rate_limit_error', 'You have reached your API usage limits: your organization has crossed its monthly API usage threshold, set based on your organization\'s API tier. You will regain access on 2026-09-01 at 00:00 UTC.', { error_code: 'enforced_spend_limit_reached' }) }],
    ['the spend cap, known by its error_code alone', 'limit-reached',
      { status: 429, body: problemBody('rate_limit_error', 'Paused (stand-in wording).', { error_code: 'enforced_spend_limit_reached' }) }],
    ['a spend limit set in the Console (400) is this month\'s limit', 'limit-reached',
      { status: 400, body: problemBody('invalid_request_error', 'You have reached your specified API usage limits. You will regain access on 2026-12-01 at 00:00 UTC.') }],
    ['the credits used up is this month\'s limit', 'limit-reached',
      { status: 400, body: problemBody('invalid_request_error', 'Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits.') }],
    ['a server error (500) is "unavailable"', 'ai-unavailable',
      { status: 500, body: problemBody('api_error', 'Internal server error') }],
  ];
  for (const [what, expected, fail] of problems) {
    ai.fail = fail;
    const answer = await call(worker3, env3, { passage: 'John 9', method: 'study', passcode: env3.PASSCODE });
    check('AI problem: ' + what, answer.status === 502 && answer.body.error === expected, JSON.stringify(answer));
  }
  ai.fail = null;
  const afterProblems = await call(worker3, env3, { passage: 'John 10', method: 'study', passcode: env3.PASSCODE });
  check('AI problem: the next set works again', afterProblems.status === 200 && afterProblems.body.questions.length === 3, JSON.stringify(afterProblems));

  // 25. One person's requests sent all at the same moment use up only their own 20 sets, never
  // everyone's 60; and taps of Invite past 3 for one address don't use up the day's emails
  // (AUDIT.md, item 8; November 3, 2026)
  const worker6 = await freshWorker();
  const env6 = makeEnv();
  const owner6 = (await signIn(worker6, env6, 'owner@example.com', '198.51.100.110')).body.session;
  await call(worker6, env6, { action: 'invite', email: 'eager@example.com', name: 'Eager' }, { key: owner6 });
  const eager6 = (await signIn(worker6, env6, 'eager@example.com', '198.51.100.111')).body.session;
  const asked6 = ai.calls;
  const release6 = env6.DB.hold();
  const burstAnswers = Promise.all(Array.from({ length: 60 }, () =>
    call(worker6, env6, { passage: 'Mark 1', method: 'study' }, { key: eager6, ip: '198.51.100.111' })));
  for (let i = 0; i < 500 && env6.DB.waiting() < 60; i += 1) await new Promise((resolve) => setTimeout(resolve, 10));
  check('60 at once from one person: all 60 read their counts before any adds one', env6.DB.waiting() === 60, 'waiting: ' + env6.DB.waiting());
  release6();
  const burst = await burstAnswers;
  const written6 = burst.filter((answer) => answer.status === 200).length;
  check('60 at once from one person: 20 sets written, and the AI asked 20 times', written6 === 20 && ai.calls - asked6 === 20, written6 + ' written, ' + (ai.calls - asked6) + ' asked');
  check('60 at once from one person: the other 40 hit the daily limit', burst.filter((answer) => answer.status === 429 && answer.body.error === 'daily-limit').length === 40);
  const limits6 = await call(worker6, env6, { action: 'people' }, { key: owner6 });
  check('60 at once from one person: everyone together counts only their 20', limits6.body.everyone === 20, 'everyone: ' + limits6.body.everyone);
  const ownerSet6 = await call(worker6, env6, { passage: 'Mark 2', method: 'study' }, { key: owner6 });
  check('60 at once from one person: someone else still gets a set', ownerSet6.status === 200 && ownerSet6.body.questions.length === 3, JSON.stringify(ownerSet6));
  const passcodeSet6 = await call(worker6, env6, { passage: 'Mark 3', method: 'study', passcode: env6.PASSCODE }, { ip: '192.0.2.60' });
  check('60 at once from one person: a phone with the passcode still gets a set', passcodeSet6.status === 200, JSON.stringify(passcodeSet6));

  const emails6 = () => (env6.DB.raw.prepare("SELECT count FROM usage WHERE who = 'emails'").get() || { count: 0 }).count;
  const emailsBefore6 = emails6();
  const mailBefore6 = mail.length;
  const taps6 = [];
  for (let i = 0; i < 10; i += 1) taps6.push((await call(worker6, env6, { action: 'invite', email: 'eager@example.com' }, { key: owner6 })).body.emailed);
  check('Invite tapped 10 more times for one address: 2 more emails go (3 for the day)', mail.length === mailBefore6 + 2 && taps6.filter(Boolean).length === 2, JSON.stringify(taps6));
  check('Invite tapped 10 more times: the day\'s emails count only those 2', emails6() === emailsBefore6 + 2, emailsBefore6 + ' then ' + emails6());

  // 26. Fewer trips to the database (AUDIT.md, item 10; November 3, 2026): a fresh server copy
  // makes its 4 tables in one trip, not four, and a signed-in person's session and invitation
  // are read in one trip, not two. The rule stays the same: turned off or not on the list, signed out.
  const worker7 = await freshWorker();
  const env7 = makeEnv();
  const start7 = env7.DB.trips();
  const out7 = await call(worker7, env7, { action: 'sign-out' });   // no session key: nothing else to read
  const tables7 = env7.DB.raw.prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name").all().map((row) => row.name);
  check('a fresh server copy makes its 4 tables in one trip', out7.status === 200 && env7.DB.trips() - start7 === 1
    && JSON.stringify(tables7) === JSON.stringify(['codes', 'people', 'sessions', 'usage']), (env7.DB.trips() - start7) + ' trips, ' + JSON.stringify(tables7));
  const owner7 = (await signIn(worker7, env7, 'owner@example.com', '198.51.100.120')).body.session;
  await call(worker7, env7, { action: 'invite', email: 'ruth@example.com', name: 'Ruth' }, { key: owner7 });
  const ruth7 = (await signIn(worker7, env7, 'ruth@example.com', '198.51.100.121')).body.session;
  const before7 = env7.DB.trips();
  const set7 = await call(worker7, env7, { passage: 'Ruth 1', method: 'study' }, { key: ruth7 });
  check('an invited person\'s set: 3 trips (the sign-in, today\'s counts, adding one)', set7.status === 200 && env7.DB.trips() - before7 === 3, (env7.DB.trips() - before7) + ' trips');
  env7.DB.raw.prepare("UPDATE people SET active = 0 WHERE email = 'ruth@example.com'").run();   // turned off, session left
  const off7 = await call(worker7, env7, { passage: 'Ruth 2', method: 'study' }, { key: ruth7 });
  check('a session whose person is turned off: signed out', off7.status === 401 && off7.body.error === 'signed-out', JSON.stringify(off7));
  env7.DB.raw.prepare("DELETE FROM people WHERE email = 'ruth@example.com'").run();
  const gone7 = await call(worker7, env7, { passage: 'Ruth 2', method: 'study' }, { key: ruth7 });
  check('a session whose person isn\'t on the list: signed out', gone7.status === 401 && gone7.body.error === 'signed-out', JSON.stringify(gone7));
  const ownerSet7 = await call(worker7, env7, { passage: 'Ruth 3', method: 'study' }, { key: owner7 });
  check('the owner (never on the list) still gets a set', ownerSet7.status === 200 && ownerSet7.body.questions.length === 3, JSON.stringify(ownerSet7));

  // 27. Visitors without an invite (December 13, 2026): a request with no sign-in and no passcode
  // gets 2 free sets a day for its connection, and all visitors together get 20, counted apart
  // from everyone's 60. Everything else stays as it was: only Bible passages, only the app's own
  // address, a typed wrong passcode still refused, and the owner's page still needs the owner.
  const worker8 = await freshWorker();
  const env8 = makeEnv();
  env8.ESV_API_KEY = 'esv-test';   // so a visitor's request for the Bible text would reach Crossway if it were let through
  const guest = (passage, ip, more = {}) => call(worker8, env8, { passage, method: 'study', ...more }, { ip });
  const guestCounts8 = () => Object.fromEntries(env8.DB.raw.prepare("SELECT who, count FROM usage WHERE who = 'guests' OR who = 'everyone'").all().map((row) => [row.who, row.count]));
  let asked8 = ai.calls;
  const trips8 = env8.DB.trips();
  const first8 = await guest('John 3:16-21', '203.0.113.50');
  check('visitor: a set with no sign-in and no passcode', first8.status === 200 && first8.body.questions.length === 3 && first8.body.knownPassage === true, JSON.stringify(first8));
  check('visitor: the answer says 1 free set is left today', first8.body.freeLeft === 1, JSON.stringify(first8.body));
  check('visitor: the first set makes 3 trips to the database (the tables, today\'s counts, adding one)', env8.DB.trips() - trips8 === 3, (env8.DB.trips() - trips8) + ' trips');
  check('visitor: only the passage reaches the AI', ai.last.messages.length === 1 && ai.last.messages[0].content === 'Passage: John 3:16-21', JSON.stringify(ai.last.messages));
  const second8 = await guest('Psalm 23', '203.0.113.50', { passcode: '' });   // an empty passcode is no passcode
  check('visitor: a second set, and none left', second8.status === 200 && second8.body.freeLeft === 0, JSON.stringify(second8.body));
  check('visitor: the AI was asked twice', ai.calls - asked8 === 2, String(ai.calls - asked8));
  asked8 = ai.calls;
  const third8 = await guest('Psalm 1', '203.0.113.50');
  check('visitor: a third set is refused (guest-limit)', third8.status === 429 && third8.body.error === 'guest-limit', JSON.stringify(third8));
  check('visitor: the AI isn\'t asked past the limit', ai.calls === asked8, String(ai.calls - asked8));
  const plan8 = await guest('Psalm 2', '203.0.113.50', { method: 'personal' });
  check('visitor: the reading plan\'s questions count in the same 2', plan8.status === 429 && plan8.body.error === 'guest-limit', JSON.stringify(plan8));
  const other8 = await guest('Luke 15:11-32', '203.0.113.51', { method: 'personal' });
  check('visitor: another visitor still gets a set (the reading plan\'s kind)', other8.status === 200 && other8.body.freeLeft === 1, JSON.stringify(other8));
  check('visitor: counted as visitors, never as everyone', guestCounts8().guests === 3 && guestCounts8().everyone === undefined, JSON.stringify(guestCounts8()));

  // What stays closed to a visitor
  asked8 = ai.calls;
  const before8 = guestCounts8().guests;
  const notBible8 = await guest('Write me a poem about cats', '203.0.113.52');
  check('visitor: not a Bible passage is turned away before the AI', notBible8.status === 400 && notBible8.body.knownPassage === false && ai.calls === asked8, JSON.stringify(notBible8));
  const tooLong8 = await guest('John 3 ' + 'x'.repeat(80), '203.0.113.52');
  check('visitor: a passage over 80 characters is refused', tooLong8.status === 400 && tooLong8.body.error === 'bad-request', JSON.stringify(tooLong8));
  const elsewhere8 = await call(worker8, env8, { passage: 'John 1', method: 'study' }, { ip: '203.0.113.52', origin: 'https://evil.example' });
  check('visitor: another website is refused', elsewhere8.status === 403 && elsewhere8.body.error === 'not-allowed', JSON.stringify(elsewhere8));
  const noOrigin8 = await worker8.fetch(new Request('https://living-in-the-word.example.workers.dev/', {
    method: 'POST', headers: { 'content-type': 'application/json', 'CF-Connecting-IP': '203.0.113.52' }, body: JSON.stringify({ passage: 'John 1', method: 'study' }),
  }), env8);
  check('visitor: a request from no website at all is refused', noOrigin8.status === 403, String(noOrigin8.status));
  const realFetch = globalThis.fetch;
  let outside8 = 0;
  globalThis.fetch = async (url, init) => { outside8 += 1; return realFetch(url, init); };
  const text8 = await guest('John 3:16-21', '203.0.113.52', { want: 'text' });
  globalThis.fetch = realFetch;
  check('visitor: the Bible text isn\'t part of the free sets, and Crossway isn\'t asked', text8.status === 502 && text8.body.error === 'text-unavailable' && outside8 === 0, JSON.stringify(text8) + ' fetches: ' + outside8);
  for (const action of ['people', 'invite', 'turn-off', 'turn-on']) {
    const tried = await call(worker8, env8, { action, email: 'mallory@example.com', name: 'M' }, { ip: '203.0.113.52' });
    check('visitor: the owner\'s page stays closed: ' + action, tried.status === 401 && tried.body.error === 'signed-out', JSON.stringify(tried));
  }
  const wrong8 = await guest('John 1', '203.0.113.52', { passcode: 'nope' });
  check('visitor: a wrong passcode that was typed is still refused, with no free set', wrong8.status === 401 && wrong8.body.error === 'wrong-passcode' && wrong8.body.freeLeft === undefined, JSON.stringify(wrong8));
  const wrongRow8 = env8.DB.raw.prepare("SELECT count FROM usage WHERE who LIKE 'wrong:%'").get();
  check('visitor: and that wrong passcode is counted', Boolean(wrongRow8) && wrongRow8.count === 1, JSON.stringify(wrongRow8));
  const badKey8 = await call(worker8, env8, { passage: 'John 1', method: 'study' }, { key: 'a'.repeat(64), ip: '203.0.113.52' });
  check('visitor: a made-up sign-in key is signed out, not treated as a visitor', badKey8.status === 401 && badKey8.body.error === 'signed-out', JSON.stringify(badKey8));
  check('visitor: none of those used a free set or asked the AI', guestCounts8().guests === before8 && ai.calls === asked8, JSON.stringify(guestCounts8()));

  // A set is counted even if the AI then fails, and the answer still says what's left
  ai.fail = { status: 500, body: JSON.stringify({ type: 'error', error: { type: 'api_error', message: 'Internal server error' } }) };
  const failed8 = await guest('John 2', '203.0.113.53');
  ai.fail = null;
  check('visitor: an AI problem is told as one, with what\'s left', failed8.status === 502 && failed8.body.error === 'ai-unavailable' && failed8.body.freeLeft === 1, JSON.stringify(failed8));

  // Invited people and the passcode are as before: their own counts, and no "free sets left"
  const owner8 = (await signIn(worker8, env8, 'owner@example.com', '198.51.100.130')).body.session;
  const ownerSet8 = await call(worker8, env8, { passage: 'Mark 4', method: 'study' }, { key: owner8, ip: '203.0.113.50' });
  check('visitor limit: someone signed in on the same connection still gets a set', ownerSet8.status === 200 && ownerSet8.body.freeLeft === undefined, JSON.stringify(ownerSet8.body));
  const passcodeSet8 = await call(worker8, env8, { passage: 'Mark 5', method: 'study', passcode: env8.PASSCODE }, { ip: '203.0.113.50' });
  check('visitor limit: the passcode on the same connection still gets a set', passcodeSet8.status === 200 && passcodeSet8.body.freeLeft === undefined, JSON.stringify(passcodeSet8.body));
  const page8 = await call(worker8, env8, { action: 'people' }, { key: owner8 });
  check('the owner\'s page says how many free sets visitors used today, and their limits', page8.body.guests === 4 && page8.body.guestEach === 2 && page8.body.guestAll === 20 && page8.body.everyone === 2, JSON.stringify(page8.body));

  // All visitors together: 20 a day. 4 are used; 7 more visitors use 2 each (18), one uses 1 (19).
  for (let i = 0; i < 7; i += 1) {
    await guest('Psalm ' + (10 + i), '192.0.2.' + (10 + i));
    await guest('Psalm ' + (30 + i), '192.0.2.' + (10 + i));
  }
  const nineteenth8 = await guest('Psalm 50', '192.0.2.30');
  check('all visitors: the 19th set', nineteenth8.status === 200 && nineteenth8.body.freeLeft === 1 && guestCounts8().guests === 19, JSON.stringify(nineteenth8.body) + JSON.stringify(guestCounts8()));
  const twentieth8 = await guest('Psalm 51', '192.0.2.31');
  check('all visitors: the 20th set says none are left, though it was this visitor\'s first', twentieth8.status === 200 && twentieth8.body.freeLeft === 0, JSON.stringify(twentieth8.body));
  asked8 = ai.calls;
  const twentyFirst8 = await guest('Psalm 52', '192.0.2.32');
  check('all visitors: a new visitor after 20 is refused', twentyFirst8.status === 429 && twentyFirst8.body.error === 'guest-limit', JSON.stringify(twentyFirst8));
  const leftover8 = await guest('Psalm 53', '192.0.2.30');
  check('all visitors: so is one who had a set left', leftover8.status === 429 && leftover8.body.error === 'guest-limit' && ai.calls === asked8, JSON.stringify(leftover8));
  const ownerAfter8 = await call(worker8, env8, { passage: 'Mark 6', method: 'study' }, { key: owner8 });
  check('all visitors used up: someone signed in still gets a set', ownerAfter8.status === 200, JSON.stringify(ownerAfter8));
  const passcodeAfter8 = await call(worker8, env8, { passage: 'Mark 7', method: 'study', passcode: env8.PASSCODE }, { ip: '192.0.2.40' });
  check('all visitors used up: the passcode still gets a set', passcodeAfter8.status === 200, JSON.stringify(passcodeAfter8));

  // The other way round: with everyone's 60 used up, a visitor still gets their free set
  const worker9 = await freshWorker();
  const env9 = makeEnv();
  const owner9 = (await signIn(worker9, env9, 'owner@example.com', '198.51.100.140')).body.session;
  await call(worker9, env9, { passage: 'Mark 8', method: 'study' }, { key: owner9 });
  env9.DB.raw.prepare("UPDATE usage SET count = 60 WHERE who = 'everyone'").run();
  const full9 = await call(worker9, env9, { passage: 'Mark 9', method: 'study', passcode: env9.PASSCODE }, { ip: '192.0.2.50' });
  check('everyone\'s 60 used up: the passcode is refused (daily-limit)', full9.status === 429 && full9.body.error === 'daily-limit', JSON.stringify(full9));
  const guest9 = await call(worker9, env9, { passage: 'Mark 10', method: 'study' }, { ip: '192.0.2.51' });
  check('everyone\'s 60 used up: a visitor still gets a free set', guest9.status === 200 && guest9.body.freeLeft === 1, JSON.stringify(guest9.body));

  // Sent all at the same moment: one visitor gets 2, never more
  const asked9 = ai.calls;
  const release9 = env9.DB.hold();
  const burst9 = Promise.all(Array.from({ length: 30 }, () => call(worker9, env9, { passage: 'Mark 11', method: 'study' }, { ip: '192.0.2.60' })));
  for (let i = 0; i < 500 && env9.DB.waiting() < 30; i += 1) await new Promise((resolve) => setTimeout(resolve, 10));
  check('30 at once from one visitor: all 30 read their counts before any adds one', env9.DB.waiting() === 30, 'waiting: ' + env9.DB.waiting());
  release9();
  const answers9 = await burst9;
  const written9 = answers9.filter((answer) => answer.status === 200).length;
  check('30 at once from one visitor: 2 sets written, and the AI asked twice', written9 === 2 && ai.calls - asked9 === 2, written9 + ' written, ' + (ai.calls - asked9) + ' asked');
  check('30 at once from one visitor: the other 28 are refused', answers9.filter((answer) => answer.status === 429 && answer.body.error === 'guest-limit').length === 28);
  const guests9 = env9.DB.raw.prepare("SELECT count FROM usage WHERE who = 'guests'").get().count;
  check('30 at once from one visitor: all visitors together count only those 2 (3 with the set before)', guests9 === 3, 'guests: ' + guests9);

  // Sent all at the same moment from 30 different visitors: 20 sets at most
  const worker10 = await freshWorker();
  const env10 = makeEnv();
  await call(worker10, env10, { action: 'sign-out' });   // makes the tables first
  const asked10 = ai.calls;
  const release10 = env10.DB.hold();
  const burst10 = Promise.all(Array.from({ length: 30 }, (unused, i) => call(worker10, env10, { passage: 'Mark 12', method: 'study' }, { ip: '192.0.2.' + (100 + i) })));
  for (let i = 0; i < 500 && env10.DB.waiting() < 30; i += 1) await new Promise((resolve) => setTimeout(resolve, 10));
  release10();
  const answers10 = await burst10;
  const written10 = answers10.filter((answer) => answer.status === 200).length;
  check('30 visitors at once: 20 sets written, and the AI asked 20 times', written10 === 20 && ai.calls - asked10 === 20, written10 + ' written, ' + (ai.calls - asked10) + ' asked');
  check('30 visitors at once: the other 10 are refused', answers10.filter((answer) => answer.status === 429 && answer.body.error === 'guest-limit').length === 10);
  check('30 visitors at once: none is told a number below zero', answers10.every((answer) => answer.status !== 200 || (answer.body.freeLeft >= 0 && answer.body.freeLeft <= 1)), JSON.stringify(answers10.map((answer) => answer.body.freeLeft)));
  const owner10 = (await signIn(worker10, env10, 'owner@example.com', '198.51.100.150')).body.session;
  const page10 = await call(worker10, env10, { action: 'people' }, { key: owner10 });
  check('30 visitors at once: the owner\'s page says 20, not 30', page10.body.guests === 20, JSON.stringify(page10.body));

  console.log(passed + ' passed, ' + failed + ' failed');
  process.exit(failed ? 1 : 0);
}
