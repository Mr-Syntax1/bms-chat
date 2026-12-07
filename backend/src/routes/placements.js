import express from 'express';
import { CampPlacement } from '../models/CampPlacement.js';
import { verifyToken } from '../utils/jwt.js';
import { sanitizeRoomName } from '../utils/sanitizeRoomName.js';

// ---------------------------------------------------------------------------
// چیدمان پایدار کمپ (فاز ۴)
//
//   GET    /api/placements/:roomName  → آرایه‌ی آیتم‌های ذخیره‌شده‌ی اتاق
//   PUT    /api/placements/:roomName  → ذخیره‌ی کامل لیست (نیازمند احراز هویت)
//   DELETE /api/placements/:roomName  → بازنشانی چیدمان اتاق
//
// احراز هویت مثل بقیه‌ی مسیرها: کوکی `token` یا `Authorization: Bearer`.
// GET عمومی است تا بازیکنان بدون نیاز به ورود، چیدمان اتاق را ببینند.
// ---------------------------------------------------------------------------
export const placementsRouter = express.Router();

const MAX_ITEMS = 120;
const MAX_ROOM_NAME = 100;

function extractToken(req) {
  let token = req.cookies?.token;
  if (!token && req.headers.authorization) {
    const [scheme, ...rest] = req.headers.authorization.split(' ');
    if (scheme.toLowerCase() === 'bearer' && rest.length === 1) token = rest[0];
  }
  return token;
}

const authMiddleware = (req, res, next) => {
  const token = extractToken(req);
  if (!token) return res.status(401).json({ error: 'توکن یافت نشد' });
  const decoded = verifyToken(token);
  if (!decoded) return res.status(401).json({ error: 'توکن نامعتبر' });
  req.userId = decoded.id;
  next();
};

// اعتبارسنجی آیتم ورودی — هیچ فیلد اضافه‌ای ذخیره نمی‌شود
function sanitizeItems(list) {
  if (!Array.isArray(list)) return [];
  const out = [];
  const seen = new Set();
  for (const raw of list) {
    if (out.length >= MAX_ITEMS) break;
    if (!raw || typeof raw !== 'object') continue;
    const uid = typeof raw.uid === 'string' ? raw.uid.slice(0, 64) : '';
    const id = typeof raw.id === 'string' ? raw.id.slice(0, 64) : '';
    if (!uid || !id || seen.has(uid)) continue;
    const x = Number(raw.x);
    const z = Number(raw.z);
    if (!Number.isFinite(x) || !Number.isFinite(z)) continue;
    if (Math.abs(x) > 500 || Math.abs(z) > 500) continue;
    const rotation = Number.isFinite(Number(raw.rotation)) ? Number(raw.rotation) : 0;
    const scale = Math.min(1.6, Math.max(0.6, Number(raw.scale) || 1));
    seen.add(uid);
    out.push({
      uid,
      id,
      x: Math.round(x * 100) / 100,
      z: Math.round(z * 100) / 100,
      rotation,
      scale,
      ownerId: raw.ownerId != null ? String(raw.ownerId).slice(0, 64) : 'local',
    });
  }
  return out;
}

function roomKeyOf(roomName) {
  if (typeof roomName !== 'string' || !roomName.trim()) return null;
  if (roomName.length > MAX_ROOM_NAME) return null;
  return sanitizeRoomName(roomName);
}

// GET — عمومی
placementsRouter.get('/:roomName', async (req, res) => {
  const key = roomKeyOf(req.params.roomName);
  if (!key) return res.status(400).json({ error: 'نام اتاق نامعتبر' });
  try {
    const doc = await CampPlacement.findOne({ roomKey: key }).lean();
    return res.json({
      roomKey: key,
      items: doc?.items || [],
      version: doc?.version || 1,
      updatedAt: doc?.updatedAt || null,
    });
  } catch (err) {
    console.error('[placements] GET failed:', err.message);
    return res.status(500).json({ error: 'خطا در خواندن چیدمان' });
  }
});

// PUT — ذخیره‌ی کامل (نیازمند احراز هویت)
placementsRouter.put('/:roomName', authMiddleware, async (req, res) => {
  const key = roomKeyOf(req.params.roomName);
  if (!key) return res.status(400).json({ error: 'نام اتاق نامعتبر' });

  const items = sanitizeItems(req.body?.items);
  try {
    const doc = await CampPlacement.findOneAndUpdate(
      { roomKey: key },
      {
        $set: {
          roomKey: key,
          roomName: String(req.params.roomName).slice(0, MAX_ROOM_NAME),
          items,
          updatedBy: req.userId,
        },
        $inc: { version: 1 },
      },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    ).lean();

    return res.json({
      ok: true,
      roomKey: key,
      count: doc?.items?.length || 0,
      version: doc?.version || 1,
    });
  } catch (err) {
    console.error('[placements] PUT failed:', err.message);
    return res.status(500).json({ error: 'خطا در ذخیره‌ی چیدمان' });
  }
});

// DELETE — بازنشانی کامل اتاق
placementsRouter.delete('/:roomName', authMiddleware, async (req, res) => {
  const key = roomKeyOf(req.params.roomName);
  if (!key) return res.status(400).json({ error: 'نام اتاق نامعتبر' });
  try {
    const doc = await CampPlacement.findOneAndUpdate(
      { roomKey: key },
      { $set: { items: [] }, $inc: { version: 1 }, $setOnInsert: { roomKey: key } },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    ).lean();
    return res.json({ ok: true, roomKey: key, count: doc?.items?.length || 0 });
  } catch (err) {
    console.error('[placements] DELETE failed:', err.message);
    return res.status(500).json({ error: 'خطا در حذف چیدمان' });
  }
});
