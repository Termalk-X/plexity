// Plexity service worker: jaringan dulu supaya versi terbaru langsung tampil, cache untuk offline.
const CACHE = "plexity-v14-1-ge";
const LOKAL = "plexity-lokal";
async function layaniLokal(req, u) {
  if (u.pathname === "/lokal/_ping") return new Response("ok", { headers: { "X-Plexity-Lokal": "1", "Cache-Control": "no-store" } });
  const m = /^\/lokal\/(\d{1,5})(\/.*)?$/.exec(u.pathname);
  const teks = (kode, t) => new Response(t, { status: kode, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  if (!m) return teks(404, "404: alamat situs lokal tidak valid.");
  if (req.method !== "GET" && req.method !== "HEAD") return new Response("", { status: 405, headers: { Allow: "GET, HEAD" } });
  if (!m[2]) return Response.redirect(u.origin + "/lokal/" + m[1] + "/" + u.search, 301);
  let rel; try { rel = decodeURIComponent(m[2]); } catch (_) { return teks(400, "Alamat tidak valid."); }
  const c = await caches.open(LOKAL), dasar = u.origin + "/lokal/" + m[1];
  const ambil = (r) => c.match(new Request(dasar + r.split("/").map(encodeURIComponent).join("/")));
  if (!rel.split("/").some((s) => s === ".." || s.charAt(0) === ".")) {
    const hit = await ambil(rel.slice(-1) === "/" ? rel + "index.html" : rel);
    if (hit) return req.method === "HEAD" ? new Response(null, { status: 200, headers: hit.headers }) : hit;
    if (rel.slice(-1) !== "/" && (await ambil(rel + "/index.html"))) return Response.redirect(dasar + m[2] + "/" + u.search, 301);
  }
  const n404 = await ambil("/404.html");
  return n404 ? new Response(await n404.text(), { status: 404, headers: { "Content-Type": "text/html; charset=utf-8" } }) : teks(404, "404: halaman tidak ditemukan.");
}
const PAGES = ["/", "/plexity-compiler/", "/plexity-belajar/", "/plexity-galeri/", "/plexity-tantangan/", "/plexity-terminal/", "/manifest.webmanifest", "/icon-192.png", "/icon-512.png", "/plexity-ui.css", "/plexity-ui.js", "/logo-emblem.png", "/logo-wordmark.png", "/logo-wordmark-dark.png"];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(PAGES.map((u) => fetch(u, { cache: "reload" }).then((r) => (r && r.ok ? c.put(u, r) : null)).catch(() => null)))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE && k !== LOKAL).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const req = e.request, u0 = new URL(req.url);
  if (u0.origin === location.origin && u0.pathname.indexOf("/lokal/") === 0) { e.respondWith(layaniLokal(req, u0)); return; }
  if (req.method !== "GET" || u0.origin !== location.origin) return;
  e.respondWith(
    fetch(req, { cache: "no-cache" })
      .then((res) => {
        if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
        return res;
      })
      .catch(() => caches.open(CACHE).then((c) => c.match(req, { ignoreSearch: true })).then((hit) => hit || Response.error()))
  );
});
