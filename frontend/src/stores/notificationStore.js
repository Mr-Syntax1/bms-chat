import { create } from 'zustand';
import { playNotificationSound } from '../lib/notificationSound';
import { canShowBrowserNotification, showBrowserNotification } from '../lib/browserNotifications';
import { loadUiPrefs, saveUiPrefs } from '../lib/uiPrefs';

const NOTIFICATION_LIMIT = 50;

const persistSound = (enabled) => {
  try {
    saveUiPrefs({ ...loadUiPrefs(), sound: enabled });
  } catch {
    /* ignore */
  }
};

const useNotificationStore = create((set, get) => ({
  notifications: [],
  unreadCount: 0,
  // پیش‌فرض‌ها از ترجیحات دستگاه خوانده می‌شوند
  soundEnabled: loadUiPrefs().sound !== false,

  addNotification: (notification, options = {}) => {
    if (!notification) return null;

    const prefs = loadUiPrefs();
    const showInApp = prefs.inAppNotifications !== false;

    const id = notification.id || `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const newNotif = {
      id,
      type: notification.type || 'message',
      title: notification.title || 'پیام جدید',
      body: notification.body || '',
      avatar: notification.avatar ?? null,
      avatarIndex: notification.avatarIndex ?? null,
      roomId: notification.roomId ?? notification.roomName ?? null,
      roomName: notification.roomName ?? notification.roomId ?? null,
      senderId: notification.senderId ?? null,
      timestamp: notification.timestamp || Date.now(),
      read: false,
    };

    let added = false;
    if (showInApp) {
      set((state) => {
        // ضدتکرار: اگر همان اعلان از کانال Ably و از hydrate سرور دوبار برسد
        if (state.notifications.some((n) => n.id === id)) return state;
        added = true;
        return {
          notifications: [newNotif, ...state.notifications].slice(0, NOTIFICATION_LIMIT),
          unreadCount: state.unreadCount + 1,
        };
      });
    }

    if (!showInApp) added = true;

    if (!added) return null;

    if (!options.silent) {
      if (get().soundEnabled && !document.hasFocus()) playNotificationSound();
      if (!document.hasFocus() && canShowBrowserNotification()) {
        showBrowserNotification({
          title: newNotif.title,
          body: newNotif.body,
          roomId: newNotif.roomId,
          senderId: newNotif.senderId,
        });
      }
    }

    return newNotif;
  },

  // برای hydrate اولیه از سرور — بدون صدا و بدون اعلان مرورگر
  hydrate: (incoming) => {
    if (!Array.isArray(incoming) || incoming.length === 0) return;
    set((state) => {
      const seen = new Set(state.notifications.map((n) => n.id));
      const fresh = incoming
        .filter((n) => n && n.id && !seen.has(n.id))
        .map((n) => ({
          id: n.id,
          type: 'message',
          title: n.senderName || 'پیام جدید',
          body: n.messagePreview || '',
          avatar: null,
          avatarIndex: n.avatarIndex ?? null,
          roomId: n.roomName,
          roomName: n.roomName,
          senderId: n.senderId ?? null,
          timestamp: n.createdAt ? new Date(n.createdAt).getTime() : Date.now(),
          read: Boolean(n.isRead),
        }));
      if (fresh.length === 0) return state;
      return {
        notifications: [...fresh, ...state.notifications].slice(0, NOTIFICATION_LIMIT),
        unreadCount: state.unreadCount + fresh.filter((n) => !n.read).length,
      };
    });
  },

  markAsRead: (id) =>
    set((state) => {
      const target = state.notifications.find((n) => n.id === id);
      if (!target || target.read) return state;
      return {
        notifications: state.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
        unreadCount: Math.max(0, state.unreadCount - 1),
      };
    }),

  markAllAsRead: () =>
    set((state) => ({
      notifications: state.notifications.map((n) => ({ ...n, read: true })),
      unreadCount: 0,
    })),

  clearNotification: (id) =>
    set((state) => {
      const target = state.notifications.find((n) => n.id === id);
      const wasUnread = target && !target.read;
      return {
        notifications: state.notifications.filter((n) => n.id !== id),
        unreadCount: wasUnread ? Math.max(0, state.unreadCount - 1) : state.unreadCount,
      };
    }),

  clearAll: () => set({ notifications: [], unreadCount: 0 }),

  setSoundEnabled: (value) => {
    const enabled = Boolean(value);
    persistSound(enabled);
    set({ soundEnabled: enabled });
  },
  toggleSound: () =>
    set((state) => {
      const next = !state.soundEnabled;
      persistSound(next);
      return { soundEnabled: next };
    }),
}));

export default useNotificationStore;
