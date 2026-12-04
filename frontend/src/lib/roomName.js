// ---------------------------------------------------------------------------
// نام اتاق امن (نسخه‌ی فرانت‌اند) — باید دقیقاً با
// backend/src/utils/sanitizeRoomName.js یکسان باشد.
// ---------------------------------------------------------------------------
// چرا؟ نام اتاق چت می‌تواند فاصله/حرف فارسی داشته باشد ("special bms").
// LiveKit و بعضی سیستم‌ها این کاراکترها را نمی‌پذیرند و اگر هر طرف نام
// متفاوتی بسازد، دو بازیکن به دو کانال جدا می‌روند و هرگز همدیگر را نمی‌بینند.
// یک هش کوتاه از «کل نام اصلی» اضافه می‌شود تا دو اتاق مختلف به یک نام نرسند.
// ---------------------------------------------------------------------------

// طول مجاز نام اتاق LiveKit (با احتساب پیشوند «camp-»)
const MAX_ROOM_LENGTH = 64;
const HASH_SUFFIX_LENGTH = 8;
const LIVEKIT_PREFIX = 'camp-';
// حداکثر طول slug = 64 - len("camp-") - 1 (خط تیره) - 8 (هش)
const SLUG_MAX_LENGTH =
  MAX_ROOM_LENGTH - LIVEKIT_PREFIX.length - 1 - HASH_SUFFIX_LENGTH;

// FNV-1a 32-bit — قطعی، بدون وابستگی، کافی برای جلوگیری از تصادم نام.
// روی «تمام» رشته هش می‌گیرد (نه فقط ۴۸ کاراکتر اول) تا دو نام که فقط
// در انتهایشان تفاوت دارند هم هش متفاوت بگیرند.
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
    .slice(0, SLUG_MAX_LENGTH);

  // هش روی «کل» نام اصلی (trim‌شده) تا هیچ دو نام متمایزی به یک هش نرسند
  const suffix = fnv1a(original);

  return slug ? `${slug}-${suffix}` : suffix;
}

// پیشوند اتاق صوتی کمپ، تا با اتاق‌های دیگر LiveKit قاطی نشود
export function liveKitRoomName(name = '') {
  const sanitized = sanitizeRoomName(name);
  if (!sanitized) return '';
  return `${LIVEKIT_PREFIX}${sanitized}`;
}
