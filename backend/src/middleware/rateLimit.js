import { rateLimit, ipKeyGenerator } from 'express-rate-limit';
import { verifyToken } from '../utils/jwt.js';

// ---------------------------------------------------------------------------
// Rate limiting
// ---------------------------------------------------------------------------
// محدودیت‌ها عمداً سخاوتمندانه انتخاب شده‌اند تا تجربه‌ی کاربری عادی نشکند.
// کلید کاربر بر اساس توکن (اگر معتبر باشد) و در غیر این صورت IP است.
// ---------------------------------------------------------------------------

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const FIFTEEN_MINUTES = 15 * MINUTE;

function extractToken(req) {
  let token = req.cookies?.token;
  if (!token && req.headers.authorization) {
    const [scheme, ...rest] = req.headers.authorization.split(' ');
    if (scheme?.toLowerCase() === 'bearer' && rest.length === 1) token = rest[0];
  }
  return token;
}

function userOrIpKey(req) {
  const token = extractToken(req);
  if (token) {
    const decoded = verifyToken(token);
    if (decoded?.id != null) return `user:${decoded.id}`;
  }
  return ipKeyGenerator(req.ip);
}

// ---------------------------------------------------------------------------
// مسیرهایی که نباید در سقف کلی API شمرده شوند:
// درخواست‌های پس‌زمینه (polling تماس، heartbeat)، سلامت سرویس و
// بررسی‌های سبک وضعیت. این‌ها یا اصلاً کاربرمحور نیستند یا توسط
// محدودکننده‌های اختصاصی خودشان کنترل می‌شوند.
// ---------------------------------------------------------------------------
const EXEMPT_PATHS = [
  '/api/health',
  '/api/ping',
  '/api/push/status',
  '/api/calls/group/active',
  '/api/calls/group/heartbeat',
  '/api/turn-credentials',
  '/api/ably/auth',
  '/api/ably/token',
  '/socket.io',
];

function requestPath(req) {
  const full = req.originalUrl || req.url || '';
  return full.split('?')[0].split('#')[0];
}

function isExempt(req) {
  const path = requestPath(req);
  return EXEMPT_PATHS.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
}

function makeHandler(message) {
  return (req, res) => {
    const reset = req.rateLimit?.resetTime;
    const retryAfter = reset instanceof Date
      ? Math.max(1, Math.ceil((reset.getTime() - Date.now()) / 1000))
      : 60;
    const retryAfterMinutes = Math.max(1, Math.ceil(retryAfter / 60));
    const waitHint = retryAfterMinutes > 1
      ? `لطفاً ${retryAfterMinutes} دقیقه دیگر تلاش کنید.`
      : `لطفاً ${retryAfter} ثانیه دیگر تلاش کنید.`;

    res.set('Retry-After', String(retryAfter));
    res.status(429).json({
      error: message,
      retryAfter,
      retryAfterMinutes,
      message: `${message} ${waitHint}`,
    });
  };
}

const baseOptions = {
  standardHeaders: true,
  legacyHeaders: false,
};

// محافظ کلی API — کلید user-based تا چند کاربر پشت یک IP (NAT) همدیگر را نبندند.
// درخواست‌های پس‌زمینه در EXEMPT_PATHS مستثنا هستند.
export const generalLimiter = rateLimit({
  ...baseOptions,
  windowMs: FIFTEEN_MINUTES,
  max: 200,
  keyGenerator: userOrIpKey,
  skip: isExempt,
  message: { error: 'تعداد درخواست‌ها بیش از حد است. لطفاً بعداً تلاش کنید.' },
  handler: makeHandler('تعداد درخواست‌ها بیش از حد است.'),
});

// ورود/ثبت‌نام — محافظت در برابر brute force
export const authLimiter = rateLimit({
  ...baseOptions,
  windowMs: FIFTEEN_MINUTES,
  max: 30,
  skipSuccessfulRequests: true,
  handler: makeHandler('تعداد تلاش‌های ورود بیش از حد است.'),
});

// عملیات حساس (تغییر رمز و مشابه)
export const sensitiveLimiter = rateLimit({
  ...baseOptions,
  windowMs: HOUR,
  max: 10,
  keyGenerator: userOrIpKey,
  handler: makeHandler('تعداد تلاش‌ها بیش از حد است.'),
});

// ارسال پیام — ضد اسپم (به‌ازای هر کاربر)
export const messageLimiter = rateLimit({
  ...baseOptions,
  windowMs: MINUTE,
  max: 60,
  keyGenerator: userOrIpKey,
  skip: isExempt,
  handler: makeHandler('تعداد پیام‌های ارسالی بیش از حد است.'),
});

// اشتراک Push
export const pushLimiter = rateLimit({
  ...baseOptions,
  windowMs: HOUR,
  max: 30,
  keyGenerator: userOrIpKey,
  handler: makeHandler('تعداد درخواست‌های اشتراک اعلان بیش از حد است.'),
});

// اکشن‌های بازی (ذخیره‌ی چیدمان، انتخاب کاراکتر و ...)
export const gameActionLimiter = rateLimit({
  ...baseOptions,
  windowMs: 10 * 1000,
  max: 40,
  keyGenerator: userOrIpKey,
  skip: (req) => req.method === 'GET' || isExempt(req),
  handler: makeHandler('تعداد اکشن‌های بازی بیش از حد است.'),
});

// آپلود فایل
export const uploadLimiter = rateLimit({
  ...baseOptions,
  windowMs: HOUR,
  max: 50,
  keyGenerator: userOrIpKey,
  handler: makeHandler('تعداد درخواست‌های آپلود بیش از حد است.'),
});

// بارگذاری صفحه‌های SPA (فقط fallback، نه assetها)
export const pageLimiter = rateLimit({
  ...baseOptions,
  windowMs: MINUTE,
  max: 120,
  handler: makeHandler('لطفاً کمی صبر کنید و دوباره تلاش کنید.'),
});
