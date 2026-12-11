import { clearAuthToken } from './authToken.js';

let expired = false;
let redirecting = false;
let handler = null;

export function setSessionExpiredHandler(fn) {
  handler = typeof fn === 'function' ? fn : null;
}

export function markSessionActive() {
  expired = false;
  redirecting = false;
}

export function isSessionExpired() {
  return expired;
}

function removeLegacyKeys() {
  try {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('user');
  } catch {
    /* ignore */
  }
}

/**
 * خروج امن از نشست: پاک کردن توکن محلی، صدا زدن cleanup (بستن Ably/پاک‌سازی
 * state) و هدایت به /login. یک flag سراسری از چند redirect هم‌زمان جلوگیری
 * می‌کند (مثلاً وقتی چند درخواست هم‌زمان 401 می‌گیرند).
 */
export function handleSessionExpired(reason = 'expired') {
  if (redirecting) return;
  redirecting = true;

  clearAuthToken();
  removeLegacyKeys();

  try {
    handler?.(reason);
  } catch (err) {
    console.warn('[Session] expired handler failed:', err?.message || err);
  }

  if (typeof window === 'undefined') return;

  const path = window.location.pathname;
  const publicPaths = ['/login', '/register', '/offline'];

  // اگر همین حالا در صفحه‌ی عمومی هستیم، ریدایرکت لازم نیست و باید اجازه
  // بدهیم ورود/ثبت‌نام دوباره انجام شود.
  if (publicPaths.includes(path)) {
    expired = false;
    redirecting = false;
    return;
  }

  expired = true;

  try {
    window.location.replace('/login');
  } catch {
    window.location.href = '/login';
  }
}
