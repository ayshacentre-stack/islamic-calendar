const cacheName = "islamic-calendar-v1";
const assetsToCache = [
    "/",
    "/index.html",
    "/style.css",
    "/calendar.js",
    "/moon.js",
    "/calligraphy_placeholder.png"
];

self.addEventListener("install", event => {
    event.waitUntil(
        caches.open(cacheName).then(cache => cache.addAll(assetsToCache))
    );
});

self.addEventListener("fetch", event => {
    event.respondWith(
        caches.match(event.request).then(res => res || fetch(event.request))
    );
});
