import express from 'express';

export const turnCredentialsRouter = express.Router();

const STUN_ONLY = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] };
const CACHE_SAFETY_MARGIN = 60 * 1000;
const FETCH_TIMEOUT = 5000;
const DEFAULT_TTL = 600;

const ENDPOINTS = [
  'https://turn.fastrtc.org/credentials?ttl=600',
  'https://fastrtc-turn-service.hf.space/credentials?ttl=600',
];

let cachedCredentials = null;
let cacheExpiry = 0;

function normalize(data) {
  if (!data || !Array.isArray(data.iceServers) || data.iceServers.length === 0) return null;
  const ttl = Number(data.ttl) > 0 ? Number(data.ttl) : DEFAULT_TTL;
  return { iceServers: data.iceServers, ttl };
}

// ---------------------------------------------------------------------------
// GET /api/turn-credentials - اعتبارنامه‌ی TURN کلادفلر از طریق پروکسی Hugging Face
// توکن HF فقط سمت سرور خوانده می‌شود و هرگز به کلاینت برنمی‌گردد.
// ---------------------------------------------------------------------------
turnCredentialsRouter.get('/', async (req, res) => {
  if (cachedCredentials && Date.now() < cacheExpiry - CACHE_SAFETY_MARGIN) {
    return res.json(cachedCredentials);
  }

  const hfToken = process.env.HF_TOKEN;
  if (!hfToken) return res.json(STUN_ONLY);

  for (const url of ENDPOINTS) {
    try {
      const response = await fetch(url, {
        headers: { Authorization: `Bearer ${hfToken}` },
        signal: AbortSignal.timeout(FETCH_TIMEOUT),
      });
      if (!response.ok) continue;

      const data = normalize(await response.json());
      if (!data) continue;

      cachedCredentials = data;
      cacheExpiry = Date.now() + data.ttl * 1000;
      return res.json(data);
    } catch (error) {
      console.warn(`[TURN] Failed to fetch from ${url}:`, error.message);
    }
  }

  return res.json(STUN_ONLY);
});
