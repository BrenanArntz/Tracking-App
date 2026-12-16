// Evangelism Tracker - Service Worker
// Keep this simple during local development so stale app code does not
// stick around and break the UI on repeated testing.
const CACHE_NAME = 'evangelism-tracker-v127';
const STATIC_ASSETS = [
  '',
  'index.html',
  'signup.html',
  'app.js', 'weekly-goals.js',
  'config.js',
  'form-fields.js',
  'release-notes.js',
  'release-history.js',
  'voice-transcription.js',
  'voice-transcription-worker.js',
  'voice-memo-fields.mjs',
  'chat-locality.mjs',
  'text-validation.mjs',
  'signup.js',
  'supabase.js',
  'style.css',
  'manifest.json',
  'icons/favicon-32.png',
  'icons/gowitness-mark.svg',
  'icons/gowitness-wordmark.png',
  'icons/gowitness-wordmark.svg',
  'icons/gowitness-x02-192.png',
  'icons/gowitness-x02-512.png',
  'icons/gowitness-x02-180.png',
];

const appUrl = (path) => new URL(path, self.registration.scope).toString();

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS.map(appUrl)))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      );
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const request = event.request;

  if (request.url.includes('supabase.co')) {
    event.respondWith(fetch(request).catch(() => caches.match(request)));
    return;
  }

  if (request.method !== 'GET') return;
  // Never serve a cached release probe or save it as a navigation fallback.
  if (new URL(request.url).searchParams.has('gw-release-check')) return;

  event.respondWith(
    fetch(request, { cache: 'no-store' })
      .then((response) => {
        if (response.ok && request.url.startsWith(self.location.origin)) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
        }
        return response;
      })
      .catch(() => {
        return caches.match(request, { ignoreSearch: true }).then((cached) => {
          return cached || (request.mode === 'navigate' ? caches.match(appUrl('index.html')) : undefined);
        });
      })
  );
});
