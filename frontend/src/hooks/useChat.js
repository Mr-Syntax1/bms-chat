import { useEffect, useState, useCallback, useRef } from 'react';
import { sileo } from 'sileo';
import {
  ably,
  subscribeToRoom,
  unsubscribeFromRoom,
  getRoomChannelName,
  publishEvent,
  subscribeToNotifications,
  unsubscribeFromNotifications,
  getNotificationChannelName,
  isChannelSubscribed,
  setAblyAuthToken,
  setAblyAuthContext,
  refreshAblyAuth,
  closeAbly,
  subscribeToPresence,
  unsubscribeFromPresence,
  getChannel,
} from '../lib/ably';
import useNotificationStore from '../stores/notificationStore';
import { saveAuthToken, clearAuthToken } from '../lib/authToken';
import { handleSessionExpired, isSessionExpired, markSessionActive } from '../lib/session';
import {
  CACHED_MESSAGE_LIMIT,
  getCachedRoomMessages,
  saveRoomMessages,
} from '../lib/chatCache';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000';

const REQUEST_TIMEOUT = 15000;
const MAX_MESSAGES = 500;
const TYPING_SEND_INTERVAL = 1500;
const TYPING_STOP_DELAY = 2000;
const PRESENCE_SYNC_INTERVAL = 30000;

// ---------------------------------------------------------------------------
// لایه‌ی API
// ---------------------------------------------------------------------------
let authToken = null;
let unauthorizedHandler = null;
let chatNavigator = null;

export function setChatNavigator(fn) {
  chatNavigator = fn;
}

export function setApiToken(token) {
  authToken = token || null;
  setAblyAuthToken(token || null);
  if (token) markSessionActive();
}

export function getApiToken() {
  return authToken;
}

export function setUnauthorizedHandler(fn) {
  unauthorizedHandler = fn;
}

function isNetworkError(err) {
  if (!err) return false;
  if (err.name === 'AbortError') return false;
  if (err instanceof TypeError || err.name === 'TypeError') return true;
  const msg = typeof err.message === 'string' ? err.message : '';
  return (
    msg.includes('Failed to fetch') ||
    msg.includes('NetworkError') ||
    msg.includes('ERR_NETWORK') ||
    msg.includes('ERR_PROXY_CONNECTION_FAILED')
  );
}

function redirectToOffline() {
  if (typeof window === 'undefined') return;
  if (window.location.pathname === '/offline') return;
  const from = `${window.location.pathname}${window.location.search}`;
  if (chatNavigator) {
    chatNavigator(`/offline?from=${encodeURIComponent(from)}`, { replace: true });
    return;
  }
  // اگر NavigationBridge هنوز mount نشده، مستقیم با location برو
  window.location.href = `/offline?from=${encodeURIComponent(from)}`;
}

export async function apiRequest(endpoint, options = {}) {
  if (isSessionExpired()) {
    const expiredErr = new Error('نشست شما منقضی شده است');
    expiredErr.status = 401;
    expiredErr.sessionExpired = true;
    throw expiredErr;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT);

  // اگر endpoint خودش absolute باشد (http/https/آغاز با //)، مستقیم استفاده می‌شود؛
  // در غیر این صورت به API_BASE می‌چسبد. این‌طور فراخوانی‌ها به پروکسی وابسته نیستند.
  const isAbsolute = /^(?:[a-z][a-z\d+\-.]*:)?\/\//i.test(endpoint);
  const url = isAbsolute ? endpoint : `${API_BASE}${endpoint}`;

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        ...options.headers,
      },
    });

    const data = await response.json().catch(() => ({}));

    if (response.status === 429) {
      const retryAfter = Number(data.retryAfter)
        || Number(response.headers.get('retry-after'))
        || 60;
      const retryAfterMinutes = Number(data.retryAfterMinutes)
        || Math.max(1, Math.ceil(retryAfter / 60));
      const waitHint = retryAfterMinutes > 1
        ? `لطفاً ${retryAfterMinutes} دقیقه دیگر تلاش کنید.`
        : `لطفاً ${retryAfter} ثانیه دیگر تلاش کنید.`;
      sileo.error({
        title: 'کمی صبر کنید',
        description: data.message || `تعداد درخواست‌ها زیاد است. ${waitHint}`,
      });
      const err = new Error(data.error || 'تعداد درخواست‌ها بیش از حد است');
      err.status = 429;
      err.retryAfter = retryAfter;
      err.retryAfterMinutes = retryAfterMinutes;
      err.data = data;
      throw err;
    }

    if (!response.ok) {
      if (response.status === 401) {
        setApiToken(null);
        clearAuthToken();
        closeAbly();
        if (unauthorizedHandler) unauthorizedHandler();
        handleSessionExpired('401');
        const err = new Error(data.error || 'نشست شما منقضی شده است');
        err.status = 401;
        err.data = data;
        err.sessionExpired = true;
        throw err;
      }
      const err = new Error(data.error || 'Request failed');
      err.status = response.status;
      err.data = data;
      throw err;
    }

    // اگر سرور توکن تازه برگرداند (تغییر نام کاربری/رمز)، نسخه‌ی iOS را هم به‌روز کن
    if (data?.token) saveAuthToken(data.token);

    return data;
  } catch (err) {
    if (err.name === 'AbortError') throw new Error('زمان درخواست به پایان رسید', err);
    if (isNetworkError(err)) {
      redirectToOffline();
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------
export function useChat() {
  const [messages, setMessages] = useState([]);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [typingUsers, setTypingUsers] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [currentRoom, setCurrentRoom] = useState(null);
  const [error, setError] = useState(null);
  const [connected, setConnected] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);
  const [dmPartnerName, setDmPartnerName] = useState(null);
  // شناسه‌ی کاربر جاری به‌صورت state تا effectها بعد از پر شدن ref دوباره اجرا شوند
  const [sessionUserId, setSessionUserId] = useState(null);
  // وضعیت صفحه‌بندی تاریخچه‌ی پیام‌ها
  const [hasMore, setHasMore] = useState(false);
  const [nextCursor, setNextCursor] = useState(null);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [olderError, setOlderError] = useState(null);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [unreadInfo, setUnreadInfo] = useState(null);
  const paginationRef = useRef({
    room: null,
    hasMore: false,
    nextCursor: null,
    loading: false,
  });
  const showingCacheRef = useRef(false);
  const serverHistorySeqRef = useRef(null);
  const cacheSaveTimerRef = useRef(null);

  const currentRoomRef = useRef(null);
  const currentUserRef = useRef(null);
  const roomHandlersRef = useRef({});
  const notificationHandlersRef = useRef(null);
  const typingMapRef = useRef(new Map());
  const typingTimeoutRef = useRef(null);
  const lastTypingSentRef = useRef(0);
  const switchSeqRef = useRef(0);
  const connectSeqRef = useRef(0);
  const wasConnectedRef = useRef(false);
  const resyncRef = useRef(null);
  const disconnectRef = useRef(null);
  const closeTimerRef = useRef(null);
  const switchRoomRef = useRef(null);

  // کمک‌کننده: آیا اتصال Ably سالم است؟
  const isAblyConnected = () =>
    ably?.connection?.state === 'connected' || ably?.connection?.state === 'connected';

  const markMessagesAsRead = useCallback(async (roomName, messageIds = []) => {
    const userSettings = currentUserRef.current?.settings;
    if (userSettings?.readReceipts === false) return;

    try {
      await apiRequest('/api/messages/mark-read', {
        method: 'POST',
        body: JSON.stringify({ roomName, messageIds }),
      });
    } catch (err) {
      console.error('[Chat] Mark read error:', err);
    }
  }, []);

  // علامت‌زدن کل پیام‌های یک اتاق به‌عنوان خوانده‌شده (برای «خواندن همه» در پنل اعلان)
  const markRoomAsRead = useCallback(async (roomName) => {
    const userSettings = currentUserRef.current?.settings;
    if (userSettings?.readReceipts === false) return;
    if (!roomName) return;

    try {
      await apiRequest(`/api/messages/${encodeURIComponent(roomName)}/read`, {
        method: 'POST',
        body: JSON.stringify({}),
      });
    } catch (err) {
      // اتاق حذف‌شده یا عضویت نداشته باشد؛ برای اعلان‌های قدیمی طبیعی است.
      if (err?.status !== 403 && err?.status !== 404) {
        console.error('[Chat] Mark room read error:', err);
      }
    }
  }, []);

  // -------------------------------------------------------------------------
  // وضعیت اتصال Ably
  // -------------------------------------------------------------------------
  useEffect(() => {
    const onState = (stateChange) => {
      if (stateChange.current === 'connected') {
        setConnected(true);
        // در reconnect، اتاق‌ها و اعلان‌ها را دوباره همگام کن (بار اول connectSocket خودش می‌گیرد)
        if (wasConnectedRef.current) resyncRef.current?.();
        wasConnectedRef.current = true;
      } else if (
        stateChange.current === 'disconnected' ||
        stateChange.current === 'suspended'
      ) {
        setConnected(false);
      }
    };

    ably.connection.on(onState);

    return () => {
      ably.connection.off(onState);
    };
  }, []);

  // -------------------------------------------------------------------------
  // حضور سراسری - نسخه‌ی مقاوم در برابر Race Condition و TypeError
  // -------------------------------------------------------------------------
  useEffect(() => {
    const userId = sessionUserId || currentUserRef.current?.id;
    if (!connected || !userId) return undefined;

    const channel = subscribeToPresence();
    if (!channel) return undefined;

    let disposed = false;

    const toUser = (m) => ({
      id: m.clientId,
      username: m.data?.name || 'Unknown',
      avatarIndex: m.data?.avatarIndex ?? null,
      avatarUrl: m.data?.avatarUrl ?? null,
      avatarThumbUrl: m.data?.avatarThumbUrl ?? null,
    });

    // Defensive: ترکیب هوشمند لیست جدید با لیست قبلی برای جلوگیری از کاربران شبح
    const mergeMembers = (incoming) => {
      if (disposed) return;
      if (!Array.isArray(incoming)) return;

      setOnlineUsers((prev) => {
        const map = new Map();

        // اولویت اول: لیست معتبر و به‌روزی که مستقیماً از سرور Ably آمده است
        for (const m of incoming) {
          if (m && m.clientId) {
            map.set(m.clientId, {
              id: m.clientId,
              username: m.data?.name || 'Unknown',
              avatarIndex: m.data?.avatarIndex ?? null,
              avatarUrl: m.data?.avatarUrl ?? null,
              avatarThumbUrl: m.data?.avatarThumbUrl ?? null,
            });
          }
        }

        // لایه محافظتی: اگر کاربر جاری به هر دلیلی در لیست سرور نبود، دستی اضافه‌اش کن
        const currentUserId = currentUserRef.current?.id;
        const currentUsername = currentUserRef.current?.username;
        const currentAvatarIndex = currentUserRef.current?.avatarIndex ?? null;
        const currentAvatarUrl = currentUserRef.current?.avatarUrl ?? null;
        const currentAvatarThumbUrl = currentUserRef.current?.avatarThumbUrl ?? null;

        if (currentUserId && !map.has(currentUserId)) {
          map.set(currentUserId, {
            id: currentUserId,
            username: currentUsername || 'شما',
            avatarIndex: currentAvatarIndex,
            avatarUrl: currentAvatarUrl,
            avatarThumbUrl: currentAvatarThumbUrl,
          });
        }

        if (map.size === 0 && prev.length > 0) {

          prev.forEach(u => {
            if (!map.has(u.id)) map.set(u.id, u);
          });
        }

        return Array.from(map.values());
      });
    };

    const loadAll = async () => {
      if (disposed) return;
      if (channel.state !== 'attached') return;
      try {
        const members = await channel.presence.get();
        mergeMembers(Array.isArray(members) ? members : []);
      } catch (err) {
        if (!disposed && import.meta.env.DEV) console.warn('[Chat] presence.get error:', err?.message || err);
      }
    };

    const onEnter = (member) => {
      if (disposed || !member) return;
      setOnlineUsers((prev) => {
        if (prev.some((u) => u.id === member.clientId)) {
          return prev.map((u) => (u.id === member.clientId ? toUser(member) : u));
        }
        return [...prev, toUser(member)];
      });
    };

    const onLeave = (member) => {
      if (disposed || !member) return;
      setOnlineUsers((prev) => prev.filter((u) => u.id !== member.clientId));
    };

    const onUpdate = (member) => {
      if (disposed || !member) return;

      setOnlineUsers((prev) =>
        prev.map((u) => (u.id === member.clientId ? toUser(member) : u))
      );
    };

    //  رویداد present گاهی آرایه، گاهی message واحد است
    const onPresent = (members) => {
      if (disposed) return;
      if (Array.isArray(members)) {
        mergeMembers(members);
      } else if (members && members.clientId) {
        mergeMembers([members]);
      }
    };

    channel.presence.subscribe('enter', onEnter);
    channel.presence.subscribe('leave', onLeave);
    channel.presence.subscribe('update', onUpdate);
    channel.presence.subscribe('present', onPresent);

    //  ورود ایمن: فقط وقتی connection و channel هر دو آماده‌اند
    const doEnter = () => {
      if (disposed) return;
      if (!isAblyConnected()) return;
      if (channel.state !== 'attached') return;

      const username = currentUserRef.current?.username;
      const avatarIndex = currentUserRef.current?.avatarIndex ?? null;
      const avatarUrl = currentUserRef.current?.avatarUrl ?? null;
      const avatarThumbUrl = currentUserRef.current?.avatarThumbUrl ?? null;
      const presenceData = { name: username, avatarIndex, avatarUrl, avatarThumbUrl };

      channel
        .presence.enter(presenceData)
        .catch((err) => {
          if (disposed) return;
          if (import.meta.env.DEV) console.warn('[Chat] presence.enter error:', err?.message || err);
          // retry فک فقط اگه هنوز متصلیم.
          setTimeout(() => {
            if (!disposed && isAblyConnected() && channel.state === 'attached') {
              channel.presence.enter(presenceData).catch(() => { });
            }
          }, 2000);
        });
    };

    const onAttached = () => {
      if (disposed) return;
      loadAll();
      doEnter();
    };

    if (channel.state === 'attached') {
      onAttached();
    } else {
      channel.on('attached', onAttached);
    }

    //  Sync دوره‌ای با چک connection
    const syncInterval = setInterval(() => {
      if (disposed) return;
      if (!isAblyConnected()) return;
      if (channel.state === 'attached') loadAll();
    }, PRESENCE_SYNC_INTERVAL);

    //  Watch avatar changes برای update فوری
    let prevAvatarSignature = `${currentUserRef.current?.avatarIndex ?? ''}|${currentUserRef.current?.avatarUrl ?? ''}`;
    const avatarWatchInterval = setInterval(() => {
      if (disposed) return;
      if (!isAblyConnected()) return;
      if (channel.state !== 'attached') return;

      const current = `${currentUserRef.current?.avatarIndex ?? ''}|${currentUserRef.current?.avatarUrl ?? ''}`;
      if (current !== prevAvatarSignature) {
        const username = currentUserRef.current?.username;
        channel.presence.update({
          name: username,
          avatarIndex: currentUserRef.current?.avatarIndex ?? null,
          avatarUrl: currentUserRef.current?.avatarUrl ?? null,
          avatarThumbUrl: currentUserRef.current?.avatarThumbUrl ?? null,
        }).catch(() => { });
        prevAvatarSignature = current;
      }
    }, 5000);

    return () => {
      disposed = true;
      clearInterval(syncInterval);
      clearInterval(avatarWatchInterval);

      try {
        channel.presence.unsubscribe('enter', onEnter);
        channel.presence.unsubscribe('leave', onLeave);
        channel.presence.unsubscribe('update', onUpdate);
        channel.presence.unsubscribe('present', onPresent);
      } catch { /* ignore */ }

      try {
        channel.off('attached', onAttached);
      } catch { /* ignore */ }

      // فقط وقتی connection باز است leave بده
      if (isAblyConnected()) {
        try {
          channel.presence.leave().catch(() => { });
        } catch { /* ignore */ }
      }

      try {
        unsubscribeFromPresence();
      } catch (err) {
        if (import.meta.env.DEV) console.warn('[Chat] unsubscribeFromPresence error:', err?.message || err);
      }
    };
  }, [connected, sessionUserId]);

  // -------------------------------------------------------------------------
  // Typing (سمت گیرنده)
  // -------------------------------------------------------------------------
  const syncTyping = useCallback(() => {
    setTypingUsers(Array.from(typingMapRef.current.values(), (v) => v.username));
  }, []);

  const clearTypingUser = useCallback(
    (key) => {
      const entry = typingMapRef.current.get(key);
      if (entry) {
        clearTimeout(entry.timer);
        typingMapRef.current.delete(key);
        syncTyping();
      }
    },
    [syncTyping]
  );

  const clearTypingByUsername = useCallback(
    (username) => {
      for (const [key, entry] of typingMapRef.current) {
        if (entry.username === username) clearTypingUser(key);
      }
    },
    [clearTypingUser]
  );

  const resetTyping = useCallback(() => {
    for (const entry of typingMapRef.current.values()) clearTimeout(entry.timer);
    typingMapRef.current.clear();
    setTypingUsers([]);
  }, []);

  // -------------------------------------------------------------------------
  // اعلان‌های خوانده‌نشده
  // -------------------------------------------------------------------------
  const markRead = useCallback(async (roomName) => {
    try {
      const res = await apiRequest('/api/notifications/mark-read', {
        method: 'POST',
        body: JSON.stringify(roomName ? { roomName } : {}),
      });
      if (res.success) {
        setUnreadCount(res.count ?? 0);
        setNotifications((prev) =>
          prev.map((n) => (!roomName || n.roomName === roomName ? { ...n, isRead: true } : n))
        );
      }
      return res;
    } catch (err) {
      console.error('[Chat] Mark read error:', err);
      return { error: err.message };
    }
  }, []);

  // برای نوتیفیکیشن ها
  const markSingleNotificationAsRead = useCallback(async (notifId, roomName) => {
    // آپدیت فوری وضعیت در UI (برای تجربه کاربری روان)
    setNotifications((prev) =>
      prev.map((n) => (n.id === notifId ? { ...n, isRead: true } : n))
    );
    setUnreadCount((prev) => Math.max(0, prev - 1));

    // ارسال درخواست به سرور برای ثبت رسمی
    try {
      await apiRequest('/api/notifications/mark-read', {
        method: 'POST',
        body: JSON.stringify({ roomName }),
      });
    } catch (err) {
      console.error('[Chat] Mark single notif read error:', err);
    }
  }, []);


  // -------------------------------------------------------------------------
  // هندلرهای اتاق
  // -------------------------------------------------------------------------
  const bindRoomHandlers = useCallback(
    (roomName) => {
      const channelName = getRoomChannelName(roomName);
      const channel = getChannel(channelName);
      if (!channel) {
        if (import.meta.env.DEV) console.warn('[Chat] Channel not available for:', roomName);
        return;
      }

      const handlers = [];
      const on = (event, fn) => {
        const wrappedFn = (message) => fn(message.data);
        channel.subscribe(event, wrappedFn);
        handlers.push([event, wrappedFn]);
      };

      on('messages-read', (data) => {
        const { userId, messageIds, all } = data || {};
        if (!userId) return;
        setMessages((prev) =>
          prev.map((msg) => {
            const shouldUpdate = all || (Array.isArray(messageIds) && messageIds.includes(msg.id));
            if (shouldUpdate && !msg.readBy?.includes(userId)) {
              return { ...msg, readBy: [...(msg.readBy || []), userId] };
            }
            return msg;
          })
        );
      });

      on('new-message', (msg) => {
        if (!msg) return;
        if (msg.room && msg.room !== currentRoomRef.current) return;

        setMessages((prev) => {
          // ۱. اگر پیام واقعی قبلاً (توسط HTTP) اضافه شده، کاری نکن
          if (prev.some((m) => m.id === msg.id)) return prev;

          // ۲. بررسی کنیم آیا این پیام، همان پیامی است که به صورت optimistic فرستادیم؟
          // (مقایسه بر اساس متن، فرستنده و نزدیکی زمان ارسال)
          const optimisticIndex = prev.findIndex(
            (m) =>
              typeof m.id === 'string' &&
              m.id.startsWith('temp-') &&
              String(m.senderId) === String(msg.senderId ?? msg.userId) &&
              m.text === msg.text &&
              Math.abs(new Date(m.createdAt).getTime() - new Date(msg.createdAt).getTime()) < 5000
          );

          if (optimisticIndex !== -1) {
            // جایگزینی پیام موقت با پیام واقعی دریافتی از Ably و تنظیم وضعیت به 'sent'
            const newPrev = [...prev];
            newPrev[optimisticIndex] = { ...msg, status: 'sent' };
            return newPrev;
          }

          // ۳. در غیر این صورت، پیام جدید را به انتهای لیست اضافه کن
          const next = [...prev, msg];
          return next.length > MAX_MESSAGES ? next.slice(-MAX_MESSAGES) : next;
        });

        const senderKey = msg.senderId ?? msg.userId;
        if (senderKey != null) clearTypingUser(String(senderKey));
        else if (msg.sender) clearTypingByUsername(msg.sender);
      });

      // اضافه کردن شنونده‌ی رویداد Typing (حلقه‌ی گمشده)
      on('typing', (data) => {
        if (!data || !data.username) return;
        // اگر خودمان هستیم، نادیده بگیر
        if (data.userId === currentUserRef.current?.id) return;

        const key = `${roomName}-${data.userId || data.username}`;

        if (data.isTyping) {
          // پاک کردن تایمر قبلی اگر وجود دارد
          const existing = typingMapRef.current.get(key);
          if (existing?.timer) clearTimeout(existing.timer);

          // تنظیم تایمر جدید برای پاک کردن خودکار در صورت قطع شدن ناگهانی شبکه (Fallback)
          const timer = setTimeout(() => {
            clearTypingUser(key);
          }, 3500); // ۳.۵ ثانیه

          typingMapRef.current.set(key, { username: data.username, timer });
        } else {
          clearTypingUser(key);
        }
        syncTyping();
      });

      on('message-deleted', (data) => {

        const { messageId, deleteForEveryone } = data;
        if (!messageId || !deleteForEveryone) return;

        setMessages((prev) => {
          const filtered = prev.filter((m) => m.id !== messageId);
          return filtered;
        });
      });

      on('message-reaction', (data) => {
        const { messageId, reactions } = data || {};
        if (!messageId || !Array.isArray(reactions)) return;
        setMessages((prev) =>
          prev.map((m) => (m.id === messageId ? { ...m, reactions } : m))
        );
      });

      roomHandlersRef.current[roomName] = { channelName, handlers };
    },
    [clearTypingUser, syncTyping] // وابستگی‌ها به‌روز شدند
  );


  const unbindRoomHandlers = useCallback((roomName) => {
    const entry = roomHandlersRef.current[roomName];
    if (!entry) return;
    const channel = getChannel(entry.channelName);
    if (channel) {
      for (const [event, fn] of entry.handlers) {
        try { channel.unsubscribe(event, fn); } catch { /* ignore */ }
      }
    }
    delete roomHandlersRef.current[roomName];
  }, []);

  const teardownRoom = useCallback(
    (roomName) => {
      unbindRoomHandlers(roomName);

      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = null;
      }
      lastTypingSentRef.current = 0;

      try {
        unsubscribeFromRoom(roomName);
      } catch (err) {
        if (import.meta.env.DEV) console.warn('[Chat] Unsubscribe room error:', err);
      }
    },
    [unbindRoomHandlers]
  );

  const activateRoom = useCallback(
    async (room, isStale) => {
      const prev = currentRoomRef.current;
      // توکن Ably را قبل از subscribe با دسترسی همین اتاق تازه می‌کنیم
      await refreshAblyAuth({ roomName: room });
      if (typeof isStale === 'function' && isStale()) return false;
      if (prev && prev !== room) {
        subscribeToRoom(room);
        teardownRoom(prev);
      } else {
        if (prev) teardownRoom(prev);
        try {
          subscribeToRoom(room);
        } catch (err) {
          currentRoomRef.current = null;
          throw err;
        }
      }
      currentRoomRef.current = room;
      await bindRoomHandlers(room);
      if (typeof isStale === 'function' && isStale()) {
        if (currentRoomRef.current === room) {
          teardownRoom(room);
          currentRoomRef.current = null;
        }
        return false;
      }
      return true;
    },
    [teardownRoom, bindRoomHandlers]
  );

  const loadCachedRoomPreview = useCallback(async (userId, roomName, seq) => {
    if (!userId || !roomName) return;
    try {
      const cached = await getCachedRoomMessages(userId, roomName);
      if (!cached.length) return;
      if (seq !== switchSeqRef.current) return;
      if (serverHistorySeqRef.current === seq) return;
      if (paginationRef.current.room !== roomName) return;
      showingCacheRef.current = true;
      setMessages((prev) => (prev.length ? prev : cached));
      setMessagesLoading(false);
    } catch {
      /* ignore cache read errors */
    }
  }, []);

  const enterRoom = useCallback(
    async ({ room, history, partnerName, hasMore: roomHasMore, nextCursor: roomNextCursor, seq = null }) => {
      const isStale = () => seq != null && seq !== switchSeqRef.current;
      if (isStale()) return { ok: false, stale: true };

      let activated;
      try {
        activated = await activateRoom(room, isStale);
      } catch (err) {
        if (import.meta.env.DEV) console.warn('[Chat] Subscribe room error:', err);
        if (isStale()) return { ok: false, stale: true };
        if (!currentRoomRef.current) {
          setCurrentRoom(null);
          setMessages([]);
          resetTyping();
        }
        setMessagesLoading(false);
        return { ok: false, error: 'Failed to subscribe to room' };
      }
      if (!activated || isStale()) return { ok: false, stale: true };

      const initialHistory = Array.isArray(history) ? history : [];
      const wasShowingCache = showingCacheRef.current;
      showingCacheRef.current = false;
      serverHistorySeqRef.current = seq;

      const myId = currentUserRef.current?.id;
      if (myId) {
        const unreadMessages = initialHistory.filter((m) => {
          if (!m || !m.id || m.type === 'system') return false;
          const senderId = m.senderId ?? m.userId;
          if (senderId != null && String(senderId) === String(myId)) return false;
          const readBy = Array.isArray(m.readBy) ? m.readBy.map(String) : [];
          return !readBy.includes(String(myId));
        });
        setUnreadInfo(unreadMessages.length ? {
          room,
          count: unreadMessages.length,
          firstUnreadId: unreadMessages[0].id,
          ids: unreadMessages.map((m) => m.id),
        } : null);
      } else {
        setUnreadInfo(null);
      }

      setMessages((prev) => {
        if (!prev.length) return initialHistory;
        const ids = new Set(initialHistory.map((m) => m && m.id).filter(Boolean));
        const latestTime = initialHistory.reduce((max, m) => {
          const t = m?.createdAt ? new Date(m.createdAt).getTime() : 0;
          return Number.isFinite(t) && t > max ? t : max;
        }, 0);
        const extras = prev.filter((m) => {
          if (!m || !m.id || ids.has(m.id)) return false;
          if (m.room && m.room !== room) return false;
          if (!wasShowingCache) return true;
          if (String(m.id).startsWith('temp-')) return true;
          const t = m.createdAt ? new Date(m.createdAt).getTime() : 0;
          return t > latestTime;
        });
        return extras.length ? [...initialHistory, ...extras] : initialHistory;
      });
      setCurrentRoom(room);
      setDmPartnerName(partnerName ?? null);
      paginationRef.current = {
        room,
        hasMore: Boolean(roomHasMore),
        nextCursor: roomNextCursor || null,
        loading: false,
      };
      setHasMore(Boolean(roomHasMore));
      setNextCursor(roomNextCursor || null);
      setOlderError(null);
      setLoadingOlder(false);
      setMessagesLoading(false);
      resetTyping();
      await markRead(room);
      return { ok: true };
    },
    [activateRoom, markRead, resetTyping]
  );

  const loadOlderMessages = useCallback(async () => {
    const room = currentRoomRef.current;
    const state = paginationRef.current;
    if (!room || !state.hasMore || state.loading || !state.nextCursor) return;
    if (state.room !== room) return;

    state.loading = true;
    const seq = switchSeqRef.current;
    setLoadingOlder(true);
    setOlderError(null);
    try {
      const res = await apiRequest(
        `/api/messages/history?room=${encodeURIComponent(room)}&before=${encodeURIComponent(state.nextCursor)}`
      );
      if (seq !== switchSeqRef.current || currentRoomRef.current !== room) return;
      const page = Array.isArray(res.history) ? res.history : [];
      if (page.length) {
        setMessages((prev) => {
          const existingIds = new Set(prev.map((m) => m && m.id).filter(Boolean));
          const freshOlder = page.filter((m) => m && m.id && !existingIds.has(m.id));
          if (!freshOlder.length) return prev;
          return [...freshOlder, ...prev];
        });
      }
      state.hasMore = Boolean(res.hasMore);
      state.nextCursor = res.nextCursor || null;
      setHasMore(state.hasMore);
      setNextCursor(state.nextCursor);
    } catch (err) {
      if (seq === switchSeqRef.current && currentRoomRef.current === room) {
        setOlderError(err?.message || 'خطا در دریافت پیام‌های قدیمی‌تر');
      }
    } finally {
      state.loading = false;
      if (currentRoomRef.current === room) setLoadingOlder(false);
    }
  }, []);

  const leaveCurrentRoomLocally = useCallback(() => {
    const room = currentRoomRef.current;
    if (room) teardownRoom(room);
    setAblyAuthContext({ roomName: null, callId: null });
    currentRoomRef.current = null;
    paginationRef.current = { room: null, hasMore: false, nextCursor: null, loading: false };
    showingCacheRef.current = false;
    setCurrentRoom(null);
    setMessages([]);
    setHasMore(false);
    setNextCursor(null);
    setLoadingOlder(false);
    setOlderError(null);
    setMessagesLoading(false);
    setDmPartnerName(null);
    setUnreadInfo(null);
    resetTyping();
  }, [teardownRoom, resetTyping]);

  // -------------------------------------------------------------------------
  // هندلرهای اعلان
  // -------------------------------------------------------------------------
  const cleanupNotificationHandlers = useCallback(() => {
    const entry = notificationHandlersRef.current;
    if (!entry) return;

    const channel = getChannel(entry.channelName);
    if (channel) {
      try { channel.unsubscribe('new-notification', entry.handler); } catch { /* ignore */ }
    }

    try {
      unsubscribeFromNotifications(entry.userId);
    } catch (err) {
      if (import.meta.env.DEV) console.warn('[Chat] Notification unsubscribe error:', err);
    }
    notificationHandlersRef.current = null;
  }, []);

  const setupNotificationHandlers = useCallback(() => {
    const userId = currentUserRef.current?.id;
    if (!userId) return;
    cleanupNotificationHandlers();
    const channelName = getNotificationChannelName(userId);

    const handler = (message) => {
      const notif = message.data;
      if (!notif) return;
      if (notif.roomName && notif.roomName === currentRoomRef.current) {
        markRead(notif.roomName);
        return;
      }
      setNotifications((prev) => (prev.some((n) => n.id === notif.id) ? prev : [notif, ...prev]));
      setUnreadCount((prev) => prev + 1);

      // Category B → پنل اعلان‌های جدید (به‌جای توست Sileo).
      // صدا و اعلان مرورگر فقط وقتی تب فوکوس ندارد در استور مدیریت می‌شود.
      useNotificationStore.getState().addNotification({
        id: notif.id,
        type: 'message',
        title: notif.senderName,
        body: notif.messagePreview,
        avatarIndex: notif.avatarIndex ?? null,
        roomId: notif.roomName,
        roomName: notif.roomName,
        senderId: notif.senderId,
        timestamp: notif.createdAt ? new Date(notif.createdAt).getTime() : Date.now(),
      });
    };

    try {
      subscribeToNotifications(userId);
    } catch (err) {
      if (import.meta.env.DEV) console.warn('[Chat] Notification subscription error:', err);
      return;
    }

    const channel = getChannel(channelName);
    if (channel) channel.subscribe('new-notification', handler);
    notificationHandlersRef.current = { channelName, userId, handler };
  }, [cleanupNotificationHandlers, markRead]);

  // -------------------------------------------------------------------------
  // اتصال / قطع اتصال
  // -------------------------------------------------------------------------
  const fetchNotifications = useCallback(async () => {
    try {
      const res = await apiRequest('/api/notifications');
      if (res.success) {
        setNotifications(res.notifications);
        setUnreadCount(res.count);
        // آینه‌کردن اعلان‌های ذخیره‌شده‌ی سرور در پنل جدید (بدون صدا/پوش)
        useNotificationStore.getState().hydrate(res.notifications);
      }
      return res;
    } catch (err) {
      console.error('[Chat] Fetch notifications error:', err);
      return { error: err.message };
    }
  }, []);

  const refreshRooms = useCallback(async () => {
    try {
      const res = await apiRequest('/api/rooms/list');
      if (res.rooms) setRooms(res.rooms);
    } catch (err) {
      console.error('[Chat] Refresh rooms error:', err);
    }
  }, []);

  useEffect(() => {
    resyncRef.current = async () => {
      await Promise.all([fetchNotifications(), refreshRooms()]);
    };
  }, [fetchNotifications, refreshRooms]);

  const connectSocket = useCallback(async () => {
    // اگر teardown قبلی هنوز در حال بستن است، لغو کن (StrictMode double-mount / ناوبری سریع)
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    const seq = ++connectSeqRef.current;
    const isStale = () => seq !== connectSeqRef.current;

    try {
      setError(null);
      const me = await apiRequest('/auth/me');
      if (isStale()) return { success: false, stale: true };
      if (!me.user) throw new Error('احراز هویت انجام نشد');
      // توکن معتبر => ریست شمارنده/shutdown Ably
      if (me.token) setApiToken(me.token);
      currentUserRef.current = me.user;
      // قبل از هر subscribe/presence، ref را در state هم منعکس کن
      setSessionUserId(me.user.id);

      ably.connect();
      if (ably.connection.state === 'connected') setConnected(true);
      setupNotificationHandlers();

      const roomsRes = await apiRequest('/api/rooms/list');
      if (isStale()) return { success: false, stale: true };
      if (roomsRes.rooms) setRooms(roomsRes.rooms);

      return { success: true };
    } catch (err) {
      console.error('[Chat] Connect error:', err);
      const sessionExpired = err?.status === 401 || err?.sessionExpired || isSessionExpired();
      if (!isStale()) {
        cleanupNotificationHandlers();
        if (sessionExpired) {
          closeAbly();
        } else {
          try { ably.close(); } catch { /* ignore */ }
        }
        setConnected(false);
        if (!sessionExpired) setError(err.message);
      }
      return { error: err.message };
    }
  }, [setupNotificationHandlers, cleanupNotificationHandlers]);

  const disconnectSocket = useCallback(() => {
    connectSeqRef.current += 1;
    switchSeqRef.current += 1;
    cleanupNotificationHandlers();

    const roomNames = new Set(Object.keys(roomHandlersRef.current));
    if (currentRoomRef.current) roomNames.add(currentRoomRef.current);
    roomNames.forEach((name) => teardownRoom(name));
    currentRoomRef.current = null;

    resetTyping();
    setMessages([]);
    setHasMore(false);
    setNextCursor(null);
    setLoadingOlder(false);
    setOlderError(null);
    setMessagesLoading(false);
    paginationRef.current = { room: null, hasMore: false, nextCursor: null, loading: false };
    showingCacheRef.current = false;
    setRooms([]);
    setCurrentRoom(null);
    setOnlineUsers([]);
    setDmPartnerName(null);
    setUnreadInfo(null);
    setNotifications([]);
    setUnreadCount(0);
    setShowNotifications(false);
    useNotificationStore.getState().clearAll();
    setError(null);
    setConnected(false);
    currentUserRef.current = null;
    setSessionUserId(null);
    wasConnectedRef.current = false;
    setAblyAuthContext({ roomName: null, callId: null });

    //  ably.close را به تعویق بینداز تا effect‌ها cleanup شوند
    closeTimerRef.current = setTimeout(() => {
      closeTimerRef.current = null;
      try { ably.close(); } catch { /* ignore */ }
    }, 100);
  }, [cleanupNotificationHandlers, teardownRoom, resetTyping]);

  const logout = useCallback(() => {
    disconnectSocket();
    setApiToken(null);
    clearAuthToken();
    closeAbly();
  }, [disconnectSocket]);

  // همگام‌سازی کاربر جاری بعد از تغییر نام/آواتار در Settings، بدون reconnect
  const updateCurrentUser = useCallback((newUser) => {
    if (!newUser) return;

    currentUserRef.current = {
      ...(currentUserRef.current || {}),
      ...newUser,
    };

    if (newUser.id) setSessionUserId(newUser.id);

    try {
      const channel = subscribeToPresence();
      if (channel && (channel.state === 'attached' || channel.state === 'attaching')) {
        channel.presence.update({
          name: newUser.username,
          avatarIndex: newUser.avatarIndex ?? null,
          avatarUrl: newUser.avatarUrl ?? null,
          avatarThumbUrl: newUser.avatarThumbUrl ?? null,
        }).catch(() => {});
      }
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    disconnectRef.current = disconnectSocket;
  }, [disconnectSocket]);

  useEffect(() => {
    return () => {
      disconnectRef.current?.();
    };
  }, []);

  // پیام‌های مدیا پس از پایان آپلود (حتی وقتی در اتاق بوده یا برگشته) بدون
  // وابستگی به پاسخ optimistic مستقیم در لیست قرار می‌گیرند.
  useEffect(() => {
    const onMediaMessageSent = (event) => {
      const { room, message } = event.detail || {};
      if (!room || !message) return;
      if (room !== currentRoomRef.current) return;
      setMessages((prev) => {
        if (prev.some((m) => m.id === message.id)) return prev;
        const next = [...prev, message];
        return next.length > MAX_MESSAGES ? next.slice(-MAX_MESSAGES) : next;
      });
      const senderKey = message.senderId ?? message.userId;
      if (senderKey != null) clearTypingUser(String(senderKey));
    };
    window.addEventListener('bms:message-sent', onMediaMessageSent);
    return () => window.removeEventListener('bms:message-sent', onMediaMessageSent);
  }, [clearTypingUser]);

  // -------------------------------------------------------------------------
  // اتاق‌ها
  // -------------------------------------------------------------------------
  const switchRoom = useCallback(
    async (roomName) => {
      const seq = ++switchSeqRef.current;
      if (!roomName) {
        leaveCurrentRoomLocally();
        return { success: true };
      }

      // UI گفتگو را فوراً باز می‌کنیم و تاریخچه را بعد از پاسخ سرور جایگزین می‌کنیم.
      // هندلرهای اتاق قبلی همان لحظه جدا می‌شوند تا پیام سوکتِ اتاق قبلی وسط
      // اسکلت گفتگوی جدید ظاهر نشود.
      const previousRoom = currentRoomRef.current;
      if (previousRoom) {
        teardownRoom(previousRoom);
        currentRoomRef.current = null;
        setAblyAuthContext({ roomName: null, callId: null });
      }
      resetTyping();
      setDmPartnerName(null);
      setUnreadInfo(null);

      paginationRef.current = { room: roomName, hasMore: false, nextCursor: null, loading: false };
      setCurrentRoom(roomName);
      setMessages([]);
      setHasMore(false);
      setNextCursor(null);
      setOlderError(null);
      setLoadingOlder(false);
      setMessagesLoading(true);

      void loadCachedRoomPreview(currentUserRef.current?.id, roomName, seq);

      const recoverPreviousRoom = () => {
        setMessagesLoading(false);
        setMessages([]);
        setCurrentRoom(previousRoom || null);
        setDmPartnerName(null);
        if (previousRoom) switchRoomRef.current?.(previousRoom);
      };

      try {
        const res = await apiRequest('/api/rooms/join', {
          method: 'POST',
          body: JSON.stringify({ roomName }),
        });

        if (seq !== switchSeqRef.current) return { success: false, stale: true };
        if (res.error) {
          recoverPreviousRoom();
          return res;
        }

        if (res.room && typeof res.room === 'object') {
          setRooms((prevRooms) => {
            const exists = prevRooms.some((r) => r.id === res.room.id || r.name === res.room.name);
            if (exists) return prevRooms;
            return [...prevRooms, res.room];
          });
        }

        const roomToEnter = typeof res.room === 'object' ? res.room.name : res.room;
        const result = await enterRoom({
          room: roomToEnter,
          history: res.history,
          hasMore: res.hasMore,
          nextCursor: res.nextCursor,
          partnerName: res.targetUser?.username ?? null,
          seq,
        });

        if (!result.ok) {
          if (result.stale) return { success: false, stale: true };
          if (seq === switchSeqRef.current) recoverPreviousRoom();
          return { error: result.error };
        }
        return res;
      } catch (err) {
        console.error('[Chat] Switch room error:', err);
        if (seq === switchSeqRef.current) recoverPreviousRoom();
        return { error: err.message };
      }
    },
    [enterRoom, leaveCurrentRoomLocally, loadCachedRoomPreview, resetTyping, teardownRoom]
  );

  useEffect(() => {
    switchRoomRef.current = switchRoom;
  }, [switchRoom]);

  const openDM = useCallback(
    async (targetUserId, targetUsername) => {
      const seq = ++switchSeqRef.current;
      const previousRoom = currentRoomRef.current;

      // اسم اتاق DM از قبل مشخص است (dm_<sorted userIds>)؛ همان را فوراً نمایش
      // می‌دهیم تا اسکلت گفتگوی مستقیم بلافاصله و بدون نمایش گفتگوی قبلی ظاهر شود.
      const currentId = currentUserRef.current?.id;
      const provisionalRoom = currentId && targetUserId
        ? `dm_${[String(currentId), String(targetUserId)].sort().join('_')}`
        : null;

      if (previousRoom) {
        teardownRoom(previousRoom);
        currentRoomRef.current = null;
        setAblyAuthContext({ roomName: null, callId: null });
      }
      resetTyping();

      paginationRef.current = {
        room: provisionalRoom,
        hasMore: false,
        nextCursor: null,
        loading: false,
      };
      if (provisionalRoom) setCurrentRoom(provisionalRoom);
      setDmPartnerName(targetUsername ?? null);
      setUnreadInfo(null);
      setMessages([]);
      setHasMore(false);
      setNextCursor(null);
      setOlderError(null);
      setLoadingOlder(false);
      setMessagesLoading(true);

      if (provisionalRoom) {
        void loadCachedRoomPreview(currentUserRef.current?.id, provisionalRoom, seq);
      }

      const recoverPreviousRoom = () => {
        setMessagesLoading(false);
        setMessages([]);
        setCurrentRoom(previousRoom || null);
        setDmPartnerName(null);
        if (previousRoom) switchRoomRef.current?.(previousRoom);
      };

      try {
        const res = await apiRequest('/api/rooms/open-dm', {
          method: 'POST',
          body: JSON.stringify({ targetUserId }),
        });

        if (seq !== switchSeqRef.current) return { success: false, stale: true };
        if (res.error) {
          recoverPreviousRoom();
          return { success: false, error: res.error };
        }

        if (res.room && typeof res.room === 'object') {
          setRooms((prevRooms) => {
            const exists = prevRooms.some((r) => r.id === res.room.id || r.name === res.room.name);
            if (exists) return prevRooms;
            return [...prevRooms, res.room];
          });
        }

        const partnerName = res.targetUser?.username || targetUsername;
        const roomNameToEnter = typeof res.room === 'object' ? res.room.name : res.room;

        const result = await enterRoom({
          room: roomNameToEnter,
          history: res.history,
          hasMore: res.hasMore,
          nextCursor: res.nextCursor,
          partnerName,
          seq,
        });

        if (!result.ok) {
          if (result.stale) return { success: false, stale: true };
          if (seq === switchSeqRef.current) recoverPreviousRoom();
          return { success: false, error: 'Failed to subscribe to DM room' };
        }
        return { success: true, targetUsername: res.targetUser?.username };
      } catch (err) {
        console.error('[Chat] Open DM error:', err);
        if (seq === switchSeqRef.current) recoverPreviousRoom();
        return { success: false, error: err.message };
      }
    },
    [enterRoom, loadCachedRoomPreview, resetTyping, teardownRoom]
  );

  const createRoom = useCallback(async (name, isPrivate = false) => {
    if (typeof name === 'string' && name.trim().toLowerCase().startsWith('dm_')) {
      return { error: 'نام اتاق نمی‌تواند با dm_ شروع شود' };
    }
    try {
      const res = await apiRequest('/api/rooms/create', {
        method: 'POST',
        body: JSON.stringify({ name, isPrivate: Boolean(isPrivate) }),
      });
      if (res.success && res.room) {
        setRooms((prev) => {
          if (prev.some((r) => r.id === res.room.id || r.name === res.room.name)) return prev;
          return [...prev, res.room];
        });
      }
      return res;
    } catch (err) {
      console.error('[Chat] Create room error:', err);
      return { error: err.message };
    }
  }, []);

  // -------------------------------------------------------------------------
  // دعوت به کانال خصوصی
  // -------------------------------------------------------------------------
  const createInviteLink = useCallback(async (roomName, options = {}) => {
    try {
      return await apiRequest(`/api/rooms/${encodeURIComponent(roomName)}/invite-link`, {
        method: 'POST',
        body: JSON.stringify(options),
      });
    } catch (err) {
      console.error('[Chat] Create invite link error:', err);
      return { error: err.message };
    }
  }, []);

  const revokeInvite = useCallback(async (roomName) => {
    try {
      return await apiRequest(`/api/rooms/${encodeURIComponent(roomName)}/revoke-invite`, {
        method: 'POST',
      });
    } catch (err) {
      console.error('[Chat] Revoke invite error:', err);
      return { error: err.message };
    }
  }, []);

  const getRoomMembers = useCallback(async (roomName) => {
    try {
      return await apiRequest(`/api/rooms/${encodeURIComponent(roomName)}/members`);
    } catch (err) {
      console.error('[Chat] Get members error:', err);
      return { error: err.message };
    }
  }, []);

  const getRoomInfo = useCallback(async (roomName) => {
    try {
      return await apiRequest(`/api/rooms/${encodeURIComponent(roomName)}/info`);
    } catch (err) {
      console.error('[Chat] Get room info error:', err);
      return { error: err.message };
    }
  }, []);

  const getInviteInfo = useCallback(async (roomName) => {
    try {
      return await apiRequest(`/api/rooms/${encodeURIComponent(roomName)}/invite-info`);
    } catch (err) {
      console.error('[Chat] Get invite info error:', err);
      return { error: err.message };
    }
  }, []);

  const updateRoomDescription = useCallback(async (roomName, description) => {
    try {
      return await apiRequest(`/api/rooms/${encodeURIComponent(roomName)}/description`, {
        method: 'PUT',
        body: JSON.stringify({ description }),
      });
    } catch (err) {
      console.error('[Chat] Update description error:', err);
      return { error: err.message };
    }
  }, []);

  const joinRoomByName = useCallback(async (roomName) => {
    try {
      const res = await apiRequest(`/api/rooms/${encodeURIComponent(roomName)}/join`, {
        method: 'POST',
      });
      if (res?.success) {
        setRooms((prev) => {
          if (prev.some((r) => r.name === roomName)) return prev;
          return [...prev, res.room || { id: roomName, name: roomName, isMember: true, isPrivate: false }];
        });
        await refreshRooms();
      }
      return res;
    } catch (err) {
      console.error('[Chat] Join room by name error:', err);
      return { error: err.message };
    }
  }, [refreshRooms]);

  const removeRoomMember = useCallback(async (roomName, userId) => {
    try {
      const res = await apiRequest(`/api/rooms/${encodeURIComponent(roomName)}/remove-member`, {
        method: 'POST',
        body: JSON.stringify({ userId }),
      });
      return res;
    } catch (err) {
      console.error('[Chat] Remove member error:', err);
      return { error: err.message };
    }
  }, []);

  const inviteUserByUsername = useCallback(async (roomName, username) => {
    try {
      return await apiRequest(`/api/rooms/${encodeURIComponent(roomName)}/invite-user`, {
        method: 'POST',
        body: JSON.stringify({ username }),
      });
    } catch (err) {
      console.error('[Chat] Invite user error:', err);
      return { error: err.message };
    }
  }, []);

  const joinByInvite = useCallback(async (inviteCode) => {
    try {
      const res = await apiRequest(`/api/rooms/join/${encodeURIComponent(inviteCode)}`, {
        method: 'POST',
      });
      if (res?.success && res.room?.name) {
        await refreshRooms();
        await switchRoom(res.room.name);
      }
      return res;
    } catch (err) {
      console.error('[Chat] Join by invite error:', err);
      return { error: err.message };
    }
  }, [refreshRooms, switchRoom]);


  const searchRooms = useCallback(async (query) => {
    const q = typeof query === 'string' ? query : query?.query ?? '';
    try {
      return await apiRequest(`/api/rooms/search?q=${encodeURIComponent(q)}`);
    } catch (err) {
      console.error('[Chat] Search rooms error:', err);
      return { rooms: [], users: [], error: err.message };
    }
  }, []);

  const deleteRoom = useCallback(
    async (roomName) => {
      try {
        const res = await apiRequest('/api/rooms/delete', {
          method: 'POST',
          body: JSON.stringify({ roomName }),
        });
        if (res.success) {
          if (roomName === currentRoomRef.current) leaveCurrentRoomLocally();
          await refreshRooms();
        }
        return res;
      } catch (err) {
        console.error('[Chat] Delete room error:', err);
        return { error: err.message };
      }
    },
    [leaveCurrentRoomLocally, refreshRooms]
  );

  const leaveRoom = useCallback(
    async (roomName) => {
      const room = roomName || currentRoomRef.current;
      if (!room) return { success: false, error: 'اتاقی انتخاب نشده است.' };

      try {
        const res = await apiRequest('/api/rooms/leave', {
          method: 'POST',
          body: JSON.stringify({ roomName: room }),
        });
        if (res.success) {
          if (room === currentRoomRef.current) leaveCurrentRoomLocally();
          await refreshRooms();
        }
        return res;
      } catch (err) {
        console.error('[Chat] Leave room error:', err);
        return { error: err.message };
      }
    },
    [leaveCurrentRoomLocally, refreshRooms]
  );

  // -------------------------------------------------------------------------
  // پیام‌ها و typing (سمت فرستنده)
  // -------------------------------------------------------------------------
  const setTyping = useCallback((isTyping) => {
    const room = currentRoomRef.current;
    if (!room) return;

    const channelName = getRoomChannelName(room);
    if (!isChannelSubscribed(channelName)) return;

    const payload = (value) => ({
      userId: currentUserRef.current?.id,
      username: currentUserRef.current?.username,
      isTyping: value,
    });

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = null;
    }

    if (isTyping) {
      const now = Date.now();
      if (now - lastTypingSentRef.current > TYPING_SEND_INTERVAL) {
        publishEvent(channelName, 'typing', payload(true)).catch(console.error);
        lastTypingSentRef.current = now;
      }

      typingTimeoutRef.current = setTimeout(() => {
        typingTimeoutRef.current = null;
        lastTypingSentRef.current = 0;
        if (isChannelSubscribed(channelName)) {
          publishEvent(channelName, 'typing', payload(false)).catch(console.error);
        }
      }, TYPING_STOP_DELAY);
    } else if (lastTypingSentRef.current !== 0) {
      lastTypingSentRef.current = 0;
      publishEvent(channelName, 'typing', payload(false)).catch(console.error);
    }
  }, []);

  const sendMessage = useCallback(
    async (payload) => {
      const room = currentRoomRef.current;
      if (!room) return;

      const currentUserId = currentUserRef.current?.id;
      const currentUsername = currentUserRef.current?.username;

      // ۱. ساخت شناسه موقت
      const tempId = `temp-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;

      // ۲. ساخت آبجکت پیام موقت با وضعیت 'sending' (آیکون ساعت)
      const tempMessage = {
        id: tempId,
        text: typeof payload === 'string' ? payload : payload.text,
        sender: currentUsername,
        senderId: currentUserId,
        room: room,
        createdAt: new Date().toISOString(),
        status: 'sending',
        type: payload.type || 'text',
        ...(payload.fileUrl && {
          fileUrl: payload.fileUrl,
          fileAccessUrl: payload.fileAccessUrl,
          fileName: payload.fileName,
          fileType: payload.fileType,
          fileSize: payload.fileSize,
        }),
        ...(payload.thumbnailUrl && {
          thumbnailUrl: payload.thumbnailUrl,
          thumbnailAccessUrl: payload.thumbnailAccessUrl,
        }),
        ...(payload.videoDuration ? { videoDuration: payload.videoDuration } : {}),
        ...(typeof payload !== 'string' && payload.replyTo && {
          replyTo: payload.replyTo,
          replyPreview: payload.replyPreview ?? null,
        }),
      };

      // ۳. نمایش فوری پیام در لیست
      setMessages((prev) => [...prev, tempMessage]);

      try {
        const data = typeof payload === 'string' ? { text: payload, room } : { ...payload, room };

        // ارسال به سرور
        const res = await apiRequest('/api/messages/send', {
          method: 'POST',
          body: JSON.stringify(data),
        });

        // ۴. مدیریت هوشمند پاسخ سرور برای جلوگیری از تکرار
        if (res.success && res.message) {
          const realMessage = res.message;

          setMessages((prev) => {
            // حالت الف: اگر Ably زودتر عمل کرده و پیام واقعی را اضافه کرده است،
            // فقط پیام موقت (tempId) را حذف کن تا تکراری ایجاد نشود.
            if (prev.some((m) => m.id === realMessage.id)) {
              return prev.filter((m) => m.id !== tempId);
            }

            // حالت ب: اگر HTTP زودتر رسیده، پیام موقت را با پیام واقعی و وضعیت 'sent' جایگزین کن.
            return prev.map((m) =>
              m.id === tempId ? { ...realMessage, status: 'sent' } : m
            );
          });
        } else {
          setMessages((prev) =>
            prev.map((m) => (m.id === tempId ? { ...m, status: 'failed' } : m))
          );
        }

        setTyping(false);
      } catch (err) {
        console.error('[Chat] Send message error:', err);

        // ۵. در صورت خطای شبکه، وضعیت را به failed تغییر بده
        setMessages((prev) =>
          prev.map((m) => (m.id === tempId ? { ...m, status: 'failed' } : m))
        );

        sileo.error({ title: 'خطا در ارسال', description: 'لطفاً اتصال اینترنت خود را بررسی کنید.' });
      }
    },
    [setTyping]
  );

  const deleteMessage = useCallback(async (messageId, deleteForEveryone) => {
    // ۱. حذف خوش‌بینانه (Optimistic Update): بلافاصله پیام را از لیست خودت حذف کن
    setMessages((prev) => prev.filter((m) => m.id !== messageId));

    try {
      const res = await apiRequest('/api/messages/delete', {
        method: 'POST',
        body: JSON.stringify({ messageId, deleteForEveryone }),
      });

      if (res?.error) {
        sileo.error({ title: 'خطا', description: res.error || 'حذف پیام با شکست مواجه شد.' });
        // نکته: در صورت خطا، می‌توانید پیام را دوباره به لیست برگردانید (Rollback)
      }
      return res;
    } catch (err) {
      console.error('[Chat] Delete message error:', err);
      sileo.error({ title: 'خطا', description: 'خطا در ارتباط با سرور' });
      return { error: err.message };
    }
  }, []);

  const editMessage = useCallback(async (messageId, newText) => {
    try {
      return await apiRequest('/api/messages/edit', {
        method: 'POST',
        body: JSON.stringify({ messageId, newText }),
      });
    } catch (err) {
      console.error('[Chat] Edit message error:', err);
      return { error: err.message };
    }
  }, []);

  const reactToMessage = useCallback(async (messageId, emoji) => {
    const userId = currentUserRef.current?.id;
    if (!messageId || !emoji || !userId) return { error: 'invalid' };

    // آپدیت خوش‌بینانه
    setMessages((prev) =>
      prev.map((m) => {
        if (m.id !== messageId) return m;
        const reactions = (m.reactions || []).map((r) => ({ ...r, userIds: [...r.userIds] }));
        const existing = reactions.find((r) => r.emoji === emoji);
        if (existing) {
          if (existing.userIds.includes(userId)) {
            existing.userIds = existing.userIds.filter((id) => id !== userId);
            if (existing.userIds.length === 0) {
              return { ...m, reactions: reactions.filter((r) => r.emoji !== emoji) };
            }
          } else {
            existing.userIds.push(userId);
          }
        } else {
          reactions.push({ emoji, userIds: [userId] });
        }
        return { ...m, reactions };
      })
    );

    try {
      return await apiRequest('/api/messages/react', {
        method: 'POST',
        body: JSON.stringify({ messageId, emoji }),
      });
    } catch (err) {
      console.error('[Chat] React message error:', err);
      return { error: err.message };
    }
  }, []);

  // -------------------------------------------------------------------------
  // اعلان‌ها
  // -------------------------------------------------------------------------
  const handleLoginNotifications = useCallback(async () => {
    // خلاصه‌ی پیام‌های خوانده‌نشده دیگر با توست Sileo نمایش داده نمی‌شود؛
    // فقط پنل اعلان‌ها و نشان (badge) هدر از داده‌ی سرور پر می‌شوند.
    const res = await fetchNotifications();
    if (res.success && res.count > 0) {
      useNotificationStore.getState().hydrate(res.notifications);
    }
    return res;
  }, [fetchNotifications]);

  const markNotificationsAsRead = useCallback(() => markRead(null), [markRead]);

  // ذخیره‌ی آخرین پیام‌های هر اتاق در حافظه‌ی مرورگر برای نمایش فوری در ورود بعدی
  useEffect(() => {
    const room = currentRoom;
    const userId = sessionUserId || currentUserRef.current?.id;
    if (!room || !userId || !messages.length) return undefined;
    clearTimeout(cacheSaveTimerRef.current);
    cacheSaveTimerRef.current = setTimeout(() => {
      const stable = messages
        .filter((m) => m && m.id && !String(m.id).startsWith('temp-') && (!m.room || m.room === room))
        .slice(-CACHED_MESSAGE_LIMIT);
      if (stable.length) saveRoomMessages(userId, room, stable);
    }, 350);
    return () => clearTimeout(cacheSaveTimerRef.current);
  }, [messages, currentRoom, sessionUserId]);

  return {
    messages,
    unreadInfo,
    hasMore,
    nextCursor,
    loadingOlder,
    olderError,
    messagesLoading,
    loadOlderMessages,
    onlineUsers,
    typingUsers,
    rooms,
    currentRoom,
    error,
    markMessagesAsRead,
    markRoomAsRead,
    connected,
    connectSocket,
    disconnectSocket,
    sendMessage,
    setTyping,
    createRoom,
    createInviteLink,
    revokeInvite,
    getRoomMembers,
    getRoomInfo,
    getInviteInfo,
    joinRoomByName,
    updateRoomDescription,
    removeRoomMember,
    inviteUserByUsername,
    joinByInvite,
    searchRooms,
    switchRoom,
    openDM,
    leaveRoom,
    markSingleNotificationAsRead,
    deleteRoom,
    deleteMessage,
    editMessage,
    reactToMessage,
    logout,
    updateCurrentUser,
    setNotifications,
    setUnreadCount,
    setShowNotifications,
    notifications,
    unreadCount,
    showNotifications,
    fetchNotifications,
    markNotificationsAsRead,
    dmPartnerName,
    handleLoginNotifications,
  };
}