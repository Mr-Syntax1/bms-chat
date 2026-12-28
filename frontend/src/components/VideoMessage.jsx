import { useCallback, useEffect, useRef, useState } from 'react';
import { useFileAccessUrl } from '../hooks/useFileAccessUrl';
import { resolveFileAccessUrl } from '../lib/fileAccess';
import {
  extractVideoThumbnailFromUrl,
  formatVideoDuration,
} from '../lib/videoThumbnail';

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

let activeVideoEl = null;
function claimPlayback(el) {
  if (activeVideoEl && activeVideoEl !== el) {
    try { activeVideoEl.pause(); } catch { /* ignore */ }
  }
  activeVideoEl = el;
}
function releasePlayback(el) {
  if (activeVideoEl === el) activeVideoEl = null;
}

const ICONS = {
  video: 'M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z',
  play: 'M8 5.14v13.72a1 1 0 001.52.85l11-6.86a1 1 0 000-1.7l-11-6.86A1 1 0 008 5.14z',
  pause: 'M6 5h4v14H6zM14 5h4v14h-4z',
  volumeOn: 'M15.536 8.464a5 5 0 010 7.072M18.364 5.636a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z',
  volumeOff: 'M11 5L6 9H2v6h4l5 4V5zM23 9l-6 6M17 9l6 6',
  fullscreen: 'M8 3H5a2 2 0 00-2 2v3m18 0V5a2 2 0 00-2-2h-3m0 18h3a2 2 0 002-2v-3M3 16v3a2 2 0 002 2h3',
  exitFullscreen: 'M8 3v3a2 2 0 01-2 2H3m18 0h-3a2 2 0 01-2-2V3m0 18v-3a2 2 0 012-2h3M3 16h3a2 2 0 012 2v3',
  alert: 'M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z',
  retry: 'M4 4v6h6M20 20v-6h-6M5.5 15a7 7 0 0012 2M18.5 9a7 7 0 00-12-2',
};

function Icon({ path, className = 'w-5 h-5', fill = 'none', strokeWidth = 1.9 }) {
  return (
    <svg
      className={className}
      fill={fill}
      stroke={fill === 'none' ? 'currentColor' : 'none'}
      strokeWidth={strokeWidth}
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path strokeLinecap="round" strokeLinejoin="round" d={path} />
    </svg>
  );
}

export default function VideoMessage({ msg, isMine, size }) {
  const { url, prefetch, refresh, original } = useFileAccessUrl(msg);
  const containerRef = useRef(null);
  const cardRef = useRef(null);
  const videoRef = useRef(null);
  const wantPlayRef = useRef(false);
  const posterRetriedRef = useRef(false);
  const extractTriedRef = useRef(false);

  const initialDuration = Number.isFinite(Number(msg.videoDuration)) && Number(msg.videoDuration) > 0
    ? Number(msg.videoDuration)
    : 0;

  const [activated, setActivated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [buffering, setBuffering] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [videoVersion, setVideoVersion] = useState(0);
  const [resolvedSrc, setResolvedSrc] = useState(null);
  const [muted, setMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(initialDuration);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const cacheKey = msg.id || msg._id || original;
  const [posterSrc, setPosterSrc] = useState(
    () => msg.thumbnailAccessUrl || getCachedThumb(cacheKey) || null
  );
  const [posterFailed, setPosterFailed] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [aspect, setAspect] = useState(null);
  const [visible, setVisible] = useState(false);

  const fileName = msg.fileName || 'ویدیو';
  const fileSizeLabel = size || '';
  const durationLabel = duration > 0 ? formatVideoDuration(duration) : '';

  const tryPlay = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    claimPlayback(v);
    wantPlayRef.current = true;
    const promise = v.play();
    if (promise?.catch) {
      promise.catch(() => {
        wantPlayRef.current = false;
        setPlaying(false);
      });
    }
  }, []);

  const togglePlay = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) tryPlay();
    else v.pause();
  }, [tryPlay]);

  const activeSrc = resolvedSrc || (activated ? url : null);

  useEffect(() => {
    if (activated && activeSrc && wantPlayRef.current && videoRef.current) {
      tryPlay();
    }
  }, [activated, activeSrc, videoVersion, tryPlay]);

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
      { rootMargin: '180px 0px' }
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

  // Older messages have no stored poster: extract the first frame lazily (once).
  useEffect(() => {
    if (!visible || activated || posterSrc || posterFailed || extractTriedRef.current) return undefined;
    if (msg.thumbnailUrl) return undefined;
    if (!original) return undefined;

    extractTriedRef.current = true;
    let cancelled = false;

    (async () => {
      if (cancelled) return;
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
    })();

    return () => { cancelled = true; };
  }, [visible, activated, posterSrc, posterFailed, msg.thumbnailUrl, cacheKey, original, url, refresh]);

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(document.fullscreenElement === containerRef.current);
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  useEffect(() => {
    const el = videoRef.current;
    return () => {
      if (el) {
        try { el.pause(); } catch { /* ignore */ }
        releasePlayback(el);
      }
    };
  }, []);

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

  const handleActivate = async () => {
    if (error) return;
    wantPlayRef.current = true;
    setActivated(true);
    setLoading(true);
    setError(false);
    setBuffering(false);
    let nextUrl = url;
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
      setLoading(false);
      setError(true);
      wantPlayRef.current = false;
    }
  };

  const handleVideoError = async () => {
    if (retrying) {
      setError(true);
      setLoading(false);
      setBuffering(false);
      setPlaying(false);
      return;
    }
    setRetrying(true);
    setLoading(true);
    try {
      const fresh = await refresh();
      if (fresh) {
        setResolvedSrc(fresh);
        setError(false);
        setVideoVersion((v) => v + 1);
        wantPlayRef.current = true;
      } else {
        setError(true);
        setLoading(false);
      }
    } catch {
      setError(true);
      setLoading(false);
    } finally {
      setRetrying(false);
    }
  };

  const handleRetry = async () => {
    if (retrying) return;
    setRetrying(true);
    setError(false);
    setLoading(true);
    setBuffering(false);
    try {
      const fresh = await refresh();
      if (fresh) {
        setResolvedSrc(fresh);
        setActivated(true);
        setVideoVersion((v) => v + 1);
        wantPlayRef.current = true;
      } else {
        setError(true);
        setLoading(false);
      }
    } catch {
      setError(true);
      setLoading(false);
    } finally {
      setRetrying(false);
    }
  };

  const handleFullscreen = () => {
    const el = containerRef.current;
    const video = videoRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
      return;
    }
    if (el.requestFullscreen) {
      el.requestFullscreen().catch(() => {});
    } else if (video?.webkitEnterFullscreen) {
      video.webkitEnterFullscreen();
    }
  };

  const handleSeek = (e) => {
    const v = videoRef.current;
    const next = Number(e.target.value);
    if (!v || !Number.isFinite(next)) return;
    try { v.currentTime = next; } catch { /* ignore */ }
    setCurrentTime(next);
  };

  const toggleMute = () => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = !v.muted;
    setMuted(v.muted);
  };

  const cardAspect = aspect || (16 / 9);
  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const overlayTone = isMine
    ? 'bg-black/45 border-white/25'
    : 'bg-black/55 border-white/15';

  if (!activated) {
    return (
      <div className="block max-w-full">
        <button
          ref={cardRef}
          type="button"
          onClick={handleActivate}
          onPointerEnter={prefetch}
          onFocus={prefetch}
          className="video-message-card group relative block w-[270px] sm:w-[310px] max-w-full rounded-2xl overflow-hidden cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
          style={{ aspectRatio: String(cardAspect) }}
          aria-label={`پخش ویدیو ${fileName}`}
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

          {(extracting || (posterSrc && !posterFailed)) && !posterSrc && (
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
            <span className="video-message-play grid place-items-center w-16 h-16 rounded-full text-white ring-1 ring-white/25 backdrop-blur-sm">
              <Icon path={ICONS.play} className="w-7 h-7 translate-x-[1.5px]" fill="currentColor" />
            </span>
          </span>

          <span className="absolute bottom-0 inset-x-0 flex items-center gap-2 px-3 py-3">
            <Icon path={ICONS.video} className="w-4 h-4 text-white/85 shrink-0" />
            <span className="min-w-0 flex-1 truncate text-xs font-medium text-white/95" dir="auto">
              {fileName}
            </span>
            {fileSizeLabel && (
              <span dir="ltr" className="text-[10px] font-medium text-white/65 shrink-0">
                {fileSizeLabel}
              </span>
            )}
          </span>
        </button>
      </div>
    );
  }

  return (
    <div className="block max-w-full">
      <div
        ref={containerRef}
        className="video-message-card relative w-[270px] sm:w-[310px] max-w-full rounded-2xl overflow-hidden bg-black"
        style={{ aspectRatio: String(cardAspect) }}
      >
        {activeSrc && (
          <video
            key={`${videoVersion}-${activeSrc}`}
            ref={videoRef}
            src={activeSrc}
            poster={posterSrc || undefined}
            playsInline
            preload="metadata"
            muted={muted}
            className="w-full h-full object-contain bg-black cursor-pointer"
            onClick={togglePlay}
            onLoadStart={() => setLoading(true)}
            onLoadedMetadata={(e) => {
              const d = e.currentTarget.duration;
              if (Number.isFinite(d) && d > 0) setDuration(d);
              setLoading(false);
            }}
            onCanPlay={() => {
              setLoading(false);
              setBuffering(false);
            }}
            onWaiting={() => setBuffering(true)}
            onPlaying={() => {
              setLoading(false);
              setBuffering(false);
              setPlaying(true);
              wantPlayRef.current = false;
              if (videoRef.current) claimPlayback(videoRef.current);
            }}
            onPause={() => setPlaying(false)}
            onEnded={() => {
              setPlaying(false);
              setCurrentTime(0);
            }}
            onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime || 0)}
            onDurationChange={(e) => {
              const d = e.currentTarget.duration;
              if (Number.isFinite(d) && d > 0) setDuration(d);
            }}
            onError={handleVideoError}
          />
        )}

        {(loading || buffering) && !error && (
          <div className="pointer-events-none absolute inset-0 grid place-items-center bg-black/30">
            <span
              className="w-9 h-9 rounded-full border-2 border-white/25 border-t-white animate-spin"
              role="status"
              aria-label="در حال بارگذاری ویدیو"
            />
          </div>
        )}

        {!playing && !loading && !buffering && !error && activeSrc && (
          <button
            type="button"
            onClick={tryPlay}
            className={`video-message-play absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 grid place-items-center w-14 h-14 rounded-full text-white cursor-pointer z-10 border ${overlayTone}`}
            aria-label="پخش ویدیو"
          >
            <Icon path={ICONS.play} className="w-6 h-6 translate-x-[1px]" fill="currentColor" />
          </button>
        )}

        {error && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 bg-black/80 px-4 text-center">
            <span className="grid place-items-center w-11 h-11 rounded-2xl bg-red-500/15 text-red-300 ring-1 ring-red-500/25">
              <Icon path={ICONS.alert} className="w-5 h-5" />
            </span>
            <p className="text-xs text-white/85">پخش ویدیو ممکن نشد</p>
            <button
              type="button"
              onClick={handleRetry}
              disabled={retrying}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium bg-white/15 hover:bg-white/25 text-white transition-colors cursor-pointer disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
            >
              <Icon path={ICONS.retry} className="w-3.5 h-3.5" />
              {retrying ? 'در حال تلاش…' : 'تلاش دوباره'}
            </button>
          </div>
        )}

        {!error && (
          <>
            <button
              type="button"
              onClick={handleFullscreen}
              className="absolute top-2 end-2 z-20 grid place-items-center w-9 h-9 rounded-xl bg-black/50 hover:bg-black/75 text-white/90 ring-1 ring-white/10 backdrop-blur-sm transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
              aria-label={isFullscreen ? 'خروج از تمام‌صفحه' : 'تمام‌صفحه'}
              title={isFullscreen ? 'خروج از تمام‌صفحه' : 'تمام‌صفحه'}
            >
              <Icon
                path={isFullscreen ? ICONS.exitFullscreen : ICONS.fullscreen}
                className="w-[18px] h-[18px]"
              />
            </button>

            <div className="absolute bottom-0 inset-x-0 z-20 bg-linear-to-t from-black/90 via-black/55 to-transparent px-2.5 pt-6 pb-2">
              <input
                type="range"
                min={0}
                max={duration || 0}
                step={0.1}
                value={Math.min(currentTime, duration || 0)}
                onChange={handleSeek}
                disabled={!duration}
                aria-label="جایگاه پخش ویدیو"
                className="video-message-range w-full"
                style={{ '--video-progress': `${progressPct}%` }}
              />
              <div className="mt-1 flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={togglePlay}
                  aria-label={playing ? 'توقف پخش' : 'پخش ویدیو'}
                  className="grid place-items-center w-9 h-9 rounded-full text-white/95 hover:bg-white/10 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
                >
                  <Icon
                    path={playing ? ICONS.pause : ICONS.play}
                    className={`w-[18px] h-[18px] ${playing ? '' : 'translate-x-[1px]'}`}
                    fill="currentColor"
                  />
                </button>

                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={muted ? 'فعال کردن صدا' : 'بی‌صدا کردن'}
                  className="grid place-items-center w-9 h-9 rounded-full text-white/90 hover:bg-white/10 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
                >
                  <Icon path={muted ? ICONS.volumeOff : ICONS.volumeOn} className="w-[18px] h-[18px]" />
                </button>

                <span dir="ltr" className="text-[11px] font-medium tabular-nums text-white/85 select-none">
                  {formatVideoDuration(currentTime) || '0:00'} / {durationLabel || '0:00'}
                </span>

                <span className="min-w-0 flex-1 truncate text-[11px] font-medium text-white/70 px-1" dir="auto">
                  {fileName}
                </span>
              </div>
            </div>
          </>
        )}
      </div>

      <div className="flex items-center gap-2 mt-2 px-1 text-xs opacity-70">
        <Icon path={ICONS.video} className="w-4 h-4 shrink-0" />
        <p className="font-medium truncate max-w-[200px]">{fileName}</p>
        {fileSizeLabel && <span>•</span>}
        {fileSizeLabel && <span>{fileSizeLabel}</span>}
      </div>
    </div>
  );
}
