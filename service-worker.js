/**
 * Codex Tools — shared service worker.
 *
 * Caches each app's files so it works offline. Each app at /<slug>/
 * registers this file through ../sw-register.js (an inline <script> would be
 * blocked by the apps' Content-Security-Policy), and that script also sends
 * the URLs the page loaded before this worker controlled it ("precache").
 *
 * Requests are cached by full URL, so different apps don't poison each other.
 */
const CACHE_VERSION = 'codex-v1';

self.addEventListener('install', (e) => {
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    // Only our own old versions: Cache Storage is shared by the whole origin,
    // and uniroute-routine has its own worker and cache.
    await Promise.all(
      keys.filter((k) => k.startsWith('codex-') && k !== CACHE_VERSION).map((k) => caches.delete(k))
    );
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  const { type, urls } = event.data || {};
  if (type !== 'precache' || !Array.isArray(urls)) return;
  const sameOrigin = urls.filter((u) => {
    try { return new URL(u).origin === location.origin; } catch { return false; }
  });
  // One by one: cache.addAll() fails as a whole if any URL fails (e.g. the
  // browser's automatic /favicon.ico request, which 404s here).
  event.waitUntil(
    caches.open(CACHE_VERSION).then((cache) => Promise.allSettled(sameOrigin.map((u) => cache.add(u))))
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  // Only cache same-origin requests
  if (url.origin !== location.origin) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_VERSION);
    const cached = await cache.match(request);
    if (cached) {
      // Refresh in the background — stale-while-revalidate
      fetch(request).then((r) => r.ok && cache.put(request, r.clone())).catch(() => {});
      return cached;
    }
    try {
      const fresh = await fetch(request);
      if (fresh.ok) cache.put(request, fresh.clone());
      return fresh;
    } catch (err) {
      // Offline and this exact URL isn't cached: for pages, try the same page
      // without its query string (e.g. GroupFair ?share= links).
      // (cache.match() returns a Promise, so the old `a ?? b` never fell back.)
      if (request.mode === 'navigate' || request.headers.get('accept')?.includes('text/html')) {
        const fallback = await cache.match(request, { ignoreSearch: true });
        if (fallback) return fallback;
      }
      throw err;
    }
  })());
});
