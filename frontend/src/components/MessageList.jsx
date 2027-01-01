import { useEffect, useLayoutEffect, useRef, useCallback, useState, useMemo } from 'react';
import { sileo } from 'sileo';
import MessageBubble from './MessageBubble';
import MessageListSkeleton from './MessageListSkeleton';
import PendingUploads from './PendingUploads';
import { BUBBLE_MENU_ICONS, QUICK_REACTIONS, FULL_REACTIONS } from '../lib/bubbleMenuIcons.jsx';
import ContextMenu from './ContextMenu';
import { animateWillChange, clearWillChange } from '../lib/willChange';

// تبدیل تاریخ میلادی به شمسی — formatter یکبار در سطح ماژول ساخته می‌شود
const PERSIAN_DATE_FORMATTER = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
  year: 'numeric',
  month: 'long',
  day: 'numeric'
});

const OVERSCAN_PX = 600;
const DEFAULT_VIEWPORT_HEIGHT = 600;

function estimateRowHeight(row) {
  if (row.type === 'date-separator') return 64;
  if (row.type === 'unread-divider') return 56;
  const msg = row.msg;
  if (!msg) return 72;
  if (msg.type === 'file') {
    const fileType = msg.fileType || '';
    const ext = msg.fileName?.split('.').pop()?.toLowerCase();
    let height = 96;
    if (fileType.startsWith('image/')) height = 300;
    else if (fileType.startsWith('video/') || ['mp4', 'webm', 'mov', 'm4v', 'ogv'].includes(ext)) height = 260;
    else if (fileType.startsWith('audio/') || ['mp3', 'ogg', 'm4a', 'wav', 'webm'].includes(ext)) height = 120;
    if (msg.replyPreview) height += 54;
    return height;
  }
  return msg.replyPreview ? 126 : 72;
}

function findStartIndex(offsets, target) {
  let low = 0;
  let high = offsets.length - 2;
  let result = 0;
  while (low <= high) {
    const mid = (low + high) >> 1;
    if (offsets[mid + 1] > target) {
      result = mid;
      high = mid - 1;
    } else {
      low = mid + 1;
    }
  }
  return Math.max(0, Math.min(result, offsets.length - 2));
}

function findEndIndex(offsets, target) {
  let low = 0;
  let high = offsets.length - 2;
  let result = offsets.length - 2;
  while (low <= high) {
    const mid = (low + high) >> 1;
    if (offsets[mid] < target) {
      result = mid;
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }
  return Math.max(0, Math.min(result, offsets.length - 2));
}

function findRowIndexForOffset(offsets, offset) {
  if (offsets.length < 2) return -1;
  const count = offsets.length - 1;
  const clamped = Math.max(0, Math.min(offset, offsets[count] - 0.01));
  let low = 0;
  let high = count - 1;
  while (low <= high) {
    const mid = (low + high) >> 1;
    if (offsets[mid + 1] > clamped) {
      if (offsets[mid] <= clamped || mid === 0) return mid;
      high = mid - 1;
    } else {
      low = mid + 1;
    }
  }
  return Math.max(0, Math.min(count - 1, low));
}

// کامپوننت جداکننده تاریخ (مشابه پیام سیستم)
function DateSeparator({ label }) {
  return (
    <div className="flex items-center justify-center gap-3 py-3.5 animate-fade-in">
      <span className="h-px w-12 bg-linear-to-r from-transparent to-primary-400/35 sm:w-20" aria-hidden="true" />
      <span className="chat-date-separator inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-[11px] font-semibold">
        <svg className="h-3.5 w-3.5 opacity-70" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.9} d="M8 3v3m8-3v3M4 8h16M5 6h14a1 1 0 011 1v13a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1z" />
        </svg>
        {label}
      </span>
      <span className="h-px w-12 bg-linear-to-l from-transparent to-primary-400/35 sm:w-20" aria-hidden="true" />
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
      className="flex items-center justify-center gap-3 py-4 animate-fade-in"
      role="status"
      aria-live="polite"
    >
      <span className="h-px max-w-32 flex-1 bg-linear-to-r from-transparent to-primary-400/55" aria-hidden="true" />
      <span className="chat-unread-badge inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-semibold">
        <svg className="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
        </svg>
        {label}
      </span>
      <span className="h-px max-w-32 flex-1 bg-linear-to-l from-transparent to-primary-400/55" aria-hidden="true" />
    </div>
  );
}

function OlderMessagesLoader({ label = 'در حال بارگذاری پیام‌های قدیمی‌تر' }) {
  return (
    <div className="flex items-center justify-center py-2 animate-fade-in" role="status" aria-live="polite">
      <span className="chat-info-pill inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[11px] font-medium">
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
  const listRef = useRef(null);
  const [showScrollButton, setShowScrollButton] = useState(false);
  const isAtBottomRef = useRef(true);
  const [dismissedUnreadKey, setDismissedUnreadKey] = useState(null);
  const [unreadJumpedKey, setUnreadJumpedKey] = useState(null);

  const activeUnread = unreadInfo && unreadInfo.room === roomName && unreadInfo.firstUnreadId
    ? unreadInfo
    : null;
  const activeUnreadRef = useRef(null);
  useEffect(() => {
    activeUnreadRef.current = activeUnread;
  }, [activeUnread]);
  const unreadKey = activeUnread
    ? `${activeUnread.room}|${activeUnread.firstUnreadId}|${activeUnread.count}`
    : null;
  const unreadDismissed = Boolean(unreadKey && dismissedUnreadKey === unreadKey);
  const showUnread = Boolean(activeUnread && !unreadDismissed);

  // استیت‌های کادر شناور تاریخ
  const [floatingDate, setFloatingDate] = useState('');
  const floatingDateRef = useRef('');
  const [isFloatingVisible, setIsFloatingVisible] = useState(false);
  const isFloatingVisibleRef = useRef(false);
  const scrollTimeoutRef = useRef(null);

  // منوی context سراسری — فقط یک نمونه برای تمام پیام‌ها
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
  const flashTimerRef = useRef(null);

  useEffect(() => {
    if (!flashState) return undefined;
    clearTimeout(flashTimerRef.current);
    flashTimerRef.current = setTimeout(() => setFlashState(null), 1000);
    return () => clearTimeout(flashTimerRef.current);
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

  const scrollToRowOffset = useCallback((offset, smooth, center = true) => {
    const root = containerRef.current;
    if (!root) return false;
    const viewportHeight = root.clientHeight || DEFAULT_VIEWPORT_HEIGHT;
    const target = listTopRef.current + offset - (center ? Math.max(0, (viewportHeight - estimateRowHeight({ type: 'message' })) / 2) : 0);
    root.scrollTo({ top: Math.max(0, target), behavior: smooth ? 'smooth' : 'auto' });
    return true;
  }, []);

  const handleJumpToReply = useCallback((targetId) => {
    if (!targetId) return;
    const target = String(targetId);
    const rows = rowsRef.current;
    const index = rows.findIndex((row) => row.type === 'message'
      && String(row.msg?.id ?? row.msg?._id ?? '') === target);
    if (index !== -1) {
      scrollToRowOffset(offsetsRef.current[index] ?? 0, true, true);
      requestAnimationFrame(() => {
        setFlashState((prev) => ({ id: target, n: (prev?.n ?? 0) + 1 }));
      });
      return;
    }
    const el = document.querySelector(`[data-flash-id="${targetId}"]`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [scrollToRowOffset]);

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
    const rows = rowsRef.current;
    const offsets = offsetsRef.current;
    const active = activeUnreadRef.current;
    let index = rows.findIndex((row) => row.type === 'unread-divider');
    if (index === -1 && active?.firstUnreadId) {
      index = rows.findIndex((row) => row.type === 'message'
        && String(row.msg?.id ?? row.msg?._id ?? '') === String(active.firstUnreadId));
    }
    if (index === -1) return false;
    return scrollToRowOffset(offsets[index] ?? 0, smooth, true);
  }, [scrollToRowOffset]);

  // در ورود به اتاقی که پیام ناخوانده دارد، مثل تلگرام روی اولین پیام ناخوانده می‌ایستیم
  useEffect(() => {
    if (!unreadKey || unreadDismissed) return undefined;
    if (unreadJumpedKey === unreadKey) return undefined;
    const raf = requestAnimationFrame(() => {
      const moved = jumpToUnread(false);
      setUnreadJumpedKey(unreadKey);
      if (moved) {
        isAtBottomRef.current = false;
        setShowScrollButton(true);
      } else {
        scrollToBottom(false);
      }
    });
    return () => cancelAnimationFrame(raf);
  }, [unreadKey, unreadDismissed, unreadJumpedKey, messages.length, jumpToUnread, scrollToBottom]);

  const scrollRafRef = useRef(null);
  const loadLockRef = useRef(false);
  const pendingPrependRef = useRef(null);
  const prevFirstIdRef = useRef(null);
  const prependCommitRef = useRef(false);

  // اندازه‌گیری مجازی‌سازی پیام‌ها
  const heightsRef = useRef(new Map());
  const [measureVersion, setMeasureVersion] = useState(0);
  const measureRafRef = useRef(null);
  const rowObserverRef = useRef(null);
  const rowElementsRef = useRef(new Map());
  const anchorRef = useRef(null);
  const [viewportHeight, setViewportHeight] = useState(
    () => (typeof window !== 'undefined' ? window.innerHeight : DEFAULT_VIEWPORT_HEIGHT)
  );
  const [scrollTop, setScrollTop] = useState(0);
  const [listTop, setListTop] = useState(0);
  const listTopRef = useRef(0);

  // گروه‌بندی پیام‌ها بر اساس تاریخ و اضافه کردن جداکننده‌ها — ارجاع آبجکت پیام حفظ می‌شود
  const rows = useMemo(() => {
    if (!messages.length) return [];

    const result = [];
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const todayTime = today.getTime();
    const yesterdayTime = yesterday.getTime();

    let prevDayTime = null;
    let currentDateLabel = 'امروز';
    let prevMsg = null;
    let lastMessageRowIndex = -1;

    for (let i = 0; i < messages.length; i += 1) {
      const msg = messages[i];
      const created = msg.createdAt ? new Date(msg.createdAt) : now;
      const dayTime = new Date(created.getFullYear(), created.getMonth(), created.getDate()).getTime();
      const dayChanged = dayTime !== prevDayTime;

      if (dayChanged) {
        currentDateLabel = dayTime === todayTime
          ? 'امروز'
          : dayTime === yesterdayTime
            ? 'دیروز'
            : PERSIAN_DATE_FORMATTER.format(created);
        result.push({
          type: 'date-separator',
          id: `sep-${dayTime}`,
          key: `sep-${dayTime}`,
          label: currentDateLabel,
          dateLabel: currentDateLabel,
        });
        prevDayTime = dayTime;
        prevMsg = null;
      }

      if (activeUnread && !unreadDismissed && String(msg.id ?? msg._id) === String(activeUnread.firstUnreadId)) {
        result.push({
          type: 'unread-divider',
          id: `unread-${activeUnread.firstUnreadId}`,
          key: `unread-${activeUnread.firstUnreadId}`,
          count: activeUnread.count,
          dateLabel: currentDateLabel,
        });
      }

      const sameSender = prevMsg && (
        (prevMsg.senderId != null && msg.senderId != null)
          ? String(prevMsg.senderId) === String(msg.senderId)
          : prevMsg.sender === msg.sender
      );

      if (lastMessageRowIndex !== -1 && !sameSender) {
        result[lastMessageRowIndex].isGroupEnd = true;
      }

      const rowKey = msg.id ?? msg._id ?? `idx-${i}`;
      result.push({
        type: 'message',
        id: rowKey,
        key: rowKey,
        msg,
        dateLabel: currentDateLabel,
        showHeader: !sameSender,
        isGroupEnd: false,
      });
      lastMessageRowIndex = result.length - 1;
      prevMsg = msg;
    }

    if (lastMessageRowIndex !== -1) {
      result[lastMessageRowIndex].isGroupEnd = true;
    }

    return result;
  }, [messages, activeUnread, unreadDismissed]);

  const rowsRef = useRef(rows);

  const offsets = useMemo(() => {
    const result = new Array(rows.length + 1);
    result[0] = 0;
    let total = 0;
    for (let i = 0; i < rows.length; i += 1) {
      const key = rows[i].key;
      // eslint-disable-next-line react-hooks/refs
      const measured = heightsRef.current.get(key);
      total += measured != null ? measured : estimateRowHeight(rows[i]);
      result[i + 1] = total;
    }
    return result;
    // measureVersion باعث بازمحاسبه‌ی ارتفاع‌های اندازه‌گیری‌شده می‌شود
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, measureVersion]);

  const offsetsRef = useRef(offsets);
  const totalHeight = offsets[offsets.length - 1] || 0;

  useLayoutEffect(() => {
    // eslint-disable-next-line react-hooks/immutability
    rowsRef.current = rows;
    // eslint-disable-next-line react-hooks/immutability
    offsetsRef.current = offsets;
    // eslint-disable-next-line react-hooks/immutability
    listTopRef.current = listTop;
  }, [rows, offsets, listTop]);

  const effectiveScrollTopBase = Math.max(0, scrollTop - listTop);

  // هنگام اضافه‌شدن پیام‌های قدیمی‌تر، برش رندرشده باید از همان ابتدا با
  // موقعیت جبران‌شده محاسبه شود تا یک فریم محتوای اشتباه mount/unmount نشود.
  const firstMessageId = messages[0]?.id ?? messages[0]?._id ?? null;
  /* eslint-disable react-hooks/refs */
  const pendingPrepend = pendingPrependRef.current;
  const prependDelta = pendingPrepend
    && prevFirstIdRef.current
    && firstMessageId !== prevFirstIdRef.current
    && pendingPrepend.listTotal != null
    ? Math.max(0, totalHeight - pendingPrepend.listTotal)
    : 0;
  /* eslint-enable react-hooks/refs */

  const effectiveScrollTop = effectiveScrollTopBase + prependDelta;
  const startIndex = rows.length ? findStartIndex(offsets, effectiveScrollTop - OVERSCAN_PX) : 0;
  const endIndex = rows.length
    ? Math.min(rows.length - 1, findEndIndex(offsets, effectiveScrollTop + viewportHeight + OVERSCAN_PX))
    : -1;
  const visibleRows = startIndex <= endIndex ? rows.slice(startIndex, endIndex + 1) : [];

  const scheduleMeasureUpdate = useCallback(() => {
    if (measureRafRef.current) return;
    measureRafRef.current = requestAnimationFrame(() => {
      measureRafRef.current = null;
      setMeasureVersion((v) => v + 1);
    });
  }, []);

  const maybeLoadOlder = useCallback(() => {
    if (!hasMore || loadingOlder || loadLockRef.current) return;
    const el = containerRef.current;
    if (!el) return;
    loadLockRef.current = true;
    pendingPrependRef.current = {
      height: el.scrollHeight,
      top: el.scrollTop,
      listTotal: offsetsRef.current[offsetsRef.current.length - 1] || 0,
    };
    anchorRef.current = null;
    Promise.resolve(onLoadOlder?.()).finally(() => {
      loadLockRef.current = false;
    });
  }, [hasMore, loadingOlder, onLoadOlder]);

  const handlePendingAdded = useCallback(() => {
    if (isAtBottomRef.current) scrollToBottom(true);
  }, [scrollToBottom]);

  const handleScroll = useCallback(() => {
    if (scrollRafRef.current) return;
    scrollRafRef.current = requestAnimationFrame(() => {
      scrollRafRef.current = null;
      const el = containerRef.current;
      if (!el) return;
      const threshold = 80;
      const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < threshold;
      isAtBottomRef.current = atBottom;
      setShowScrollButton(!atBottom);
      setScrollTop((prev) => (Math.abs(prev - el.scrollTop) < 1 ? prev : el.scrollTop));
      if (atBottom) {
        const active = activeUnreadRef.current;
        if (active && !unreadDismissed && unreadKey) setDismissedUnreadKey(unreadKey);
        if (isFloatingVisibleRef.current) {
          isFloatingVisibleRef.current = false;
          setIsFloatingVisible(false);
        }
        if (scrollTimeoutRef.current) clearTimeout(scrollTimeoutRef.current);
      } else {
        const rows = rowsRef.current;
        const offsets = offsetsRef.current;
        if (rows.length) {
          const effectiveTop = Math.max(0, el.scrollTop - listTopRef.current);
          const index = findRowIndexForOffset(offsets, effectiveTop + 16);
          const label = rows[index]?.dateLabel || '';
          if (label) {
            if (floatingDateRef.current !== label) {
              floatingDateRef.current = label;
              setFloatingDate(label);
            }
            if (!isFloatingVisibleRef.current) {
              isFloatingVisibleRef.current = true;
              setIsFloatingVisible(true);
            }
            if (scrollTimeoutRef.current) clearTimeout(scrollTimeoutRef.current);
            scrollTimeoutRef.current = setTimeout(() => {
              isFloatingVisibleRef.current = false;
              setIsFloatingVisible(false);
            }, 1000);
          }
        }
      }
      if (pendingPrependRef.current) pendingPrependRef.current.top = el.scrollTop;
      if (el.scrollTop < 140) maybeLoadOlder();
    });
  }, [maybeLoadOlder, unreadDismissed, unreadKey]);

  // با رسیدن پیام‌های قدیمی‌تر، موقعیت اسکرول فعلی کاربر حفظ می‌شود.
  // مرجع جبران همان «مجموع ارتفاع مجازی ردیف‌ها» است (نه scrollHeight کانتینر)
  // تا تغییر ارتفاع عناصر بیرون از لیست روی محاسبه اثر نگذارد.
  useLayoutEffect(() => {
    const el = containerRef.current;
    const firstId = messages[0]?.id ?? messages[0]?._id ?? null;
    if (!el) {
      prevFirstIdRef.current = firstId;
      return;
    }
    const pending = pendingPrependRef.current;
    if (pending && firstId && prevFirstIdRef.current && firstId !== prevFirstIdRef.current) {
      const nextTotal = offsetsRef.current[offsetsRef.current.length - 1] || 0;
      const delta = pending.listTotal != null
        ? Math.max(0, nextTotal - pending.listTotal)
        : Math.max(0, el.scrollHeight - pending.height);
      if (delta > 0) {
        const nextTop = pending.top + delta;
        el.scrollTop = nextTop;
        setScrollTop((prev) => (Math.abs(prev - nextTop) < 1 ? prev : nextTop));
      }
      pendingPrependRef.current = null;
      anchorRef.current = null;
      prependCommitRef.current = true;
    }
    prevFirstIdRef.current = firstId;
  }, [messages]);

  useEffect(() => {
    if (!loadingOlder && pendingPrependRef.current) {
      pendingPrependRef.current = null;
    }
  }, [loadingOlder]);

  useEffect(() => {
    const root = containerRef.current;
    if (!root) return undefined;
    const updateSize = () => {
      const height = root.clientHeight || window.innerHeight || DEFAULT_VIEWPORT_HEIGHT;
      setViewportHeight((prev) => (Math.abs(prev - height) < 2 ? prev : height));
    };
    updateSize();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', updateSize);
      return () => window.removeEventListener('resize', updateSize);
    }
    const observer = new ResizeObserver(updateSize);
    observer.observe(root);
    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
    setScrollTop((prev) => (Math.abs(prev - el.scrollTop) < 1 ? prev : el.scrollTop));
  }, []);

  // رصد تغییر ارتفاع ردیف‌های قابل‌مشاهده + پاک‌سازی ارجاع‌های DOM هنگام unmount
  useLayoutEffect(() => {
    const root = containerRef.current;
    if (!root) return undefined;

    if (typeof ResizeObserver !== 'undefined' && !rowObserverRef.current) {
      rowObserverRef.current = new ResizeObserver((entries) => {
        let changed = false;
        for (const entry of entries) {
          const target = entry.target;
          const key = target?.dataset?.rowKey;
          if (!key) continue;
          const height = entry.borderBoxSize?.[0]?.blockSize
            ?? target.getBoundingClientRect().height;
          if (height > 0 && Math.abs((heightsRef.current.get(key) ?? 0) - height) > 0.5) {
            if (!anchorRef.current) {
              const rootEl = containerRef.current;
              if (rootEl) {
                const currentOffsets = offsetsRef.current;
                const currentRows = rowsRef.current;
                const effectiveTop = Math.max(0, rootEl.scrollTop - listTopRef.current);
                const index = findRowIndexForOffset(currentOffsets, effectiveTop);
                const row = currentRows[index];
                if (row) {
                  anchorRef.current = { key: row.key, offset: currentOffsets[index] ?? 0 };
                }
              }
            }
            heightsRef.current.set(key, height);
            changed = true;
          }
        }
        if (changed) scheduleMeasureUpdate();
      });
    }

    const mounted = new Map();
    root.querySelectorAll('[data-row-key]').forEach((el) => {
      mounted.set(el.dataset.rowKey, el);
    });

    const observed = rowElementsRef.current;
    observed.forEach((el, key) => {
      if (mounted.get(key) === el) return;
      rowObserverRef.current?.unobserve(el);
      observed.delete(key);
    });

    mounted.forEach((el, key) => {
      if (observed.get(key) === el) return;
      observed.set(key, el);
      rowObserverRef.current?.observe(el);
      if (!rowObserverRef.current) {
        const height = el.getBoundingClientRect().height;
        if (height > 0 && Math.abs((heightsRef.current.get(key) ?? 0) - height) > 0.5) {
          heightsRef.current.set(key, height);
          scheduleMeasureUpdate();
        }
      }
    });

    const list = listRef.current;
    if (list) {
      const nextTop = Math.max(0, Math.round(
        list.getBoundingClientRect().top - root.getBoundingClientRect().top + root.scrollTop
      ));
      setListTop((prev) => (Math.abs(prev - nextTop) < 2 ? prev : nextTop));
    }

    const anchor = anchorRef.current;
    if (anchor && !pendingPrependRef.current) {
      anchorRef.current = null;
      const currentRows = rowsRef.current;
      const currentOffsets = offsetsRef.current;
      const index = currentRows.findIndex((row) => row.key === anchor.key);
      if (index !== -1 && !isAtBottomRef.current) {
        const delta = (currentOffsets[index] ?? 0) - anchor.offset;
        if (Math.abs(delta) > 0.5) {
          root.scrollTop += delta;
          setScrollTop((prev) => prev + delta);
        }
      }
    }

    return undefined;
  }, [measureVersion, rows, startIndex, endIndex, loadingOlder, olderError, hasMore, loadingMessages, scheduleMeasureUpdate]);

  useEffect(() => {
    const observedElements = rowElementsRef.current;
    const heights = heightsRef.current;
    return () => {
      if (scrollTimeoutRef.current) clearTimeout(scrollTimeoutRef.current);
      if (scrollRafRef.current) cancelAnimationFrame(scrollRafRef.current);
      if (measureRafRef.current) cancelAnimationFrame(measureRafRef.current);
      if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
      rowObserverRef.current?.disconnect();
      rowObserverRef.current = null;
      observedElements.clear();
      heights.clear();
      anchorRef.current = null;
    };
  }, []);

  // گروه‌بندی پیام‌ها بر اساس تاریخ و اضافه کردن جداکننده‌ها — ارجاع آبجکت پیام حفظ می‌شود
  useEffect(() => {
    if (prependCommitRef.current) return;
    if (!isAtBottomRef.current || !rows.length) return;
    const el = containerRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [measureVersion, rows.length]);

  const hasUnreadAnchor = useMemo(() => Boolean(
    activeUnread
    && messages.some((m) => String(m.id ?? m._id) === String(activeUnread.firstUnreadId))
  ), [activeUnread, messages]);
  const pendingUnreadJump = Boolean(
    showUnread && hasUnreadAnchor && unreadJumpedKey !== unreadKey
  );

  useEffect(() => {
    if (prependCommitRef.current || pendingUnreadJump) return;
    if (isAtBottomRef.current) {
      scrollToBottom(false);
    } else {
      setShowScrollButton(true);
    }
  }, [messages.length, scrollToBottom, pendingUnreadJump]);

  // پایان چرخه‌ی همان commit: بعد از همه‌ی افکت‌های بالا پاک می‌شود
  useEffect(() => {
    prependCommitRef.current = false;
  });

  return (
    <div className="relative flex-1 min-h-0 flex flex-col">

      {/* کادر شناور تاریخ (مشابه تلگرام) */}
      <div
        onTransitionStart={animateWillChange}
        onTransitionEnd={clearWillChange}
        className={`date-floating-badge absolute top-3 left-1/2 ml-1 -translate-x-1/2 z-20 transition-all duration-300 pointer-events-none ${isFloatingVisible
          ? 'opacity-100 -translate-y-0'
          : 'opacity-0 -translate-y-2'}`}>

        <div className="chat-date-separator px-4 py-1.5 text-[11px] font-semibold whitespace-nowrap">
          {floatingDate}
        </div>
      </div>

      <div
        ref={containerRef}
        onScroll={handleScroll}
        role="log"
        aria-label="پیام‌های گفتگو"
        className="chat-canvas flex-1 min-h-0 overflow-y-auto overscroll-contain px-3 py-2 scrollbar-thin sm:px-5 lg:px-8 xl:px-12"
        style={{ WebkitOverflowScrolling: 'touch' }}
      >
        {loadingMessages && messages.length === 0 && (
          <div className="h-full animate-fade-in">
            <MessageListSkeleton />
          </div>
        )}

        {!loadingMessages && messages.length > 0 && (
          /* ارتفاع ثابت: ظاهر/محو شدن loader یا پیام خطا نباید scrollHeight را تغییر دهد
             وگرنه موقعیت خواندن کاربر هنگام بارگذاری پیام‌های قدیمی‌تر می‌پرد. */
          <div className="flex h-11 items-center justify-center">
            {loadingOlder ? (
              <OlderMessagesLoader />
            ) : olderError ? (
              <button
                type="button"
                onClick={() => {
                  if (!loadLockRef.current) maybeLoadOlder();
                }}
                className="inline-flex animate-fade-in cursor-pointer items-center gap-2 rounded-full border border-red-400/25 bg-red-500/10 px-3.5 py-1.5 text-[11px] font-medium text-red-200 backdrop-blur-md transition-colors duration-200 hover:bg-red-500/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400/70"
              >
                <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h5M20 20v-5h-5M5.6 9A8 8 0 0119 12M18.4 15A8 8 0 015 12" />
                </svg>
                بارگذاری ناموفق بود — تلاش دوباره
              </button>
            ) : !hasMore ? (
              <span className="chat-info-pill rounded-full px-3 py-1 text-[10px] font-medium">
                ابتدای گفتگو
              </span>
            ) : null}
          </div>
        )}

        {!loadingMessages && rows.length === 0 && (
          <div className="flex h-full flex-col items-center justify-center py-12 text-center animate-fade-in">
            <div className="chat-empty-icon relative mb-5 grid h-20 w-20 place-items-center rounded-[28px]">
              <svg className="relative h-9 w-9 text-primary-200" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.6} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
            </div>
            <h3 className="text-lg font-bold text-surface-50">هنوز پیامی نیست</h3>
            <p className="mt-1 max-w-xs text-sm leading-6 text-surface-400">اولین کسی باشید که پیام می‌فرستد و گفتگو را شروع می‌کند.</p>
            <div className="mt-5 flex items-center gap-2 text-[11px] text-surface-400">
              <span className="chat-info-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1.5">
                <kbd className="rounded-md bg-white/10 px-1.5 py-0.5 font-sans text-[10px] text-surface-200">Enter</kbd>
                برای ارسال
              </span>
            </div>
          </div>
        )}

        {rows.length > 0 && (
          <div ref={listRef} className="relative">
            <div style={{ height: offsets[startIndex] || 0 }} aria-hidden="true" />
            {visibleRows.map((row) => {
              if (row.type === 'date-separator') {
                return (
                  <div key={row.key} data-row-key={row.key} data-message-date={row.dateLabel}>
                    <DateSeparator label={row.label} />
                  </div>
                );
              }
              if (row.type === 'unread-divider') {
                return showUnread ? (
                  <div key={row.key} data-row-key={row.key} data-message-date={row.dateLabel}>
                    <UnreadDivider count={row.count} />
                  </div>
                ) : null;
              }

              const msg = row.msg;
              return (
                <div
                  key={row.key}
                  data-row-key={row.key}
                  className="message-row pb-2.5"
                  data-message-date={row.dateLabel}
                  data-flash-id={row.id}
                >
                  <MessageBubble
                    msg={msg}
                    currentUserId={currentUserId}
                    isMine={isMineMessage(msg)}
                    showHeader={row.showHeader}
                    isGroupEnd={row.isGroupEnd}
                    onDeleteMessage={onDeleteMessage}
                    onEditMessage={onEditMessage}
                    onOpenContextMenu={openContextMenu}
                    onReact={onReactToMessage}
                    editSignal={editSignalId?.id === row.id ? editSignalId.n : 0}
                    onJumpToReply={handleJumpToReply}
                    flashSignal={flashState && flashState.id === String(row.id) ? flashState.n : 0}
                  />
                </div>
              );
            })}
            <div style={{ height: Math.max(0, totalHeight - (offsets[endIndex + 1] ?? totalHeight)) }} aria-hidden="true" />
          </div>
        )}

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
          className="chat-unread-btn absolute bottom-6 left-1/2 z-10 inline-flex min-h-11 -translate-x-1/2 cursor-pointer items-center gap-2 rounded-full px-4 py-2.5 text-xs font-bold text-white shadow-xl transition-all duration-200 hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 active:scale-95 animate-fade-in"
          aria-label={`رفتن به پیام‌های ناخوانده (${activeUnread.count})`}
        >
          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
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
          className="go-to-latest-btn chat-scroll-btn absolute bottom-6 left-1/2 z-10 grid h-12 w-12 -translate-x-1/2 cursor-pointer place-items-center rounded-full text-white shadow-xl transition-all duration-200 hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 active:scale-95 animate-bounce-soft"
          onAnimationStart={animateWillChange}
          onAnimationEnd={clearWillChange}
          aria-label="اسکرول به پایین"
          title="اسکرول به پایین"
        >
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
          </svg>
        </button>
      )}

      {/* منوی context سراسری — فقط زمانی که باز است document listenerها ثبت می‌شوند */}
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
