import crypto from 'node:crypto';
import sharp from 'sharp';
import {
  deleteStorageObject,
  putStorageObject,
  isValidStorageKey,
} from './storageService.js';

export const AVATAR_MAX_BYTES = 5 * 1024 * 1024;
export const AVATAR_SIZE = 256;
export const AVATAR_THUMB_SIZE = 48;

const ALLOWED_AVATAR_FORMATS = new Set(['jpeg', 'png', 'webp', 'avif', 'gif', 'heif']);
const MAX_INPUT_PIXELS = 40_000_000;

export class AvatarValidationError extends Error {}

export async function processAvatarBuffer(buffer, userId) {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw new AvatarValidationError('فایل تصویر خالی یا نامعتبر است.');
  }
  if (buffer.length > AVATAR_MAX_BYTES) {
    throw new AvatarValidationError('حجم تصویر بیش از حد مجاز است.');
  }

  let metadata;
  try {
    metadata = await sharp(buffer, { failOn: 'error', limitInputPixels: MAX_INPUT_PIXELS }).metadata();
  } catch {
    throw new AvatarValidationError('محتوای فایل یک تصویر معتبر نیست.');
  }

  if (!metadata?.format || !ALLOWED_AVATAR_FORMATS.has(metadata.format)) {
    throw new AvatarValidationError('فرمت تصویر پشتیبانی نمی‌شود.');
  }
  if (!metadata.width || !metadata.height || metadata.width < 16 || metadata.height < 16) {
    throw new AvatarValidationError('ابعاد تصویر بسیار کوچک است.');
  }

  const unique = crypto.randomBytes(8).toString('hex');
  const base = `avatars/${userId}/${Date.now()}_${unique}`;
  const fullKey = `${base}.webp`;
  const thumbKey = `${base}_thumb.webp`;

  let fullBuffer;
  let thumbBuffer;
  try {
    const pipeline = sharp(buffer, { failOn: 'error', limitInputPixels: MAX_INPUT_PIXELS }).rotate();
    // Client sends the exact square crop chosen by the user, so center-cover
    // preserves that selection instead of re-guessing a focal point.
    [fullBuffer, thumbBuffer] = await Promise.all([
      pipeline.clone()
        .resize(AVATAR_SIZE, AVATAR_SIZE, {
          fit: 'cover',
          position: 'centre',
          withoutEnlargement: true,
        })
        .webp({ quality: 82, effort: 4 })
        .toBuffer(),
      pipeline.clone()
        .resize(AVATAR_THUMB_SIZE, AVATAR_THUMB_SIZE, {
          fit: 'cover',
          position: 'centre',
          withoutEnlargement: true,
        })
        .webp({ quality: 45, effort: 3 })
        .toBuffer(),
    ]);
  } catch {
    throw new AvatarValidationError('پردازش تصویر ناموفق بود.');
  }

  try {
    await Promise.all([
      putStorageObject({ key: fullKey, body: fullBuffer, contentType: 'image/webp' }),
      putStorageObject({ key: thumbKey, body: thumbBuffer, contentType: 'image/webp' }),
    ]);
  } catch (err) {
    await deleteAvatarObjects([fullKey, thumbKey]);
    throw err;
  }

  return { fullKey, thumbKey };
}

export async function deleteAvatarObjects(keys = []) {
  const unique = [...new Set(keys.filter((key) => key && isValidStorageKey(key)))];
  await Promise.all(unique.map(async (key) => {
    try {
      await deleteStorageObject(key);
    } catch (err) {
      console.warn('[Avatar] delete failed:', key, err?.message || err);
    }
  }));
}

export async function deleteUserAvatarObjects(user) {
  if (!user) return;
  await deleteAvatarObjects([user.avatarKey, user.avatarThumbKey]);
}
