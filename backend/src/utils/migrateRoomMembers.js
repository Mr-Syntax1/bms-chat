import { Room } from '../models/Room.js';

/**
 * نسخه‌ی قبلی، `members` را به‌صورت آرایه‌ای از ObjectId ذخیره می‌کرد.
 * نسخه‌ی جدید subdocument با نقش می‌خواهد. این مهاجرت یک‌بار در استارتاپ
 * اجرا می‌شود و داده‌ی قدیمی را بدون از دست رفتن اطلاعات تبدیل می‌کند.
 *
 * از collection خام استفاده می‌کنیم تا Mongoose سندهای قدیمی را قبل از
 * اصلاح، cast نکند و خطا ندهد.
 */
export async function migrateLegacyRoomMembers() {
  const collection = Room.collection;
  const docs = await collection.find({ members: { $exists: true, $ne: [] } }).toArray();

  let migrated = 0;

  for (const doc of docs) {
    const members = Array.isArray(doc.members) ? doc.members : [];
    const needsMigration = members.some(
      (m) => !m || typeof m !== 'object' || !('userId' in m) || m.userId == null
    );
    if (!needsMigration) continue;

    const creatorId = doc.createdBy ? String(doc.createdBy) : null;
    const seen = new Set();
    const baseDate = doc.createdAt || new Date();

    const next = [];
    for (const m of members) {
      const rawId = m && typeof m === 'object' && 'userId' in m ? m.userId : m;
      if (rawId == null) continue;
      const id = String(rawId);
      if (seen.has(id)) continue;
      seen.add(id);

      const isSubdoc = m && typeof m === 'object' && 'userId' in m;
      next.push({
        userId: rawId,
        role: isSubdoc && (m.role === 'admin' || m.role === 'member') ? m.role : 'member',
        joinedAt: (isSubdoc && m.joinedAt) || baseDate,
        ...(isSubdoc && m.invitedBy ? { invitedBy: m.invitedBy } : {}),
      });
    }

    // سازنده‌ی اتاق همیشه باید ادمین باشد
    const creatorEntry = creatorId ? next.find((m) => String(m.userId) === creatorId) : null;
    if (creatorEntry) {
      creatorEntry.role = 'admin';
    } else if (creatorId) {
      next.push({ userId: doc.createdBy, role: 'admin', joinedAt: baseDate });
    }

    await collection.updateOne({ _id: doc._id }, { $set: { members: next } });
    migrated += 1;
  }

  if (migrated > 0) {
    console.log(`[Migration] Normalized members on ${migrated} room(s)`);
  }
}
