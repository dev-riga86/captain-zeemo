// Offline support. Hashed build files (/assets/*) never change under the same name: cache-first.
// Everything else (page, /shared art, sounds) can change under the same name: network-first, cache only as offline fallback.
const CACHE = 'zeemo-v2';
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(['/', '/index.html', '/manifest.webmanifest']))); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
const put = (key, r) => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put(key, c)); } return r; };
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  if (req.mode === 'navigate') { e.respondWith(fetch(req).then(r => put('/index.html', r)).catch(() => caches.match('/index.html'))); return; }
  if (url.pathname.startsWith('/assets/')) { e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => put(req, r)))); return; }
  e.respondWith(fetch(req).then(r => put(req, r)).catch(() => caches.match(req)));
});
