// Serves the copy that src/keep.ts stored. Pages come from the network first,
// so a new version always shows as soon as there is a connection.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (e) => {
  const { request } = e,
    url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== location.origin) return;
  if (request.mode === "navigate")
    e.respondWith(
      fetch(request).catch(
        async () => (await caches.match("/")) ?? Response.error(),
      ),
    );
  else if (/^\/(_next\/static|models)\//.test(url.pathname))
    e.respondWith(
      caches.match(url.pathname).then((kept) => kept ?? fetch(request)),
    );
});
