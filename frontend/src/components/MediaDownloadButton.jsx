import { useCallback, useEffect, useRef, useState } from 'react';
import { useDownloadStore } from '../stores/downloadStore';
import {
  cancelMediaDownload,
  saveBlobToDevice,
  startMediaDownload,
} from '../lib/downloadManager';
import { getCachedMedia, getMediaCacheKey } from '../lib/mediaCache';

const PATHS = {
  download: 'M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4',
  check: 'M5 13l4 4L19 7',
  retry: 'M4 4v6h6M20 20v-6h-6M5.5 15a7 7 0 0012 2M18.5 9a7 7 0 00-12-2',
  close: 'M6 18L18 6M6 6l12 12',
};

function Icon({ path, className = 'h-5 w-5', strokeWidth = 2 }) {
  return (
    <svg
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path d={path} />
    </svg>
  );
}

function formatBytes(bytes) {
  const value = Math.max(0, Number(bytes) || 0);
  if (value >= 1024 * 1024 * 1024) return `${(value / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  if (value >= 1024 * 1024) return `${(value / (1024 * 1024)).toFixed(2)} MB`;
  if (value >= 1024) return `${(value / 1024).toFixed(1)} KB`;
  return `${Math.round(value)} B`;
}

function DownloadRing({ progress, paused = false }) {
  const pct = Math.max(0, Math.min(100, Math.round(Number(progress) || 0)));
  const radius = 15;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - pct / 100);
  return (
    <span className="relative grid h-full w-full place-items-center" aria-hidden="true">
      <svg className="absolute inset-0 h-full w-full -rotate-90" viewBox="0 0 40 40">
        <circle cx="20" cy="20" r={radius} fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth="3" />
        <circle
          cx="20"
          cy="20"
          r={radius}
          fill="none"
          stroke={paused ? '#fbbf24' : '#ffffff'}
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-[stroke-dashoffset] duration-150"
        />
      </svg>
      <span dir="ltr" className="relative text-[10px] font-bold tabular-nums text-white">
        {pct}%
      </span>
    </span>
  );
}

export default function MediaDownloadButton({ msg, url, className = '' }) {
  const key = getMediaCacheKey(msg);
  const task = useDownloadStore((state) => (key ? state.tasks[key] : null));
  const [cachedState, setCachedState] = useState({ key: null, value: false });
  const [flashState, setFlashState] = useState({ key: null, value: false });
  const flashTimerRef = useRef(null);

  const fileName = msg?.fileName || 'media';
  const cacheChecked = cachedState.key === key;
  const cached = cacheChecked && cachedState.value;
  const showDoneFlash = flashState.key === key && flashState.value;

  useEffect(() => {
    if (!key) return undefined;
    let cancelled = false;
    getCachedMedia(key)
      .then((record) => {
        if (!cancelled) setCachedState({ key, value: Boolean(record?.blob) });
      })
      .catch(() => {});
    const onCached = (event) => {
      if (event?.detail?.key === key) setCachedState({ key, value: true });
    };
    window.addEventListener('bms:media-cached', onCached);
    return () => {
      cancelled = true;
      window.removeEventListener('bms:media-cached', onCached);
    };
  }, [key]);

  useEffect(() => {
    if (!key) return undefined;
    const onDownloaded = (event) => {
      if (event?.detail?.key !== key) return;
      setFlashState({ key, value: true });
      clearTimeout(flashTimerRef.current);
      flashTimerRef.current = setTimeout(() => {
        setFlashState({ key, value: false });
      }, 2000);
    };
    window.addEventListener('bms:media-downloaded', onDownloaded);
    return () => {
      window.removeEventListener('bms:media-downloaded', onDownloaded);
      clearTimeout(flashTimerRef.current);
    };
  }, [key]);

  const downloading = task?.status === 'downloading';
  const paused = task?.status === 'paused';
  const failed = task?.status === 'error';
  const done = cached || task?.status === 'done';

  const handleClick = useCallback(async (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (!key) return;

    if (downloading) {
      cancelMediaDownload(key);
      return;
    }

    if (done) {
      try {
        const record = await getCachedMedia(key);
        if (record?.blob) {
          saveBlobToDevice(record.blob, record.name || fileName);
          return;
        }
      } catch {
        /* fall through to fresh download */
      }
      setCachedState({ key, value: false });
    }

    startMediaDownload({
      key,
      url,
      originalUrl: msg?.fileUrl,
      fileName,
      fileType: msg?.fileType || '',
      fileSize: msg?.fileSize || 0,
    });
  }, [downloading, done, key, url, msg, fileName]);

  if (!key) return null;
  if (!cacheChecked && !task) return null;
  if (done && !showDoneFlash) return null;

  const pct = Math.max(0, Math.min(100, Number(task?.progress) || 0));
  const loaded = Math.max(0, Number(task?.loadedBytes) || 0);
  const total = Math.max(0, Number(task?.fileSize) || Number(msg?.fileSize) || 0);
  const progressText = total > 0
    ? `${Math.round(pct)}% • ${formatBytes(loaded)} از ${formatBytes(total)}`
    : `${Math.round(pct)}% • ${formatBytes(loaded)}`;

  const ariaLabel = downloading
    ? 'لغو دانلود'
    : paused
      ? 'ادامه دانلود'
      : showDoneFlash
        ? 'دانلود کامل شد'
        : done
          ? 'ذخیره مجدد در دستگاه'
          : failed
            ? 'تلاش دوباره برای دانلود'
            : 'دانلود';

  return (
    <div
      className={`absolute z-20 flex flex-col items-start gap-1.5 ${className}`}
      dir="ltr"
    >
      <button
        type="button"
        onClick={handleClick}
        aria-label={ariaLabel}
        title={ariaLabel}
        className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ring-1 backdrop-blur-md transition-all active:scale-90 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80 ${
          showDoneFlash
            ? 'bg-emerald-500/85 text-white ring-emerald-200/40 hover:bg-emerald-500'
            : failed
              ? 'bg-red-500/80 text-white ring-red-200/40 hover:bg-red-500'
              : paused
                ? 'bg-amber-500/80 text-white ring-amber-200/40 hover:bg-amber-500'
                : 'bg-black/65 text-white ring-white/20 hover:bg-black/80'
        }`}
      >
        {downloading ? (
          <DownloadRing progress={pct} />
        ) : paused ? (
          <DownloadRing progress={pct} paused />
        ) : showDoneFlash ? (
          <Icon path={PATHS.check} className="h-5 w-5" strokeWidth={2.4} />
        ) : failed ? (
          <Icon path={PATHS.retry} className="h-5 w-5" />
        ) : (
          <Icon path={PATHS.download} className="h-5 w-5" />
        )}
      </button>

      {(downloading || paused) && (
        <span
          dir="rtl"
          className="pointer-events-none whitespace-nowrap rounded-full bg-black/70 px-2 py-0.5 text-[10px] font-medium tabular-nums text-white/95 ring-1 ring-white/15 backdrop-blur-sm"
        >
          {paused ? `ادامه دانلود • ${progressText}` : progressText}
        </span>
      )}
    </div>
  );
}
