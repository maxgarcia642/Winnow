/* Winnow service worker: keeps a copy of the app's own files so it opens offline (FR-14, NFR-3) */
const CACHE = "winnow-v1.1.0-rc.1";
const ASSETS = ["./", "./index.html", "./connect.html", "./manifest.webmanifest", "./icon.svg"];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) =>
    Promise.all(keys.filter((k) => k.startsWith("winnow-") && k !== CACHE).map((k) => caches.delete(k)))
  ).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  /* our own files only. Anything the connector sends to a platform never passes through here. */
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== self.location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true, cacheName: CACHE }).then((hit) => hit || fetch(e.request)));
});
