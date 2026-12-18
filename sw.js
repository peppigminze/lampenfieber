// Lampenfieber Service Worker – App-Shell offline. Same-Origin: Netzwerk zuerst, Cache als Rückfall.
const CACHE = 'lampenfieber-v2';
const ASSETS = [
  "./",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./icons/icon.svg",
  "./index.html",
  "./manifest.webmanifest",
  "./src/css/style.css",
  "./src/data/achievements.json",
  "./src/data/acts.json",
  "./src/data/enemies.json",
  "./src/data/lanterns.json",
  "./src/data/upgrades.json",
  "./src/data/workshop.json",
  "./src/index.html",
  "./src/logic/app.js",
  "./src/logic/bot.js",
  "./src/logic/core.js",
  "./src/logic/director.js",
  "./src/logic/enemies.js",
  "./src/logic/geom.js",
  "./src/logic/light.js",
  "./src/logic/meta.js",
  "./src/logic/rng.js",
  "./src/logic/run.js",
  "./src/logic/upgrades.js",
  "./src/logic/world.js",
  "./src/main.js",
  "./src/pm-board.js",
  "./src/pm-cloud.js",
  "./src/pm-kit.js",
  "./src/ui/audio.js",
  "./src/ui/fx.js",
  "./src/ui/input.js",
  "./src/ui/juice.js",
  "./src/ui/pmbar.js",
  "./src/ui/render.js",
  "./src/ui/screens.js",
  "./src/ui/storage.js"
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(ASSETS.map((a) => c.add(a).catch(() => {})))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('lampenfieber-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  e.respondWith(fetch(req).then((res) => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
    return res;
  }).catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || (req.mode === 'navigate' ? caches.match('./index.html') : undefined))));
});
