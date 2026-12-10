// ---------------------------------------------------------------------------
// placementsApi.js — کلاینت چیدمان پایدار کمپ (فاز ۴)
//
//  • GET عمومی؛ PUT/DELETE با توکن (کوکی یا Bearer).
//  • همه‌ی خطاها بی‌صدا برمی‌گردند تا بازی آفلاین هم کار کند.
// ---------------------------------------------------------------------------
import { authHeader } from '../lib/authToken';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000';

function authHeaders() {
  // کوکی httpOnly مسیر اصلی است؛ روی iOS توکن Bearer به‌عنوان fallback اضافه می‌شود.
  return authHeader();
}

export async function fetchPlacements(roomName) {
  if (!roomName) return null;
  try {
    const res = await fetch(`${API_BASE}/api/placements/${encodeURIComponent(roomName)}`, {
      credentials: 'include',
    });
    if (!res.ok) return null;
    const data = await res.json();
    return Array.isArray(data?.items) ? data.items : [];
  } catch {
    return null;
  }
}

export async function savePlacements(roomName, items) {
  if (!roomName) return false;
  try {
    const res = await fetch(`${API_BASE}/api/placements/${encodeURIComponent(roomName)}`, {
      method: 'PUT',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: JSON.stringify({ items: Array.isArray(items) ? items : [] }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function resetPlacements(roomName) {
  if (!roomName) return false;
  try {
    const res = await fetch(`${API_BASE}/api/placements/${encodeURIComponent(roomName)}`, {
      method: 'DELETE',
      credentials: 'include',
      headers: authHeaders(),
    });
    return res.ok;
  } catch {
    return false;
  }
}
