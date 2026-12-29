const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export const AVATAR_COLORS = [
  '#ef4444', '#f97316', '#eab308', '#22c55e', '#14b8a6',
  '#3b82f6', '#6366f1', '#a855f7', '#ec4899', '#64748b',
];

export const AVATAR_IMAGES = [
  '/avatars/red.webp',
  '/avatars/orange.webp',
  '/avatars/yellow.webp',
  '/avatars/green.webp',
  '/avatars/teal.webp',
  '/avatars/blue.webp',
  '/avatars/indigo.webp',
  '/avatars/purple.webp',
  '/avatars/pink.webp',
  '/avatars/slate.webp',
];

export function resolveAvatarSrc(url) {
  if (!url || typeof url !== 'string') return null;
  if (/^(?:https?:|data:|blob:)/i.test(url)) return url;
  if (url.startsWith('/upload/')) return `${API_URL}${url}`;
  return url;
}

export function getAvatarIndex(username) {
  if (!username) return 5;
  let hash = 0;
  for (let i = 0; i < username.length; i += 1) {
    hash = username.charCodeAt(i) + ((hash << 5) - hash);
  }
  return Math.abs(hash) % AVATAR_COLORS.length;
}

export function resolveAvatarDisplaySrc({ avatarUrl, avatarIndex, username }) {
  const custom = resolveAvatarSrc(avatarUrl);
  if (custom) return custom;
  let index = avatarIndex;
  if (index === undefined || index === null) index = getAvatarIndex(username);
  const safeIndex = index >= 0 && index < AVATAR_IMAGES.length ? index : 5;
  return AVATAR_IMAGES[safeIndex];
}
