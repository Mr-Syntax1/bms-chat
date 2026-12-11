/**
 * محافظت در برابر NoSQL Injection.
 *
 * Mongoose اگر مقدار یک فیلد به‌جای رشته یک آبجکت باشد، آن را به‌عنوان
 * query operator تفسیر می‌کند (مثل { $ne: null }). این فایل دو لایه دارد:
 *  1) sanitizeStringFields: فیلدهای مشخص باید رشته باشند و با $ شروع نشوند
 *  2) stripMongoOperators: حذف بازگشتی کلیدهای $ از body
 */

const BLOCKED_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export function sanitizeStringFields(fields = []) {
  return (req, res, next) => {
    const sources = [req.body, req.query, req.params];

    for (const field of fields) {
      for (const source of sources) {
        if (!source || typeof source !== 'object') continue;

        const value = source[field];
        if (value === undefined) continue;

        if (typeof value !== 'string') {
          return res.status(400).json({ error: `فیلد ${field} باید متن باشد` });
        }
        if (value.startsWith('$')) {
          return res.status(400).json({ error: `مقدار نامعتبر برای ${field}` });
        }
      }
    }

    return next();
  };
}

export function stripMongoOperators(value) {
  if (Array.isArray(value)) return value.map(stripMongoOperators);
  if (value === null || typeof value !== 'object') return value;

  const cleaned = {};
  for (const [key, item] of Object.entries(value)) {
    if (key.startsWith('$') || BLOCKED_KEYS.has(key)) continue;
    cleaned[key] = stripMongoOperators(item);
  }
  return cleaned;
}
