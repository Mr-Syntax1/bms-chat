const DEFAULT_ALLOWED_ORIGINS = [
  'https://bms-chat.vercel.app',
  'https://www.bms-chat.vercel.app',
  'http://localhost:3000',
  'http://localhost:5000',
  'http://localhost:5001',
  'http://localhost:5173',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:5001',
  'http://127.0.0.1:5173',
];

// پیش‌نمایش‌های Vercel: https://bms-chat-<hash>-<team>.vercel.app
export const VERCEL_PREVIEW_RE = /^https:\/\/bms-chat(?:-[a-z0-9-]+)?\.vercel\.app$/i;

export function parseOriginList(value) {
  return String(value || '')
    .split(',')
    .map((item) => item.trim().replace(/\/+$/, ''))
    .filter(Boolean);
}

let cached = null;

// عمداً lazy: در ESM، importها قبل از dotenv.config() اجرا می‌شوند؛
// پس env نباید در زمان import خوانده شود، بلکه در اولین درخواست.
export function getAllowedOrigins() {
  if (!cached) {
    const fromEnv = parseOriginList(
      process.env.CORS_ORIGIN || process.env.CORS_ORIGINS || process.env.FRONTEND_URL,
    );
    cached = new Set([...DEFAULT_ALLOWED_ORIGINS, ...fromEnv]);
  }
  return cached;
}

// فقط برای تست‌ها: کش را پاک می‌کند تا env تازه خوانده شود
export function resetAllowedOriginsCache() {
  cached = null;
}

export function isOriginAllowed(origin) {
  if (!origin) return true; // curl، same-origin، اپ موبایل
  const normalized = String(origin).replace(/\/+$/, '');
  return getAllowedOrigins().has(normalized) || VERCEL_PREVIEW_RE.test(normalized);
}

export const corsOptions = {
  origin(origin, callback) {
    if (isOriginAllowed(origin)) return callback(null, true);
    return callback(new Error(`Origin not allowed by CORS: ${origin}`));
  },
  credentials: true, // الزامی: فرانت‌اند کوکی را با credentials: 'include' می‌فرستد
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  exposedHeaders: ['Content-Length', 'Date'],
  preflightContinue: false,
  optionsSuccessStatus: 204,
  maxAge: 86400,
};

// خطای CORS نباید به 500 مبهم یا stack trace تبدیل شود
export function corsErrorHandler(err, req, res, next) {
  if (err && /not allowed by cors/i.test(err.message || '')) {
    return res.status(403).json({ error: 'Origin not allowed' });
  }
  return next(err);
}
