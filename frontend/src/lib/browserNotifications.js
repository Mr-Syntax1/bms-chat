// Level 1 — اعلان مرورگر (وقتی تب فوکوس ندارد)
// توجه: این فایل فقط با اعلان‌های «پیام» کار دارد. توست‌های Sileo دست‌نخورده‌اند.

export const NOTIFICATION_CLICK_EVENT = 'chat:notification-click';

export function notificationSupported() {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function notificationPermission() {
  if (!notificationSupported()) return 'unsupported';
  return Notification.permission;
}

export function canShowBrowserNotification() {
  return notificationSupported() && Notification.permission === 'granted';
}

export async function requestNotificationPermission() {
  if (!notificationSupported()) return 'unsupported';
  if (Notification.permission !== 'default') return Notification.permission;
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

export function showBrowserNotification({ title, body, roomId, senderId, url }) {
  if (!canShowBrowserNotification() || document.visibilityState !== 'visible') return null;

  try {
    const targetUrl = url || (roomId ? `/chat?room=${encodeURIComponent(roomId)}` : '/chat');
    const n = new Notification(title || 'پیام جدید', {
      body: body || '',
      icon: '/pwa-192x192.png',
      badge: '/pwa-192x192.png',
      dir: 'rtl',
      lang: 'fa',
      // tag یکسان با Service Worker تا اعلان تکراری روی هم بیفتد و انبار نشود
      tag: roomId ? `chat-${roomId}` : 'chat-message',
      data: { roomId, senderId, url: targetUrl },
    });

    n.onclick = () => {
      try { window.focus(); } catch { /* ignore */ }
      window.dispatchEvent(
        new CustomEvent(NOTIFICATION_CLICK_EVENT, { detail: { roomId, senderId, url: targetUrl } })
      );
      n.close();
    };

    return n;
  } catch {
    return null;
  }
}
