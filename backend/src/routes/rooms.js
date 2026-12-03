import express from 'express';
import mongoose from 'mongoose';
import { Room } from '../models/Room.js';
import { User } from '../models/User.js';
import { Message } from '../models/Message.js';
import { verifyToken } from '../utils/jwt.js';
import {
  generateInviteCode,
  hashInviteCode,
  resolveInviteExpiry,
  getInviteError,
} from '../utils/invite.js';
import { getMemberId, memberFilter } from '../utils/roomMembers.js';

export const roomsRouter = express.Router();

const isObjectId = (value) => mongoose.isValidObjectId(String(value));
const isDmName = (name) => typeof name === 'string' && name.startsWith('dm_');

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function extractToken(req) {
  let token = req.cookies?.token;
  if (!token && req.headers.authorization) {
    const [scheme, ...rest] = req.headers.authorization.split(' ');
    if (scheme.toLowerCase() === 'bearer' && rest.length === 1) token = rest[0];
  }
  return token;
}

// میدل‌ور احراز هویت با پشتیبانی از کوکی و هدر Bearer
const authMiddleware = (req, res, next) => {
  const token = extractToken(req);
  if (!token) return res.status(401).json({ error: 'توکن یافت نشد' });

  const decoded = verifyToken(token);
  if (!decoded) return res.status(401).json({ error: 'توکن نامعتبر' });

  req.userId = decoded.id;
  req.username = decoded.username;
  next();
};

// احراز هویت اختیاری (برای صفحه‌ی عمومی دعوت)
const optionalAuth = (req, _res, next) => {
  const token = extractToken(req);
  if (token) {
    const decoded = verifyToken(token);
    if (decoded) {
      req.userId = decoded.id;
      req.username = decoded.username;
    }
  }
  next();
};

function serializeMember(member) {
  const raw = member?.userId != null ? member.userId : member;
  const populated = raw && typeof raw === 'object' && raw._id;
  return {
    userId: getMemberId(member),
    username: populated ? raw.username || 'unknown' : undefined,
    avatarIndex: populated ? raw.avatarIndex ?? 0 : 0,
    role: member?.role || 'member',
    joinedAt: member?.joinedAt,
  };
}

// اتاق‌های DM هم isPrivate هستند؛ این هلپر آن‌ها را از کانال خصوصی جدا می‌کند
function isDmRoomDoc(room) {
  return room.isPrivate === true && isDmName(room.name);
}

async function loadRoomByName(res, roomName) {
  if (!roomName) {
    res.status(400).json({ error: 'نام اتاق الزامی است.' });
    return null;
  }
  const room = await Room.findOne({ name: roomName });
  if (!room) {
    res.status(404).json({ error: 'اتاق پیدا نشد.' });
    return null;
  }
  return room;
}

// ---------------------------------------------------------------------------
// میدل‌ورهای عضویت
// ---------------------------------------------------------------------------
async function checkRoomRole(req, res, roomName, allowedRoles) {
  const room = await loadRoomByName(res, roomName);
  if (!room) return null;

  const role = room.memberRole(req.userId);
  if (!role) {
    res.status(403).json({ error: 'شما عضو این اتاق نیستید.' });
    return null;
  }
  if (allowedRoles && !allowedRoles.includes(role)) {
    res.status(403).json({ error: 'شما دسترسی مدیریت این اتاق را ندارید.' });
    return null;
  }
  return room;
}

const requireRoomAdmin = async (req, res, next) => {
  try {
    const roomName = req.params.name || req.body.roomName;
    const room = await checkRoomRole(req, res, roomName, ['admin']);
    if (!room) return;
    req.room = room;
    next();
  } catch (err) {
    console.error('Room admin check error:', err);
    res.status(500).json({ error: 'خطای سرور' });
  }
};

const requireRoomMember = async (req, res, next) => {
  try {
    const roomName = req.params.name || req.body.roomName;
    const room = await checkRoomRole(req, res, roomName, ['admin', 'member']);
    if (!room) return;
    req.room = room;
    next();
  } catch (err) {
    console.error('Room member check error:', err);
    res.status(500).json({ error: 'خطای سرور' });
  }
};

// محدودیت ۱۰ درخواست در دقیقه برای هر IP روی مسیر پیوستن با کد دعوت
const INVITE_RATE_LIMIT = 10;
const INVITE_WINDOW_MS = 60 * 1000;
const inviteAttempts = new Map();

const rateLimitInvite = (req, res, next) => {
  const key = req.ip || req.socket?.remoteAddress || 'unknown';
  const now = Date.now();
  const entry = inviteAttempts.get(key);

  if (!entry || now - entry.start > INVITE_WINDOW_MS) {
    inviteAttempts.set(key, { start: now, count: 1 });
    return next();
  }

  entry.count += 1;
  if (entry.count > INVITE_RATE_LIMIT) {
    const retryAfter = Math.ceil((INVITE_WINDOW_MS - (now - entry.start)) / 1000);
    res.set('Retry-After', String(retryAfter));
    return res.status(429).json({ error: 'تلاش بیش از حد. لطفاً کمی بعد دوباره امتحان کنید.' });
  }
  return next();
};

// پاکسازی دوره‌ای رکوردهای کهنه تا Map رشد نکند
setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of inviteAttempts) {
    if (now - entry.start > INVITE_WINDOW_MS * 5) inviteAttempts.delete(key);
  }
}, INVITE_WINDOW_MS).unref?.();

// ---------------------------------------------------------------------------
// جستجو (اتاق‌های خصوصی برای غیرعضوها پنهان‌اند)
// ---------------------------------------------------------------------------
roomsRouter.get('/search', authMiddleware, async (req, res) => {
  const query = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  if (!query || query.length < 2) {
    return res.json({ rooms: [], users: [] });
  }

  try {
    const regex = new RegExp(escapeRegex(query), 'i');

    const [rooms, users] = await Promise.all([
      Room.find({
        name: regex,
        $or: [
          { isPrivate: { $ne: true } },
          { isPrivate: true, 'members.userId': req.userId },
        ],
      }).limit(20).lean(),
      User.find({ _id: { $ne: req.userId }, username: regex })
        .select('username avatarIndex')
        .limit(20)
        .lean(),
    ]);

    res.json({
      rooms: rooms
        .filter((r) => !isDmName(r.name))
        .map((r) => ({
          id: r._id.toString(),
          name: r.name,
          createdBy: r.createdBy.toString(),
          isMember: (r.members || []).some((m) => getMemberId(m) === req.userId),
          isPrivate: r.isPrivate,
          isDm: false,
        })),
      users: users.map((u) => ({
        id: u._id.toString(),
        username: u.username,
        avatarIndex: u.avatarIndex ?? null,
        isOnline: false,
      })),
    });
  } catch (err) {
    console.error('Search rooms error:', err);
    res.status(500).json({ error: 'خطا در جستجو' });
  }
});

// ---------------------------------------------------------------------------
// لیست اتاق‌های کاربر
// ---------------------------------------------------------------------------
roomsRouter.get('/list', authMiddleware, async (req, res) => {
  try {
    const rooms = await Room.find(memberFilter(req.userId)).lean();

    const roomsWithInfo = await Promise.all(rooms.map(async (r) => {
      const me = (r.members || []).find((m) => getMemberId(m) === req.userId);
      const result = {
        id: r._id.toString(),
        name: r.name,
        createdBy: r.createdBy.toString(),
        isMember: Boolean(me),
        isPrivate: r.isPrivate,
        isDm: isDmRoomDoc(r),
        role: me?.role || (me ? 'member' : null),
      };
      if (isDmRoomDoc(r)) {
        const other = (r.members || []).find((m) => getMemberId(m) !== req.userId);
        if (other) {
          const otherId = getMemberId(other);
          const otherUser = await User.findById(otherId).select('username avatarIndex').lean();
          result.dmPartnerUsername = otherUser?.username || 'کاربر حذف شده';
          result.dmPartnerId = otherId;
          result.avatarIndex = otherUser?.avatarIndex ?? null;
        }
      }
      return result;
    }));

    res.json({ rooms: roomsWithInfo });
  } catch (err) {
    console.error('List rooms error:', err);
    res.status(500).json({ error: 'خطا در دریافت اتاق‌ها' });
  }
});

// ---------------------------------------------------------------------------
// ساخت اتاق (عمومی یا خصوصی)
// ---------------------------------------------------------------------------
roomsRouter.post('/create', authMiddleware, async (req, res) => {
  try {
    const { name, isPrivate } = req.body;
    const trimmed = name?.trim();
    if (!trimmed || trimmed.length < 2) return res.status(400).json({ error: 'نام اتاق حداقل ۲ کاراکتر است.' });
    if (trimmed.length > 30) return res.status(400).json({ error: 'نام اتاق حداکثر ۳۰ کاراکتر است.' });

    const exists = await Room.findOne({ name: trimmed });
    if (exists) return res.status(400).json({ error: 'این اتاق قبلاً ساخته شده.' });

    const room = await Room.create({
      name: trimmed,
      createdBy: req.userId,
      isPrivate: Boolean(isPrivate),
      members: [{ userId: req.userId, role: 'admin' }],
    });

    res.json({
      success: true,
      room: {
        id: room._id.toString(),
        name: room.name,
        createdBy: room.createdBy.toString(),
        isPrivate: room.isPrivate,
        isDm: false,
        isMember: true,
        role: 'admin',
      },
    });
  } catch (err) {
    console.error('Create room error:', err);
    res.status(500).json({ error: 'خطای سرور' });
  }
});

// ---------------------------------------------------------------------------
// پیوستن صریح به یک اتاق عمومی با نام (دکمه «عضویت در اتاق»)
// ---------------------------------------------------------------------------
roomsRouter.post('/:name/join', authMiddleware, async (req, res) => {
  try {
    const room = await Room.findOne({ name: req.params.name });
    if (!room) return res.status(404).json({ error: 'اتاق پیدا نشد.' });

    if (room.isMember(req.userId)) {
      return res.json({ success: true, alreadyMember: true, message: 'قبلاً عضو هستید' });
    }

    // اتاق خصوصی فقط با دعوت قابل پیوستن است
    if (room.isPrivate) {
      return res.status(403).json({ error: 'برای پیوستن به این کانال خصوصی به دعوت نیاز دارید.' });
    }

    room.members.push({
      userId: req.userId,
      role: 'member',
      joinedAt: new Date(),
      invitedBy: req.userId,
    });
    await room.save();

    res.json({
      success: true,
      alreadyMember: false,
      room: {
        id: room._id.toString(),
        name: room.name,
        createdBy: room.createdBy.toString(),
        isMember: true,
        isPrivate: false,
        isDm: false,
        role: 'member',
      },
    });
  } catch (err) {
    console.error('Join room by name error:', err);
    res.status(500).json({ error: 'خطای سرور' });
  }
});

// ---------------------------------------------------------------------------
// پیوستن/باز کردن اتاق
// ---------------------------------------------------------------------------
roomsRouter.post('/join', authMiddleware, async (req, res) => {
  try {
    const { roomName } = req.body;
    const room = await Room.findOne({ name: roomName });
    if (!room) return res.status(404).json({ error: 'اتاق پیدا نشد.' });

    const isMember = room.isMember(req.userId);

    if (room.isPrivate && !isMember) {
      return res.status(403).json({ error: 'شما عضو این اتاق نیستید.' });
    }

    if (!isMember) {
      room.members.push({ userId: req.userId, role: 'member' });
      await room.save();
    }

    await Message.updateMany(
      { room: roomName, isRead: false },
      { isRead: true }
    ).catch(() => {});

    const history = await Message.find({
      room: roomName,
      isDeletedForEveryone: { $ne: true },
      deletedFor: { $ne: req.userId },
    }).sort({ createdAt: -1 }).limit(100).lean();
    history.reverse();

    const senderIds = [...new Set(history.map(m => m.senderId?.toString()).filter(Boolean))];
    const senders = await User.find({ _id: { $in: senderIds } }).select('avatarIndex').lean();
    const avatarIndexMap = Object.fromEntries(senders.map(u => [u._id.toString(), u.avatarIndex ?? null]));

    const replyIds = [...new Set(history.map(m => m.replyTo).filter(Boolean))];
    const replyDocs = replyIds.length
      ? await Message.find({ _id: { $in: replyIds } }).select('text sender type fileName').lean()
      : [];
    const replyMap = Object.fromEntries(replyDocs.map(m => [m._id.toString(), m]));

    const formattedHistory = history.map((m) => ({
      id: m._id.toString(),
      text: m.text,
      sender: m.sender,
      senderId: m.senderId?.toString(),
      type: m.type,
      fileUrl: m.fileUrl,
      fileName: m.fileName,
      fileType: m.fileType,
      fileSize: m.fileSize,
      createdAt: m.createdAt,
      time: new Date(m.createdAt).toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }),
      readBy: m.readBy || [],
      avatarIndex: m.senderId ? avatarIndexMap[m.senderId.toString()] ?? null : null,
      replyTo: m.replyTo || null,
      replyPreview: m.replyTo && replyMap[m.replyTo]
        ? {
          id: replyMap[m.replyTo]._id.toString(),
          text: replyMap[m.replyTo].text,
          sender: replyMap[m.replyTo].sender,
          type: replyMap[m.replyTo].type,
          fileName: replyMap[m.replyTo].fileName,
        }
        : null,
      reactions: (m.reactions || []).map((r) => ({
        emoji: r.emoji,
        userIds: (r.userIds || []).map((id) => id.toString()),
      })),
    }));

    const formattedRoom = {
      id: room._id.toString(),
      name: room.name,
      createdBy: room.createdBy.toString(),
      isMember: true,
      isPrivate: room.isPrivate,
      isDm: isDmRoomDoc(room),
      role: room.memberRole(req.userId),
    };

    res.json({ success: true, room: formattedRoom, history: formattedHistory });
  } catch (err) {
    console.error('Join room error:', err);
    res.status(500).json({ error: 'خطای سرور' });
  }
});

// ---------------------------------------------------------------------------
// خروج از اتاق
// ---------------------------------------------------------------------------
roomsRouter.post('/leave', authMiddleware, async (req, res) => {
  try {
    const { roomName } = req.body;
    if (!roomName) return res.status(400).json({ error: 'اتاقی انتخاب نشده است.' });

    const room = await Room.findOne({ name: roomName });
    if (!room) return res.status(404).json({ error: 'اتاق پیدا نشد.' });

    if (!room.isMember(req.userId)) return res.status(403).json({ error: 'شما عضو این اتاق نیستید.' });

    room.members = room.members.filter((m) => getMemberId(m) !== req.userId);
    await room.save();

    res.json({ success: true });
  } catch (err) {
    console.error('Leave room error:', err);
    res.status(500).json({ error: 'خطای سرور' });
  }
});

// ---------------------------------------------------------------------------
// حذف اتاق
// ---------------------------------------------------------------------------
roomsRouter.post('/delete', authMiddleware, async (req, res) => {
  try {
    const { roomName } = req.body;
    const room = await Room.findOne({ name: roomName });
    if (!room) return res.status(404).json({ error: 'اتاق پیدا نشد.' });
    if (room.createdBy.toString() !== req.userId) {
      return res.status(403).json({ error: 'فقط سازنده می‌تواند اتاق را حذف کند.' });
    }

    await Message.deleteMany({ room: roomName });
    await Room.deleteOne({ name: roomName });
    res.json({ success: true });
  } catch (err) {
    console.error('Delete room error:', err);
    res.status(500).json({ error: 'خطای سرور' });
  }
});

// ---------------------------------------------------------------------------
// اطلاعات اتاق
// خصوصی: جزئیات + اعضا فقط برای عضوها
// عمومی: فقط جزئیات (بدون لیست اعضا)
// ---------------------------------------------------------------------------
async function handleRoomInfo(req, res) {
  try {
    const roomName = req.params?.name || req.query.roomName;
    const room = await Room.findOne({ name: roomName })
      .populate('createdBy', 'username')
      .populate('members.userId', 'username avatarIndex')
      .lean();
    if (!room) return res.status(404).json({ error: 'اتاق پیدا نشد.' });

    const role = (() => {
      const id = String(req.userId);
      const entry = (room.members || []).find((m) => getMemberId(m) === id);
      return entry ? entry.role || 'member' : null;
    })();    const isMember = Boolean(role);
    const isPrivate = Boolean(room.isPrivate);

    const payload = {
      id: room._id.toString(),
      name: room.name,
      description: room.description || '',
      createdBy: room.createdBy?._id?.toString() || String(room.createdBy),
      createdByUsername: room.createdBy?.username || null,
      createdAt: room.createdAt || null,
      memberCount: (room.members || []).length,
      isPrivate,
      isMember,
      role,
    };

    // لیست اعضا فقط برای اتاق خصوصی و فقط برای اعضای آن
    if (isPrivate && isMember) {
      payload.members = (room.members || []).map((m) => {
        const raw = m.userId != null ? m.userId : m;
        const populated = raw && typeof raw === 'object' && raw._id;
        return {
          id: getMemberId(m),
          username: populated ? raw.username || 'unknown' : undefined,
          avatarIndex: populated ? raw.avatarIndex ?? 0 : 0,
          role: m.role || 'member',
          joinedAt: m.joinedAt,
        };
      });
    }

    // لینک دعوت: برای اعضای اتاق عمومی همه، و برای اتاق خصوصی فقط ادمین
    if (isMember) {
      const canSeeCode = !isPrivate || role === 'admin';
      payload.invite = {
        code: canSeeCode ? room.inviteCode || null : null,
        expiresAt: room.inviteCodeExpires || null,
        maxUses: room.inviteCodeMaxUses || 0,
        uses: room.inviteCodeUses || 0,
      };
    }

    res.json({ success: true, room: payload });
  } catch (err) {
    console.error('Get room info error:', err);
    res.status(500).json({ error: 'خطای سرور' });
  }
}

roomsRouter.get('/info', authMiddleware, handleRoomInfo);
roomsRouter.get('/:name/info', authMiddleware, handleRoomInfo);

// ویرایش توضیحات اتاق — فقط ادمین
roomsRouter.put('/:name/description', authMiddleware, requireRoomAdmin, async (req, res) => {
  try {
    const { description } = req.body || {};
    if (typeof description !== 'string' || description.trim().length > 200) {
      return res.status(400).json({ error: 'توضیحات نامعتبر است' });
    }
    const room = req.room;
    room.description = description.trim();
    await room.save();
    res.json({ success: true, description: room.description });
  } catch (err) {
    console.error('Update description error:', err);
    res.status(500).json({ error: 'خطای سرور' });
  }
});

// ---------------------------------------------------------------------------
// مدیریت دعوت — فقط ادمین اتاق
// ---------------------------------------------------------------------------

// ساخت/تولید مجدد لینک دعوت
roomsRouter.post('/:name/invite-link', authMiddleware, requireRoomAdmin, async (req, res) => {
  try {
    const { expiresIn = '7d', maxUses = 0 } = req.body || {};
    const inviteCode = generateInviteCode();
    const room = req.room;

    room.inviteCode = inviteCode;
    room.inviteCodeHash = hashInviteCode(inviteCode);
    room.inviteCodeExpires = resolveInviteExpiry(expiresIn);
    room.inviteCodeMaxUses = Number.isFinite(Number(maxUses)) && Number(maxUses) > 0
      ? Math.min(Number(maxUses), 1000)
      : 0;
    room.inviteCodeUses = 0;

    await room.save();

    res.json({
      success: true,
      inviteCode,
      url: `/invite/${inviteCode}`,
      expiresAt: room.inviteCodeExpires,
      maxUses: room.inviteCodeMaxUses,
      uses: room.inviteCodeUses,
    });
  } catch (err) {
    console.error('Create invite link error:', err);
    res.status(500).json({ error: 'خطای سرور' });
  }
});

// وضعیت فعلی لینک دعوت — برای همه اعضا (ادمین و عضو)
roomsRouter.get('/:name/invite-info', authMiddleware, requireRoomMember, async (req, res) => {
  try {
    const room = req.room;
    const code = room.inviteCode || null;
    res.json({
      success: true,
      inviteCode: code,
      inviteUrl: code ? `/invite/${code}` : null,
      expiresAt: room.inviteCodeExpires || null,
      maxUses: room.inviteCodeMaxUses || 0,
      currentUses: room.inviteCodeUses || 0,
    });
  } catch (err) {
    console.error('Invite info error:', err);
    res.status(500).json({ error: 'خطای سرور' });
  }
});

// غیرفعال کردن لینک دعوت
roomsRouter.post('/:name/revoke-invite', authMiddleware, requireRoomAdmin, async (req, res) => {
  try {
    const room = req.room;
    room.inviteCode = undefined;
    room.inviteCodeHash = undefined;
    room.inviteCodeExpires = undefined;
    room.inviteCodeMaxUses = 0;
    room.inviteCodeUses = 0;
    await room.save();
    res.json({ success: true });
  } catch (err) {
    console.error('Revoke invite error:', err);
    res.status(500).json({ error: 'خطای سرور' });
  }
});

// لیست اعضای اتاق — فقط اعضا
roomsRouter.get('/:name/members', authMiddleware, requireRoomMember, async (req, res) => {
  try {
    const room = await Room.findById(req.room._id)
      .populate('members.userId', 'username avatarIndex')
      .lean();

    const serialized = (room.members || []).map(serializeMember);

    // سندهای قدیمی populate نمی‌شوند؛ نام کاربری را دستی پر می‌کنیم
    const missing = serialized.filter((m) => !m.username && m.userId);
    if (missing.length) {
      const users = await User.find({ _id: { $in: missing.map((m) => m.userId) } })
        .select('username avatarIndex')
        .lean();
      const byId = Object.fromEntries(users.map((u) => [u._id.toString(), u]));
      for (const m of missing) {
        const u = byId[m.userId];
        if (u) {
          m.username = u.username;
          m.avatarIndex = u.avatarIndex ?? null;
        }
      }
    }

    res.json({
      success: true,
      count: serialized.length,
      members: serialized,
      invite: {
        // کد خام فقط برای ادمین برگردانده می‌شود تا لینک پس از رفرش هم قابل نمایش باشد
        code: req.room.memberRole?.(req.userId) === 'admin' ? room.inviteCode || null : null,
        expiresAt: room.inviteCodeExpires || null,
        maxUses: room.inviteCodeMaxUses || 0,
        uses: room.inviteCodeUses || 0,
      },
    });
  } catch (err) {
    console.error('List members error:', err);
    res.status(500).json({ error: 'خطای سرور' });
  }
});

// افزودن مستقیم کاربر با نام کاربری — فقط ادمین
roomsRouter.post('/:name/invite-user', authMiddleware, requireRoomAdmin, async (req, res) => {
  try {
    const { username } = req.body || {};
    const trimmed = typeof username === 'string' ? username.trim() : '';
    if (!trimmed) return res.status(400).json({ error: 'نام کاربری الزامی است.' });

    const user = await User.findOne({ username: trimmed }).select('username avatarIndex').lean();
    if (!user) return res.status(404).json({ error: 'کاربری با این نام پیدا نشد.' });

    const room = req.room;
    if (room.isMember(user._id)) {
      return res.status(409).json({ error: 'این کاربر از قبل عضو اتاق است.' });
    }

    room.members.push({ userId: user._id, role: 'member', invitedBy: req.userId });
    await room.save();

    res.json({
      success: true,
      member: {
        userId: user._id.toString(),
        username: user.username,
        avatarIndex: user.avatarIndex ?? null,
        role: 'member',
      },
    });
  } catch (err) {
    console.error('Invite user error:', err);
    res.status(500).json({ error: 'خطای سرور' });
  }
});

// حذف یک عضو — فقط ادمین اتاق خصوصی
roomsRouter.post('/:name/remove-member', authMiddleware, requireRoomAdmin, async (req, res) => {
  try {
    const { userId } = req.body || {};
    if (!userId || !isObjectId(userId)) {
      return res.status(400).json({ error: 'کاربر نامعتبر است.' });
    }
    const room = req.room;
    if (!room.isPrivate) {
      return res.status(400).json({ error: 'حذف عضو فقط در اتاق‌های خصوصی ممکن است.' });
    }
    if (String(userId) === String(room.createdBy)) {
      return res.status(400).json({ error: 'سازنده اتاق را نمی‌توان حذف کرد.' });
    }
    if (!room.isMember(userId)) {
      return res.status(404).json({ error: 'این کاربر عضو اتاق نیست.' });
    }

    room.members = room.members.filter((m) => getMemberId(m) !== String(userId));
    await room.save();

    res.json({ success: true });
  } catch (err) {
    console.error('Remove member error:', err);
    res.status(500).json({ error: 'خطای سرور' });
  }
});

// ---------------------------------------------------------------------------
// عمومی — اطلاعات لینک دعوت (بدون نیاز به ورود)
// ---------------------------------------------------------------------------
roomsRouter.get('/invite/:code/info', optionalAuth, async (req, res) => {
  try {
    const { code } = req.params;
    if (!code || typeof code !== 'string') {
      return res.status(400).json({ error: 'لینک دعوت نامعتبر است.' });
    }

    const room = await Room.findOne({ inviteCodeHash: hashInviteCode(code) })
      .populate('createdBy', 'username')
      .lean();

    if (!room) return res.status(404).json({ error: 'invalid' });

    const inviteError = getInviteError(room);
    const isMember = Boolean(
      req.userId && (room.members || []).some((m) => getMemberId(m) === String(req.userId))
    );

    if (inviteError && inviteError !== 'max_uses') {
      return res.status(410).json({ error: inviteError });
    }
    if (inviteError === 'max_uses') {
      return res.status(410).json({
        error: 'max_uses',
        room: {
          name: room.name,
          memberCount: (room.members || []).length,
          inviterUsername: room.createdBy?.username || null,
        },
        isMember,
      });
    }

    // شناسه‌ی سازنده‌ی لینک برای «Invited by» استفاده می‌شود
    const inviter = await User.findById(room.createdBy?._id || room.createdBy)
      .select('username')
      .lean();

    res.json({
      success: true,
      room: {
        name: room.name,
        memberCount: (room.members || []).length,
        inviterUsername: inviter?.username || room.createdBy?.username || null,
      },
      isMember,
      isAuthenticated: Boolean(req.userId),
    });
  } catch (err) {
    console.error('Invite info error:', err);
    res.status(500).json({ error: 'خطای سرور' });
  }
});

// ---------------------------------------------------------------------------
// عمومی — پیوستن با کد دعوت
// ---------------------------------------------------------------------------
roomsRouter.post('/join/:inviteCode', authMiddleware, rateLimitInvite, async (req, res) => {
  try {
    const { inviteCode } = req.params;
    if (!inviteCode || typeof inviteCode !== 'string') {
      return res.status(400).json({ error: 'invalid' });
    }

    const room = await Room.findOne({ inviteCodeHash: hashInviteCode(inviteCode) });
    if (!room) return res.status(404).json({ error: 'invalid' });

    const isMember = room.isMember(req.userId);
    if (isMember) {
      return res.json({
        success: true,
        alreadyMember: true,
        room: { name: room.name, id: room._id.toString() },
      });
    }

    const inviteError = getInviteError(room);
    if (inviteError) return res.status(410).json({ error: inviteError });

    room.members.push({ userId: req.userId, role: 'member', invitedBy: room.createdBy });
    room.inviteCodeUses = (room.inviteCodeUses || 0) + 1;
    await room.save();

    res.json({
      success: true,
      alreadyMember: false,
      room: { name: room.name, id: room._id.toString() },
    });
  } catch (err) {
    console.error('Join by invite error:', err);
    res.status(500).json({ error: 'خطای سرور' });
  }
});

// ---------------------------------------------------------------------------
// باز کردن چت خصوصی (DM)
// ---------------------------------------------------------------------------
roomsRouter.post('/open-dm', authMiddleware, async (req, res) => {
  try {
    const { targetUserId } = req.body;
    if (!targetUserId) return res.status(400).json({ error: 'کاربر پیدا نشد.' });

    if (!isObjectId(targetUserId)) {
      return res.status(400).json({ error: 'کاربر پیدا نشد.' });
    }
    const dbUser = await User.findById(targetUserId).select('username avatarIndex').lean();
    if (!dbUser) return res.status(404).json({ error: 'کاربر پیدا نشد.' });
    const targetDbId = dbUser._id.toString();
    const targetUsername = dbUser.username;
    const targetAvatarIndex = dbUser.avatarIndex ?? null;

    if (targetDbId === req.userId) {
      return res.status(400).json({ error: 'نمی‌توانید با خودتان چت کنید.' });
    }

    const ids = [req.userId, targetDbId].sort();
    const dmRoomName = `dm_${ids[0]}_${ids[1]}`;

    let room = await Room.findOne({ name: dmRoomName });
    if (!room) {
      room = await Room.create({
        name: dmRoomName,
        createdBy: req.userId,
        members: [
          { userId: req.userId, role: 'admin' },
          { userId: targetDbId, role: 'member' },
        ],
        isPrivate: true,
      });
    } else {
      let changed = false;
      for (const id of [req.userId, targetDbId]) {
        if (!room.isMember(id)) {
          room.members.push({ userId: id, role: 'member' });
          changed = true;
        }
      }
      if (changed) await room.save();
    }

    const history = await Message.find({
      room: dmRoomName,
      isDeletedForEveryone: { $ne: true },
      deletedFor: { $ne: req.userId },
    })
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();
    history.reverse();

    const senderIds = [...new Set(history.map(m => m.senderId?.toString()).filter(Boolean))];
    const senders = await User.find({ _id: { $in: senderIds } }).select('avatarIndex').lean();
    const avatarIndexMap = Object.fromEntries(senders.map(u => [u._id.toString(), u.avatarIndex ?? null]));

    const replyIds = [...new Set(history.map(m => m.replyTo).filter(Boolean))];
    const replyDocs = replyIds.length
      ? await Message.find({ _id: { $in: replyIds } }).select('text sender type fileName').lean()
      : [];
    const replyMap = Object.fromEntries(replyDocs.map(m => [m._id.toString(), m]));

    const formattedHistory = history.map((m) => ({
      id: m._id.toString(),
      text: m.text,
      sender: m.sender,
      senderId: m.senderId?.toString(),
      type: m.type,
      fileUrl: m.fileUrl,
      fileName: m.fileName,
      fileType: m.fileType,
      fileSize: m.fileSize,
      createdAt: m.createdAt,
      time: new Date(m.createdAt).toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }),
      readBy: m.readBy || [],
      avatarIndex: m.senderId ? avatarIndexMap[m.senderId.toString()] ?? null : null,
      replyTo: m.replyTo || null,
      replyPreview: m.replyTo && replyMap[m.replyTo]
        ? {
          id: replyMap[m.replyTo]._id.toString(),
          text: replyMap[m.replyTo].text,
          sender: replyMap[m.replyTo].sender,
          type: replyMap[m.replyTo].type,
          fileName: replyMap[m.replyTo].fileName,
        }
        : null,
      reactions: (m.reactions || []).map((r) => ({
        emoji: r.emoji,
        userIds: (r.userIds || []).map((id) => id.toString()),
      })),
    }));

    const formattedRoom = {
      id: room._id.toString(),
      name: room.name,
      createdBy: room.createdBy.toString(),
      isMember: true,
      isPrivate: room.isPrivate,
      isDm: true,
      dmPartnerId: targetDbId,
      dmPartnerUsername: targetUsername,
      avatarIndex: targetAvatarIndex,
    };

    res.json({
      success: true,
      room: formattedRoom,
      history: formattedHistory,
      targetUser: { id: targetDbId, username: targetUsername, avatarIndex: targetAvatarIndex, isOnline: false },
    });
  } catch (err) {
    console.error('Open DM error:', err);
    res.status(500).json({ error: 'خطای سرور' });
  }
});
