// Keeps a copy of My Buena Park on the phone, so it opens without internet.
// (This is a "service worker": the browser runs it in the background.)
//
// - A copy is a whole version: the page, and every file it names with a stamp (the ?v= that scripts/stamp.mjs writes).
// - Each time the app opens, this looks for the newest version first. If all of it arrives within 4 seconds, that one
//   opens, so a correction shows right away. If not, the last whole version opens, and the new one is there next time.
// - The copy can only help. When there's no room to save one, or it can't be read, the app opens from the internet.
// - To take the app down, publish a page that says so in its place. If the page were only deleted, phones would keep
//   opening their copy.
// - Nothing else goes through here: no links to other sites, and nothing about the person using the app.
const BOX = "my-buena-park-1"; // raise the number only to throw away the copy on every phone and start over
const PAGE = new URL("./", location).href, SAVED = PAGE + "?saved="; // a saved page's address ends with when it was saved
const FONT = /^https:\/\/fonts\.(googleapis|gstatic)\.com\//;
const wait = () => new Promise(done => setTimeout(done, 4000)); // 4 seconds

addEventListener("install", event => {
  skipWaiting(); // help right away, without waiting for the app to close
  event.waitUntil(newestPage().then(() => Promise.race([saveFont(), wait()])));
});
addEventListener("activate", event => event.waitUntil((async () => {
  for (const name of await caches.keys()) if (name.startsWith("my-buena-park-") && name !== BOX) await caches.delete(name);
  await clients.claim(); // look after a page that's already open, too
})()));

addEventListener("fetch", event => {
  const { method, mode, url } = event.request, [address, stamp] = url.split("#")[0].split("?");
  if (method !== "GET") return;
  if (mode === "navigate") { if (address === PAGE || address === PAGE + "index.html") event.respondWith(openPage(event)); }
  else if (FONT.test(url) || (address.startsWith(PAGE) && /^v=[\da-f]{8}$/.test(stamp))) event.respondWith(openFile(event.request));
});
async function openPage(event) {
  const newest = newestPage();
  event.waitUntil(newest.then(saveFont).catch(() => {})); // one that comes late is still saved, for next time
  return await Promise.race([newest, wait()]).catch(() => {}) || await lastPage() || fetch(event.request);
}
const openFile = async request => await find(request.url) || fetch(request);

// What's in the copy. If the phone can't read it, that's the same as not having one.
async function find(url) {
  try { return await (await caches.open(BOX)).match(url, { ignoreVary: true }); } catch (e) {}
}
async function lastPage() {
  try { return await find((await (await caches.open(BOX)).keys()).map(({ url }) => url).filter(url => url.startsWith(SAVED)).sort().pop()); } catch (e) {}
}

// The newest version: its page, once every file it needs is here. It's saved too, unless there's no room on the phone.
async function newestPage() {
  const page = await download(PAGE), html = await page.clone().text();
  const files = await filesOf(html, async url => await find(url) || download(url));
  await save(page.clone(), html, files).catch(() => {});
  return page;
}
// Nothing is ever written over. The last version stays whole until all of the new one is in.
async function save(page, html, files) {
  const box = await caches.open(BOX), before = await (await lastPage())?.text();
  for (const [url, file] of files) if (!await find(url)) await box.put(url, file);
  if (html === before) return;
  // The new page goes in, and then the last one goes, but not its files: if it's still open somewhere, it can ask for one.
  // Only what was there before goes. Two updates at the same moment would otherwise throw away each other's page.
  const there = await box.keys(), last = await filesOf(before || "", find), name = SAVED + Date.now();
  await box.put(name, page);
  for (const { url } of there) if (url !== name && !files.has(url) && !last.has(url) && !FONT.test(url)) await box.delete(url);
}
// Every stamped file that a page names, and the ones those files name. `get` says where each one comes from.
async function filesOf(html, get) {
  const named = text => [...text.matchAll(/[\w./-]+\?v=[\da-f]{8}\b/g)].map(found => new URL(found[0], PAGE).href).filter(url => url.startsWith(PAGE));
  const names = new Set(named(html)), files = new Map();
  for (const url of names) { // the city's file names more files, and they join the end of the line
    const file = await get(url);
    if (!file) continue;
    files.set(url, file);
    if (url.includes(".js?")) named(await file.clone().text()).forEach(more => names.add(more));
  }
  return files;
}
async function download(url) {
  // "no-cache" asks the website for the newest, instead of trusting the browser's 10-minute copy.
  const got = await fetch(url, { cache: "no-cache" });
  if (!got.ok) throw new Error(`${url} answered ${got.status}`);
  // Read to the end right away. A browser opens only a few connections to a website at a time, and a file that isn't
  // read yet holds on to one, so the rest would never arrive.
  const file = await got.blob(), stamp = url.split("?v=")[1];
  // In the moments after the website changes, an old file can still arrive. Its contents don't fit the new stamp.
  if (stamp && stamp !== await stampOf(file)) throw new Error(`${url} isn't the newest yet`);
  return new Response(file);
}
async function stampOf(file) { // the same sum as in scripts/stamp.mjs
  const sum = new Uint8Array(await crypto.subtle.digest("SHA-256", await file.arrayBuffer()));
  return [...sum.slice(0, 4)].map(part => part.toString(16).padStart(2, "0")).join("");
}

// The lettering, for the Latin alphabet (English and Spanish). Korean always uses the phone's own. If it doesn't arrive,
// the phone's own shows for every language, and it's tried again the next time the app opens.
async function saveFont() {
  try {
    const box = await caches.open(BOX), html = await (await lastPage()).text();
    const url = html.match(/https:\/\/fonts\.googleapis\.com\/css2[^"]+/)[0];
    if (await find(url)) return;
    const css = await download(url), text = await css.clone().text();
    const latin = text.split("/* ").filter(part => part.startsWith("latin */")).join("");
    await box.addAll([...new Set(latin.match(/https:\/\/fonts\.gstatic\.com\/[^)]+/g))]);
    await box.put(url, css);
  } catch (e) {}
}
