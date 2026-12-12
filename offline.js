const shellCache = 'gowitness-preview-shell-v1';
const shellPaths = [
  '/', '/app.js', '/styles.css', '/voice-transcription.js', '/voice-transcription-worker.js',
  '/tracking-app-host-config.js', '/tracking-app-hosted.mjs',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(shellCache).then((cache) => cache.addAll(shellPaths)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin || !shellPaths.includes(url.pathname)) return;
  event.respondWith((async () => {
    const cache = await caches.open(shellCache);
    try {
      const response = await fetch(event.request);
      if (response.ok) await cache.put(url.pathname, response.clone());
      return response;
    } catch {
      return (await cache.match(url.pathname)) ?? Response.error();
    }
  })());
});
