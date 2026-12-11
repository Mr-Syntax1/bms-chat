import { isOriginAllowed } from '../utils/corsConfig.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function originFromReferer(referer) {
  try {
    const url = new URL(String(referer));
    return `${url.protocol}//${url.host}`;
  } catch {
    return null;
  }
}

/**
 * دفاع لایه‌ای CSRF برای درخواست‌های تغییردهنده‌ی حالت.
 *
 * - متدهای امن (GET/HEAD/OPTIONS) رد نمی‌شوند.
 * - درخواست‌های Bearer نیازی به بررسی Origin ندارند (توکن قابل جعل توسط
 *   سایت مهاجم نیست).
 * - Origin/Referer باید در همان allowlist مربوط به CORS باشد.
 * - درخواست بدون Origin و Referer (curl، کلاینت موبایل، بعضی پراکسی‌ها)
 *   فقط لاگ می‌شود و بسته نمی‌شود تا جریان‌های موجود نشکنند.
 */
export function csrfProtection(req, res, next) {
  if (SAFE_METHODS.has(req.method)) return next();

  const authHeader = req.headers.authorization;
  if (authHeader && /^Bearer\s+\S+/i.test(authHeader)) return next();

  const origin = req.headers.origin;
  if (origin) {
    if (isOriginAllowed(origin)) return next();
    console.warn(`[CSRF] Blocked origin: ${origin} (${req.method} ${req.originalUrl})`);
    return res.status(403).json({ error: 'درخواست غیرمجاز' });
  }

  const referer = req.headers.referer;
  if (referer) {
    const refererOrigin = originFromReferer(referer);
    if (refererOrigin && isOriginAllowed(refererOrigin)) return next();
    console.warn(`[CSRF] Blocked referer: ${referer} (${req.method} ${req.originalUrl})`);
    return res.status(403).json({ error: 'درخواست غیرمجاز' });
  }

  console.warn(`[CSRF] Missing origin/referer: ${req.method} ${req.originalUrl}`);
  return next();
}
