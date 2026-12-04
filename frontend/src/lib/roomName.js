// ---------------------------------------------------------------------------
// نام اتاق امن (نسخه‌ی فرانت‌اند) — باید دقیقاً با
// backend/src/utils/sanitizeRoomName.js یکسان باشد.
// ---------------------------------------------------------------------------
// چرا؟ نام اتاق چت می‌تواند فاصله/حرف فارسی داشته باشد ("special bms").
// LiveKit و بعضی سیستم‌ها این کاراکترها را نمی‌پذیرند و اگر هر طرف نام
// متفاوتی بسازد، دو بازیکن به دو کانال جدا می‌روند و هرگز همدیگر را نمی‌بینند.
// یک هش کوتاه از نام اصلی اضافه می‌شود تا دو اتاق مختلف به یک نام نرسند.
// ---------------------------------------------------------------------------

const MAX_LENGTH = 64;
const HASH_SUFFIX_LENGTH = 8;
const HASH_INPUT_LENGTH = 48;

function fnv1a(text) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(HASH_SUFFIX_LENGTH, '0');
}

export function sanitizeRoomName(name = '') {
  const original = String(name ?? '').trim();
  const slug = original
    .toLowerCase()
    .replace(/[^a-z0-9_.-]+/g, '-')
    .replace(/\.{2,}/g, '.')
    .replace(/-+/g, '-')
    .replace(/^[-_.]+|[-_.]+$/g, '')
    .slice(0, MAX_LENGTH - HASH_SUFFIX_LENGTH - 1);

  const suffix = fnv1a(original.slice(0, HASH_INPUT_LENGTH));
  return slug ? `${slug}-${suffix}` : suffix;
}
