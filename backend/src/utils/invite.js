import crypto from 'node:crypto';

const CODE_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
const CODE_LENGTH = 12;

export const INVITE_EXPIRY_OPTIONS = {
  '24h': 24 * 60 * 60 * 1000,
  '7d': 7 * 24 * 60 * 60 * 1000,
  '30d': 30 * 24 * 60 * 60 * 1000,
  never: 0,
};

/**
 * کد دعوت تصادفی ۱۲ کاراکتری (معادل nanoid(12)) با استفاده از crypto.
 */
export function generateInviteCode() {
  const bytes = crypto.randomBytes(CODE_LENGTH);
  let code = '';
  for (let i = 0; i < CODE_LENGTH; i += 1) {
    code += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  }
  return code;
}

export function hashInviteCode(code) {
  return crypto.createHash('sha256').update(String(code)).digest('hex');
}

/**
 * تبدیل گزینه‌ی انقضا به تاریخ مطلق. مقدار نامعتبر → null (بدون انقضا).
 */
export function resolveInviteExpiry(expiresIn) {
  const ttl = INVITE_EXPIRY_OPTIONS[expiresIn];
  if (!ttl) return null;
  return new Date(Date.now() + ttl);
}

/**
 * آیا کد دعوت این اتاق هنوز قابل استفاده است؟ (خطا یا null)
 */
export function getInviteError(room) {
  if (!room?.inviteCodeHash && !room?.inviteCode) return 'invalid';
  if (room.inviteCodeExpires && new Date(room.inviteCodeExpires).getTime() <= Date.now()) {
    return 'expired';
  }
  if (room.inviteCodeMaxUses > 0 && (room.inviteCodeUses || 0) >= room.inviteCodeMaxUses) {
    return 'max_uses';
  }
  return null;
}
