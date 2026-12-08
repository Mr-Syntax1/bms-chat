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
} from './sceneLayout';
import { STATIONS } from './recipes';
import { NPC_LIST } from './npcData';
import { FISHING_SPOTS } from './fishingSpots';
import { RIVER, POND, WATERFALL, SAND_START_X, WATER_START_X, OCEAN_START_X } from './terrain';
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
const add = (key, label, x, z, kind, icon) => L.push({ key, label, x, z, kind, icon });

add('camp', 'کمپ', SPAWN.x, SPAWN.z - 6, 'hub', 'flame');
add('van', 'ون', VAN.x, VAN.z, 'hub', 'cube');
add('volleyball', 'والیبال', VOLLEYBALL_SPOT.x, VOLLEYBALL_SPOT.z, 'activity', 'dance');
add('dock', 'اسکله', DOCK.x + 3, DOCK.z, 'water', 'rod');
add('lighthouse', 'فانوس دریایی', LIGHTHOUSE.x, LIGHTHOUSE.z, 'landmark', 'lantern');
add('pond', 'برکه', POND.x, POND.z, 'water', 'fish');
add('waterfall', 'آبشار', WATERFALL.x, WATERFALL.baseZ + 3, 'landmark', 'wave');
add('chest', 'صندوق گنج', QUEST_SPOTS.chest.x, QUEST_SPOTS.chest.z, 'quest', 'key');

// ایستگاه‌های پخت
for (const id of Object.keys(STATIONS)) {
  const st = STATIONS[id];
  add(`cook-${id}`, st.label || 'ایستگاه پخت', st.pos.x, st.pos.z, 'station', 'pan');
}

// نقاط ماهیگیری
FISHING_SPOTS.forEach((spot, i) => {
  add(`fish-${i}`, 'ماهیگیری', spot.x, spot.z, 'fishing', 'rod');
});

// NPCها
NPC_LIST.forEach((npc) => {
  add(`npc-${npc.id}`, npc.name, npc.x, npc.z, 'npc', 'person');
});

export const MAP_LANDMARKS = L.map((item) => {
  const { u, v } = worldToMap(item.x, item.z);
  return { ...item, u, v };
});

// رودخانه به‌صورت چندضلعی ساده در فضای نقشه (برای کشیدن خط ضخیم)
export const MAP_RIVER = RIVER.points.map((p) => worldToMap(p.x, p.z));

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
