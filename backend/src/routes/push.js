import express from 'express';
import { PushSubscription } from '../models/PushSubscription.js';
import { verifyToken } from '../utils/jwt.js';
import { pushEnabled, sendPushToUser } from '../services/pushService.js';

export const pushRouter = express.Router();

const authMiddleware = (req, res, next) => {
  let token = req.cookies?.token;
  if (!token && req.headers.authorization) {
    const [scheme, ...rest] = req.headers.authorization.split(' ');
    if (scheme.toLowerCase() === 'bearer' && rest.length === 1) token = rest[0];
  }
  if (!token) return res.status(401).json({ error: 'توکن یافت نشد' });
  const decoded = verifyToken(token);
  if (!decoded) return res.status(401).json({ error: 'توکن نامعتبر' });
  req.userId = decoded.id;
  req.username = decoded.username;
  next();
};

pushRouter.use(authMiddleware);

// کلید عمومی VAPID برای subscribe سمت کلاینت (نیازی به لاگین ندارد ولی بی‌خطر است)
pushRouter.get('/public-key', (req, res) => {
  res.json({ success: true, publicKey: process.env.VAPID_PUBLIC_KEY || null });
});

pushRouter.post('/subscribe', async (req, res) => {
  try {
    if (!pushEnabled()) {
      return res.status(503).json({ error: 'Push روی سرور پیکربندی نشده است.' });
    }

    const { subscription } = req.body || {};
    const endpoint = subscription?.endpoint;
    const p256dh = subscription?.keys?.p256dh;
    const auth = subscription?.keys?.auth;

    if (!endpoint || !p256dh || !auth) {
      return res.status(400).json({ error: 'اشتراک نامعتبر است.' });
    }

    const userAgent = req.headers['user-agent']?.slice(0, 255) || null;

    // هر دستگاه endpoint خودش را دارد؛ به‌جای پاک‌کردن همه‌ی اشتراک‌های کاربر،
    // فقط همین endpoint را به‌روزرسانی/ثبت می‌کنیم تا دستگاه‌های دیگر حذف نشوند.
    const existing = await PushSubscription.findOne({ endpoint });
    if (existing) {
      existing.userId = req.userId;
      existing.keys = { p256dh, auth };
      existing.userAgent = userAgent;
      existing.lastUsedAt = new Date();
      await existing.save();
    } else {
      await PushSubscription.create({
        userId: req.userId,
        endpoint,
        keys: { p256dh, auth },
        userAgent,
        lastUsedAt: new Date(),
      });
    }

    res.json({ success: true });
  } catch (err) {
    console.error('[Push] subscribe error:', err);
    res.status(500).json({ error: 'خطای سرور' });
  }
});

pushRouter.post('/unsubscribe', async (req, res) => {
  try {
    const { endpoint } = req.body || {};
    if (!endpoint) return res.status(400).json({ error: 'endpoint الزامی است.' });

    await PushSubscription.deleteOne({ endpoint, userId: req.userId });
    res.json({ success: true });
  } catch (err) {
    console.error('[Push] unsubscribe error:', err);
    res.status(500).json({ error: 'خطای سرور' });
  }
});

pushRouter.get('/status', async (req, res) => {
  try {
    const count = await PushSubscription.countDocuments({ userId: req.userId });
    res.json({ success: true, enabled: pushEnabled(), devices: count });
  } catch (err) {
    console.error('[Push] status error:', err);
    res.status(500).json({ error: 'خطای سرور' });
  }
});

// ارسال یک پوش تستی به همه‌ی دستگاه‌های کاربر جاری. برای عیب‌یابی سطح OS.
pushRouter.post('/test', async (req, res) => {
  try {
    if (!pushEnabled()) {
      return res.status(503).json({
        error: 'VAPID روی سرور پیکربندی نشده است.',
        enabled: false,
      });
    }

    const result = await sendPushToUser(
      req.userId,
      {
        title: 'تست نوتیفیکیشن',
        body: 'اگر این را می‌بینی، پوش در سطح سیستم‌عامل کار می‌کند 🎉',
        url: '/chat',
        tag: 'push-test',
        icon: '/pwa-192x192.png',
      },
      { pruneStale: false } // برای تست، اشتراک‌ها را حذف نکن تا نتیجه دیده شود
    );

    if (result.skipped) {
      return res.status(503).json({ error: 'VAPID پیکربندی نشده است.', ...result });
    }
    if ((result.sent ?? 0) === 0 && (result.failed ?? 0) === 0) {
      return res.status(409).json({ error: 'هیچ اشتراکی برای این کاربر ثبت نشده است.', ...result });
    }

    res.json({ success: true, ...result });
  } catch (err) {
    console.error('[Push] test error:', err);
    res.status(500).json({ error: 'خطای سرور' });
  }
});
