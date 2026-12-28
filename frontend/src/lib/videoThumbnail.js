const DEFAULT_TIMEOUT_MS = 8000;
const SEEK_TIMEOUT_MS = 1600;
const BLACK_FRAME_TIMES = [0.001, 0.5, 1.5];

function waitForVideo(video, events, timeoutMs, timeoutMessage) {
  return new Promise((resolve, reject) => {
    let settled = false;
    const cleanup = () => {
      events.forEach((evt) => video.removeEventListener(evt, onOk));
      video.removeEventListener('error', onError);
      clearTimeout(timer);
    };
    const onOk = () => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve();
    };
    const onError = () => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(new Error('خواندن ویدیو ممکن نبود.'));
    };
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(new Error(timeoutMessage || 'زمان خواندن ویدیو به پایان رسید.'));
    }, timeoutMs);
    events.forEach((evt) => video.addEventListener(evt, onOk));
    video.addEventListener('error', onError);
  });
}

function seekVideo(video, time) {
  return new Promise((resolve) => {
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      video.removeEventListener('seeked', done);
      clearTimeout(timer);
      resolve();
    };
    const timer = setTimeout(done, SEEK_TIMEOUT_MS);
    video.addEventListener('seeked', done);
    try {
      video.currentTime = time;
    } catch {
      done();
    }
  });
}

function isNearlyBlack(sourceCanvas) {
  try {
    const sample = document.createElement('canvas');
    sample.width = 24;
    sample.height = 24;
    const ctx = sample.getContext('2d', { willReadFrequently: true });
    if (!ctx) return false;
    ctx.drawImage(sourceCanvas, 0, 0, 24, 24);
    const { data } = ctx.getImageData(0, 0, 24, 24);
    let sum = 0;
    let max = 0;
    const pixels = data.length / 4;
    for (let i = 0; i < data.length; i += 4) {
      const luma = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
      sum += luma;
      if (luma > max) max = luma;
    }
    const avg = sum / Math.max(1, pixels);
    return max < 14 || avg < 4;
  } catch {
    return false;
  }
}

function drawFrame(video, canvas, maxWidth, maxHeight) {
  const videoWidth = video.videoWidth || 0;
  const videoHeight = video.videoHeight || 0;
  if (!videoWidth || !videoHeight) return null;
  const scale = Math.min(1, maxWidth / videoWidth, maxHeight / videoHeight);
  const outW = Math.max(1, Math.round(videoWidth * scale));
  const outH = Math.max(1, Math.round(videoHeight * scale));
  if (canvas.width !== outW) canvas.width = outW;
  if (canvas.height !== outH) canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#0b0b10';
  ctx.fillRect(0, 0, outW, outH);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(video, 0, 0, outW, outH);
  return { width: outW, height: outH };
}

function canvasToBlob(canvas, type, quality) {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

async function captureFirstUsableFrame(video, { maxWidth, maxHeight, quality, timeoutMs }) {
  if (video.readyState < 2) {
    await waitForVideo(video, ['loadeddata', 'canplay'], timeoutMs, 'آماده‌سازی ویدیو طول کشید.');
  }

  const duration = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : null;
  const canvas = document.createElement('canvas');
  let lastGeometry = null;
  let lastUsedTime = 0;

  const times = BLACK_FRAME_TIMES.filter((t) => t === 0.001 || (duration && t < duration - 0.05));

  for (let i = 0; i < times.length; i += 1) {
    const time = times[i];
    if (i > 0) await seekVideo(video, time);
    const geometry = drawFrame(video, canvas, maxWidth, maxHeight);
    if (!geometry) continue;
    lastGeometry = geometry;
    lastUsedTime = time;
    if (!isNearlyBlack(canvas)) break;
  }

  if (!lastGeometry) throw new Error('فریم قابل استفاده‌ای در ویدیو پیدا نشد.');

  let blob = await canvasToBlob(canvas, 'image/jpeg', quality);
  if (!blob) blob = await canvasToBlob(canvas, 'image/webp', quality);
  if (!blob) throw new Error('ساخت تصویر بندانگشتی ناموفق بود.');

  return {
    blob,
    width: lastGeometry.width,
    height: lastGeometry.height,
    videoWidth: video.videoWidth || lastGeometry.width,
    videoHeight: video.videoHeight || lastGeometry.height,
    duration,
    time: lastUsedTime,
  };
}

/**
 * Extracts the first usable frame from a local video File/Blob (no network).
 * Returns { blob, width, height, videoWidth, videoHeight, duration }.
 */
export async function extractVideoThumbnailFromFile(file, {
  maxWidth = 480,
  maxHeight = 480,
  quality = 0.78,
  timeoutMs = DEFAULT_TIMEOUT_MS,
} = {}) {
  if (!file || typeof document === 'undefined') return null;
  const objectUrl = URL.createObjectURL(file);
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';
  const ready = waitForVideo(video, ['loadeddata', 'canplay'], timeoutMs, 'زمان استخراج تصویر ویدیو به پایان رسید.');
  video.src = objectUrl;
  video.load();

  try {
    await ready;
    return await captureFirstUsableFrame(video, { maxWidth, maxHeight, quality, timeoutMs });
  } finally {
    video.pause();
    video.removeAttribute('src');
    video.load();
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Best-effort first-frame extraction from an already hosted video URL (used for
 * older messages that were sent before poster thumbnails existed). Requires CORS
 * access on storage; returns null when the browser cannot read the frame.
 */
export async function extractVideoThumbnailFromUrl(url, {
  maxWidth = 480,
  maxHeight = 480,
  quality = 0.78,
  timeoutMs = DEFAULT_TIMEOUT_MS,
} = {}) {
  if (!url || typeof document === 'undefined') return null;
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.preload = 'metadata';
  video.crossOrigin = 'anonymous';
  const ready = waitForVideo(video, ['loadeddata', 'canplay'], timeoutMs, 'زمان استخراج تصویر ویدیو به پایان رسید.');
  video.src = url;
  video.load();

  try {
    await ready;
    return await captureFirstUsableFrame(video, { maxWidth, maxHeight, quality, timeoutMs });
  } catch {
    return null;
  } finally {
    video.pause();
    video.removeAttribute('src');
    video.load();
  }
}

export function formatVideoDuration(seconds) {
  const total = Math.floor(Number(seconds) || 0);
  if (!Number.isFinite(total) || total < 0) return '';
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}
