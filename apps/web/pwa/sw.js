// Template service worker; __VERSION__ dan __PRECACHE__ diisi pwa/plugin.ts saat build.
const CACHE = 'japanize-__VERSION__';
const PRECACHE = __PRECACHE__;

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(PRECACHE.map((url) => new Request(url, { cache: 'reload' })))));
});

// Tanpa skipWaiting: versi baru dipakai setelah semua tab ditutup, jadi chunk lama dan baru tidak tercampur.
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key.startsWith('japanize-') && key !== CACHE).map((key) => caches.delete(key))),
      )
      .then(() => self.clients.claim()),
  );
});

async function respond(request) {
  const cache = await caches.open(CACHE);
  // semua path adalah halaman yang sama (SPA)
  const cached = await cache.match(request.mode === 'navigate' ? '/' : request, { ignoreVary: true });
  if (cached) return cached;
  const response = await fetch(request);
  // font yang tidak ikut precache disimpan saat pertama dipakai; nama file di /assets/ ber-hash
  if (response.ok && new URL(request.url).pathname.startsWith('/assets/')) await cache.put(request, response.clone());
  return response;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(respond(request));
});
