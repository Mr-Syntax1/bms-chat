// ---------------------------------------------------------------------------
// colliders.js — برخورد اشیای کمپ و بازیکن‌ها (فاز ۲)
//
//  • چیدمان کمپ «ثابت» است، پس لیست برخوردها هم ثابت و از پیش محاسبه‌شده است.
//  • دو نوع شکل: دایره {x,z,r} و جعبه‌ی چرخیده {x,z,hx,hz,rot}.
//  • توابع «اصلاح موقعیت» هستند: نقطه‌ی پیشنهادی را بیرون می‌فرستند؛ هیچ
//    allocation ای در هر فریم ندارند و روی گرید درختان/ون سوار می‌شوند.
// ---------------------------------------------------------------------------
import { REST_SPOTS, SEAT_SPOTS, DECORATIONS } from './sceneLayout';
import { STATIONS } from './recipes';
import { remoteMap, usePlayerStore } from './stores/usePlayerStore';
import { DECOR_BY_ID } from './decorData';
import { getNpcs } from './interactionRegistry';
import { getNearbyTrees } from './activeTrees';
import { getQualitySettings } from '../lib/graphicsSettings';
import { VOLLEYBALL_SPOT } from './groupActivities';
import { MAP_BOARD_SPOT } from './mapData';

// شعاع بدن بازیکن (هم‌راستا با BODY_RADIUS در PlayerController)
export const BODY_RADIUS = 0.42;

// ---------------------------------------------------------------------------
// برخوردهای ثابت — دایره‌ای
// ---------------------------------------------------------------------------
function buildCircles() {
  const list = [];

  // چادرهای کمپ (CampProps): بدنه‌ی حجیم، شعاع از عرض تقریبی
  list.push({ x: 8.5, z: -8.2, r: 1.25 });
  list.push({ x: -9.5, z: 10.5, r: 1.35 });

  // تنه‌ی کنده‌های نشیمن (روی آن‌ها می‌نشینیم، ولی بدنه مانع عبور است)
  for (let i = 0; i < SEAT_SPOTS.length; i += 1) {
    const spot = SEAT_SPOTS[i];
    if (spot.key && spot.key.startsWith('rest-stump')) {
      list.push({ x: spot.x, z: spot.z, r: 0.34 });
    }
  }

  // تیرک‌های هاموک: دو تیر در راستای محور محلی ±۱.۲۵
  const hammock = REST_SPOTS.find((s) => s.key === 'rest-hammock');
  if (hammock) {
    const cos = Math.cos(hammock.rotation);
    const sin = Math.sin(hammock.rotation);
    for (const off of [-1.25, 1.25]) {
      list.push({
        x: hammock.x + cos * off,
        z: hammock.z - sin * off,
        r: 0.22,
      });
    }
  }

  // ایستگاه‌های پخت (دیگ/ماهیتابه/گریل) — بدنه‌ی داغ، نباید از داخلش رد شد
  const stationRadius = { grill: 0.62, pot: 0.55, cauldron: 0.85, pan: 0.6 };
  for (const id of Object.keys(STATIONS)) {
    const st = STATIONS[id];
    list.push({ x: st.pos.x, z: st.pos.z, r: stationRadius[id] ?? 0.6 });
  }

  // تزئینات ثابت جنگل/کمپ (چادر، سنگ‌های بزرگ، کنده‌ها) — از DECORATIONS
  // فقط اجسام قابل‌لمس؛ قارچ/کنده‌ی کوچک رد می‌شوند تا مسیر بسته نشود.
  const decorRadius = { tent: 1.15, rocks: 0.55, logAxe: 0.5 };
  for (const item of DECORATIONS) {
    const base = decorRadius[item.type];
    if (!base) continue;
    list.push({ x: item.x, z: item.z, r: base * (item.scale || 1) });
  }

  // توپ والیبال (بدنه‌ی کوچک روی ساحل)
  list.push({ x: VOLLEYBALL_SPOT.x, z: VOLLEYBALL_SPOT.z, r: 0.28 });

  // پایه‌های تابلوی نقشه (Issue 3)
  list.push({ x: MAP_BOARD_SPOT.x, z: MAP_BOARD_SPOT.z, r: 0.55 });

  return list;
}

// ---------------------------------------------------------------------------
// برخوردهای ثابت — جعبه‌ی چرخیده (میز پیک‌نیک)
// ---------------------------------------------------------------------------
function buildBoxes() {
  // hx/hz نصف ابعاد؛ rot همان چرخش گروه در CampDecor است
  return [
    { x: -6.2, z: 6.4, hx: 1.55, hz: 0.95, rot: 0.5 },
    { x: -13.4, z: -2.2, hx: 1.45, hz: 0.85, rot: -1.35 },
  ];
}

export const STATIC_CIRCLES = buildCircles();
export const STATIC_BOXES = buildBoxes();

/**
 * برخورد با اشیای ثابت کمپ: نقطه را بیرون از همه‌ی شکل‌ها می‌فرستد.
 * @returns {number} تعداد اصلاح‌ها (۰ = بدون برخورد)
 */
export function resolveStaticCollisions(point, radius = BODY_RADIUS) {
  let hits = 0;

  for (let i = 0; i < STATIC_CIRCLES.length; i += 1) {
    const c = STATIC_CIRCLES[i];
    const dx = point.x - c.x;
    const dz = point.z - c.z;
    const minDist = c.r + radius;
    const d2 = dx * dx + dz * dz;
    if (d2 >= minDist * minDist) continue;
    const d = Math.sqrt(d2) || 0.0001;
    point.x = c.x + (dx / d) * minDist;
    point.z = c.z + (dz / d) * minDist;
    hits += 1;
  }

  for (let i = 0; i < STATIC_BOXES.length; i += 1) {
    const b = STATIC_BOXES[i];
    // تبدیل به فضای محلی جعبه (چرخش معکوس)
    const cos = Math.cos(-b.rot);
    const sin = Math.sin(-b.rot);
    const relX = point.x - b.x;
    const relZ = point.z - b.z;
    const localX = relX * cos - relZ * sin;
    const localZ = relX * sin + relZ * cos;
    const hx = b.hx + radius;
    const hz = b.hz + radius;
    if (Math.abs(localX) >= hx || Math.abs(localZ) >= hz) continue;

    // نزدیک‌ترین وجه را انتخاب و بیرون بفرست
    const pushX = hx - Math.abs(localX);
    const pushZ = hz - Math.abs(localZ);
    let nx = localX;
    let nz = localZ;
    if (pushX < pushZ) nx = Math.sign(localX || 1) * hx;
    else nz = Math.sign(localZ || 1) * hz;

    // بازگشت به فضای جهانی
    const cosB = Math.cos(b.rot);
    const sinB = Math.sin(b.rot);
    point.x = b.x + nx * cosB - nz * sinB;
    point.z = b.z + nx * sinB + nz * cosB;
    hits += 1;
  }

  return hits;
}

// ---------------------------------------------------------------------------
// برخورد بازیکن-بازیکن: هر بازیکن ریموت یک سیلندر است؛ بازیکن محلی بیرون
// رانده می‌شود. موقعیت ریموت‌ها همان مقادیر میان‌یابی‌شده‌ی هر فریم است.
// ---------------------------------------------------------------------------
/**
 * @returns {boolean} آیا برخوردی رخ داد
 */
export function resolvePlayerCollisions(point, radius = BODY_RADIUS) {
  let hit = false;
  const minDist = radius + 0.45;
  for (const entry of remoteMap.values()) {
    const other = entry.current;
    if (!other) continue;
    const dx = point.x - other.x;
    const dz = point.z - other.z;
    const d2 = dx * dx + dz * dz;
    if (d2 >= minDist * minDist) continue;
    const d = Math.sqrt(d2) || 0.0001;
    point.x = other.x + (dx / d) * minDist;
    point.z = other.z + (dz / d) * minDist;
    hit = true;
  }
  return hit;
}

// ---------------------------------------------------------------------------
// برخورد دکوراسیون جای‌گذاری‌شده (فاز ۴): هر آیتم با شعاع خودش در DECOR_CATALOG.
// آیتم‌های کوچک (فرش، لیوان، گل) عمداً برخورد ندارند تا مسیر بسته نشود.
// ---------------------------------------------------------------------------
const DECOR_SOLID_MIN_RADIUS = 0.5;

export function resolveDecorCollisions(point, radius = BODY_RADIUS) {
  const decorations = usePlayerStore.getState().decorations;
  if (!decorations?.length) return 0;
  let hits = 0;
  for (let i = 0; i < decorations.length; i += 1) {
    const entry = decorations[i];
    const meta = DECOR_BY_ID[entry.id];
    if (!meta || (meta.radius ?? 0.4) < DECOR_SOLID_MIN_RADIUS) continue;
    const decorRadius = meta.radius * (entry.scale || 1);
    const minDist = decorRadius + radius;
    const dx = point.x - entry.x;
    const dz = point.z - entry.z;
    const d2 = dx * dx + dz * dz;
    if (d2 >= minDist * minDist) continue;
    const d = Math.sqrt(d2) || 0.0001;
    point.x = entry.x + (dx / d) * minDist;
    point.z = entry.z + (dz / d) * minDist;
    hits += 1;
  }
  return hits;
}

// ---------------------------------------------------------------------------
// برخورد درختان — منبع واحد: رجیستری activeTrees (همان چیزی که رندر می‌شود).
// درخت‌ها در شبکه‌ی فضایی نگه داشته می‌شوند؛ PlayerController خودش این حلقه را
// اجرا می‌کند، ولی این تابع برای بقیه (دوربین، ابزارها) هم در دسترس است.
//  • کیفیت «کم» فقط تنه‌های بزرگ را سد می‌کند تا روی موبایل ضعیف سبک بماند.
//  • شعاع همیشه از خود درخت خوانده می‌شود (`collision`)؛ اگر نبود از عرض مدل
//    (scale) و در آخر از مقدار پیش‌فرض تنه استفاده می‌شود — پس هیچ درختی
//    بی‌کولایدر نمی‌ماند.
// ---------------------------------------------------------------------------
export const DEFAULT_TRUNK_RADIUS = 0.34;

export function generateTreeColliders(trees) {
  if (!Array.isArray(trees)) return [];
  const detail = getQualitySettings().colliderDetail;
  const list = [];
  for (let i = 0; i < trees.length; i += 1) {
    const tree = trees[i];
    if (!tree || !Number.isFinite(tree.x) || !Number.isFinite(tree.z)) continue;
    const radius = tree.collision ?? (tree.scale ? tree.scale * 0.5 : DEFAULT_TRUNK_RADIUS);
    // در کیفیت ساده فقط درخت‌های ضخیم کولایدر دارند (بقیه از کنار رد می‌شوند)
    if (detail === 'simple' && radius < DEFAULT_TRUNK_RADIUS) continue;
    list.push({
      x: tree.x,
      z: tree.z,
      r: radius,
      label: tree.id ?? `tree-${i}`,
    });
  }
  return list;
}

export function resolveTreeCollisions(point, radius = BODY_RADIUS) {
  const trees = getNearbyTrees(point.x, point.z, TREE_QUERY_BUF);
  if (!trees.length) return 0;
  const detail = getQualitySettings().colliderDetail;
  let hits = 0;
  for (let i = 0; i < trees.length; i += 1) {
    const tree = trees[i];
    const trunk = tree.collision ?? (tree.scale ? tree.scale * 0.5 : DEFAULT_TRUNK_RADIUS);
    if (detail === 'simple' && trunk < DEFAULT_TRUNK_RADIUS) continue;
    const minDist = trunk + radius;
    const dx = point.x - tree.x;
    const dz = point.z - tree.z;
    const d2 = dx * dx + dz * dz;
    if (d2 >= minDist * minDist) continue;
    const d = Math.sqrt(d2) || 0.0001;
    point.x = tree.x + (dx / d) * minDist;
    point.z = tree.z + (dz / d) * minDist;
    hits += 1;
  }
  return hits;
}

const TREE_QUERY_BUF = [];

// ---------------------------------------------------------------------------
// برخورد با NPCها: هر NPC یک سیلندر است؛ بازیکن محلی بیرون رانده می‌شود.
// موقعیت زنده با updateNpcPosition از حلقه‌ی AI به‌روز می‌شود (بدون re-render).
// ---------------------------------------------------------------------------
const NPC_BODY_RADIUS = 0.45;

export function resolveNpcCollisions(point, radius = BODY_RADIUS) {
  let hits = 0;
  const minDist = radius + NPC_BODY_RADIUS;
  for (const npc of getNpcs().values()) {
    if (npc.hidden) continue;
    const dx = point.x - npc.x;
    const dz = point.z - npc.z;
    const d2 = dx * dx + dz * dz;
    if (d2 >= minDist * minDist) continue;
    const d = Math.sqrt(d2) || 0.0001;
    point.x = npc.x + (dx / d) * minDist;
    point.z = npc.z + (dz / d) * minDist;
    hits += 1;
  }
  return hits;
}

// ترکیب همه‌ی برخوردها — ترتیب: ثابت → درخت → دکور → NPCها → بازیکن‌ها
export function resolveAllCollisions(point, radius = BODY_RADIUS) {
  let hits = resolveStaticCollisions(point, radius);
  hits += resolveTreeCollisions(point, radius);
  hits += resolveDecorCollisions(point, radius);
  hits += resolveNpcCollisions(point, radius);
  if (resolvePlayerCollisions(point, radius)) hits += 1;
  return hits;
}
