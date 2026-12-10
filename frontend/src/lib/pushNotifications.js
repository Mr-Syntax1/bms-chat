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
  if (!pushSupported()) {
    console.error('[Push] subscribeToPush: not supported');
    return { success: false, error: 'unsupported' };
  }

  const permission = notificationPermission() === 'granted'
    ? 'granted'
    : await requestNotificationPermission();
  if (permission !== 'granted') {
    console.error('[Push] subscribeToPush: permission not granted:', permission);
    return { success: false, error: 'permission-denied' };
  }

  const reg = await getRegistration();
  if (!reg) {
    console.error('[Push] subscribeToPush: service worker not ready');
    return { success: false, error: 'no-service-worker' };
  }

  try {
    let subscription = await reg.pushManager.getSubscription();

    // اگر اشتراک قدیمی با کلید VAPID دیگری ساخته شده باشد، ارسال پوش همیشه
    // با خطای 403 رد می‌شود. پس همان‌جا آن را کنار می‌گذاریم.
    if (subscription && !subscriptionMatchesVapid(subscription)) {
      console.warn('[Push] Existing subscription has a different VAPID key; recreating');
      try {
        await subscription.unsubscribe();
      } catch {
        /* ignore */
      }
      subscription = null;
    }

    if (!subscription) {
      subscription = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
      });
      console.info('[Push] New subscription created');
    }

    try {
      const res = await apiRequest(`${BACKEND_URL}/api/push/subscribe`, {
        method: 'POST',
        body: JSON.stringify({ subscription: subscription.toJSON() }),
      });
      if (res?.error) {
        console.error('[Push] Backend rejected subscription:', res.error);
        return { success: false, error: res.error };
      }
      return { success: true, subscription };
    } catch (err) {
      console.error('[Push] Backend subscribe failed:', err?.message || err);
      return {
        success: false,
        error: err?.message || 'server-error',
        details: err?.data,
      };
    }
  } catch (err) {
    console.error('[Push] Subscription failed:', err?.name, err?.message);
    return { success: false, error: err?.name || 'subscribe-failed', details: err?.message };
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
  if (!pushSupported()) {
    console.warn('[Push] ensurePush: unsupported');
    return { success: false, error: 'unsupported' };
  }
  if (notificationPermission() !== 'granted') {
    return { skipped: true, error: 'permission-not-granted' };
  }

  try {
    const existing = await getExistingPushSubscription();

    if (existing && subscriptionMatchesVapid(existing)) {
      // حتی اگر معتبر است، برای اطمینان سرور را همگام نگه می‌داریم
      try {
        await apiRequest(`${BACKEND_URL}/api/push/subscribe`, {
          method: 'POST',
          body: JSON.stringify({ subscription: existing.toJSON() }),
        });
      } catch (err) {
        console.error('[Push] ensurePush: server sync failed:', err?.message || err);
        return { success: false, error: err?.message || 'server-error', details: err?.data };
      }
      return { success: true, reused: true };
    }

    // اشتراک قدیمی/ناسازگار را پاک کن و از نو بساز
    if (existing) {
      console.warn('[Push] ensurePush: VAPID mismatch; recreating subscription');
      try {
        await existing.unsubscribe();
      } catch {
        /* ignore */
      }
    }

    return await subscribeToPush();
  } catch (err) {
    console.error('[Push] ensurePushSubscription failed:', err);
    return { success: false, error: err?.name || 'ensure-failed', details: err?.message };
  }
}

// ارسال پوش تستی به دستگاه‌های کاربر (برای عیب‌یابی)
export async function sendTestPush() {
  try {
    const data = await apiRequest(`${BACKEND_URL}/api/push/test`, { method: 'POST' });
    return {
      success: true,
      sent: data?.sent ?? 0,
      failed: data?.failed ?? 0,
      results: Array.isArray(data?.results) ? data.results : [],
      skipped: Boolean(data?.skipped),
    };
  } catch (err) {
    return {
      success: false,
      error: err?.message || 'test-failed',
      status: err?.status,
      details: err?.data,
    };
  }
}
