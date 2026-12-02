const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000';

const CACHE_TTL = 5 * 60 * 1000;
const FETCH_TIMEOUT = 6000;

let cachedServers = [];
let cachedAt = 0;
let inflight = null;

function normalize(entries) {
  return (Array.isArray(entries) ? entries : []).filter(
    (entry) => entry && (typeof entry.urls === 'string' || Array.isArray(entry.urls)) && entry.urls.length,
  );
}

function serverKey(entry) {
  const urls = Array.isArray(entry.urls) ? entry.urls.join(',') : entry.urls;
  return `${urls}|${entry.username || ''}|${entry.credential || ''}`;
}

// فقط اعتبارنامه‌های TURN کش می‌شوند؛ STUN از فهرست محلی حفظ می‌شود
export function getCachedTurnIceServers() {
  if (cachedAt && Date.now() - cachedAt < CACHE_TTL) return cachedServers;
  return [];
}

// یک‌بار (یا پس از انقضا) اعتبارنامه‌ها را از بک‌اند می‌گیرد؛ خطا هرگز throw نمی‌شود
export function primeIceServers({ force = false } = {}) {
  if (!force && cachedAt && Date.now() - cachedAt < CACHE_TTL) {
    return Promise.resolve(cachedServers);
  }
  if (inflight) return inflight;

  inflight = (async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT);

    try {
      const response = await fetch(`${API_BASE}/api/turn-credentials`, {
        credentials: 'include',
        signal: controller.signal,
      });
      if (!response.ok) return cachedServers;

      const data = await response.json().catch(() => null);
      const servers = normalize(data?.iceServers).filter((entry) =>
        [].concat(entry.urls).some((url) => typeof url === 'string' && /^turns?:/i.test(url)),
      );

      cachedServers = servers;
      cachedAt = Date.now();
      return cachedServers;
    } catch (error) {
      if (import.meta.env.DEV) console.warn('[WebRTC] Failed to fetch TURN credentials:', error?.message);
      return cachedServers;
    } finally {
      clearTimeout(timer);
      inflight = null;
    }
  })();

  return inflight;
}

// فهرست پایه (STUN) را با TURN ها ادغام و موارد تکراری را حذف می‌کند
export function mergeTurnServers(base, turn) {
  const sources = [...(base || []), ...(turn ?? getCachedTurnIceServers())];
  const seen = new Set();
  const merged = [];
  for (const entry of sources) {
    if (!entry) continue;
    const key = serverKey(entry);
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push(entry);
  }
  return merged;
}
