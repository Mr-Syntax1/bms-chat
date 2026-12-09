import { loadUiPrefs } from './uiPrefs';

let audioInstance = null;

export function playNotificationSound() {
  let soundEnabled = loadUiPrefs().sound !== false;
  try {
    soundEnabled = localStorage.getItem('notificationSound') !== 'false' && soundEnabled;
  } catch {
    return;
  }
  if (!soundEnabled) return;

  try {
    if (!audioInstance) {
      audioInstance = new Audio('/sounds/phone/NOTIF.mp3');
      audioInstance.preload = 'auto';
    }

    audioInstance.currentTime = 0;
    audioInstance.volume = 0.35;
    audioInstance.play().catch(() => undefined);
  } catch {
    return;
  }
}

export function initNotificationSound() {
  if (!('serviceWorker' in navigator)) return () => {};

  const handleMessage = (event) => {
    if (event.data?.type === 'PLAY_NOTIFICATION_SOUND') playNotificationSound();
  };

  navigator.serviceWorker.addEventListener('message', handleMessage);
  return () => navigator.serviceWorker.removeEventListener('message', handleMessage);
}
