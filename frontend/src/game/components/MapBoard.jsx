// ---------------------------------------------------------------------------
// MapBoard.jsx — تابلوی چوبی نقشه‌ی کمپ (Issue 3)
//
//  • یک تخته‌ی چوبی روی دو پایه، کنار مسیر ورودی کمپ.
//  • خود نقشه روی یک CanvasTexture کشیده می‌شود (از mapData.js) تا تابلوی
//    سه‌بعدی و پنل تمام‌صفحه یک نقشه‌ی مشترک نشان دهند.
//  • با E (یا کلیک) پنل نقشه باز می‌شود (store.mapOpen).
//  • یک دایره‌ی برخورد برای پایه‌ها ثبت می‌شود.
// ---------------------------------------------------------------------------
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { usePlayerStore } from '../stores/usePlayerStore';
import { registerInteractable, registerActivitySpot } from '../interactionRegistry';
import { getGroundHeight } from '../terrain';
import { getQualitySettings } from '../../lib/graphicsSettings';
import {
  MAP_LANDMARKS,
  MAP_RIVER,
  MAP_FEATURES,
  MAP_RIVER_WIDTH,
  MAP_PATHS,
  MAP_COLORS,
  MAP_BOARD_SPOT,
  KIND_EMOJI,
  KIND_TINT,
} from '../mapData';

// ---------------------------------------------------------------------------
// کشیدن نقشه روی کانواس (یک‌بار در useMemo)
// نسخه‌ی کوچک‌شده‌ی همان زبان بصری پنل مدرن: گرادیان رود، الگوی موج ساحل،
// جنگل نقطه‌چین و آیکون ایموجی برای نشانه‌ها.
// ---------------------------------------------------------------------------
function drawMap(ctx, W, H) {
  const X = (u) => u * W;
  const Y = (v) => v * H;

  // زمین جنگل
  const ground = ctx.createRadialGradient(W * 0.35, H * 0.4, W * 0.05, W * 0.35, H * 0.4, W * 0.7);
  ground.addColorStop(0, '#24462e');
  ground.addColorStop(1, '#16291c');
  ctx.fillStyle = ground;
  ctx.fillRect(0, 0, W, H);

  // جنگل نقطه‌چین (قطعی)
  ctx.fillStyle = 'rgba(84,138,96,0.5)';
  for (let i = 0; i < 110; i += 1) {
    const px = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
    const py = Math.abs(Math.sin(i * 78.233) * 12543.1234) % 1;
    if (px > 0.62) continue;
    ctx.beginPath();
    ctx.arc(px * W, py * H, 2 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }

  // مسیرهای خاکی
  ctx.strokeStyle = 'rgba(201,160,106,0.55)';
  ctx.lineWidth = Math.max(2, W * 0.006);
  ctx.lineCap = 'round';
  ctx.setLineDash([W * 0.018, W * 0.014]);
  for (const pts of MAP_PATHS) {
    ctx.beginPath();
    pts.forEach((p, i) => {
      if (i === 0) ctx.moveTo(X(p.u), Y(p.v));
      else ctx.lineTo(X(p.u), Y(p.v));
    });
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // ساحل شنی
  const sb = MAP_FEATURES.sandBand;
  const sand = ctx.createLinearGradient(X(sb.u), 0, X(sb.u2), 0);
  sand.addColorStop(0, '#e9d6a8');
  sand.addColorStop(1, '#d3b87e');
  ctx.fillStyle = sand;
  ctx.fillRect(X(sb.u), 0, X(sb.u2) - X(sb.u), H);

  // الگوی موج روی ساحل
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = Math.max(1, W * 0.003);
  const waveStep = Math.max(8, W * 0.03);
  for (let y = waveStep * 0.5; y < H; y += waveStep) {
    ctx.beginPath();
    for (let x = X(sb.u); x <= X(sb.u2); x += 6) {
      const yy = y + Math.sin(x * 0.05) * waveStep * 0.18;
      if (x === X(sb.u)) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }

  // اقیانوس
  const wb = MAP_FEATURES.waterBand;
  const ocean = ctx.createLinearGradient(X(wb.u), 0, W, 0);
  ocean.addColorStop(0, '#1e5b78');
  ocean.addColorStop(1, '#0b2f45');
  ctx.fillStyle = ocean;
  ctx.fillRect(X(wb.u), 0, W - X(wb.u), H);
  ctx.strokeStyle = 'rgba(255,255,255,0.3)';
  ctx.lineWidth = Math.max(1.5, W * 0.004);
  ctx.setLineDash([W * 0.012, W * 0.014]);
  ctx.beginPath();
  ctx.moveTo(X(wb.u), 0);
  ctx.lineTo(X(wb.u), H);
  ctx.stroke();
  ctx.setLineDash([]);

  // رودخانه با گرادیان + هاله
  const riverGrad = ctx.createLinearGradient(X(0.15), 0, X(0.45), H);
  riverGrad.addColorStop(0, '#7dd3fc');
  riverGrad.addColorStop(0.55, '#3b82f6');
  riverGrad.addColorStop(1, '#1d4ed8');
  const riverPts = MAP_RIVER.map((p) => ({ x: X(p.u), y: Y(p.v) }));
  const traceRiver = () => {
    ctx.beginPath();
    riverPts.forEach((p, i) => {
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
  };
  const riverW = MAP_RIVER_WIDTH * W;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(59,130,246,0.3)';
  ctx.lineWidth = riverW + Math.max(6, W * 0.02);
  traceRiver();
  ctx.stroke();
  ctx.strokeStyle = riverGrad;
  ctx.lineWidth = riverW;
  traceRiver();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.3)';
  ctx.lineWidth = riverW * 0.22;
  ctx.setLineDash([W * 0.03, W * 0.04]);
  traceRiver();
  ctx.stroke();
  ctx.setLineDash([]);

  // برکه
  const pond = MAP_FEATURES.pond;
  const pondGrad = ctx.createRadialGradient(X(pond.u), Y(pond.v), 2, X(pond.u), Y(pond.v), pond.r * W);
  pondGrad.addColorStop(0, '#3b82f6');
  pondGrad.addColorStop(1, '#0b2f45');
  ctx.fillStyle = pondGrad;
  ctx.beginPath();
  ctx.arc(X(pond.u), Y(pond.v), pond.r * W, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // هاله‌ی کمپ
  const camp = MAP_FEATURES.camp;
  const campGlow = ctx.createRadialGradient(
    X(camp.u),
    Y(camp.v),
    2,
    X(camp.u),
    Y(camp.v),
    camp.r * W * 1.45
  );
  campGlow.addColorStop(0, 'rgba(255,154,77,0.5)');
  campGlow.addColorStop(0.7, 'rgba(255,154,77,0.14)');
  campGlow.addColorStop(1, 'rgba(255,154,77,0)');
  ctx.fillStyle = campGlow;
  ctx.beginPath();
  ctx.arc(X(camp.u), Y(camp.v), camp.r * W * 1.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,198,109,0.55)';
  ctx.lineWidth = Math.max(1.5, W * 0.004);
  ctx.setLineDash([W * 0.014, W * 0.01]);
  ctx.beginPath();
  ctx.arc(X(camp.u), Y(camp.v), camp.r * W, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // نشانه‌ها با آیکون ایموجی + هاله‌ی رنگی
  const iconSize = Math.max(14, W * 0.05);
  for (const lm of MAP_LANDMARKS) {
    const cx = X(lm.u);
    const cy = Y(lm.v);
    const tint = KIND_TINT[lm.kind] || '#ffd166';
    ctx.fillStyle = `${tint}44`;
    ctx.beginPath();
    ctx.arc(cx, cy, iconSize * 0.95, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = tint;
    ctx.beginPath();
    ctx.arc(cx, cy, iconSize * 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,250,235,0.9)';
    ctx.lineWidth = Math.max(1, W * 0.0025);
    ctx.stroke();

    const emoji = KIND_EMOJI[lm.kind] || '📍';
    ctx.font = `${iconSize}px "Segoe UI Emoji", "Apple Color Emoji", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(emoji, cx, cy + iconSize * 0.06);
  }

  // قاب
  ctx.strokeStyle = MAP_COLORS.wood;
  ctx.lineWidth = Math.max(6, W * 0.018);
  ctx.strokeRect(5, 5, W - 10, H - 10);
  ctx.strokeStyle = 'rgba(255,198,109,0.35)';
  ctx.lineWidth = Math.max(1, W * 0.003);
  ctx.strokeRect(10, 10, W - 20, H - 20);
}

function useMapTexture(width = 512) {
  // کیفیت بافت تابلوی چوبی از تنظیمات گرافیک پیروی می‌کند (basic/standard/…)
  const detail = getQualitySettings().mapDetail;
  const res = detail === 'basic' ? Math.min(width, 384) : detail === 'ultra' ? 1024 : width;
  return useMemo(() => {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = res;
    // نسبت نقشه (عرض/ارتفاع محدوده جهان)
    canvas.height = Math.round(res * 0.92);
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    drawMap(ctx, canvas.width, canvas.height);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }, [res]);
}

// ---------------------------------------------------------------------------
export default function MapBoard() {
  const groupRef = useRef(null);
  const glintRef = useRef(null);
  const texture = useMapTexture(512);
  const near = usePlayerStore((s) => s.nearInteractable?.key === 'map-board');
  const openMap = usePlayerStore((s) => s.openMap);

  const { x, z, rotation } = MAP_BOARD_SPOT;
  const baseY = getGroundHeight(x, z);

  useEffect(() => {
    const group = groupRef.current;
    const unsubObj = registerInteractable('map-board', group);
    const unsubSpot = registerActivitySpot({
      key: 'map-board',
      label: 'مشاهده‌ی نقشه',
      x,
      z,
      radius: 2.4,
      action: () => openMap(),
    });
    return () => {
      unsubObj();
      unsubSpot();
    };
  }, [x, z, openMap]);

  // درخشش ملایم تابلوی نزدیک (بی‌صدا، بدون re-render)
  useFrame(({ clock }) => {
    if (!glintRef.current) return;
    const t = clock.elapsedTime;
    glintRef.current.material.opacity = near ? 0.35 + Math.sin(t * 2.5) * 0.18 : 0;
  });

  const boardW = 2.1;
  const boardH = 1.55;
  const postH = 1.15;

  return (
    <group ref={groupRef} position={[x, baseY, z]} rotation={[0, rotation, 0]}>
      {/* دو پایه‌ی چوبی */}
      {[-boardW * 0.42, boardW * 0.42].map((px, i) => (
        <mesh key={i} position={[px, postH / 2, 0]} castShadow>
          <cylinderGeometry args={[0.075, 0.09, postH, 8]} />
          <meshStandardMaterial color="#4a3524" roughness={0.95} />
        </mesh>
      ))}

      {/* قاب تخته */}
      <mesh position={[0, postH + boardH / 2 - 0.1, 0]} castShadow>
        <boxGeometry args={[boardW + 0.16, boardH + 0.16, 0.1]} />
        <meshStandardMaterial color="#5a4030" roughness={0.9} />
      </mesh>

      {/* خود نقشه روی دو طرف */}
      <mesh position={[0, postH + boardH / 2 - 0.1, 0.056]}>
        <planeGeometry args={[boardW, boardH]} />
        <meshStandardMaterial map={texture} roughness={0.85} />
      </mesh>
      <mesh position={[0, postH + boardH / 2 - 0.1, -0.056]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[boardW, boardH]} />
        <meshStandardMaterial map={texture} roughness={0.85} />
      </mesh>

      {/* قاب درخشان هنگام نزدیکی */}
      <mesh ref={glintRef} position={[0, postH + boardH / 2 - 0.1, 0.12]}>
        <planeGeometry args={[boardW + 0.1, boardH + 0.1]} />
        <meshBasicMaterial color="#ffc66d" transparent opacity={0} depthWrite={false} />
      </mesh>

      {near && (
        <Html center position={[0, postH + boardH + 0.3, 0]} distanceFactor={12} zIndexRange={[24, 0]}>
          <div className="pointer-events-none flex select-none items-center gap-1 whitespace-nowrap rounded-full border border-[#ffc66d]/40 bg-[#171426]/90 px-2.5 py-1 text-[11px] text-[#f5ebdd]">
            مشاهده‌ی نقشه
            <kbd className="rounded border border-white/20 bg-white/10 px-1 font-mono text-[10px] text-[#ffc66d]">E</kbd>
          </div>
        </Html>
      )}
    </group>
  );
}
