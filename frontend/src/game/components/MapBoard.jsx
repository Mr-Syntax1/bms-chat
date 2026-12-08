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
import {
  MAP_LANDMARKS,
  MAP_RIVER,
  MAP_FEATURES,
  MAP_RIVER_WIDTH,
  MAP_COLORS,
  MAP_BOARD_SPOT,
} from '../mapData';

// ---------------------------------------------------------------------------
// کشیدن نقشه روی کانواس (یک‌بار در useMemo)
// ---------------------------------------------------------------------------
function drawMap(ctx, W, H) {
  const X = (u) => u * W;
  const Y = (v) => v * H;

  ctx.fillStyle = MAP_COLORS.parchment;
  ctx.fillRect(0, 0, W, H);
  // بافت کاغذی: چند لکه‌ی محو
  for (let i = 0; i < 220; i += 1) {
    const px = (Math.sin(i * 12.9898) * 43758.5453) % 1;
    const py = (Math.sin(i * 78.233) * 12543.1234) % 1;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(120,95,55,0.06)' : 'rgba(255,250,230,0.05)';
    ctx.beginPath();
    ctx.arc(Math.abs(px) * W, Math.abs(py) * H, 1 + (i % 4), 0, Math.PI * 2);
    ctx.fill();
  }

  // ساحل (نوار شنی) و آب (اقیانوس)
  const sb = MAP_FEATURES.sandBand;
  ctx.fillStyle = MAP_COLORS.sand;
  ctx.fillRect(X(sb.u), 0, X(sb.u2) - X(sb.u), H);
  const wb = MAP_FEATURES.waterBand;
  ctx.fillStyle = MAP_COLORS.water;
  ctx.fillRect(X(wb.u), 0, W - X(wb.u), H);

  // رودخانه: خط ضخیم از برکه به سمت مخالف
  ctx.strokeStyle = MAP_COLORS.river;
  ctx.lineWidth = MAP_RIVER_WIDTH * W;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  MAP_RIVER.forEach((p, i) => {
    if (i === 0) ctx.moveTo(X(p.u), Y(p.v));
    else ctx.lineTo(X(p.u), Y(p.v));
  });
  ctx.stroke();

  // برکه
  const pond = MAP_FEATURES.pond;
  ctx.fillStyle = MAP_COLORS.river;
  ctx.beginPath();
  ctx.arc(X(pond.u), Y(pond.v), pond.r * W, 0, Math.PI * 2);
  ctx.fill();

  // محدوده‌ی کمپ: دایره‌ی خط‌چین
  const camp = MAP_FEATURES.camp;
  ctx.strokeStyle = 'rgba(59,47,34,0.4)';
  ctx.setLineDash([6, 5]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(X(camp.u), Y(camp.v), camp.r * W, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // نقطه‌های دیدنی
  const dotColor = {
    hub: '#c46a2a',
    station: '#8a5a34',
    fishing: '#2f6f8f',
    npc: '#5d4a7a',
    quest: '#b8842f',
    landmark: '#3b2f22',
    water: '#2f6f8f',
    activity: '#2f8f5d',
  };
  for (const lm of MAP_LANDMARKS) {
    const cx = X(lm.u);
    const cy = Y(lm.v);
    ctx.fillStyle = dotColor[lm.kind] || MAP_COLORS.ink;
    ctx.beginPath();
    ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,250,235,0.85)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  // قاب
  ctx.strokeStyle = MAP_COLORS.ink;
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, W - 10, H - 10);
}

function useMapTexture(width = 512) {
  return useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    // نسبت نقشه (عرض/ارتفاع محدوده جهان)
    canvas.height = Math.round(width * 0.92);
    const ctx = canvas.getContext('2d');
    drawMap(ctx, canvas.width, canvas.height);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }, [width]);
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
