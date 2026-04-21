// Earthquake Alert Service Worker
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", () => self.clients.claim());

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const action = event.action;
  const scope = self.registration.scope;
  const url = action === "emergency" ? scope + "emergency" : scope + "map";

  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clients) => {
        for (const client of clients) {
          if (client.url.startsWith(scope)) {
            client.focus();
            return client.navigate(url);
          }
        }
        return self.clients.openWindow(url);
      })
  );
});
