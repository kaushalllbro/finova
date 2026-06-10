// Finova PWA service worker
const CACHE = 'finova-v1';
const ASSETS = [
  './',
  './app.html',
  './manifest.json',
  './icons/icon-neon.png',
  './icons/icon-holo.png',
  './icons/icon-gold.png',
  './icons/icon-mono.png',
  './icons/icon-glass.png',
  'https://cdn.jsdelivr.net/npm/chart.js'
];

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS).catch(() => {})));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Never cache firebase/google API calls — they need network
  if (/(googleapis|firebaseio|firestore|gstatic)/.test(url.host) && !/cdn\.jsdelivr/.test(url.host)) {
    return;
  }
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then((r) => {
        const copy = r.clone();
        caches.open(CACHE).then((c) => c.put(req, copy));
        return r;
      }).catch(() => caches.match('./app.html'))
    );
    return;
  }
  e.respondWith(
    caches.match(req).then((cached) =>
      cached ||
      fetch(req).then((r) => {
        if (r && r.status === 200) {
          const copy = r.clone();
          caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        }
        return r;
      }).catch(() => cached)
    )
  );
});
