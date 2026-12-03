/**
 * اعضای اتاق در نسخه‌ی قدیمی به‌صورت آرایه‌ای از ObjectId ذخیره می‌شدند و در
 * نسخه‌ی جدید به subdocument با نقش تبدیل شده‌اند. این هلپرها هر دو شکل را
 * می‌پذیرند تا داده‌های موجود بدون مهاجرت از کار نیفتند.
 */

export function getMemberId(member) {
  if (member == null) return null;
  const raw = member.userId != null ? member.userId : member;
  if (raw == null) return null;
  // شکل populate‌شده: userId یک آبجکت کاربر با _id است
  if (typeof raw === 'object' && raw._id != null) return String(raw._id);
  return String(raw);
}

export function getMemberRole(member, userId) {
  const id = getMemberId(member);
  if (id !== String(userId)) return null;
  return member?.role || 'member';
}

export function isRoomMemberDoc(room, userId) {
  const id = String(userId);
  return (room?.members || []).some((m) => getMemberId(m) === id);
}

export function findMemberEntry(room, userId) {
  const id = String(userId);
  return (room?.members || []).find((m) => getMemberId(m) === id) || null;
}

/**
 * شرط Mongo برای پیدا کردن اتاق‌هایی که کاربر در آن‌ها عضو است.
 *
 * فقط از مسیر subdocument استفاده می‌کنیم: کوئری روی `{ members: <string> }`
 * باعث می‌شود Mongoose تلاش کند رشته را به subdocument کست کند و خطا بدهد.
 * سندهای قدیمی (ObjectId خام) در استارتاپ توسط migrateRoomMembers نرمال می‌شوند.
 */
export function memberFilter(userId) {
  return { 'members.userId': String(userId) };
}
