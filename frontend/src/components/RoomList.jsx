import { useState, useRef, useEffect, useCallback, useMemo, memo } from 'react';
import ContextMenu from './ContextMenu';
import ConfirmDialog from './ConfirmDialog';
import Avatar from './Avatar';
import InvitePanel from './InvitePanel';
import { sileo } from 'sileo';
import { LockIcon, CopyIcon, UsersIcon } from './icons';

const isDmRoom = (room) => {
  if (!room) return false;
  if (typeof room.isDm === 'boolean') return room.isDm;
  return Boolean(room.isPrivate && (room.dmPartnerId || room.dmPartnerUsername));
};

// RoomItem با memo — فقط وقتی props تغییر کنه رندر می‌شه
const RoomItem = memo(function RoomItem({
  room,
  currentRoom,
  onSwitch,
  onOpenDM,
  onOpenProfile,
  onContextMenu,
  showPartnerStatus = false,
  onAfterClick,
  onlineUserMap = new Map(),
}) {
  const isCurrentRoom = room.name === currentRoom;
  const isDm = isDmRoom(room);
  const isPrivateChannel = Boolean(room.isPrivate && !isDm);

  // O(1) lookup به جای O(n) .some()
  const partnerOnline = isDm && room.dmPartnerUsername
    ? onlineUserMap.has(room.dmPartnerUsername)
    : false;

  const handleItemClick = useCallback(() => {
    if (isDm && room.dmPartnerId && onOpenDM) {
      onOpenDM(room.dmPartnerId, room.dmPartnerUsername);
      onAfterClick?.();
    } else {
      onSwitch(room.name);
    }
  }, [isDm, room.dmPartnerId, room.dmPartnerUsername, onOpenDM, onAfterClick, onSwitch, room.name]);

  const handleProfileClick = useCallback((e) => {
    e.stopPropagation();
    onOpenProfile?.(room.dmPartnerUsername);
  }, [onOpenProfile, room.dmPartnerUsername]);

  const handleContext = useCallback((e) => {
    onContextMenu(e, room);
  }, [onContextMenu, room]);

  return (
    <li className="relative group cursor-pointer" onContextMenu={handleContext}>
      <div
        className={`
          w-full rounded-xl text-sm font-medium transition-all duration-200 flex items-center justify-between card-hover
          ${isCurrentRoom
            ? 'bg-linear-to-r from-primary-600 to-primary-700 text-white shadow-glow-primary relative'
            : 'text-surface-300 hover:bg-white/5 hover:text-white'
          }
        `}
      >
        <button
          type="button"
          onClick={handleItemClick}
          className="flex-1 min-w-0 text-right px-3 py-2.5 flex items-center gap-2 cursor-pointer"
          aria-current={isCurrentRoom ? 'true' : 'false'}
          aria-label={isPrivateChannel ? `کانال خصوصی ${room.name}` : room.name}
        >
          <div className="relative shrink-0">
            {isDm ? (
              <Avatar
                username={room.dmPartnerUsername}
                avatarIndex={room.avatarIndex}
                avatarUrl={room.avatarUrl}
                avatarThumbUrl={room.avatarThumbUrl}
                color={room.dmPartnerAvatar}
                size="sm"
                status={partnerOnline ? 'online' : 'offline'}
              />
            ) : isPrivateChannel ? (
              <LockIcon className="w-5 h-5 opacity-70 group-hover:opacity-100 transition-opacity" />
            ) : (
              <svg className="w-5 h-5 opacity-60 group-hover:opacity-100 transition-opacity" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
              </svg>
            )}
          </div>

          <span className="min-w-0 flex-1">
            <span className={`block truncate ${isPrivateChannel ? 'italic' : ''}`}>
              {isDm ? room.dmPartnerUsername || '@' : `#${room.name}`}
            </span>
            {isDm && showPartnerStatus && (
              <span className={`inline-flex items-center gap-1 mt-0.5 px-1.5 py-0.5 rounded-md text-[10px] font-medium w-fit ${partnerOnline ? 'bg-green-500/15 text-green-300 ring-1 ring-inset ring-green-500/30' : 'bg-surface-700/60 text-surface-300 ring-1 ring-inset ring-white/5'}`}>
                <span className={`w-1.5 h-1.5 rounded-full ${partnerOnline ? 'bg-green-400' : 'bg-surface-400'}`} />
                {partnerOnline ? 'آنلاین' : 'آفلاین'}
              </span>
            )}
          </span>
        </button>

        {isDm && onOpenProfile && room.dmPartnerUsername && (
          <button
            type="button"
            onClick={handleProfileClick}
            className={`p-2 ml-1 cursor-pointer mr-1 rounded-lg transition-colors shrink-0 ${isCurrentRoom ? 'text-white/70 hover:text-white hover:bg-white/10' : 'text-surface-500 hover:text-white hover:bg-white/10'}`}
            title="مشاهده پروفایل"
            aria-label="مشاهده پروفایل"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
          </button>
        )}
      </div>
    </li>
  );
});

//  آیکون‌های memo شده
const DeleteIcon = memo(() => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
  </svg>
));

const LeaveIcon = memo(() => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
  </svg>
));

const JoinIcon = memo(() => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
  </svg>
));

const ManageIcon = memo(() => <UsersIcon className="w-5 h-5" />);
const CopyLinkIcon = memo(() => <CopyIcon className="w-5 h-5" />);

// ============================================================
// کامپوننت اصلی
// ============================================================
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
  onClose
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
  const [inviteRoom, setInviteRoom] = useState(null);
  const searchTimeoutRef = useRef(null);
  const inputRef = useRef(null);
  const [contextMenu, setContextMenu] = useState({ x: null, y: null, room: null });
  const [confirmState, setConfirmState] = useState(null);

  //  Map برای lookup سریع — O(1) به جای O(n)
  const onlineUserMap = useMemo(() => {
    const map = new Map();
    for (const u of onlineUsers) {
      if (u.id) map.set(u.id, u);
      if (u.username) map.set(u.username, u);
    }
    return map;
  }, [onlineUsers]);

  // محاسبات فقط وقتی وابستگی‌ها تغییر کنن
  const displayRooms = useMemo(
    () => (showSearch ? searchResults : rooms),
    [showSearch, searchResults, rooms]
  );

  const dmRooms = useMemo(
    () => displayRooms.filter((r) => isDmRoom(r)),
    [displayRooms]
  );

  const privateChannels = useMemo(
    () => displayRooms.filter((r) => r.isPrivate && !isDmRoom(r)),
    [displayRooms]
  );

  const publicRooms = useMemo(
    () => displayRooms.filter((r) => !r.isPrivate),
    [displayRooms]
  );

  const currentRoomObj = useMemo(
    () => rooms.find(r => r.name === currentRoom),
    [rooms, currentRoom]
  );

  const isCurrentRoomCreator = useMemo(
    () => currentRoomObj?.createdBy === currentUser,
    [currentRoomObj, currentUser]
  );

  const hasDmRooms = dmRooms.length > 0;
  const hasPrivateChannels = privateChannels.length > 0;
  const hasPublicRooms = publicRooms.length > 0;
  const hasSearchResults = searchResults.length > 0;
  const hasUserResults = userResults.length > 0;
  const hasGroupedRooms = hasDmRooms || hasPrivateChannels || hasPublicRooms;

  useEffect(() => {
    if (showCreate) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [showCreate]);

  const handleCreate = useCallback(async (e) => {
    e.preventDefault();
    if (!newRoom.trim()) return;
    setCreating(true);
    setError('');
    const res = await onCreate(newRoom.trim(), newRoomPrivate);
    if (res.error) setError(res.error);
    else {
      setNewRoom('');
      setNewRoomPrivate(false);
      setShowCreate(false);
    }
    setCreating(false);
  }, [newRoom, newRoomPrivate, onCreate]);

  const clearSearch = useCallback(() => {
    setSearchQuery('');
    setShowSearch(false);
    setSearchResults([]);
    setUserResults([]);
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

  const handleSearch = useCallback((query) => {
    setSearchQuery(query);
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);

    const trimmed = query.trim();
    if (!trimmed || trimmed.length < 2) {
      setShowSearch(false);
      setSearchResults([]);
      setUserResults([]);
      return;
    }

    setShowSearch(true);
    searchTimeoutRef.current = setTimeout(async () => {
      try {
        const res = await onSearchRooms(trimmed);
        setSearchResults(res?.rooms ?? []);
        setUserResults(res?.users ?? []);
      } catch (err) {
        console.error('Search error:', err);
        setSearchResults([]);
        setUserResults([]);
      }
    }, 250);
  }, [onSearchRooms]);

  useEffect(() => () => {
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
  }, []);

  const handleRoomClick = useCallback((roomName) => {
    onSwitch(roomName);
    clearSearch();
    onClose?.();
  }, [onSwitch, clearSearch, onClose]);

  const handleContextMenu = useCallback((e, room) => {
    e.preventDefault();
    setContextMenu({ x: e.clientX, y: e.clientY, room });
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
    // اگر از قبل لینک فعالی هست، همان را کپی کن؛ در غیر این صورت لینک تازه بساز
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
      return [{ label: 'پیوستن به اتاق', icon: <JoinIcon />, onClick: () => handleRoomClick(room.name) }];
    }

    const items = [];

    if (!isDm && isAdmin) {
      items.push({
        label: 'مدیریت دعوت',
        icon: <ManageIcon />,
        onClick: () => setInviteRoom({ name: room.name, isPrivate: Boolean(room.isPrivate) }),
      });
      items.push({
        label: 'کپی لینک دعوت',
        icon: <CopyLinkIcon />,
        onClick: () => handleCopyInvite(room),
      });
    }

    if (!room.isPrivate && isCreator) {
      items.push({ label: 'حذف گروه (کامل)', icon: <DeleteIcon />, danger: true, onClick: () => handleDelete(room.name) });
      items.push({ label: 'خروج از گروه', icon: <LeaveIcon />, danger: true, onClick: () => handleLeave(room.name) });
    } else {
      items.push({ label: 'حذف از لیست من', icon: <LeaveIcon />, danger: true, onClick: () => handleLeave(room.name) });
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

  const currentRoomIsDm = Boolean(currentRoomObj && isDmRoom(currentRoomObj));
  const canManageInvite = Boolean(
    currentRoomObj && !currentRoomIsDm
    && (currentRoomObj.role === 'admin' || currentRoomObj.createdBy === currentUser)
  );

  return (
    <div className="flex flex-col h-full bg-surface-950/40 backdrop-blur-sm relative">
      {/* Header */}
      <div className="p-4 border-b border-white/10 flex items-center justify-between backdrop-blur-sm">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-linear-to-br from-primary-500/20 to-accent-500/20 flex items-center justify-center">
            <svg className="w-4 h-4 text-primary-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
            </svg>
          </div>
          <h2 className="font-bold text-sm text-surface-300 uppercase tracking-wider">اتاق‌ها</h2>
        </div>
        <button
          onClick={() => setShowCreate((v) => !v)}
          className="btn-ghost p-2 rounded-xl text-surface-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
          aria-label="ایجاد اتاق جدید"
          aria-expanded={showCreate}
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
        </button>
      </div>

      {/* Search */}
      <div className="px-3 pt-3 pb-1">
        <div className="relative">
          <input
            type="text"
            placeholder="جستجوی اتاق یا کاربر..."
            value={searchQuery}
            onChange={(e) => handleSearch(e.target.value)}
            className="w-full bg-surface-900/50 border border-white/10 outline-none text-white rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-primary-500 focus:border-transparent pr-10"
            aria-label="جستجوی اتاق یا کاربر"
          />
          <svg className="w-4 h-4 text-surface-500 absolute right-3 top-1/2 -translate-y-1/2" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>
      </div>

      {showSearch && (hasSearchResults || hasUserResults) && (
        <div className="px-3 py-2 text-xs text-surface-500 uppercase tracking-wider border-b border-white/10 bg-surface-900/30">
          نتایج جستجو
        </div>
      )}

      {/* List */}
      <ul className="flex-1 overflow-y-auto p-2 space-y-1 scrollbar-thin" role="list" aria-label="Chat rooms">
        {showSearch && hasUserResults && (
          <>
            <li className="px-2 py-1 text-xs text-surface-500 uppercase tracking-wider">کاربران</li>
            {userResults.map((u) => {
              const isUserOnline = onlineUserMap.has(u.id) || onlineUserMap.has(u.username);
              return (
                <li key={`user-${u.id}`}>
                  <div className="w-full px-2 py-2 rounded-xl transition-all duration-200 flex items-center justify-between text-surface-300 hover:bg-white/5 card-hover">
                    <button
                      onClick={() => { onOpenDM?.(u.id, u.username); clearSearch(); }}
                      className="flex-1 min-w-0 flex items-center gap-2 text-right cursor-pointer"
                      title="ارسال پیام"
                    >
                      <Avatar
                        username={u.username}
                        avatarIndex={u.avatarIndex}
                        avatarUrl={u.avatarUrl}
                        avatarThumbUrl={u.avatarThumbUrl}
                        size="md"
                        status={isUserOnline ? 'online' : 'offline'}
                      />
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium text-surface-200">{u.username}</span>
                        <span className={`block text-[10px] ${isUserOnline ? 'text-green-400' : 'text-surface-500'}`}>
                          {isUserOnline ? 'آنلاین' : 'آفلاین — ارسال پیام ممکن است'}
                        </span>
                      </span>
                    </button>
                    <button
                      onClick={() => onOpenProfile?.(u.username)}
                      className="p-2 rounded-lg text-surface-500 hover:text-white hover:bg-white/10 transition-colors shrink-0 cursor-pointer"
                      title="مشاهده پروفایل"
                      aria-label="مشاهده پروفایل"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                    </button>
                  </div>
                </li>
              );
            })}
          </>
        )}

        {showSearch && hasSearchResults && hasUserResults && (
          <li className="px-2 py-1 text-xs text-surface-500 uppercase tracking-wider">اتاق‌ها</li>
        )}

        {displayRooms.length === 0 && !showSearch && (
          <p className="text-center text-surface-500 text-xs mt-4">اتاقی یافت نشد.</p>
        )}

        {displayRooms.length === 0 && showSearch && !hasUserResults && (
          <p className="text-center text-surface-500 text-xs mt-4">اتاق یا کاربری با این نام یافت نشد.</p>
        )}

        {hasDmRooms && (
          <>
            {!showSearch && <li className="px-2 py-1 text-xs text-surface-500 uppercase tracking-wider">چت‌های خصوصی</li>}
            {dmRooms.map((r) => (
              <RoomItem
                key={r.id}
                room={r}
                currentRoom={currentRoom}
                currentUser={currentUser}
                onSwitch={handleRoomClick}
                onAfterClick={() => { clearSearch(); onClose?.(); }}
                onlineUserMap={onlineUserMap}
                onOpenDM={onOpenDM}
                onOpenProfile={onOpenProfile}
                onContextMenu={handleContextMenu}
                showPartnerStatus={!showSearch}
              />
            ))}
          </>
        )}

        {hasPrivateChannels && (
          <>
            {!showSearch && <li className="px-2 py-1 text-xs text-surface-500 uppercase tracking-wider">کانال‌های خصوصی</li>}
            {privateChannels.map((r) => (
              <RoomItem
                key={r.id}
                room={r}
                currentRoom={currentRoom}
                currentUser={currentUser}
                onSwitch={handleRoomClick}
                onContextMenu={handleContextMenu}
                onlineUserMap={onlineUserMap}
              />
            ))}
          </>
        )}

        {hasPublicRooms && (
          <>
            {!showSearch && hasGroupedRooms && (hasDmRooms || hasPrivateChannels) && (
              <li className="px-2 py-1 text-xs text-surface-500 uppercase tracking-wider">کانال‌های عمومی</li>
            )}
            {publicRooms.map((r) => (
              <RoomItem
                key={r.id}
                room={r}
                currentRoom={currentRoom}
                currentUser={currentUser}
                onSwitch={handleRoomClick}
                onContextMenu={handleContextMenu}
                onlineUserMap={onlineUserMap}
              />
            ))}
          </>
        )}
      </ul>

      {/* مدیریت دعوت برای اتاق فعلی */}
      {canManageInvite && (
        <div className="px-3 pt-3">
          <button
            type="button"
            onClick={() => setInviteRoom({ name: currentRoom, isPrivate: Boolean(currentRoomObj?.isPrivate) })}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-medium bg-primary-600/90 hover:bg-primary-600 text-white shadow-glow-primary transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
          >
            <UsersIcon className="w-4 h-4" />
            مدیریت دعوت
          </button>
        </div>
      )}

      {/* Leave/Delete current room */}
      {currentRoom && !currentRoomIsDm && (
        <div className="p-3 border-t border-white/10">
          <button
            onClick={handleLeaveCurrent}
            className="w-full text-center text-sm text-red-400 hover:text-red-300 py-2.5 rounded-xl hover:bg-red-500/10 transition-colors flex items-center justify-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
            {isCurrentRoomCreator ? `حذف گروه #${currentRoom}` : `حذف #${currentRoom} از لیست من`}
          </button>
        </div>
      )}

      {/* Create room form */}
      {showCreate && (
        <form onSubmit={handleCreate} className="p-3 border-t border-white/10 animate-slide-down space-y-2.5">
          <div className="relative">
            <input
              ref={inputRef}
              value={newRoom}
              onChange={(e) => setNewRoom(e.target.value)}
              placeholder="نام اتاق جدید..."
              className="input-sm w-full bg-surface-800 border border-white/10 text-white rounded-xl px-4 py-2.5 text-[16px] focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              disabled={creating}
              autoComplete="off"
              aria-label="نام اتاق جدید"
            />
          </div>

          <fieldset className="space-y-1.5">
            <legend className="sr-only">نوع اتاق</legend>
            <label className={`flex items-start gap-2 px-3 py-2 rounded-xl border cursor-pointer transition-colors ${!newRoomPrivate ? 'border-primary-500/50 bg-primary-500/10' : 'border-white/10 hover:bg-white/5'}`}>
              <input
                type="radio"
                name="room-visibility"
                checked={!newRoomPrivate}
                onChange={() => setNewRoomPrivate(false)}
                className="mt-0.5 accent-primary-500"
              />
              <span className="min-w-0">
                <span className="block text-xs font-medium text-surface-100">عمومی</span>
                <span className="block text-[10px] text-surface-500">همه می‌توانند ببینند و بپیوندند.</span>
              </span>
            </label>
            <label className={`flex items-start gap-2 px-3 py-2 rounded-xl border cursor-pointer transition-colors ${newRoomPrivate ? 'border-primary-500/50 bg-primary-500/10' : 'border-white/10 hover:bg-white/5'}`}>
              <input
                type="radio"
                name="room-visibility"
                checked={newRoomPrivate}
                onChange={() => setNewRoomPrivate(true)}
                className="mt-0.5 accent-primary-500"
              />
              <span className="min-w-0">
                <span className="flex items-center gap-1.5 text-xs font-medium text-surface-100">
                  <LockIcon className="w-3.5 h-3.5" />
                  خصوصی
                </span>
                <span className="block text-[10px] text-surface-500">فقط با دعوت می‌توان عضو شد.</span>
              </span>
            </label>
          </fieldset>

          <button
            type="submit"
            disabled={creating || !newRoom.trim()}
            className="w-full py-2.5 rounded-xl text-sm font-medium bg-primary-600 hover:bg-primary-700 text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
          >
            {creating ? 'در حال ساخت...' : 'ساخت اتاق'}
          </button>
          {error && <p className="text-red-400 text-xs animate-fade-in">{error}</p>}
        </form>
      )}

      {!showCreate && !showSearch && (
        <div className="p-4 border-t border-white/10">
          <p className="text-xs text-center text-surface-500">برای ایجاد اتاق روی + کلیک کنید</p>
        </div>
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

      {/* مودال مدیریت دعوت — تمام‌صفحه */}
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
