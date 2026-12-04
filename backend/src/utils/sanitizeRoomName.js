// نام اتاق امن برای LiveKit

// LiveKit فقط این کاراکترها را می‌پذیرد: a-z A-Z 0-9 _ - .  (بدون فاصله)
// نام اتاق چت می‌تواند فارسی/فاصله/کاراکتر خاص داشته باشد ("special bms")،
// پس قبل از ساخت توکن آن را به شکل امن تبدیل می‌کنیم.
//
// نکته‌ی مهم امنیتی: اگر فقط کاراکترهای غیرمجاز را به '-' تبدیل کنیم،
// دو اتاق متفاوت می‌توانند به یک نام یکسان برسند (اتاق مشترک = شنیدن صدای
// همدیگر). برای همین یک هش کوتاه و قطعی از «کل نام اصلی» به انتها اضافه می‌شود
// تا نام‌های متفاوت هرگز به یک اتاق LiveKit نگاشت نشوند.
//
// ⚠️ نسخه‌ی فرانت‌اند (frontend/src/lib/roomName.js) باید بایت‌به‌بایت با این
// فایل یکسان باشد، وگرنه توکن بک‌اند و انتظار فرانت‌اند از نام اتاق فرق می‌کند.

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
    .replace(/[^a-z0-9_.-]+/g, '-') // فاصله و کاراکتر خاص → خط تیره
    .replace(/\.{2,}/g, '.')
    .replace(/-+/g, '-') // چند خط تیره پشت‌سرهم → یکی
    .replace(/^[-_.]+|[-_.]+$/g, '') // حذف جداکننده‌های ابتدا/انتها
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
