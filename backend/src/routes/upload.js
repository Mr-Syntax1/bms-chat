import express from 'express';
import path from 'node:path';
import crypto from 'node:crypto';
import mongoose from 'mongoose';
import {
  isStorageConfigured,
  isLegacyDbbyteStorageConfigured,
  isValidStorageKey,
  buildStorageUrl,
  createUploadUrl,
  createDownloadUrl,
  resolveStorageLocation,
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

function logStorageError(context, err) {
  console.error(context, {
    name: err?.name,
    code: err?.Code || err?.code,
    status: err?.$metadata?.httpStatusCode,
    message: err?.message || String(err),
  });
}

// ---------------------------------------------------------------------------
// Ø³ÛŒØ§Ø³Øª Ø¢Ù¾Ù„ÙˆØ¯
// ---------------------------------------------------------------------------
const MB = 1024 * 1024;

const ALLOWED_MIME_TYPES = new Set([
  // ØªØµÙˆÛŒØ±
  'image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif',
  'image/avif', 'image/svg+xml',
  // ÙˆÛŒØ¯ÛŒÙˆ
  'video/mp4', 'video/webm', 'video/quicktime',
  // ØµØ¯Ø§
  'audio/mpeg', 'audio/ogg', 'audio/wav', 'audio/webm', 'audio/mp4',
  'audio/x-m4a', 'audio/m4a', 'audio/aac', 'audio/opus', 'audio/flac',
  // Ø³Ù†Ø¯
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
// Ø¢ÙˆØ§ØªØ§Ø± Ø³ÙØ§Ø±Ø´ÛŒ Ú©Ø§Ø±Ø¨Ø±
// ---------------------------------------------------------------------------
uploadRouter.post('/avatar/presign', auth, async (req, res) => {
  try {
    const userId = req.userId;
    const { fileName, fileType, fileSize } = req.body || {};

    if (!fileName || !fileType || fileSize == null) {
      return res.status(400).json({ error: 'Ø§Ø·Ù„Ø§Ø¹Ø§Øª Ø¢Ù¾Ù„ÙˆØ¯ Ø¢ÙˆØ§ØªØ§Ø± Ù†Ø§Ù‚Øµ Ø§Ø³Øª.' });
    }
    const size = Math.floor(Number(fileSize));
    if (!Number.isFinite(size) || size <= 0) {
      return res.status(400).json({ error: 'Ø­Ø¬Ù… ÙØ§ÛŒÙ„ Ù†Ø§Ù…Ø¹ØªØ¨Ø± Ø§Ø³Øª.' });
    }
    if (size > AVATAR_MAX_BYTES) {
      return res.status(400).json({
        error: `Ø­Ø¬Ù… ØªØµÙˆÛŒØ± Ù†Ø¨Ø§ÛŒØ¯ Ø¨ÛŒØ´ØªØ± Ø§Ø² ${Math.round(AVATAR_MAX_BYTES / MB)} Ù…Ú¯Ø§Ø¨Ø§ÛŒØª Ø¨Ø§Ø´Ø¯.`,
      });
    }
    const mime = normalizeMime(fileType);
    if (!AVATAR_MIME_TYPES.has(mime)) {
      return res.status(400).json({ error: 'Ù†ÙˆØ¹ ØªØµÙˆÛŒØ± Ù…Ø¬Ø§Ø² Ù†ÛŒØ³Øª.' });
    }
    if (!isStorageConfigured()) {
      return res.status(503).json({ error: 'Ø°Ø®ÛŒØ±Ù‡â€ŒØ³Ø§Ø²ÛŒ ÙØ§ÛŒÙ„ Ù¾ÛŒÚ©Ø±Ø¨Ù†Ø¯ÛŒ Ù†Ø´Ø¯Ù‡ Ø§Ø³Øª.' });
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
    logStorageError('[Upload] avatar presign error:', err);
    return res.status(500).json({ error: 'Ø®Ø·Ø§ Ø¯Ø± Ø³Ø§Ø®Øª Ù„ÛŒÙ†Ú© Ø¢Ù¾Ù„ÙˆØ¯ Ø¢ÙˆØ§ØªØ§Ø±' });
  }
});

uploadRouter.post('/avatar/complete', auth, async (req, res) => {
  let tempKey = null;
  try {
    const { key } = req.body || {};
    if (typeof key !== 'string' || !key.trim()) {
      return res.status(400).json({ error: 'key Ø§Ù„Ø²Ø§Ù…ÛŒ Ø§Ø³Øª.' });
    }
    tempKey = key.trim();
    const userId = req.userId;

    if (!isValidAvatarTempKey({ key: tempKey, userId })) {
      return res.status(400).json({ error: 'Ú©Ù„ÛŒØ¯ Ø¢Ù¾Ù„ÙˆØ¯ Ø¢ÙˆØ§ØªØ§Ø± Ù†Ø§Ù…Ø¹ØªØ¨Ø± Ø§Ø³Øª.' });
    }
    if (!isStorageConfigured()) {
      return res.status(503).json({ error: 'Ø°Ø®ÛŒØ±Ù‡â€ŒØ³Ø§Ø²ÛŒ ÙØ§ÛŒÙ„ Ù¾ÛŒÚ©Ø±Ø¨Ù†Ø¯ÛŒ Ù†Ø´Ø¯Ù‡ Ø§Ø³Øª.' });
    }

    const upload = await Upload.findOne({ key: tempKey, userId });
    if (!upload) return res.status(404).json({ error: 'Ø¢Ù¾Ù„ÙˆØ¯ Ù¾ÛŒØ¯Ø§ Ù†Ø´Ø¯.' });

    const head = await headStorageObject(tempKey);
    if (!head) return res.status(404).json({ error: 'ÙØ§ÛŒÙ„ Ø¯Ø± Ø°Ø®ÛŒØ±Ù‡â€ŒØ³Ø§Ø²ÛŒ Ù¾ÛŒØ¯Ø§ Ù†Ø´Ø¯.' });
    if (head.contentLength != null && Number(head.contentLength) > AVATAR_MAX_BYTES) {
      await deleteFileByKey(tempKey).catch(() => {});
      return res.status(400).json({ error: 'Ø­Ø¬Ù… ØªØµÙˆÛŒØ± Ø¨ÛŒØ´ Ø§Ø² Ø­Ø¯ Ù…Ø¬Ø§Ø² Ø§Ø³Øª.' });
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
      return res.status(404).json({ error: 'Ú©Ø§Ø±Ø¨Ø± ÛŒØ§ÙØª Ù†Ø´Ø¯.' });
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
    logStorageError('[Upload] avatar complete error:', err);
    return res.status(500).json({ error: 'Ø®Ø·Ø§ÛŒ Ø³Ø±ÙˆØ±' });
  }
});

uploadRouter.get('/avatar/:userId', auth, async (req, res) => {
  try {
    const { userId } = req.params;
    if (!userId || !mongoose.isValidObjectId(userId)) {
      return res.status(404).json({ error: 'Ø¢ÙˆØ§ØªØ§Ø± Ù¾ÛŒØ¯Ø§ Ù†Ø´Ø¯.' });
    }
    const user = await User.findById(userId).select('avatarKey avatarThumbKey').lean();
    const wantThumb = req.query.variant === 'thumb';
    const key = wantThumb
      ? (user?.avatarThumbKey || user?.avatarKey)
      : user?.avatarKey;
    if (!key) return res.status(404).json({ error: 'Ø¢ÙˆØ§ØªØ§Ø± Ù¾ÛŒØ¯Ø§ Ù†Ø´Ø¯.' });
    if (!isStorageConfigured()) {
      return res.status(503).json({ error: 'Ø°Ø®ÛŒØ±Ù‡â€ŒØ³Ø§Ø²ÛŒ ÙØ§ÛŒÙ„ Ù¾ÛŒÚ©Ø±Ø¨Ù†Ø¯ÛŒ Ù†Ø´Ø¯Ù‡ Ø§Ø³Øª.' });
    }

    let provider = 'tigris';
    let existsInTigris = false;
    try {
      existsInTigris = Boolean(await headStorageObject(key));
    } catch (err) {
      logStorageError('[Upload] avatar head error:', err);
    }
    if (!existsInTigris && isLegacyDbbyteStorageConfigured()) {
      try {
        const legacyHead = await headStorageObject(key, { provider: 'dbbyte' });
        if (legacyHead) provider = 'dbbyte';
      } catch (err) {
        logStorageError('[Upload] avatar legacy head error:', err);
      }
    }

    const { url } = await createDownloadUrl({ key, provider });
    res.set('Cache-Control', 'private, max-age=300');
    return res.redirect(302, url);
  } catch (err) {
    logStorageError('[Upload] avatar get error:', err);
    return res.status(500).json({ error: 'Ø®Ø·Ø§ Ø¯Ø± Ø¯Ø±ÛŒØ§ÙØª Ø¢ÙˆØ§ØªØ§Ø±' });
  }
});

// ---------------------------------------------------------------------------
// Room upload validation shared by single-PUT and multipart presign flows
// ---------------------------------------------------------------------------
async function prepareRoomUpload(req, res) {
  const userId = req.userId;
  const { roomId, roomName, fileName, fileType, fileSize } = req.body || {};

  if ((!roomId && !roomName) || !fileName || !fileType || fileSize == null) {
    res.status(400).json({ error: 'Ø§Ø·Ù„Ø§Ø¹Ø§Øª Ø¢Ù¾Ù„ÙˆØ¯ Ù†Ø§Ù‚Øµ Ø§Ø³Øª.' });
    return null;
  }

  const size = Math.floor(Number(fileSize));
  if (!Number.isFinite(size) || size <= 0) {
    res.status(400).json({ error: 'Ø­Ø¬Ù… ÙØ§ÛŒÙ„ Ù†Ø§Ù…Ø¹ØªØ¨Ø± Ø§Ø³Øª.' });
    return null;
  }

  const mime = normalizeMime(fileType);
  if (!ALLOWED_MIME_TYPES.has(mime)) {
    res.status(400).json({ error: 'Ù†ÙˆØ¹ ÙØ§ÛŒÙ„ Ù…Ø¬Ø§Ø² Ù†ÛŒØ³Øª.' });
    return null;
  }

  const maxSize = maxSizeFor(mime);
  if (size > maxSize) {
    res.status(400).json({
      error: `Ø­Ø¬Ù… ÙØ§ÛŒÙ„ Ø¨ÛŒØ´ Ø§Ø² Ø­Ø¯ Ø§Ø³Øª (Ø­Ø¯Ø§Ú©Ø«Ø± ${Math.round(maxSize / MB)}MB).`,
    });
    return null;
  }

  const room = await resolveRoom(roomName, roomId);
  if (!room) {
    res.status(404).json({ error: 'Ø§ØªØ§Ù‚ Ù¾ÛŒØ¯Ø§ Ù†Ø´Ø¯.' });
    return null;
  }
  if (!findMemberEntry(room, userId)) {
    res.status(403).json({ error: 'Ø¹Ø¶Ùˆ Ø§ÛŒÙ† Ø§ØªØ§Ù‚ Ù†ÛŒØ³ØªÛŒØ¯.' });
    return null;
  }

  if (!isStorageConfigured()) {
    res.status(503).json({ error: 'Ø°Ø®ÛŒØ±Ù‡â€ŒØ³Ø§Ø²ÛŒ ÙØ§ÛŒÙ„ Ù¾ÛŒÚ©Ø±Ø¨Ù†Ø¯ÛŒ Ù†Ø´Ø¯Ù‡ Ø§Ø³Øª.' });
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
    res.status(429).json({ error: 'Ù…Ø­Ø¯ÙˆØ¯ÛŒØª Ø±ÙˆØ²Ø§Ù†Ù‡ Ø¢Ù¾Ù„ÙˆØ¯.' });
    return null;
  }
  if (hourCount >= MAX_UPLOADS_PER_HOUR) {
    res.status(429).json({ error: 'Ù…Ø­Ø¯ÙˆØ¯ÛŒØª Ø³Ø§Ø¹ØªÛŒ Ø¢Ù¾Ù„ÙˆØ¯.' });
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
// body: { roomId | roomName, fileName, fileType, fileSize, multipart? }
// ---------------------------------------------------------------------------
async function respondSinglePutPresign(prepared, res) {
  const { userId, room, size, mime, fileName, key } = prepared;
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

  console.log('[Upload] presign:', { userId, room: room.name, key, mode: 'single' });

  return res.json({
    success: true,
    multipart: false,
    uploadUrl,
    presignUrl: uploadUrl,
    headers,
    publicUrl,
    fileAccessUrl,
    key,
  });
}

uploadRouter.post('/presign', auth, async (req, res) => {
  try {
    const prepared = await prepareRoomUpload(req, res);
    if (!prepared) return undefined;

    // Newer backends create a resumable multipart session when asked. If the
    // provider cannot create a multipart session (permissions, unsupported,
    // timeout), fall back to a normal single-PUT presign so the upload can
    // still proceed through the provider's PutObject path.
    if (req.body?.multipart === true) {
      return startMultipartRoomUpload(prepared, res, { allowSingleFallback: true });
    }

    return respondSinglePutPresign(prepared, res);
  } catch (err) {
    logStorageError('[Upload] presign error:', err);
    return res.status(500).json({ error: 'Ø®Ø·Ø§ Ø¯Ø± Ø³Ø§Ø®Øª Ù„ÛŒÙ†Ú© Ø¢Ù¾Ù„ÙˆØ¯' });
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

async function startMultipartRoomUpload(prepared, res, { allowSingleFallback = false } = {}) {
  try {
    const { userId, room, size, mime, fileName, key } = prepared;

    const partSize = computePartSize(size);
    const totalParts = Math.max(1, Math.ceil(size / partSize));

    let uploadId;
    try {
      ({ uploadId } = await createMultipartUpload({ key, contentType: mime }));
    } catch (err) {
      const status = err?.$metadata?.httpStatusCode;
      logStorageError('[Upload] multipart create storage error:', err);
      if (allowSingleFallback) {
        console.warn('[Upload] multipart unavailable; falling back to single-PUT presign:', {
          key,
          name: err?.name,
          status: status ?? null,
        });
        return respondSinglePutPresign(prepared, res);
      }
      if (status === 501 || status === 400 || status === 405 || err?.name === 'NotImplemented') {
        return res.status(501).json({ error: 'Ø°Ø®ÛŒØ±Ù‡â€ŒØ³Ø§Ø²ÛŒ Ø§Ø² Ø¢Ù¾Ù„ÙˆØ¯ Ú†Ù†Ø¯Ø¨Ø®Ø´ÛŒ Ù¾Ø´ØªÛŒØ¨Ø§Ù†ÛŒ Ù†Ù…ÛŒâ€ŒÚ©Ù†Ø¯.' });
      }
      return res.status(502).json({ error: 'Ø´Ø±ÙˆØ¹ Ø¢Ù¾Ù„ÙˆØ¯ Ú†Ù†Ø¯Ø¨Ø®Ø´ÛŒ Ù†Ø§Ù…ÙˆÙÙ‚ Ø¨ÙˆØ¯.' });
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
    logStorageError('[Upload] multipart create error:', err);
    return res.status(500).json({ error: 'Ø®Ø·Ø§ Ø¯Ø± Ø´Ø±ÙˆØ¹ Ø¢Ù¾Ù„ÙˆØ¯' });
  }
}

uploadRouter.post('/multipart/create', auth, async (req, res) => {
  try {
    const prepared = await prepareRoomUpload(req, res);
    if (!prepared) return undefined;
    return startMultipartRoomUpload(prepared, res);
  } catch (err) {
    logStorageError('[Upload] multipart create error:', err);
    return res.status(500).json({ error: 'Ø®Ø·Ø§ Ø¯Ø± Ø´Ø±ÙˆØ¹ Ø¢Ù¾Ù„ÙˆØ¯' });
  }
});

uploadRouter.post('/multipart/part-url', auth, async (req, res) => {
  try {
    const { key, partNumber } = req.body || {};
    if (typeof key !== 'string' || !key.trim()) {
      return res.status(400).json({ error: 'key Ø§Ù„Ø²Ø§Ù…ÛŒ Ø§Ø³Øª.' });
    }
    const pn = Math.floor(Number(partNumber));
    if (!Number.isInteger(pn) || pn < 1 || pn > MAX_MULTIPART_PARTS) {
      return res.status(400).json({ error: 'Ø´Ù…Ø§Ø±Ù‡ Ø¨Ø®Ø´ Ù†Ø§Ù…Ø¹ØªØ¨Ø± Ø§Ø³Øª.' });
    }
    const upload = await Upload.findOne({ key: key.trim(), userId: req.userId }).lean();
    if (!upload || !upload.multipartUploadId || upload.status !== 'pending') {
      return res.status(404).json({ error: 'Ø¢Ù¾Ù„ÙˆØ¯ Ù¾ÛŒØ¯Ø§ Ù†Ø´Ø¯ ÛŒØ§ Ú©Ø§Ù…Ù„ Ø´Ø¯Ù‡ Ø§Ø³Øª.' });
    }
    if (upload.multipartTotalParts && pn > upload.multipartTotalParts) {
      return res.status(400).json({ error: 'Ø´Ù…Ø§Ø±Ù‡ Ø¨Ø®Ø´ Ø®Ø§Ø±Ø¬ Ø§Ø² Ù…Ø­Ø¯ÙˆØ¯Ù‡ Ø§Ø³Øª.' });
    }
    if (!isStorageConfigured()) {
      return res.status(503).json({ error: 'Ø°Ø®ÛŒØ±Ù‡â€ŒØ³Ø§Ø²ÛŒ ÙØ§ÛŒÙ„ Ù¾ÛŒÚ©Ø±Ø¨Ù†Ø¯ÛŒ Ù†Ø´Ø¯Ù‡ Ø§Ø³Øª.' });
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
    logStorageError('[Upload] multipart part-url error:', err);
    return res.status(500).json({ error: 'Ø®Ø·Ø§ Ø¯Ø± Ø³Ø§Ø®Øª Ù„ÛŒÙ†Ú© Ø¨Ø®Ø´ Ø¢Ù¾Ù„ÙˆØ¯' });
  }
});

uploadRouter.post('/multipart/complete', auth, async (req, res) => {
  try {
    const { key } = req.body || {};
    if (typeof key !== 'string' || !key.trim()) {
      return res.status(400).json({ error: 'key Ø§Ù„Ø²Ø§Ù…ÛŒ Ø§Ø³Øª.' });
    }
    const upload = await Upload.findOne({ key: key.trim(), userId: req.userId });
    if (!upload) return res.status(404).json({ error: 'Ø¢Ù¾Ù„ÙˆØ¯ Ù¾ÛŒØ¯Ø§ Ù†Ø´Ø¯.' });
    if (!isStorageConfigured()) {
      return res.status(503).json({ error: 'Ø°Ø®ÛŒØ±Ù‡â€ŒØ³Ø§Ø²ÛŒ ÙØ§ÛŒÙ„ Ù¾ÛŒÚ©Ø±Ø¨Ù†Ø¯ÛŒ Ù†Ø´Ø¯Ù‡ Ø§Ø³Øª.' });
    }

    if (upload.status === 'completed') {
      const publicUrl = buildStorageUrl(upload.key);
      const { url: fileAccessUrl } = await createDownloadUrl({ key: upload.key });
      return res.json({ success: true, publicUrl, fileAccessUrl });
    }

    if (!upload.multipartUploadId) {
      return res.status(400).json({ error: 'Ø§ÛŒÙ† Ø¢Ù¾Ù„ÙˆØ¯ Ø§Ø² Ù†ÙˆØ¹ Ú†Ù†Ø¯Ø¨Ø®Ø´ÛŒ Ù†ÛŒØ³Øª.' });
    }

    const totalParts = Number(upload.multipartTotalParts);
    if (!Number.isInteger(totalParts) || totalParts < 1) {
      return res.status(400).json({ error: 'Ø¨Ø±Ù†Ø§Ù…Ù‡â€ŒÛŒ Ø¨Ø®Ø´â€ŒÙ‡Ø§ÛŒ Ø¢Ù¾Ù„ÙˆØ¯ Ù†Ø§Ù…Ø¹ØªØ¨Ø± Ø§Ø³Øª.' });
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
        error: 'Ø¨Ø±Ø®ÛŒ Ø¨Ø®Ø´â€ŒÙ‡Ø§ÛŒ Ø¢Ù¾Ù„ÙˆØ¯ Ù‡Ù†ÙˆØ² Ú©Ø§Ù…Ù„ Ù†Ø´Ø¯Ù‡â€ŒØ§Ù†Ø¯.',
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
    logStorageError('[Upload] multipart complete error:', err);
    return res.status(500).json({ error: 'ØªÚ©Ù…ÛŒÙ„ Ø¢Ù¾Ù„ÙˆØ¯ Ù†Ø§Ù…ÙˆÙÙ‚ Ø¨ÙˆØ¯.' });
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
      return res.status(400).json({ error: 'key Ø§Ù„Ø²Ø§Ù…ÛŒ Ø§Ø³Øª.' });
    }
    const trimmedKey = key.trim();

    const upload = await Upload.findOne({ key: trimmedKey, userId: req.userId });
    if (!upload) return res.status(404).json({ error: 'Ø¢Ù¾Ù„ÙˆØ¯ Ù¾ÛŒØ¯Ø§ Ù†Ø´Ø¯.' });

    if (!isStorageConfigured()) {
      return res.status(503).json({ error: 'Ø°Ø®ÛŒØ±Ù‡â€ŒØ³Ø§Ø²ÛŒ ÙØ§ÛŒÙ„ Ù¾ÛŒÚ©Ø±Ø¨Ù†Ø¯ÛŒ Ù†Ø´Ø¯Ù‡ Ø§Ø³Øª.' });
    }

    const head = await headStorageObject(trimmedKey);
    if (!head) {
      return res.status(404).json({ error: 'ÙØ§ÛŒÙ„ Ø¯Ø± Ø°Ø®ÛŒØ±Ù‡â€ŒØ³Ø§Ø²ÛŒ Ù¾ÛŒØ¯Ø§ Ù†Ø´Ø¯.' });
    }
    if (
      upload.fileSize != null
      && head.contentLength != null
      && Number(head.contentLength) !== Number(upload.fileSize)
    ) {
      return res.status(400).json({ error: 'Ø­Ø¬Ù… ÙØ§ÛŒÙ„ Ø¢Ù¾Ù„ÙˆØ¯Ø´Ø¯Ù‡ Ø¨Ø§ Ø¯Ø±Ø®ÙˆØ§Ø³Øª Ù‡Ù…â€ŒØ®ÙˆØ§Ù†ÛŒ Ù†Ø¯Ø§Ø±Ø¯.' });
    }

    upload.status = 'completed';
    upload.completedAt = new Date();
    await upload.save();

    const { url: fileAccessUrl } = await createDownloadUrl({ key: trimmedKey });
    return res.json({ success: true, fileAccessUrl });
  } catch (err) {
    logStorageError('[Upload] complete error:', err);
    return res.status(500).json({ error: 'Ø®Ø·Ø§ÛŒ Ø³Ø±ÙˆØ±' });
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
      return res.status(400).json({ error: 'key Ø§Ù„Ø²Ø§Ù…ÛŒ Ø§Ø³Øª.' });
    }

    const upload = await Upload.findOne({ key: key.trim(), userId: req.userId }).lean();
    if (!upload) return res.status(404).json({ error: 'Ø¢Ù¾Ù„ÙˆØ¯ Ù¾ÛŒØ¯Ø§ Ù†Ø´Ø¯.' });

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
      return res.status(409).json({ error: 'Ø§ÛŒÙ† ÙØ§ÛŒÙ„ Ø¨Ù‡ Ù¾ÛŒØ§Ù…ÛŒ Ù…ØªØµÙ„ Ø´Ø¯Ù‡ Ùˆ Ù‚Ø§Ø¨Ù„ Ø­Ø°Ù Ù†ÛŒØ³Øª.' });
    }
    if (!result.deleted) {
      return res.status(502).json({ error: 'Ø­Ø°Ù ÙØ§ÛŒÙ„ Ù†Ø§Ù…ÙˆÙÙ‚ Ø¨ÙˆØ¯. Ø¨Ø¹Ø¯Ø§Ù‹ Ø¯ÙˆØ¨Ø§Ø±Ù‡ ØªÙ„Ø§Ø´ Ù…ÛŒâ€ŒØ´ÙˆØ¯.' });
    }

    return res.json({ success: true });
  } catch (err) {
    logStorageError('[Upload] abort error:', err);
    return res.status(500).json({ error: 'Ø®Ø·Ø§ÛŒ Ø³Ø±ÙˆØ±' });
  }
});

// ---------------------------------------------------------------------------
// POST /upload/download-url
// body: { fileUrl | key }
// Returns a short-lived signed GET URL after authorization.
// Accepts canonical Tigris URLs, legacy DBByte URLs, legacy S3 URLs and raw keys.
// ---------------------------------------------------------------------------
uploadRouter.post('/download-url', auth, async (req, res) => {
  try {
    const { fileUrl, key: rawKey } = req.body || {};
    let key = typeof rawKey === 'string' ? rawKey.trim() : '';
    let provider = 'tigris';

    if (!key && typeof fileUrl === 'string' && fileUrl.trim()) {
      const location = resolveStorageLocation(fileUrl.trim());
      if (location) {
        key = location.key;
        provider = location.provider;
      }
    }
    if (!key || !isValidStorageKey(key)) {
      return res.status(400).json({ error: 'Ù„ÛŒÙ†Ú© ÛŒØ§ Ú©Ù„ÛŒØ¯ ÙØ§ÛŒÙ„ Ù†Ø§Ù…Ø¹ØªØ¨Ø± Ø§Ø³Øª.' });
    }

    if (!isStorageConfigured()) {
      return res.status(503).json({ error: 'Ø°Ø®ÛŒØ±Ù‡â€ŒØ³Ø§Ø²ÛŒ ÙØ§ÛŒÙ„ Ù¾ÛŒÚ©Ø±Ø¨Ù†Ø¯ÛŒ Ù†Ø´Ø¯Ù‡ Ø§Ø³Øª.' });
    }

    const upload = await Upload.findOne({ key }).lean();
    if (!upload) return res.status(404).json({ error: 'ÙØ§ÛŒÙ„ Ù¾ÛŒØ¯Ø§ Ù†Ø´Ø¯.' });

    const allowed = await canUserAccessUpload(upload, req.userId);
    if (!allowed) {
      return res.status(403).json({ error: 'Ø´Ù…Ø§ Ø¨Ù‡ Ø§ÛŒÙ† ÙØ§ÛŒÙ„ Ø¯Ø³ØªØ±Ø³ÛŒ Ù†Ø¯Ø§Ø±ÛŒØ¯.' });
    }

    let head = null;
    let headError = null;
    try {
      head = await headStorageObject(key, { provider });
    } catch (err) {
      headError = err;
      logStorageError('[Upload] download-url head error:', err);
    }

    if (!head && provider !== 'tigris') {
      try {
        const activeHead = await headStorageObject(key, { provider: 'tigris' });
        if (activeHead) {
          head = activeHead;
          provider = 'tigris';
        }
      } catch (err) {
        if (!headError) headError = err;
        logStorageError('[Upload] download-url active fallback error:', err);
      }
    }

    if (!head) {
      if (headError) {
        return res.status(502).json({ error: 'Ø®Ø·Ø§ Ø¯Ø± Ø¨Ø±Ø±Ø³ÛŒ ÙØ§ÛŒÙ„ Ø¯Ø± Ø°Ø®ÛŒØ±Ù‡â€ŒØ³Ø§Ø²ÛŒ' });
      }
      return res.status(404).json({ error: 'ÙØ§ÛŒÙ„ Ø¯Ø± Ø°Ø®ÛŒØ±Ù‡â€ŒØ³Ø§Ø²ÛŒ Ù¾ÛŒØ¯Ø§ Ù†Ø´Ø¯.' });
    }

    const { url, expiresIn } = await createDownloadUrl({ key, provider });
    return res.json({
      url,
      expiresIn,
      expiresAt: new Date(Date.now() + expiresIn * 1000).toISOString(),
    });
  } catch (err) {
    logStorageError('[Upload] download-url error:', err);
    return res.status(500).json({ error: 'Ø®Ø·Ø§ Ø¯Ø± Ø³Ø§Ø®Øª Ù„ÛŒÙ†Ú© Ø¯Ø§Ù†Ù„ÙˆØ¯' });
  }
});
