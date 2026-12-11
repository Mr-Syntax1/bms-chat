import express from 'express';
import mongoose from 'mongoose';
import ably from '../config/ably.js';
import { auth } from '../middleware/auth.js';
import { Room } from '../models/Room.js';
import { GroupCall } from '../models/GroupCall.js';
import { findMemberEntry } from '../utils/roomMembers.js';
import { sanitizeRoomName } from '../utils/sanitizeRoomName.js';

export const ablyRouter = express.Router();

// ---------------------------------------------------------------------------
// نام‌گذاری کانال‌ها — باید بایت‌به‌بایت با frontend/src/lib/ably.js یکسان باشد
// ---------------------------------------------------------------------------
const SAFE_CHAR_RE = /[A-Za-z0-9_.-]/;

function encodeChannelPart(value) {
  let out = '';
  for (const ch of String(value)) {
    if (SAFE_CHAR_RE.test(ch)) {
      out += ch;
    } else {
      for (const byte of Buffer.from(ch, 'utf8')) {
        out += `=${byte.toString(16).toUpperCase().padStart(2, '0')}`;
      }
    }
  }
  return out;
}

function pairChannelName(prefix, a, b) {
  const [x, y] = [String(a), String(b)].sort();
  return `${prefix}${x}-${y}`;
}

function getChannelName(roomName) {
  if (roomName.startsWith('dm_')) {
    const parts = roomName.slice(3).split('_');
    if (parts.length === 2 && parts[0] && parts[1]) {
      return pairChannelName('private:dm-', parts[0], parts[1]);
    }
    return `private:dm-${roomName.slice(3).replace('_', '-')}`;
  }
  return `presence:room-${encodeChannelPart(roomName)}`;
}

const ROOM_CAPABILITY = ['subscribe', 'publish', 'presence'];

// ---------------------------------------------------------------------------
// POST /api/ably/auth
// توکن Ably با capability محدود بر اساس عضویت واقعی کاربر.
//
// ورودی اختیاری (برای محدودسازی دقیق‌تر درخواست):
//   roomId       → ObjectId اتاق (اگر غیرعضو باشد 403)
//   roomName     → نام اتاق (برای تازه‌سازی امن بعد از join؛ غیرعضو 403 می‌گیرد)
//   callId       → شناسه تماس گروهی فعال
// ---------------------------------------------------------------------------
ablyRouter.post('/auth', auth, async (req, res) => {
  try {
    const userId = req.userId;
    const { roomId, roomName, callId } = req.body || {};

    const capabilities = {
      // حضور سراسری: همه کاربران احراز هویت‌شده
      'presence:online': ['subscribe', 'publish', 'presence'],
      // کانال اعلان شخصی (سرور با کلید API منتشر می‌کند)
      [`private:notifications-${userId}`]: ['subscribe'],
      // کانال‌های سیگنالینگ تماس ۱:۱ که فقط خودِ کاربر یکی از دو طرف آن است.
      // نام کانال بخش‌بندی‌شده است (private:webrtc:<a>:<b>) تا wildcard معتبر باشد.
      [`private:webrtc:${userId}:*`]: ['subscribe', 'publish'],
      [`private:webrtc:*:${userId}`]: ['subscribe', 'publish'],
    };

    // ۱) تمام اتاق‌هایی که کاربر واقعاً عضو آن‌هاست
    const memberships = await Room.find({ 'members.userId': userId }).select('name').lean();
    for (const room of memberships) {
      const channelName = getChannelName(room.name);
      capabilities[channelName] = [...ROOM_CAPABILITY];

      // کانال‌های بازی کمپ (useGameSync) هم بر اساس همان اتاق ساخته می‌شوند
      const gameRoom = sanitizeRoomName(room.name);
      if (gameRoom) {
        capabilities[`game-state-${gameRoom}`] = ['subscribe', 'publish', 'presence'];
        capabilities[`game-presence-${gameRoom}`] = ['subscribe', 'publish', 'presence'];
      }
    }

    // ۲) اتاق درخواستی با شناسه — اعتبارسنجی سخت
    if (roomId && mongoose.isValidObjectId(String(roomId))) {
      const room = await Room.findById(roomId).select('name members').lean();
      if (!room) return res.status(404).json({ error: 'اتاق پیدا نشد' });
      if (!findMemberEntry(room, userId)) {
        return res.status(403).json({ error: 'عضو این اتاق نیستید' });
      }
      capabilities[getChannelName(room.name)] = [...ROOM_CAPABILITY];
    }

    // ۳) اتاق درخواستی با نام — برای refresh بعد از join
    if (typeof roomName === 'string' && roomName.trim()) {
      const room = await Room.findOne({ name: roomName.trim() }).select('name members').lean();
      if (!room) return res.status(404).json({ error: 'اتاق پیدا نشد' });
      if (!findMemberEntry(room, userId)) {
        return res.status(403).json({ error: 'عضو این اتاق نیستید' });
      }
      capabilities[getChannelName(room.name)] = [...ROOM_CAPABILITY];
    }

    // ۴) کانال تماس گروهی فعال (فقط اگر کاربر عضو اتاق آن باشد)
    if (typeof callId === 'string' && callId.trim()) {
      const call = await GroupCall.findOne({ callId: callId.trim(), active: true }).lean();
      if (call) {
        const room = await Room.findOne({ name: call.roomName }).select('members').lean();
        if (room && findMemberEntry(room, userId)) {
          capabilities[`private:group-webrtc-${call.callId}`] = ['subscribe', 'publish', 'presence'];
        }
      }
    }

    // ۵) کانال‌های سیگنالینگ ۱:۱ به‌صورت wildcard بخش‌بندی‌شده در بالا پوشش داده شدند.

    const tokenParams = {
      clientId: userId,
      capability: JSON.stringify(capabilities),
      ttl: 3600 * 1000,
    };

    const tokenRequest = await ably.auth.createTokenRequest(tokenParams);
    console.log(`[Ably] token for ${userId} (${Object.keys(capabilities).length} channels)`);
    return res.json(tokenRequest);
  } catch (error) {
    console.error('[Ably] Auth error:', error);
    return res.status(500).json({ error: 'خطا در تولید توکن Ably' });
  }
});
