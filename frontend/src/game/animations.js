// ---------------------------------------------------------------------------
// animations.js — پروفایل‌های انیمیشن رویه‌ای (بدون مدل کلیپ‌دار)
//
//  • هر ایموت/اکشن یک تابع pose برمی‌گرداند: { bob, tiltX, rollZ, yaw }.
//  • همه‌ی کاراکترها انیمیشن رویه‌ای می‌گیرند؛ فقط gugugaga ریگ دارد و بون
//    دست‌هایش (در Character) روی همین pose سوار می‌شود.
//  • خروجی «تعدیل‌پذیر» است: مقادیر تعریف‌نشده صفر فرض می‌شوند.
// ---------------------------------------------------------------------------
export const EMPTY_POSE = { bob: 0, tiltX: 0, rollZ: 0, yaw: 0 };

// ایموت‌های چرخ Q — هر شناسه یک معنی بصری مشخص دارد
export const EMOTES = {
  wave: { label: 'دست تکون', icon: 'wave' },
  dance: { label: 'رقص', icon: 'dance' },
  cheer: { label: 'هورا', icon: 'party' },
  laugh: { label: 'خنده', icon: 'laugh' },
  cry: { label: 'گریه', icon: 'sleep' },
  sit: { label: 'چهارزانو', icon: 'sit' },
  sleep: { label: 'خواب', icon: 'sleep' },
  hug: { label: 'بغل', icon: 'hug' },
};

// ---------------------------------------------------------------------------
// pose ایموت‌ها: t = زمان (ثانیه). هر کدام امضای حرکتی خودش را دارد.
// ---------------------------------------------------------------------------
export function emotePose(id, t) {
  switch (id) {
    case 'wave':
      // تکان دست: چرخش ملایم تنه به یک سمت + بالا-پایین کوتاه
      return {
        rollZ: 0.09 + Math.sin(t * 6) * 0.06,
        tiltX: -0.05 + Math.sin(t * 6) * 0.03,
        bob: Math.abs(Math.sin(t * 6)) * 0.03,
        yaw: Math.sin(t * 3) * 0.08,
      };
    case 'dance':
      // رقص: تاب hip (rollZ) + جهش ریتمیک + چرخش سر
      return {
        rollZ: Math.sin(t * 6) * 0.22,
        tiltX: Math.cos(t * 4) * 0.06,
        bob: Math.abs(Math.sin(t * 6)) * 0.16,
        yaw: Math.sin(t * 3) * 0.18,
      };
    case 'cheer':
      // هورا: پرش‌های بلند و دست بالا (tiltX کمی عقب)
      return {
        bob: Math.abs(Math.sin(t * 7)) * 0.32,
        tiltX: -0.14 + Math.sin(t * 7) * 0.05,
        rollZ: Math.sin(t * 7) * 0.05,
        yaw: 0,
      };
    case 'laugh':
      // خنده: شانه‌تکان سریع عمودی + تمايل سر، بدون جابه‌جایی چپ‌وراست
      return {
        tiltX: -0.06 + Math.abs(Math.sin(t * 10)) * 0.1,
        bob: Math.abs(Math.sin(t * 10)) * 0.055,
        rollZ: Math.sin(t * 10) * 0.02,
        yaw: 0,
      };
    case 'cry':
      // گریه: خم شدن به جلو، سر پایین، تاب آرام و اندوهناک
      return {
        tiltX: 0.2 + Math.sin(t * 2.2) * 0.05,
        bob: Math.sin(t * 2.2) * 0.02 - 0.02,
        rollZ: Math.sin(t * 1.4) * 0.03,
        yaw: Math.sin(t * 0.9) * 0.04,
      };
    case 'sit':
      return { tiltX: 0.05, bob: -0.28 };
    case 'sleep':
      return { tiltX: -1.15, bob: Math.sin(t * 1.2) * 0.015 };
    case 'hug':
      return {
        tiltX: 0.24 + Math.sin(t * 3) * 0.05,
        bob: Math.sin(t * 3) * 0.02,
        rollZ: Math.sin(t * 3) * 0.03,
      };
    case 'highfive':
      return {
        rollZ: Math.sin(t * 8) * 0.08,
        bob: Math.abs(Math.sin(t * 8)) * 0.1,
        tiltX: Math.sin(t * 8) * 0.04,
      };
    default:
      return EMPTY_POSE;
  }
}

// ---------------------------------------------------------------------------
// pose اکشن‌ها (پخت/ماهیگیری/تور/چیدن/گیتار)
// ---------------------------------------------------------------------------
export function actionPose(id, t) {
  switch (id) {
    case 'guitar':
      return { rollZ: Math.sin(t * 3.4) * 0.09, tiltX: 0.06, bob: Math.sin(t * 3.4) * 0.015 };
    case 'cooking-stir':
      // هم زدن دیگ: چرخش ملایم تنه + بالا-پایین + حرکت دایره‌ای
      return {
        rollZ: Math.sin(t * 4.2) * 0.11,
        tiltX: 0.12 + Math.cos(t * 4.2) * 0.02,
        bob: Math.abs(Math.sin(t * 4.2)) * 0.02,
      };
    case 'cooking-flip':
      // ماهیتابه: تکان تندتر + جهش کوچک هم‌گام
      return {
        rollZ: Math.sin(t * 7.5) * 0.13,
        tiltX: 0.08 + Math.abs(Math.sin(t * 7.5)) * 0.04,
        bob: Math.abs(Math.sin(t * 7.5)) * 0.035,
      };
    case 'fishing-hold':
      return { tiltX: 0.16 + Math.sin(t * 1.8) * 0.03, rollZ: Math.sin(t * 1.4) * 0.03, bob: Math.sin(t * 1.6) * 0.015 };
    case 'bug-catch':
      return { tiltX: 0.14 + Math.sin(t * 9) * 0.12, rollZ: Math.sin(t * 9) * 0.1, bob: Math.abs(Math.sin(t * 9)) * 0.03 };
    case 'forage-pick': {
      const e = Math.sin(t * 4) * 0.5 + 0.5;
      return { tiltX: 0.34 + e * 0.12, bob: -0.1 - e * 0.05, rollZ: Math.sin(t * 4) * 0.05 };
    }
    default:
      return null;
  }
}

// ---------------------------------------------------------------------------
// pose راه‌رفتن — شدت بر اساس سرعت واقعی (۰..~۱)
//   hip sway + arm-swing تقریبی (tiltX متقابل) + head bob
// ---------------------------------------------------------------------------
export function walkPose(t, speed, running, blend) {
  const intensity = Math.min(1.6, Math.max(0, speed) / 3.4) * blend;
  if (intensity <= 0.001) return EMPTY_POSE;
  const freq = running ? 11 : 7;
  return {
    // جهش گام‌ها + نفس ملایم
    bob: Math.abs(Math.sin(t * freq)) * (running ? 0.09 : 0.07) * intensity,
    // تاب باسن چپ‌وراست
    rollZ: Math.sin(t * freq * 0.5) * 0.055 * intensity,
    // خم شدن ملایم جلو + تکان شانه (تقریب دست‌تکان)
    tiltX: (running ? 0.15 : 0.05) * intensity + Math.sin(t * freq) * 0.025 * intensity,
    yaw: 0,
  };
}

// ---------------------------------------------------------------------------
// pose پرش — از فیزیک محلی: بالا رفتن / پایین آمدن / آماده‌سازی (crouch)
// ---------------------------------------------------------------------------
export function jumpPose(physics) {
  if (!physics) return EMPTY_POSE;
  if (physics.crouch > 0) {
    // کمای قبل از پرش (anticipation)
    return { bob: -0.1 * physics.crouch, tiltX: 0.12 * physics.crouch };
  }
  if (!physics.grounded && !physics.swimming) {
    if (physics.vy > 0.4) {
      // اوج گرفتن: کمی عقب خمیده و کشیده
      return { bob: 0.03, tiltX: -0.12 };
    }
    // در هوا رو به پایین: جمع شدن ملایم پا
    return { bob: 0.02, tiltX: 0.08 };
  }
  return EMPTY_POSE;
}

// ادغام چند pose — جمع مقادیر (اولویت‌ها با ترتیب فراخوانی کنترل می‌شود)
export function mergePose(target, add) {
  if (!add) return target;
  target.bob += add.bob || 0;
  target.tiltX += add.tiltX || 0;
  target.rollZ += add.rollZ || 0;
  target.yaw += add.yaw || 0;
  return target;
}
