// ⚠️ Ad ogni aggiornamento cambia questo numero E APP_VERSION in index.html
const VERSION = '1.4.0';
const PREFIX = 'ketotrack-';
const CACHE_NAME = PREFIX + VERSION;
const ASSETS = ['./', './index.html', './manifest.json', './alimenti.js', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];

self.addEventListener('install', (e) => {
  // cache: 'reload' = file freschi da GitHub, non dalla cache del browser
  e.waitUntil(
    caches.open(CACHE_NAME).then((c) => c.addAll(ASSETS.map((u) => new Request(u, { cache: 'reload' }))))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  // Cancella solo le NOSTRE cache vecchie (non quelle di altre app sullo stesso sito)
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  const isPage = req.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('.html');
  if (isPage) {
    // Rete prima: con internet carica sempre l'ultima versione, offline usa la copia salvata
    e.respondWith(
      fetch(new Request(req.url, { cache: 'no-cache' }))
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put('./index.html', copy));
          }
          return res;
        })
        .catch(() => caches.match('./index.html', { cacheName: CACHE_NAME }).then((r) => r || caches.match('./index.html')))
    );
    return;
  }
  e.respondWith(
    caches.match(req, { cacheName: CACHE_NAME }).then((cached) => cached || fetch(req))
  );
});
