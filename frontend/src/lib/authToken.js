// ذخیره‌ی توکن به‌عنوان fallback فقط روی iOS.
// دلیل: در Safari (ITP) کوکی‌های third-party بلاک می‌شوند و پس از refresh
// کاربر خارج می‌شود. روی Android/Desktop کوکی httpOnly مسیر اصلی است.
const KEY = 'bms.authToken';

function isIos() {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  if (/iP(hone|ad|od)/.test(ua)) return true;
  // iPadOS 13+ خود را Macintosh معرفی می‌کند
  return navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
}

export function saveAuthToken(token) {
  if (!token) return;
  try {
    if (isIos()) localStorage.setItem(KEY, token);
  } catch {
    /* حالت خصوصی */
  }
}

export function loadAuthToken() {
  try {
    return localStorage.getItem(KEY) || null;
  } catch {
    return null;
  }
}

export function clearAuthToken() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

export function authHeader() {
  const token = loadAuthToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export { isIos };
