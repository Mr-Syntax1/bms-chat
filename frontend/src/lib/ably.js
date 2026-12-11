import { createClient } from '@ably/pubsub-device';
import { handleSessionExpired } from './session.js';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000';
const AUTH_ENDPOINT = `${API_BASE}/api/ably/auth`;

const MAX_ABLY_AUTH_FAILS = 3;
let authFailCount = 0;
let ablyShutdown = false;

let authToken = null;
let authContext = {};

export function setAblyAuthToken(token) {
  authToken = token;
  // فقط با ورود/توکن جدید شمارنده و shutdown ریست می‌شوند.
  // پاک‌شدن توکن (logout) نباید شمارنده را صفر کند، وگرنه حلقه‌ی 401
  // دوباره از صفر شروع می‌شود.
  if (token) {
    authFailCount = 0;
    ablyShutdown = false;
  }
}

// بستن قطعی کلاینت Ably. بعد از logout/expiry صدا زده می‌شود تا SDK دیگر
// authCallback و درخواست /api/ably/auth را تکرار نکند.
export function closeAbly() {
  ablyShutdown = true;
  try { ably.close(); } catch { /* ignore */ }
}

// زمینه‌ی درخواست توکن؛ سرور بر اساس آن capability محدود می‌سازد.
export function setAblyAuthContext(patch = {}) {
  authContext = { ...authContext, ...patch };
}

export async function refreshAblyAuth(context = {}) {
  setAblyAuthContext(context);
  try {
    await ably.auth.authorize();
  } catch (err) {
    console.error('❌ [Ably] authorize error:', err?.message || err);
  }
}

export const ably = createClient({
  authCallback: async (tokenParams, callback) => {
    // اگر کلاینت عمداً بسته شده (logout/expiry) هرگز درخواست auth جدید نزن.
    if (ablyShutdown) {
      callback(new Error('Ably client closed'));
      return;
    }

    try {

      const res = await fetch(AUTH_ENDPOINT, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
        body: JSON.stringify(authContext),
      });

      if (!res.ok) {
        const errText = await res.text();
        const err = new Error(`Auth failed: ${res.status} - ${errText}`);
        err.status = res.status;
        throw err;
      }

      const tokenRequest = await res.json();
      authFailCount = 0;
      ablyShutdown = false;

      callback(null, tokenRequest);
    } catch (err) {
      const isAuthError = err?.status === 401 || err?.status === 403;

      if (isAuthError) {
        authFailCount += 1;
        console.error(`❌ [Ably v3] Auth callback error (${authFailCount}/${MAX_ABLY_AUTH_FAILS}):`, err);
      } else {
        // خطای شبکه/شبکه‌ی موقت نباید کاربر را logout کند
        authFailCount = 0;
        console.error('❌ [Ably v3] Auth callback error:', err);
      }

      if (isAuthError && authFailCount >= MAX_ABLY_AUTH_FAILS) {
        console.error('[Ably] Too many auth failures — closing and redirecting to login');
        closeAbly();
        try { handleSessionExpired('ably-auth'); } catch { /* ignore */ }
      }

      callback(err);
    }
  },
  disconnectedRetryTimeout: 3000,
  suspendedRetryTimeout: 10000,
});

// ---------------------------------------------------------------------------
// نام‌گذاری کانال‌ها
// ---------------------------------------------------------------------------
const MAX_CHANNEL_LENGTH = 164;
const CHANNEL_RE = /^[A-Za-z0-9_\-=@,.;:]{1,164}$/;
const SAFE_CHAR_RE = /[A-Za-z0-9_.-]/;
const encoder = new TextEncoder();

export function encodeChannelPart(value) {
  const str = String(value);
  let out = '';
  for (const ch of str) {
    if (SAFE_CHAR_RE.test(ch)) {
      out += ch;
    } else {
      for (const byte of encoder.encode(ch)) {
        out += `=${byte.toString(16).toUpperCase().padStart(2, '0')}`;
      }
    }
  }
  return out;
}

function assertValidChannelName(name) {
  if (name.length > MAX_CHANNEL_LENGTH || !CHANNEL_RE.test(name)) {
    throw new Error(`[Ably] Invalid channel name: "${name}"`);
  }
  return name;
}

function pairChannelName(prefix, a, b) {
  const [x, y] = [String(a), String(b)].sort();
  return assertValidChannelName(`${prefix}${x}-${y}`);
}

export function getRoomChannelName(roomName) {
  if (typeof roomName !== 'string' || !roomName) throw new Error('[Ably] roomName is required');
  if (roomName.startsWith('dm_')) {
    const parts = roomName.slice(3).split('_');
    if (parts.length === 2 && parts[0] && parts[1]) {
      return pairChannelName('private:dm-', parts[0], parts[1]);
    }
    return assertValidChannelName(`private:dm-${roomName.slice(3).replace('_', '-')}`);
  }
  return assertValidChannelName(`presence:room-${encodeChannelPart(roomName)}`);
}

export function getDMChannelName(userId1, userId2) {
  return pairChannelName('private:dm-', userId1, userId2);
}

export function getNotificationChannelName(userId) {
  return assertValidChannelName(`private:notifications-${userId}`);
}

export function getWebRTCChannelName(userId1, userId2) {
  const [x, y] = [String(userId1), String(userId2)].sort();
  return assertValidChannelName(`private:webrtc:${x}:${y}`);
}

// کانال حضور سراسری: همه کاربران آنلاین در آن enter می‌کنند 
export function getPresenceChannelName() {
  return assertValidChannelName('presence:online');
}

// ---------------------------------------------------------------------------
// مدیریت کانال‌ها و رویدادها
// ---------------------------------------------------------------------------
export function getChannel(channelName) {
  return ably.channels.get(channelName);
}

export function subscribeToRoom(roomName) { return getChannel(getRoomChannelName(roomName)); }
export function subscribeToDM(userId1, userId2) { return getChannel(getDMChannelName(userId1, userId2)); }
export function subscribeToNotifications(userId) { return getChannel(getNotificationChannelName(userId)); }
export function subscribeToWebRTC(userId1, userId2) { return getChannel(getWebRTCChannelName(userId1, userId2)); }
export function subscribeToPresence() { return getChannel(getPresenceChannelName()); }

function safeReleaseChannel(channelName) {
  const channel = ably.channels.get(channelName);
  if (!channel) return;

  // اول همه listenerها را پاک کن
  try { channel.unsubscribe(); } catch { /* ignore */ }

  const state = channel.state;

  // اگر کانال در حالت detachable است، detach کن و بعد از اتمام release کن
  if (state === 'attached' || state === 'attaching') {
    channel.detach((err) => {
      if (err) return;
      try { ably.channels.release(channelName); } catch { /* ignore */ }
    });
    return;
  }

  // اگر در حالت detaching است، صبر کن تا detach کامل شود
  if (state === 'detaching') {
    const onDetached = () => {
      channel.off('detached', onDetached);
      try { ably.channels.release(channelName); } catch { /* ignore */ }
    };
    channel.on('detached', onDetached);
    return;
  }

  // در حالت‌های detached / failed / initialized مستقیم release کن
  if (state === 'detached' || state === 'failed' || state === 'initialized') {
    try { ably.channels.release(channelName); } catch { /* ignore */ }
  }
}

export function unsubscribeFromRoom(roomName) { safeReleaseChannel(getRoomChannelName(roomName)); }
export function unsubscribeFromDM(userId1, userId2) { safeReleaseChannel(getDMChannelName(userId1, userId2)); }
export function unsubscribeFromNotifications(userId) { safeReleaseChannel(getNotificationChannelName(userId)); }
export function unsubscribeFromWebRTC(userId1, userId2) { safeReleaseChannel(getWebRTCChannelName(userId1, userId2)); }
export function unsubscribeFromPresence() { safeReleaseChannel(getPresenceChannelName()); }

export function disconnectAbly() {
  ably.close();
}

export function publishEvent(channelName, eventName, data) {
  const channel = getChannel(channelName);
  return channel.publish(eventName, data);
}

// callback پیام کامل (message) را می‌گیرد (سازگار با useWebRTC) 
export function bindEvent(channelName, eventName, callback) {
  const channel = getChannel(channelName);
  channel.subscribe(eventName, callback);
  return callback;
}

export function unbindEvent(channelName, eventName, callback) {
  const channel = getChannel(channelName);
  channel.unsubscribe(eventName, callback);
}

export async function getChannelMembers(channelName) {
  const channel = getChannel(channelName);
  try {
    const members = await channel.presence.get();
    return members.map(m => ({ user_id: m.clientId, user_info: m.data }));
  } catch (err) {
    console.error('[Ably] Failed to get presence members:', err);
    return [];
  }
}

export function isChannelSubscribed(channelName) {
  const channel = getChannel(channelName);
  return channel.state === 'attached' || channel.state === 'attaching';
}

export default ably;