import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { authHeader } from '../lib/authToken';
import { getCachedMedia, saveCachedMedia } from '../lib/mediaCache';
import { saveBlobToDevice } from '../lib/downloadManager';

const ICON_PATHS = {
  minus: 'M5 12h14',
  plus: 'M12 5v14M5 12h14',
  download: 'M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4',
  close: 'M6 18L18 6M6 6l12 12',
};

function Icon({ path, className = 'w-5 h-5' }) {
  return (
    <svg
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path strokeLinecap="round" strokeLinejoin="round" d={path} />
    </svg>
  );
}

export default function ImageLightbox({
  src,
  alt = '',
  downloadName,
  downloadKey,
  initialZoom = 1,
  withCredentials = false,
  onClose,
}) {
  const safeInitialZoom = Math.min(5, Math.max(0.25, Number(initialZoom) || 1));
  const [zoom, setZoom] = useState(safeInitialZoom);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const lightboxRef = useRef(null);
  const dragStart = useRef({ x: 0, y: 0 });
  const initialPinch = useRef(0);
  const initialZoomRef = useRef(safeInitialZoom);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose?.();
      if (e.key === '+' || e.key === '=') setZoom((z) => Math.min(z + 0.25, 5));
      if (e.key === '-') setZoom((z) => Math.max(z - 0.25, 0.25));
      if (e.key === '0') {
        setZoom(safeInitialZoom);
        setPosition({ x: 0, y: 0 });
      }
    };
    document.addEventListener('keydown', handleKey);
    const previous = {
      overflow: document.body.style.overflow,
      position: document.body.style.position,
      top: document.body.style.top,
      width: document.body.style.width,
    };
    const scrollY = window.scrollY;
    document.body.style.overflow = 'hidden';
    document.body.style.position = 'fixed';
    document.body.style.top = `-${scrollY}px`;
    document.body.style.width = '100%';
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.body.style.overflow = previous.overflow;
      document.body.style.position = previous.position;
      document.body.style.top = previous.top;
      document.body.style.width = previous.width;
      window.scrollTo(0, scrollY);
    };
  }, [onClose, safeInitialZoom]);

  useEffect(() => {
    const el = lightboxRef.current;
    if (!el) return undefined;
    const onWheel = (e) => {
      e.preventDefault();
      setZoom((z) => Math.max(0.25, Math.min(5, z + (e.deltaY > 0 ? -0.1 : 0.1))));
    };
    const onTouchMoveNative = (e) => {
      if (e.touches.length >= 2) e.preventDefault();
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    el.addEventListener('touchmove', onTouchMoveNative, { passive: false });
    return () => {
      el.removeEventListener('wheel', onWheel);
      el.removeEventListener('touchmove', onTouchMoveNative);
    };
  }, []);

  const handleDownload = async () => {
    if (!src) return;
    const name = downloadName || alt || 'image';
    try {
      if (downloadKey) {
        const record = await getCachedMedia(downloadKey);
        if (record?.blob) {
          saveBlobToDevice(record.blob, record.name || name);
          return;
        }
      }
      const res = await fetch(src, withCredentials
        ? { credentials: 'include', headers: authHeader() }
        : undefined);
      const blob = await res.blob();
      if (downloadKey) {
        const saved = await saveCachedMedia(downloadKey, blob, {
          name,
          type: blob.type || 'image/jpeg',
          size: blob.size,
        });
        if (saved && typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('bms:media-cached', { detail: { key: downloadKey } }));
        }
      }
      saveBlobToDevice(blob, name);
    } catch {
      window.open(src, '_blank', 'noopener,noreferrer');
    }
  };

  const handleZoomIn = () => setZoom((z) => Math.min(z + 0.25, 5));
  const handleZoomOut = () => setZoom((z) => Math.max(z - 0.25, 0.25));
  const handleReset = () => {
    setZoom(safeInitialZoom);
    setPosition({ x: 0, y: 0 });
  };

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

  const onTouchStart = (e) => {
    if (e.touches.length === 2) {
      initialPinch.current = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      initialZoomRef.current = zoom;
      return;
    }
    if (zoom <= 1 || e.touches.length !== 1) return;
    setIsDragging(true);
    dragStart.current = {
      x: e.touches[0].clientX - position.x,
      y: e.touches[0].clientY - position.y,
    };
  };
  const onTouchMove = (e) => {
    e.preventDefault();
    if (e.touches.length === 2) {
      if (!initialPinch.current) return;
      const dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      setZoom(Math.max(0.25, Math.min(5, initialZoomRef.current * (dist / initialPinch.current))));
      return;
    }
    if (!isDragging || e.touches.length !== 1) return;
    setPosition({
      x: e.touches[0].clientX - dragStart.current.x,
      y: e.touches[0].clientY - dragStart.current.y,
    });
  };
  const onTouchEnd = () => {
    setIsDragging(false);
    initialPinch.current = 0;
  };

  if (typeof document === 'undefined' || !src) return null;

  return createPortal(
    <>
      <div
        ref={lightboxRef}
        className="fixed inset-0 z-[9999] bg-black/80 backdrop-blur-xl flex items-center justify-center overflow-hidden animate-fade-in"
        style={{ touchAction: 'none' }}
        role="dialog"
        aria-modal="true"
        aria-label={alt || 'نمایش تصویر'}
        onClick={(e) => { if (e.target === e.currentTarget) onClose?.(); }}
        onMouseDown={onMouseDown}
        onMouseMove={onMouseMove}
        onMouseUp={onMouseUp}
        onMouseLeave={onMouseUp}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
      >
        <img
          src={src}
          alt={alt}
          className="max-w-[min(76vw,460px)] max-h-[min(68vh,460px)] object-contain rounded-2xl shadow-2xl select-none"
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

      <div
        className="fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-[10000] flex max-w-[calc(100vw-1.5rem)] items-center gap-0.5 bg-black/70 backdrop-blur-md border border-white/10 rounded-2xl px-1.5 py-1.5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        dir="ltr"
      >
        <button
          type="button"
          onClick={handleZoomOut}
          style={{ touchAction: 'manipulation' }}
          aria-label="کوچک‌نمایی"
          title="کوچک‌نمایی (-)"
          className="cursor-pointer grid h-11 w-11 place-items-center text-white/80 hover:text-white hover:bg-white/10 rounded-xl transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
        >
          <Icon path={ICON_PATHS.minus} className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={handleReset}
          style={{ touchAction: 'manipulation' }}
          aria-label="بازنشانی بزرگ‌نمایی"
          title="بازنشانی (0)"
          className="cursor-pointer h-11 px-3 text-xs font-medium text-white/80 hover:text-white hover:bg-white/10 rounded-xl transition-all min-w-[64px] tabular-nums focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
        >
          {Math.round(zoom * 100)}%
        </button>

        <button
          type="button"
          onClick={handleZoomIn}
          style={{ touchAction: 'manipulation' }}
          aria-label="بزرگ‌نمایی"
          title="بزرگ‌نمایی (+)"
          className="cursor-pointer grid h-11 w-11 place-items-center text-white/80 hover:text-white hover:bg-white/10 rounded-xl transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
        >
          <Icon path={ICON_PATHS.plus} className="w-5 h-5" />
        </button>

        <div className="w-px h-6 bg-white/15 mx-1" />

        <button
          type="button"
          onClick={handleDownload}
          style={{ touchAction: 'manipulation' }}
          aria-label="دانلود تصویر"
          title="دانلود"
          className="cursor-pointer grid h-11 w-11 place-items-center text-white/80 hover:text-white hover:bg-white/10 rounded-xl transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
        >
          <Icon path={ICON_PATHS.download} className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={onClose}
          style={{ touchAction: 'manipulation' }}
          aria-label="بستن"
          title="بستن (Esc)"
          className="cursor-pointer grid h-11 w-11 place-items-center text-white/80 hover:text-red-400 hover:bg-red-500/10 rounded-xl transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
        >
          <Icon path={ICON_PATHS.close} className="w-5 h-5" />
        </button>
      </div>
    </>,
    document.body
  );
}
