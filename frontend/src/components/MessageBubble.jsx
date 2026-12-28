import { memo, useState, useRef, useCallback, useEffect } from 'react';
import { createPortal } from 'react-dom';
import Avatar from './Avatar';
import { useNavigate } from 'react-router-dom';
import VoiceMessage from './VoiceMessage';
import VideoMessage from './VideoMessage';
import ProgressiveImage from './ProgressiveImage';
import { useFileAccessUrl } from '../hooks/useFileAccessUrl';

function formatBytes(bytes) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function getFileIcon(fileType, fileName) {
  const ext = fileName?.split('.').pop()?.toLowerCase();
  if (fileType?.startsWith('image/')) return 'image';
  if (fileType === 'application/pdf' || ext === 'pdf') return 'pdf';
  if (fileType?.includes('word') || ['doc', 'docx'].includes(ext)) return 'doc';
  if (fileType?.includes('sheet') || ['xls', 'xlsx'].includes(ext)) return 'xls';
  if (fileType?.includes('text') || ext === 'txt') return 'txt';
  return 'file';
}

function FilePreview({ msg, isMine, onImageClick }) {
  const { url, prefetch, onError } = useFileAccessUrl(msg);
  const ext = msg.fileName?.split('.').pop()?.toLowerCase();
  const isImage = msg.fileType?.startsWith('image/');
  const isAudio = msg.fileType?.startsWith('audio/')
    || (!msg.fileType && (ext === 'webm' || ext === 'mp3' || ext === 'ogg' || ext === 'm4a' || ext === 'wav'));
  const isVideo = !isAudio && (
    msg.fileType?.startsWith('video/')
    || ['mp4', 'webm', 'mov', 'm4v', 'ogv'].includes(ext)
  );
  const icon = getFileIcon(msg.fileType, msg.fileName);
  const size = msg.fileSize ? formatBytes(msg.fileSize) : '';

  if (isAudio) {
    return <VoiceMessage msg={msg} isMine={isMine} size={size} />;
  }

  if (isVideo) {
    return <VideoMessage msg={msg} isMine={isMine} size={size} />;
  }

  if (isImage) {
    return (
      <div className="block">
        <button
          type="button"
          onClick={() => onImageClick?.({ src: url, alt: msg.fileName || 'Image' })}
          onPointerEnter={prefetch}
          onFocus={prefetch}
          className="block cursor-zoom-in focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 rounded-xl overflow-hidden"
          aria-label="مشاهده تصویر"
        >
          <ProgressiveImage
            src={url}
            alt={msg.fileName || 'Image'}
            intrinsic
            className="w-[240px] sm:w-[280px] max-w-full min-h-[140px] max-h-64 rounded-xl shadow-md transition-transform hover:scale-[1.015]"
            imgClassName="max-h-64 object-cover"
            onError={onError}
          />
        </button>
        <div className="flex items-center gap-2 mt-2 px-1 text-xs opacity-70">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
          </svg>
          <p className="font-medium truncate max-w-[200px]">{msg.fileName}</p>
          {size && <span>•</span>}
          {size && <span>{size}</span>}
        </div>
      </div>
    );
  }

  const icons = {
    pdf: <svg className="w-10 h-10 text-red-500" fill="currentColor" viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-2-6V4h-2v6H8v2h6z" /></svg>,
    doc: <svg className="w-10 h-10 text-blue-500" fill="currentColor" viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-2-6V4h-2v6H8v2h6z" /></svg>,
    xls: <svg className="w-10 h-10 text-green-500" fill="currentColor" viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-2-6V4h-2v6H8v2h6z" /></svg>,
    txt: <svg className="w-10 h-10 text-gray-500" fill="currentColor" viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-2-6V4h-2v6H8v2h6z" /></svg>,
    image: <svg className="w-10 h-10 text-purple-500" fill="currentColor" viewBox="0 0 24 24"><path d="M21 19V5a2 2 0 00-2-2H5a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 4.5V5h-13v8.5z" /></svg>,
    file: <svg className="w-10 h-10 text-gray-500" fill="currentColor" viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-2-6V4h-2v6H8v2h6z" /></svg>,
  };

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      onPointerEnter={prefetch}
      onFocus={prefetch}
      className={`flex items-center gap-3 p-3 rounded-xl border ${isMine
        ? 'border-primary-800 bg-primary-900/30 text-white'
        : 'border-surface-700 bg-surface-800 text-surface-50'
        } hover:bg-opacity-80 transition-colors min-w-[200px] max-w-xs`}
    >
      <div className="shrink-0">{icons[icon]}</div>
      <div className="min-w-0 flex-1">
        <p className="font-medium truncate">{msg.fileName}</p>
        <p className="text-xs opacity-60">{size}</p>
      </div>
      <svg className="w-5 h-5 opacity-50 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" /></svg>
    </a>
  );
}

function ClockIcon() {
  return (
    <svg className="w-4 h-4 text-primary-100/60" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );
}

function SingleCheckIcon({ isRead }) {
  return (
    <svg className={`w-4 h-4 transition-colors duration-300 ${isRead ? 'text-white' : 'text-primary-100/60'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
    </svg>
  );
}

function DoubleCheckIcon() {
  return (
    <svg className="w-4 h-4 text-white transition-colors duration-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M18 6L7 17l-5-5M22 10l-7.5 7.5L13 16" />
    </svg>
  );
}

function MessageBubble({ msg, isMine, showHeader, onEditMessage, onOpenContextMenu, onReact, currentUserId, editSignal, flashSignal, onJumpToReply }) {
  const navigate = useNavigate();
  const isSystem = msg.type === 'system';
  const isFile = msg.type === 'file';

  const isRead = msg.status === 'read' || (isMine && msg.readBy?.some(id => id !== msg.senderId));
  const displayStatus = msg.status || (isRead ? 'read' : 'sent');

  const [editing, setEditing] = useState(false);
  const [editText, setEditText] = useState(msg.text || '');
  const bubbleRef = useRef(null);
  const editInputRef = useRef(null);

  const [lightboxSrc, setLightboxSrc] = useState(null);
  const [lightboxAlt, setLightboxAlt] = useState('');
  const lightboxRef = useRef(null);

  const [zoom, setZoom] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0 });
  const initialPinch = useRef(0);
  const initialZoom = useRef(1);

  // Esc + keyboard zoom (بدون Fullscreen API)
  useEffect(() => {
    if (!lightboxSrc) return;
    const handleKey = (e) => {
      if (e.key === 'Escape') setLightboxSrc(null);
      if (e.key === '+' || e.key === '=') setZoom(z => Math.min(z + 0.25, 5));
      if (e.key === '-') setZoom(z => Math.max(z - 0.25, 0.25));
      if (e.key === '0') { setZoom(1); setPosition({ x: 0, y: 0 }); }
    };
    document.addEventListener('keydown', handleKey);
    const prev = {
      overflow: document.body.style.overflow,
      position: document.body.style.position,
      top: document.body.style.top,
      width: document.body.style.width,
    };
    // قفل اسکرول بدنه (مخصوص iOS Safari)
    const scrollY = window.scrollY;
    document.body.style.overflow = 'hidden';
    document.body.style.position = 'fixed';
    document.body.style.top = `-${scrollY}px`;
    document.body.style.width = '100%';
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.body.style.overflow = prev.overflow;
      document.body.style.position = prev.position;
      document.body.style.top = prev.top;
      document.body.style.width = prev.width;
      window.scrollTo(0, scrollY);
    };
  }, [lightboxSrc]);

  // Wheel zoom با passive:false (برای preventDefault صحیح)
  useEffect(() => {
    if (!lightboxSrc) return;
    const el = lightboxRef.current;
    if (!el) return;
    const onWheel = (e) => {
      e.preventDefault();
      setZoom(z => Math.max(0.25, Math.min(5, z + (e.deltaY > 0 ? -0.1 : 0.1))));
    };
    // touchmove باید native و non-passive باشد تا preventDefault اثر کند (iOS)
    const onTouchMoveNative = (e) => {
      if (e.touches.length >= 2) e.preventDefault();
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    el.addEventListener('touchmove', onTouchMoveNative, { passive: false });
    return () => {
      el.removeEventListener('wheel', onWheel);
      el.removeEventListener('touchmove', onTouchMoveNative);
    };
  }, [lightboxSrc]);

  const [prevEditSignal, setPrevEditSignal] = useState(editSignal);
  if (editSignal !== prevEditSignal) {
    setPrevEditSignal(editSignal);
    if (editSignal) {
      setEditing(true);
      setEditText(msg.text || '');
    }
  }

  // فلش پاسخ — overlay سفید کل عرض حباب؛ با تغییر nonce دوباره از ابتدا اجرا می‌شود
  const flashActive = Boolean(flashSignal);

  const handleSaveEdit = useCallback(async () => {
    if (!editText.trim()) return;
    const res = await onEditMessage?.(msg.id, editText.trim());
    if (res?.success !== false) setEditing(false);
  }, [msg.id, editText, onEditMessage]);

  const handleCancelEdit = useCallback(() => {
    setEditText(msg.text || '');
    setEditing(false);
  }, [msg.text]);

  const handleContextMenu = useCallback((e) => {
    e.preventDefault();
    if (isSystem) return;
    const rect = bubbleRef.current?.getBoundingClientRect();
    let x = e.clientX;
    let y = e.clientY;
    let anchor = null;
    if (rect) {
      x = isMine ? rect.right - 180 : rect.left;
      y = rect.bottom + 2;
      anchor = { top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right };
    }
    onOpenContextMenu?.(msg.id, x, y, anchor);
  }, [isSystem, isMine, msg.id, onOpenContextMenu]);

  const handleImageClick = ({ src, alt }) => {
    setLightboxSrc(src);
    setLightboxAlt(alt);
    setZoom(1);
    setPosition({ x: 0, y: 0 });
  };

  const handleDownload = async () => {
    if (!lightboxSrc) return;
    try {
      const res = await fetch(lightboxSrc);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = lightboxAlt || 'image';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      window.open(lightboxSrc, '_blank');
    }
  };

  const handleZoomIn = () => setZoom(z => Math.min(z + 0.25, 5));
  const handleZoomOut = () => setZoom(z => Math.max(z - 0.25, 0.25));
  const handleReset = () => { setZoom(1); setPosition({ x: 0, y: 0 }); };

  // Drag با mouse (desktop)
  const onMouseDown = (e) => {
    if (zoom <= 1) return;
    setIsDragging(true);
    dragStart.current = { x: e.clientX - position.x, y: e.clientY - position.y };
  };
  const onMouseMove = (e) => {
    if (!isDragging) return;
    setPosition({ x: e.clientX - dragStart.current.x, y: e.clientY - dragStart.current.y });
  };
  const onMouseUp = () => setIsDragging(false);

  // Drag + pinch با touch (موبایل)
  const onTouchStart = (e) => {
    if (e.touches.length === 2) {
      initialPinch.current = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      initialZoom.current = zoom;
      return;
    }
    if (zoom <= 1 || e.touches.length !== 1) return;
    setIsDragging(true);
    dragStart.current = { x: e.touches[0].clientX - position.x, y: e.touches[0].clientY - position.y };
  };
  const onTouchMove = (e) => {
    e.preventDefault();
    if (e.touches.length === 2) {
      if (!initialPinch.current) return;
      const dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      setZoom(Math.max(0.25, Math.min(5, initialZoom.current * (dist / initialPinch.current))));
      return;
    }
    if (!isDragging || e.touches.length !== 1) return;
    setPosition({ x: e.touches[0].clientX - dragStart.current.x, y: e.touches[0].clientY - dragStart.current.y });
  };
  const onTouchEnd = () => {
    setIsDragging(false);
    initialPinch.current = 0;
  };

  if (isSystem) {
    return (
      <div className="flex justify-center my-3 animate-fade-in">
        <span className="px-4 py-1.5 rounded-full text-xs font-medium bg-surface-800 text-surface-400 border border-surface-700 shadow-sm">
          {msg.text}
        </span>
      </div>
    );
  }

  const time = msg.createdAt
    ? new Date(msg.createdAt).toLocaleTimeString('fa-IR', {
      hour: '2-digit',
      minute: '2-digit',
    })
    : '';

  return (
    <div
      onContextMenu={handleContextMenu}
      className={`flex gap-2 animate-message-appear ${isMine ? 'justify-end mr-1' : 'justify-start'}`}
      dir='ltr'
    >
      {!isMine && (
        <div className="w-10 shrink-0 flex justify-start items-end pb-1">
          {showHeader && (
            <button
              onClick={() => navigate(`/profile/${msg.sender}`)}
              className="cursor-pointer hover:opacity-80 transition-opacity focus:outline-none"
              title={`مشاهده پروفایل ${msg.sender}`}
            >
              <Avatar
                username={msg.sender}
                avatarIndex={msg.avatarIndex}
                avatarUrl={msg.avatarUrl}
                avatarThumbUrl={msg.avatarThumbUrl}
                color={msg.avatarColor}
                size="sm"
              />
            </button>
          )}
        </div>
      )}
      <div className={`max-w-[85%] sm:max-w-[75%] flex flex-col ${isMine ? 'items-end' : 'items-start'}`}>
        {showHeader && !isMine && (
          <span className="text-xs font-semibold text-surface-400 mb-1 px-1">
            {msg.sender}
          </span>
        )}

        <div
          ref={bubbleRef}
          className={`
            relative px-4 py-2.5 text-sm rounded-2xl max-w-full min-w-0 overflow-hidden
            ${isMine
              ? 'bg-linear-to-br from-primary-600 to-primary-700 text-white shadow-lg rounded-tr-sm'
              : 'bg-surface-800 text-surface-50 shadow-md border border-surface-700 rounded-tl-sm'
            }
          `}
        >
          {flashActive && (
            <span
              key={flashSignal}
              aria-hidden="true"
              className="reply-flash-overlay pointer-events-none absolute inset-0 z-10 rounded-[inherit]"
            />
          )}

          {msg.replyPreview && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                const targetId = msg.replyPreview.id || msg.replyTo;
                if (targetId) onJumpToReply?.(targetId);
              }}
              className={`w-full text-right mb-2 px-2.5 py-1.5 rounded-lg border-r-2 text-xs cursor-pointer transition-colors ${isMine
                ? 'bg-white/10 border-white/60 text-white/80 hover:bg-white/20'
                : 'bg-surface-900/60 border-primary-500 text-surface-400 hover:bg-surface-900'
                }`}
            >
              <p className="font-semibold truncate">{msg.replyPreview.sender}</p>
              <p className="truncate opacity-80">
                {msg.replyPreview.text || msg.replyPreview.fileName || 'پیام'}
              </p>
            </button>
          )}

          {editing ? (
            <div className="flex flex-col gap-2 min-w-[250px] sm:min-w-[300px] animate-fade-in">
              <textarea
                ref={editInputRef}
                value={editText}
                onChange={(e) => setEditText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSaveEdit();
                  }
                  if (e.key === 'Escape') handleCancelEdit();
                }}
                className="w-full bg-surface-700/80 text-white rounded-xl px-3.5 py-2.5 text-[16px] focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none outline-none border border-white/5 transition-all"
                rows={2}
                autoFocus
                placeholder="پیام خود را ویرایش کنید..."
              />
              <div className="flex items-center justify-center">
                <div className="flex gap-2">
                  <button
                    onClick={handleCancelEdit}
                    className="px-3 py-1.5 text-xs font-medium text-surface-300 bg-surface-800/50 cursor-pointer hover:bg-surface-700 rounded-lg transition-colors flex items-center gap-1.5"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                    انصراف
                  </button>
                  <button
                    onClick={handleSaveEdit}
                    className="px-4 py-1.5 text-xs font-bold text-white bg-primary-600 hover:bg-primary-500 cursor-pointer rounded-lg shadow-sm shadow-primary-500/20 transition-all flex items-center gap-1.5 active:scale-95"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                    </svg>
                    ذخیره
                  </button>
                </div>
              </div>
            </div>
          ) : isFile ? (
            <FilePreview msg={msg} isMine={isMine} onImageClick={handleImageClick} />
          ) : (
            <p className="whitespace-pre-wrap wrap-break-word">{msg.text}</p>
          )}

          <div className="flex items-center justify-end gap-1 mt-1.5 select-none">
            <time className={`text-[10px] ${displayStatus === 'sending' ? 'text-primary-100/60' : (isMine ? 'text-primary-100/80' : 'text-surface-500')}`}>
              {time}
            </time>
            {isMine && (
              displayStatus === 'sending' ? <ClockIcon /> :
                isRead ? <DoubleCheckIcon /> : <SingleCheckIcon isRead={false} />
            )}
          </div>
        </div>

        {Array.isArray(msg.reactions) && msg.reactions.length > 0 && (
          <div className={`flex flex-wrap gap-1 mt-1 ${isMine ? 'justify-end' : 'justify-start'}`}>
            {msg.reactions.map((r) => {
              const active = currentUserId && r.userIds?.includes(currentUserId);
              return (
                <button
                  key={r.emoji}
                  type="button"
                  onClick={() => onReact?.(msg.id, r.emoji)}
                  className={`flex items-center gap-1 px-1.5 py-0.5 rounded-full text-xs border transition-colors cursor-pointer ${active
                    ? 'bg-primary-500/20 border-primary-500/50 text-primary-200'
                    : 'bg-surface-800/80 border-white/10 text-surface-300 hover:bg-surface-700/80'
                    }`}
                  title={active ? 'حذف واکنش' : 'واکنش'}
                >
                  <span className="text-sm leading-none">{r.emoji}</span>
                  <span className="leading-none">{r.userIds?.length || 0}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/*  Lightbox شیشه‌ای — با Portal به body رندر می‌شود تا از containment
          ردیف‌های پیام (content-visibility) و transform والد آزاد بماند و
          واقعاً کل viewport را بپوشاند. */}
      {lightboxSrc && createPortal(
        <>
          <div
            ref={lightboxRef}
            className="fixed inset-0 z-[9999] bg-black/40 backdrop-blur-xl flex items-center justify-center animate-fade-in"
            style={{ touchAction: 'none' }}
            onClick={(e) => { if (e.target === e.currentTarget) setLightboxSrc(null); }}
            onMouseDown={onMouseDown}
            onMouseMove={onMouseMove}
            onMouseUp={onMouseUp}
            onMouseLeave={onMouseUp}
            onTouchStart={onTouchStart}
            onTouchMove={onTouchMove}
            onTouchEnd={onTouchEnd}
          >
            <img
              src={lightboxSrc}
              alt={lightboxAlt}
              className="max-w-[92vw] max-h-[78vh] object-contain rounded-2xl shadow-2xl select-none"
              style={{
                transform: `translate(${position.x}px, ${position.y}px) scale(${zoom})`,
                transition: isDragging ? 'none' : 'transform 0.2s ease-out',
                cursor: zoom > 1 ? (isDragging ? 'grabbing' : 'grab') : 'zoom-in',
                touchAction: 'none',
                WebkitUserSelect: 'none',
                WebkitTouchCallout: 'none',
                userSelect: 'none',
              }}
              onClick={(e) => e.stopPropagation()}
              onDoubleClick={(e) => { e.stopPropagation(); handleReset(); }}
              draggable={false}
            />
          </div>

          {/* Toolbar — خواهرِ container، با fixed پایینِ قطعی viewport */}
          <div
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[10000] flex items-center gap-0.5 bg-black/60 backdrop-blur-md border border-white/10 rounded-2xl px-1.5 py-1.5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={handleZoomOut}
              style={{ touchAction: 'manipulation' }}
              className="cursor-pointer p-2.5 text-white/80 hover:text-white hover:bg-white/10 rounded-xl transition-all"
              title="کوچک‌نمایی (-)"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14" />
              </svg>
            </button>

            <button
              onClick={handleReset}
              style={{ touchAction: 'manipulation' }}
              className="cursor-pointer px-3 py-1.5 text-xs font-medium text-white/70 hover:text-white hover:bg-white/10 rounded-lg transition-all min-w-[56px]"
              title="بازنشانی (0)"
            >
              {Math.round(zoom * 100)}%
            </button>

            <button
              onClick={handleZoomIn}
              style={{ touchAction: 'manipulation' }}
              className="cursor-pointer p-2.5 text-white/80 hover:text-white hover:bg-white/10 rounded-xl transition-all"
              title="بزرگ‌نمایی (+)"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 5v14M5 12h14" />
              </svg>
            </button>

            <div className="w-px h-6 bg-white/15 mx-1" />

            <button
              onClick={handleDownload}
              style={{ touchAction: 'manipulation' }}
              className="cursor-pointer p-2.5 text-white/80 hover:text-white hover:bg-white/10 rounded-xl transition-all"
              title="دانلود"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
            </button>

            <button
              onClick={() => setLightboxSrc(null)}
              style={{ touchAction: 'manipulation' }}
              className="cursor-pointer p-2.5 text-white/80 hover:text-red-400 hover:bg-red-500/10 rounded-xl transition-all"
              title="بستن (Esc)"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </>,
        document.body
      )}
    </div>
  );
}

export default memo(MessageBubble);