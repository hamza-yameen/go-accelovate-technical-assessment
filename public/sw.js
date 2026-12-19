// Service worker for the public site.
// - Static assets (hashed /_next/static files, icons, images): cache first.
// - Public pages: network first, falling back to the last copy, then to /offline.
// - Admin pages, auth, invites and every API: network only, never stored.
// Bump VERSION when this file's caching rules change; old caches are deleted on activate.
const VERSION = "v1";
const STATIC_CACHE = `static-${VERSION}`;
const PAGES_CACHE = `pages-${VERSION}`;
const OFFLINE_URL = "/offline";
const PRECACHE = [OFFLINE_URL, "/icons/icon-192.png", "/icons/icon-512.png"];

const NEVER_CACHE = [/^\/admin(\/|$)/, /^\/api\//, /^\/invite\//];
const STATIC_ASSET = [/^\/_next\/static\//, /^\/icons\//, /^\/images\//];

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(STATIC_CACHE);
      await cache.addAll(PRECACHE);
      // Also store the CSS and JS the offline page needs, so it is styled with no connection.
      const html = await (await cache.match(OFFLINE_URL)).text();
      const assets = [...new Set(html.match(/\/_next\/static\/[^"'\s)]+/g) ?? [])];
      await Promise.all(assets.map((url) => cache.add(url).catch(() => {})));
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keep = [STATIC_CACHE, PAGES_CACHE];
      for (const key of await caches.keys()) if (!keep.includes(key)) await caches.delete(key);
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  if (url.pathname === OFFLINE_URL) {
    event.respondWith(caches.match(OFFLINE_URL).then((cached) => cached ?? fetch(request)));
    return;
  }

  if (NEVER_CACHE.some((rule) => rule.test(url.pathname))) {
    // Still answer page loads with the offline page when there's no connection.
    if (request.mode === "navigate") {
      event.respondWith(fetch(request).catch(() => goOffline(request)));
    }
    return;
  }

  if (STATIC_ASSET.some((rule) => rule.test(url.pathname))) {
    event.respondWith(cacheFirst(request));
    return;
  }

  if (request.mode === "navigate") event.respondWith(networkFirstPage(request));
});

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) (await caches.open(STATIC_CACHE)).put(request, response.clone());
  return response;
}

async function networkFirstPage(request) {
  try {
    const response = await fetch(request);
    // Only plain public pages are kept; redirects and errors aren't.
    if (response.ok && response.type === "basic") {
      const cache = await caches.open(PAGES_CACHE);
      await cache.put(request, response.clone());
      // Keep only the 30 most recent pages (search URLs would otherwise pile up).
      const keys = await cache.keys();
      await Promise.all(keys.slice(0, -30).map((key) => cache.delete(key)));
    }
    return response;
  } catch {
    return (await caches.match(request)) ?? goOffline(request);
  }
}

// Sends the browser to /offline (instead of showing its HTML under another URL, which
// Next.js would treat as a different page) and remembers where to go back to.
function goOffline(request) {
  const { pathname, search } = new URL(request.url);
  const from = encodeURIComponent(pathname + search);
  return Response.redirect(`${OFFLINE_URL}?from=${from}`, 302);
}
