import { Upload } from '../models/Upload.js';
import {
  getStorageBaseUrl,
  extractStorageKey,
} from './storageService.js';

/**
 * آدرس پایه‌ی عمومی فایل‌ها؛ دقیقاً همان چیزی که presign به کلاینت می‌دهد.
 * مثال: https://t3.storage.dev/bms-chat-storage
 */
export { getStorageBaseUrl };

/**
 * بررسی می‌کند fileUrl واقعاً از presign همین سرور آمده باشد:
 *  1) رشته و متعلق به storage خودمان باشد
 *  2) مسیر key با اتاق مقصد هم‌خوانی داشته باشد
 *  3) رکورد Upload برای همان کاربر و همان اتاق وجود داشته باشد
 *
 * وضعیت pending هم پذیرفته می‌شود چون رکورد فقط بعد از presign معتبر
 * (auth + عضویت + نوع + حجم) ساخته می‌شود و ممکن است فراخوانی complete
 * با پیام‌رسانی هم‌زمان شود.
 */
// آواتارهای آپلودی: کلید باید دقیقاً در مسیر موقت همان کاربر باشد تا کاربر
// نتواند به آبجکت‌های دیگران یا فایل‌های اتاق‌ها اشاره کند.
export function isValidAvatarTempKey({ key, userId }) {
  if (typeof key !== 'string' || !key) return false;
  const prefix = `avatars/tmp/${String(userId)}/`;
  return key.startsWith(prefix) && key.length <= 256 && !key.includes('..');
}

export async function isValidFileUrl({ fileUrl, userId, room }) {
  if (typeof fileUrl !== 'string' || !fileUrl) {
    return { valid: false, error: 'لینک فایل نامعتبر است' };
  }

  const base = getStorageBaseUrl();
  if (!base) {
    return { valid: false, error: 'ذخیره‌سازی فایل پیکربندی نشده است' };
  }

  if (!fileUrl.startsWith(`${base}/`)) {
    return { valid: false, error: 'لینک فایل باید از ذخیره‌سازی این سرور باشد' };
  }

  const key = extractStorageKey(fileUrl, base);
  if (!key) {
    return { valid: false, error: 'مسیر فایل نامعتبر است' };
  }

  const roomId = room?._id;
  if (!roomId) {
    return { valid: false, error: 'اتاق نامعتبر است' };
  }

  if (!key.startsWith(`uploads/${roomId.toString()}/`)) {
    return { valid: false, error: 'مسیر فایل با اتاق هم‌خوانی ندارد' };
  }

  const upload = await Upload.findOne({ key, userId, roomId }).lean();
  if (!upload) {
    return { valid: false, error: 'فایل یافت نشد یا آپلود آن کامل نشده است' };
  }

  return {
    valid: true,
    publicUrl: `${base}/${key}`,
    key: upload.key,
    fileName: upload.fileName || null,
    mimeType: upload.mimeType || null,
    fileSize: upload.fileSize ?? null,
    upload,
  };
}
