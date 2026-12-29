// The whole game is one HTML file. Always prefer the live build and keep
// the most recent successful copy for launches without a connection.
const cacheName = "voxgaard-launch-v1";
self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(cacheName).then((cache) => cache.add("/")));
});
self.addEventListener("fetch", (event) => {
  const req = event.request,
    url = new URL(req.url);
  if (
    req.mode !== "navigate" ||
    url.origin !== self.location.origin ||
    !["/", "/index.html"].includes(url.pathname)
  )
    return;
  const response = fetch(req);
  event.waitUntil(
    response
      .then((r) => {
        if (
          !r.ok ||
          r.redirected ||
          !r.headers.get("content-type")?.includes("text/html")
        )
          return;
        const copy = r.clone();
        return caches.open(cacheName).then((cache) => cache.put("/", copy));
      })
      .catch(() => {}),
  );
  event.respondWith(
    response.catch(
      async () => (await caches.match("/", { cacheName })) || Response.error(),
    ),
  );
});
