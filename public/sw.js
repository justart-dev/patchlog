// Patchlog Web Push service worker
self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("push", (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = { body: event.data ? event.data.text() : "" };
  }

  const title = payload.title || "새 패치가 올라왔어요";
  const options = {
    body: payload.body || "패치로그에 새 패치노트가 등록됐어요.",
    icon: payload.icon || "/icons/notification-icon.png",
    badge: payload.badge || "/icons/notification-badge.png",
    tag: payload.tag || "patchlog-new-patch",
    data: { url: payload.url || "/patch" },
  };

  if (payload.image) {
    options.image = payload.image;
  }

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetPath = (event.notification.data && event.notification.data.url) || "/patch";
  const targetUrl = new URL(targetPath, self.location.origin).href;

  event.waitUntil(
    (async () => {
      const windowClients = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });

      for (const client of windowClients) {
        if (client.url === targetUrl && "focus" in client) {
          return client.focus();
        }
      }

      if (windowClients.length > 0) {
        const client = windowClients[0];
        if ("focus" in client) {
          await client.focus();
        }
        if ("navigate" in client) {
          try {
            return await client.navigate(targetUrl);
          } catch {
            // Fall through to openWindow
          }
        }
      }

      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })()
  );
});
