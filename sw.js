/* Bumble Bee 🐝 service worker: offline shell + reminders */
const CACHE = "heba-v19";
const ASSETS = [
  "./", "./index.html", "./styles.css", "./app.js", "./manifest.webmanifest",
  "./icons/icon-192.png", "./icons/icon-512.png", "./icons/apple-touch-icon.png",
  "./sounds/water.mp3", "./sounds/meal.mp3", "./sounds/prayer.mp3", "./sounds/pop.mp3", "./stickers.js", "./achievements.js", "./weather.js",
  "./fonts/baloo-bhaijaan-2-arabic-700-normal.woff2", "./fonts/baloo-bhaijaan-2-latin-700-normal.woff2",
  "./bumble/bumble.css", "./bumble/bumble-art.js", "./bumble/bumble-sound.js", "./bumble/bumble-bed.js", "./bumble/bumble-hobbies.js", "./bumble/bumble-life.js", "./bumble/bumble.js", "./bumble/bumble-boot.js", "./bumble/bumble-weather.js", "./bumble/bumble-react.js",
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// network first (so updates show up), cache when offline
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== self.location.origin) return;
  e.respondWith(
    // "no-cache" = always ask GitHub if the file changed (cheap), so updates show up right away
    fetch(e.request, { cache: "no-cache" })
      .then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
        return res;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match("./index.html"))),
  );
});

self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { body: e.data ? e.data.text() : "" }; }
  const title = d.title || "Bumble Bee 🐝";
  const jobs = [
    self.registration.showNotification(title, {
      body: d.body || "",
      icon: "icons/icon-192.png",
      badge: "icons/icon-192.png",
      tag: d.tag || "heba",
      data: { url: d.url || "./" },
    }),
  ];
  if (self.navigator && self.navigator.setAppBadge) jobs.push(self.navigator.setAppBadge(1).catch(() => {}));
  e.waitUntil(Promise.all(jobs));
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const target = new URL((e.notification.data && e.notification.data.url) || "./", self.registration.scope).href;
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const w of wins) {
      if ("focus" in w) {
        w.postMessage({ type: "open", url: target });
        return w.focus();
      }
    }
    return self.clients.openWindow(target);
  })());
});
