import { useState, useEffect, useCallback, useRef, useTransition, lazy, Suspense } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import ChatHeader from './ChatHeader';
import MessageList from './MessageList';
import ChatInput from './ChatInput';
import ReplyBar from './ReplyBar';
import TypingIndicator from './TypingIndicator';
import RoomList from './RoomList';
import RoomInfoModal from './RoomInfoModal';
import NotificationDropdown from './NotificationDropdown';
import WelcomeScreen from './WelcomeScreen';
import LoadingSpinner from './LoadingSpinner';
import { useWebRTC } from '../hooks/useWebRTC';
import { useGroupWebRTC } from '../hooks/useGroupWebRTC';
import CallModal from './CallModal';
import GroupCallModal from './GroupCallModal';
import GroupCallBanner from './GroupCallBanner';
import GameCallBanner from './GameCallBanner';
import { usePageMeta } from '../hooks/usePageMeta';
const GameOverlay = lazy(() => import('../game/GameOverlay'));
const CampsiteBrowser = lazy(() => import('../game/ui/CampsiteBrowser'));
import GameErrorBoundary from '../game/GameErrorBoundary';

export default function Chat({ chat, user, onLogout }) {
  usePageMeta({
    title: 'BMS Chat — چت امن و سریع',
    description: 'با دوستان خود در اتاق‌های عمومی و خصوصی چت کنید. تماس تصویری، بازی سه‌بعدی و امکانات بیشتر.',
  });

  const {
    messages,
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
    notifications,
    unreadCount,
    showNotifications,
    fetchNotifications,
    markNotificationsAsRead,
    setUnreadCount,
    setShowNotifications,
    markMessagesAsRead,
    markSingleNotificationAsRead,
  } = chat;

  const [isPending, startTransition] = useTransition();
  const navigate = useNavigate();
  const [sidebar, setSidebar] = useState(null);
  const [groupCallExpanded, setGroupCallExpanded] = useState(true);
  const [gameRoomId, setGameRoomId] = useState(null);
  const [campsitesOpen, setCampsitesOpen] = useState(false);
  const [replyingTo, setReplyingTo] = useState(null);
  const [roomInfoName, setRoomInfoName] = useState(null);

  const closeSidebar = useCallback(() => setSidebar(null), []);

  const handleReply = useCallback((msg) => {
    if (!msg) return;
    setReplyingTo({
      id: msg.id,
      text: msg.text,
      fileName: msg.fileName,
      sender: msg.sender,
      isMine: msg.sender === user?.username,
    });
  }, [user?.username]);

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

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (
        !e.target.closest('.notification-dropdown') &&
        !e.target.closest('[data-notification-toggle]')
      ) {
        setShowNotifications(false);
      }
    };
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, [setShowNotifications]);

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
      startTransition(async () => {
        const res = await openDM(targetUserId, targetUsername);
        if (res?.success) closeSidebar();
      });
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

  const handleOpenNotifications = useCallback(() => {
    setShowNotifications((prev) => {
      const next = !prev;
      if (next) fetchNotifications?.();
      return next;
    });
  }, [fetchNotifications, setShowNotifications]);

  // باز کردن کمپ آتش برای اتاق جاری
  const handleOpenGame = useCallback(() => {
    if (!currentRoom) return;
    setGameRoomId(currentRoom);
  }, [currentRoom]);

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
    if (!roomId) return;
    setCampsitesOpen(false);
    if (roomId !== currentRoom) {
      startTransition(() => {
        switchRoom(roomId);
      });
    }
    setGameRoomId(roomId);
  }, [switchRoom, currentRoom]);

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
          <GameCallBanner
            roomName={currentRoom}
            currentUserId={user?.id}
            onJoinGame={handleOpenGame}
          />
        </div>
      )}

      {/* 🔑 قانون ۳: بخش میانی تمام فضای باقیمانده را می‌گیرد و overflow آن مخفی است */}
      <div className="flex-1 flex overflow-hidden min-h-0 relative z-10">

        {/* سایدبار دسکتاپ */}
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

        {/* بخش اصلی چت */}
        <main className="flex-1 flex flex-col min-w-0 min-h-0 relative bg-surface-950/30">
          {isPending && (
            <div className="absolute inset-0 z-20 flex items-center justify-center bg-surface-950/60 backdrop-blur-sm animate-fade-in">
              <LoadingSpinner text="در حال ورود به اتاق..." />
            </div>
          )}

          {/* 🔑 قانون ۴: کانتینر داخلی باید flex-col و min-h-0 باشد تا فرزندانش درست رفتار کنند */}
          <div className={`flex-1 flex flex-col min-h-0 transition-opacity duration-300 ${isPending ? 'opacity-30' : 'opacity-100'}`}>
            {currentRoom ? (
              <>
                {/* MessageList خودش باید flex-1 min-h-0 داشته باشد */}
                <MessageList
                  messages={messages}
                  currentUsername={user?.username}
                  onDeleteMessage={deleteMessage}
                  onEditMessage={editMessage}
                  onReactToMessage={reactToMessage}
                  onReply={handleReply}
                  currentUserId={user?.id}
                />

                {/* 🔑 قانون ۵: المان‌های ثابت پایین صفحه باید shrink-0 باشند */}
                <div className="shrink-0">
                  <TypingIndicator users={typingUsers.filter((u) => u && u !== user?.username)} />
                </div>

                <div className="shrink-0">
                  <ReplyBar replyTo={replyingTo} onCancel={cancelReply} />
                  <ChatInput onSend={handleSend} onTyping={setTyping} />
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

      {/* مودال تماس */}
      <GroupCallModal
        call={groupCall}
        user={user}
        title={currentRoom}
        expanded={groupCallExpanded}
        onCollapse={() => setGroupCallExpanded(false)}
        onExpand={() => setGroupCallExpanded(true)}
      />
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

      {/* کمپ آتش (بازی سه‌بعدی چندنفره) */}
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

      {/* دراپ‌داون اعلان‌ها */}
      <div className="notification-dropdown absolute top-16 right-4 z-30">
        <NotificationDropdown
          notifications={notifications}
          unreadCount={unreadCount}
          onMarkAsRead={markSingleNotificationAsRead}
          showNotifications={showNotifications}
          onClose={() => setShowNotifications(false)}
          onOpenDM={handleOpenDM}
          onSwitchRoom={(name) => {
            handleSwitchRoom(name);
            closeSidebar();
          }}
          clearBadge={() => {
            markNotificationsAsRead();
            setUnreadCount(0);
          }}
        />
      </div>
    </div>
  );
}