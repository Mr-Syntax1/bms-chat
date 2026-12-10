import * as webpush from 'web-push';
import { PushSubscription } from '../models/PushSubscription.js';

let configured = false;

function ensureConfigured() {
  if (configured) return true;
  const publicKey = process.env.VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT || 'mailto:admin@example.com';

  if (!publicKey || !privateKey) return false;

  try {
    webpush.setVapidDetails(subject, publicKey, privateKey);
    configured = true;
    return true;
  } catch (err) {
    console.error('[Push] VAPID configuration failed:', err?.message || err);
    return false;
  }
}

export function pushEnabled() {
  return Boolean(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);
}

// endpointهای ۴۰۴/۴۱۰ یعنی اشتراک باطل شده. ۴۰۰/۴۰۳ هم اگر بعد از چند تلاش
// تکرار شدند معمولاً یعنی کلید VAPID عوض شده و این اشتراک دیگر معتبر نیست.
const STALE_STATUS = new Set([400, 403, 404, 410]);

function logPushError(endpoint, err) {
  const status = err?.statusCode ?? 'n/a';
  const body = err?.body ? String(err.body).slice(0, 200) : '';
  console.warn(
    `[Push] send failed status=${status} endpoint=${String(endpoint).slice(0, 48)}… ${body}`
  );
}

// ارسال Push به همه‌ی دستگاه‌های یک کاربر. endpointهای منقضی پاک می‌شوند.
export async function sendPushToUser(userId, payload, { pruneStale = true } = {}) {
  if (!userId) return { sent: 0, failed: 0, skipped: true, results: [] };
  if (!ensureConfigured()) {
    return { sent: 0, failed: 0, skipped: true, results: [] };
  }

  const subscriptions = await PushSubscription.find({ userId }).lean();
  if (subscriptions.length === 0) return { sent: 0, failed: 0, results: [] };

  const body = JSON.stringify(payload);
  let sent = 0;
  let failed = 0;
  const results = [];
  const staleEndpoints = [];

  await Promise.all(
    subscriptions.map(async (sub) => {
      const pushSubscription = {
        endpoint: sub.endpoint,
        keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth },
      };

      try {
        const res = await webpush.sendNotification(pushSubscription, body, {
          TTL: 60,
          urgency: 'high',
        });
        sent += 1;
        results.push({ endpoint: sub.endpoint, status: res?.statusCode ?? 201, ok: true });
      } catch (err) {
        failed += 1;
        logPushError(sub.endpoint, err);
        const status = err?.statusCode;
        results.push({ endpoint: sub.endpoint, status: status ?? 'n/a', ok: false, error: err?.body || err?.message });
        if (status && STALE_STATUS.has(status)) staleEndpoints.push(sub.endpoint);
      }
    })
  );

  if (pruneStale && staleEndpoints.length > 0) {
    try {
      await PushSubscription.deleteMany({ endpoint: { $in: staleEndpoints } });
      console.warn(`[Push] pruned ${staleEndpoints.length} stale subscription(s)`);
    } catch {
      /* ignore */
    }
  }

  return { sent, failed, results };
}

export async function notifyPushNewMessage({
  userId,
  senderName,
  body,
  roomName,
  senderId,
  isDm,
  chatType,
  senderAvatar,
}) {
  if (!userId) return;
  const preview = typeof body === 'string' ? body.slice(0, 120) : '';
  const url = roomName ? `/chat?room=${encodeURIComponent(roomName)}` : '/chat';
  const type = chatType || (isDm ? 'dm' : 'group');
  const avatar = typeof senderAvatar === 'string' && senderAvatar ? senderAvatar : null;

  // آیکون پیش‌فرض گروه/عمومی لوگوی BMS است. آیکون DM توسط Service Worker
  // بر اساس chatType و senderAvatar انتخاب می‌شود.
  const icon = type === 'dm' && avatar ? avatar : '/pwa-192x192.png';

  await sendPushToUser(userId, {
    title: isDm ? `${senderName} (خصوصی)` : senderName,
    body: preview || 'پیام جدید',
    roomId: roomName,
    senderId,
    senderAvatar: avatar,
    chatType: type,
    url,
    icon,
    badge: '/pwa-192x192.png',
  });
}
