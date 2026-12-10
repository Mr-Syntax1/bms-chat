// تشخیص دقیق پشتیبانی Web Push، با در نظر گرفتن محدودیت‌های iOS.
// iOS Safari در حالت مرورگر از Web Push پشتیبانی نمی‌کند؛ فقط Web App
// نصب‌شده روی Home Screen (iOS 16.4+) پوش می‌گیرد.
export function detectPushSupport() {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return { supported: false, reason: 'no_window', message: 'پشتیبانی از پوش قابل بررسی نیست.' };
  }

  const ua = navigator.userAgent || '';
  const isIOS = /iPad|iPhone|iPod/.test(ua)
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isSafari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);
  const isPWA = window.matchMedia?.('(display-mode: standalone)').matches
    || window.navigator.standalone === true;

  const hasSW = 'serviceWorker' in navigator;
  const hasPush = 'PushManager' in window;
  const hasNotif = 'Notification' in window;

  // در iOS، مرورگر معمولی (چه Safari چه بقیه) پوش ندارد؛ فقط PWA نصب‌شده.
  if (isIOS && !isPWA) {
    return {
      supported: false,
      reason: 'ios_browser',
      message: isSafari
        ? 'برای دریافت اعلان پوش، اپ را از Safari به Home Screen اضافه کنید.'
        : 'برای دریافت اعلان پوش، اپ را نصب‌شده (Add to Home Screen) باز کنید.',
      action: 'install_pwa',
    };
  }

  if (isIOS) {
    const versionMatch = /Version\/(\d+)(?:\.(\d+))?/.exec(ua)
      || /OS (\d+)_(\d+)/.exec(ua);
    const major = versionMatch ? Number(versionMatch[1]) : 0;
    const minor = versionMatch ? Number(versionMatch[2] || 0) : 0;
    if (major > 0 && (major < 16 || (major === 16 && minor < 4))) {
      return {
        supported: false,
        reason: 'ios_old',
        message: 'برای اعلان پوش در iOS به نسخه ۱۶.۴ یا بالاتر نیاز است.',
      };
    }
  }

  if (!hasSW) {
    return { supported: false, reason: 'no_sw', message: 'این مرورگر از Service Worker پشتیبانی نمی‌کند.' };
  }
  if (!hasPush) {
    return { supported: false, reason: 'no_push', message: 'این مرورگر از Push API پشتیبانی نمی‌کند.' };
  }
  if (!hasNotif) {
    return { supported: false, reason: 'no_notifications', message: 'این مرورگر از Notification API پشتیبانی نمی‌کند.' };
  }

  return { supported: true, reason: 'ok' };
}

export default detectPushSupport;
