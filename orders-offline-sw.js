const cacheName = "store-orders-offline-v1";
const shell = [
  "./", "./index.html", "./styles.css", "./config.js", "./app.js",
];

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll(shell);
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith("store-orders-offline-") && key !== cacheName) {
        await caches.delete(key);
      }
    }
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  const scope = self.registration.scope;
  const navigation = request.mode === "navigate" &&
    (url.origin + url.pathname === scope || url.origin + url.pathname === new URL("index.html", scope).href);
  const asset = shell.slice(1, 5).some((path) => url.href === new URL(path, scope).href);
  if (!navigation && !asset) return;

  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    const key = navigation ? new URL("index.html", scope).href : request;
    try {
      const response = await fetch(request);
      if (response.ok) {
        await cache.put(key, response.clone()).catch(() => {});
        return response;
      }
      return (await cache.match(key)) ?? response;
    } catch (error) {
      const cached = await cache.match(key);
      if (cached) return cached;
      throw error;
    }
  })());
});
