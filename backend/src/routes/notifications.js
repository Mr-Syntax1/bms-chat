import express from 'express';
import { Notification } from '../models/Notification.js';
import { auth } from '../middleware/auth.js';
import { sanitizeStringFields } from '../middleware/sanitize.js';

export const notificationsRouter = express.Router();

notificationsRouter.use(auth);

notificationsRouter.get('/', sanitizeStringFields(['roomName']), async (req, res) => {
  try {
    const { roomName } = req.query;

    const filter = { userId: req.userId, isRead: false };
    if (roomName) filter.roomName = roomName;

    const notifications = await Notification.find(filter)
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();

    const formatted = notifications.map((n) => ({
      id: n._id.toString(),
      senderId: n.senderId?.toString(),
      senderName: n.senderName,
      roomName: n.roomName,
      messagePreview: n.messagePreview,
      isRead: n.isRead,
      createdAt: n.createdAt,
    }));

    res.json({ success: true, notifications: formatted, count: formatted.length });
  } catch (err) {
    console.error('Get notifications error:', err);
    res.status(500).json({ error: 'خطای سرور' });
  }
});

notificationsRouter.post('/mark-read', sanitizeStringFields(['roomName']), async (req, res) => {
  try {
    const { roomName } = req.body;

    const filter = { userId: req.userId, isRead: false };
    if (roomName) filter.roomName = roomName;

    await Notification.updateMany(filter, { isRead: true });
    const result = await Notification.find({ userId: req.userId, isRead: false }).lean();

    res.json({ success: true, count: result.length });
  } catch (err) {
    console.error('Mark notifications read error:', err);
    res.status(500).json({ error: 'خطای سرور' });
  }
});