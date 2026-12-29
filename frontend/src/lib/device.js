// تشخیص نوع دستگاه برای نمایش یا مخفی‌کردن قابلیت‌های ویژه‌ی دسکتاپ (بازی/کمپ).
// منطق: ابتدا User-Agent (با پشتیبانی iPadOS که خود را Macintosh معرفی می‌کند)
// سپس قابلیت‌های ورودی اصلی مثل pointer: coarse و hover: none.
// لپ‌تاپ/دسکتاپ لمسی که همچنان pointer: fine و hover: hover دارد، دسکتاپ حساب می‌شود.

export function detectDevice() {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return {
      type: 'desktop',
      isDesktop: true,
      isTouch: false,
      reason: 'ssr-default',
    };
  }

  const ua = navigator.userAgent || '';
  const maxTouchPoints = Number(navigator.maxTouchPoints) || 0;
  const uaDataMobile = navigator.userAgentData?.mobile;

  const isIpadOS = /Macintosh/i.test(ua) && maxTouchPoints > 1;
  const isTabletUA = /iPad|Tablet|PlayBook|Silk|Kindle/i.test(ua)
    || /Android(?!.*Mobile)/i.test(ua)
    || isIpadOS;
  const isPhoneUA = /iPhone|iPod|Windows Phone|IEMobile|Opera Mini/i.test(ua)
    || /Android.*Mobile/i.test(ua)
    || /Mobile Safari/i.test(ua);

  const media = typeof window.matchMedia === 'function' ? window.matchMedia.bind(window) : null;
  const coarsePrimary = Boolean(media?.('(pointer: coarse)').matches);
  const noHover = Boolean(media?.('(hover: none)').matches);
  const anyCoarse = Boolean(media?.('(any-pointer: coarse)').matches);
  const anyFine = Boolean(media?.('(any-pointer: fine)').matches);

  let type = 'desktop';
  let reason = 'fine-pointer';

  if (isTabletUA) {
    type = 'tablet';
    reason = isIpadOS ? 'ipados' : 'tablet-ua';
  } else if (isPhoneUA || (uaDataMobile === true && !anyFine)) {
    type = 'mobile';
    reason = 'mobile-ua';
  } else if (coarsePrimary && noHover) {
    type = 'mobile';
    reason = 'coarse-no-hover';
  } else if (noHover && !anyFine && maxTouchPoints > 0) {
    type = 'mobile';
    reason = 'touch-no-hover';
  }

  return {
    type,
    isDesktop: type === 'desktop',
    isTouch: maxTouchPoints > 0 || anyCoarse,
    reason,
  };
}
