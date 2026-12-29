import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { formatVideoDuration } from '../lib/videoThumbnail';

const SPEEDS = [1, 1.25, 1.5, 2];

let activeLightboxVideo = null;
function claimPlayback(el) {
  if (activeLightboxVideo && activeLightboxVideo !== el) {
    try { activeLightboxVideo.pause(); } catch { /* ignore */ }
  }
  activeLightboxVideo = el;
}
function releasePlayback(el) {
  if (activeLightboxVideo === el) activeLightboxVideo = null;
}

const PATHS = {
  close: 'M6 18L18 6M6 6l12 12',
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

export default function VideoLightbox({
  src,
  poster,
  fileName,
  durationHint = 0,
  loadError = false,
  onClose,
  onRefresh,
  onRetryLoad,
}) {
  const rootRef = useRef(null);
  const videoRef = useRef(null);

  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(true);
  const [buffering, setBuffering] = useState(false);
  const [duration, setDuration] = useState(Number(durationHint) || 0);
  const [currentTime, setCurrentTime] = useState(0);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [speedIndex, setSpeedIndex] = useState(0);
  const [failedSrc, setFailedSrc] = useState(null);
  const [retrying, setRetrying] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const speed = SPEEDS[speedIndex];
  const hasError = loadError || Boolean(src && failedSrc === src);
  const durationLabel = duration > 0 ? formatVideoDuration(duration) : '';
  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  const tryPlay = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    claimPlayback(video);
    const promise = video.play();
    if (promise?.catch) {
      promise.catch(() => setPlaying(false));
    }
  }, []);

  const togglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) tryPlay();
    else video.pause();
  }, [tryPlay]);

  const toggleMute = useCallback(() => {
    const video = videoRef.current;
    const currentlyMuted = video ? video.muted : muted;
    const nextMuted = !currentlyMuted;
    if (video) {
      if (!nextMuted && video.volume === 0) {
        video.volume = 0.6;
        setVolume(0.6);
      }
      video.muted = nextMuted;
    } else if (!nextMuted && volume === 0) {
      setVolume(0.6);
    }
    setMuted(nextMuted);
  }, [muted, volume]);

  const handleVolumeChange = useCallback((event) => {
    const next = Math.max(0, Math.min(1, Number(event.target.value) || 0));
    const video = videoRef.current;
    setVolume(next);
    if (next > 0) {
      setMuted(false);
      if (video) {
        video.muted = false;
        video.volume = next;
      }
    } else {
      setMuted(true);
      if (video) {
        video.volume = 0;
        video.muted = true;
      }
    }
  }, []);

  const cycleSpeed = useCallback(() => {
    setSpeedIndex((prev) => {
      const next = (prev + 1) % SPEEDS.length;
      const video = videoRef.current;
      if (video) {
        try { video.playbackRate = SPEEDS[next]; } catch { /* ignore */ }
      }
      return next;
    });
  }, []);

  const handleFullscreen = useCallback(() => {
    const el = rootRef.current;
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
  }, []);

  const handleRetry = useCallback(async () => {
    if (retrying) return;
    setRetrying(true);
    try {
      if (!src && onRetryLoad) {
        await onRetryLoad();
      } else if (onRefresh) {
        const fresh = await onRefresh();
        if (!fresh && src) setFailedSrc(src);
      }
    } catch {
      if (src) setFailedSrc(src);
    } finally {
      setRetrying(false);
    }
  }, [onRefresh, onRetryLoad, retrying, src]);

  // Keyboard shortcuts + body scroll lock.
  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose?.();
        return;
      }
      const activeTag = document.activeElement?.tagName;
      if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'BUTTON') return;
      const video = videoRef.current;
      if (event.key === ' ' || event.key === 'k') {
        event.preventDefault();
        togglePlay();
      } else if (event.key === 'm') {
        event.preventDefault();
        toggleMute();
      } else if (event.key === 'f') {
        event.preventDefault();
        handleFullscreen();
      } else if (video && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
        event.preventDefault();
        const base = video.muted ? 0 : video.volume;
        const next = Math.max(0, Math.min(1, base + (event.key === 'ArrowUp' ? 0.05 : -0.05)));
        video.volume = next;
        video.muted = next === 0;
        setVolume(next);
        setMuted(next === 0);
      } else if (video && event.key === 'ArrowRight') {
        event.preventDefault();
        video.currentTime = Math.min(video.duration || 0, video.currentTime + 5);
      } else if (video && event.key === 'ArrowLeft') {
        event.preventDefault();
        video.currentTime = Math.max(0, video.currentTime - 5);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose, togglePlay, toggleMute, handleFullscreen]);

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(document.fullscreenElement === rootRef.current);
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    return () => {
      if (video) {
        try { video.pause(); } catch { /* ignore */ }
        releasePlayback(video);
      }
    };
  }, []);

  const handleSeek = (event) => {
    const video = videoRef.current;
    const next = Number(event.target.value);
    if (!video || !Number.isFinite(next)) return;
    try { video.currentTime = next; } catch { /* ignore */ }
    setCurrentTime(next);
  };

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      ref={rootRef}
      className="video-lightbox fixed inset-0 z-[9998] flex flex-col bg-black/90 backdrop-blur-md animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label={`پخش ویدیو ${fileName || ''}`}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose?.();
      }}
    >
      {/* Top bar */}
      <div className="relative z-30 flex shrink-0 items-center justify-between gap-3 bg-linear-to-b from-black/85 to-transparent px-3 pb-8 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-5">
        <p className="min-w-0 flex-1 truncate text-sm font-medium text-white/90" dir="auto">
          {fileName || 'ویدیو'}
        </p>
        <button
          type="button"
          onClick={onClose}
          aria-label="بستن"
          title="بستن (Esc)"
          className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white/10 text-white ring-1 ring-white/15 backdrop-blur-sm transition-colors hover:bg-white/20 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
        >
          <Icon path={PATHS.close} className="h-5 w-5" />
        </button>
      </div>

      {/* Video area */}
      <div
        className="relative flex min-h-0 flex-1 items-center justify-center px-2 sm:px-6"
        onClick={(event) => {
          if (event.target === event.currentTarget) onClose?.();
        }}
      >
        {src && !hasError && (
          <video
            key={src}
            ref={videoRef}
            src={src}
            poster={poster || undefined}
            playsInline
            preload="auto"
            muted={muted}
            className="video-lightbox-video max-h-full max-w-full rounded-xl bg-black object-contain shadow-2xl shadow-black/70 cursor-pointer"
            onClick={togglePlay}
            onLoadStart={() => setLoading(true)}
            onLoadedMetadata={(event) => {
              const video = event.currentTarget;
              if (Number.isFinite(video.duration) && video.duration > 0) {
                setDuration(video.duration);
              }
              try {
                video.playbackRate = speed;
                video.volume = volume > 0 ? volume : 0.6;
                video.muted = muted;
              } catch { /* ignore */ }
              setLoading(false);
              tryPlay();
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
            }}
            onPause={() => setPlaying(false)}
            onEnded={() => {
              setPlaying(false);
              setCurrentTime(0);
            }}
            onTimeUpdate={(event) => setCurrentTime(event.currentTarget.currentTime || 0)}
            onDurationChange={(event) => {
              const d = event.currentTarget.duration;
              if (Number.isFinite(d) && d > 0) setDuration(d);
            }}
            onError={() => {
              setLoading(false);
              setBuffering(false);
              setPlaying(false);
              setFailedSrc(src);
            }}
          />
        )}

        {!src && !loadError && (
          <div className="flex flex-col items-center gap-3 text-white/80" role="status" aria-live="polite">
            <span className="h-10 w-10 rounded-full border-2 border-white/25 border-t-white animate-spin" />
            <span className="text-xs">در حال آماده‌سازی ویدیو…</span>
          </div>
        )}

        {(loading || buffering) && src && !hasError && (
          <div className="pointer-events-none absolute inset-0 grid place-items-center">
            <span
              className="h-11 w-11 rounded-full border-2 border-white/25 border-t-white animate-spin"
              role="status"
              aria-label="در حال بارگذاری ویدیو"
            />
          </div>
        )}

        {src && !hasError && !loading && !buffering && !playing && (
          <button
            type="button"
            onClick={tryPlay}
            aria-label="پخش ویدیو"
            className="absolute grid h-16 w-16 place-items-center rounded-full bg-white/15 text-white ring-1 ring-white/30 backdrop-blur-md transition-all hover:bg-white/25 hover:scale-105 active:scale-95 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
          >
            <Icon path={PATHS.play} className="h-7 w-7 translate-x-[1.5px]" fill="currentColor" />
          </button>
        )}

        {hasError && (
          <div className="flex max-w-sm flex-col items-center gap-3 px-6 text-center">
            <span className="grid h-14 w-14 place-items-center rounded-2xl bg-red-500/15 text-red-300 ring-1 ring-red-500/25">
              <Icon path={PATHS.alert} className="h-6 w-6" />
            </span>
            <p className="text-sm text-white/85">پخش ویدیو ممکن نشد</p>
            <button
              type="button"
              onClick={handleRetry}
              disabled={retrying}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-white px-5 text-sm font-semibold text-surface-950 transition-colors hover:bg-white/90 cursor-pointer disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
            >
              <Icon path={PATHS.retry} className="h-4 w-4" />
              {retrying ? 'در حال تلاش…' : 'تلاش دوباره'}
            </button>
          </div>
        )}
      </div>

      {/* Bottom controls */}
      {!hasError && src && (
        <div className="relative z-30 shrink-0 bg-linear-to-t from-black via-black/80 to-transparent px-3 pb-[max(0.9rem,env(safe-area-inset-bottom))] pt-10 sm:px-6">
          <div className="mx-auto w-full max-w-4xl" dir="ltr">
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

            <div className="mt-1.5 flex flex-wrap items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={togglePlay}
                aria-label={playing ? 'توقف پخش' : 'پخش ویدیو'}
                title={playing ? 'توقف (Space)' : 'پخش (Space)'}
                className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-white text-surface-950 shadow-lg shadow-black/40 transition-all hover:bg-white/90 active:scale-90 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
              >
                <Icon
                  path={playing ? PATHS.pause : PATHS.play}
                  className={`h-5 w-5 ${playing ? '' : 'translate-x-[1px]'}`}
                  fill="currentColor"
                />
              </button>

              <div className="flex min-w-0 items-center gap-1">
                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={muted ? 'فعال کردن صدا' : 'بی‌صدا کردن'}
                  title={muted ? 'فعال کردن صدا (M)' : 'بی‌صدا کردن (M)'}
                  className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-white/90 transition-colors hover:bg-white/10 hover:text-white cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
                >
                  <Icon path={muted || volume === 0 ? PATHS.volumeOff : PATHS.volumeOn} className="h-5 w-5" />
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={muted ? 0 : volume}
                  onChange={handleVolumeChange}
                  aria-label="میزان صدا"
                  title="میزان صدا"
                  className="video-volume-range w-16 sm:w-24"
                  style={{ '--volume-progress': `${Math.round((muted ? 0 : volume) * 100)}%` }}
                />
              </div>

              <span dir="ltr" className="shrink-0 px-1 text-[11px] sm:text-xs font-medium tabular-nums text-white/85 select-none">
                {formatVideoDuration(currentTime) || '0:00'} / {durationLabel || '0:00'}
              </span>

              <div className="ms-auto flex items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={cycleSpeed}
                  aria-label={`سرعت پخش ${speed} برابر`}
                  title="تغییر سرعت پخش"
                  className="inline-flex h-11 min-w-[3.5rem] shrink-0 items-center justify-center rounded-full px-3 text-xs font-bold tabular-nums text-white/90 ring-1 ring-white/15 transition-colors hover:bg-white/10 hover:text-white cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
                >
                  {speed}×
                </button>

                <button
                  type="button"
                  onClick={handleFullscreen}
                  aria-label={isFullscreen ? 'خروج از تمام‌صفحه' : 'تمام‌صفحه'}
                  title={isFullscreen ? 'خروج از تمام‌صفحه (F)' : 'تمام‌صفحه (F)'}
                  className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-white/90 transition-colors hover:bg-white/10 hover:text-white cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
                >
                  <Icon
                    path={isFullscreen ? PATHS.exitFullscreen : PATHS.fullscreen}
                    className="h-5 w-5"
                  />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>,
    document.body
  );
}
