const CACHE_NAME = "parco-ex-velodromo-v6.5.12-release1";
const APP_SHELL = [
 "./css/holidays.css?v=6.5.12", "./js/holidays.js?v=6.5.12",
  "./",
  "./index.html",
  "./campo.html",
  "./bar.html",
  "./bar-admin.html",
  "./admin.html",
  "./info-struttura.html",
  "./privacy.html",
  "./offline.html",
  "./manifest.webmanifest",
  "./css/style.css?v=6.5.12release1",
  "./css/bar.css?v=6.5.12release1",
  "./css/info-struttura.css?v=6.5.12release1",
  "./js/config.js?v=6.5.12release1",
  "./js/weather.js?v=6.5.12release1",
  "./js/supabase-client.js?v=6.5.12release1",
  "./js/cliente.js?v=6.5.12release1",
  "./js/admin.js?v=6.5.12release1",
  "./js/bar.js?v=6.5.12release1",
  "./js/bar-admin.js?v=6.5.12release1",
  "./js/footer.js?v=6.5.12release1",
  "./js/pwa.js?v=6.5.12release1",
  "./js/push-notifications.js?v=6.5.12release1",
  "./js/update-manager.js?v=6.5.12",
  "./js/service-visibility.js?v=6.5.12release1",
  "./version.json",
  "./assets/gf-logo.png",
  "./assets/share-app-qr.svg",
  "./assets/icon-192.png",
  "./assets/icon-512.png",
  "./assets/apple-touch-icon.png",
  "./assets/favicon-32.png",
  "./assets/maskable-512.png"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(APP_SHELL))
  );
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(key => key.startsWith("parco-ex-velodromo-v6.") && key !== CACHE_NAME)
          .map(key => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("message", event => {
  if (event.data?.type === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("push", event => {
  let payload = {};
  try {
    payload = event.data?.json() || {};
  } catch (error) {
    payload = { title: "Nuova prenotazione", body: event.data?.text() || "Apri l’Area gestore per controllare." };
  }

  const icon = new URL(payload.icon || "./assets/icon-192.png", self.registration.scope).href;
  const badge = new URL(payload.badge || "./assets/favicon-32.png", self.registration.scope).href;
  const url = new URL(payload.url || "./admin.html", self.registration.scope).href;

  const showNotification = self.registration.showNotification(payload.title || "Parco Ex Velodromo", {
    body: payload.body || "È arrivata una nuova prenotazione.",
    icon,
    badge,
    tag: payload.tag || "nuova-prenotazione",
    renotify: true,
    requireInteraction: Boolean(payload.requireInteraction),
    vibrate: [180, 90, 180],
    data: { url }
  });

  const refreshOpenPages = self.clients
    .matchAll({ type: "window", includeUncontrolled: true })
    .then(clients => Promise.all(clients.map(client => client.postMessage({
      type: "BOOKING_NOTIFICATION_RECEIVED",
      url,
      receivedAt: Date.now()
    }))));

  const receipt = caches.open("push-diagnostic-v1").then(cache => cache.put(new URL("./push-last-receipt",self.registration.scope),new Response(String(Date.now())))).catch(()=>{});
  event.waitUntil(Promise.all([showNotification, refreshOpenPages, receipt]));
});

self.addEventListener("notificationclick", event => {
  event.notification.close();
  const targetUrl = event.notification.data?.url || new URL("./admin.html", self.registration.scope).href;

  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const client of windows) {
      if ("navigate" in client) await client.navigate(targetUrl);
      if ("focus" in client) return client.focus();
    }
    return self.clients.openWindow(targetUrl);
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  const sameOrigin = url.origin === self.location.origin;
  const externalApi =
    url.hostname.includes("supabase.co") ||
    url.hostname.includes("open-meteo.com") ||
    url.hostname.includes("raw.githubusercontent.com") ||
    url.hostname.includes("cdn.jsdelivr.net");

  if (externalApi) {
    event.respondWith(fetch(request));
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request, { cache: "no-store" })
        .then(response => {
          if (sameOrigin && response.ok) {
            caches.open(CACHE_NAME).then(cache => cache.put(request, response.clone()));
          }
          return response;
        })
        .catch(async () =>
          (await caches.match(request)) ||
          (await caches.match("./offline.html"))
        )
    );
    return;
  }

  if (sameOrigin) {
    const appCode =
      url.pathname.endsWith("/version.json") ||
      url.pathname.endsWith(".js") ||
      url.pathname.endsWith(".css") ||
      url.pathname.endsWith(".webmanifest") ||
      url.pathname.endsWith(".pdf");

    if (appCode) {
      event.respondWith(
        fetch(request, { cache: "no-store" })
          .then(response => {
            if (response.ok) {
              caches.open(CACHE_NAME).then(cache => cache.put(request, response.clone()));
            }
            return response;
          })
          .catch(() => caches.match(request))
      );
      return;
    }

    event.respondWith(
      caches.match(request).then(cached => {
        if (cached) return cached;
        return fetch(request).then(response => {
          if (response.ok) {
            caches.open(CACHE_NAME).then(cache => cache.put(request, response.clone()));
          }
          return response;
        });
      })
    );
  }
});
