// ===== CJR Studio - sw.js =====
const CACHE = "cjr-studio-v1";
const FILES = ["./","index.html","style.css","app.js","firebase.js",
"manifest.json","logo.png","share.png","parts/home.js","parts/menu.js",
"parts/editor.js","parts/environment.js","parts/export.js",
"parts/settings.js","parts/community.js","studio/draw2d.js",
"studio/timeline.js","studio/model3d.js","studio/audio.js"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(FILES).catch(() => {}))
    .then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE)
      .map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (url.hostname.includes("googleapis.com") ||
      url.hostname.includes("gstatic.com") ||
      url.hostname.includes("firebase") ||
      url.hostname.includes("jsdelivr.net")) return;
  e.respondWith(fetch(e.request)
    .then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy));
      return res;
    })
    .catch(() => caches.match(e.request)
      .then(hit => hit || caches.match("index.html"))));
});