// When index.html's `css/styles.css?vN` query string is bumped, update the
// entry below AND bump CACHE_NAME (e.g. 'dffa-cache-v4') in the same commit —
// otherwise this keeps serving a stale CSS file offline.
const CACHE_NAME = 'dffa-cache-v3';
const CORE_ASSETS = [
  '/',
  '/index.html',
  '/css/styles.css?v=9',
  '/css/tokens.css',
  '/css/base.css',
  '/js/calculator.js',
  '/js/state.js',
  '/js/ui.js',
  '/data/dffa-data.js',
  '/data/djffa-data.js',
  '/impressum.html',
  '/datenschutz.html',
  '/manifest.json',
  '/icons/icon-192.png',
  '/icons/icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  if (url.origin !== self.location.origin) return;
  if (event.request.method !== 'GET') return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      const networkFetch = fetch(event.request)
        .then((response) => {
          if (response.ok) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          }
          return response;
        })
        .catch(() => cached || Response.error());

      return cached || networkFetch;
    })
  );
});
