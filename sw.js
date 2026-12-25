/* Offline cache for the Hans Wehr dictionary: serves saved copies with no internet, updates them in the background when online. */
const CACHE = 'hw-offline-v11';
const DATA = 'hw-data-v1';   // the big data folders: kept when the app updates, refreshed in the background
const isData = (u) => /\/(q|h|s|x|pages|rd|icons)\//.test(new URL(u).pathname);
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-192.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png', 'icons/favicon-32.png', 'rd/reader.js', 'rd/reader.css', 'rd/pdf.min.js', 'rd/pdf.worker.min.js', 'q/quran.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(CORE.concat(['offline-files.json']).map(u => c.add(u).catch(() => { })))));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k.startsWith('hw-offline')).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(caches.open(isData(req.url) ? DATA : CACHE).then(async c => {
    const hit = (await c.match(req, { ignoreSearch: req.mode === 'navigate' })) || (await caches.match(req, { ignoreSearch: req.mode === 'navigate' }));
    const net = fetch(req).then(res => { if (res && res.ok) c.put(req, res.clone()); return res; }).catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }
    const res = await net;
    return res || (req.mode === 'navigate' ? (await c.match('index.html')) || Response.error() : Response.error());
  }));
});
