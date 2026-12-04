import { useRef } from 'react';
import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import VoiceBubble from './VoiceActivityIndicator';

const NEAR = 24;
const FAR = 30;
const HIDE = 34;

// نشان «بازیکن واقعی» — SVG به‌جای ایموجی تا در همه‌ی فونت‌ها یکسان دیده شود
function RealPlayerIcon({ className = '' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="8" r="3.2" />
      <path d="M5 20c0-3.3 3.1-5.6 7-5.6s7 2.3 7 5.6" />
    </svg>
  );
}

/**
 * نام‌شناور بالای سر بازیکن ریموت؛ با فاصله تا دوربین محو می‌شود
 * (اپسیتی روی DOM نوشته می‌شود، بدون re-render).
 *
 * تفاوت با NPC: این برچسب رنگ primary دارد، آیکون «بازیکن واقعی» و
 * نقطه‌ی روشنِ چشمک‌زن دارد؛ برچسب NPC تیره و بدون آیکون است.
 * (برچسب NPC همان NpcNamePlate در NPC.jsx است و دست‌نخورده می‌ماند.)
 *
 * توجه: عمداً بدون `occlude` — حالت occlude در drei برای هر Html در هر فریم
 * یک raycast بازگشتی روی کل صحنه می‌زند؛ با ۲+ بازیکن این کار FPS را از ۶۰
 * به ~۱۰ می‌رساند. محو شدن بر اساس فاصله جایگزین سبک آن است.
 */
export default function NameTag({ name, id, color, groupRef }) {
  const divRef = useRef(null);

  useFrame(({ camera }) => {
    const el = divRef.current;
    const g = groupRef?.current;
    if (!el || !g) return;
    const dx = camera.position.x - g.position.x;
    const dz = camera.position.z - g.position.z;
    const dist = Math.hypot(dx, dz);
    const opacity = dist <= NEAR ? 1 : dist >= FAR ? 0 : 1 - (dist - NEAR) / (FAR - NEAR);
    el.style.opacity = String(opacity);
    el.style.visibility = dist >= HIDE ? 'hidden' : 'visible';
  });

  return (
    <Html center position={[0, 2.15, 0]} distanceFactor={14} zIndexRange={[20, 0]}>
      <div
        ref={divRef}
        dir="auto"
        className="player-name-tag pointer-events-none flex select-none items-center gap-1.5 whitespace-nowrap rounded-full border border-primary-400/60 bg-primary-500/85 px-2.5 py-1 text-[11px] font-semibold text-white shadow-[0_2px_10px_rgba(0,0,0,0.45)] backdrop-blur-[2px]"
      >
        <span className="real-player-badge flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full bg-white/25">
          <RealPlayerIcon className="h-2.5 w-2.5" />
        </span>
        <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: color }} />
        <VoiceBubble id={id} />
        <span className="max-w-[120px] truncate">{name}</span>
      </div>
    </Html>
  );
}
