import { useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import Avatar from './Avatar';
import { useFocusTrap } from '../hooks/useFocusTrap';
import useNotificationStore from '../stores/notificationStore';

const relativeTime = (timestamp) => {
  const diff = Date.now() - Number(timestamp || Date.now());
  const minute = 60000;
  const hour = 60 * minute;
  const day = 24 * hour;
  if (diff < minute) return 'همین حالا';
  if (diff < hour) return `${Math.floor(diff / minute)} دقیقه پیش`;
  if (diff < day) return `${Math.floor(diff / hour)} ساعت پیش`;
  if (diff < 2 * day) return 'دیروز';
  try {
    return new Date(timestamp).toLocaleDateString('fa-IR', { month: 'short', day: 'numeric' });
  } catch {
    return 'قبلاً';
  }
};

const roomLabel = (notif) => {
  const name = notif.roomName || notif.roomId || '';
  if (typeof name === 'string' && name.startsWith('dm_')) return 'پیام خصوصی';
  return name ? `در ${name}` : 'چت';
};

function BellIcon({ className = 'w-5 h-5' }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
    </svg>
  );
}

function SoundOnIcon({ className = 'w-[18px] h-[18px]' }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15.536 8.464a5 5 0 010 7.072M18.364 5.636a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
    </svg>
  );
}

function SoundOffIcon({ className = 'w-[18px] h-[18px]' }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15zM17 9l4 4m0-4l-4 4" />
    </svg>
  );
}

function CloseIcon({ className = 'w-5 h-5' }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
    </svg>
  );
}

function CheckAllIcon({ className = 'w-4 h-4' }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 12l4 4L20 4M4 20l4-4" />
    </svg>
  );
}

function EmptyIllustration() {
  return (
    <div className="relative w-28 h-28 mx-auto mb-5" aria-hidden="true">
      <div className="absolute inset-0 rounded-full bg-linear-to-br from-primary-500/25 via-accent-500/15 to-transparent blur-2xl" />
      <div className="relative w-full h-full rounded-full bg-surface-900/70 ring-1 ring-white/10 grid place-items-center">
        <svg className="w-12 h-12 text-primary-300/80" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.3} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
        </svg>
        <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-accent-400/80 shadow-lg shadow-accent-500/40" />
        <span className="absolute bottom-2 left-1 w-2.5 h-2.5 rounded-full bg-primary-400/80" />
      </div>
    </div>
  );
}

export default function NotificationPanel({
  open,
  onClose,
  onSelectNotification,
  onMarkAllAsRead,
}) {
  const notifications = useNotificationStore((s) => s.notifications);
  const unreadCount = useNotificationStore((s) => s.unreadCount);
  const soundEnabled = useNotificationStore((s) => s.soundEnabled);
  const toggleSound = useNotificationStore((s) => s.toggleSound);
  const markAsRead = useNotificationStore((s) => s.markAsRead);
  const clearNotification = useNotificationStore((s) => s.clearNotification);
  const clearAll = useNotificationStore((s) => s.clearAll);

  const trapRef = useFocusTrap(open);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const grouped = useMemo(() => {
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const buckets = { today: [], yesterday: [], older: [] };
    for (const n of notifications) {
      const d = new Date(n.timestamp);
      if (d.toDateString() === today.toDateString()) buckets.today.push(n);
      else if (d.toDateString() === yesterday.toDateString()) buckets.yesterday.push(n);
      else buckets.older.push(n);
    }
    return buckets;
  }, [notifications]);

  if (typeof document === 'undefined') return null;

  const handleCardClick = (notif) => {
    markAsRead(notif.id);
    onSelectNotification?.(notif);
    onClose?.();
  };

  const handleMarkAll = () => {
    markAsAllReadLocal(notifications, markAsRead);
    onMarkAllAsRead?.(notifications);
  };

  const content = (
    <div
      className={`fixed inset-0 z-[90] ${open ? 'pointer-events-auto' : 'pointer-events-none'}`}
      aria-hidden={!open}
    >
      {/* Backdrop */}
      <div
        className={`absolute inset-0 bg-black/50 backdrop-blur-sm transition-opacity duration-300 ${
          open ? 'opacity-100' : 'opacity-0'
        }`}
        onClick={onClose}
      />

      {/* Panel */}
      <section
        ref={trapRef}
        role="dialog"
        aria-modal="true"
        aria-label="اعلان‌ها"
        className={`absolute glass-panel-strong shadow-2xl flex flex-col overflow-hidden
          inset-x-0 bottom-0 max-h-[85dvh] rounded-t-3xl border-t border-white/10
          lg:inset-y-3 lg:left-auto lg:right-3 lg:bottom-auto lg:top-3 lg:w-96 lg:max-h-[calc(100dvh-1.5rem)] lg:rounded-2xl lg:border
          transition-transform duration-300 ease-out
          ${open
            ? 'translate-y-0 lg:translate-x-0'
            : 'translate-y-full lg:translate-y-0 lg:translate-x-[calc(100%+1rem)]'}`}
      >
        {/* Grab handle (mobile) */}
        <div className="lg:hidden pt-2.5 flex justify-center" aria-hidden="true">
          <span className="w-10 h-1.5 rounded-full bg-white/20" />
        </div>

        {/* Header */}
        <header className="shrink-0 px-4 pt-3 lg:pt-4 pb-3 border-b border-white/10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-linear-to-br from-primary-500/25 to-accent-500/20 grid place-items-center text-primary-300 shrink-0">
              <BellIcon />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="font-bold text-surface-50 text-sm">اعلان‌ها</h2>
                {unreadCount > 0 && (
                  <span className="min-w-5 h-5 px-1.5 grid place-items-center rounded-full bg-primary-500 text-white text-[10px] font-bold tabular-nums">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-surface-500 truncate">
                {notifications.length > 0 ? `${notifications.length} مورد` : 'لیست خالی است'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={toggleSound}
              aria-label={soundEnabled ? 'خاموش کردن صدا' : 'روشن کردن صدا'}
              aria-pressed={soundEnabled}
              title={soundEnabled ? 'صدا روشن' : 'صدا خاموش'}
              className={`p-2 rounded-xl cursor-pointer transition-colors ${
                soundEnabled
                  ? 'text-primary-300 hover:text-primary-200 hover:bg-primary-500/10'
                  : 'text-surface-500 hover:text-surface-300 hover:bg-white/5'
              }`}
            >
              {soundEnabled ? <SoundOnIcon /> : <SoundOffIcon />}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="بستن اعلان‌ها"
              className="p-2 rounded-xl text-surface-400 cursor-pointer hover:text-white hover:bg-white/10 transition-colors"
            >
              <CloseIcon />
            </button>
          </div>
        </header>

        {/* List */}
        <div className="flex-1 min-h-0 overflow-y-auto scrollbar-thin overscroll-contain">
          {notifications.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <EmptyIllustration />
              <p className="text-surface-200 font-medium text-sm">هنوز اعلانی نداری</p>
              <p className="text-surface-500 text-xs mt-1.5 leading-6">
                وقتی در اتاقی که نیستی پیامی برسد، اینجا نمایش داده می‌شود.
              </p>
            </div>
          ) : (
            <>
              {['today', 'yesterday', 'older'].map((group) =>
                grouped[group].length > 0 ? (
                  <div key={group}>
                    <div className="sticky top-0 z-10 px-4 py-1.5 text-[11px] font-medium text-surface-500 bg-surface-950/70 backdrop-blur-md">
                      {group === 'today' ? 'امروز' : group === 'yesterday' ? 'دیروز' : 'قدیمی‌تر'}
                    </div>
                    <ul>
                      {grouped[group].map((notif) => (
                        <li key={notif.id}>
                          <NotificationCard
                            notif={notif}
                            onClick={() => handleCardClick(notif)}
                            onDismiss={() => clearNotification(notif.id)}
                          />
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null
              )}
            </>
          )}
        </div>

        {/* Footer */}
        {notifications.length > 0 && (
          <footer className="shrink-0 px-3 py-2.5 border-t border-white/10 bg-surface-950/40 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleMarkAll}
              disabled={unreadCount === 0}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-primary-400 hover:text-primary-300 disabled:text-surface-600 disabled:cursor-default cursor-pointer transition-colors px-2 py-1.5 rounded-lg hover:bg-primary-500/10 disabled:hover:bg-transparent"
            >
              <CheckAllIcon />
              خواندن همه
            </button>
            <button
              type="button"
              onClick={clearAll}
              className="text-xs text-surface-500 hover:text-red-300 cursor-pointer transition-colors px-2 py-1.5 rounded-lg hover:bg-red-500/10"
            >
              پاک کردن همه
            </button>
          </footer>
        )}
      </section>
    </div>
  );

  return createPortal(content, document.body);
}

function markAsAllReadLocal(notifications, markAsRead) {
  for (const n of notifications) {
    if (!n.read) markAsRead(n.id);
  }
}

function NotificationCard({ notif, onClick, onDismiss }) {
  const preview = notif.type === 'mention' ? 'شما را منشن کرد' : roomLabel(notif);

  return (
    <div
      className={`group relative w-full text-start px-4 py-3 border-b border-white/5 transition-colors cursor-pointer
        ${notif.read ? 'hover:bg-white/5' : 'bg-primary-500/[0.07] hover:bg-primary-500/[0.12]'}
        ${!notif.read ? 'border-s-2 border-s-primary-500' : ''}`}
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick();
        }
      }}
    >
      <div className="flex items-start gap-3">
        <Avatar
          username={notif.title}
          avatarIndex={notif.avatarIndex}
          size="sm"
        />
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <span className={`text-sm font-semibold truncate ${notif.read ? 'text-surface-300' : 'text-white'}`}>
              {notif.title}
            </span>
            <span className="text-[10px] text-surface-500 whitespace-nowrap shrink-0">
              {relativeTime(notif.timestamp)}
            </span>
          </div>
          <p className={`text-[11px] mt-0.5 ${notif.read ? 'text-surface-600' : 'text-primary-300/90'}`}>
            {preview}
          </p>
          {notif.body && (
            <p className={`text-xs mt-1 line-clamp-2 ${notif.read ? 'text-surface-500' : 'text-surface-200'}`}>
              {notif.body}
            </p>
          )}
        </div>
        {!notif.read && (
          <span className="w-2.5 h-2.5 rounded-full bg-primary-500 shrink-0 mt-1.5 animate-pulse-soft" aria-hidden="true" />
        )}
      </div>

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onDismiss?.();
        }}
        aria-label="حذف اعلان"
        className="absolute top-2 end-2 p-1.5 rounded-lg text-surface-500 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 hover:text-white hover:bg-white/10 transition-all cursor-pointer"
      >
        <CloseIcon className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
