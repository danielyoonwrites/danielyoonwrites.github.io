// The diary's lock: scrambling, and the two ways to open it. No screens and no saving in here.
//
// The words are scrambled with one long random key. That key is never saved as it is. It's saved twice,
// scrambled: once with the passcode, and once with the recovery code. So a new passcode doesn't mean
// scrambling the whole diary again, and either of the two opens it. Without both, nobody can open it, us
// included. Everything here is the browser's own (Web Crypto): AES-GCM for the words, PBKDF2 to make guessing
// a passcode slow, HMAC so that a page's date doesn't show either.
const ROUNDS = 600000;                             // how slow one guess is; saved with the lock, so it can grow
const LETTERS = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'; // no I, L, O or U, which look like something else on paper
const { subtle } = crypto, bytes = n => crypto.getRandomValues(new Uint8Array(n));
const enc = s => new TextEncoder().encode(s), dec = b => new TextDecoder().decode(b);

// ---- The passcode and the recovery code, as they're typed ----
// Capitals and extra spaces don't count: a phone's keyboard adds them, and a diary shouldn't be lost over one.
const asPasscode = s => String(s).normalize('NFKC').toLowerCase().trim().replace(/\s+/g, ' ');
export const asCode = s => String(s).normalize('NFKC').toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
const isCode = s => s.length === 16 && [...s].every(c => LETTERS.includes(c));
export const showCode = s => s.match(/.{4}/g).join(' ');
const newCode = () => Array.from(bytes(16), b => LETTERS[b & 31]).join('');
// What's wrong with a passcode somebody picked, or nothing.
export function weak(passcode) {
  const p = asPasscode(passcode);
  if ([...p].length < 8) return 'Make it at least 8 letters long.';
  if (/^[\d\s]+$/.test(p)) return 'A computer guesses numbers fast. Add a word.';
  if (new Set(p).size < 5 || /^(password|passcode|qwerty|iloveyou)[\d\s!]*$/.test(p)) return 'That one is too easy to guess. Try a few words.';
  return '';
}
export const samePasscode = (a, b) => asPasscode(a) === asPasscode(b);

// ---- The key ----
const slowKey = async (secret, salt, rounds) => subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: rounds }, await subtle.importKey('raw', enc(secret), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
async function wrap(key, secret) {
  const salt = bytes(16), iv = bytes(12);
  return { salt, iv, rounds: ROUNDS, box: new Uint8Array(await subtle.encrypt({ name: 'AES-GCM', iv }, await slowKey(secret, salt, ROUNDS), key)) };
}
async function unwrap(w, secret) {
  try { return new Uint8Array(await subtle.decrypt({ name: 'AES-GCM', iv: w.iv }, await slowKey(secret, w.salt, w.rounds), w.box)); } catch { return null; }
}
// The two keys the app works with, made from the long one. The browser won't hand them out again.
async function keysFrom(key) {
  const from = await subtle.importKey('raw', key, 'HKDF', false, ['deriveKey']), part = info => ({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(0), info: enc(info) });
  return {
    words: await subtle.deriveKey(part('writer-app words'), from, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']),
    names: await subtle.deriveKey(part('writer-app names'), from, { name: 'HMAC', hash: 'SHA-256', length: 256 }, false, ['sign']),
  };
}
// The long key itself, from the passcode or the recovery code. Null if it's neither.
async function theKey(lock, secret) {
  const code = asCode(secret);
  return await unwrap(lock.passcode, asPasscode(secret)) || (isCode(code) ? await unwrap(lock.code, code) : null);
}

export async function newLock(passcode) {
  const key = bytes(32), code = newCode();
  return { lock: { id: 'diary', key: crypto.randomUUID(), made: Date.now(), passcode: await wrap(key, asPasscode(passcode)), code: await wrap(key, code) }, keys: await keysFrom(key), code };
}
export async function unlock(lock, secret) {
  const key = await theKey(lock, secret);
  return key && keysFrom(key);
}
// Both give back a changed lock, or null when what was typed doesn't open this one.
export async function withPasscode(lock, secret, passcode) {
  const key = await theKey(lock, secret);
  return key && { ...lock, passcode: await wrap(key, asPasscode(passcode)) };
}
export async function withNewCode(lock, secret) {
  const key = await theKey(lock, secret), code = newCode();
  return key && { lock: { ...lock, code: await wrap(key, code) }, code };
}

// ---- The words ----
// One saved thing (a page, or an older version of it) becomes { id, box }. The id says nothing about which
// page it is, and a box only opens under its own id, so nobody can swap two pages.
export const nameFor = async (keys, store, id) => text64(new Uint8Array(await subtle.sign('HMAC', keys.names, enc(`${store} ${id}`))));
export async function seal(keys, store, value) {
  const id = await nameFor(keys, store, value.id), iv = bytes(12);
  const shut = new Uint8Array(await subtle.encrypt({ name: 'AES-GCM', iv, additionalData: enc(id) }, keys.words, enc(JSON.stringify([store, value])))), box = new Uint8Array(12 + shut.length);
  box.set(iv); box.set(shut, 12);
  return { id, box };
}
// [store, value], or null if it's damaged or belongs to another lock.
export async function unseal(keys, { id, box }) {
  try { return JSON.parse(dec(await subtle.decrypt({ name: 'AES-GCM', iv: box.subarray(0, 12), additionalData: enc(id) }, keys.words, box.subarray(12)))); } catch { return null; }
}

// ---- The emergency copy ----
// When a phone closes the app, the page has to be scrambled on the spot, and the browser's own scrambling only
// works in the background. So a pad of noise is made ahead of time, by scrambling zeros. Mixing the words into it
// (XOR) takes no time, and it's what AES-GCM does inside. A pad is good for one copy, never two.
export async function newPad(keys, size) {
  const iv = bytes(12), noise = new Uint8Array(await subtle.encrypt({ name: 'AES-GCM', iv }, keys.words, new Uint8Array(size)));
  return { keys, iv, noise, room: size };
}
const mix = (b, noise) => b.map((x, i) => x ^ noise[i]);
export function mixIn(pad, value) {
  const b = enc(JSON.stringify(value));
  return b.length > pad.room ? null : JSON.stringify({ iv: text64(pad.iv), box: text64(mix(b, pad.noise)) });
}
export async function unmix(keys, raw) {
  try {
    const x = JSON.parse(raw), box = bytes64(x.box), noise = await subtle.encrypt({ name: 'AES-GCM', iv: bytes64(x.iv) }, keys.words, new Uint8Array(box.length));
    return JSON.parse(dec(mix(box, new Uint8Array(noise))));
  } catch { return null; }
}

// ---- As text, for the backup file and the emergency copy ----
export function text64(b) { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); }
export const bytes64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
export const sealedText = ({ id, box }) => ({ id, box: text64(box) });
export const sealedFrom = x => { try { return x && typeof x.id === 'string' && typeof x.box === 'string' ? { id: x.id, box: bytes64(x.box) } : null; } catch { return null; } };
const wrapText = w => ({ salt: text64(w.salt), iv: text64(w.iv), rounds: w.rounds, box: text64(w.box) });
const wrapFrom = w => ({ salt: bytes64(w.salt), iv: bytes64(w.iv), rounds: Math.min(1e7, Math.max(1, Math.trunc(w.rounds))), box: bytes64(w.box) });
export const lockText = l => ({ id: 'diary', key: l.key, made: l.made, passcode: wrapText(l.passcode), code: wrapText(l.code) });
export function lockFrom(l) {
  try { return { id: 'diary', key: String(l.key).slice(0, 64), made: Number(l.made) || Date.now(), passcode: wrapFrom(l.passcode), code: wrapFrom(l.code) }; } catch { return null; }
}
