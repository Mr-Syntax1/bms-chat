// ---------------------------------------------------------------------------
// MapPanel.jsx — پنل تمام‌صفحه‌ی نقشه‌ی کمپ (Issue 3)
//
//  از همان MAP_LANDMARKS / MAP_RIVER / MAP_FEATURES می‌خواند که تابلوی سه‌بعدی
//  استفاده می‌کند، تا هر دو یک نقشه را نشان دهند. با E روی تابلو باز و با ESC بسته
//  می‌شود. موقعیت بازیکن محلی به‌صورت زنده روی نقشه دیده می‌شود.
// ---------------------------------------------------------------------------
import { useEffect, useRef } from 'react';
import { usePlayerStore } from '../stores/usePlayerStore';
import {
  MAP_LANDMARKS,
  MAP_RIVER,
  MAP_FEATURES,
  MAP_RIVER_WIDTH,
  MAP_COLORS,
  worldToMap,
} from '../mapData';
import { GameIcon } from './icons';

const KIND_ICON = {
  hub: 'flame',
  station: 'pan',
  fishing: 'rod',
  npc: 'person',
  quest: 'key',
  landmark: 'lantern',
  water: 'fish',
  activity: 'dance',
};

const KIND_COLOR = {
  hub: '#e07a2a',
  station: '#b07a44',
  fishing: '#3f88a8',
  npc: '#8a74b0',
  quest: '#c99a3a',
  landmark: '#5a4a38',
  water: '#3f88a8',
  activity: '#3fa06a',
};

export default function MapPanel() {
  const open = usePlayerStore((s) => s.mapOpen);
  const close = usePlayerStore((s) => s.closeMap);
  const playerDotRef = useRef(null);

  // موقعیت بازیکن را با rAF مستقیم روی DOM می‌نویسیم (بدون re-render)
  useEffect(() => {
    if (!open) return undefined;
    let raf = 0;
    const tick = () => {
      const dot = playerDotRef.current;
      if (dot) {
        const { x, z } = usePlayerStore.getState().local;
        const { u, v } = worldToMap(x, z);
        dot.style.left = `${Math.max(0, Math.min(1, u)) * 100}%`;
        dot.style.top = `${Math.max(0, Math.min(1, v)) * 100}%`;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.code === 'Escape') {
        e.stopPropagation();
        close();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [open, close]);

  if (!open) return null;

  const W = 100;
  const H = 100;

  const riverPath = MAP_RIVER.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.u * W} ${p.v * H}`).join(' ');

  return (
    <>
      <button
        type="button"
        aria-label="بستن نقشه"
        onClick={close}
        className="fixed inset-0 z-[100] cursor-default bg-black/55 backdrop-blur-[2px] cozy-fade-in"
      />

      <div className="fixed inset-0 z-[101] flex items-center justify-center p-4">
        <div className="w-full max-w-[560px] overflow-hidden rounded-2xl border border-[#b8842f]/40 bg-[#171426]/96 shadow-[0_24px_80px_-20px_rgba(0,0,0,0.95)] backdrop-blur-xl cozy-pop-in">
          {/* سربرگ */}
          <div className="flex items-center justify-between border-b border-white/10 px-4 py-2.5">
            <div className="flex items-center gap-2 text-[13px] font-bold text-[#ffc66d]">
              <GameIcon name="map" className="h-4 w-4" strokeWidth={1.8} />
              نقشه‌ی کمپ
            </div>
            <button
              type="button"
              onClick={close}
              aria-label="بستن"
              className="flex h-7 w-7 items-center justify-center rounded-lg text-[#f5ebdd]/60 hover:bg-white/10 hover:text-[#f5ebdd]"
            >
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* خود نقشه */}
          <div className="p-3">
            <div className="relative aspect-[1/0.92] w-full overflow-hidden rounded-xl border-2 border-[#5a4030] shadow-inner">
              <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
                {/* کاغذ */}
                <rect x="0" y="0" width={W} height={H} fill={MAP_COLORS.parchment} />
                {/* ساحل و آب */}
                <rect
                  x={MAP_FEATURES.sandBand.u * W}
                  y="0"
                  width={(MAP_FEATURES.sandBand.u2 - MAP_FEATURES.sandBand.u) * W}
                  height={H}
                  fill={MAP_COLORS.sand}
                />
                <rect
                  x={MAP_FEATURES.waterBand.u * W}
                  y="0"
                  width={W - MAP_FEATURES.waterBand.u * W}
                  height={H}
                  fill={MAP_COLORS.water}
                />
                {/* رودخانه */}
                <path
                  d={riverPath}
                  fill="none"
                  stroke={MAP_COLORS.river}
                  strokeWidth={MAP_RIVER_WIDTH * W}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
                {/* برکه */}
                <circle
                  cx={MAP_FEATURES.pond.u * W}
                  cy={MAP_FEATURES.pond.v * H}
                  r={MAP_FEATURES.pond.r * W}
                  fill={MAP_COLORS.river}
                />
                {/* محدوده‌ی کمپ */}
                <circle
                  cx={MAP_FEATURES.camp.u * W}
                  cy={MAP_FEATURES.camp.v * H}
                  r={MAP_FEATURES.camp.r * W}
                  fill="none"
                  stroke="rgba(59,47,34,0.45)"
                  strokeWidth="0.6"
                  strokeDasharray="2 1.6"
                />
                {/* نقاط دیدنی */}
                {MAP_LANDMARKS.map((lm) => (
                  <circle
                    key={lm.key}
                    cx={lm.u * W}
                    cy={lm.v * H}
                    r="1.5"
                    fill={KIND_COLOR[lm.kind] || MAP_COLORS.ink}
                    stroke="rgba(255,250,235,0.9)"
                    strokeWidth="0.5"
                  />
                ))}
              </svg>

              {/* دایره‌ی بازیکن (بالای SVG، با rAF به‌روز می‌شود) */}
              <div
                ref={playerDotRef}
                className="pointer-events-none absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-[#65F5A0] shadow-[0_0_10px_rgba(101,245,160,0.9)]"
                style={{ left: '50%', top: '50%' }}
              />
            </div>

            {/* راهنمای نمادها */}
            <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1.5 sm:grid-cols-4">
              {[
                { kind: 'hub', label: 'کمپ' },
                { kind: 'station', label: 'آشپزی' },
                { kind: 'fishing', label: 'ماهیگیری' },
                { kind: 'npc', label: 'NPCها' },
                { kind: 'quest', label: 'گنج' },
                { kind: 'landmark', label: 'دیدنی' },
                { kind: 'water', label: 'آب' },
                { kind: 'activity', label: 'فعالیت' },
              ].map((item) => (
                <div key={item.kind} className="flex items-center gap-1.5 text-[10px] text-[#f5ebdd]/70">
                  <span
                    className="flex h-4 w-4 items-center justify-center rounded-full text-[#171426]"
                    style={{ background: KIND_COLOR[item.kind] }}
                  >
                    <GameIcon name={KIND_ICON[item.kind]} className="h-2.5 w-2.5" strokeWidth={2.4} />
                  </span>
                  {item.label}
                </div>
              ))}
            </div>

            <p className="mt-2 text-[10px] text-[#f5ebdd]/45">
              دایره‌ی سبز جای تو را نشان می‌دهد. برای بستن ESC را بزن.
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
