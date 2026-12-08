// Level 2 — Push subscription (سمت کلاینت)
// کلید عمومی VAPID در زمان build از env خوانده می‌شود.
import { apiRequest } from '../hooks/useChat';
import {
  notificationPermission,
  requestNotificationPermission,
} from './browserNotifications';

const VAPID_PUBLIC_KEY = import.meta.env.VITE_VAPID_PUBLIC_KEY || '';

// آدرس مطلق بک‌اند: تا فراخوانی‌های پوش به وجود پروکسی (Vercel/Cloudflare) وابسته نباشند.
const BACKEND_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/+$/, '');

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64);
  const output = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) output[i] = raw.charCodeAt(i);
  return output;
}

export function pushSupported() {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    Boolean(VAPID_PUBLIC_KEY)
  );
}

async function getRegistration() {
  if (!('serviceWorker' in navigator)) return null;
  try {
    return await navigator.serviceWorker.ready;
  } catch {
    return null;
  }
}

export async function getExistingPushSubscription() {
  if (!pushSupported()) return null;
  const reg = await getRegistration();
  if (!reg) return null;
  try {
    return await reg.pushManager.getSubscription();
  } catch {
    return null;
  }
}

export async function subscribeToPush() {
  if (!pushSupported()) return { error: 'unsupported' };

  const permission = notificationPermission() === 'granted'
    ? 'granted'
    : await requestNotificationPermission();
  if (permission !== 'granted') return { error: 'permission-denied' };

  const reg = await getRegistration();
  if (!reg) return { error: 'no-service-worker' };

  let subscription = await getExistingPushSubscription();
  if (!subscription) {
    try {
      subscription = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
      });
    } catch (err) {
      return { error: err?.message || 'subscribe-failed' };
    }
  }

  try {
    const res = await apiRequest(`${BACKEND_URL}/api/push/subscribe`, {
      method: 'POST',
      body: JSON.stringify({ subscription: subscription.toJSON() }),
    });
    if (res?.error) return { error: res.error };
    return { success: true, subscription };
  } catch (err) {
    return { error: err?.message || 'server-error' };
  }
}

export async function unsubscribeFromPush() {
  const subscription = await getExistingPushSubscription();
  if (!subscription) return { success: true };

  try {
    await apiRequest(`${BACKEND_URL}/api/push/unsubscribe`, {
      method: 'POST',
      body: JSON.stringify({ endpoint: subscription.endpoint }),
    });
  } catch {
    /* حتی اگر سرور پاسخ نداد، اشتراک مرورگر را پاک کن */
  }

  try {
    await subscription.unsubscribe();
  } catch {
    /* ignore */
  }
  return { success: true };
}

// آیا اشتراک فعلیِ مرورگر با کلید VAPID فعلی سازگار است؟
function subscriptionMatchesVapid(subscription) {
  try {
    const key = subscription?.options?.applicationServerKey;
    if (!key) return false;
    const bytes = new Uint8Array(key);
    let binary = '';
    for (let i = 0; i < bytes.length; i += 1) binary += String.fromCharCode(bytes[i]);
    const current = btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    return current === VAPID_PUBLIC_KEY;
  } catch {
    return false;
  }
}

// خودترمیمی: اگر کاربر پوش را روشن کرده ولی اشتراک مرورگر نیست/باطل/با کلید
// دیگری ساخته شده، اشتراک را تازه می‌سازد و به سرور می‌فرستد. بی‌صدا کار می‌کند.
export async function ensurePushSubscription() {
  if (!pushSupported()) return { skipped: true };
  if (notificationPermission() !== 'granted') return { skipped: true };

  const existing = await getExistingPushSubscription();
  if (existing && subscriptionMatchesVapid(existing)) {
    // حتی اگر معتبر است، برای اطمینان سرور را همگام نگه می‌داریم
    try {
      await apiRequest(`${BACKEND_URL}/api/push/subscribe`, {
        method: 'POST',
        body: JSON.stringify({ subscription: existing.toJSON() }),
      });
    } catch {
      /* ignore */
    }
    return { success: true, reused: true };
  }

  // اشتراک قدیمی/ناسازگار را پاک کن و از نو بساز
  if (existing) {
    try {
      await existing.unsubscribe();
    } catch {
      /* ignore */
    }
  }

  const reg = await getRegistration();
  if (!reg) return { skipped: true };

  try {
    const subscription = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
    });
    await apiRequest(`${BACKEND_URL}/api/push/subscribe`, {
      method: 'POST',
      body: JSON.stringify({ subscription: subscription.toJSON() }),
    });
    return { success: true, recreated: true };
  } catch (err) {
    return { error: err?.message || 'subscribe-failed' };
  }
}

// ارسال پوش تستی به دستگاه‌های کاربر (برای عیب‌یابی)
export async function sendTestPush() {
  try {
    const res = await apiRequest(`${BACKEND_URL}/api/push/test`, { method: 'POST' });
    return res;
  } catch (err) {
    return { error: err?.message || 'test-failed', status: err?.status };
  }
}
