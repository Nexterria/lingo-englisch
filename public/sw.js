const VERSION = "lingo-v2";
const STATIC_CACHE = `${VERSION}-static`;
const PAGE_CACHE = `${VERSION}-pages`;
const AUDIO_CACHE = `${VERSION}-audio`;
const SHELL = [
  "/offline.html",
  "/manifest.webmanifest",
  "/mascot.svg",
  "/icons/icon-192.svg",
  "/icons/icon-512.svg",
  "/icons/icon-maskable.svg",
];
const MAX_AUDIO_BYTES = 5 * 1024 * 1024;
const MAX_AUDIO_FILES = 30;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => cache.addAll(SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter(
              (key) => key.startsWith("lingo-") && !key.startsWith(VERSION)
            )
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

const isAudioRequest = (request, url) =>
  request.method === "GET" && url.pathname.toLowerCase().endsWith(".mp3");

const cacheAudioResponse = async (cache, request, response) => {
  if (!response.ok || response.type === "opaque") return;
  const blob = await response.clone().blob();
  if (blob.size === 0 || blob.size > MAX_AUDIO_BYTES) return;

  await cache.put(request, response.clone());
  const keys = await cache.keys();
  if (keys.length > MAX_AUDIO_FILES) await cache.delete(keys[0]);
};

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  if (isAudioRequest(request, url)) {
    event.respondWith(
      caches.open(AUDIO_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;

        const response = await fetch(request);
        await cacheAudioResponse(cache, request, response);
        return response;
      })
    );
    return;
  }

  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then(async (response) => {
          if (response.ok) {
            const cache = await caches.open(PAGE_CACHE);
            await cache.put(request, response.clone());
          }
          return response;
        })
        .catch(async () => {
          const cached =
            (await caches.match(request)) ||
            (await caches.match("/offline.html"));
          return cached || Response.error();
        })
    );
    return;
  }

  const isStatic =
    url.pathname.startsWith("/_next/static/") ||
    ["/manifest.webmanifest", "/mascot.svg"].includes(url.pathname) ||
    ["script", "style", "font", "image"].includes(request.destination);
  if (!isStatic) return;

  event.respondWith(
    caches.open(STATIC_CACHE).then(async (cache) => {
      const cached = await cache.match(request);
      if (cached) return cached;

      const response = await fetch(request);
      if (response.ok) await cache.put(request, response.clone());
      return response;
    })
  );
});
