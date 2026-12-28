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
} from '../services/storageService.js';
import {
  canUserAccessUpload,
  deleteFileIfUnreferenced,
  maybeCleanupStaleUploads,
} from '../services/fileLifecycle.js';
import { auth } from '../middleware/auth.js';
import { Room } from '../models/Room.js';
import { Upload } from '../models/Upload.js';
import { findMemberEntry } from '../utils/roomMembers.js';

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

// ---------------------------------------------------------------------------
// POST /upload/presign
// body: { roomId | roomName, fileName, fileType, fileSize }
// ---------------------------------------------------------------------------
uploadRouter.post('/presign', auth, async (req, res) => {
  try {
    const userId = req.userId;
    const { roomId, roomName, fileName, fileType, fileSize } = req.body || {};

    // ۱) فیلدهای الزامی
    if ((!roomId && !roomName) || !fileName || !fileType || fileSize == null) {
      return res.status(400).json({ error: 'اطلاعات آپلود ناقص است.' });
    }

    const size = Math.floor(Number(fileSize));
    if (!Number.isFinite(size) || size <= 0) {
      return res.status(400).json({ error: 'حجم فایل نامعتبر است.' });
    }

    const mime = normalizeMime(fileType);
    if (!ALLOWED_MIME_TYPES.has(mime)) {
      return res.status(400).json({ error: 'نوع فایل مجاز نیست.' });
    }

    const maxSize = maxSizeFor(mime);
    if (size > maxSize) {
      return res.status(400).json({
        error: `حجم فایل بیش از حد است (حداکثر ${Math.round(maxSize / MB)}MB).`,
      });
    }

    // ۲) عضویت در اتاق
    const room = await resolveRoom(roomName, roomId);
    if (!room) return res.status(404).json({ error: 'اتاق پیدا نشد.' });
    if (!findMemberEntry(room, userId)) {
      return res.status(403).json({ error: 'عضو این اتاق نیستید.' });
    }

    if (!isStorageConfigured()) {
      return res.status(503).json({ error: 'ذخیره‌سازی فایل پیکربندی نشده است.' });
    }

    maybeCleanupStaleUploads();

    // ۳) سهمیه‌ی کاربر
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const hourAgo = new Date(Date.now() - 60 * 60 * 1000);

    const [todayCount, hourCount] = await Promise.all([
      Upload.countDocuments({ userId, createdAt: { $gte: startOfDay } }),
      Upload.countDocuments({ userId, createdAt: { $gte: hourAgo } }),
    ]);

    if (todayCount >= MAX_UPLOADS_PER_DAY) {
      return res.status(429).json({ error: 'محدودیت روزانه آپلود.' });
    }
    if (hourCount >= MAX_UPLOADS_PER_HOUR) {
      return res.status(429).json({ error: 'محدودیت ساعتی آپلود.' });
    }

    // ۴) کلید امن (بدون path traversal)
    const ext = safeExtension(fileName, mime);
    const unique = crypto.randomBytes(8).toString('hex');
    const key = `uploads/${room._id.toString()}/${userId}_${Date.now()}_${unique}.${ext}`;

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
      fileName: String(fileName).slice(0, 255),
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
