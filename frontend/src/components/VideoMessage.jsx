import { useCallback, useEffect, useRef, useState } from 'react';
import { useFileAccessUrl } from '../hooks/useFileAccessUrl';
import { resolveFileAccessUrl } from '../lib/fileAccess';
import { getMediaCacheKey } from '../lib/mediaCache';
import {
  extractVideoThumbnailFromUrl,
  formatVideoDuration,
} from '../lib/videoThumbnail';
import { useCachedMedia } from '../hooks/useCachedMedia';
import MediaDownloadButton from './MediaDownloadButton';
import VideoLightbox from './VideoLightbox';

// Bounded in-memory cache of lazily extracted posters for older video messages.
const thumbCache = new Map();
const MAX_CACHED_THUMBS = 60;

function getCachedThumb(key) {
  return key ? thumbCache.get(key) || null : null;
}

function setCachedThumb(key, url) {
  if (!key || !url) return;
  if (thumbCache.size >= MAX_CACHED_THUMBS) {
    const firstKey = thumbCache.keys().next().value;
    const firstUrl = thumbCache.get(firstKey);
    thumbCache.delete(firstKey);
    if (firstUrl && firstUrl.startsWith('blob:')) {
      try { URL.revokeObjectURL(firstUrl); } catch { /* ignore */ }
    }
  }
  thumbCache.set(key, url);
}

const PATHS = {
  video: 'M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z',
  play: 'M8 5.14v13.72a1 1 0 001.52.85l11-6.86a1 1 0 000-1.7l-11-6.86A1 1 0 008 5.14z',
};

function Icon({ path, className = 'w-5 h-5', fill = 'none' }) {
  return (
    <svg
      className={className}
      fill={fill}
      stroke={fill === 'none' ? 'currentColor' : 'none'}
      strokeWidth={1.9}
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path strokeLinecap="round" strokeLinejoin="round" d={path} />
    </svg>
  );
}

export default function VideoMessage({ msg, size }) {
  const { url, prefetch, refresh, original } = useFileAccessUrl(msg);
  const cardRef = useRef(null);
  const posterRetriedRef = useRef(false);
  const extractTriedRef = useRef(false);

  const initialDuration = Number.isFinite(Number(msg.videoDuration)) && Number(msg.videoDuration) > 0
    ? Number(msg.videoDuration)
    : 0;

  const cacheKey = msg.id || msg._id || original;
  const [posterSrc, setPosterSrc] = useState(
    () => msg.thumbnailAccessUrl || getCachedThumb(cacheKey) || null
  );
  const [posterFailed, setPosterFailed] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [aspect, setAspect] = useState(null);
  const [visible, setVisible] = useState(false);
  const [duration, setDuration] = useState(initialDuration);
  const [playerOpen, setPlayerOpen] = useState(false);
  const [resolvedSrc, setResolvedSrc] = useState(null);
  const [loadError, setLoadError] = useState(false);
  const { url: cachedUrl } = useCachedMedia(getMediaCacheKey(msg), visible || playerOpen);

  const fileName = msg.fileName || 'ویدیو';
  const fileSizeLabel = size || '';
  const durationLabel = duration > 0 ? formatVideoDuration(duration) : '';

  // Only try poster work / lazy extraction when the card is near the viewport.
  useEffect(() => {
    const el = cardRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '120px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Refresh an expired signed thumbnail URL if needed.
  useEffect(() => {
    if (posterSrc || posterFailed || !msg.thumbnailUrl || !visible) return undefined;
    let cancelled = false;
    resolveFileAccessUrl(msg.thumbnailUrl)
      .then((fresh) => {
        if (!cancelled && fresh) setPosterSrc(fresh);
        else if (!cancelled) setPosterFailed(true);
      })
      .catch(() => { if (!cancelled) setPosterFailed(true); });
    return () => { cancelled = true; };
  }, [msg.thumbnailUrl, posterSrc, posterFailed, visible]);

  // Older messages have no stored poster: extract the first frame lazily (once),
  // only when idle so it doesn't compete with active scrolling/rendering.
  useEffect(() => {
    if (!visible || playerOpen || posterSrc || posterFailed || extractTriedRef.current) return undefined;
    if (msg.thumbnailUrl) return undefined;
    if (!original) return undefined;

    extractTriedRef.current = true;
    let cancelled = false;
    let idleId = null;
    let timeoutId = null;

    const run = async () => {
      if (cancelled) return;
      if (typeof document !== 'undefined' && document.hidden) return;
      setExtracting(true);
      try {
        let target = url;
        if (!target) {
          try { target = await refresh(); } catch { target = null; }
        }
        if (!target || cancelled) return;
        const result = await extractVideoThumbnailFromUrl(target);
        if (!result?.blob || cancelled) return;
        const objectUrl = URL.createObjectURL(result.blob);
        setCachedThumb(cacheKey, objectUrl);
        setPosterSrc(objectUrl);
        if (Number.isFinite(result.duration) && result.duration > 0) {
          setDuration((prev) => prev || result.duration);
        }
        if (result.videoWidth && result.videoHeight) {
          const ratio = result.videoWidth / result.videoHeight;
          setAspect(Math.min(16 / 9, Math.max(9 / 16, ratio)));
        }
      } catch {
        /* fall back to the designed poster */
      } finally {
        if (!cancelled) setExtracting(false);
      }
    };

    if (typeof requestIdleCallback === 'function') {
      idleId = requestIdleCallback(run, { timeout: 2000 });
    } else {
      timeoutId = setTimeout(run, 250);
    }

    return () => {
      cancelled = true;
      if (idleId != null && typeof cancelIdleCallback === 'function') cancelIdleCallback(idleId);
      if (timeoutId != null) clearTimeout(timeoutId);
    };
  }, [visible, playerOpen, posterSrc, posterFailed, msg.thumbnailUrl, cacheKey, original, url, refresh]);

  const handlePosterError = async () => {
    if (!posterRetriedRef.current && msg.thumbnailUrl) {
      posterRetriedRef.current = true;
      try {
        const fresh = await resolveFileAccessUrl(msg.thumbnailUrl, { force: true });
        if (fresh) {
          setPosterSrc(fresh);
          return;
        }
      } catch { /* fall through */ }
    }
    setPosterFailed(true);
    setPosterSrc(null);
  };

  const handlePosterLoad = (e) => {
    const img = e.currentTarget;
    if (img.naturalWidth && img.naturalHeight) {
      const ratio = img.naturalWidth / img.naturalHeight;
      setAspect(Math.min(16 / 9, Math.max(9 / 16, ratio)));
    }
  };

  const openPlayer = useCallback(async () => {
    setPlayerOpen(true);
    setLoadError(false);
    let nextUrl = cachedUrl || resolvedSrc || url;
    if (!nextUrl && original) {
      try {
        nextUrl = await refresh();
      } catch {
        nextUrl = null;
      }
    }
    if (nextUrl) {
      setResolvedSrc(nextUrl);
    } else {
      setLoadError(true);
    }
  }, [cachedUrl, resolvedSrc, url, original, refresh]);

  const refreshVideoSource = useCallback(async () => {
    try {
      const fresh = await refresh();
      if (fresh) {
        setResolvedSrc(fresh);
        setLoadError(false);
        return fresh;
      }
    } catch { /* ignore */ }
    return null;
  }, [refresh]);

  const closePlayer = useCallback(() => {
    setPlayerOpen(false);
    setLoadError(false);
  }, []);

  const cardAspect = aspect || (16 / 9);

  return (
    <div className="relative block w-fit max-w-full">
      <div
        ref={cardRef}
        role="button"
        tabIndex={0}
        onClick={openPlayer}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            openPlayer();
          }
        }}
        onPointerEnter={prefetch}
        onFocus={prefetch}
        className="video-message-card group relative block w-[270px] sm:w-[310px] max-w-full rounded-2xl overflow-hidden cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
        style={{ aspectRatio: String(cardAspect) }}
        aria-label={`باز کردن ویدیو ${fileName}`}
      >
        {posterSrc ? (
          <img
            src={posterSrc}
            alt=""
            aria-hidden="true"
            draggable={false}
            loading="lazy"
            decoding="async"
            onLoad={handlePosterLoad}
            onError={handlePosterError}
            className="video-message-poster absolute inset-0 w-full h-full object-cover"
          />
        ) : (
          <span
            aria-hidden="true"
            className="absolute inset-0 video-message-fallback"
          >
            <span className="video-message-fallback-grid absolute inset-0" />
          </span>
        )}

        {!posterSrc && extracting && (
          <span className="video-message-poster-skeleton absolute inset-0" aria-hidden="true" />
        )}

        <span
          aria-hidden="true"
          className="absolute inset-0 bg-linear-to-t from-black/85 via-black/10 to-black/30 pointer-events-none"
        />

        {durationLabel && (
          <span
            dir="ltr"
            className="absolute top-2.5 end-2.5 z-10 rounded-lg bg-black/60 px-2 py-1 text-[11px] font-semibold tabular-nums text-white/95 ring-1 ring-white/15 backdrop-blur-sm"
          >
            {durationLabel}
          </span>
        )}

        <span className="absolute inset-0 flex items-center justify-center">
          <span className="video-message-play grid place-items-center w-16 h-16 rounded-full text-white ring-1 ring-white/25 backdrop-blur-sm border border-white/10">
            <Icon path={PATHS.play} className="w-7 h-7 translate-x-[1.5px]" fill="currentColor" />
          </span>
        </span>

        <span className="absolute bottom-0 inset-x-0 flex items-center gap-2 px-3 py-3">
          <Icon path={PATHS.video} className="w-4 h-4 text-white/85 shrink-0" />
          <span className="min-w-0 flex-1 truncate text-xs font-medium text-white/95" dir="auto">
            {fileName}
          </span>
          {fileSizeLabel && (
            <span dir="ltr" className="text-[10px] font-medium text-white/65 shrink-0">
              {fileSizeLabel}
            </span>
          )}
        </span>
      </div>

      <MediaDownloadButton
        msg={msg}
        url={cachedUrl || url}
        className="top-2.5 left-2.5"
      />

      {playerOpen && (
        <VideoLightbox
          src={loadError ? (cachedUrl || resolvedSrc || url || null) : (resolvedSrc || cachedUrl || url || null)}
          poster={posterSrc || undefined}
          fileName={fileName}
          durationHint={duration}
          loadError={loadError}
          onClose={closePlayer}
          onRefresh={refreshVideoSource}
          onRetryLoad={openPlayer}
        />
      )}
    </div>
  );
}
