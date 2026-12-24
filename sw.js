/* SPDX-License-Identifier: MIT
   Winnow service worker: keeps a copy of the app's own files so it opens offline (FR-14, NFR-3) */
const VERSION = "winnow-v1.1.0-rc.1", HERE = new URL(self.registration.scope).pathname;
/* All the pages on one web address share one set of caches, so the name says which copy of Winnow this belongs to. */
const CACHE = VERSION + " " + HERE;
const ASSETS = ["./", "./index.html", "./connect.html", "./manifest.webmanifest", "./icon.svg", "./icon-180.png", "./icon-192.png", "./icon-512.png"];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) =>
    /* older versions of this copy, and the ones from before names said where they belong */
    Promise.all(keys.filter((k) => k !== CACHE && k.startsWith("winnow-") && (k.endsWith(" " + HERE) || !k.includes(" "))).map((k) => caches.delete(k)))
  ).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  /* our own files only. Anything the connector sends to a platform never passes through here. */
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== self.location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true, cacheName: CACHE }).then((hit) => hit || fetch(e.request)));
});
