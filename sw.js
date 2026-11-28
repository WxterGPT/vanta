/* Vanta service worker. Caches the static UI shell for offline launch. */
const CACHE_NAME = "vanta-ui-v2";
const APP_SHELL = [
  "./",
  "./index.html",
  "./manifest.json",
  "./css/glass.css",
  "./css/layout.css",
  "./css/components.css",
  "./css/animations.css",
  "./css/mobile.css",
  "./css/style.css",
  "./css/chatgpt.css",
  "./css/themes.css",
  "./js/app.js",
  "./js/ui.js",
  "./js/ai.js",
  "./js/images.js",
  "./js/voice.js",
  "./js/storage.js",
  "./js/settings.js",
  "./js/effects.js",
  "./js/views.js",
  "./js/utils.js",
  "./assets/logo.svg",
  "./assets/icon-192.png",
  "./assets/icon-512.png",
  "./vendor/marked.min.js",
  "./vendor/highlight.min.js"
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", (event) => {
  const requestUrl = new URL(event.request.url);
  if (requestUrl.hostname.includes("openrouter.ai")) return;
  event.respondWith(fetch(event.request).then((response) => {
    if (event.request.method === "GET" && response.ok) caches.open(CACHE_NAME).then((cache) => cache.put(event.request, response.clone()));
    return response;
  }).catch(() => caches.match(event.request).then((cached) => cached || caches.match("./index.html"))));
});
