// The single-file game and this worker carry the same content fingerprint.
// Install only after the matching game is available on the Pages CDN.
const version = "4588e33dda690e5b";
const cacheName = "voxgaard-launch-" + version;
self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const response = await fetch("/?build=" + version, { cache: "no-store" });
      if (
        !response.ok ||
        response.redirected ||
        !response.headers.get("content-type")?.includes("text/html")
      )
        throw Error("Build unavailable");
      const html = await response.clone().text();
      if (
        !html.includes(`<meta name="voxgaard-build" content="${version}">`) ||
        !html.includes("</body></html>")
      )
        throw Error("Build still deploying");
      const cache = await caches.open(cacheName);
      await cache.put("/", response);
      await self.skipWaiting();
    })(),
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      await self.clients.claim();
      for (const key of await caches.keys()) {
        if (key.startsWith("voxgaard-launch-") && key !== cacheName)
          await caches.delete(key);
      }
    })(),
  );
});
self.addEventListener("message", (event) => {
  if (event.data === "voxgaard-version")
    event.source?.postMessage({ type: "voxgaard-version", version });
});
self.addEventListener("fetch", (event) => {
  const req = event.request,
    url = new URL(req.url);
  if (
    req.mode !== "navigate" ||
    req.method !== "GET" ||
    url.origin !== self.location.origin ||
    !["/", "/index.html"].includes(url.pathname)
  )
    return;
  // Cold starts prefer the live game. Never overwrite the verified offline copy
  // with an error page or a partially propagated release.
  event.respondWith(
    (async () => {
      const cache = await caches.open(cacheName);
      if (url.searchParams.get("build") === version) {
        const staged = await cache.match("/");
        if (staged) return staged;
      }
      let response;
      try {
        response = await fetch(req, { cache: "no-cache" });
        if (
          response.ok &&
          response.headers.get("content-type")?.includes("text/html")
        )
          return response;
      } catch {}
      return (await cache.match("/")) || response || Response.error();
    })(),
  );
});
