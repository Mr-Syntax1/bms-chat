// Level 2 — Push (وقتی مرورگر بسته است). این فایل توسط Workbox داخل SW اصلی
// با گزینه‌ی importScripts در vite.config.js وارد می‌شود.

self.addEventListener('push', (event) => {
  let data;
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { body: event.data ? event.data.text() : '' };
  }

  const title = data.title || 'پیام جدید';
  const options = {
    body: data.body || '',
    icon: data.icon || '/pwa-192x192.png',
    badge: data.badge || '/pwa-192x192.png',
    dir: 'rtl',
    lang: 'fa',
    tag: data.tag || (data.roomId ? `chat-${data.roomId}` : 'chat-message'),
    renotify: true,
    data: {
      roomId: data.roomId || null,
      senderId: data.senderId || null,
      url: data.url || (data.roomId ? `/chat?room=${encodeURIComponent(data.roomId)}` : '/chat'),
    },
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = event.notification.data?.url || '/chat';

  event.waitUntil(
    (async () => {
      const clientList = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      for (const client of clientList) {
        if ('focus' in client) {
          try {
            await client.focus();
            client.postMessage({
              type: 'NOTIFICATION_CLICK',
              roomId: event.notification.data?.roomId || null,
              senderId: event.notification.data?.senderId || null,
              url: target,
            });
            return;
          } catch {
            /* ادامه بده تا پنجره‌ی جدید باز شود */
          }
        }
      }
      if (self.clients.openWindow) await self.clients.openWindow(target);
    })()
  );
});
