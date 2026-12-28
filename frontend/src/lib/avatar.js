const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export function resolveAvatarSrc(url) {
  if (!url || typeof url !== 'string') return null;
  if (/^(?:https?:|data:|blob:)/i.test(url)) return url;
  if (url.startsWith('/upload/')) return `${API_URL}${url}`;
  return url;
}
