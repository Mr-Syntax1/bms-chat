import { authHeader } from './authToken';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
const REFRESH_MARGIN_MS = 30 * 1000;

const cache = new Map();
const inflight = new Map();

function isFresh(entry) {
  if (!entry?.url) return false;
  if (!entry.expiresAt) return true;
  return entry.expiresAt - Date.now() > REFRESH_MARGIN_MS;
}

export async function resolveFileAccessUrl(fileUrl, { force = false } = {}) {
  if (!fileUrl || typeof fileUrl !== 'string') return fileUrl;
  if (!/^https?:\/\//i.test(fileUrl)) return fileUrl;

  const cached = cache.get(fileUrl);
  if (!force && isFresh(cached)) return cached.url;
  if (inflight.has(fileUrl)) return inflight.get(fileUrl);

  const request = (async () => {
    const res = await fetch(`${API_URL}/upload/download-url`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', ...authHeader() },
      body: JSON.stringify({ fileUrl }),
    });
    if (!res.ok) throw new Error('Failed to sign file URL');
    const data = await res.json();
    if (!data?.url) throw new Error('Missing signed URL');

    const expiresAt = Number.isFinite(data.expiresIn)
      ? Date.now() + Number(data.expiresIn) * 1000
      : (data.expiresAt ? Date.parse(data.expiresAt) : null);
    cache.set(fileUrl, { url: data.url, expiresAt });
    return data.url;
  })();

  inflight.set(fileUrl, request);
  try {
    return await request;
  } finally {
    inflight.delete(fileUrl);
  }
}

export function clearFileAccessCache(fileUrl) {
  if (fileUrl) cache.delete(fileUrl);
  else cache.clear();
}
