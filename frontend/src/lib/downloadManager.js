import { sileo } from 'sileo';
import { useDownloadStore } from '../stores/downloadStore';
import { resolveFileAccessUrl } from './fileAccess';
import {
  deletePartialDownload,
  getPartialDownload,
  saveCachedMedia,
  savePartialDownload,
} from './mediaCache';

// key -> { running, controller, canceled }
const runtime = new Map();

function getTask(key) {
  return useDownloadStore.getState().tasks[key];
}

function patchTask(key, patch) {
  useDownloadStore.getState().updateTask(key, patch);
}

function formatBytes(bytes) {
  const value = Math.max(0, Number(bytes) || 0);
  if (value >= 1024 * 1024 * 1024) return `${(value / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  if (value >= 1024 * 1024) return `${(value / (1024 * 1024)).toFixed(2)} MB`;
  if (value >= 1024) return `${(value / 1024).toFixed(1)} KB`;
  return `${Math.round(value)} B`;
}

export function saveBlobToDevice(blob, fileName = 'media') {
  if (typeof document === 'undefined' || !blob) return;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName || 'media';
  a.target = '_blank';
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => {
    try { URL.revokeObjectURL(url); } catch { /* ignore */ }
  }, 60_000);
}

function parseContentRangeTotal(header) {
  const match = /bytes\s+\d+-\d+\/(\d+|\*)/i.exec(header || '');
  if (match && match[1] !== '*') {
    const total = Number(match[1]);
    if (Number.isFinite(total) && total > 0) return total;
  }
  return 0;
}

async function streamResponseToState(response, state, onProgress) {
  const reader = response.body?.getReader?.();
  if (!reader) {
    const blob = await response.blob();
    if (blob?.size) {
      state.chunks.push(blob);
      state.received += blob.size;
      if (!state.total) state.total = state.received;
      onProgress?.();
    }
    return;
  }
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value || !value.byteLength) continue;
      const chunk = new Blob([value]);
      state.chunks.push(chunk);
      state.received += chunk.size;
      onProgress?.();
    }
  } finally {
    try { reader.releaseLock?.(); } catch { /* ignore */ }
  }
}

export async function startMediaDownload({
  key,
  url,
  originalUrl,
  fileName = 'media',
  fileType = '',
  fileSize = 0,
}) {
  if (!key) return;
  const existing = runtime.get(key);
  if (existing?.running) return;

  const knownSize = Math.max(0, Number(fileSize) || 0);
  const rt = { running: true, controller: null, canceled: false };
  runtime.set(key, rt);

  let persistChain = Promise.resolve();
  let lastPersistAt = 0;
  let state = null;

  const persistPartial = (force = false) => {
    if (!state || !state.chunks.length) return persistChain;
    const now = Date.now();
    if (!force && now - lastPersistAt < 1000) return persistChain;
    lastPersistAt = now;
    const snapshot = {
      chunks: state.chunks.slice(),
      receivedBytes: state.received,
      totalBytes: state.total,
      fileName,
      fileType,
    };
    persistChain = persistChain
      .then(() => savePartialDownload(key, snapshot))
      .catch(() => {});
    return persistChain;
  };

  const pauseFromState = async (reason) => {
    await persistPartial(true);
    const total = state?.total || knownSize || 0;
    const received = state?.received || 0;
    const pct = total > 0 ? Math.min(99.5, (received / total) * 100) : 0;
    patchTask(key, {
      status: 'paused',
      reason,
      error: reason === 'offline' ? 'اتصال قطع شد' : 'اتصال قطع شد — برای ادامه دوباره بزنید',
      loadedBytes: received,
      fileSize: total,
      progress: Number(pct.toFixed(1)),
      partial: received > 0,
    });
  };

  try {
    const partial = await getPartialDownload(key).catch(() => null);
    const partialChunks = Array.isArray(partial?.chunks)
      ? partial.chunks.filter((chunk) => chunk && chunk.size)
      : [];
    const initialReceived = partialChunks.reduce((sum, chunk) => sum + (Number(chunk.size) || 0), 0);
    state = {
      chunks: partialChunks,
      received: initialReceived,
      total: Math.max(0, Number(partial?.totalBytes) || 0) || knownSize,
      contentType: '',
    };

    const initialProgress = state.total > 0
      ? Math.min(99.5, (state.received / state.total) * 100)
      : 0;
    useDownloadStore.getState().setTask(key, {
      key,
      fileName,
      fileType,
      fileSize: state.total || knownSize,
      loadedBytes: state.received,
      progress: Number(initialProgress.toFixed(1)),
      status: 'downloading',
      error: null,
      reason: null,
      resumed: state.received > 0,
      startedAt: Date.now(),
    });

    const updateProgress = () => {
      const current = getTask(key);
      if (!current || current.status !== 'downloading') return;
      const total = state.total || knownSize || 0;
      const raw = total > 0 ? (state.received / total) * 100 : 0;
      const pct = Math.min(99.5, Math.max(current.progress || 0, raw));
      patchTask(key, {
        loadedBytes: Math.max(current.loadedBytes || 0, state.received),
        fileSize: total,
        progress: Number(pct.toFixed(1)),
      });
      persistPartial(false);
    };

    let target = url || '';
    if (!target && originalUrl) {
      target = await resolveFileAccessUrl(originalUrl);
    }
    if (!target) throw new Error('لینک دانلود در دسترس نیست');

    const fetchStream = async (streamUrl) => {
      if (rt.canceled) {
        const abortErr = new Error('aborted');
        abortErr.name = 'AbortError';
        throw abortErr;
      }
      const headers = {};
      if (state.received > 0) headers.Range = `bytes=${state.received}-`;
      const controller = new AbortController();
      rt.controller = controller;
      const response = await fetch(streamUrl, {
        method: 'GET',
        headers,
        signal: controller.signal,
      });

      if (!response.ok) {
        const err = new Error(`download failed (${response.status})`);
        err.status = response.status;
        throw err;
      }

      if (response.status === 206) {
        const total = parseContentRangeTotal(response.headers.get('content-range'));
        if (total > 0) state.total = total;
      } else {
        // سرور Range را نادیده گرفته یا درخواست از ابتدا بوده؛ از صفر شروع می‌کنیم
        if (state.received > 0) {
          state.chunks = [];
          state.received = 0;
          patchTask(key, { loadedBytes: 0, progress: 0 });
          void deletePartialDownload(key);
        }
        const len = Number(response.headers.get('content-length'));
        if (Number.isFinite(len) && len > 0) state.total = len;
      }

      const responseType = response.headers.get('content-type');
      if (responseType && !responseType.includes('octet-stream')) {
        state.contentType = responseType;
      }

      await streamResponseToState(response, state, updateProgress);
    };

    const alreadyComplete = state.received > 0 && state.total > 0 && state.received >= state.total;
    if (!alreadyComplete) {
      let refreshed = false;
      while (true) {
        try {
          await fetchStream(target);
          break;
        } catch (err) {
          if (err?.name === 'AbortError') throw err;
          if (!refreshed && originalUrl && [400, 401, 403].includes(err?.status)) {
            refreshed = true;
            target = await resolveFileAccessUrl(originalUrl, { force: true });
            if (!target) throw err;
            continue;
          }
          throw err;
        }
      }
    }

    if (!state.chunks.length) throw new Error('فایل دریافت نشد');
    if (rt.canceled) return;

    const desiredType = fileType || state.contentType || state.chunks[0]?.type || 'application/octet-stream';
    const finalBlob = new Blob(state.chunks, { type: desiredType });
    const cached = await saveCachedMedia(key, finalBlob, {
      name: fileName,
      type: desiredType,
      size: finalBlob.size,
    });

    await persistChain;
    await deletePartialDownload(key);
    if (rt.canceled) return;

    patchTask(key, {
      status: 'done',
      progress: 100,
      loadedBytes: finalBlob.size,
      fileSize: finalBlob.size || knownSize,
      cached,
      error: null,
      reason: null,
      resumed: false,
      partial: false,
    });

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('bms:media-cached', { detail: { key } }));
      window.dispatchEvent(new CustomEvent('bms:media-downloaded', { detail: { key } }));
    }

    saveBlobToDevice(finalBlob, fileName);
    sileo.success({
      title: 'دانلود کامل شد',
      description: `${fileName} • ${formatBytes(finalBlob.size)}`,
      duration: 1800,
    });
  } catch (err) {
    if (err?.name === 'AbortError' || err?.aborted) {
      if (rt.canceled) {
        if (useDownloadStore.getState().tasks[key]) {
          useDownloadStore.getState().removeTask(key);
        }
        return;
      }
      await pauseFromState(
        typeof navigator !== 'undefined' && navigator.onLine === false ? 'offline' : 'network'
      );
      sileo.error({
        title: 'دانلود متوقف شد',
        description: 'برای ادامه روی دکمه ادامه بزنید',
        duration: 2200,
      });
      return;
    }

    if (err?.status >= 400 && err?.status < 500 && ![408, 409, 429].includes(err.status)) {
      await persistPartial(true);
      const total = state?.total || knownSize || 0;
      const received = state?.received || 0;
      const pct = total > 0 ? Math.min(99.5, (received / total) * 100) : 0;
      patchTask(key, {
        status: 'error',
        reason: 'error',
        error: err?.message || 'دانلود ناموفق بود',
        loadedBytes: received,
        fileSize: total,
        progress: Number(pct.toFixed(1)),
      });
      sileo.error({
        title: 'دانلود ناموفق بود',
        description: err?.message || 'لطفاً دوباره تلاش کنید',
        duration: 2200,
      });
      return;
    }

    const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
    await pauseFromState(offline ? 'offline' : 'network');
    sileo.error({
      title: 'دانلود متوقف شد',
      description: offline ? 'اتصال اینترنت قطع شد — برای ادامه دوباره بزنید' : 'برای ادامه دوباره روی دکمه بزنید',
      duration: 2200,
    });
  } finally {
    rt.running = false;
    rt.controller = null;
    if (runtime.get(key) === rt) runtime.delete(key);
  }
}

export function cancelMediaDownload(key) {
  if (!key) return;
  const rt = runtime.get(key);
  if (rt) {
    rt.canceled = true;
    try { rt.controller?.abort(); } catch { /* ignore */ }
    runtime.delete(key);
  }
  useDownloadStore.getState().removeTask(key);
  deletePartialDownload(key).catch(() => {});
}
