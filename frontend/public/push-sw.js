// Level 2 — Push (وقتی مرورگر بسته است). این فایل توسط Workbox داخل SW اصلی
// با گزینه‌ی importScripts در vite.config.js وارد می‌شود.

self.addEventListener('push', (event) => {
  console.info('[PushSW] Push event received');

  let data = {};
  try {
    if (event.data) data = event.data.json();
  } catch (err) {
    console.error('[PushSW] Invalid JSON payload:', err);
    try {
      data = { body: event.data?.text() || '' };
    } catch (textError) {
      console.error('[PushSW] Could not read payload text:', textError);
    }
  }

  const resolveUrl = (value, fallback = '/pwa-192x192.png') => {
    try {
      return new URL(value || fallback, self.location.origin).href;
    } catch {
      return new URL(fallback, self.location.origin).href;
    }
  };

  const chatType = data.chatType || (data.isDm ? 'dm' : '');
  let iconPath = data.icon || '/pwa-192x192.png';
  if (chatType === 'dm' && data.senderAvatar) {
    // چت خصوصی → عکس پروفایل فرستنده
    iconPath = data.senderAvatar;
  } else if (chatType === 'group') {
    // گروه عمومی/خصوصی → لوگوی BMS
    iconPath = '/pwa-192x192.png';
  }

  const title = data.title || 'پیام جدید';
  const options = {
    body: data.body || '',
    icon: resolveUrl(iconPath),
    badge: resolveUrl(data.badge, '/pwa-192x192.png'),
    dir: 'rtl',
    lang: 'fa',
    renotify: false,
    requireInteraction: true,
    silent: true,
    data: {
      roomId: data.roomId || null,
      senderId: data.senderId || null,
      url: data.url || (data.roomId ? `/chat?room=${encodeURIComponent(data.roomId)}` : '/chat'),
    },
  };

  event.waitUntil(
    (async () => {
      await self.registration.showNotification(title, options);
      console.info('[PushSW] Notification shown');
      const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      const client = clients.find((item) => item.focused) || clients[0];
      client?.postMessage({ type: 'PLAY_NOTIFICATION_SOUND' });
    })().catch((err) => {
      console.error('[PushSW] showNotification failed:', err);
      throw err;
    })
  );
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
