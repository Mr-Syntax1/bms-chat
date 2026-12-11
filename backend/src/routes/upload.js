import express from 'express';
import path from 'node:path';
import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { s3Client, BUCKET_NAME } from '../config/s3.js';
import { getStorageBaseUrl } from '../services/uploadValidator.js';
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
  'image/heic', 'image/heif',
  // ویدیو
  'video/mp4', 'video/webm', 'video/quicktime',
  // صدا
  'audio/mpeg', 'audio/ogg', 'audio/wav', 'audio/webm', 'audio/mp4',
  'audio/x-m4a', 'audio/m4a', 'audio/aac',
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
  'image/heic': 'heic',
  'image/heif': 'heif',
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

    const storageBase = getStorageBaseUrl();
    if (!storageBase) {
      return res.status(503).json({ error: 'ذخیره‌سازی فایل پیکربندی نشده است.' });
    }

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

    const command = new PutObjectCommand({
      Bucket: BUCKET_NAME,
      Key: key,
      ContentType: mime,
      ContentLength: size,
    });

    const uploadUrl = await getSignedUrl(s3Client, command, {
      expiresIn: 600,
      signableHeaders: new Set(['content-type', 'content-length']),
    });
    const publicUrl = `${storageBase}/${key}`;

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
      publicUrl,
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

    const upload = await Upload.findOne({ key: key.trim(), userId: req.userId });
    if (!upload) return res.status(404).json({ error: 'آپلود پیدا نشد.' });

    upload.status = 'completed';
    upload.completedAt = new Date();
    await upload.save();

    return res.json({ success: true });
  } catch (err) {
    console.error('[Upload] complete error:', err);
    return res.status(500).json({ error: 'خطای سرور' });
  }
});
