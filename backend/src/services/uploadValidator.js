import { Upload } from '../models/Upload.js';

/**
 * آدرس پایه‌ی عمومی فایل‌ها؛ دقیقاً همان چیزی که presign به کلاینت می‌دهد.
 * مثال: https://s3.example.com/bucket-name
 */
export function getStorageBaseUrl() {
  const endpoint = String(process.env.S3_ENDPOINT || '').replace(/\/+$/, '');
  const bucket = String(process.env.S3_BUCKET_NAME || '').replace(/^\/+|\/+$/g, '');
  if (!endpoint || !bucket) return '';
  return `${endpoint}/${bucket}`;
}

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

  const key = fileUrl.slice(base.length + 1);
  if (!key || key.includes('..') || key.includes('\\') || key.includes('\0')) {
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
