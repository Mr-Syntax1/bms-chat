import { loadUiPrefs } from './uiPrefs';
import { playNotificationSound } from './notificationSound';

export function notifyIncomingMessage() {
  if (loadUiPrefs().sound) playNotificationSound();
}
