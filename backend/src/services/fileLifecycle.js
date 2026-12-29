import { Room } from '../models/Room.js';
import { Message } from '../models/Message.js';
import { Upload } from '../models/Upload.js';
import { findMemberEntry } from '../utils/roomMembers.js';
import {
  deleteStorageObject,
  extractStorageKey,
  resolveStorageLocation,
  signFileUrls,
  abortMultipartUpload,
} from './storageService.js';

const PENDING_UPLOAD_TTL_MS = 24 * 60 * 60 * 1000;
const ORPHAN_UPLOAD_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const CLEANUP_BATCH_SIZE = 50;
const CLEANUP_THROTTLE_MS = 60 * 60 * 1000;
const CLEANUP_INTERVAL_MS = 6 * 60 * 60 * 1000;

let lastCleanupAt = 0;

function keyFromUrl(url) {
  if (!url) return null;
  const primaryKey = extractStorageKey(url);
  if (primaryKey) return primaryKey;
  return resolveStorageLocation(url)?.key || null;
}

function keysFromMessage(message) {
  const keys = new Set();
  if (message?.fileKey) keys.add(message.fileKey);
  if (message?.thumbnailKey) keys.add(message.thumbnailKey);
  const fileKey = keyFromUrl(message?.fileUrl);
  if (fileKey) keys.add(fileKey);
  const thumbKey = keyFromUrl(message?.thumbnailUrl);
  if (thumbKey) keys.add(thumbKey);
  return [...keys];
}

export async function canUserAccessUpload(upload, userId) {
  if (!upload || userId == null) return false;
  if (String(upload.userId) === String(userId)) return true;

  let room = null;
  if (upload.roomId) {
    room = await Room.findById(upload.roomId).lean().catch(() => null);
  }
  if (!room && upload.roomName) {
    room = await Room.findOne({ name: upload.roomName }).lean().catch(() => null);
  }
  if (!room) return false;
  return Boolean(findMemberEntry(room, userId));
}

export async function deleteFileByKey(key, { fileUrl = null } = {}) {
  if (!key) return { deleted: false, skipped: true };
  try {
    await deleteStorageObject(key, { fileUrl });
  } catch (err) {
    console.error('[Storage] delete failed:', {
      key,
      name: err?.name,
      message: err?.message,
    });
    return { deleted: false, error: err };
  }
  try {
    await Upload.deleteOne({ key });
  } catch (err) {
    console.warn('[Storage] upload record cleanup failed:', {
      key,
      message: err?.message,
    });
  }
  return { deleted: true };
}

export async function deleteFileIfUnreferenced({
  key,
  fileUrl = null,
  thumbnailUrl = null,
  excludeMessageId = null,
} = {}) {
  if (!key) return { deleted: false, skipped: true };

  const or = [{ fileKey: key }, { thumbnailKey: key }];
  if (fileUrl) or.push({ fileUrl });
  if (thumbnailUrl) or.push({ thumbnailUrl });
  const query = {
    isDeletedForEveryone: { $ne: true },
    $or: or,
  };
  if (excludeMessageId) {
    query._id = { $ne: excludeMessageId };
  }

  const stillReferenced = await Message.exists(query);
  if (stillReferenced) {
    return { deleted: false, skipped: true };
  }
  return deleteFileByKey(key, { fileUrl: fileUrl || thumbnailUrl });
}

export async function deleteFileForMessage(message) {
  const keys = keysFromMessage(message);
  if (!keys.length) return { deleted: false, skipped: true };
  const results = [];
  for (const key of keys) {
    results.push(await deleteFileIfUnreferenced({
      key,
      fileUrl: message?.fileUrl || null,
      thumbnailUrl: message?.thumbnailUrl || null,
      excludeMessageId: message?._id || null,
    }));
  }
  return results[0];
}

export async function deleteFilesForMessages(messages = []) {
  const byKey = new Map();
  for (const message of messages) {
    for (const key of keysFromMessage(message)) {
      if (!byKey.has(key)) {
        byKey.set(key, {
          fileUrl: message.fileUrl || null,
          thumbnailUrl: message.thumbnailUrl || null,
        });
      }
    }
  }
  const results = [];
  for (const [key, urls] of byKey.entries()) {
    results.push(await deleteFileIfUnreferenced({ key, ...urls }));
  }
  return results;
}

export async function addFileAccessUrls(items = [], urlField = 'fileUrl') {
  const signedMap = await signFileUrls(items.map((item) => item?.[urlField]));
  return items.map((item) => {
    const fileUrl = item?.[urlField];
    const signed = fileUrl ? signedMap.get(fileUrl) : null;
    return signed ? { ...item, fileAccessUrl: signed } : item;
  });
}

export async function addFileAccessUrl(item, urlField = 'fileUrl') {
  const [result] = await addFileAccessUrls([item], urlField);
  return result;
}

export async function markUploadCompleted(key) {
  if (!key) return;
  await Upload.updateOne(
    { key, status: 'pending' },
    { $set: { status: 'completed', completedAt: new Date() } },
  ).catch((err) => {
    console.warn('[Storage] mark upload completed failed:', {
      key,
      message: err?.message,
    });
  });
}

export async function cleanupStaleUploads() {
  const now = Date.now();

  const pending = await Upload.find({
    status: 'pending',
    createdAt: { $lt: new Date(now - PENDING_UPLOAD_TTL_MS) },
  })
    .limit(CLEANUP_BATCH_SIZE)
    .lean();

  for (const upload of pending) {
    const referenced = await Message.exists({
      $or: [{ fileKey: upload.key }, { thumbnailKey: upload.key }],
      isDeletedForEveryone: { $ne: true },
    }).catch(() => null);
    if (referenced) {
      await markUploadCompleted(upload.key);
      continue;
    }
    if (upload.multipartUploadId) {
      await abortMultipartUpload({
        key: upload.key,
        uploadId: upload.multipartUploadId,
      }).catch((err) => {
        console.warn('[Storage] abort multipart cleanup failed:', {
          key: upload.key,
          message: err?.message,
        });
      });
    }
    await deleteFileByKey(upload.key);
  }

  const completed = await Upload.find({
    status: 'completed',
    createdAt: { $lt: new Date(now - ORPHAN_UPLOAD_TTL_MS) },
  })
    .limit(CLEANUP_BATCH_SIZE)
    .lean();

  for (const upload of completed) {
    // آواتارهای پردازش‌شده به پیام ارجاع نمی‌شوند و باید باقی بمانند؛
    // چرخه‌ی عمر آن‌ها در سرویس آواتار مدیریت می‌شود.
    if (upload.key.startsWith('avatars/')) continue;
    const referenced = await Message.exists({
      $or: [{ fileKey: upload.key }, { thumbnailKey: upload.key }],
      isDeletedForEveryone: { $ne: true },
    }).catch(() => null);
    if (referenced) continue;
    await deleteFileByKey(upload.key);
  }
}

export function maybeCleanupStaleUploads() {
  const now = Date.now();
  if (now - lastCleanupAt < CLEANUP_THROTTLE_MS) return;
  lastCleanupAt = now;
  cleanupStaleUploads().catch((err) => {
    console.warn('[Storage] cleanup failed:', err?.message || err);
  });
}

export function startUploadCleanupScheduler() {
  maybeCleanupStaleUploads();
  const timer = setInterval(() => {
    lastCleanupAt = 0;
    maybeCleanupStaleUploads();
  }, CLEANUP_INTERVAL_MS);
  timer.unref?.();
  return timer;
}
