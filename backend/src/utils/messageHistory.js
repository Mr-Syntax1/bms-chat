import mongoose from 'mongoose';
import { Message } from '../models/Message.js';
import { User } from '../models/User.js';
import { addFileAccessUrls } from '../services/fileLifecycle.js';
import { avatarFieldsForUser } from './avatarUrl.js';

export const MESSAGE_PAGE_SIZE = 30;
export const MAX_MESSAGE_PAGE_SIZE = 50;

export async function serializeMessageDocs(history = [], roomName) {
  if (!history.length) return [];

  const senderIds = [...new Set(history.map((m) => m.senderId?.toString()).filter(Boolean))];
  const senders = senderIds.length
    ? await User.find({ _id: { $in: senderIds } })
      .select('avatarIndex avatarKey avatarThumbKey avatarUpdatedAt')
      .lean()
    : [];
  const senderMap = Object.fromEntries(senders.map((u) => [u._id.toString(), u]));

  const replyIds = [...new Set(history.map((m) => m.replyTo).filter(Boolean))];
  const replyDocs = replyIds.length
    ? await Message.find({ _id: { $in: replyIds }, room: roomName })
      .select('text sender type fileName')
      .lean()
    : [];
  const replyMap = Object.fromEntries(replyDocs.map((m) => [m._id.toString(), m]));

  const formattedHistory = history.map((m) => {
    const senderInfo = m.senderId ? senderMap[m.senderId.toString()] : null;
    const avatarFields = avatarFieldsForUser(senderInfo);
    const reply = m.replyTo && replyMap[m.replyTo] ? replyMap[m.replyTo] : null;
    return {
      id: m._id.toString(),
      text: m.text,
      sender: m.sender,
      senderId: m.senderId?.toString(),
      type: m.type,
      fileUrl: m.fileUrl,
      fileName: m.fileName,
      fileType: m.fileType,
      fileSize: m.fileSize,
      thumbnailUrl: m.thumbnailUrl || null,
      videoDuration: m.videoDuration ?? null,
      createdAt: m.createdAt,
      time: new Date(m.createdAt).toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }),
      readBy: m.readBy || [],
      avatarIndex: senderInfo?.avatarIndex ?? null,
      avatarUrl: avatarFields.avatarUrl,
      avatarThumbUrl: avatarFields.avatarThumbUrl,
      replyTo: m.replyTo || null,
      replyPreview: reply
        ? {
          id: reply._id.toString(),
          text: reply.text,
          sender: reply.sender,
          type: reply.type,
          fileName: reply.fileName,
        }
        : null,
      reactions: (m.reactions || []).map((r) => ({
        emoji: r.emoji,
        userIds: (r.userIds || []).map((id) => id.toString()),
      })),
    };
  });

  const withFileUrls = await addFileAccessUrls(formattedHistory, 'fileUrl');
  return addFileAccessUrls(withFileUrls, 'thumbnailUrl');
}

/**
 * صفحه‌ی پیام‌های پیش از یک کرسر (ObjectId) را برمی‌گرداند.
 * مرتب‌سازی بر اساس _id نزولی است چون ObjectId ترتیب زمانی یکنواخت و
 * tie-breaker قطعی دارد؛ سپس صفحه به ترتیب صعودی برای نمایش برگردانده می‌شود.
 */
export async function getMessagePage({
  roomName,
  userId,
  before = null,
  limit = MESSAGE_PAGE_SIZE,
}) {
  const parsedLimit = Number(limit);
  const safeLimit = Number.isFinite(parsedLimit) && parsedLimit > 0
    ? Math.min(Math.floor(parsedLimit), MAX_MESSAGE_PAGE_SIZE)
    : MESSAGE_PAGE_SIZE;

  const query = {
    room: roomName,
    isDeletedForEveryone: { $ne: true },
    deletedFor: { $ne: userId },
  };

  if (before && mongoose.isValidObjectId(String(before))) {
    query._id = { $lt: new mongoose.Types.ObjectId(String(before)) };
  }

  const docs = await Message.find(query)
    .sort({ _id: -1 })
    .limit(safeLimit + 1)
    .lean();

  const hasMore = docs.length > safeLimit;
  const pageDocs = hasMore ? docs.slice(0, safeLimit) : docs;
  pageDocs.reverse();

  const history = await serializeMessageDocs(pageDocs, roomName);
  const nextCursor = hasMore && pageDocs.length
    ? pageDocs[0]._id.toString()
    : null;

  return { history, hasMore, nextCursor };
}
