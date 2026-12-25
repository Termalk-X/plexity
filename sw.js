// Plexity service worker: jaringan dulu supaya versi terbaru langsung tampil, cache untuk offline.
const CACHE = "plexity-v13-3-ztz";
const PAGES = ["/", "/plexity-compiler/", "/plexity-belajar/", "/plexity-galeri/", "/plexity-tantangan/", "/plexity-terminal/", "/manifest.webmanifest", "/icon-192.png", "/icon-512.png", "/plexity-ui.css", "/plexity-ui.js", "/logo-emblem.png", "/logo-wordmark.png", "/logo-wordmark-dark.png"];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(PAGES.map((u) => fetch(u, { cache: "reload" }).then((r) => (r && r.ok ? c.put(u, r) : null)).catch(() => null)))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    fetch(req, { cache: "no-cache" })
      .then((res) => {
        if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
        return res;
      })
      .catch(() => caches.open(CACHE).then((c) => c.match(req, { ignoreSearch: true })).then((hit) => hit || Response.error()))
  );
});
