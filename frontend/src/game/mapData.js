// ---------------------------------------------------------------------------
// mapData.js — داده‌ی «نقشه‌ی کمپ» برای تابلوی چوبی و پنل نقشه.
//
//  • یک منبع واحد حقیقت: هم تابلوی سه‌بعدی (بافت کانواس) و هم پنل تمام‌صفحه (SVG)
//    از همین توصیف برداری می‌خوانند؛ پس هر دو همیشه یک نقشه نشان می‌دهند.
//  • مختصات ویژگی‌ها در «فضای نقشه» نرمال‌شده ۰..۱ است تا به اندازه‌ی هر دو
//    رندرر مستقل از world باشد.
//  • هیچ JSX/three اینجا نیست؛ داده‌ی خالص است.
// ---------------------------------------------------------------------------
import {
  SPAWN,
  DOCK,
  LIGHTHOUSE,
  QUEST_SPOTS,
  VAN,
  CAMP_RADIUS,
  SAND_START_X,
  WATER_START_X,
} from './sceneLayout';
import { STATIONS } from './recipes';
import { NPC_LIST } from './npcData';
import { FISHING_SPOTS } from './fishingSpots';
import {
  RIVER,
  POND,
  WATERFALL,
  OCEAN_START_X,
  PATHS,
} from './terrain';
import { VOLLEYBALL_SPOT } from './groupActivities';

// محدوده‌ی جهان که روی نقشه می‌آید (کمپ + رودخانه + ساحل/اسکله)
export const MAP_WORLD_BOUNDS = {
  minX: -112,
  maxX: 92,
  minZ: -72,
  maxZ: 78,
};

const B = MAP_WORLD_BOUNDS;
const SPAN_X = B.maxX - B.minX;
const SPAN_Z = B.maxZ - B.minZ;

// تبدیل world → فضای نقشه ۰..۱ (محور z معکوس تا شمالِ نقشه بالا باشد)
export function worldToMap(x, z) {
  return {
    u: (x - B.minX) / SPAN_X,
    v: 1 - (z - B.minZ) / SPAN_Z,
  };
}

// نرمال‌سازی عرض/شعاع بر اساس بزرگ‌ترین دهانه
const normRadius = (r) => r / SPAN_X;
const normWidthX = (w) => w / SPAN_X;

// قلم‌موهای رنگ نقشه (هم برای کانواس هم برای SVG)
export const MAP_COLORS = {
  parchment: '#e8d8b0',
  parchmentEdge: '#c9b184',
  water: '#4f8fb0',
  river: '#5b9bb8',
  sand: '#e6cf9c',
  grass: '#6f9e5a',
  wood: '#5a4030',
  ink: '#3b2f22',
  gold: '#b8842f',
};

// نقاط دیدنی — { key, label, x, z, kind, icon }
const L = [];
const add = (key, label, x, z, kind, icon, info = null) =>
  L.push({ key, label, x, z, kind, icon, info });

add('camp', 'کمپ', SPAWN.x, SPAWN.z - 6, 'hub', 'flame', 'قلب کمپ — آتش، نشیمن و کنده‌های دور آن');
add('van', 'ون', VAN.x, VAN.z, 'hub', 'cube', 'ون قدیمی — چراغ‌ها را با F روشن کن');
add('volleyball', 'والیبال', VOLLEYBALL_SPOT.x, VOLLEYBALL_SPOT.z, 'activity', 'dance', 'زمین والیبال ساحل — با V بازی کن');
add('dock', 'اسکله', DOCK.x + 3, DOCK.z, 'water', 'rod', 'اسکله‌ی ماهیگیری — ۱ نقطه در انتظار');
add('lighthouse', 'فانوس دریایی', LIGHTHOUSE.x, LIGHTHOUSE.z, 'landmark', 'lantern', 'فانوس دریایی — فقط برای گمشده‌ها روشن است');
add('pond', 'برکه', POND.x, POND.z, 'water', 'fish', 'برکه‌ی غربی — آب آرام و ماهی‌های خجالتی');
add('waterfall', 'آبشار', WATERFALL.x, WATERFALL.baseZ + 3, 'landmark', 'wave', 'آبشار صخره‌ی شمالی — آب از دیواره سرازیر است');
add('chest', 'صندوق گنج', QUEST_SPOTS.chest.x, QUEST_SPOTS.chest.z, 'quest', 'key', 'صندوق گنج — کلید زنگ‌زده لازم است');

// ایستگاه‌های پخت
for (const id of Object.keys(STATIONS)) {
  const st = STATIONS[id];
  add(`cook-${id}`, st.label || 'ایستگاه پخت', st.pos.x, st.pos.z, 'station', 'pan', `${st.label} — برای پختن E را نگه دار`);
}

// نقاط ماهیگیری
FISHING_SPOTS.forEach((spot, i) => {
  add(`fish-${i}`, 'ماهیگیری', spot.x, spot.z, 'fishing', 'rod', `${spot.label} — برای ماهیگیری E بزن`);
});

// NPCها
NPC_LIST.forEach((npc) => {
  add(`npc-${npc.id}`, npc.name, npc.x, npc.z, 'npc', 'person', `${npc.name} — برای گفتگو نزدیک شو و E بزن`);
});

export const MAP_LANDMARKS = L.map((item) => {
  const { u, v } = worldToMap(item.x, item.z);
  return { ...item, u, v };
});

// آیکون کیوت (ایموجی) به‌ازای هر kind — برای نقشه‌ی مدرن
export const KIND_EMOJI = {
  hub: '🔥',
  station: '🍳',
  fishing: '🎣',
  npc: '🌙',
  quest: '🗝️',
  landmark: '🏖️',
  water: '🌊',
  activity: '🏐',
};

// رنگ هر دسته (برای هاله‌ی آیکون روی نقشه)
export const KIND_TINT = {
  hub: '#ff8a3d',
  station: '#f0a35e',
  fishing: '#5ab8e8',
  npc: '#b48cf0',
  quest: '#ffd166',
  landmark: '#ffd7a8',
  water: '#5ab8e8',
  activity: '#6ee7a8',
};

// رودخانه به‌صورت چندضلعی ساده در فضای نقشه (برای کشیدن خط ضخیم)
export const MAP_RIVER = RIVER.points.map((p) => worldToMap(p.x, p.z));

// مسیرهای خاکی در فضای نقشه — برای کشیدن خطوط راهنمای نرم
export const MAP_PATHS = Object.values(PATHS).map((pts) =>
  pts.map((p) => worldToMap(p.x, p.z))
);

// عناصر جغرافیایی توده‌ای (آب/برکه/آبشار/ساحل)
export const MAP_FEATURES = {
  pond: (() => {
    const c = worldToMap(POND.x, POND.z);
    return { u: c.u, v: c.v, r: normRadius(POND.radius) };
  })(),
  waterBand: (() => {
    const a = worldToMap(WATER_START_X, B.minZ);
    const b = worldToMap(OCEAN_START_X + 25, B.maxZ);
    return { u: a.u, v: a.v, u2: b.u, v2: b.v };
  })(),
  sandBand: (() => {
    const a = worldToMap(SAND_START_X, B.minZ);
    const b = worldToMap(WATER_START_X, B.maxZ);
    return { u: a.u, v: a.v, u2: b.u, v2: b.v };
  })(),
  camp: (() => {
    const c = worldToMap(SPAWN.x, SPAWN.z - 6);
    return { u: c.u, v: c.v, r: normRadius(CAMP_RADIUS + 5) };
  })(),
};

export const MAP_RIVER_WIDTH = normWidthX(RIVER.width);

// مختصات تابلوی چوبی در دنیای واقعی (روی خشکی، کنار spawn، دور از آیتم‌ها)
export const MAP_BOARD_SPOT = { x: 12, z: 6, rotation: -1.9 };
