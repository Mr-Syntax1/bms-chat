// ---------------------------------------------------------------------------
// graphicsSettings.js — پل ساده روی useSettingsStore برای بخش‌هایی که
// نمی‌خواهند به zustand وابسته باشند (سه‌بعدی، نقشه، کولایدر، ذرات).
//
//  • منبع حقیقت همان `useSettingsStore.quality` است؛ این فایل فقط آن را به
//    شکل presets خوانا (treeDensity نرمال، جزئیات نقشه، کولایدر ...) نشان می‌دهد.
//  • مقادیر عددی قدیمی (treeDensity = تعداد درخت) دست‌نخورده می‌مانند تا
//    StreamedWorld/تنظیمات فعلی نشکنند؛ فیلدهای تازه جداگانه‌اند.
// ---------------------------------------------------------------------------
import { useSettingsStore, QUALITY_PRESETS as STORE_PRESETS } from '../game/stores/useSettingsStore';

export const GRAPHICS_STORAGE_KEY = 'cozy-forest-settings-v2';

// نسبت درخت نسبت به بیشترین تعداد ممکن (ultra = 1000 درخت در store)
const MAX_TREES = 1000;
const norm = (count) => Math.min(1, Math.max(0, count / MAX_TREES));

export const QUALITY_PRESETS = {
  low: {
    label: 'کم',
    treeDensity: norm(STORE_PRESETS.low.treeDensity),
    colliderDetail: 'simple',
    mapDetail: 'basic',
    particleEffects: false,
    shadowQuality: 'low',
    renderDistance: 50,
  },
  medium: {
    label: 'متوسط',
    treeDensity: norm(STORE_PRESETS.medium.treeDensity),
    colliderDetail: 'standard',
    mapDetail: 'standard',
    particleEffects: true,
    shadowQuality: 'medium',
    renderDistance: 100,
  },
  high: {
    label: 'زیاد',
    treeDensity: norm(STORE_PRESETS.high.treeDensity),
    colliderDetail: 'detailed',
    mapDetail: 'detailed',
    particleEffects: true,
    shadowQuality: 'high',
    renderDistance: 200,
  },
  ultra: {
    label: 'فوق‌العاده',
    treeDensity: norm(STORE_PRESETS.ultra.treeDensity),
    colliderDetail: 'detailed',
    mapDetail: 'ultra',
    particleEffects: true,
    shadowQuality: 'ultra',
    renderDistance: 500,
  },
};

export const QUALITY_ORDER = ['low', 'medium', 'high', 'ultra'];

export function getGraphicsQuality() {
  const quality = useSettingsStore.getState?.().quality;
  return QUALITY_PRESETS[quality] ? quality : 'high';
}

export function getQualitySettings() {
  return QUALITY_PRESETS[getGraphicsQuality()] || QUALITY_PRESETS.high;
}

export function setGraphicsQuality(quality) {
  if (!QUALITY_PRESETS[quality]) return false;
  useSettingsStore.getState().setQuality(quality);
  return true;
}

// آیا این سطح کیفیت اجازه‌ی دیدن جزئیات نقشه (آیکون/انیمیشن) را می‌دهد؟
export function showsMapIcons(settings = getQualitySettings()) {
  return settings.mapDetail !== 'basic';
}

export function showsMapAnimation(settings = getQualitySettings()) {
  return settings.mapDetail === 'ultra' || settings.mapDetail === 'detailed';
}
