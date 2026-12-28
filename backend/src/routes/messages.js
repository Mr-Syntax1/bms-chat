import express from 'express';
import { Message } from '../models/Message.js';
import { Room } from '../models/Room.js';
import { Notification } from '../models/Notification.js';
import { User } from '../models/User.js';
import ably from '../config/ably.js';
import { notifyPushNewMessage, pushEnabled } from '../services/pushService.js';
import { avatarFieldsForUser, avatarUrlForIndex, resolveAvatarIndex } from '../utils/avatarUrl.js';
import { getMessagePage } from '../utils/messageHistory.js';
import { auth, requireMessageAccess, requireRoomAdmin, requireRoomMember } from '../middleware/auth.js';
import { sanitizeStringFields } from '../middleware/sanitize.js';
import { isValidFileUrl } from '../services/uploadValidator.js';
import {
  addFileAccessUrl,
  deleteFileForMessage,
  markUploadCompleted,
} from '../services/fileLifecycle.js';

export const messagesRouter = express.Router();

messagesRouter.use(auth);

// صفحه‌بندی تاریخچه‌ی پیام‌ها (کرسر ObjectId، پیش‌فرض ۳۰ پیام)
messagesRouter.get(
  '/history',
  sanitizeStringFields(['room']),
  requireRoomMember({ field: 'query.room' }),
  async (req, res) => {
    try {
      const roomName = req.query.room;
      const before = typeof req.query.before === 'string' ? req.query.before : null;
      const page = await getMessagePage({
        roomName,
        userId: req.userId,
        before,
        limit: req.query.limit,
      });
      return res.json({ success: true, ...page });
    } catch (err) {
      console.error('Message history error:', err);
      return res.status(500).json({ error: 'خطای سرور' });
    }
  },
);

// Channel naming helpers matching frontend/src/lib/ably.js exactly
const MAX_CHANNEL_LENGTH = 164;
const CHANNEL_RE = /^[A-Za-z0-9_\-=@,.;:]{1,164}$/;
const SAFE_CHAR_RE = /[A-Za-z0-9_.-]/;
const encoder = new TextEncoder();

function encodeChannelPart(value) {
  const str = String(value);
  let out = '';
  for (const ch of str) {
    if (SAFE_CHAR_RE.test(ch)) {
      out += ch;
    } else {
      for (const byte of encoder.encode(ch)) {
        out += `=${byte.toString(16).toUpperCase().padStart(2, '0')}`;
      }
    }
  }
  return out;
}

function assertValidChannelName(name) {
  if (name.length > MAX_CHANNEL_LENGTH || !CHANNEL_RE.test(name)) {
    throw new Error(`[Ably] Invalid channel name: "${name}"`);
  }
  return name;
}

function pairChannelName(prefix, a, b) {
  const [x, y] = [String(a), String(b)].sort();
  return assertValidChannelName(`${prefix}${x}-${y}`);
}

function getChannelName(roomName) {
  if (roomName.startsWith('dm_')) {
    const parts = roomName.slice(3).split('_');
    if (parts.length === 2 && parts[0] && parts[1]) {
      return pairChannelName('private:dm-', parts[0], parts[1]);
    }
    return assertValidChannelName(`private:dm-${roomName.slice(3).replace('_', '-')}`);
  }
  return assertValidChannelName(`presence:room-${encodeChannelPart(roomName)}`);
}

// ... (بخش‌های GET /history و اعتبارسنجی‌ها دقیقاً مانند قبل باقی می‌مانند) ...
// برای خلاصه شدن، فقط بخش‌هایی که ably.trigger داشتند را تغییر می‌دهیم. 
// فرض بر این است که کد اعتبارسنجی و ساخت message (saved) مانند فایل اصلی شماست.

messagesRouter.post('/send', sanitizeStringFields(['room']), async (req, res) => {
  try {
    const { room, text, type, fileUrl, fileName, fileType, fileSize, replyTo, thumbnailUrl, videoDuration } = req.body;
    if (!room) return res.status(400).json({ error: 'نام اتاق الزامی است.' });

    const safeText = typeof text === 'string' ? text.trim() : '';
    const safeFileUrl = typeof fileUrl === 'string' && fileUrl.trim() ? fileUrl.trim() : null;
    const safeThumbnailUrl = typeof thumbnailUrl === 'string' && thumbnailUrl.trim() ? thumbnailUrl.trim() : null;
    const safeFileName = typeof fileName === 'string' ? fileName.trim() : null;
    const safeFileType = typeof fileType === 'string' ? fileType.trim() : null;
    const safeFileSize = typeof fileSize === 'number' && fileSize > 0 ? fileSize : null;
    const numericDuration = Number(videoDuration);
    const safeVideoDuration = Number.isFinite(numericDuration) && numericDuration > 0 && numericDuration < 24 * 60 * 60
      ? Math.round(numericDuration * 1000) / 1000
      : null;
    const isFileMessage = type === 'file' && safeFileUrl;

    if (!safeText && !isFileMessage) return res.status(400).json({ error: 'پیام خالی است.' });
    if (safeText.length > 500) return res.status(400).json({ error: 'پیام طولانی است.' });

    const safeReplyTo = typeof replyTo === 'string' && replyTo.trim() ? replyTo.trim() : null;
    const [roomDoc, sender] = await Promise.all([
      Room.findOne({ name: room }),
      User.findById(req.userId)
        .select('avatarIndex avatarKey avatarThumbKey avatarUpdatedAt')
        .lean(),
    ]);

    if (!roomDoc) return res.status(404).json({ error: 'اتاق پیدا نشد.' });

    if (roomDoc.isPrivate) {
      if (!roomDoc.isMember(req.userId)) return res.status(403).json({ error: 'شما عضو این اتاق نیستید.' });
    } else if (!roomDoc.isMember(req.userId)) {
      roomDoc.members.push({ userId: req.userId, role: 'member' });
      await roomDoc.save();
    }

    // فایل فقط باید از presign همین سرور، برای همین کاربر و همین اتاق باشد
    let validatedFile = null;
    if (safeFileUrl) {
      const check = await isValidFileUrl({ fileUrl: safeFileUrl, userId: req.userId, room: roomDoc });
      if (!check.valid) {
        return res.status(400).json({ error: check.error });
      }
      validatedFile = check;
    }

    let validatedThumbnail = null;
    if (safeThumbnailUrl) {
      const check = await isValidFileUrl({ fileUrl: safeThumbnailUrl, userId: req.userId, room: roomDoc });
      if (!check.valid || !String(check.mimeType || '').startsWith('image/')) {
        return res.status(400).json({ error: 'تصویر پیش‌نمایش ویدیو معتبر نیست.' });
      }
      validatedThumbnail = check;
    }

    const finalFileUrl = validatedFile?.publicUrl ?? null;
    const finalFileName = validatedFile?.fileName ?? safeFileName;
    const finalFileType = validatedFile?.mimeType ?? safeFileType;
    const finalFileSize = validatedFile?.fileSize ?? safeFileSize;
    const finalFileKey = validatedFile?.key ?? null;
    const finalThumbnailUrl = validatedThumbnail?.publicUrl ?? null;
    const finalThumbnailKey = validatedThumbnail?.key ?? null;

    let replied = null;
    if (safeReplyTo) {
      replied = await Message.findById(safeReplyTo).select('text sender type fileName room').lean();
      if (!replied || String(replied.room) !== String(room)) {
        return res.status(400).json({ error: 'پیام پاسخ معتبر نیست.' });
      }
    }

    const saved = await Message.create({
      text: safeText, sender: req.username, senderId: req.userId,
      type: isFileMessage ? 'file' : 'message', fileUrl: finalFileUrl,
      fileKey: finalFileKey,
      fileName: finalFileName, fileType: finalFileType, fileSize: finalFileSize, room,
      thumbnailUrl: finalThumbnailUrl,
      thumbnailKey: finalThumbnailKey,
      videoDuration: safeVideoDuration,
      replyTo: replied ? safeReplyTo : null,
    });

    if (finalFileKey) {
      await markUploadCompleted(finalFileKey);
    }
    if (finalThumbnailKey) {
      await markUploadCompleted(finalThumbnailKey);
    }

    const replyPreview = replied ? {
      id: replied._id.toString(),
      text: replied.text,
      sender: replied.sender,
      type: replied.type,
      fileName: replied.fileName,
    } : null;

    const baseMessage = await addFileAccessUrl({
      id: saved._id.toString(), text: saved.text, sender: saved.sender,
      senderId: saved.senderId.toString(), type: saved.type, fileUrl: saved.fileUrl,
      fileName: saved.fileName, fileType: saved.fileType, fileSize: saved.fileSize,
      thumbnailUrl: saved.thumbnailUrl || null,
      videoDuration: saved.videoDuration ?? null,
      room, createdAt: saved.createdAt.toISOString(),
      time: new Date(saved.createdAt).toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }),
      readBy: [],
      avatarIndex: sender?.avatarIndex ?? null,
      ...avatarFieldsForUser(sender || { _id: req.userId }),
      replyTo: saved.replyTo || null,
      replyPreview,
      reactions: [],
    });
    const message = baseMessage.thumbnailUrl
      ? await addFileAccessUrl(baseMessage, 'thumbnailUrl')
      : baseMessage;

    const channelName = getChannelName(room);
    await ably.channels.get(channelName).publish('new-message', message);

    const isDm = room.startsWith('dm_');
    const chatType = isDm ? 'dm' : 'group';
    const senderAvatarIndex = resolveAvatarIndex(sender?.avatarIndex, req.username);
    const senderAvatar = avatarUrlForIndex(senderAvatarIndex);
    const preview = safeText.slice(0, 120) || finalFileName || 'فایل';
    const recipients = roomDoc.members
      .map((member) => member?.userId ?? member)
      .filter((memberId) => String(memberId) !== req.userId);

    if (pushEnabled()) {
      for (const memberId of recipients) {
        notifyPushNewMessage({
          userId: memberId,
          senderName: req.username,
          body: preview,
          roomName: room,
          senderId: req.userId,
          isDm,
          chatType,
          senderAvatar,
        }).catch((pushErr) => {
          console.warn('[Push] notify failed:', pushErr?.message || pushErr);
        });
      }
    }

    await Promise.all(recipients.map(async (memberId) => {
      try {
        const notification = await Notification.create({
          userId: memberId, senderId: req.userId, senderName: req.username,
          roomName: room, messagePreview: preview, isRead: false,
        });

        const notificationChannel = `private:notifications-${memberId.toString()}`;
        await ably.channels.get(notificationChannel).publish('new-notification', {
          id: notification._id.toString(), senderId: req.userId, senderName: req.username,
          roomName: room, messagePreview: preview,
          avatarIndex: senderAvatarIndex,
          createdAt: notification.createdAt,
        });
      } catch (notificationErr) {
        console.warn('[Notification] delivery failed:', notificationErr?.message || notificationErr);
      }
    }));

    res.json({ success: true, message });
  } catch (err) {
    console.error('Send message error:', err);
    res.status(500).json({ error: 'خطای سرور' });
  }
});

messagesRouter.post('/edit', requireMessageAccess, async (req, res) => {
  try {
    const { messageId, newText } = req.body;
    const message = await Message.findById(messageId);
    if (!message) return res.status(404).json({ error: 'پیام پیدا نشد.' });
    if (message.senderId?.toString() !== req.userId) return res.status(403).json({ error: 'شما فقط می‌توانید پیام‌های خود را ویرایش کنید.' });

    const safeText = typeof newText === 'string' ? newText.trim() : '';
    if (!safeText) return res.status(400).json({ error: 'متن پیام خالی است.' });
    if (safeText.length > 500) return res.status(400).json({ error: 'متن پیام بیش از حد طولانی است.' });

    message.text = safeText;
    await message.save();

    const baseEdited = await addFileAccessUrl({
      id: message._id.toString(), text: message.text, sender: message.sender,
      senderId: message.senderId.toString(), type: message.type, fileUrl: message.fileUrl,
      fileName: message.fileName, fileType: message.fileType, fileSize: message.fileSize,
      thumbnailUrl: message.thumbnailUrl || null,
      videoDuration: message.videoDuration ?? null,
      room: message.room, createdAt: message.createdAt.toISOString(),
      time: new Date(message.createdAt).toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }),
      readBy: message.readBy || [],
    });
    const editedMessage = baseEdited.thumbnailUrl
      ? await addFileAccessUrl(baseEdited, 'thumbnailUrl')
      : baseEdited;

    const channelName = getChannelName(message.room);
    await ably.channels.get(channelName).publish('message-edited', editedMessage);

    res.json({ success: true, message: editedMessage });
  } catch (err) {
    console.error('Edit message error:', err);
    res.status(500).json({ error: 'خطای سرور' });
  }
});

messagesRouter.post('/delete', requireMessageAccess, async (req, res) => {
  try {
    const { messageId, deleteForEveryone } = req.body;
    const message = await Message.findById(messageId);
    if (!message) return res.status(404).json({ error: 'پیام پیدا نشد.' });
    const isSender = message.senderId?.toString() === req.userId;

    if (deleteForEveryone) {
      if (!isSender) return res.status(403).json({ error: 'فقط فرستنده می‌تواند پیام را برای همه حذف کند.' });
      message.isDeletedForEveryone = true;
      message.deletedAt = new Date();
      await message.save();

      await deleteFileForMessage(message);

      const channelName = getChannelName(message.room);
      await ably.channels.get(channelName).publish('message-deleted', { messageId, deleteForEveryone: true });
    } else {
      if (!message.deletedFor.some((id) => id.toString() === req.userId)) {
        message.deletedFor.push(req.userId);
        await message.save();
      }
    }
    res.json({ success: true });
  } catch (err) {
    console.error('Delete message error:', err);
    res.status(500).json({ error: 'خطای سرور' });
  }
});

messagesRouter.post('/react', requireMessageAccess, async (req, res) => {
  try {
    const { messageId, emoji } = req.body;
    if (!messageId || !emoji) return res.status(400).json({ error: 'اطلاعات ناقص است.' });
    if (typeof emoji !== 'string' || emoji.length > 8) {
      return res.status(400).json({ error: 'ایموجی نامعتبر است.' });
    }

    const message = await Message.findById(messageId);
    if (!message) return res.status(404).json({ error: 'پیام پیدا نشد.' });

    const userId = req.userId;
    const existing = message.reactions.find((r) => r.emoji === emoji);
    if (existing) {
      const has = existing.userIds.some((id) => id.toString() === userId);
      if (has) existing.userIds = existing.userIds.filter((id) => id.toString() !== userId);
      else existing.userIds.push(userId);
      if (existing.userIds.length === 0) {
        message.reactions = message.reactions.filter((r) => r.emoji !== emoji);
      }
    } else {
      message.reactions.push({ emoji, userIds: [userId] });
    }

    await message.save();

    const reactions = message.reactions.map((r) => ({
      emoji: r.emoji,
      userIds: r.userIds.map((id) => id.toString()),
    }));

    const channelName = getChannelName(message.room);
    await ably.channels.get(channelName).publish('message-reaction', {
      messageId: messageId,
      reactions,
    });

    res.json({ success: true, reactions });
  } catch (err) {
    console.error('React message error:', err);
    res.status(500).json({ error: 'خطای سرور' });
  }
});

messagesRouter.post('/system', sanitizeStringFields(['room']), requireRoomAdmin({ field: 'body.room' }), async (req, res) => {  try {
    const { room, text } = req.body;
    if (!room || !text) return res.status(400).json({ error: 'اطلاعات ناقص است.' });

    const channelName = getChannelName(room);
    await ably.channels.get(channelName).publish('system-message', {
      text, room,
      time: new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }),
    });

    res.json({ success: true });
  } catch (err) {
    console.error('System message error:', err);
    res.status(500).json({ error: 'خطای سرور' });
  }
});

async function markRoomMessagesRead(roomName, userId, messageIds = []) {
  // فیلتر کردن messageIds نامعتبر
  const validIds = Array.isArray(messageIds)
    ? messageIds.filter((id) => typeof id === 'string' && id.length > 0)
    : [];

  const updateQuery = {
    room: roomName,
    senderId: { $ne: userId }, // پیام‌های خود کاربر را علامت نزن
    readBy: { $ne: userId },
  };

  // اگر لیست معتبر وجود دارد، فقط آن‌ها؛ وگرنه همه پیام‌های خوانده‌نشده‌ی اتاق
  if (validIds.length > 0) {
    updateQuery._id = { $in: validIds };
  }

  const updateResult = await Message.updateMany(
    updateQuery,
    { $addToSet: { readBy: userId } }
  );

  // ارسال رویداد به Ably تا فرستنده تیک دوم را ببیند
  if (updateResult.modifiedCount > 0) {
    try {
      const channelName = getChannelName(roomName);
      await ably.channels.get(channelName).publish('messages-read', {
        userId,
        roomName,
        all: validIds.length === 0,
        messageIds: validIds,
      });
    } catch (ablyErr) {
      console.warn('[Ably] publish messages-read failed:', ablyErr.message);
    }
  }

  return updateResult.modifiedCount;
}

messagesRouter.post('/mark-read', sanitizeStringFields(['roomName']), requireRoomMember({ field: 'body.roomName' }), async (req, res) => {
  try {
    const { roomName, messageIds } = req.body;
    const userId = req.userId;

    if (!roomName) {
      return res.status(400).json({ error: 'نام اتاق الزامی است' });
    }

    const marked = await markRoomMessagesRead(roomName, userId, messageIds);
    console.log(`✅ [Backend] mark-read | room: ${roomName} | modified: ${marked}`);

    res.json({ success: true, count: marked });
  } catch (err) {
    console.error('❌ [Backend] /mark-read ERROR:', err);
    res.status(500).json({ error: err.message || 'خطای داخلی سرور' });
  }
});

// علامت‌زدن همه‌ی پیام‌های خوانده‌نشده‌ی یک اتاق به‌عنوان خوانده‌شده
messagesRouter.post('/:roomId/read', requireRoomMember({ field: 'params.roomId' }), async (req, res) => {
  try {
    const roomName = req.params.roomId;
    const userId = req.userId;

    if (!roomName) {
      return res.status(400).json({ error: 'نام اتاق الزامی است' });
    }

    const roomDoc = await Room.findOne({ name: roomName });
    if (!roomDoc) return res.status(404).json({ error: 'اتاق پیدا نشد.' });
    if (!roomDoc.isMember(userId)) {
      return res.status(403).json({ error: 'شما عضو این اتاق نیستید.' });
    }

    const marked = await markRoomMessagesRead(roomName, userId, []);
    res.json({ success: true, marked });
  } catch (err) {
    console.error('❌ [Backend] /:roomId/read ERROR:', err);
    res.status(500).json({ error: err.message || 'خطای داخلی سرور' });
  }
});