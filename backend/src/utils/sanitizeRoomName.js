// نام اتاق امن برای LiveKit

// LiveKit فقط این کاراکترها را می‌پذیرد: a-z A-Z 0-9 _ - .  (بدون فاصله)
// نام اتاق چت می‌تواند فارسی/فاصله/کاراکتر خاص داشته باشد ("special bms")،
// پس قبل از ساخت توکن آن را به شکل امن تبدیل می‌کنیم.
//
// نکته‌ی مهم امنیتی: اگر فقط کاراکترهای غیرمجاز را به '-' تبدیل کنیم،
// دو اتاق متفاوت می‌توانند به یک نام یکسان برسند (اتاق مشترک = شنیدن صدای
// همدیگر). برای همین یک هش کوتاه و قطعی از نام اصلی به انتها اضافه می‌شود
// تا نام‌های متفاوت هرگز به یک اتاق LiveKit نگاشت نشوند.


const MAX_LENGTH = 64;
const HASH_SUFFIX_LENGTH = 8;
const HASH_INPUT_LENGTH = 48;

// FNV-1a 32-bit — قطعی، بدون وابستگی، کافی برای جلوگیری از تصادم نام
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
    .slice(0, MAX_LENGTH - HASH_SUFFIX_LENGTH - 1);

  // هش روی نام اصلی (بریده‌شده) تا قطعی و کوتاه بماند
  const suffix = fnv1a(original.slice(0, HASH_INPUT_LENGTH));

  return slug ? `${slug}-${suffix}` : suffix;
}

// پیشوند اتاق صوتی کمپ، تا با اتاق‌های دیگر LiveKit قاطی نشود
export function liveKitRoomName(name = '') {
  return `camp-${sanitizeRoomName(name)}`;
}
