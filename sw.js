// Suivi bébé — service worker
// Change le numéro de version à chaque mise à jour de index.html pour forcer le rafraîchissement.
const CACHE = 'suivibebe-v2';
const FICHIERS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(FICHIERS.map((u) => new Request(u, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((noms) => Promise.all(noms.filter((n) => n !== CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

// Cache d'abord (marche hors ligne), mise à jour en arrière-plan quand le réseau est là.
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;

  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const enCache = await cache.match(req, { ignoreSearch: true });
    const reseau = fetch(req)
      .then((rep) => { if (rep.ok) cache.put(req, rep.clone()); return rep; })
      .catch(() => null);

    if (enCache) { e.waitUntil(reseau); return enCache; }
    const rep = await reseau;
    if (rep) return rep;
    if (req.mode === 'navigate') return cache.match('./index.html');
    return Response.error();
  })());
});
