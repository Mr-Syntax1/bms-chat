import { useCallback, useEffect, useMemo, useRef, useState, memo } from 'react';
import ContextMenu from './ContextMenu';
import ConfirmDialog from './ConfirmDialog';
import Avatar from './Avatar';
import InvitePanel from './InvitePanel';
import { sileo } from 'sileo';

const PATHS = {
  chat: 'M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z',
  plus: 'M12 5v14M5 12h14',
  search: 'M21 21l-4.35-4.35M10.5 18a7.5 7.5 0 100-15 7.5 7.5 0 000 15z',
  close: 'M6 18L18 6M6 6l12 12',
  lock: 'M4.5 10.5h15a1 1 0 011 1v8a2 2 0 01-2 2h-13a2 2 0 01-2-2v-8a1 1 0 011-1zM8 10.5V7.5a4 4 0 118 0v3M12 14.5v2.5',
  hash: 'M5 9h14M5 15h14M10 3L8 21M16 3l-2 18',
  user: 'M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z',
  users: 'M16.5 20v-1.5a4 4 0 00-4-4h-5a4 4 0 00-4 4V20M10 7.5a3.5 3.5 0 100 7 3.5 3.5 0 000-7M20.5 20v-1.5a4 4 0 00-3-3.87M15.5 4.13a3.5 3.5 0 010 6.74',
  copy: 'M9 9h11a2 2 0 012 2v9a2 2 0 01-2 2H9a2 2 0 01-2-2v-9a2 2 0 012-2zM5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1',
  trash: 'M4 7h16M9 7V5a1 1 0 011-1h4a1 1 0 011 1v2m-8 0l1 13h8l1-13M10 11v5M14 11v5',
  logout: 'M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1',
  join: 'M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z',
  globe: 'M12 21a9 9 0 100-18 9 9 0 000 18zM3 12h18M12 3c2.5 2.5 4 6 4 9s-1.5 6.5-4 9c-2.5-2.5-4-6-4-9s1.5-6.5 4-9z',
  alert: 'M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z',
  sparkle: 'M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3zM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15z',
};

function Icon({ path, className = 'h-5 w-5', strokeWidth = 1.9 }) {
  return (
    <svg
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path d={path} />
    </svg>
  );
}

const MENU_ICONS = {
  manage: <Icon path={PATHS.users} className="h-4 w-4" />,
  copy: <Icon path={PATHS.copy} className="h-4 w-4" />,
  delete: <Icon path={PATHS.trash} className="h-4 w-4" />,
  leave: <Icon path={PATHS.logout} className="h-4 w-4" />,
  join: <Icon path={PATHS.join} className="h-4 w-4" />,
};

const isDmRoom = (room) => {
  if (!room) return false;
  if (typeof room.isDm === 'boolean') return room.isDm;
  return Boolean(room.isPrivate && (room.dmPartnerId || room.dmPartnerUsername));
};

function Spinner({ className = 'h-4 w-4' }) {
  return (
    <span
      className={`${className} inline-block shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent`}
      aria-hidden="true"
    />
  );
}

const RoomItem = memo(function RoomItem({
  room,
  isActive,
  currentUser,
  onlineUserMap,
  onSelectRoom,
  onSelectDm,
  onOpenProfile,
  onOpenMenu,
}) {
  const isDm = isDmRoom(room);
  const isPrivateChannel = Boolean(room.isPrivate && !isDm);
  const isMember = room.isMember !== false;
  const isAdmin = room.role === 'admin' || room.createdBy === currentUser;
  const partnerOnline = isDm && room.dmPartnerUsername
    ? onlineUserMap.has(room.dmPartnerUsername)
    : false;
  const title = isDm ? room.dmPartnerUsername || 'گفتگوی خصوصی' : room.name;
  const longPressTimerRef = useRef(null);
  const longPressTriggeredRef = useRef(false);
  const pressStartRef = useRef({ x: 0, y: 0 });

  useEffect(() => () => {
    if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current);
  }, []);

  const clearLongPress = useCallback(() => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  }, []);

  const handlePointerDown = useCallback((event) => {
    if (event.pointerType === 'mouse') return;
    longPressTriggeredRef.current = false;
    pressStartRef.current = { x: event.clientX, y: event.clientY };
    clearLongPress();
    longPressTimerRef.current = setTimeout(() => {
      longPressTriggeredRef.current = true;
      try { navigator.vibrate?.(10); } catch { /* ignore */ }
      onOpenMenu?.(room, { x: pressStartRef.current.x, y: pressStartRef.current.y });
    }, 550);
  }, [clearLongPress, onOpenMenu, room]);

  const handlePointerMove = useCallback((event) => {
    if (!longPressTimerRef.current) return;
    const dx = event.clientX - pressStartRef.current.x;
    const dy = event.clientY - pressStartRef.current.y;
    if (Math.hypot(dx, dy) > 10) clearLongPress();
  }, [clearLongPress]);

  const consumeLongPressClick = useCallback(() => {
    if (!longPressTriggeredRef.current) return false;
    longPressTriggeredRef.current = false;
    return true;
  }, []);

  const handleItemClick = useCallback((event) => {
    if (consumeLongPressClick()) {
      event.preventDefault();
      return;
    }
    if (isDm && room.dmPartnerId && onSelectDm) {
      onSelectDm(room.dmPartnerId, room.dmPartnerUsername);
    } else {
      onSelectRoom(room.name);
    }
  }, [consumeLongPressClick, isDm, room.dmPartnerId, room.dmPartnerUsername, room.name, onSelectDm, onSelectRoom]);

  const handleContextMenu = useCallback((event) => {
    event.preventDefault();
    clearLongPress();
    onOpenMenu?.(room, { x: event.clientX, y: event.clientY });
  }, [clearLongPress, onOpenMenu, room]);

  const handleProfileClick = useCallback((event) => {
    event.stopPropagation();
    if (consumeLongPressClick()) {
      event.preventDefault();
      return;
    }
    onOpenProfile?.(room.dmPartnerUsername);
  }, [consumeLongPressClick, onOpenProfile, room.dmPartnerUsername]);

  return (
    <li className="relative mt-5">
      <div
        onContextMenu={handleContextMenu}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={clearLongPress}
        onPointerCancel={clearLongPress}
        onPointerLeave={clearLongPress}
        data-room-active={isActive ? 'true' : 'false'}
        style={{ WebkitTouchCallout: 'none', WebkitUserSelect: 'none', userSelect: 'none' }}
        className={`group relative flex touch-manipulation select-none items-center gap-0.5 rounded-2xl border px-1.5 transition-colors duration-200 ${
          isActive
            ? 'border-primary-400/30 bg-primary-500/15 shadow-[0_10px_30px_-20px_rgba(99,102,241,0.95)]'
            : 'border-transparent hover:border-white/[0.07] hover:bg-white/[0.05]'
        }`}
      >
        {isActive && (
          <span
            aria-hidden="true"
            className="absolute inset-y-2.5 right-0 w-1 rounded-l-full bg-primary-400 shadow-[0_0_12px_rgba(129,140,248,0.9)]"
          />
        )}

        {isDm ? (
          <button
            type="button"
            onClick={handleProfileClick}
            aria-label={`مشاهده پروفایل ${title}`}
            title="مشاهده پروفایل"
            className="grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-full outline-none transition-opacity duration-200 hover:opacity-85 focus-visible:ring-2 focus-visible:ring-primary-400 focus-visible:ring-offset-2 focus-visible:ring-offset-surface-950 mb-3"
          >
            <Avatar
              username={room.dmPartnerUsername}
              avatarIndex={room.avatarIndex}
              avatarUrl={room.avatarUrl}
              avatarThumbUrl={room.avatarThumbUrl}
              color={room.dmPartnerAvatar}
              size="md"
              status={partnerOnline ? 'online' : 'offline'}
            />
          </button>
        ) : null}

        <button
          type="button"
          onClick={handleItemClick}
          aria-current={isActive ? 'true' : undefined}
          aria-label={isDm ? `گفتگوی خصوصی با ${title}` : isPrivateChannel ? `کانال خصوصی ${title}` : `کانال عمومی ${title}`}
          className="flex min-h-[58px] min-w-0 flex-1 cursor-pointer items-center rounded-2xl px-1.5 py-2 text-right outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-400"
        >
          {!isDm && (
            <span
              className={`grid h-10 w-10 shrink-0 place-items-center rounded-2xl ring-1 ring-inset transition-colors duration-200 ${
                isActive
                  ? 'bg-primary-500/25 text-primary-100 ring-primary-300/30'
                  : 'bg-surface-800/80 text-surface-300 ring-white/[0.06] group-hover:text-primary-200 group-hover:ring-primary-400/20'
              }`}
            >
              <Icon path={isPrivateChannel ? PATHS.lock : PATHS.hash} className="h-[18px] w-[18px]" />
            </span>
          )}

          <span className="min-w-0 flex-1 mr-3">
            <span className={`block truncate text-[13px] font-semibold transition-colors duration-200 ${
              isActive ? 'text-white' : 'text-surface-100 group-hover:text-white'
            }`}>
              {title}
            </span>
            <span className="mt-0.5 flex min-w-0 items-center gap-1.5 text-[11px] text-surface-400">
              {!isMember ? (
                <span className="truncate text-amber-300/90">عضو نیستید · برای پیوستن کلیک کنید</span>
              ) : isDm ? (
                <>
                  <span
                    aria-hidden="true"
                    className={`h-1.5 w-1.5 shrink-0 rounded-full ${partnerOnline ? 'bg-emerald-400' : 'bg-surface-500'}`}
                  />
                  <span className="truncate">{partnerOnline ? 'آنلاین' : 'آفلاین'}</span>
                </>
              ) : (
                <span className="truncate">{isPrivateChannel ? 'کانال خصوصی' : 'کانال عمومی'}</span>
              )}
              {isMember && isAdmin && !isDm && (
                <span className="shrink-0 rounded-md bg-primary-500/15 px-1.5 py-0.5 text-[9px] font-semibold leading-none text-primary-200 ring-1 ring-inset ring-primary-400/20">
                  مدیر
                </span>
              )}
            </span>
          </span>
        </button>
      </div>
    </li>
  );
});

const UserResultItem = memo(function UserResultItem({ user, isOnline, onStartDm, onOpenProfile }) {
  const handleStartDm = useCallback(() => onStartDm?.(user), [onStartDm, user]);
  const handleProfile = useCallback((event) => {
    event.stopPropagation();
    onOpenProfile?.(user.username);
  }, [onOpenProfile, user.username]);

  return (
    <li className="group relative">
      <div className="flex touch-manipulation items-center gap-0.5 rounded-2xl border border-transparent px-1.5 transition-colors duration-200 hover:border-white/[0.07] hover:bg-white/[0.05]">
        <button
          type="button"
          onClick={handleProfile}
          aria-label={`مشاهده پروفایل ${user.username}`}
          title="مشاهده پروفایل"
          className="grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-full outline-none transition-opacity duration-200 hover:opacity-85 focus-visible:ring-2 focus-visible:ring-primary-400 focus-visible:ring-offset-2 focus-visible:ring-offset-surface-950"
        >
          <Avatar
            username={user.username}
            avatarIndex={user.avatarIndex}
            avatarUrl={user.avatarUrl}
            avatarThumbUrl={user.avatarThumbUrl}
            size="md"
            status={isOnline ? 'online' : 'offline'}
          />
        </button>

        <button
          type="button"
          onClick={handleStartDm}
          title="ارسال پیام"
          className="flex min-h-[58px] min-w-0 flex-1 cursor-pointer items-center rounded-2xl px-1.5 py-2 text-right outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-400"
        >
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13px] font-semibold text-surface-100 transition-colors duration-200 group-hover:text-white">
              {user.username}
            </span>
            <span className="mt-0.5 flex items-center gap-1.5 text-[11px] text-surface-400">
              <span
                aria-hidden="true"
                className={`h-1.5 w-1.5 shrink-0 rounded-full ${isOnline ? 'bg-emerald-400' : 'bg-surface-500'}`}
              />
              <span className="truncate">{isOnline ? 'آنلاین — شروع گفتگو' : 'آفلاین — ارسال پیام ممکن است'}</span>
            </span>
          </span>
        </button>
      </div>
    </li>
  );
});

function SectionHeader({ label, count, iconPath }) {
  return (
    <div className="mb-1.5 flex items-center justify-between gap-2 px-2">
      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-surface-400">
        <Icon path={iconPath} className="h-3.5 w-3.5 text-surface-500" />
        <span>{label}</span>
      </div>
      <span className="rounded-full bg-white/[0.06] px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-surface-400">
        {count.toLocaleString('fa-IR')}
      </span>
    </div>
  );
}

function EmptyState({ iconPath, title, description, actionLabel, onAction }) {
  return (
    <div className="flex flex-col items-center justify-center px-4 py-10 text-center animate-fade-in motion-reduce:animate-none">
      <div className="relative mb-4 grid h-16 w-16 place-items-center rounded-3xl bg-linear-to-br from-primary-500/20 to-accent-500/10 ring-1 ring-inset ring-white/10">
        <Icon path={iconPath} className="h-7 w-7 text-primary-300" />
      </div>
      <h3 className="text-sm font-bold text-surface-50">{title}</h3>
      <p className="mt-1.5 max-w-[220px] text-xs leading-6 text-surface-400">{description}</p>
      {actionLabel && (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border border-primary-400/25 bg-primary-500/15 px-4 text-xs font-semibold text-primary-100 transition-colors duration-200 hover:bg-primary-500/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
        >
          <Icon path={PATHS.plus} className="h-4 w-4" />
          {actionLabel}
        </button>
      )}
    </div>
  );
}

function SearchSkeleton() {
  return (
    <div className="space-y-2 px-1" role="status" aria-label="در حال جستجو">
      {[0, 1, 2].map((item) => (
        <div key={item} className="flex items-center gap-3 rounded-2xl px-2 py-2.5 animate-pulse motion-reduce:animate-none">
          <span className="h-10 w-10 shrink-0 rounded-2xl bg-white/[0.06]" />
          <span className="min-w-0 flex-1 space-y-2">
            <span className="block h-3 w-2/3 rounded-full bg-white/[0.07]" />
            <span className="block h-2.5 w-1/3 rounded-full bg-white/[0.05]" />
          </span>
        </div>
      ))}
    </div>
  );
}

export default function RoomList({
  rooms,
  currentRoom,
  onlineUsers = [],
  onSwitch,
  onCreate,
  onDelete,
  onLeave,
  onOpenDM,
  onSearchRooms,
  onOpenProfile,
  onCreateInvite,
  onRevokeInvite,
  onGetMembers,
  onGetInviteInfo,
  onInviteUser,
  currentUser,
  onClose,
}) {
  const [newRoom, setNewRoom] = useState('');
  const [newRoomPrivate, setNewRoomPrivate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [userResults, setUserResults] = useState([]);
  const [showSearch, setShowSearch] = useState(false);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState(false);
  const [inviteRoom, setInviteRoom] = useState(null);
  const [contextMenu, setContextMenu] = useState({ x: null, y: null, room: null });
  const [confirmState, setConfirmState] = useState(null);

  const searchTimeoutRef = useRef(null);
  const searchSeqRef = useRef(0);
  const inputRef = useRef(null);
  const listRef = useRef(null);

  const onlineUserMap = useMemo(() => {
    const map = new Map();
    for (const user of onlineUsers) {
      if (user.id) map.set(user.id, user);
      if (user.username) map.set(user.username, user);
    }
    return map;
  }, [onlineUsers]);

  const displayRooms = useMemo(
    () => (showSearch ? searchResults : rooms),
    [showSearch, searchResults, rooms]
  );

  const dmRooms = useMemo(() => displayRooms.filter((room) => isDmRoom(room)), [displayRooms]);
  const privateChannels = useMemo(
    () => displayRooms.filter((room) => room.isPrivate && !isDmRoom(room)),
    [displayRooms]
  );
  const publicRooms = useMemo(() => displayRooms.filter((room) => !room.isPrivate), [displayRooms]);

  const sections = useMemo(() => ([
    { key: 'dm', label: 'چت‌های خصوصی', icon: PATHS.chat, items: dmRooms },
    { key: 'private', label: 'کانال‌های خصوصی', icon: PATHS.lock, items: privateChannels },
    { key: 'public', label: 'کانال‌های عمومی', icon: PATHS.hash, items: publicRooms },
  ].filter((section) => section.items.length > 0)), [dmRooms, privateChannels, publicRooms]);

  const currentRoomObj = useMemo(
    () => rooms.find((room) => room.name === currentRoom),
    [rooms, currentRoom]
  );
  const isCurrentRoomCreator = useMemo(
    () => currentRoomObj?.createdBy === currentUser,
    [currentRoomObj, currentUser]
  );
  const currentRoomIsDm = Boolean(currentRoomObj && isDmRoom(currentRoomObj));
  const canManageInvite = Boolean(
    currentRoomObj
    && !currentRoomIsDm
    && (currentRoomObj.role === 'admin' || currentRoomObj.createdBy === currentUser)
  );

  const hasSearchResults = searchResults.length > 0;
  const hasUserResults = userResults.length > 0;

  useEffect(() => {
    if (!showCreate) return undefined;
    const timer = setTimeout(() => inputRef.current?.focus(), 80);
    return () => clearTimeout(timer);
  }, [showCreate]);

  useEffect(() => () => {
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
  }, []);

  useEffect(() => {
    const container = listRef.current;
    if (!container || !currentRoom) return;
    const active = container.querySelector('[data-room-active="true"]');
    if (active && typeof active.scrollIntoView === 'function') {
      active.scrollIntoView({ block: 'nearest' });
    }
  }, [currentRoom, rooms.length]);

  const handleCreate = useCallback(async (event) => {
    event.preventDefault();
    const trimmed = newRoom.trim();
    if (!trimmed || creating) return;
    setCreating(true);
    setError('');
    try {
      const res = await onCreate(trimmed, newRoomPrivate);
      if (res?.error) {
        setError(res.error);
      } else {
        setNewRoom('');
        setNewRoomPrivate(false);
        setShowCreate(false);
      }
    } catch (err) {
      setError(err?.message || 'ساخت اتاق ناموفق بود');
    } finally {
      setCreating(false);
    }
  }, [newRoom, newRoomPrivate, creating, onCreate]);

  const clearSearch = useCallback(() => {
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    searchSeqRef.current += 1;
    setSearchQuery('');
    setShowSearch(false);
    setSearching(false);
    setSearchError(false);
    setSearchResults([]);
    setUserResults([]);
  }, []);

  const handleSearch = useCallback((query) => {
    setSearchQuery(query);
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    const seq = ++searchSeqRef.current;
    const trimmed = query.trim();

    if (!trimmed || trimmed.length < 2) {
      setShowSearch(false);
      setSearching(false);
      setSearchError(false);
      setSearchResults([]);
      setUserResults([]);
      return;
    }

    setShowSearch(true);
    setSearching(true);
    setSearchError(false);
    searchTimeoutRef.current = setTimeout(async () => {
      try {
        const res = await onSearchRooms(trimmed);
        if (seq !== searchSeqRef.current) return;
        setSearchResults(res?.rooms ?? []);
        setUserResults(res?.users ?? []);
      } catch (err) {
        if (seq !== searchSeqRef.current) return;
        console.error('Search error:', err);
        setSearchError(true);
        setSearchResults([]);
        setUserResults([]);
      } finally {
        if (seq === searchSeqRef.current) setSearching(false);
      }
    }, 250);
  }, [onSearchRooms]);

  const handleRoomClick = useCallback((roomName) => {
    onSwitch(roomName);
    clearSearch();
    onClose?.();
  }, [onSwitch, clearSearch, onClose]);

  const handleDmClick = useCallback((userId, username) => {
    onOpenDM?.(userId, username);
    clearSearch();
    onClose?.();
  }, [onOpenDM, clearSearch, onClose]);

  const handleUserDmClick = useCallback((user) => {
    if (!user?.id) return;
    onOpenDM?.(user.id, user.username);
    clearSearch();
    onClose?.();
  }, [onOpenDM, clearSearch, onClose]);

  const openCreateForm = useCallback(() => {
    setShowCreate(true);
    setError('');
  }, []);

  const toggleCreateForm = useCallback(() => {
    setShowCreate((prev) => !prev);
    setError('');
  }, []);

  const closeCreateForm = useCallback(() => {
    setShowCreate(false);
    setNewRoom('');
    setNewRoomPrivate(false);
    setError('');
  }, []);

  const handleDelete = useCallback((roomName) => {
    setConfirmState({ type: 'delete', roomName });
  }, []);

  const handleLeave = useCallback((roomName) => {
    setConfirmState({ type: 'leave', roomName });
  }, []);

  const confirmDialogContent = useMemo(() => {
    if (!confirmState) return null;
    if (confirmState.type === 'delete') {
      return {
        title: 'حذف گروه',
        message: `آیا از حذف اتاق «${confirmState.roomName}» مطمئن هستید؟ این کار قابل بازگشت نیست.`,
        confirmLabel: 'حذف',
        danger: true,
        onConfirm: () => onDelete(confirmState.roomName),
      };
    }
    return {
      title: 'خروج از گروه',
      message: `آیا از حذف اتاق «${confirmState.roomName}» از لیست خود مطمئن هستید؟`,
      confirmLabel: 'خروج',
      danger: true,
      onConfirm: () => onLeave(confirmState.roomName),
    };
  }, [confirmState, onDelete, onLeave]);

  const handleOpenMenu = useCallback((room, position) => {
    setContextMenu({ x: position.x, y: position.y, room });
  }, []);

  const closeContextMenu = useCallback(() => {
    setContextMenu({ x: null, y: null, room: null });
  }, []);

  const copyText = useCallback(async (url) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        const el = document.createElement('textarea');
        el.value = url;
        el.setAttribute('readonly', '');
        el.style.position = 'absolute';
        el.style.left = '-9999px';
        document.body.appendChild(el);
        el.select();
        document.execCommand('copy');
        document.body.removeChild(el);
      }
      sileo.success({ title: 'کپی شد', description: 'لینک دعوت در کلیپ‌بورد کپی شد.' });
    } catch {
      sileo.info({ title: 'لینک دعوت', description: url });
    }
  }, []);

  const handleCopyInvite = useCallback(async (room) => {
    const existing = await onGetMembers?.(room.name);
    let code = existing?.invite?.code;
    if (!code) {
      const res = await onCreateInvite?.(room.name, { expiresIn: '7d', maxUses: 0 });
      if (res?.error) {
        sileo.error({ title: 'خطا', description: res.error });
        return;
      }
      code = res?.inviteCode;
    }
    if (code) await copyText(`${window.location.origin}/invite/${code}`);
  }, [onGetMembers, onCreateInvite, copyText]);

  const getContextMenuItems = useCallback((room) => {
    const isCreator = room.createdBy === currentUser;
    const isMember = room.isMember !== false;
    const isDm = isDmRoom(room);
    const isAdmin = room.role === 'admin' || isCreator;

    if (!isMember) {
      return [{
        label: 'پیوستن به اتاق',
        icon: MENU_ICONS.join,
        onClick: () => handleRoomClick(room.name),
      }];
    }

    const items = [];
    if (!isDm && isAdmin) {
      items.push({
        label: 'مدیریت دعوت',
        icon: MENU_ICONS.manage,
        onClick: () => setInviteRoom({ name: room.name, isPrivate: Boolean(room.isPrivate) }),
      });
      items.push({
        label: 'کپی لینک دعوت',
        icon: MENU_ICONS.copy,
        onClick: () => handleCopyInvite(room),
      });
    }

    if (!room.isPrivate && isCreator) {
      items.push({
        label: 'حذف گروه (کامل)',
        icon: MENU_ICONS.delete,
        danger: true,
        onClick: () => handleDelete(room.name),
      });
      items.push({
        label: 'خروج از گروه',
        icon: MENU_ICONS.leave,
        danger: true,
        onClick: () => handleLeave(room.name),
      });
    } else {
      items.push({
        label: 'حذف از لیست من',
        icon: MENU_ICONS.leave,
        danger: true,
        onClick: () => handleLeave(room.name),
      });
    }
    return items;
  }, [currentUser, handleRoomClick, handleDelete, handleLeave, handleCopyInvite]);

  const contextMenuItems = useMemo(
    () => (contextMenu.room ? getContextMenuItems(contextMenu.room) : []),
    [contextMenu.room, getContextMenuItems]
  );

  const handleLeaveCurrent = useCallback(() => {
    if (!currentRoom) return;
    if (isCurrentRoomCreator) handleDelete(currentRoom);
    else handleLeave(currentRoom);
  }, [currentRoom, isCurrentRoomCreator, handleDelete, handleLeave]);

  const onlineCount = onlineUsers.length;
  const hasRooms = displayRooms.length > 0;
  const showSearchEmpty = showSearch && !searching && !hasSearchResults && !hasUserResults && !searchError;

  return (
    <div dir="rtl" className="relative flex h-full min-h-0 flex-col overflow-hidden bg-surface-950/45 backdrop-blur-xl">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-36 bg-linear-to-b from-primary-500/10 via-transparent to-transparent"
      />

      <header className="relative z-10 shrink-0 px-4 pb-3 pt-[max(1rem,env(safe-area-inset-top))]">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-linear-to-br from-primary-500/25 via-primary-600/10 to-accent-500/15 ring-1 ring-inset ring-white/10">
              <Icon path={PATHS.chat} className="h-5 w-5 text-primary-200" />
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold tracking-tight text-surface-50">گفتگوها</h2>
              <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-surface-400">
                <span className="tabular-nums">{rooms.length.toLocaleString('fa-IR')} گفتگو</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={toggleCreateForm}
            aria-label={showCreate ? 'بستن ساخت اتاق' : 'ایجاد اتاق جدید'}
            aria-expanded={showCreate}
            aria-controls="room-create-panel"
            title="ایجاد اتاق جدید"
            className={`grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-2xl ring-1 ring-inset transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400 ${
              showCreate
                ? 'bg-primary-500/20 text-primary-100 ring-primary-400/35 hover:bg-primary-500/30'
                : 'bg-surface-800/70 text-surface-300 ring-white/10 hover:bg-surface-800 hover:text-white hover:ring-white/20'
            }`}
          >
            <Icon path={showCreate ? PATHS.close : PATHS.plus} className="h-5 w-5" strokeWidth={2.1} />
          </button>
        </div>
      </header>

      {showCreate && (
        <div id="room-create-panel" className="relative z-10 shrink-0 px-3 pb-3">
          <form
            onSubmit={handleCreate}
            noValidate
            className="space-y-3 rounded-2xl border border-primary-400/20 bg-surface-900/80 p-3 shadow-lg shadow-black/20 animate-slide-down motion-reduce:animate-none"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="grid h-8 w-8 place-items-center rounded-xl bg-primary-500/15 text-primary-300">
                  <Icon path={PATHS.sparkle} className="h-4 w-4" />
                </span>
                <h3 className="text-sm font-bold text-surface-50">ساخت اتاق جدید</h3>
              </div>
              <button
                type="button"
                onClick={closeCreateForm}
                aria-label="بستن فرم ساخت اتاق"
                className="grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-xl text-surface-400 transition-colors duration-200 hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
              >
                <Icon path={PATHS.close} className="h-4 w-4" />
              </button>
            </div>

            <div>
              <label htmlFor="room-create-name" className="mb-1.5 block text-[11px] font-medium text-surface-400">
                نام اتاق
              </label>
              <input
                id="room-create-name"
                ref={inputRef}
                value={newRoom}
                onChange={(event) => {
                  setNewRoom(event.target.value);
                  if (error) setError('');
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Escape') closeCreateForm();
                }}
                placeholder="مثلاً: تیم طراحی..."
                disabled={creating}
                autoComplete="off"
                aria-invalid={Boolean(error)}
                aria-describedby={error ? 'room-create-error' : undefined}
                className="h-11 w-full rounded-xl border border-white/10 bg-surface-950/70 px-3.5 text-[16px] text-surface-50 outline-none transition-colors duration-200 placeholder:text-surface-500 focus:border-primary-400/60 focus:ring-2 focus:ring-primary-500/20 disabled:cursor-not-allowed disabled:opacity-60"
              />
            </div>

            <fieldset disabled={creating} className="min-w-0">
              <legend className="mb-1.5 block text-[11px] font-medium text-surface-400">نوع اتاق</legend>
              <div className="grid grid-cols-2 gap-2">
                <label className={`relative flex min-h-[72px] cursor-pointer items-center rounded-xl border p-2.5 transition-colors duration-200 focus-within:ring-2 focus-within:ring-primary-400/70 ${
                  !newRoomPrivate
                    ? 'border-primary-400/45 bg-primary-500/10'
                    : 'border-white/10 bg-surface-950/40 hover:border-white/20 hover:bg-white/[0.04]'
                } ${creating ? 'cursor-not-allowed opacity-60' : ''}`}>
                  <input
                    type="radio"
                    name="room-visibility"
                    className="sr-only"
                    checked={!newRoomPrivate}
                    onChange={() => setNewRoomPrivate(false)}
                  />
                  <span className="min-w-0">
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-surface-100">
                      <Icon path={PATHS.globe} className="h-3.5 w-3.5 shrink-0 text-primary-300" />
                      عمومی
                    </span>
                    <span className="mt-1 block text-[10px] leading-5 text-surface-400">برای همه قابل مشاهده</span>
                  </span>
                </label>

                <label className={`relative flex min-h-[72px] cursor-pointer items-center rounded-xl border p-2.5 transition-colors duration-200 focus-within:ring-2 focus-within:ring-primary-400/70 ${
                  newRoomPrivate
                    ? 'border-primary-400/45 bg-primary-500/10'
                    : 'border-white/10 bg-surface-950/40 hover:border-white/20 hover:bg-white/[0.04]'
                } ${creating ? 'cursor-not-allowed opacity-60' : ''}`}>
                  <input
                    type="radio"
                    name="room-visibility"
                    className="sr-only"
                    checked={newRoomPrivate}
                    onChange={() => setNewRoomPrivate(true)}
                  />
                  <span className="min-w-0">
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-surface-100">
                      <Icon path={PATHS.lock} className="h-3.5 w-3.5 shrink-0 text-accent-300" />
                      خصوصی
                    </span>
                    <span className="mt-1 block text-[10px] leading-5 text-surface-400">فقط با دعوت</span>
                  </span>
                </label>
              </div>
            </fieldset>

            {error && (
              <p
                id="room-create-error"
                role="alert"
                className="flex items-start gap-1.5 rounded-xl border border-red-500/20 bg-red-500/10 px-3 py-2 text-[11px] leading-5 text-red-200 animate-fade-in motion-reduce:animate-none"
              >
                <Icon path={PATHS.alert} className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{error}</span>
              </p>
            )}

            <button
              type="submit"
              disabled={creating || !newRoom.trim()}
              className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-linear-to-r from-primary-500 to-primary-600 text-sm font-semibold text-white shadow-lg shadow-primary-950/30 transition-colors duration-200 hover:from-primary-500 hover:to-primary-500 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-300"
            >
              {creating ? (
                <>
                  <Spinner />
                  در حال ساخت...
                </>
              ) : (
                <>
                  <Icon path={PATHS.plus} className="h-4 w-4" strokeWidth={2.2} />
                  ساخت اتاق
                </>
              )}
            </button>
          </form>
        </div>
      )}

      <div className="relative z-10 shrink-0 px-3 pb-3">
        <div className="relative">
          <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-surface-500">
            <Icon path={PATHS.search} className="h-[18px] w-[18px]" />
          </span>
          <input
            type="text"
            inputMode="search"
            enterKeyHint="search"
            placeholder="جستجوی اتاق یا کاربر..."
            value={searchQuery}
            onChange={(event) => handleSearch(event.target.value)}
            aria-label="جستجوی اتاق یا کاربر"
            autoComplete="off"
            className={`h-11 w-full rounded-2xl border border-white/10 bg-surface-900/70 pr-10 text-sm text-surface-50 outline-none transition-colors duration-200 placeholder:text-surface-500 focus:border-primary-400/50 focus:ring-2 focus:ring-primary-500/20 ${
              searchQuery ? 'pl-12' : 'pl-4'
            } ${searching ? 'pr-16' : ''}`}
          />
          {searching && (
            <span className="pointer-events-none absolute right-10 top-1/2 -translate-y-1/2 text-primary-300">
              <Spinner className="h-4 w-4" />
            </span>
          )}
          {searchQuery && (
            <button
              type="button"
              onClick={clearSearch}
              aria-label="پاک کردن جستجو"
              title="پاک کردن جستجو"
              className="absolute left-0 top-0 grid h-11 w-11 cursor-pointer place-items-center rounded-2xl text-surface-400 transition-colors duration-200 hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
            >
              <Icon path={PATHS.close} className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      <div
        ref={listRef}
        className="relative z-10 min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pb-4 scrollbar-thin"
        aria-busy={searching}
      >
        {showSearch ? (
          <div className="space-y-4">
            {hasUserResults && (
              <section aria-label="کاربران">
                <SectionHeader label="کاربران" count={userResults.length} iconPath={PATHS.user} />
                <ul className="space-y-1">
                  {userResults.map((user) => (
                    <UserResultItem
                      key={`user-${user.id}`}
                      user={user}
                      isOnline={onlineUserMap.has(user.id) || onlineUserMap.has(user.username)}
                      onStartDm={handleUserDmClick}
                      onOpenProfile={onOpenProfile}
                    />
                  ))}
                </ul>
              </section>
            )}

            {hasSearchResults && (
              <section aria-label="اتاق‌ها">
                <SectionHeader
                  label="اتاق‌ها"
                  count={searchResults.length}
                  iconPath={PATHS.hash}
                />
                <ul className="space-y-1">
                  {searchResults.map((room) => (
                    <RoomItem
                      key={`search-${room.id || room.name}`}
                      room={room}
                      isActive={room.name === currentRoom}
                      currentUser={currentUser}
                      onlineUserMap={onlineUserMap}
                      onSelectRoom={handleRoomClick}
                      onSelectDm={handleDmClick}
                      onOpenProfile={onOpenProfile}
                      onOpenMenu={handleOpenMenu}
                    />
                  ))}
                </ul>
              </section>
            )}

            {searchError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-2xl border border-red-500/20 bg-red-500/10 px-3 py-2.5 text-[11px] leading-5 text-red-200 animate-fade-in motion-reduce:animate-none"
              >
                <Icon path={PATHS.alert} className="mt-0.5 h-4 w-4 shrink-0" />
                <span>جستجو ناموفق بود. اتصال خود را بررسی کنید و دوباره تلاش کنید.</span>
              </div>
            )}

            {searching && !hasSearchResults && !hasUserResults && !searchError && <SearchSkeleton />}

            {showSearchEmpty && (
              <EmptyState
                iconPath={PATHS.search}
                title="نتیجه‌ای پیدا نشد"
                description="نام اتاق یا کاربر دیگری را امتحان کنید."
                actionLabel="پاک کردن جستجو"
                onAction={clearSearch}
              />
            )}
          </div>
        ) : hasRooms ? (
          <div className="space-y-4">
            {sections.map((section) => (
              <section key={section.key} aria-label={section.label}>
                <SectionHeader
                  label={section.label}
                  count={section.items.length}
                  iconPath={section.icon}
                />
                <ul className="space-y-1">
                  {section.items.map((room) => (
                    <RoomItem
                      key={room.id || room.name}
                      room={room}
                      isActive={room.name === currentRoom}
                      currentUser={currentUser}
                      onlineUserMap={onlineUserMap}
                      onSelectRoom={handleRoomClick}
                      onSelectDm={handleDmClick}
                      onOpenProfile={onOpenProfile}
                      onOpenMenu={handleOpenMenu}
                    />
                  ))}
                </ul>
              </section>
            ))}
          </div>
        ) : (
          <EmptyState
            iconPath={PATHS.chat}
            title="هنوز گفتگویی ندارید"
            description="یک اتاق عمومی یا خصوصی بسازید و گفتگو را شروع کنید."
          />
        )}
      </div>

      {(canManageInvite || (currentRoom && !currentRoomIsDm)) && (
        <footer className="relative z-10 shrink-0 space-y-2 border-t border-white/[0.08] bg-surface-950/55 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-xl">
          {canManageInvite && (
            <button
              type="button"
              onClick={() => setInviteRoom({ name: currentRoom, isPrivate: Boolean(currentRoomObj?.isPrivate) })}
              className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-primary-400/25 bg-primary-500/15 px-3 text-xs font-semibold text-primary-100 transition-colors duration-200 hover:bg-primary-500/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
            >
              <Icon path={PATHS.users} className="h-4 w-4" />
              مدیریت دعوت و اعضا
            </button>
          )}

          {currentRoom && !currentRoomIsDm && (
            <button
              type="button"
              onClick={handleLeaveCurrent}
              className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-3 text-xs font-medium text-red-300 transition-colors duration-200 hover:bg-red-500/10 hover:text-red-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400/70"
            >
              <Icon path={isCurrentRoomCreator ? PATHS.trash : PATHS.logout} className="h-4 w-4" />
              {isCurrentRoomCreator ? `حذف گروه ${currentRoom}` : `حذف ${currentRoom} از لیست من`}
            </button>
          )}
        </footer>
      )}

      <ContextMenu
        x={contextMenu.x}
        y={contextMenu.y}
        items={contextMenuItems}
        onClose={closeContextMenu}
      />

      {confirmDialogContent && (
        <ConfirmDialog
          isOpen={Boolean(confirmState)}
          onClose={() => setConfirmState(null)}
          onConfirm={confirmDialogContent.onConfirm}
          title={confirmDialogContent.title}
          message={confirmDialogContent.message}
          confirmLabel={confirmDialogContent.confirmLabel}
          danger={confirmDialogContent.danger}
        />
      )}

      {inviteRoom && (
        <InvitePanel
          roomName={inviteRoom.name}
          isPrivate={inviteRoom.isPrivate}
          onClose={() => setInviteRoom(null)}
          onCreateInvite={onCreateInvite}
          onRevokeInvite={onRevokeInvite}
          onGetMembers={onGetMembers}
          onGetInviteInfo={onGetInviteInfo}
          onInviteUser={onInviteUser}
        />
      )}
    </div>
  );
}
