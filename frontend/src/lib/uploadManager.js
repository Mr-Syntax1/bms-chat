import { useUploadStore } from '../stores/uploadStore';
import { authHeader } from './authToken';
import { extractVideoThumbnailFromFile } from './videoThumbnail';
import { handleSessionExpired } from './session';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

// taskId -> { running, xhr, controller, resumeRequested, abortReason }
const runtime = new Map();

function getTask(id) {
  return useUploadStore.getState().tasks[id];
}

function patchTask(id, patch) {
  useUploadStore.getState().updateTask(id, patch);
}

function getRuntime(id) {
  let rt = runtime.get(id);
  if (!rt) {
    rt = {
      running: false,
      xhr: null,
      controller: null,
      resumeRequested: false,
      abortReason: null,
    };
    runtime.set(id, rt);
  }
  return rt;
}

function isBlobUrl(url) {
  return typeof url === 'string' && url.startsWith('blob:');
}

function scheduleRevoke(url) {
  if (!isBlobUrl(url)) return;
  setTimeout(() => {
    try { URL.revokeObjectURL(url); } catch { /* ignore */ }
  }, 1200);
}

function detectKind(mime, name) {
  const type = String(mime || '').toLowerCase();
  const lower = String(name || '').toLowerCase();
  if (type.startsWith('image/')) return 'image';
  if (type.startsWith('video/')) return 'video';
  if (type.startsWith('audio/')) return 'voice';
  if (/\.(mp4|webm|mov|m4v|ogv)$/.test(lower)) return 'video';
  if (/\.(png|jpe?g|webp|gif|avif|bmp|heic)$/.test(lower)) return 'image';
  if (/\.(mp3|wav|ogg|m4a|aac|opus|flac)$/.test(lower)) return 'voice';
  return 'file';
}

function isNetworkFailure(err) {
  if (!err) return false;
  if (err.network) return true;
  if (err.name === 'TypeError' || err instanceof TypeError) return true;
  return /failed to fetch|networkerror|load failed|network request failed/i.test(String(err.message || ''));
}

async function apiJson(path, { method = 'POST', body, signal } = {}) {
  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', ...authHeader() },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    const netErr = new Error('network');
    netErr.network = true;
    throw netErr;
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data?.success === false) {
    const err = new Error(data?.error || 'خطا در ارتباط با سرور');
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

function uploadBlobXhr({ url, blob, headers, onProgress, rt }) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    rt.xhr = xhr;
    xhr.open('PUT', url, true);
    if (headers && typeof headers === 'object') {
      for (const [key, value] of Object.entries(headers)) {
        if (value == null) continue;
        try { xhr.setRequestHeader(key, String(value)); } catch { /* ignore */ }
      }
    }
    if (xhr.upload) {
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) onProgress?.(event.loaded);
      };
    }
    xhr.onload = () => {
      if (rt.xhr === xhr) rt.xhr = null;
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(xhr);
      } else {
        const err = new Error('upload failed');
        err.status = xhr.status;
        reject(err);
      }
    };
    xhr.onerror = () => {
      if (rt.xhr === xhr) rt.xhr = null;
      const err = new Error('network');
      err.network = true;
      reject(err);
    };
    xhr.ontimeout = () => {
      if (rt.xhr === xhr) rt.xhr = null;
      const err = new Error('network');
      err.network = true;
      reject(err);
    };
    xhr.onabort = () => {
      if (rt.xhr === xhr) rt.xhr = null;
      const err = new Error('aborted');
      err.name = 'AbortError';
      err.aborted = true;
      reject(err);
    };
    try {
      xhr.send(blob);
    } catch (err) {
      if (rt.xhr === xhr) rt.xhr = null;
      reject(err);
    }
  });
}

async function prepareVideoTask(id) {
  const task = getTask(id);
  if (!task?.file) return;
  try {
    const result = await extractVideoThumbnailFromFile(task.file);
    if (!result?.blob || !getTask(id)) return;
    const previewUrl = URL.createObjectURL(result.blob);
    const current = getTask(id);
    if (!current) {
      scheduleRevoke(previewUrl);
      return;
    }
    const ratio = result.videoWidth && result.videoHeight
      ? result.videoWidth / result.videoHeight
      : null;
    patchTask(id, {
      previewUrl,
      posterBlob: result.blob,
      videoDuration: result.duration ?? current.videoDuration,
      duration: result.duration ?? current.duration,
      aspect: ratio ? Math.min(16 / 9, Math.max(9 / 16, ratio)) : current.aspect,
    });
  } catch {
    /* fallback preview stays visible */
  }
}

function probeAudioDuration(id, url) {
  try {
    const audio = new Audio();
    let finished = false;
    const finish = (duration) => {
      if (finished) return;
      finished = true;
      try {
        audio.removeAttribute('src');
        audio.load();
      } catch { /* ignore */ }
      if (Number.isFinite(duration) && duration > 0 && getTask(id)) {
        patchTask(id, { duration });
      }
    };
    audio.preload = 'metadata';
    audio.addEventListener('loadedmetadata', () => finish(audio.duration));
    audio.addEventListener('error', () => finish(0));
    audio.src = url;
    setTimeout(() => finish(0), 3000);
  } catch {
    /* ignore */
  }
}

export function enqueueUploadTask({
  room,
  file,
  fileName,
  fileType,
  fileSize,
  kind,
  text,
  durationHint,
}) {
  if (!room || !file) return null;
  const id = `pending-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const mime = String(fileType || file.type || 'application/octet-stream')
    .split(';')[0]
    .trim()
    .toLowerCase() || 'application/octet-stream';
  const name = fileName || file.name || 'file';
  const size = Number(fileSize) || file.size;
  const resolvedKind = kind || detectKind(mime, name);

  const task = {
    id,
    room,
    file,
    fileName: name,
    fileType: mime,
    fileSize: size,
    kind: resolvedKind,
    text: text ?? name,
    status: 'uploading',
    stage: 'upload',
    progress: 0,
    resumeFloor: 0,
    previewUrl: null,
    posterBlob: null,
    videoDuration: durationHint || null,
    duration: durationHint || 0,
    aspect: null,
    createdAt: Date.now(),
    key: null,
    uploadId: null,
    mode: null,
    partSize: null,
    totalParts: null,
    completedParts: 0,
    uploadedBytes: 0,
    uploadUrl: null,
    headers: null,
    publicUrl: null,
    thumbnailUrl: null,
    error: null,
    reason: null,
    retryable: true,
  };

  if (resolvedKind === 'image' || resolvedKind === 'voice') {
    try { task.previewUrl = URL.createObjectURL(file); } catch { /* ignore */ }
  }

  useUploadStore.getState().setOnline(
    typeof navigator === 'undefined' ? true : navigator.onLine !== false
  );
  useUploadStore.getState().addTask(task);

  if (resolvedKind === 'video') prepareVideoTask(id);
  if (resolvedKind === 'voice' && !durationHint && task.previewUrl) {
    probeAudioDuration(id, task.previewUrl);
  }

  void runUpload(id);
  return id;
}

const MULTIPART_MIN_BYTES = 10 * 1024 * 1024;

async function createUploadSession(id) {
  const task = getTask(id);
  if (!task) return;

  const rt = getRuntime(id);
  const baseBody = {
    roomId: task.room,
    roomName: task.room,
    fileName: task.fileName,
    fileType: task.fileType,
    fileSize: task.fileSize,
  };
  const wantsMultipart = task.fileSize >= MULTIPART_MIN_BYTES;

  let data;
  try {
    // Small files use a simple presigned PUT. Large files request a resumable
    // multipart session; older deployments ignore the flag and return a
    // single-PUT presign, and backends/providers that cannot create a
    // multipart session return 501/502 (or a proxy error), so retry as a
    // normal single-PUT presign before failing the upload.
    data = await apiJson('/upload/presign', {
      signal: rt.controller?.signal,
      body: wantsMultipart ? { ...baseBody, multipart: true } : baseBody,
    });
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    const canFallbackToSingle = wantsMultipart && (
      err?.status === 501
      || err?.status === 502
      || err?.network === true
    );
    if (!canFallbackToSingle) throw err;
    data = await apiJson('/upload/presign', {
      signal: rt.controller?.signal,
      body: baseBody,
    });
  }

  if (data?.uploadId && data?.partSize && data?.totalParts) {
    patchTask(id, {
      mode: 'multipart',
      key: data.key,
      uploadId: data.uploadId,
      partSize: data.partSize,
      totalParts: data.totalParts,
      publicUrl: data.publicUrl || null,
    });
    return;
  }

  if (data?.uploadUrl && data?.key) {
    patchTask(id, {
      mode: 'single',
      key: data.key,
      uploadUrl: data.uploadUrl,
      headers: data.headers || { 'Content-Type': task.fileType },
      publicUrl: data.publicUrl || null,
    });
    return;
  }

  throw new Error('لینک آپلود دریافت نشد.');
}

async function uploadMultipartParts(id) {
  let task = getTask(id);
  if (!task) return;
  const totalParts = task.totalParts;
  if (!totalParts || !task.partSize) throw new Error('برنامه‌ی آپلود نامعتبر است.');

  let completed = task.completedParts || 0;
  const rt = getRuntime(id);

  while (completed < totalParts) {
    task = getTask(id);
    if (!task || task.status !== 'uploading') return;

    const partNumber = completed + 1;
    const start = completed * task.partSize;
    const end = Math.min(task.fileSize, start + task.partSize);
    const blob = task.file.slice(start, end);

    const partData = await apiJson('/upload/multipart/part-url', {
      signal: rt.controller?.signal,
      body: { key: task.key, partNumber },
    });

    task = getTask(id);
    if (!task || task.status !== 'uploading') return;

    await uploadBlobXhr({
      url: partData.url,
      blob,
      headers: partData.headers || { 'Content-Type': task.fileType || 'application/octet-stream' },
      rt,
      onProgress: (loaded) => {
        const current = getTask(id);
        if (!current || current.status !== 'uploading') return;
        const loadedInPart = Math.min(loaded, blob.size);
        const raw = ((completed * current.partSize + loadedInPart) / current.fileSize) * 100;
        const pct = Math.min(99.5, Math.max(current.progress || 0, current.resumeFloor || 0, raw));
        patchTask(id, {
          progress: Number(pct.toFixed(1)),
          uploadedBytes: completed * current.partSize + loadedInPart,
        });
      },
    });

    completed += 1;
    const current = getTask(id);
    if (!current) return;
    if (current.status !== 'uploading') {
      patchTask(id, { completedParts: completed });
      return;
    }
    const doneBytes = Math.min(current.fileSize, completed * current.partSize);
    const pct = Math.min(99.5, Math.max(
      current.progress || 0,
      current.resumeFloor || 0,
      (doneBytes / current.fileSize) * 100
    ));
    patchTask(id, {
      completedParts: completed,
      uploadedBytes: doneBytes,
      progress: Number(pct.toFixed(1)),
    });
  }
}

async function uploadSingle(id) {
  const task = getTask(id);
  if (!task) return;
  const rt = getRuntime(id);
  await uploadBlobXhr({
    url: task.uploadUrl,
    blob: task.file,
    headers: task.headers || { 'Content-Type': task.fileType },
    rt,
    onProgress: (loaded) => {
      const current = getTask(id);
      if (!current || current.status !== 'uploading') return;
      const raw = (loaded / current.fileSize) * 100;
      const pct = Math.min(99.5, Math.max(current.progress || 0, current.resumeFloor || 0, raw));
      patchTask(id, {
        progress: Number(pct.toFixed(1)),
        uploadedBytes: loaded,
      });
    },
  });

  const after = getTask(id);
  if (!after || after.status !== 'uploading') return;
  try {
    await apiJson('/upload/complete', {
      signal: rt.controller?.signal,
      body: { key: task.key },
    });
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    /* best effort; message send accepts the pending upload record */
  }
  const latest = getTask(id);
  if (!latest || latest.status !== 'uploading') return;
  patchTask(id, { progress: 99.8 });
}

async function completeMultipartUpload(id) {
  const task = getTask(id);
  if (!task) return;
  const rt = getRuntime(id);
  const data = await apiJson('/upload/multipart/complete', {
    signal: rt.controller?.signal,
    body: { key: task.key },
  });
  patchTask(id, {
    publicUrl: data.publicUrl || task.publicUrl,
    progress: 99.8,
  });
}

async function uploadPosterIfNeeded(id) {
  const task = getTask(id);
  if (!task?.posterBlob || task.thumbnailUrl) return;
  const rt = getRuntime(id);
  try {
    const presign = await apiJson('/upload/presign', {
      signal: rt.controller?.signal,
      body: {
        roomId: task.room,
        roomName: task.room,
        fileName: `poster-${Date.now()}.jpg`,
        fileType: task.posterBlob.type || 'image/jpeg',
        fileSize: task.posterBlob.size,
      },
    });
    const res = await fetch(presign.uploadUrl, {
      method: 'PUT',
      body: task.posterBlob,
      headers: presign.headers || { 'Content-Type': task.posterBlob.type || 'image/jpeg' },
      signal: rt.controller?.signal,
    });
    if (!res.ok) return;
    try {
      await apiJson('/upload/complete', {
        signal: rt.controller?.signal,
        body: { key: presign.key },
      });
    } catch (err) {
      if (err?.name === 'AbortError') throw err;
      /* best effort */
    }
    if (presign.publicUrl && getTask(id)?.status === 'finalizing') {
      patchTask(id, { thumbnailUrl: presign.publicUrl });
    }
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    /* poster is optional; message still sends */
  }
}

async function sendMessageForTask(id) {
  const task = getTask(id);
  if (!task) return;
  if (!task.publicUrl) throw new Error('فایل هنوز آپلود نشده است.');

  const rt = getRuntime(id);
  const controller = rt.controller || new AbortController();
  rt.controller = controller;

  const payload = {
    room: task.room,
    type: 'file',
    fileUrl: task.publicUrl,
    fileName: task.fileName,
    fileType: task.fileType,
    fileSize: task.fileSize,
    text: task.text || task.fileName,
    ...(task.thumbnailUrl ? { thumbnailUrl: task.thumbnailUrl } : {}),
    ...(task.videoDuration ? { videoDuration: task.videoDuration } : {}),
  };

  let res;
  try {
    res = await fetch(`${API_URL}/api/messages/send`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', ...authHeader() },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    const netErr = new Error('network');
    netErr.network = true;
    throw netErr;
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok || data?.success === false || !data?.message) {
    if (res.status === 401) handleSessionExpired('upload-401');
    const err = new Error(data?.error || 'ارسال پیام ناموفق بود');
    err.status = res.status;
    throw err;
  }

  const current = getTask(id);
  if (!current) return;
  const previewUrl = current.previewUrl;
  if (rt.controller === controller) rt.controller = null;
  if (isBlobUrl(previewUrl)) scheduleRevoke(previewUrl);
  useUploadStore.getState().removeTask(id);
  runtime.delete(id);

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('bms:message-sent', {
      detail: { room: payload.room, message: data.message },
    }));
  }
}

function pauseTask(id, reason, errorMessage) {
  const task = getTask(id);
  if (!task) return;
  const progress = Math.max(task.progress || 0, task.resumeFloor || 0);
  patchTask(id, {
    status: 'paused',
    reason,
    error: errorMessage || null,
    progress,
    resumeFloor: progress,
  });
}

async function runUpload(id) {
  const rt = getRuntime(id);
  if (rt.running) {
    rt.resumeRequested = true;
    return;
  }
  rt.running = true;
  try {
    let task = getTask(id);
    if (!task) return;

    if (!rt.controller || rt.controller.signal.aborted) {
      rt.controller = new AbortController();
    }

    if (task.stage === 'send') {
      patchTask(id, { status: 'finalizing', reason: null, error: null });
      await uploadPosterIfNeeded(id);
      task = getTask(id);
      if (!task || task.status === 'paused' || task.status === 'failed') return;
      patchTask(id, { status: 'finalizing' });
      await sendMessageForTask(id);
      return;
    }

    patchTask(id, { status: 'uploading', reason: null, error: null });
    task = getTask(id);
    if (!task) return;

    if (!task.mode) {
      await createUploadSession(id);
      task = getTask(id);
      if (!task || task.status !== 'uploading') return;
    }

    if (task.mode === 'multipart') {
      await uploadMultipartParts(id);
      task = getTask(id);
      if (!task || task.status !== 'uploading') return;
      await completeMultipartUpload(id);
    } else {
      await uploadSingle(id);
    }

    task = getTask(id);
    if (!task || task.status !== 'uploading') return;
    patchTask(id, {
      stage: 'send',
      status: 'finalizing',
      progress: 100,
      resumeFloor: 100,
      uploadedBytes: task.fileSize,
    });

    await uploadPosterIfNeeded(id);
    task = getTask(id);
    if (!task || task.status === 'paused' || task.status === 'failed') return;
    patchTask(id, { status: 'finalizing' });
    await sendMessageForTask(id);
  } catch (err) {
    const task = getTask(id);
    if (!task) return;
    if (err?.name === 'AbortError' || err?.aborted) {
      if (task.status === 'uploading' || task.status === 'finalizing') {
        const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
        pauseTask(id, offline ? 'offline' : 'network', 'اتصال قطع شد');
      }
      return;
    }
    if (err?.status === 401) {
      handleSessionExpired('upload-401');
      return;
    }
    if (isNetworkFailure(err)) {
      const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
      pauseTask(id, offline ? 'offline' : 'network', 'اتصال قطع شد');
      return;
    }
    const retryable = !(err?.status >= 400 && err?.status < 500 && ![408, 409, 429].includes(err?.status));
    patchTask(id, {
      status: 'failed',
      reason: 'error',
      error: err?.message || 'ارسال ناموفق بود',
      retryable,
    });
  } finally {
    rt.running = false;
    rt.xhr = null;
    rt.controller = null;
    const current = getTask(id);
    if (
      current
      && rt.resumeRequested
      && (current.status === 'uploading' || current.status === 'finalizing')
    ) {
      rt.resumeRequested = false;
      queueMicrotask(() => runUpload(id));
    } else {
      rt.resumeRequested = false;
    }
  }
}

function pauseAllUploads(reason = 'offline') {
  const tasks = useUploadStore.getState().tasks;
  for (const task of Object.values(tasks)) {
    if (task.status === 'uploading' || task.status === 'finalizing') {
      pauseTask(task.id, reason, 'اتصال قطع شد');
      const rt = runtime.get(task.id);
      if (rt) {
        rt.abortReason = reason;
        try { rt.xhr?.abort(); } catch { /* ignore */ }
        try { rt.controller?.abort(); } catch { /* ignore */ }
      }
    }
  }
}

export function resumeUploadTask(id) {
  const task = getTask(id);
  if (!task) return;
  if (task.status !== 'paused' && task.status !== 'failed') return;
  if (task.status === 'failed' && task.retryable === false) return;

  const online = typeof navigator === 'undefined' ? true : navigator.onLine !== false;
  useUploadStore.getState().setOnline(online);
  if (!online) {
    patchTask(id, { status: 'paused', reason: 'offline', error: 'اتصال قطع شد' });
    return;
  }

  const patch = {
    status: task.stage === 'send' ? 'finalizing' : 'uploading',
    reason: null,
    error: null,
  };
  if (task.mode === 'single') {
    patch.mode = null;
    patch.key = null;
    patch.uploadUrl = null;
    patch.headers = null;
    patch.publicUrl = null;
  }
  patchTask(id, patch);
  const rt = getRuntime(id);
  if (rt.running) rt.resumeRequested = true;
  else void runUpload(id);
}

export function cancelUploadTask(id) {
  const task = getTask(id);
  if (!task) return;
  const rt = runtime.get(id);
  if (rt) {
    rt.abortReason = 'cancel';
    try { rt.xhr?.abort(); } catch { /* ignore */ }
    try { rt.controller?.abort(); } catch { /* ignore */ }
    runtime.delete(id);
  }
  if (task.key) {
    fetch(`${API_URL}/upload/abort`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', ...authHeader() },
      body: JSON.stringify({ key: task.key }),
    }).catch(() => {});
  }
  scheduleRevoke(task.previewUrl);
  useUploadStore.getState().removeTask(id);
}

export function cancelAllUploads() {
  const tasks = Object.values(useUploadStore.getState().tasks);
  for (const task of tasks) {
    const rt = runtime.get(task.id);
    if (rt) {
      rt.abortReason = 'logout';
      try { rt.xhr?.abort(); } catch { /* ignore */ }
      try { rt.controller?.abort(); } catch { /* ignore */ }
    }
    if (task.key) {
      fetch(`${API_URL}/upload/abort`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', ...authHeader() },
        body: JSON.stringify({ key: task.key }),
      }).catch(() => {});
    }
    scheduleRevoke(task.previewUrl);
  }
  runtime.clear();
  useUploadStore.getState().clearTasks();
}

if (typeof window !== 'undefined' && !window.__bmsUploadListeners) {
  window.__bmsUploadListeners = true;
  useUploadStore.getState().setOnline(navigator.onLine !== false);
  window.addEventListener('offline', () => {
    useUploadStore.getState().setOnline(false);
    pauseAllUploads('offline');
  });
  window.addEventListener('online', () => {
    useUploadStore.getState().setOnline(true);
  });
}
