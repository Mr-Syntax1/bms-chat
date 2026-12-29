import { useMemo, useRef, useState } from 'react';
import { useUploadStore } from '../stores/uploadStore';
import { resumeUploadTask, cancelUploadTask } from '../lib/uploadManager';

const PATHS = {
  play: 'M8 5.14v13.72a1 1 0 001.52.85l11-6.86a1 1 0 000-1.7l-11-6.86A1 1 0 008 5.14z',
  pause: 'M6 5h4v14H6zM14 5h4v14h-4z',
  wifiOff: 'M2 2l20 20M8.5 8.5a10 10 0 0110.9 2.6M5 11a14 14 0 014.5-2.6M2.5 8.5a18 18 0 016-3.4M10 16.5a4 4 0 014 0M12 20h.01M18.5 15.5a8 8 0 00-3-2.4',
  alert: 'M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z',
  close: 'M6 18L18 6M6 6l12 12',
  retry: 'M4 4v6h6M20 20v-6h-6M5.5 15a7 7 0 0012 2M18.5 9a7 7 0 00-12-2',
  file: 'M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-2-6V4h-2v6H8v2h6z',
  video: 'M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z',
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

function formatBytes(bytes) {
  const value = Math.max(0, Number(bytes) || 0);
  if (value >= 1024 * 1024) return `${(value / (1024 * 1024)).toFixed(2)} MB`;
  if (value >= 1024) return `${(value / 1024).toFixed(1)} KB`;
  return `${Math.round(value)} B`;
}

function uploadedSizeLabel(task) {
  const total = Math.max(0, Number(task.fileSize) || 0);
  const uploaded = Math.max(0, Math.min(total, Number(task.uploadedBytes) || 0));
  return `${formatBytes(uploaded)} از ${formatBytes(total)}`;
}

function formatDuration(seconds) {
  const total = Math.floor(Number(seconds) || 0);
  if (!Number.isFinite(total) || total <= 0) return '';
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

function buildWave(id) {
  const source = String(id || 'upload');
  const bars = [];
  let hash = 2166136261;
  for (let i = 0; i < source.length; i += 1) {
    hash ^= source.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  for (let i = 0; i < 24; i += 1) {
    hash ^= hash << 13;
    hash ^= hash >>> 17;
    hash ^= hash << 5;
    const r = ((hash >>> 0) % 1000) / 1000;
    bars.push(Math.round(28 + r * 66));
  }
  return bars;
}

function ProgressRing({ progress, paused, className = '' }) {
  const pct = Math.max(0, Math.min(100, Math.round(Number(progress) || 0)));
  const radius = 16;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - pct / 100);
  return (
    <span
      className={`pointer-events-none grid h-11 w-11 shrink-0 place-items-center rounded-full bg-black/65 text-white ring-1 ring-white/20 backdrop-blur-sm ${className}`}
      aria-label={`${pct} درصد آپلود شده`}
    >
      <svg className="absolute inset-0 h-full w-full -rotate-90" viewBox="0 0 40 40" aria-hidden="true">
        <circle cx="20" cy="20" r={radius} fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="3" />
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
      <span dir="ltr" className="relative text-[10px] font-bold tabular-nums">{pct}%</span>
    </span>
  );
}

function LinearProgress({ progress, paused }) {
  const pct = Math.max(0, Math.min(100, Number(progress) || 0));
  return (
    <span className="block h-1 w-full overflow-hidden rounded-full bg-white/15" aria-hidden="true">
      <span
        className={`block h-full rounded-full transition-[width] duration-150 ${paused ? 'bg-amber-300' : 'bg-white'}`}
        style={{ width: `${pct}%` }}
      />
    </span>
  );
}

function VoicePreview({ task }) {
  const audioRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const bars = useMemo(() => buildWave(task.id), [task.id]);
  const dur = formatDuration(task.duration);
  const pct = Math.max(0, Math.min(100, Number(task.progress) || 0));

  const toggle = async () => {
    const audio = audioRef.current;
    if (!audio || !task.previewUrl) return;
    if (!audio.paused) {
      audio.pause();
      return;
    }
    try {
      await audio.play();
    } catch {
      setPlaying(false);
    }
  };

  return (
    <div className="w-[250px] max-w-full sm:w-[280px]">
      <div className="mb-2 flex items-center justify-between gap-3">
        <span dir="rtl" className="truncate text-[11px] font-medium text-white/85">
          {uploadedSizeLabel(task)}
        </span>
        <ProgressRing
          progress={task.progress}
          paused={task.status === 'paused' || task.status === 'failed'}
        />
      </div>
      <div dir="ltr" className="flex items-center gap-3">
      {task.previewUrl && (
        <audio
          ref={audioRef}
          src={task.previewUrl}
          preload="metadata"
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => setPlaying(false)}
        />
      )}
      <button
        type="button"
        onClick={toggle}
        disabled={!task.previewUrl}
        aria-label={playing ? 'توقف پخش پیام صوتی' : 'پخش پیام صوتی'}
        className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white text-primary-700 shadow-lg shadow-black/20 transition-all hover:bg-white/90 active:scale-90 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
      >
        <Icon
          path={playing ? PATHS.pause : PATHS.play}
          className={`h-5 w-5 ${playing ? '' : 'translate-x-[1px]'}`}
          fill="currentColor"
        />
      </button>

      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex h-8 items-center gap-[2px]" aria-hidden="true">
          {bars.map((height, index) => {
            const played = ((index + 1) / bars.length) * 100 <= pct;
            return (
              <span
                key={index}
                className={`min-w-[2px] flex-1 rounded-full ${played ? 'bg-white' : 'bg-white/30'}`}
                style={{ height: `${height}%` }}
              />
            );
          })}
        </div>
        <div className="flex items-center justify-between gap-2 text-[11px] leading-none text-white/80">
          <span dir="ltr" className="tabular-nums font-medium">{dur || '0:00'}</span>
          <span dir="rtl" className="truncate opacity-80">پیام صوتی</span>
          <span dir="ltr" className="tabular-nums opacity-70">{formatBytes(task.fileSize)}</span>
        </div>
      </div>
      </div>
    </div>
  );
}

function MediaPreview({ task }) {
  const isImage = task.kind === 'image';
  const paused = task.status === 'paused' || task.status === 'failed';

  if (isImage) {
    return (
      <div className="relative w-[240px] max-w-full overflow-hidden rounded-xl bg-black/20 sm:w-[280px]">
        {task.previewUrl ? (
          <img
            src={task.previewUrl}
            alt={task.fileName}
            draggable={false}
            className="block max-h-64 w-full object-cover"
          />
        ) : (
          <span className="block h-40 w-full animate-pulse bg-white/10" />
        )}
        <span
          dir="rtl"
          className="pointer-events-none absolute left-2 top-2 z-10 max-w-[62%] truncate rounded-full bg-black/65 px-2.5 py-1 text-[10px] font-medium text-white/90 ring-1 ring-white/15 backdrop-blur-sm"
        >
          {uploadedSizeLabel(task)}
        </span>
        <span className="pointer-events-none absolute inset-x-0 bottom-0 p-2">
          <LinearProgress progress={task.progress} paused={paused} />
        </span>
        <ProgressRing
          progress={task.progress}
          paused={paused}
          className="absolute right-2 top-2 z-10"
        />
      </div>
    );
  }

  return (
    <div
      className="relative w-[250px] max-w-full overflow-hidden rounded-xl bg-black/30 sm:w-[280px]"
      style={{ aspectRatio: String(task.aspect || 16 / 9) }}
    >
      {task.previewUrl ? (
        <img
          src={task.previewUrl}
          alt={task.fileName}
          draggable={false}
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : (
        <span className="absolute inset-0 grid place-items-center bg-[radial-gradient(70%_60%_at_24%_24%,rgba(99,102,241,0.32),transparent_62%),radial-gradient(60%_55%_at_82%_78%,rgba(217,70,239,0.2),transparent_60%),linear-gradient(145deg,#0c0d16,#1a1530)]">
          <span className="msg-skeleton-shimmer block h-full w-full opacity-40" />
        </span>
      )}
      <span className="pointer-events-none absolute inset-0 bg-black/20" aria-hidden="true" />
      <span className="pointer-events-none absolute inset-0 grid place-items-center">
        <span className="grid h-12 w-12 place-items-center rounded-full bg-black/50 text-white ring-1 ring-white/25 backdrop-blur-sm">
          <Icon path={PATHS.play} className="h-5 w-5 translate-x-[1px]" fill="currentColor" />
        </span>
      </span>
      <span
        dir="rtl"
        className="pointer-events-none absolute left-2 top-2 z-10 max-w-[58%] truncate rounded-full bg-black/65 px-2.5 py-1 text-[10px] font-medium text-white/90 ring-1 ring-white/15 backdrop-blur-sm"
      >
        {uploadedSizeLabel(task)}
      </span>
      <span className="pointer-events-none absolute bottom-2.5 start-2.5 z-10 inline-flex max-w-[65%] items-center gap-1.5 rounded-lg bg-black/55 px-2 py-1 text-[10px] font-medium text-white/90 backdrop-blur-sm">
        <Icon path={PATHS.video} className="h-3.5 w-3.5 shrink-0" />
        <span className="truncate" dir="auto">{task.fileName}</span>
      </span>
      <span className="pointer-events-none absolute inset-x-0 bottom-0 p-2">
        <LinearProgress progress={task.progress} paused={paused} />
      </span>
      <ProgressRing
        progress={task.progress}
        paused={paused}
        className="absolute right-2 top-2 z-10"
      />
    </div>
  );
}

function FilePreview({ task }) {
  return (
    <div className="w-[230px] max-w-full">
      <div className="mb-2 flex items-center justify-between gap-3">
        <span dir="rtl" className="truncate text-[11px] font-medium text-white/85">
          {uploadedSizeLabel(task)}
        </span>
        <ProgressRing
          progress={task.progress}
          paused={task.status === 'paused' || task.status === 'failed'}
        />
      </div>
      <div className="flex items-center gap-3 rounded-xl bg-black/15 p-1" dir="ltr">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/10 text-white/85">
          <Icon path={PATHS.file} className="h-5 w-5" fill="currentColor" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium text-white" dir="auto">{task.fileName}</span>
          <span className="mt-1 flex items-center gap-2">
            <LinearProgress progress={task.progress} paused={task.status === 'paused'} />
            <span dir="ltr" className="shrink-0 text-[10px] opacity-75">{formatBytes(task.fileSize)}</span>
          </span>
        </span>
      </div>
    </div>
  );
}

export default function UploadingMessage({ task }) {
  const online = useUploadStore((s) => s.online);
  const isPaused = task.status === 'paused';
  const isFailed = task.status === 'failed';
  const isFinalizing = task.status === 'finalizing';
  const time = new Date(task.createdAt).toLocaleTimeString('fa-IR', {
    hour: '2-digit',
    minute: '2-digit',
  });

  const canResume = (isPaused || (isFailed && task.retryable !== false));
  const statusText = isPaused
    ? (online && task.reason === 'offline'
      ? 'اتصال برقرار شد — برای ادامه دکمه را بزنید'
      : 'اتصال قطع شد')
    : isFailed
      ? (task.error || 'ارسال ناموفق بود')
      : isFinalizing
        ? 'در حال ارسال پیام…'
        : 'در حال ارسال…';

  return (
    <div className="message-row animate-message-appear" dir="ltr">
      <div className="flex justify-end mr-1">
        <div className="flex max-w-[85%] flex-col items-end sm:max-w-[75%]">
          <div className="relative max-w-full overflow-hidden rounded-2xl rounded-tr-sm bg-linear-to-br from-primary-600 to-primary-700 px-4 py-2.5 text-sm text-white shadow-lg">
            {task.kind === 'image' && <MediaPreview task={task} />}
            {task.kind === 'video' && <MediaPreview task={task} />}
            {task.kind === 'voice' && <VoicePreview task={task} />}
            {task.kind === 'file' && <FilePreview task={task} />}

            <div className="mt-2 flex items-center gap-2 select-none">
              <div className="flex min-w-0 flex-1 items-center gap-1.5 text-[11px]">
                {isPaused || isFailed ? (
                  <Icon
                    path={isPaused ? PATHS.wifiOff : PATHS.alert}
                    className={`h-4 w-4 shrink-0 ${isPaused ? 'text-amber-200' : 'text-red-200'}`}
                  />
                ) : (
                  <span className="h-3.5 w-3.5 shrink-0 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                )}
                <span className={`truncate ${isPaused ? 'text-amber-100' : isFailed ? 'text-red-100' : 'text-white/85'}`}>
                  {statusText}
                </span>
              </div>

              <time className="shrink-0 text-[10px] text-primary-100/80">{time}</time>
            </div>

            {(canResume || !isFinalizing) && (
              <div className="mt-2 flex items-center justify-end gap-2">
                {canResume && (
                  <button
                    type="button"
                    onClick={() => resumeUploadTask(task.id)}
                    disabled={isPaused && !online}
                    className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-white px-4 text-xs font-bold text-primary-700 shadow-sm transition-all hover:bg-white/90 active:scale-95 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
                  >
                    <Icon path={PATHS.retry} className="h-4 w-4" />
                    ادامه
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => cancelUploadTask(task.id)}
                  aria-label="لغو ارسال"
                  title="لغو ارسال"
                  className="grid h-11 w-11 place-items-center rounded-full text-white/75 transition-colors hover:bg-white/10 hover:text-white cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
                >
                  <Icon path={PATHS.close} className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
