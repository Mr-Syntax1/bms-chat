import { useState, useEffect, useCallback, useRef, useTransition, lazy, Suspense } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import ChatHeader from './ChatHeader';
import MessageList from './MessageList';
import ChatInput from './ChatInput';
import ReplyBar from './ReplyBar';
import TypingIndicator from './TypingIndicator';
import RoomList from './RoomList';
import RoomInfoModal from './RoomInfoModal';
import NotificationPanel from './NotificationPanel';
import useNotificationStore from '../stores/notificationStore';
import { NOTIFICATION_CLICK_EVENT } from '../lib/browserNotifications';
import WelcomeScreen from './WelcomeScreen';
import { useWebRTC } from '../hooks/useWebRTC';
import { useGroupWebRTC } from '../hooks/useGroupWebRTC';
import GroupCallBanner from './GroupCallBanner';
import GameCallBanner from './GameCallBanner';
import { usePageMeta } from '../hooks/usePageMeta';
import { useDeviceType } from '../hooks/useDeviceType';
const CallModal = lazy(() => import('./CallModal'));
const GroupCallModal = lazy(() => import('./GroupCallModal'));
const GameOverlay = lazy(() => import('../game/GameOverlay'));
const CampsiteBrowser = lazy(() => import('../game/ui/CampsiteBrowser'));
import GameErrorBoundary from '../game/GameErrorBoundary';

const QUIET_END_REASONS = new Set(['local-ended', 'rejected-local', 'unmounted']);

export default function Chat({ chat, user, onLogout }) {
  usePageMeta({
    title: 'BMS Chat — چت امن و سریع',
    description: 'با دوستان خود در اتاق‌های عمومی و خصوصی چت کنید. تماس تصویری، بازی سه‌بعدی و امکانات بیشتر.',
  });

  const {
    messages,
    unreadInfo,
    hasMore,
    loadingOlder,
    olderError,
    messagesLoading,
    loadOlderMessages,
    onlineUsers,
    typingUsers,
    rooms,
    currentRoom,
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
    switchRoom,
    leaveRoom,
    deleteRoom,
    searchRooms,
    openDM,
    deleteMessage,
    editMessage,
    reactToMessage,
    connected,
    fetchNotifications,
    markNotificationsAsRead,
    markMessagesAsRead,
    markRoomAsRead,
    markSingleNotificationAsRead,
  } = chat;

  const [isPending, startTransition] = useTransition();
  const { isDesktop } = useDeviceType();
  const [isLargeScreen, setIsLargeScreen] = useState(
    () => typeof window !== 'undefined'
      && typeof window.matchMedia === 'function'
      && window.matchMedia('(min-width: 1024px)').matches
  );
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined;
    const mql = window.matchMedia('(min-width: 1024px)');
    const update = () => setIsLargeScreen(mql.matches);
    update();
    if (typeof mql.addEventListener === 'function') {
      mql.addEventListener('change', update);
      return () => mql.removeEventListener('change', update);
    }
    mql.addListener?.(update);
    return () => mql.removeListener?.(update);
  }, []);
  const navigate = useNavigate();
  const [sidebar, setSidebar] = useState(null);
  const [groupCallExpanded, setGroupCallExpanded] = useState(true);
  const [gameRoomId, setGameRoomId] = useState(null);
  const [campsitesOpen, setCampsitesOpen] = useState(false);
  const [replyingTo, setReplyingTo] = useState(null);
  const [roomInfoName, setRoomInfoName] = useState(null);
  const [notificationPanelOpen, setNotificationPanelOpen] = useState(false);

  const unreadCount = useNotificationStore((s) => s.unreadCount);

  const closeSidebar = useCallback(() => setSidebar(null), []);

  const handleReply = useCallback((msg) => {
    if (!msg) return;
    const isMine = msg.senderId
      ? String(msg.senderId) === String(user?.id)
      : msg.sender === user?.username;
    setReplyingTo({
      id: msg.id,
      text: msg.text,
      fileName: msg.fileName,
      sender: msg.sender,
      isMine,
    });
  }, [user?.id, user?.username]);

  const cancelReply = useCallback(() => setReplyingTo(null), []);

  const handleSend = useCallback((payload) => {
    if (!replyingTo) {
      sendMessage(payload);
      return;
    }
    const base = typeof payload === 'string' ? { text: payload } : { ...payload };
    sendMessage({
      ...base,
      replyTo: replyingTo.id,
      replyPreview: {
        id: replyingTo.id,
        text: replyingTo.text,
        sender: replyingTo.sender,
        fileName: replyingTo.fileName,
      },
    });
    setReplyingTo(null);
  }, [replyingTo, sendMessage]);

  const location = useLocation();
  const handledNavRef = useRef(null);

  const rtc = useWebRTC({
    currentUser: user,
    connected: connected,
  });
  const groupCall = useGroupWebRTC({
    currentUser: user,
    connected,
    currentRoom,
    privateCallActive: rtc.callState !== 'idle',
  });
  const handleGroupCallToggle = useCallback((room) => {
    if (groupCall.callState !== 'idle') {
      setGroupCallExpanded(true);
      return;
    }
    setGroupCallExpanded(true);
    groupCall.toggleGroupCall(room);
  }, [groupCall]);

  const handleJoinGroupCall = useCallback((room) => {
    setGroupCallExpanded(true);
    groupCall.joinRoomCall(room);
  }, [groupCall]);

  const handleSwitchRoom = useCallback((roomName, isMobile = false) => {
    // اگر همین حالا داخل همین اتاق هستیم، هیچ کاری نکن (نه لودینگ، نه ری‌جوین)
    if (roomName === currentRoom) {
      if (isMobile) closeSidebar();
      return;
    }
    if (isMobile) closeSidebar();
    startTransition(() => {
      switchRoom(roomName);
    });
  }, [switchRoom, closeSidebar, currentRoom]);

  const toggleSidebar = useCallback((panel = 'rooms') => {
    setSidebar((prev) => (prev === panel ? null : panel));
  }, []);

  const handleGoHome = useCallback(() => {
    handleSwitchRoom(null);
  }, [handleSwitchRoom]);

  const handleOpenDM = useCallback(
    async (targetUserId, targetUsername) => {
      //  اگر همین حالا داخل همین DM هستیم، هیچ کاری نکن
      const currentRoomObj = rooms.find(r => r.name === currentRoom);
      if (currentRoomObj?.isPrivate && currentRoomObj?.dmPartnerId === targetUserId) {
        closeSidebar();
        return;
      }
      // اجرای مستقیم (نه داخل ترنزیشن async) تا اسکلت لودینگ DM همان لحظه نمایش داده شود
      closeSidebar();
      const res = await openDM(targetUserId, targetUsername);
      if (res?.success) closeSidebar();
    },
    [openDM, closeSidebar, rooms, currentRoom]
  );
  const handleOpenProfile = useCallback(
    (username) => {
      if (username) navigate(`/profile/${username}`);
      else navigate('/profile');
    },
    [navigate]
  );

  const lastMarkedReadRef = useRef(null);
  useEffect(() => {
    if (!currentRoom || messages.length === 0 || !user?.id) return undefined;
    const unseenIds = messages
      .filter(m => m.senderId !== user.id && !m.readBy?.includes(user.id))
      .map(m => m.id || m._id)
      .filter(id => id);
    if (unseenIds.length === 0) return undefined;

    const lastId = unseenIds[unseenIds.length - 1];
    const key = `${currentRoom}:${lastId}`;
    if (lastMarkedReadRef.current === key) return undefined;

    const timer = setTimeout(() => {
      if (lastMarkedReadRef.current === key) return;
      lastMarkedReadRef.current = key;
      markMessagesAsRead(currentRoom, unseenIds);
    }, 500);
    return () => clearTimeout(timer);
  }, [messages, currentRoom, user?.id, markMessagesAsRead]);

  useEffect(() => {
    const state = location.state;
    if (!state) return;
    const navKey = `${state.ts ?? ''}|${state.dmTarget?.id ?? state.roomToJoin ?? ''}`;
    if (handledNavRef.current === navKey) return;
    handledNavRef.current = navKey;

    if (state.dmTarget) {
      const { id, username } = state.dmTarget;
      openDM(id, username);
    } else if (state.roomToJoin) {
      switchRoom(state.roomToJoin);
    }

    // پاک کردن state از تاریخچه مرورگر تا با رفرش کردن صفحه دوباره اجرا نشود
    window.history.replaceState({}, document.title);
  }, [location.state, openDM, switchRoom]);

  // پشتیبانی از لینک‌های مستقیم: /chat?room=<name> و /chat?dm=<userId>&name=<username>
  // (کلیک روی اعلان پوش هم با همین پارامترها باز می‌شود)
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const roomParam = params.get('room');
    const dmParam = params.get('dm');
    if (!roomParam && !dmParam) return;

    const navKey = `q|${dmParam ?? ''}|${roomParam ?? ''}`;
    if (handledNavRef.current === navKey) return;
    handledNavRef.current = navKey;

    if (dmParam) {
      openDM(dmParam, params.get('name') || 'گفتگو');
    } else if (roomParam) {
      switchRoom(roomParam);
    }

    params.delete('room');
    params.delete('dm');
    params.delete('name');
    const qs = params.toString();
    navigate(`/chat${qs ? `?${qs}` : ''}`, { replace: true });
  }, [location.search, navigate, openDM, switchRoom]);

  // کلیک روی نوتیفیکیشن (مرورگر یا Service Worker) → باز کردن همان اتاق/DM
  useEffect(() => {
    const handleBrowserClick = (e) => {
      const { roomId, roomName, senderId } = e.detail || {};
      const targetRoom = roomName || roomId;
      if (!targetRoom && !senderId) return;
      if (typeof targetRoom === 'string' && targetRoom.startsWith('dm_')) {
        handleOpenDM(senderId, 'گفتگو');
      } else if (targetRoom) {
        handleSwitchRoom(targetRoom);
      }
    };

    const handleSwMessage = (event) => {
      if (event.data?.type !== 'NOTIFICATION_CLICK') return;
      const { roomId, senderId } = event.data;
      if (typeof roomId === 'string' && roomId.startsWith('dm_')) {
        handleOpenDM(senderId, 'گفتگو');
      } else if (roomId) {
        handleSwitchRoom(roomId);
      }
    };

    window.addEventListener(NOTIFICATION_CLICK_EVENT, handleBrowserClick);
    navigator.serviceWorker?.addEventListener('message', handleSwMessage);

    return () => {
      window.removeEventListener(NOTIFICATION_CLICK_EVENT, handleBrowserClick);
      navigator.serviceWorker?.removeEventListener('message', handleSwMessage);
    };
  }, [handleOpenDM, handleSwitchRoom]);

  const handleOpenNotifications = useCallback(() => {
    setNotificationPanelOpen((prev) => {
      const next = !prev;
      if (next) fetchNotifications?.();
      return next;
    });
  }, [fetchNotifications]);

  // کلیک روی یک اعلان در پنل → رفتن به همان اتاق/گفتگو
  const handleSelectNotification = useCallback(
    (notif) => {
      if (!notif?.roomName && !notif?.roomId) return;
      const targetRoom = notif.roomName || notif.roomId;
      const isDm = typeof targetRoom === 'string' && targetRoom.startsWith('dm_');

      if (isDm) {
        handleOpenDM(notif.senderId, notif.title);
      } else {
        handleSwitchRoom(targetRoom);
        closeSidebar();
      }

      // همگام‌سازی «خوانده‌شده» با سرور
      markSingleNotificationAsRead?.(notif.id, targetRoom);
    },
    [handleOpenDM, handleSwitchRoom, closeSidebar, markSingleNotificationAsRead]
  );

  const handleMarkAllNotificationsRead = useCallback((items) => {
    const list = Array.isArray(items)
      ? items
      : useNotificationStore.getState().notifications;
    const rooms = [
      ...new Set(
        list
          .filter((n) => n && !n.read)
          .map((n) => n.roomName || n.roomId)
          .filter(Boolean)
      ),
    ];

    useNotificationStore.getState().markAllAsRead();
    markNotificationsAsRead?.();
    rooms.forEach((roomName) => markRoomAsRead?.(roomName));
  }, [markNotificationsAsRead, markRoomAsRead]);

  // باز کردن کمپ آتش برای اتاق جاری
  const handleOpenGame = useCallback(() => {
    if (!isDesktop || !currentRoom) return;
    setGameRoomId(currentRoom);
  }, [currentRoom, isDesktop]);

  const handleCloseGame = useCallback(() => setGameRoomId(null), []);

  const handleJoinRoomByName = useCallback(async (name) => {
    const res = await joinRoomByName(name);
    if (res?.error) return res;
    if (name !== currentRoom) {
      startTransition(() => {
        switchRoom(name);
      });
    }
    return res;
  }, [joinRoomByName, currentRoom, switchRoom]);

  // ورود به یک کمپ از مرورگر: اتاق چت عوض می‌شود و بازی همان اتاق باز می‌شود
  const handleJoinCampsite = useCallback((roomId) => {
    if (!isDesktop || !roomId) return;
    setCampsitesOpen(false);
    if (roomId !== currentRoom) {
      startTransition(() => {
        switchRoom(roomId);
      });
    }
    setGameRoomId(roomId);
  }, [switchRoom, currentRoom, isDesktop]);

  return (
    // 🔑 قانون ۱: ارتفاع دقیق داینامیک + جلوگیری مطلق از اسکرول کل صفحه
    <div className="h-[100dvh] w-full flex flex-col overflow-hidden relative bg-transparent text-surface-50">

      {/* 🔑 قانون ۲: هدر هرگز نباید کوچک شود (shrink-0) */}
      <div className="shrink-0 z-20 relative">
        <ChatHeader
          isConnected={connected}
          rooms={rooms}
          onGoHome={handleGoHome}
          user={user}
          onlineUsers={onlineUsers}
          onlineCount={onlineUsers.length}
          roomName={currentRoom}
          onLogout={onLogout}
          onToggleSidebar={() => toggleSidebar('rooms')}
          onOpenProfile={handleOpenProfile}
          unreadNotifications={unreadCount}
          onOpenNotifications={handleOpenNotifications}
          onStartCall={rtc.startCall}
          onGroupCallToggle={handleGroupCallToggle}
          inGroupCall={groupCall.callState !== 'idle'}
          onOpenGame={handleOpenGame}
          onBrowseCampsites={() => setCampsitesOpen(true)}
          onOpenRoomInfo={(name) => { if (name) setRoomInfoName(name); }}
          isDesktop={isDesktop}
        />
      </div>

      {currentRoom && (
        <div className="shrink-0 z-20 relative">
          <GroupCallBanner
            activeCall={groupCall.activeRoomCall}
            inCall={groupCall.callState !== 'idle'}
            participants={groupCall.participants}
            currentUserId={user?.id}
            duration={groupCall.duration}
            isMuted={groupCall.isMuted}
            isVideoOn={groupCall.isVideoOn}
            isScreenSharing={groupCall.isScreenSharing}
            onJoin={() => handleJoinGroupCall(currentRoom)}
            onEnd={groupCall.endCall}
            onToggleMute={groupCall.toggleMute}
            onExpand={() => setGroupCallExpanded(true)}
          />

          {/* بنر «X نفر در حال بازی» — از حضور بازی همان اتاق تغذیه می‌شود */}
          {isDesktop && (
            <GameCallBanner
              roomName={currentRoom}
              currentUserId={user?.id}
              onJoinGame={handleOpenGame}
            />
          )}
        </div>
      )}

      {/* 🔑 قانون ۳: بخش میانی تمام فضای باقیمانده را می‌گیرد و overflow آن مخفی است */}
      <div className="flex-1 flex overflow-hidden min-h-0 relative z-10">

        {/* سایدبار دسکتاپ */}
        {isLargeScreen && (
          <aside className="hidden lg:flex w-72 shrink-0 flex-col border-r border-white/10 glass-panel-strong">
            <RoomList
              rooms={rooms}
              onlineUsers={onlineUsers}
              currentRoom={currentRoom}
              onSwitch={(name) => handleSwitchRoom(name, false)}
              onCreate={createRoom}
              onDelete={deleteRoom}
              onLeave={leaveRoom}
              onOpenDM={handleOpenDM}
              onSearchRooms={searchRooms}
              onOpenProfile={handleOpenProfile}
              onCreateInvite={createInviteLink}
              onRevokeInvite={revokeInvite}
              onGetMembers={getRoomMembers}
              onGetInviteInfo={getInviteInfo}
              onInviteUser={inviteUserByUsername}
              currentUser={user?.id}
            />
          </aside>
        )}

        {/* بخش اصلی چت */}
        <main className="flex-1 flex flex-col min-w-0 min-h-0 relative bg-surface-950/30">
          {/* 🔑 قانون ۴: کانتینر داخلی باید flex-col و min-h-0 باشد تا فرزندانش درست رفتار کنند */}
          <div className="flex-1 flex flex-col min-h-0 transition-opacity duration-200 opacity-100">
            {currentRoom ? (
              <>
                {/* MessageList خودش باید flex-1 min-h-0 داشته باشد */}
                <MessageList
                  key={currentRoom}
                  messages={messages}
                  unreadInfo={unreadInfo}
                  currentUsername={user?.username}
                  onDeleteMessage={deleteMessage}
                  onEditMessage={editMessage}
                  onReactToMessage={reactToMessage}
                  onReply={handleReply}
                  currentUserId={user?.id}
                  hasMore={hasMore}
                  loadingOlder={loadingOlder}
                  olderError={olderError}
                  onLoadOlder={loadOlderMessages}
                  loadingMessages={isPending || messagesLoading}
                  roomName={currentRoom}
                />

                {/* 🔑 قانون ۵: المان‌های ثابت پایین صفحه باید shrink-0 باشند */}
                <div className="shrink-0">
                  <TypingIndicator users={typingUsers.filter((u) => u && u !== user?.username)} />
                </div>

                <div className="shrink-0">
                  <ReplyBar replyTo={replyingTo} onCancel={cancelReply} />
                  <ChatInput onSend={handleSend} onTyping={setTyping} room={currentRoom} />
                </div>
              </>
            ) : (
              <WelcomeScreen
                user={user}
                rooms={rooms}
                onSelectRoom={handleSwitchRoom}
                onCreateRoom={createRoom}
              />
            )}
          </div>
        </main>
      </div>

      {/* مودال‌های تماس فقط هنگام وجود تماس/خطا بارگذاری و mount می‌شوند */}
      <Suspense fallback={null}>
        {(groupCall.callState !== 'idle'
          || groupCall.error
          || (groupCall.endReason && !QUIET_END_REASONS.has(groupCall.endReason))) && (
          <GroupCallModal
            call={groupCall}
            user={user}
            title={currentRoom}
            expanded={groupCallExpanded}
            onCollapse={() => setGroupCallExpanded(false)}
            onExpand={() => setGroupCallExpanded(true)}
          />
        )}
        {(rtc.callState !== 'idle'
          || rtc.error
          || (rtc.endReason && !QUIET_END_REASONS.has(rtc.endReason))) && (
          <CallModal
            call={rtc}
            user={user}
            isCalling={rtc.callState === 'calling' || rtc.callState === 'connecting' || rtc.callState === 'connected'}
            incomingCall={rtc.incomingCall}
            remoteUser={rtc.peer}
            localStream={rtc.localStream}
            remoteStream={rtc.remoteStream}
            callState={rtc.callState}
            callType={rtc.callType}
            isMuted={rtc.isMuted}
            isVideoOn={!rtc.isCameraOff}
            duration={rtc.duration}
            error={rtc.error}
            endReason={rtc.endReason}
            onAnswer={rtc.acceptCall}
            onDecline={rtc.rejectCall}
            onEnd={rtc.endCall}
            onToggleMute={rtc.toggleMute}
            onToggleVideo={rtc.toggleCamera}
            isScreenSharing={rtc.isScreenSharing}
            isDeafened={rtc.isDeafened}
            remoteScreenSharing={rtc.remoteScreenSharing}
            participants={rtc.participants}
            onToggleDeafen={rtc.toggleDeafen}
            onToggleScreenShare={rtc.toggleScreenShare}
          />
        )}
      </Suspense>

      {/* کمپ آتش (بازی سه‌بعدی چندنفره) */}
      {isDesktop && (
      <Suspense fallback={<div className="hidden">Loading...</div>}>
        {/* مرز خطای بازی همیشه mount می‌ماند تا خطای teardown هنگام بستن
            صحنه (masked removeChild مربوط به drei <Html>) فقط بازی را ببندد
            و چت سالم بماند. */}
        <GameErrorBoundary roomId={gameRoomId} onError={handleCloseGame}>
          {gameRoomId && gameRoomId === currentRoom && (
            <GameOverlay
              roomId={gameRoomId}
              user={user}
              onClose={handleCloseGame}
            />
          )}
        </GameErrorBoundary>

        {/* مرور کمپ‌های فعال */}
        <CampsiteBrowser
          open={campsitesOpen}
          onClose={() => setCampsitesOpen(false)}
          onJoin={handleJoinCampsite}
          currentRoomId={currentRoom}
        />
      </Suspense>
      )}

      {/* مودال اطلاعات اتاق */}
      {roomInfoName && (
        <RoomInfoModal
          roomName={roomInfoName}
          onClose={() => setRoomInfoName(null)}
          onGetRoomInfo={getRoomInfo}
          onGetInviteInfo={getInviteInfo}
          onCreateInvite={createInviteLink}
          onUpdateDescription={updateRoomDescription}
          onJoin={handleJoinRoomByName}
          onRemoveMember={removeRoomMember}
          currentUserId={user?.id}
        />
      )}

      {/* سایدبار موبایل */}
      {sidebar && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm animate-fade-in lg:hidden"
            onClick={closeSidebar}
          />
          <div className="fixed top-0 z-50 h-full w-80 max-w-[85vw] glass-panel-strong flex flex-col shadow-2xl right-0 left-auto slide-in-right lg:hidden">
            {sidebar === 'rooms' && (
              <RoomList
                rooms={rooms}
                onlineUsers={onlineUsers}
                currentRoom={currentRoom}
                onSwitch={(name) => handleSwitchRoom(name, true)}
                onCreate={createRoom}
                onDelete={deleteRoom}
                onLeave={leaveRoom}
                onOpenDM={handleOpenDM}
                onSearchRooms={searchRooms}
                onOpenProfile={handleOpenProfile}
                onCreateInvite={createInviteLink}
                onRevokeInvite={revokeInvite}
                onGetMembers={getRoomMembers}
                onGetInviteInfo={getInviteInfo}
                onInviteUser={inviteUserByUsername}
                currentUser={user?.id}
                onClose={closeSidebar}
              />
            )}
          </div>
        </>
      )}

      {/* پنل اعلان‌ها (تلگرام‌گونه) — فقط زمان باز بودن mount می‌شود */}
      {notificationPanelOpen && (
        <NotificationPanel
          open
          onClose={() => setNotificationPanelOpen(false)}
          onSelectNotification={handleSelectNotification}
          onMarkAllAsRead={handleMarkAllNotificationsRead}
        />
      )}
    </div>
  );
}