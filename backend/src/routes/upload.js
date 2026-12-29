import express from 'express';
import path from 'node:path';
import crypto from 'node:crypto';
import mongoose from 'mongoose';
import {
  isStorageConfigured,
  buildStorageUrl,
  createUploadUrl,
  createDownloadUrl,
  extractStorageKey,
  headStorageObject,
  getStorageObjectBuffer,
  createMultipartUpload,
  createPartUploadUrl,
  listMultipartParts,
  completeMultipartUpload,
  abortMultipartUpload,
} from '../services/storageService.js';
import {
  canUserAccessUpload,
  deleteFileByKey,
  deleteFileIfUnreferenced,
  maybeCleanupStaleUploads,
} from '../services/fileLifecycle.js';
import {
  AVATAR_MAX_BYTES,
  AvatarValidationError,
  deleteAvatarObjects,
  processAvatarBuffer,
} from '../services/avatarService.js';
import { isValidAvatarTempKey } from '../services/uploadValidator.js';
import { auth } from '../middleware/auth.js';
import { Room } from '../models/Room.js';
import { Upload } from '../models/Upload.js';
import { User } from '../models/User.js';
import { findMemberEntry } from '../utils/roomMembers.js';
import { serializeUser } from '../utils/serializeUser.js';

export const uploadRouter = express.Router();

// ---------------------------------------------------------------------------
// سیاست آپلود
// ---------------------------------------------------------------------------
const MB = 1024 * 1024;

const ALLOWED_MIME_TYPES = new Set([
  // تصویر
  'image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif',
  'image/avif', 'image/svg+xml',
  // ویدیو
  'video/mp4', 'video/webm', 'video/quicktime',
  // صدا
  'audio/mpeg', 'audio/ogg', 'audio/wav', 'audio/webm', 'audio/mp4',
  'audio/x-m4a', 'audio/m4a', 'audio/aac', 'audio/opus', 'audio/flac',
  // سند
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
]);

const MAX_SIZE_BY_PREFIX = [
  ['image/', 10 * MB],
  ['video/', 100 * MB],
  ['audio/', 50 * MB],
  ['application/pdf', 20 * MB],
  ['application/msword', 20 * MB],
  ['application/vnd.openxmlformats-officedocument.wordprocessingml.document', 20 * MB],
  ['text/', 10 * MB],
];

const DEFAULT_MAX_SIZE = 10 * MB;
const MAX_UPLOADS_PER_DAY = 50;
const MAX_UPLOADS_PER_HOUR = 20;

const MIME_EXT = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/avif': 'avif',
  'image/svg+xml': 'svg',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'video/quicktime': 'mov',
  'audio/mpeg': 'mp3',
  'audio/ogg': 'ogg',
  'audio/wav': 'wav',
  'audio/webm': 'webm',
  'audio/mp4': 'm4a',
  'audio/x-m4a': 'm4a',
  'audio/m4a': 'm4a',
  'audio/aac': 'aac',
  'audio/opus': 'opus',
  'audio/flac': 'flac',
  'application/pdf': 'pdf',
  'application/msword': 'doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'text/plain': 'txt',
};

const ALLOWED_EXTENSIONS = new Set(Object.values(MIME_EXT));

function normalizeMime(value) {
  return String(value || '').split(';')[0].trim().toLowerCase();
}

function maxSizeFor(mime) {
  const match = MAX_SIZE_BY_PREFIX.find(([prefix]) => mime.startsWith(prefix));
  return match ? match[1] : DEFAULT_MAX_SIZE;
}

function safeExtension(fileName, mime) {
  const raw = path.extname(String(fileName || '')).replace(/^\./, '').toLowerCase();
  if (/^[a-z0-9]{1,8}$/.test(raw) && ALLOWED_EXTENSIONS.has(raw)) return raw;
  return MIME_EXT[mime] || 'bin';
}

async function resolveRoom(roomName, roomId) {
  if (typeof roomName === 'string' && roomName.trim()) {
    return Room.findOne({ name: roomName.trim() });
  }
  if (roomId != null && mongoose.isValidObjectId(String(roomId))) {
    return Room.findById(roomId);
  }
  if (typeof roomId === 'string' && roomId.trim()) {
    return Room.findOne({ name: roomId.trim() });
  }
  return null;
}

const AVATAR_MIME_TYPES = new Set([
  'image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/avif', 'image/gif',
]);

const AVATAR_MIME_EXT = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/avif': 'avif',
  'image/gif': 'gif',
};

// ---------------------------------------------------------------------------
// آواتار سفارشی کاربر
// ---------------------------------------------------------------------------
uploadRouter.post('/avatar/presign', auth, async (req, res) => {
  try {
    const userId = req.userId;
    const { fileName, fileType, fileSize } = req.body || {};

    if (!fileName || !fileType || fileSize == null) {
      return res.status(400).json({ error: 'اطلاعات آپلود آواتار ناقص است.' });
    }
    const size = Math.floor(Number(fileSize));
    if (!Number.isFinite(size) || size <= 0) {
      return res.status(400).json({ error: 'حجم فایل نامعتبر است.' });
    }
    if (size > AVATAR_MAX_BYTES) {
      return res.status(400).json({
        error: `حجم تصویر نباید بیشتر از ${Math.round(AVATAR_MAX_BYTES / MB)} مگابایت باشد.`,
      });
    }
    const mime = normalizeMime(fileType);
    if (!AVATAR_MIME_TYPES.has(mime)) {
      return res.status(400).json({ error: 'نوع تصویر مجاز نیست.' });
    }
    if (!isStorageConfigured()) {
      return res.status(503).json({ error: 'ذخیره‌سازی فایل پیکربندی نشده است.' });
    }

    maybeCleanupStaleUploads();

    const ext = AVATAR_MIME_EXT[mime] || MIME_EXT[mime] || 'img';
    const unique = crypto.randomBytes(8).toString('hex');
    const key = `avatars/tmp/${userId}/${Date.now()}_${unique}.${ext}`;

    const { uploadUrl, headers } = await createUploadUrl({
      key,
      mimeType: mime,
      fileSize: size,
    });
    const publicUrl = buildStorageUrl(key);

    await Upload.create({
      userId,
      key,
      fileName: String(fileName).slice(0, 255),
      mimeType: mime,
      fileSize: size,
      status: 'pending',
    });

    return res.json({ uploadUrl, presignUrl: uploadUrl, headers, publicUrl, key });
  } catch (err) {
    console.error('[Upload] avatar presign error:', err);
    return res.status(500).json({ error: 'خطا در ساخت لینک آپلود آواتار' });
  }
});

uploadRouter.post('/avatar/complete', auth, async (req, res) => {
  let tempKey = null;
  try {
    const { key } = req.body || {};
    if (typeof key !== 'string' || !key.trim()) {
      return res.status(400).json({ error: 'key الزامی است.' });
    }
    tempKey = key.trim();
    const userId = req.userId;

    if (!isValidAvatarTempKey({ key: tempKey, userId })) {
      return res.status(400).json({ error: 'کلید آپلود آواتار نامعتبر است.' });
    }
    if (!isStorageConfigured()) {
      return res.status(503).json({ error: 'ذخیره‌سازی فایل پیکربندی نشده است.' });
    }

    const upload = await Upload.findOne({ key: tempKey, userId });
    if (!upload) return res.status(404).json({ error: 'آپلود پیدا نشد.' });

    const head = await headStorageObject(tempKey);
    if (!head) return res.status(404).json({ error: 'فایل در ذخیره‌سازی پیدا نشد.' });
    if (head.contentLength != null && Number(head.contentLength) > AVATAR_MAX_BYTES) {
      await deleteFileByKey(tempKey).catch(() => {});
      return res.status(400).json({ error: 'حجم تصویر بیش از حد مجاز است.' });
    }

    const buffer = await getStorageObjectBuffer(tempKey);
    let processed;
    try {
      processed = await processAvatarBuffer(buffer, userId);
    } catch (err) {
      await deleteFileByKey(tempKey).catch(() => {});
      if (err instanceof AvatarValidationError) {
        return res.status(400).json({ error: err.message });
      }
      throw err;
    }

    const user = await User.findById(userId);
    if (!user) {
      await deleteAvatarObjects([processed.fullKey, processed.thumbKey]);
      await deleteFileByKey(tempKey).catch(() => {});
      return res.status(404).json({ error: 'کاربر یافت نشد.' });
    }

    const oldAvatarKeys = [user.avatarKey, user.avatarThumbKey];
    user.avatarKey = processed.fullKey;
    user.avatarThumbKey = processed.thumbKey;
    user.avatarUpdatedAt = new Date();
    await user.save();

    await deleteAvatarObjects(oldAvatarKeys);
    await deleteFileByKey(tempKey).catch(() => {});

    return res.json({ success: true, user: serializeUser(user, { self: true }) });
  } catch (err) {
    console.error('[Upload] avatar complete error:', err);
    return res.status(500).json({ error: 'خطای سرور' });
  }
});

uploadRouter.get('/avatar/:userId', auth, async (req, res) => {
  try {
    const { userId } = req.params;
    if (!userId || !mongoose.isValidObjectId(userId)) {
      return res.status(404).json({ error: 'آواتار پیدا نشد.' });
    }
    const user = await User.findById(userId).select('avatarKey avatarThumbKey').lean();
    const wantThumb = req.query.variant === 'thumb';
    const key = wantThumb
      ? (user?.avatarThumbKey || user?.avatarKey)
      : user?.avatarKey;
    if (!key) return res.status(404).json({ error: 'آواتار پیدا نشد.' });
    if (!isStorageConfigured()) {
      return res.status(503).json({ error: 'ذخیره‌سازی فایل پیکربندی نشده است.' });
    }

    const { url } = await createDownloadUrl({ key });
    res.set('Cache-Control', 'private, max-age=300');
    return res.redirect(302, url);
  } catch (err) {
    console.error('[Upload] avatar get error:', err);
    return res.status(500).json({ error: 'خطا در دریافت آواتار' });
  }
});

// ---------------------------------------------------------------------------
// Room upload validation shared by single-PUT and multipart presign flows
// ---------------------------------------------------------------------------
async function prepareRoomUpload(req, res) {
  const userId = req.userId;
  const { roomId, roomName, fileName, fileType, fileSize } = req.body || {};

  if ((!roomId && !roomName) || !fileName || !fileType || fileSize == null) {
    res.status(400).json({ error: 'اطلاعات آپلود ناقص است.' });
    return null;
  }

  const size = Math.floor(Number(fileSize));
  if (!Number.isFinite(size) || size <= 0) {
    res.status(400).json({ error: 'حجم فایل نامعتبر است.' });
    return null;
  }

  const mime = normalizeMime(fileType);
  if (!ALLOWED_MIME_TYPES.has(mime)) {
    res.status(400).json({ error: 'نوع فایل مجاز نیست.' });
    return null;
  }

  const maxSize = maxSizeFor(mime);
  if (size > maxSize) {
    res.status(400).json({
      error: `حجم فایل بیش از حد است (حداکثر ${Math.round(maxSize / MB)}MB).`,
    });
    return null;
  }

  const room = await resolveRoom(roomName, roomId);
  if (!room) {
    res.status(404).json({ error: 'اتاق پیدا نشد.' });
    return null;
  }
  if (!findMemberEntry(room, userId)) {
    res.status(403).json({ error: 'عضو این اتاق نیستید.' });
    return null;
  }

  if (!isStorageConfigured()) {
    res.status(503).json({ error: 'ذخیره‌سازی فایل پیکربندی نشده است.' });
    return null;
  }

  maybeCleanupStaleUploads();

  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const hourAgo = new Date(Date.now() - 60 * 60 * 1000);

  const [todayCount, hourCount] = await Promise.all([
    Upload.countDocuments({ userId, createdAt: { $gte: startOfDay } }),
    Upload.countDocuments({ userId, createdAt: { $gte: hourAgo } }),
  ]);

  if (todayCount >= MAX_UPLOADS_PER_DAY) {
    res.status(429).json({ error: 'محدودیت روزانه آپلود.' });
    return null;
  }
  if (hourCount >= MAX_UPLOADS_PER_HOUR) {
    res.status(429).json({ error: 'محدودیت ساعتی آپلود.' });
    return null;
  }

  const ext = safeExtension(fileName, mime);
  const unique = crypto.randomBytes(8).toString('hex');
  const key = `uploads/${room._id.toString()}/${userId}_${Date.now()}_${unique}.${ext}`;

  return {
    userId,
    room,
    size,
    mime,
    fileName: String(fileName).slice(0, 255),
    key,
  };
}

// ---------------------------------------------------------------------------
// POST /upload/presign
// body: { roomId | roomName, fileName, fileType, fileSize }
// ---------------------------------------------------------------------------
uploadRouter.post('/presign', auth, async (req, res) => {
  try {
    const prepared = await prepareRoomUpload(req, res);
    if (!prepared) return undefined;
    const { userId, room, size, mime, fileName, key } = prepared;

    // Older deployed backends ignore this flag and return a single-PUT presign;
    // newer backends create a resumable multipart session on the same endpoint.
    if (req.body?.multipart === true) {
      return startMultipartRoomUpload(prepared, res);
    }

    const [{ uploadUrl, headers }, { url: fileAccessUrl }] = await Promise.all([
      createUploadUrl({ key, mimeType: mime, fileSize: size }),
      createDownloadUrl({ key }),
    ]);
    const publicUrl = buildStorageUrl(key);

    await Upload.create({
      userId,
      roomId: room._id,
      roomName: room.name,
      key,
      fileName,
      mimeType: mime,
      fileSize: size,
      status: 'pending',
    });

    console.log('[Upload] presign:', { userId, room: room.name, key });

    return res.json({
      uploadUrl,
      presignUrl: uploadUrl,
      headers,
      publicUrl,
      fileAccessUrl,
      key,
    });
  } catch (err) {
    console.error('[Upload] presign error:', err);
    return res.status(500).json({ error: 'خطا در ساخت لینک آپلود' });
  }
});

// ---------------------------------------------------------------------------
// Resumable multipart upload (S3 multipart):
//   POST /upload/multipart/create    -> create upload + uploadId + part plan
//   POST /upload/multipart/part-url  -> fresh presigned URL per part
//   POST /upload/multipart/complete  -> complete from server-listed part ETags
// ---------------------------------------------------------------------------
const MIN_MULTIPART_PART_SIZE = 5 * MB;
const MAX_MULTIPART_PARTS = 10000;

function computePartSize(fileSize) {
  const minimumForCount = Math.ceil(fileSize / MAX_MULTIPART_PARTS);
  const oneMb = MB;
  return Math.max(MIN_MULTIPART_PART_SIZE, Math.ceil(minimumForCount / oneMb) * oneMb);
}

async function startMultipartRoomUpload(prepared, res) {
  try {
    const { userId, room, size, mime, fileName, key } = prepared;

    const partSize = computePartSize(size);
    const totalParts = Math.max(1, Math.ceil(size / partSize));

    let uploadId;
    try {
      ({ uploadId } = await createMultipartUpload({ key, contentType: mime }));
    } catch (err) {
      const status = err?.$metadata?.httpStatusCode;
      console.error('[Upload] multipart create storage error:', err?.name || err?.message || err);
      if (status === 501 || status === 400 || err?.name === 'NotImplemented') {
        return res.status(501).json({ error: 'ذخیره‌سازی از آپلود چندبخشی پشتیبانی نمی‌کند.' });
      }
      return res.status(502).json({ error: 'شروع آپلود چندبخشی ناموفق بود.' });
    }

    try {
      await Upload.create({
        userId,
        roomId: room._id,
        roomName: room.name,
        key,
        fileName,
        mimeType: mime,
        fileSize: size,
        status: 'pending',
        multipartUploadId: uploadId,
        multipartPartSize: partSize,
        multipartTotalParts: totalParts,
      });
    } catch (err) {
      await abortMultipartUpload({ key, uploadId }).catch(() => {});
      throw err;
    }

    const publicUrl = buildStorageUrl(key);
    let fileAccessUrl = null;
    try {
      ({ url: fileAccessUrl } = await createDownloadUrl({ key }));
    } catch {
      fileAccessUrl = null;
    }

    return res.json({
      success: true,
      multipart: true,
      uploadId,
      key,
      partSize,
      totalParts,
      publicUrl,
      fileAccessUrl,
    });
  } catch (err) {
    console.error('[Upload] multipart create error:', err);
    return res.status(500).json({ error: 'خطا در شروع آپلود' });
  }
}

uploadRouter.post('/multipart/create', auth, async (req, res) => {
  try {
    const prepared = await prepareRoomUpload(req, res);
    if (!prepared) return undefined;
    return startMultipartRoomUpload(prepared, res);
  } catch (err) {
    console.error('[Upload] multipart create error:', err);
    return res.status(500).json({ error: 'خطا در شروع آپلود' });
  }
});

uploadRouter.post('/multipart/part-url', auth, async (req, res) => {
  try {
    const { key, partNumber } = req.body || {};
    if (typeof key !== 'string' || !key.trim()) {
      return res.status(400).json({ error: 'key الزامی است.' });
    }
    const pn = Math.floor(Number(partNumber));
    if (!Number.isInteger(pn) || pn < 1 || pn > MAX_MULTIPART_PARTS) {
      return res.status(400).json({ error: 'شماره بخش نامعتبر است.' });
    }
    const upload = await Upload.findOne({ key: key.trim(), userId: req.userId }).lean();
    if (!upload || !upload.multipartUploadId || upload.status !== 'pending') {
      return res.status(404).json({ error: 'آپلود پیدا نشد یا کامل شده است.' });
    }
    if (upload.multipartTotalParts && pn > upload.multipartTotalParts) {
      return res.status(400).json({ error: 'شماره بخش خارج از محدوده است.' });
    }
    if (!isStorageConfigured()) {
      return res.status(503).json({ error: 'ذخیره‌سازی فایل پیکربندی نشده است.' });
    }

    const { url, expiresIn } = await createPartUploadUrl({
      key: upload.key,
      uploadId: upload.multipartUploadId,
      partNumber: pn,
    });
    return res.json({
      url,
      expiresIn,
      headers: { 'Content-Type': upload.mimeType || 'application/octet-stream' },
    });
  } catch (err) {
    console.error('[Upload] multipart part-url error:', err);
    return res.status(500).json({ error: 'خطا در ساخت لینک بخش آپلود' });
  }
});

uploadRouter.post('/multipart/complete', auth, async (req, res) => {
  try {
    const { key } = req.body || {};
    if (typeof key !== 'string' || !key.trim()) {
      return res.status(400).json({ error: 'key الزامی است.' });
    }
    const upload = await Upload.findOne({ key: key.trim(), userId: req.userId });
    if (!upload) return res.status(404).json({ error: 'آپلود پیدا نشد.' });
    if (!isStorageConfigured()) {
      return res.status(503).json({ error: 'ذخیره‌سازی فایل پیکربندی نشده است.' });
    }

    if (upload.status === 'completed') {
      const publicUrl = buildStorageUrl(upload.key);
      const { url: fileAccessUrl } = await createDownloadUrl({ key: upload.key });
      return res.json({ success: true, publicUrl, fileAccessUrl });
    }

    if (!upload.multipartUploadId) {
      return res.status(400).json({ error: 'این آپلود از نوع چندبخشی نیست.' });
    }

    const totalParts = Number(upload.multipartTotalParts);
    if (!Number.isInteger(totalParts) || totalParts < 1) {
      return res.status(400).json({ error: 'برنامه‌ی بخش‌های آپلود نامعتبر است.' });
    }

    const markCompletedAndRespond = async () => {
      upload.status = 'completed';
      upload.completedAt = new Date();
      upload.multipartUploadId = null;
      await upload.save();
      const publicUrl = buildStorageUrl(upload.key);
      const { url: fileAccessUrl } = await createDownloadUrl({ key: upload.key });
      return res.json({ success: true, publicUrl, fileAccessUrl });
    };

    let parts;
    try {
      parts = await listMultipartParts({
        key: upload.key,
        uploadId: upload.multipartUploadId,
      });
    } catch (err) {
      const status = err?.$metadata?.httpStatusCode;
      if (err?.name === 'NoSuchUpload' || status === 404) {
        const head = await headStorageObject(upload.key).catch(() => null);
        if (head) return markCompletedAndRespond();
      }
      throw err;
    }

    const byNumber = new Map(parts.map((part) => [Number(part.PartNumber), part]));
    const missingParts = [];
    const completedParts = [];
    for (let i = 1; i <= totalParts; i += 1) {
      const part = byNumber.get(i);
      if (!part || !part.ETag) missingParts.push(i);
      else completedParts.push({ ETag: part.ETag, PartNumber: i });
    }
    if (missingParts.length) {
      return res.status(409).json({
        error: 'برخی بخش‌های آپلود هنوز کامل نشده‌اند.',
        missingParts,
      });
    }

    try {
      await completeMultipartUpload({
        key: upload.key,
        uploadId: upload.multipartUploadId,
        parts: completedParts,
      });
    } catch (err) {
      const head = await headStorageObject(upload.key).catch(() => null);
      if (!head) throw err;
    }

    return markCompletedAndRespond();
  } catch (err) {
    console.error('[Upload] multipart complete error:', err);
    return res.status(500).json({ error: 'تکمیل آپلود ناموفق بود.' });
  }
});

// ---------------------------------------------------------------------------
// POST /upload/complete
// body: { key }
// ---------------------------------------------------------------------------
uploadRouter.post('/complete', auth, async (req, res) => {
  try {
    const { key } = req.body || {};
    if (typeof key !== 'string' || !key.trim()) {
      return res.status(400).json({ error: 'key الزامی است.' });
    }
    const trimmedKey = key.trim();

    const upload = await Upload.findOne({ key: trimmedKey, userId: req.userId });
    if (!upload) return res.status(404).json({ error: 'آپلود پیدا نشد.' });

    if (!isStorageConfigured()) {
      return res.status(503).json({ error: 'ذخیره‌سازی فایل پیکربندی نشده است.' });
    }

    const head = await headStorageObject(trimmedKey);
    if (!head) {
      return res.status(404).json({ error: 'فایل در ذخیره‌سازی پیدا نشد.' });
    }
    if (
      upload.fileSize != null
      && head.contentLength != null
      && Number(head.contentLength) !== Number(upload.fileSize)
    ) {
      return res.status(400).json({ error: 'حجم فایل آپلودشده با درخواست هم‌خوانی ندارد.' });
    }

    upload.status = 'completed';
    upload.completedAt = new Date();
    await upload.save();

    const { url: fileAccessUrl } = await createDownloadUrl({ key: trimmedKey });
    return res.json({ success: true, fileAccessUrl });
  } catch (err) {
    console.error('[Upload] complete error:', err);
    return res.status(500).json({ error: 'خطای سرور' });
  }
});

// ---------------------------------------------------------------------------
// POST /upload/abort
// body: { key }
// Best-effort cleanup when the browser's direct PUT fails.
// ---------------------------------------------------------------------------
uploadRouter.post('/abort', auth, async (req, res) => {
  try {
    const { key } = req.body || {};
    if (typeof key !== 'string' || !key.trim()) {
      return res.status(400).json({ error: 'key الزامی است.' });
    }

    const upload = await Upload.findOne({ key: key.trim(), userId: req.userId }).lean();
    if (!upload) return res.status(404).json({ error: 'آپلود پیدا نشد.' });

    if (upload.multipartUploadId) {
      await abortMultipartUpload({
        key: upload.key,
        uploadId: upload.multipartUploadId,
      }).catch((err) => {
        console.warn('[Upload] abort multipart warning:', err?.name || err?.message || err);
      });
    }

    const result = await deleteFileIfUnreferenced({
      key: upload.key,
      fileUrl: null,
    });
    if (result.skipped) {
      return res.status(409).json({ error: 'این فایل به پیامی متصل شده و قابل حذف نیست.' });
    }
    if (!result.deleted) {
      return res.status(502).json({ error: 'حذف فایل ناموفق بود. بعداً دوباره تلاش می‌شود.' });
    }

    return res.json({ success: true });
  } catch (err) {
    console.error('[Upload] abort error:', err);
    return res.status(500).json({ error: 'خطای سرور' });
  }
});

// ---------------------------------------------------------------------------
// POST /upload/download-url
// body: { fileUrl | key }
// Returns a short-lived signed GET URL after authorization.
// ---------------------------------------------------------------------------
uploadRouter.post('/download-url', auth, async (req, res) => {
  try {
    const { fileUrl, key: rawKey } = req.body || {};
    let key = typeof rawKey === 'string' ? rawKey.trim() : '';
    if (!key && typeof fileUrl === 'string') {
      key = extractStorageKey(fileUrl) || '';
    }
    if (!key) {
      return res.status(400).json({ error: 'لینک یا کلید فایل نامعتبر است.' });
    }

    if (!isStorageConfigured()) {
      return res.status(503).json({ error: 'ذخیره‌سازی فایل پیکربندی نشده است.' });
    }

    const upload = await Upload.findOne({ key }).lean();
    if (!upload) return res.status(404).json({ error: 'فایل پیدا نشد.' });

    const allowed = await canUserAccessUpload(upload, req.userId);
    if (!allowed) {
      return res.status(403).json({ error: 'شما به این فایل دسترسی ندارید.' });
    }

    const { url, expiresIn } = await createDownloadUrl({ key });
    return res.json({
      url,
      expiresIn,
      expiresAt: new Date(Date.now() + expiresIn * 1000).toISOString(),
    });
  } catch (err) {
    console.error('[Upload] download-url error:', err);
    return res.status(500).json({ error: 'خطا در ساخت لینک دانلود' });
  }
});
