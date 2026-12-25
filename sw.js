// Service worker di KetoTrack: aggiornamenti e funzionamento offline.
// Il numero di versione NON si cambia qui: index.html registra "sw.js?v=<versione>"
// leggendo APP_VERSION da js/version.js. Un indirizzo nuovo = una versione nuova.
const VERSION = new URL(self.location.href).searchParams.get('v') || 'dev';
const PREFIX = 'ketotrack-';
const CACHE_NAME = PREFIX + VERSION;

// Tutti i file dell'app (se ne aggiungi uno, mettilo anche qui)
const ASSETS = [
  './', './index.html', './manifest.json', './alimenti.js',
  './css/style.css',
  './js/version.js', './js/stagione.js', './js/core.js', './js/diario.js', './js/alimenti-ui.js', './js/storico.js',
  './js/coach.js', './js/misure.js', './js/digiuno.js', './js/promemoria.js', './js/backup.js',
  './js/scanner.js', './js/ricette.js', './js/app.js',
  './vendor/zxing.min.js',
  './icon.svg', './icon-192.png', './icon-512.png', './apple-touch-icon.png'
];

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
  const isImage = /\.(png|svg|jpg|jpeg|webp|ico)$/i.test(url.pathname);
  const isVendor = url.pathname.includes('/vendor/');

  // Immagini e librerie esterne: dalla cache (non cambiano), altrimenti dalla rete
  if (isImage || isVendor) {
    e.respondWith(caches.match(req, { cacheName: CACHE_NAME }).then((cached) => cached || fetch(req)));
    return;
  }

  // Pagina, script, stili, catalogo: rete prima, così pagina e script sono sempre della stessa versione;
  // senza internet usa la copia salvata.
  const key = isPage ? './index.html' : req;
  e.respondWith(
    fetch(new Request(req.url, { cache: 'no-cache' }))
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(key, copy));
        }
        return res;
      })
      .catch(() =>
        caches.match(key, { cacheName: CACHE_NAME })
          .then((r) => r || caches.match(key, { ignoreSearch: true }))
      )
  );
});
