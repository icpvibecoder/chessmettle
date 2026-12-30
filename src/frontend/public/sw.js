const CACHE_VERSION = "chessmettle-static-v1-c5-6c";
const STATIC_CACHE = `${CACHE_VERSION}-assets`;
const OFFLINE_URL = "/offline.html";
const PRIVATE_PREFIXES = [
  "/account", "/analysis", "/training", "/intelligence", "/mistakes",
  "/openings/repertoire", "/play", "/api", "/backend"
];
const NEVER_CACHE = ["/ads.txt", "/sw.js"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(STATIC_CACHE).then((cache) => cache.addAll([OFFLINE_URL, "/site.webmanifest", "/favicon.ico", "/assets/generated/chessmettle-logo.dim_192x192.png", "/assets/generated/chessmettle-logo.dim_512x512.png"])));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => (key.startsWith("chessanvil-static-") || key.startsWith("chessmettle-static-")) && key !== STATIC_CACHE).map((key) => caches.delete(key)))));
  self.clients.claim();
});

function privatePath(pathname) {
  return PRIVATE_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}
function cacheableAsset(request, url) {
  if (request.method !== "GET" || url.origin !== self.location.origin) return false;
  if (privatePath(url.pathname) || NEVER_CACHE.includes(url.pathname)) return false;
  return request.destination === "script" || request.destination === "style" || request.destination === "font" || request.destination === "image" || url.pathname.startsWith("/assets/");
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin || privatePath(url.pathname)) return;

  if (request.mode === "navigate") {
    event.respondWith(fetch(request).catch(() => caches.match(OFFLINE_URL)));
    return;
  }
  if (!cacheableAsset(request, url)) return;
  event.respondWith(caches.match(request).then((cached) => {
    const network = fetch(request).then((response) => {
      if (response.ok && response.type === "basic") caches.open(STATIC_CACHE).then((cache) => cache.put(request, response.clone()));
      return response;
    }).catch(() => cached ?? Response.error());
    return cached || network;
  }));
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") self.skipWaiting();
});
