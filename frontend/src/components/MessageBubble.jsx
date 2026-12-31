import { memo, useState, useRef, useCallback } from 'react';
import Avatar from './Avatar';
import ImageLightbox from './ImageLightbox';
import { useNavigate } from 'react-router-dom';
import VoiceMessage from './VoiceMessage';
import VideoMessage from './VideoMessage';
import ProgressiveImage from './ProgressiveImage';
import MediaDownloadButton from './MediaDownloadButton';
import { useFileAccessUrl } from '../hooks/useFileAccessUrl';
import { useCachedMedia } from '../hooks/useCachedMedia';
import { getMediaCacheKey } from '../lib/mediaCache';

const PERSIAN_TIME_FORMATTER = new Intl.DateTimeFormat('fa-IR', {
  hour: '2-digit',
  minute: '2-digit',
});

function formatMessageTime(createdAt) {
  if (!createdAt) return '';
  const date = new Date(createdAt);
  if (Number.isNaN(date.getTime())) return '';
  return PERSIAN_TIME_FORMATTER.format(date);
}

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
  const mediaKey = getMediaCacheKey(msg);
  const ext = msg.fileName?.split('.').pop()?.toLowerCase();
  const isImage = msg.fileType?.startsWith('image/');
  const isAudio = msg.fileType?.startsWith('audio/')
    || (!msg.fileType && (ext === 'webm' || ext === 'mp3' || ext === 'ogg' || ext === 'm4a' || ext === 'wav'));
  const isVideo = !isAudio && (
    msg.fileType?.startsWith('video/')
    || ['mp4', 'webm', 'mov', 'm4v', 'ogv'].includes(ext)
  );
  const { url: cachedUrl } = useCachedMedia(mediaKey, isImage);
  const icon = getFileIcon(msg.fileType, msg.fileName);
  const size = msg.fileSize ? formatBytes(msg.fileSize) : '';

  if (isAudio) {
    return <VoiceMessage msg={msg} isMine={isMine} size={size} />;
  }

  if (isVideo) {
    return <VideoMessage msg={msg} isMine={isMine} size={size} />;
  }

  if (isImage) {
    const displayUrl = cachedUrl || url;
    return (
      <div className="block">
        <div className="group/image relative inline-block max-w-full">
          <button
            type="button"
            onClick={() => onImageClick?.({ src: displayUrl, alt: msg.fileName || 'Image', downloadKey: mediaKey })}
            onPointerEnter={prefetch}
            onFocus={prefetch}
            className="block cursor-zoom-in overflow-hidden rounded-2xl shadow-lg shadow-black/20 ring-1 ring-white/15 transition-shadow duration-200 hover:shadow-black/35 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-300"
            aria-label="مشاهده تصویر"
          >
            <ProgressiveImage
              src={displayUrl}
              alt={msg.fileName || 'Image'}
              intrinsic
              className="w-[240px] max-w-full min-h-[140px] max-h-64 rounded-2xl transition-transform duration-300 group-hover/image:scale-[1.025] sm:w-[280px]"
              imgClassName="max-h-64 object-cover"
              onError={onError}
            />
          </button>
          <MediaDownloadButton
            msg={msg}
            url={displayUrl}
            className="top-2 left-2"
          />
        </div>
        <div className="mt-1.5 flex items-center gap-1.5 px-1 text-[11px] opacity-75">
          <svg className="h-3.5 w-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.9} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.9} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
          </svg>
          <p className="max-w-[200px] truncate font-medium">{msg.fileName}</p>
          {size && <span aria-hidden="true">•</span>}
          {size && <span className="shrink-0">{size}</span>}
        </div>
      </div>
    );
  }

  const icons = {
    pdf: <svg className="h-6 w-6 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6zM8 13h8M8 17h5" /></svg>,
    doc: <svg className="h-6 w-6 text-sky-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6zM8 13h8M8 17h8M8 9h2" /></svg>,
    xls: <svg className="h-6 w-6 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6zM8 12h8v6H8zM12 12v6M8 15h8" /></svg>,
    txt: <svg className="h-6 w-6 text-surface-300" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6zM8 13h8M8 17h6" /></svg>,
    image: <svg className="h-6 w-6 text-primary-300" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M4 5h16a1 1 0 011 1v12a1 1 0 01-1 1H4a1 1 0 01-1-1V6a1 1 0 011-1zM4 16l4.5-4.5 3 3L15 11l5 5M9 9.5h.01" /></svg>,
    file: <svg className="h-6 w-6 text-surface-300" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6zM14 2v6h6" /></svg>,
  };

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      onPointerEnter={prefetch}
      onFocus={prefetch}
      className={`chat-file-card ${isMine ? 'chat-file-card-mine' : 'chat-file-card-other'} group/file flex min-w-[220px] max-w-xs items-center gap-3 rounded-2xl p-3 transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-300/70`}
    >
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white/[0.07] ring-1 ring-inset ring-white/10">
        {icons[icon]}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13px] font-semibold" dir="auto">{msg.fileName}</span>
        <span className="mt-0.5 block text-[11px] opacity-65">{size}</span>
      </span>
      <svg className="h-4 w-4 shrink-0 opacity-55 transition-transform duration-200 group-hover/file:translate-x-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
      </svg>
    </a>
  );
}

function ClockIcon() {
  return (
    <svg className="h-3.5 w-3.5 opacity-70" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );
}

function SingleCheckIcon() {
  return (
    <svg className="h-3.5 w-3.5 opacity-65" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.3} d="M5 13l4 4L19 7" />
    </svg>
  );
}

function DoubleCheckIcon() {
  return (
    <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.3} d="M18 6L7 17l-5-5M22 10l-7.5 7.5L13 16" />
    </svg>
  );
}

function MessageBubble({ msg, isMine, showHeader, isGroupEnd = true, onEditMessage, onOpenContextMenu, onReact, currentUserId, editSignal, flashSignal, onJumpToReply }) {
  const navigate = useNavigate();
  const isSystem = msg.type === 'system';
  const isFile = msg.type === 'file';
  const messageId = msg.id ?? msg._id;

  const isRead = msg.status === 'read' || (isMine && msg.readBy?.some(id => id !== msg.senderId));
  const displayStatus = msg.status || (isRead ? 'read' : 'sent');

  const [editing, setEditing] = useState(false);
  const [editText, setEditText] = useState(msg.text || '');
  const bubbleRef = useRef(null);
  const editInputRef = useRef(null);

  const [lightbox, setLightbox] = useState(null);

  const [prevEditSignal, setPrevEditSignal] = useState(editSignal);
  if (editSignal !== prevEditSignal) {
    setPrevEditSignal(editSignal);
    if (editSignal) {
      setEditing(true);
      setEditText(msg.text || '');
    }
  }

  const flashActive = Boolean(flashSignal);

  const handleSaveEdit = useCallback(async () => {
    if (!editText.trim()) return;
    const res = await onEditMessage?.(messageId, editText.trim());
    if (res?.success !== false) setEditing(false);
  }, [messageId, editText, onEditMessage]);

  const handleCancelEdit = useCallback(() => {
    setEditText(msg.text || '');
    setEditing(false);
  }, [msg.text]);

  const openMenuAtPoint = useCallback((clientX, clientY) => {
    const rect = bubbleRef.current?.getBoundingClientRect();
    let x = clientX;
    let y = clientY;
    let anchor = null;
    if (rect) {
      x = isMine ? rect.right - 180 : rect.left;
      y = rect.bottom + 2;
      anchor = { top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right };
    }
    onOpenContextMenu?.(messageId, x, y, anchor);
  }, [isMine, messageId, onOpenContextMenu]);

  const handleContextMenu = useCallback((e) => {
    e.preventDefault();
    if (isSystem) return;
    openMenuAtPoint(e.clientX, e.clientY);
  }, [isSystem, openMenuAtPoint]);

  const handleImageClick = useCallback(({ src, alt, downloadKey }) => {
    setLightbox({ src, alt, downloadKey });
  }, []);

  if (isSystem) {
    return (
      <div className="my-2.5 flex justify-center animate-fade-in">
        <span className="chat-system-pill max-w-[90%] rounded-full px-4 py-1.5 text-center text-[11px] font-medium" dir="auto">
          {msg.text}
        </span>
      </div>
    );
  }

  const time = formatMessageTime(msg.createdAt);
  const radiusClass = isMine
    ? `${showHeader ? 'rounded-tr-md' : ''} ${isGroupEnd ? 'rounded-br-md' : ''}`
    : `${showHeader ? 'rounded-tl-md' : ''} ${isGroupEnd ? 'rounded-bl-md' : ''}`;
  const metaTone = isMine ? 'text-white/70' : 'text-surface-400';

  return (
    <div
      onContextMenu={handleContextMenu}
      className={`group/message flex animate-message-appear gap-2 ${isMine ? 'justify-end mr-1' : 'justify-start'}`}
      dir="ltr"
    >
      {!isMine && (
        <div className="w-10 shrink-0 self-end pb-1">
          {showHeader && (
            <button
              type="button"
              onClick={() => navigate(`/profile/${msg.sender}`)}
              className="cursor-pointer rounded-full outline-none transition-opacity duration-200 hover:opacity-85 focus-visible:ring-2 focus-visible:ring-primary-400 focus-visible:ring-offset-2 focus-visible:ring-offset-surface-950"
              title={`مشاهده پروفایل ${msg.sender}`}
              aria-label={`مشاهده پروفایل ${msg.sender}`}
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
      <div className={`flex min-w-0 max-w-[86%] flex-col sm:max-w-[74%] ${isMine ? 'items-end' : 'items-start'}`}>
        {showHeader && !isMine && (
          <span className="mb-1 px-1 text-[11px] font-semibold text-primary-200" dir="auto">
            {msg.sender}
          </span>
        )}

        <div
          ref={bubbleRef}
          className={`chat-bubble relative max-w-full min-w-0 overflow-hidden rounded-[20px] px-3.5 py-2.5 text-[15px] leading-7 sm:px-4 ${isMine ? 'chat-bubble-mine' : 'chat-bubble-other'} ${radiusClass}`}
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
              className={`chat-reply-quote ${isMine ? 'chat-reply-quote-mine focus-visible:ring-white/60' : 'chat-reply-quote-other focus-visible:ring-primary-300/70'} mb-2 w-full cursor-pointer rounded-xl border-r-2 px-3 py-2 text-right text-xs transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2`}
            >
              <p className="truncate text-[11px] font-semibold">{msg.replyPreview.sender}</p>
              <p className="mt-0.5 truncate opacity-80" dir="auto">
                {msg.replyPreview.text || msg.replyPreview.fileName || 'پیام'}
              </p>
            </button>
          )}

          {editing ? (
            <div className="flex min-w-[250px] flex-col gap-2.5 animate-fade-in sm:min-w-[320px]">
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
                className={`w-full resize-none rounded-xl border px-3.5 py-2.5 text-[15px] leading-6 outline-none transition-colors ${isMine
                  ? 'border-white/20 bg-black/25 text-white placeholder-white/45 focus:border-white/50'
                  : 'border-white/10 bg-surface-950/60 text-surface-50 placeholder-surface-500 focus:border-primary-400/60'}`}
                rows={2}
                autoFocus
                placeholder="پیام خود را ویرایش کنید..."
              />
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  className={`inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-xl px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-300/70 ${isMine
                    ? 'bg-white/10 text-white/85 hover:bg-white/20'
                    : 'bg-surface-800 text-surface-300 hover:bg-surface-700'}`}
                >
                  <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                  انصراف
                </button>
                <button
                  type="button"
                  onClick={handleSaveEdit}
                  className={`inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-xl px-4 text-xs font-bold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-300/70 active:scale-95 ${isMine
                    ? 'bg-white text-primary-700 hover:bg-white/90'
                    : 'bg-primary-600 text-white hover:bg-primary-500'}`}
                >
                  <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                  </svg>
                  ذخیره
                </button>
              </div>
            </div>
          ) : isFile ? (
            <FilePreview msg={msg} isMine={isMine} onImageClick={handleImageClick} />
          ) : (
            <p className="whitespace-pre-wrap break-words" dir="auto">{msg.text}</p>
          )}

          <div className={`mt-1.5 flex select-none items-center gap-1 ${isMine ? 'justify-end' : 'justify-start'} ${metaTone}`}>
            <time className="text-[10px] tabular-nums" dir="ltr">{time}</time>
            {isMine && (
              displayStatus === 'sending' ? <ClockIcon /> : isRead ? <DoubleCheckIcon /> : <SingleCheckIcon />
            )}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                openMenuAtPoint(e.clientX, e.clientY);
              }}
              className={`relative ml-0.5 hidden h-6 w-6 cursor-pointer place-items-center rounded-lg opacity-0 transition-all duration-200 hover:bg-white/15 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-300/70 group-hover/message:opacity-100 group-focus-within/message:opacity-100 sm:grid ${isMine ? 'text-white/75 hover:text-white' : 'text-surface-400 hover:text-surface-50'}`}
              aria-label="گزینه‌های پیام"
              title="گزینه‌های پیام"
            >
              <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="5" cy="12" r="1.7" />
                <circle cx="12" cy="12" r="1.7" />
                <circle cx="19" cy="12" r="1.7" />
              </svg>
            </button>
          </div>
        </div>

        {Array.isArray(msg.reactions) && msg.reactions.length > 0 && (
          <div className={`mt-1.5 flex flex-wrap gap-1.5 ${isMine ? 'justify-end' : 'justify-start'}`}>
            {msg.reactions.map((r) => {
              const active = currentUserId && r.userIds?.includes(currentUserId);
              return (
                <button
                  key={r.emoji}
                  type="button"
                  onClick={() => onReact?.(messageId, r.emoji)}
                  aria-pressed={Boolean(active)}
                  className={`chat-reaction ${active ? 'is-active' : ''} flex cursor-pointer items-center gap-1 rounded-full border px-2 py-1 text-xs transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-300/70`}
                  title={active ? 'حذف واکنش' : 'واکنش'}
                >
                  <span className="text-sm leading-none">{r.emoji}</span>
                  <span className="text-[11px] font-medium leading-none tabular-nums">{r.userIds?.length || 0}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {lightbox && (
        <ImageLightbox
          src={lightbox.src}
          alt={lightbox.alt}
          downloadName={lightbox.alt}
          downloadKey={lightbox.downloadKey}
          initialZoom={1}
          onClose={() => setLightbox(null)}
        />
      )}
    </div>
  );
}

export default memo(MessageBubble);
