const shellCache = 'gowitness-preview-shell-v2';
const shellPaths = [
  '', 'app.js', 'styles.css', 'voice-transcription.js', 'voice-transcription-worker.js',
  'tracking-app-host-config.js', 'tracking-app-hosted.mjs',
];
const shellUrls = shellPaths.map((path) => new URL(path, self.registration.scope).href);
const shellUrlSet = new Set(shellUrls);

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(shellCache).then((cache) => cache.addAll(shellUrls)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin || !shellUrlSet.has(url.href)) return;
  event.respondWith((async () => {
    const cache = await caches.open(shellCache);
    try {
      const response = await fetch(event.request);
      if (response.ok) await cache.put(event.request, response.clone());
      return response;
    } catch {
      return (await cache.match(event.request, { ignoreSearch: true })) ?? Response.error();
    }
  })());
});
