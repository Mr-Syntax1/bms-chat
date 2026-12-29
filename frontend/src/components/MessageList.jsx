import { useEffect, useLayoutEffect, useRef, useCallback, useState, useMemo } from 'react';
import { sileo } from 'sileo';
import MessageBubble from './MessageBubble';
import MessageListSkeleton from './MessageListSkeleton';
import PendingUploads from './PendingUploads';
import { BUBBLE_MENU_ICONS, QUICK_REACTIONS, FULL_REACTIONS } from '../lib/bubbleMenuIcons.jsx';
import ContextMenu from './ContextMenu';
import { animateWillChange, clearWillChange } from '../lib/willChange';

// تبدیل تاریخ میلادی به شمسی — formatter یکبار در سطح ماژول ساخته میشود
const PERSIAN_DATE_FORMATTER = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
  year: 'numeric',
  month: 'long',
  day: 'numeric'
});

function toPersianDate(date) {
  return PERSIAN_DATE_FORMATTER.format(date);
}

// فرمتدهی جداکننده تاریخ (مشابه تلگرام)
function formatDateSeparator(date) {
  if (!date) return '';
  const d = new Date(date);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const msgDate = new Date(d.getFullYear(), d.getMonth(), d.getDate());

  if (msgDate.getTime() === today.getTime()) {
    return 'امروز';
  } else if (msgDate.getTime() === yesterday.getTime()) {
    return 'دیروز';
  } else {
    return toPersianDate(d);
  }
}

// چک کردن اینکه آیا باید جداکننده تاریخ نمایش داده شود
function shouldShowDateSeparator(currentMsg, prevMsg) {
  if (!prevMsg) return true;
  const currDate = currentMsg.createdAt ? new Date(currentMsg.createdAt) : new Date();
  const prevDate = prevMsg.createdAt ? new Date(prevMsg.createdAt) : new Date();

  const currDay = new Date(currDate.getFullYear(), currDate.getMonth(), currDate.getDate());
  const prevDay = new Date(prevDate.getFullYear(), prevDate.getMonth(), prevDate.getDate());

  return currDay.getTime() !== prevDay.getTime();
}

// کامپوننت جداکننده تاریخ (مشابه پیام سیستم)
function DateSeparator({ label }) {
  return (
    <div className="flex justify-center my-4 animate-fade-in">
      <span className="px-4 py-1.5 rounded-full text-xs font-medium bg-surface-800/80 text-surface-400 border border-surface-700/50 shadow-sm backdrop-blur-sm whitespace-nowrap">
        {label}
      </span>
    </div>
  );
}

function UnreadDivider({ count }) {
  const label = count > 0
    ? `شما ${count.toLocaleString('fa-IR')} پیام ناخوانده دارید`
    : 'پیام‌های ناخوانده';
  return (
    <div
      data-unread-divider="true"
      className="flex items-center justify-center gap-2 my-4 animate-fade-in"
      role="status"
      aria-live="polite"
    >
      <span className="h-px flex-1 max-w-28 bg-primary-400/35" aria-hidden="true" />
      <span className="rounded-full border border-primary-400/30 bg-primary-500/10 px-3 py-1 text-[11px] font-semibold text-primary-200 shadow-sm whitespace-nowrap">
        {label}
      </span>
      <span className="h-px flex-1 max-w-28 bg-primary-400/35" aria-hidden="true" />
    </div>
  );
}

// نشانگر بارگذاری پیام‌های قدیمی‌تر — سبک و هماهنگ با هویت بصری BMS
function OlderMessagesLoader({ label = 'در حال بارگذاری پیام‌های قدیمی‌تر' }) {
  return (
    <div className="flex items-center justify-center py-2 animate-fade-in" role="status" aria-live="polite">
      <span className="inline-flex items-center gap-2 rounded-full border border-white/[0.06] bg-[#111114]/90 px-3 py-1.5 text-[11px] font-medium text-surface-400 shadow-sm">
        <span className="msg-loading-dots" aria-hidden="true">
          <span />
          <span />
          <span />
        </span>
        {label}
      </span>
    </div>
  );
}

export default function MessageList({
  messages,
  currentUsername,
  onDeleteMessage,
  onEditMessage,
  onReactToMessage,
  onReply,
  currentUserId,
  hasMore = false,
  loadingOlder = false,
  olderError = null,
  onLoadOlder,
  loadingMessages = false,
  roomName = null,
  unreadInfo = null,
}) {
  const messagesEndRef = useRef(null);
  const containerRef = useRef(null);
  const [showScrollButton, setShowScrollButton] = useState(false);
  const [isAtBottom, setIsAtBottom] = useState(true);
  const [dismissedUnreadKey, setDismissedUnreadKey] = useState(null);
  const [unreadJumpedKey, setUnreadJumpedKey] = useState(null);

  const activeUnread = unreadInfo && unreadInfo.room === roomName && unreadInfo.firstUnreadId
    ? unreadInfo
    : null;
  const unreadKey = activeUnread
    ? `${activeUnread.room}|${activeUnread.firstUnreadId}|${activeUnread.count}`
    : null;
  const unreadDismissed = Boolean(unreadKey && dismissedUnreadKey === unreadKey);
  const showUnread = Boolean(activeUnread && !unreadDismissed);

  // استیتهای کادر شناور تاریخ
  const [floatingDate, setFloatingDate] = useState('');
  const [isFloatingVisible, setIsFloatingVisible] = useState(false);
  const scrollTimeoutRef = useRef(null);
  const dateObserverRef = useRef(null);
  const dateRefsRef = useRef(new Map());

  // منوی context سراسری — فقط یک نمونه برای تمام پیامها
  const [contextMenu, setContextMenu] = useState(null);
  const [editSignalId, setEditSignalId] = useState(null);

  const openContextMenu = useCallback((messageId, x, y, anchor) => {
    setContextMenu({ messageId, x, y, anchor });
  }, []);
  const closeContextMenu = useCallback(() => setContextMenu(null), []);

  // تشخیص «پیام خودم» باید ID-based باشد؛ نام کاربری در Settings قابل تغییر است.
  const isMineMessage = useCallback((msg) => {
    if (!msg) return false;

    const senderId = msg.senderId ?? msg.userId;
    if (senderId != null && currentUserId != null) {
      return String(senderId) === String(currentUserId);
    }

    // فقط برای پیام‌های قدیمی که senderId ندارند
    if (currentUsername && msg.sender) {
      return msg.sender === currentUsername;
    }

    return false;
  }, [currentUserId, currentUsername]);

  const handleCopy = useCallback(async (msg) => {
    const text = msg?.text ?? '';
    try {
      await navigator.clipboard.writeText(text);
      sileo.success({ title: 'پیام کپی شد', duration: 1200 });

    } catch {
      sileo.error({ title: 'کپی ناموفق بود', duration: 1500 });
    }
  }, []);

  // فلش سفید روی پیام هدف هنگام پاسخ (مشابه تلگرام)
  const [flashState, setFlashState] = useState(null);

  useEffect(() => {
    if (!flashState) return undefined;
    const timer = setTimeout(() => setFlashState(null), 1000);
    return () => clearTimeout(timer);
  }, [flashState]);

  const triggerFlash = useCallback((id) => {
    if (!id) return;
    setFlashState((prev) => ({ id: String(id), n: (prev?.n ?? 0) + 1 }));
  }, []);

  const handleReply = useCallback((msg) => {
    // پیام‌های واقعی `id` دارند؛ برخی مسیرها فقط `_id` می‌دهند
    triggerFlash(msg?.id ?? msg?._id);
    onReply?.(msg);
  }, [onReply, triggerFlash]);

  const handleJumpToReply = useCallback((targetId) => {
    // 1) چشمک زدن پیام هدف
    setFlashState(prev => ({ id: targetId, n: (prev?.n ?? 0) + 1 }));
    setTimeout(() => setFlashState(null), 1000);

    // 2) اسکرول به پیام هدف
    const el = document.querySelector(`[data-flash-id="${targetId}"]`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, []);

  const handleReact = useCallback((msg, emoji) => {
    onReactToMessage?.(msg.id, emoji);
  }, [onReactToMessage]);

  const menuItems = useMemo(() => {
    if (!contextMenu) return [];
    const id = contextMenu.messageId;
    const msg = messages.find((m) => (m.id || m._id) === id);
    if (!msg || msg.type === 'system') return [];
    const mine = isMineMessage(msg);
    const items = [
      { label: 'کپی پیام', icon: BUBBLE_MENU_ICONS.copy, onClick: () => handleCopy(msg) },
      { label: 'پاسخ', icon: BUBBLE_MENU_ICONS.reply, onClick: () => handleReply(msg) },
      { type: 'reactions', emojis: QUICK_REACTIONS, moreEmojis: FULL_REACTIONS, onSelect: (emoji) => handleReact(msg, emoji) },
      { label: 'حذف برای من', icon: BUBBLE_MENU_ICONS.delete, danger: true, onClick: () => onDeleteMessage?.(id, false) },
    ];
    if (mine) {
      if (msg.type !== 'file') {
        items.splice(3, 0, {
          label: 'ویرایش',
          icon: BUBBLE_MENU_ICONS.edit,
          onClick: () => {
            setEditSignalId((prev) => ({ id, n: (prev?.n ?? 0) + 1 }));
          },
        });
      }
      items.push({
        label: 'حذف برای همه',
        icon: BUBBLE_MENU_ICONS.deleteEveryone,
        danger: true,
        onClick: () => onDeleteMessage?.(id, true),
      });
    }
    return items;
  }, [contextMenu, messages, onDeleteMessage, handleCopy, handleReply, handleReact, isMineMessage]);

  const scrollToBottom = useCallback((smooth = true) => {
    if (containerRef.current) {
      containerRef.current.scrollTo({
        top: containerRef.current.scrollHeight,
        behavior: smooth ? 'smooth' : 'auto',
      });
    }
  }, []);

  const jumpToUnread = useCallback((smooth = true) => {
    const root = containerRef.current;
    if (!root) return false;
    const target = root.querySelector('[data-unread-divider="true"]')
      || (activeUnread?.firstUnreadId
        ? root.querySelector(`[data-flash-id="${activeUnread.firstUnreadId}"]`)
        : null);
    if (!target) return false;
    target.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'center' });
    return true;
  }, [activeUnread]);

  // در ورود به اتاقی که پیام ناخوانده دارد، مثل تلگرام روی اولین پیام ناخوانده می‌ایستیم
  useEffect(() => {
    if (!unreadKey || unreadDismissed) return undefined;
    if (unreadJumpedKey === unreadKey) return undefined;
    const raf = requestAnimationFrame(() => {
      const moved = jumpToUnread(false);
      setUnreadJumpedKey(unreadKey);
      if (moved) {
        setIsAtBottom(false);
        setShowScrollButton(true);
      } else {
        scrollToBottom(false);
      }
    });
    return () => cancelAnimationFrame(raf);
  }, [unreadKey, unreadDismissed, unreadJumpedKey, messages.length, jumpToUnread, scrollToBottom]);

  // IntersectionObserver for the floating date badge (no layout thrash) (no layout thrash)
  const setupDateObserver = useCallback(() => {
    if (dateObserverRef.current) return;
    const root = containerRef.current;
    if (!root || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length) {
          const label = dateRefsRef.current.get(visible[0].target) || '';
          if (label) {
            setFloatingDate(label);
            setIsFloatingVisible(true);
            if (scrollTimeoutRef.current) clearTimeout(scrollTimeoutRef.current);
            scrollTimeoutRef.current = setTimeout(() => setIsFloatingVisible(false), 1000);
          }
        }
      },
      { root, rootMargin: '0px 0px -95% 0px', threshold: 0 }
    );
    dateObserverRef.current = observer;
    dateRefsRef.current.forEach((_, el) => observer.observe(el));
  }, []);

  const registerDateRef = useCallback((el, label) => {
    if (!el) return;
    dateRefsRef.current.set(el, label);
    dateObserverRef.current?.observe(el);
  }, []);

  const scrollRafRef = useRef(null);
  const loadLockRef = useRef(false);
  const pendingPrependRef = useRef(null);
  const prevFirstIdRef = useRef(null);

  const maybeLoadOlder = useCallback(() => {
    if (!hasMore || loadingOlder || loadLockRef.current) return;
    const el = containerRef.current;
    if (!el) return;
    loadLockRef.current = true;
    pendingPrependRef.current = {
      height: el.scrollHeight,
      top: el.scrollTop,
    };
    Promise.resolve(onLoadOlder?.()).finally(() => {
      loadLockRef.current = false;
    });
  }, [hasMore, loadingOlder, onLoadOlder]);

  const handlePendingAdded = useCallback(() => {
    if (isAtBottom) scrollToBottom(true);
  }, [isAtBottom, scrollToBottom]);

  const handleScroll = useCallback(() => {
    if (scrollRafRef.current) return;
    scrollRafRef.current = requestAnimationFrame(() => {
      scrollRafRef.current = null;
      const el = containerRef.current;
      if (!el) return;
      const threshold = 80;
      const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < threshold;
      setIsAtBottom(atBottom);
      setShowScrollButton(!atBottom);
      if (atBottom) {
        if (activeUnread && !unreadDismissed && unreadKey) setDismissedUnreadKey(unreadKey);
        setIsFloatingVisible(false);
        if (scrollTimeoutRef.current) clearTimeout(scrollTimeoutRef.current);
      }
      if (pendingPrependRef.current) pendingPrependRef.current.top = el.scrollTop;
      if (el.scrollTop < 140) maybeLoadOlder();
    });
  }, [maybeLoadOlder, activeUnread, unreadDismissed, unreadKey]);

  // با رسیدن پیام‌های قدیمی‌تر، موقعیت اسکرول فعلی کاربر حفظ می‌شود
  useLayoutEffect(() => {
    const el = containerRef.current;
    const firstId = messages[0]?.id ?? null;
    if (!el) {
      prevFirstIdRef.current = firstId;
      return;
    }
    const pending = pendingPrependRef.current;
    if (pending && firstId && prevFirstIdRef.current && firstId !== prevFirstIdRef.current) {
      const delta = el.scrollHeight - pending.height;
      if (delta > 0) el.scrollTop = pending.top + delta;
      pendingPrependRef.current = null;
    }
    prevFirstIdRef.current = firstId;
  }, [messages]);

  useEffect(() => {
    if (!loadingOlder && pendingPrependRef.current) {
      pendingPrependRef.current = null;
    }
  }, [loadingOlder]);

  useEffect(() => {
    return () => {
      if (scrollTimeoutRef.current) clearTimeout(scrollTimeoutRef.current);
      if (scrollRafRef.current) cancelAnimationFrame(scrollRafRef.current);
      dateObserverRef.current?.disconnect();
      dateObserverRef.current = null;
    };
  }, []);

  const hasUnreadAnchor = Boolean(
    activeUnread
    && messages.some((m) => String(m.id ?? m._id) === String(activeUnread.firstUnreadId))
  );
  const pendingUnreadJump = Boolean(
    showUnread && hasUnreadAnchor && unreadJumpedKey !== unreadKey
  );

  useEffect(() => {
    if (pendingUnreadJump) return;
    if (isAtBottom) {
      scrollToBottom(false);
    } else {
      setTimeout(() => setShowScrollButton(true), 0);
    }
  }, [messages.length, isAtBottom, scrollToBottom, pendingUnreadJump]);

  useEffect(() => {
    if (pendingUnreadJump) return;
    scrollToBottom(false);
  }, [scrollToBottom, pendingUnreadJump]);

  // گروهبندی پیامها بر اساس تاریخ و اضافه کردن جداکنندهها — فرمت تاریخ یکبار در هر پیام
  const messagesWithSeparators = useMemo(() => {
    if (!messages.length) return [];

    const result = [];

    messages.forEach((msg, i) => {
      const prev = messages[i - 1];
      const showSeparator = shouldShowDateSeparator(msg, prev);
      const dateLabel = msg.createdAt ? formatDateSeparator(msg.createdAt) : 'امروز';

      if (showSeparator) {
        result.push({
          type: 'date-separator',
          id: `separator-${i}`,
          label: dateLabel,
        });
      }

      if (activeUnread && String(msg.id ?? msg._id) === String(activeUnread.firstUnreadId)) {
        result.push({
          type: 'unread-divider',
          id: `unread-${i}`,
          count: activeUnread.count,
        });
      }

      // گروه‌بندی هدر پیام‌ها بر اساس ID (نه نام قابل‌تغییر)
      const sameSender = prev && (
        (prev.senderId != null && msg.senderId != null)
          ? String(prev.senderId) === String(msg.senderId)
          : prev.sender === msg.sender
      );

      result.push({
        type: 'message',
        ...msg,
        dateLabel,
        showHeader: !prev || !sameSender,
      });
    });

    return result;
  }, [messages, activeUnread]);

  // observe date markers after rows render
  useEffect(() => {
    dateObserverRef.current?.disconnect();
    dateObserverRef.current = null;
    dateRefsRef.current.clear();
    setupDateObserver();
    return () => {
      dateObserverRef.current?.disconnect();
      dateObserverRef.current = null;
    };
  }, [messagesWithSeparators, setupDateObserver]);

  return (
    <div className="relative flex-1 min-h-0 flex flex-col">

      {/* کادر شناور تاریخ (مشابه تلگرام) */}
      <div
        onTransitionStart={animateWillChange}
        onTransitionEnd={clearWillChange}
        className={`date-floating-badge absolute top-3 left-1/2 ml-1 -translate-x-1/2 z-20 transition-all duration-300 pointer-events-none ${isFloatingVisible
          ? 'opacity-100 -translate-y-0'
          : 'opacity-0 -translate-y-2'}`}>

        <div className="px-4 py-1.5 rounded-full bg-surface-800/90 backdrop-blur-md border border-white/10 shadow-lg text-xs font-medium text-surface-200 whitespace-nowrap">
          {floatingDate}
        </div>
      </div>

      <div
        ref={containerRef}
        onScroll={handleScroll}
        className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 sm:p-4 space-y-3 bg-surface-900/30 scrollbar-thin lg:px-8 xl:px-12"
        style={{ WebkitOverflowScrolling: 'touch' }}
      >
        {loadingMessages && messages.length === 0 && (
          <div className="h-full animate-fade-in">
            <MessageListSkeleton />
          </div>
        )}

        {!loadingMessages && messages.length > 0 && (
          <div className="pt-1">
            {loadingOlder ? (
              <OlderMessagesLoader />
            ) : olderError ? (
              <div className="flex items-center justify-center py-2 animate-fade-in">
                <button
                  type="button"
                  onClick={() => {
                    if (!loadLockRef.current) maybeLoadOlder();
                  }}
                  className="inline-flex items-center gap-2 rounded-full border border-red-500/20 bg-red-500/10 px-3 py-1.5 text-[11px] text-red-200 hover:bg-red-500/15 transition-colors cursor-pointer"
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h5M20 20v-5h-5M5.6 9A8 8 0 0119 12M18.4 15A8 8 0 015 12" />
                  </svg>
                  بارگذاری ناموفق بود — تلاش دوباره
                </button>
              </div>
            ) : !hasMore ? (
              <div className="flex items-center justify-center py-2">
                <span className="rounded-full border border-white/[0.05] bg-white/[0.02] px-3 py-1 text-[10px] text-surface-500">
                  ابتدای گفتگو
                </span>
              </div>
            ) : (
              <div className="h-2" aria-hidden="true" />
            )}
          </div>
        )}

        {!loadingMessages && messagesWithSeparators.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full py-12 text-center animate-fade-in">
            <div className="relative w-20 h-20 rounded-2xl bg-linear-to-br from-primary-500/20 to-accent-500/20 flex items-center justify-center mb-6 animate-pulse-soft">
              <div className="absolute inset-0 rounded-2xl bg-linear-to-br from-primary-500/30 to-accent-500/30 blur-xl -z-10" />
              <svg className="w-10 h-10 text-primary-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-surface-50 mb-1">هنوز پیامی نیست</h3>
            <p className="text-surface-400 text-sm">اولین کسی باشید که پیام میفرستد!</p>
            <div className="mt-6 flex items-center gap-2 text-xs text-surface-500">
              <span className="px-3 py-1.5 rounded-full bg-surface-800/50 border border-white/5">Enter برای ارسال</span>
            </div>
          </div>
        )}

        {messagesWithSeparators.map((item) => {
          if (item.type === 'date-separator') {
            return <DateSeparator key={item.id} label={item.label} />;
          }
          if (item.type === 'unread-divider') {
            return showUnread ? <UnreadDivider key={item.id} count={item.count} /> : null;
          }

          return (
            <div
              key={item.id}
              className="message-row"
              data-message-date={item.dateLabel}
              data-flash-id={item.id ?? item._id}
              ref={(el) => registerDateRef(el, item.dateLabel)}
            >
              <MessageBubble
                msg={item}
                currentUserId={currentUserId}
                isMine={isMineMessage(item)}
                showHeader={item.showHeader}
                onDeleteMessage={onDeleteMessage}
                onEditMessage={onEditMessage}
                onOpenContextMenu={openContextMenu}
                onReact={onReactToMessage}
                editSignal={editSignalId?.id === item.id ? editSignalId.n : 0}
                onJumpToReply={handleJumpToReply}
                flashSignal={flashState && flashState.id === String(item.id ?? item._id) ? flashState.n : 0}
              />
            </div>
          );
        })}

        <PendingUploads roomName={roomName} onAdded={handlePendingAdded} />

        <div ref={messagesEndRef} />
      </div>

      {showUnread && (
        <button
          type="button"
          onClick={() => {
            const moved = jumpToUnread(true);
            if (!moved) scrollToBottom(true);
            if (unreadKey) setDismissedUnreadKey(unreadKey);
          }}
          className="absolute bottom-6 left-1/2 -translate-x-1/2 z-10 inline-flex items-center gap-2 rounded-full bg-linear-to-r from-primary-600 to-primary-700 px-4 py-2.5 text-xs font-bold text-white shadow-xl shadow-primary-950/40 ring-1 ring-white/15 transition-all duration-200 hover:brightness-110 active:scale-95 cursor-pointer animate-fade-in"
          aria-label={`رفتن به پیام‌های ناخوانده (${activeUnread.count})`}
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
          </svg>
          <span>{activeUnread.count.toLocaleString('fa-IR')} پیام ناخوانده</span>
        </button>
      )}

      {showScrollButton && !showUnread && (
        <button
          onClick={() => {
            scrollToBottom();
            setShowScrollButton(false);
          }}
          className="go-to-latest-btn absolute bottom-6 left-1/2 -translate-x-1/2 z-10 btn-primary rounded-full p-3 shadow-xl animate-bounce-soft cursor-pointer transition-all duration-200 hover:shadow-primary-500/50 active:scale-95"
          onAnimationStart={animateWillChange}
          onAnimationEnd={clearWillChange}
          aria-label="اسکرول به پایین"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
          </svg>
        </button>
      )}

      {/* منوی context سراسری — فقط زمانی که باز است document listenerها ثبت میشوند */}
      <ContextMenu
        x={contextMenu?.x ?? null}
        y={contextMenu?.y ?? null}
        anchor={contextMenu?.anchor ?? null}
        items={menuItems}
        onClose={closeContextMenu}
      />
    </div>
  );
}
