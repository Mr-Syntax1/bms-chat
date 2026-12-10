// همان ترتیب تصاویر آواتار در فرانت‌اند (frontend/src/components/Avatar.jsx).
// فرانت با avatarIndex کار می‌کند و آواتار پیش‌فرض (index 5) آبی است.
const AVATAR_FILES = [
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

const DEFAULT_INDEX = 5;

// همان الگوریتم هش نام کاربری در Avatar.jsx تا آواتار پیش‌فرض دقیقاً یکی باشد.
export function avatarIndexForUsername(username) {
  if (!username) return DEFAULT_INDEX;
  let hash = 0;
  for (let i = 0; i < username.length; i += 1) {
    hash = username.charCodeAt(i) + ((hash << 5) - hash);
  }
  return Math.abs(hash) % AVATAR_FILES.length;
}

export function resolveAvatarIndex(avatarIndex, username) {
  const index = Number(avatarIndex);
  if (Number.isInteger(index) && index >= 0 && index < AVATAR_FILES.length) {
    return index;
  }
  return avatarIndexForUsername(username);
}

export function avatarUrlForIndex(avatarIndex) {
  const index = Number(avatarIndex);
  if (Number.isInteger(index) && index >= 0 && index < AVATAR_FILES.length) {
    return AVATAR_FILES[index];
  }
  return AVATAR_FILES[DEFAULT_INDEX];
}

export { AVATAR_FILES, DEFAULT_INDEX };
