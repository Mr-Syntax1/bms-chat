import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { connectDB } from './config/db.js';
import { migrateLegacyRoomMembers } from './utils/migrateRoomMembers.js';
import { corsOptions, corsErrorHandler } from './utils/corsConfig.js';
import { stripMongoOperators } from './middleware/sanitize.js';
import { csrfProtection } from './middleware/csrf.js';
import {
  generalLimiter,
  authLimiter,
  sensitiveLimiter,
  messageLimiter,
  pushLimiter,
  gameActionLimiter,
  uploadLimiter,
  pageLimiter,
} from './middleware/rateLimit.js';
// Routes
import { authRouter } from './routes/auth.js';
import { uploadRouter } from './routes/upload.js';
import { roomsRouter } from './routes/rooms.js';
import { messagesRouter } from './routes/messages.js';
import { notificationsRouter } from './routes/notifications.js';
import { callsRouter } from './routes/calls.js';
import { ablyRouter } from './routes/ably.js';
import { livekitRouter } from './routes/livekit.js';
import { turnCredentialsRouter } from './routes/turnCredentials.js';
import { placementsRouter } from './routes/placements.js';
import { pushRouter } from './routes/push.js';
import { startUploadCleanupScheduler } from './services/fileLifecycle.js';


dotenv.config();

const app = express();

// __dirname for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distPath = path.join(__dirname, '../../frontend/dist');

// Trust the reverse proxy (Vercel/Suga) so secure cookies are set correctly
app.set('trust proxy', 1);

// ---------------------------------------------------------------------------
// CORS
// ---------------------------------------------------------------------------
// لیست origin از env خوانده می‌شود (CORS_ORIGIN با کاما) و localhost همیشه
// مجاز است تا محیط توسعه نشکند. جزئیات در utils/corsConfig.js
// CORS باید قبل از همه‌ی routeها mount شود، وگرنه preflight به
// میدل‌ور احراز هویت می‌رسد و 401 می‌گیرد.
app.use(cors(corsOptions));
app.use(corsErrorHandler);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// حذف کلیدهای MongoDB operator از body قبل از رسیدن به routeها
app.use((req, _res, next) => {
  if (req.body && typeof req.body === 'object') {
    req.body = stripMongoOperators(req.body);
  }
  next();
});

app.use(cookieParser());

// دفاع لایه‌ای CSRF برای درخواست‌های تغییردهنده‌ی حالت
app.use(csrfProtection);

// ---------------------------------------------------------------------------
// Rate limiting
// ---------------------------------------------------------------------------
app.use('/api/', generalLimiter);
app.use('/auth/login', authLimiter);
app.use('/auth/register', authLimiter);
app.use('/auth/change-password', sensitiveLimiter);
app.use('/api/messages/send', messageLimiter);
app.use('/api/push/subscribe', pushLimiter);
app.use('/api/calls/game', gameActionLimiter);
app.use('/api/placements', gameActionLimiter);
app.use('/upload/avatar/presign', uploadLimiter);
app.use('/upload/avatar/complete', uploadLimiter);
app.use('/upload/presign', uploadLimiter);
app.use('/upload/multipart/create', uploadLimiter);
app.use('/upload/multipart/complete', uploadLimiter);
app.use('/upload/abort', uploadLimiter);

app.use('/auth', authRouter);
app.use('/upload', uploadRouter);
app.use('/api/calls', callsRouter);
app.use('/api/rooms', roomsRouter);
app.use('/api/ably', ablyRouter);
app.use('/api/livekit', livekitRouter);
app.use('/api/turn-credentials', turnCredentialsRouter);
app.use('/api/placements', placementsRouter);
app.use('/api/push', pushRouter);
app.use('/api/messages', messagesRouter);
app.use('/api/notifications', notificationsRouter);

// Serve static files from frontend/dist
app.use(express.static(distPath));

// SPA fallback - serve index.html for all non-API routes
app.get('*', pageLimiter, (req, res, next) => {
  if (req.path.startsWith('/auth') || req.path.startsWith('/upload') || req.path.startsWith('/api')) {
    return next();
  }
  res.sendFile(path.join(distPath, 'index.html'));
});

// Final JSON error handler. CORS headers are set earlier by the cors middleware;
// this ensures application errors still return a consistent JSON response.
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err && /not allowed by cors/i.test(err.message || '')) {
    return res.status(403).json({ error: 'Origin not allowed' });
  }
  console.error('[Server] unhandled error:', {
    name: err?.name,
    message: err?.message || String(err),
    method: req.method,
    path: req.originalUrl,
  });
  return res.status(500).json({ error: 'خطای سرور' });
});


async function start() {
  await connectDB();
  try {
    await migrateLegacyRoomMembers();
  } catch (err) {
    console.error('[Migration] Room members migration failed:', err.message);
  }
  try {
    startUploadCleanupScheduler();
  } catch (err) {
    console.error('[Storage] cleanup scheduler failed:', err.message);
  }
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on port ${PORT}`);
  });
}

start();