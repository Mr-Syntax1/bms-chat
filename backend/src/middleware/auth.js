import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { Room } from '../models/Room.js';
import { Message } from '../models/Message.js';
import { GroupCall } from '../models/GroupCall.js';
import { RevokedToken } from '../models/RevokedToken.js';
import { verifyToken } from '../utils/jwt.js';
import { findMemberEntry } from '../utils/roomMembers.js';

// ---------------------------------------------------------------------------
// لایه ۱: احراز هویت پایه (JWT + وجود کاربر + اعتبار نشست)
// ---------------------------------------------------------------------------

export function extractToken(req) {
  let token = req.cookies?.token;
  if (!token && req.headers.authorization) {
    const [scheme, ...rest] = req.headers.authorization.split(' ');
    if (scheme?.toLowerCase() === 'bearer' && rest.length === 1) token = rest[0];
  }
  return token;
}

async function resolveSession(req) {
  const token = extractToken(req);
  if (!token) return { error: { status: 401, message: 'توکن یافت نشد' } };

  const decoded = verifyToken(token);
  if (!decoded || decoded.id === undefined || decoded.id === null) {
    return { error: { status: 401, message: 'توکن نامعتبر است' } };
  }

  let user;
  let revoked = null;
  try {
    [user, revoked] = await Promise.all([
      User.findById(decoded.id)
        .select('username tokensValidAfter isActive banned')
        .lean(),
      decoded.jti ? RevokedToken.exists({ jti: decoded.jti }) : Promise.resolve(null),
    ]);
  } catch {
    return { error: { status: 401, message: 'توکن نامعتبر است' } };
  }

  if (revoked) {
    return { error: { status: 401, message: 'توکن باطل شده است' } };
  }

  if (!user) return { error: { status: 401, message: 'کاربر یافت نشد' } };

  // این فیلدها فعلاً در مدل نیستند؛ اگر در آینده اضافه شوند همین‌جا اعمال می‌شوند.
  if (user.isActive === false || user.banned === true) {
    return { error: { status: 403, message: 'حساب غیرفعال است' } };
  }

  if (user.tokensValidAfter) {
    const validAfterSec = Math.floor(new Date(user.tokensValidAfter).getTime() / 1000);
    if (validAfterSec > (decoded.iat ?? 0)) {
      return { error: { status: 401, message: 'نشست شما منقضی شده است' } };
    }
  }

  return {
    token,
    userId: String(decoded.id),
    username: user.username || decoded.username,
  };
}

export async function auth(req, res, next) {
  try {
    const session = await resolveSession(req);
    if (session.error) {
      return res.status(session.error.status).json({ error: session.error.message });
    }
    req.userId = session.userId;
    req.username = session.username;
    req.token = session.token;
    // سازگاری با مسیرهایی که از req.user استفاده می‌کنند
    req.user = { id: session.userId, username: session.username };
    return next();
  } catch (err) {
    console.error('[Auth/middleware] error:', err);
    return res.status(500).json({ error: 'خطای سرور' });
  }
}

export async function optionalAuth(req, _res, next) {
  try {
    const session = await resolveSession(req);
    if (session && !session.error) {
      req.userId = session.userId;
      req.username = session.username;
      req.token = session.token;
      req.user = { id: session.userId, username: session.username };
    }
  } catch {
    // احراز هویت اختیاری هرگز درخواست را نمی‌شکند
  }
  return next();
}

// ---------------------------------------------------------------------------
// لایه ۲: عضویت و نقش در اتاق
// ---------------------------------------------------------------------------
const ROLE_RANK = { owner: 3, admin: 2, member: 1 };

function readField(req, field) {
  return String(field)
    .split('.')
    .reduce((acc, key) => (acc == null ? acc : acc[key]), req);
}

export function requireRoomMember({ field = 'body.roomName', minRole = 'member', byId = false } = {}) {
  const minRank = ROLE_RANK[minRole] ?? 1;
  return async (req, res, next) => {
    try {
      const raw = readField(req, field);
      if (raw == null || raw === '') {
        return res.status(400).json({ error: 'اتاق مشخص نشده است.' });
      }

      const value = String(raw);
      const room = byId && mongoose.isValidObjectId(value)
        ? await Room.findById(value)
        : await Room.findOne({ name: value });

      if (!room) return res.status(404).json({ error: 'اتاق پیدا نشد.' });

      const entry = findMemberEntry(room, req.userId);
      if (!entry) return res.status(403).json({ error: 'شما عضو این اتاق نیستید.' });

      const role = entry.role || 'member';
      if ((ROLE_RANK[role] ?? 0) < minRank) {
        return res.status(403).json({ error: 'دسترسی کافی برای این عملیات ندارید.' });
      }

      req.room = room;
      req.membership = entry;
      return next();
    } catch (err) {
      console.error('[Auth/room-guard] error:', err);
      return res.status(500).json({ error: 'خطای سرور' });
    }
  };
}

export const requireRoomAdmin = (options = {}) =>
  requireRoomMember({ ...options, minRole: 'admin' });

// ---------------------------------------------------------------------------
// لایه ۳: مالکیت/دسترسی به پیام
// ---------------------------------------------------------------------------
export async function requireMessageAccess(req, res, next) {
  try {
    const messageId = req.body?.messageId || req.params?.messageId;
    if (!messageId || !mongoose.isValidObjectId(String(messageId))) {
      return res.status(400).json({ error: 'شناسه پیام نامعتبر است.' });
    }

    const message = await Message.findById(messageId);
    if (!message) return res.status(404).json({ error: 'پیام پیدا نشد.' });

    const room = await Room.findOne({ name: message.room });
    if (!room) return res.status(404).json({ error: 'اتاق پیدا نشد.' });

    const entry = findMemberEntry(room, req.userId);
    if (!entry) return res.status(403).json({ error: 'شما عضو این اتاق نیستید.' });

    req.message = message;
    req.room = room;
    req.membership = entry;
    req.isMessageOwner = String(message.senderId || '') === String(req.userId);
    return next();
  } catch (err) {
    console.error('[Auth/message-guard] error:', err);
    return res.status(500).json({ error: 'خطای سرور' });
  }
}

// ---------------------------------------------------------------------------
// لایه ۴: شرکت‌کننده تماس گروهی (مدل GroupCall)
// ---------------------------------------------------------------------------
export async function requireGroupCallParticipant(req, res, next) {
  try {
    const callId = req.body?.callId || req.params?.callId;
    if (!callId) return res.status(400).json({ error: 'شناسه تماس الزامی است.' });

    const call = await GroupCall.findOne({ callId });
    if (!call) return res.status(404).json({ error: 'تماس پیدا نشد.' });

    const room = await Room.findOne({ name: call.roomName });
    if (!room) return res.status(404).json({ error: 'اتاق پیدا نشد.' });

    const entry = findMemberEntry(room, req.userId);
    if (!entry) return res.status(403).json({ error: 'عضو اتاق این تماس نیستید.' });

    const isParticipant = (call.participants || []).some(
      (participant) => String(participant.userId) === String(req.userId),
    );
    if (!isParticipant) {
      return res.status(403).json({ error: 'شرکت‌کننده این تماس نیستید.' });
    }

    req.call = call;
    req.room = room;
    req.membership = entry;
    return next();
  } catch (err) {
    console.error('[Auth/call-guard] error:', err);
    return res.status(500).json({ error: 'خطای سرور' });
  }
}
