// Keeps a copy of the app on the phone, so it opens without internet. (A "service worker": the browser
// runs it in the background.) build.mjs fills in the version and the list. A copy is always one whole
// version: a new one is fetched while the old one is still open, and takes over the next time.
// The words somebody writes never pass through here.
const VERSION = '348b6b66', FILES = ["./","app.js?v=06c4d54e","style.css?v=e537fb20","manifest.webmanifest","fonts/courier-prime-latin-400-italic.woff2","fonts/courier-prime-latin-400-normal.woff2","fonts/courier-prime-latin-700-italic.woff2","fonts/courier-prime-latin-700-normal.woff2","fonts/courier-prime-latin-ext-400-normal.woff2","fonts/schibsted-grotesk-latin-wght-normal.woff2","icons/icon-192.png","icons/icon-512.png","images/cover-red-night.webp","images/cover-red.webp","images/roller-blue-night.webp","images/roller-blue.webp","images/roller-red-night.webp","images/roller-red.webp","images/roller-yellow-night.webp","images/roller-yellow.webp","images/wide-blue-night.webp","images/wide-blue.webp","images/wide-red-night.webp","images/wide-red.webp","images/wide-yellow-night.webp","images/wide-yellow.webp"];
const BOX = `writer-app-${VERSION}`, HOME = new URL('./', location).href;
addEventListener('install', e => e.waitUntil((async () => {
  const box = await caches.open(BOX);
  await Promise.all(FILES.map(async f => { const r = await fetch(new Request(f, { cache: 'reload' })); if (!r.ok) throw new Error(f); await box.put(new URL(f, HOME).href, r); }));
  await skipWaiting();
})()));
addEventListener('activate', e => e.waitUntil((async () => {
  for (const name of await caches.keys()) if (name.startsWith('writer-app-') && name !== BOX) await caches.delete(name);
  await clients.claim();
})()));
addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(HOME)) return;
  const url = new URL(e.request.url); url.hash = '';
  const want = e.request.mode === 'navigate' && (url.pathname === new URL(HOME).pathname || url.pathname.endsWith('/index.html')) ? HOME : url.href;
  e.respondWith(caches.open(BOX).then(box => box.match(want, { ignoreVary: true })).catch(() => {}).then(hit => hit || fetch(e.request)));
});
