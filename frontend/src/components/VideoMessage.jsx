import { useCallback, useEffect, useRef, useState } from 'react';
import { useFileAccessUrl } from '../hooks/useFileAccessUrl';

export default function VideoMessage({ msg, isMine, size }) {
  const { url, prefetch, refresh, original } = useFileAccessUrl(msg);
  const containerRef = useRef(null);
  const videoRef = useRef(null);
  const wantPlayRef = useRef(false);

  const [activated, setActivated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [videoVersion, setVideoVersion] = useState(0);
  const [resolvedSrc, setResolvedSrc] = useState(null);

  const fileName = msg.fileName || 'ویدیو';
  const fileSizeLabel = size || '';

  const tryPlay = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    wantPlayRef.current = true;
    const promise = v.play();
    if (promise?.catch) {
      promise.catch(() => {
        // اگر پخش خودکار توسط مرورگر رد شد، کاربر می‌تواند دکمه‌ی پخش را بزند
        wantPlayRef.current = false;
        setPlaying(false);
      });
    }
  }, []);

  const activeSrc = resolvedSrc || (activated ? url : null);

  useEffect(() => {
    if (activated && activeSrc && wantPlayRef.current && videoRef.current) {
      tryPlay();
    }
  }, [activated, activeSrc, videoVersion, tryPlay]);

  const handleActivate = async () => {
    if (error) return;
    wantPlayRef.current = true;
    setActivated(true);
    setLoading(true);
    setError(false);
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

  const overlayTone = isMine
    ? 'bg-white/10 border-white/15'
    : 'bg-black/35 border-white/10';

  if (!activated) {
    return (
      <div className="block max-w-full">
        <button
          type="button"
          onClick={handleActivate}
          onPointerEnter={prefetch}
          onFocus={prefetch}
          className="video-message-card group relative block w-[270px] sm:w-[310px] max-w-full aspect-video rounded-xl overflow-hidden cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
          aria-label={`پخش ویدیو ${fileName}`}
        >
          <span className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(99,102,241,0.22),transparent_55%),radial-gradient(circle_at_80%_85%,rgba(217,70,239,0.14),transparent_55%)]" aria-hidden="true" />
          <span className="absolute inset-0 opacity-[0.07]" style={{
            backgroundImage: 'radial-gradient(rgba(255,255,255,0.9) 1px, transparent 1px)',
            backgroundSize: '18px 18px',
          }} aria-hidden="true" />
          <span className="absolute inset-0 flex items-center justify-center">
            <span className="video-message-play grid place-items-center w-14 h-14 rounded-full text-white">
              <svg className="w-6 h-6 translate-x-[1px]" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M8 5.14v13.72a1 1 0 001.52.85l11-6.86a1 1 0 000-1.7l-11-6.86A1 1 0 008 5.14z" />
              </svg>
            </span>
          </span>
          <span className="absolute bottom-0 inset-x-0 flex items-center gap-2 px-3 py-2.5 bg-linear-to-t from-black/80 via-black/40 to-transparent">
            <svg className="w-4 h-4 text-white/80 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
            </svg>
            <span className="min-w-0 flex-1 truncate text-xs font-medium text-white/90" dir="auto">{fileName}</span>
            {fileSizeLabel && <span className="text-[10px] text-white/60 shrink-0">{fileSizeLabel}</span>}
          </span>
        </button>
      </div>
    );
  }

  return (
    <div className="block max-w-full">
      <div
        ref={containerRef}
        className="video-message-card relative w-[270px] sm:w-[310px] max-w-full aspect-video rounded-xl overflow-hidden bg-black"
      >
        {activeSrc && (
          <video
            key={`${videoVersion}-${activeSrc}`}
            ref={videoRef}
            src={activeSrc}
            controls
            playsInline
            preload="metadata"
            className="w-full h-full object-contain bg-black"
            onLoadStart={() => setLoading(true)}
            onLoadedMetadata={() => setLoading(false)}
            onCanPlay={() => setLoading(false)}
            onWaiting={() => setLoading(true)}
            onPlaying={() => {
              setLoading(false);
              setPlaying(true);
              wantPlayRef.current = false;
            }}
            onPause={() => setPlaying(false)}
            onEnded={() => setPlaying(false)}
            onError={handleVideoError}
          />
        )}

        {loading && !error && (
          <div className="pointer-events-none absolute inset-0 grid place-items-center bg-black/35">
            <span className="w-8 h-8 rounded-full border-2 border-white/25 border-t-white animate-spin" role="status" aria-label="در حال بارگذاری ویدیو" />
          </div>
        )}

        {!playing && !loading && !error && activeSrc && (
          <button
            type="button"
            onClick={tryPlay}
            className={`video-message-play absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 grid place-items-center w-12 h-12 rounded-full text-white cursor-pointer z-10 ${overlayTone}`}
            aria-label="پخش ویدیو"
          >
            <svg className="w-5 h-5 translate-x-[1px]" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M8 5.14v13.72a1 1 0 001.52.85l11-6.86a1 1 0 000-1.7l-11-6.86A1 1 0 008 5.14z" />
            </svg>
          </button>
        )}

        {error && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/70 px-4 text-center">
            <svg className="w-6 h-6 text-red-300" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
            </svg>
            <p className="text-xs text-white/80">پخش ویدیو ممکن نشد</p>
            <button
              type="button"
              onClick={handleRetry}
              disabled={retrying}
              className="px-3 py-1.5 rounded-lg text-xs font-medium bg-white/15 hover:bg-white/25 text-white transition-colors cursor-pointer disabled:opacity-50"
            >
              {retrying ? 'در حال تلاش…' : 'تلاش دوباره'}
            </button>
          </div>
        )}

        {!error && (
          <button
            type="button"
            onClick={handleFullscreen}
            className="absolute top-2 right-2 z-10 grid place-items-center w-8 h-8 rounded-lg bg-black/45 hover:bg-black/70 text-white/90 transition-colors cursor-pointer"
            aria-label="تمام‌صفحه"
            title="تمام‌صفحه"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M8 3H5a2 2 0 00-2 2v3m18 0V5a2 2 0 00-2-2h-3m0 18h3a2 2 0 002-2v-3M3 16v3a2 2 0 002 2h3" />
            </svg>
          </button>
        )}
      </div>

      <div className="flex items-center gap-2 mt-2 px-1 text-xs opacity-70">
        <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
        </svg>
        <p className="font-medium truncate max-w-[200px]">{fileName}</p>
        {fileSizeLabel && <span>•</span>}
        {fileSizeLabel && <span>{fileSizeLabel}</span>}
      </div>
    </div>
  );
}
