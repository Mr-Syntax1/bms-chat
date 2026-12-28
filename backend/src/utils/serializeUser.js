import { avatarFieldsForUser } from './avatarUrl.js';
import { DEFAULT_APPEARANCE, isValidGradientId, isValidPatternId } from '../config/appearance.js';

export function serializeUser(user, { self = false } = {}) {
  const settings = user?.settings || {};
  const base = {
    id: user._id.toString(),
    username: user.username,
    bio: user.bio || '',
    avatarIndex: user.avatarIndex ?? null,
    ...avatarFieldsForUser(user),
    createdAt: user.createdAt,
  };
  if (self) {
    base.settings = {
      onlineStatus: settings.onlineStatus ?? true,
      readReceipts: settings.readReceipts ?? true,
      backgroundGradient: isValidGradientId(settings.backgroundGradient)
        ? settings.backgroundGradient
        : DEFAULT_APPEARANCE.backgroundGradient,
      backgroundPattern: isValidPatternId(settings.backgroundPattern)
        ? settings.backgroundPattern
        : DEFAULT_APPEARANCE.backgroundPattern,
    };
  }
  return base;
}
