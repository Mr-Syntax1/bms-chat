import { Room } from '../models/Room.js';
import { Message } from '../models/Message.js';
import { Upload } from '../models/Upload.js';
import { findMemberEntry } from '../utils/roomMembers.js';
import {
  deleteStorageObject,
  extractStorageKey,
  resolveStorageLocation,
  signFileUrls,
} from './storageService.js';

const PENDING_UPLOAD_TTL_MS = 24 * 60 * 60 * 1000;
const ORPHAN_UPLOAD_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const CLEANUP_BATCH_SIZE = 50;
const CLEANUP_THROTTLE_MS = 60 * 60 * 1000;
const CLEANUP_INTERVAL_MS = 6 * 60 * 60 * 1000;

let lastCleanupAt = 0;

function keyFromMessage(message) {
  if (message?.fileKey) return message.fileKey;
  if (message?.fileUrl) {
    const primaryKey = extractStorageKey(message.fileUrl);
    if (primaryKey) return primaryKey;
    return resolveStorageLocation(message.fileUrl)?.key || null;
  }
  return null;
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
  excludeMessageId = null,
} = {}) {
  if (!key) return { deleted: false, skipped: true };

  const or = [{ fileKey: key }];
  if (fileUrl) or.push({ fileUrl });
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
  return deleteFileByKey(key, { fileUrl });
}

export async function deleteFileForMessage(message) {
  const key = keyFromMessage(message);
  if (!key) return { deleted: false, skipped: true };
  return deleteFileIfUnreferenced({
    key,
    fileUrl: message?.fileUrl || null,
    excludeMessageId: message?._id || null,
  });
}

export async function deleteFilesForMessages(messages = []) {
  const byKey = new Map();
  for (const message of messages) {
    const key = keyFromMessage(message);
    if (!key) continue;
    if (!byKey.has(key)) byKey.set(key, message.fileUrl || null);
  }
  const results = [];
  for (const [key, fileUrl] of byKey.entries()) {
    results.push(await deleteFileIfUnreferenced({ key, fileUrl }));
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
      fileKey: upload.key,
      isDeletedForEveryone: { $ne: true },
    }).catch(() => null);
    if (referenced) {
      await markUploadCompleted(upload.key);
      continue;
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
      fileKey: upload.key,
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
