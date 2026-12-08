import * as webpush from 'web-push';
import { PushSubscription } from '../models/PushSubscription.js';

let configured = false;

function ensureConfigured() {
  if (configured) return true;
  const publicKey = process.env.VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT || 'mailto:admin@example.com';

  if (!publicKey || !privateKey) return false;

  webpush.setVapidDetails(subject, publicKey, privateKey);
  configured = true;
  return true;
}

export function pushEnabled() {
  return Boolean(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);
}

// ارسال Push به همه‌ی دستگاه‌های یک کاربر. endpointهای منقضی پاک می‌شوند.
export async function sendPushToUser(userId, payload) {
  if (!userId || !ensureConfigured()) return { sent: 0, failed: 0, skipped: true };

  const subscriptions = await PushSubscription.find({ userId }).lean();
  if (subscriptions.length === 0) return { sent: 0, failed: 0 };

  const body = JSON.stringify(payload);
  let sent = 0;
  let failed = 0;
  const staleEndpoints = [];

  await Promise.all(
    subscriptions.map(async (sub) => {
      const pushSubscription = {
        endpoint: sub.endpoint,
        keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth },
      };

      try {
        await webpush.sendNotification(pushSubscription, body, { TTL: 60 * 60 * 12 });
        sent += 1;
      } catch (err) {
        failed += 1;
        const status = err?.statusCode;
        // 404/410 یعنی اشتراک باطل شده
        if (status === 404 || status === 410) staleEndpoints.push(sub.endpoint);
      }
    })
  );

  if (staleEndpoints.length > 0) {
    try {
      await PushSubscription.deleteMany({ endpoint: { $in: staleEndpoints } });
    } catch {
      /* ignore */
    }
  }

  return { sent, failed };
}

export async function notifyPushNewMessage({
  userId,
  senderName,
  body,
  roomName,
  senderId,
  isDm,
}) {
  if (!userId) return;
  const preview = typeof body === 'string' ? body.slice(0, 120) : '';
  const url = roomName ? `/chat?room=${encodeURIComponent(roomName)}` : '/chat';

  await sendPushToUser(userId, {
    title: isDm ? `${senderName} (خصوصی)` : senderName,
    body: preview || 'پیام جدید',
    roomId: roomName,
    senderId,
    url,
    tag: roomName ? `chat-${roomName}` : 'chat-message',
    icon: '/pwa-192x192.png',
  });
}
