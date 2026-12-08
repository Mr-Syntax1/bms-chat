// ---------------------------------------------------------------------------
// ModernMapPanel.jsx — نقشه‌ی مدرن تمام‌صفحه (Issue 1)
//
//  • SVG برداری (crisp در هر اندازه) با پس‌زمینه‌ی شیشه‌ای و انیمیشن ورود.
//  • همان MAP_* از mapData.js که تابلوی سه‌بعدی می‌خواند → یک نقشه، دو نمای مختلف.
//  • موقعیت بازیکن محلی و بازیکنان دیگر با rAF مستقیم روی DOM/SVG به‌روز می‌شود
//    (بدون re-render هر فریم) و حرکت با میان‌یابی نرم دنبال می‌شود.
//  • زوم با چرخ موس / دکمه‌ها، جابه‌جایی با درگ، کلیک روی نشانه‌ها → کارت اطلاعات.
//  • جزئیات (آیکون/انیمیشن/مسیرها) از تنظیمات گرافیک (mapDetail) پیروی می‌کند.
// ---------------------------------------------------------------------------
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { usePlayerStore, remoteMap } from '../stores/usePlayerStore';
import {
  MAP_LANDMARKS,
  MAP_RIVER,
  MAP_RIVER_WIDTH,
  MAP_FEATURES,
  MAP_PATHS,
  MAP_BOARD_SPOT,
  KIND_EMOJI,
  KIND_TINT,
  worldToMap,
} from '../mapData';
import { getQualitySettings } from '../../lib/graphicsSettings';
import { GameIcon } from './icons';

const VIEW = 1000; // فضای داخلی SVG

// رنگ بازیکنان دیگر از نام کاربری — ثابت و قابل تشخیص
function colorForName(name = '') {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  return `hsl(${hash % 360} 72% 62%)`;
}

// ایموجی هر نشانه — چند مورد خاص (جادوگر/جنگلبان) تفکیک می‌شوند
function emojiFor(lm) {
  if (lm.key === 'npc-witch') return '🌙';
  if (lm.key === 'npc-adventurer') return '🌲';
  return KIND_EMOJI[lm.kind] || '📍';
}

// نشانه‌های تزئینی جنگل — قطعی (seeded) تا هر بار یکسان باشند
function useForestGlyphs() {
  return useMemo(() => {
    const glyphs = [];
    const state = { seed: 20261208 };
    const rand = () => {
      state.seed = (state.seed * 1664525 + 1013904223) % 4294967296;
      return state.seed / 4294967296;
    };
    const B = { minX: -112, maxX: 92, minZ: -72, maxZ: 78 };
    let guard = 0;
    while (glyphs.length < 26 && guard < 400) {
      guard += 1;
      const wx = B.minX + rand() * (B.maxX - B.minX);
      const wz = B.minZ + rand() * (B.maxZ - B.minZ);
      // داخل کمپ، ساحل یا روی رودخانه درخت تزئینی نگذار
      if (Math.hypot(wx, wz) < 24) continue;
      if (wx > 44) continue;
      const { u, v } = worldToMap(wx, wz);
      if (glyphs.some((g) => Math.hypot(g.u - u, g.v - v) < 0.045)) continue;
      glyphs.push({ u, v, s: 0.75 + rand() * 0.6 });
    }
    return glyphs;
  }, []);
}

// مولد مسیر SVG برای یک خط شکسته
const toPathD = (pts) =>
  pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${(p.u * VIEW).toFixed(1)} ${(p.v * VIEW).toFixed(1)}`).join(' ');

function Pine({ x, y, s, opacity }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={opacity}>
      <path d="M0 -14 L7 -3 L3 -3 L9 6 L-9 6 L-3 -3 L-7 -3 Z" fill="#2f5d3a" />
      <path d="M0 -14 L7 -3 L3 -3 L9 6 L0 6 Z" fill="#3d7248" />
      <rect x="-1.4" y="6" width="2.8" height="4.2" rx="1" fill="#5c4029" />
    </g>
  );
}

export default function ModernMapPanel() {
  const open = usePlayerStore((s) => s.mapOpen);
  const close = usePlayerStore((s) => s.closeMap);
  const remoteIds = usePlayerStore((s) => s.remoteIds);

  const settings = getQualitySettings();
  const detailed = settings.mapDetail !== 'basic';
  const animated = settings.mapDetail === 'detailed' || settings.mapDetail === 'ultra';

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [selected, setSelected] = useState(null); // { type:'landmark'|'player', ... }

  const playerRef = useRef(null);
  const playerArrowRef = useRef(null);
  const remoteRefs = useRef(new Map());
  const svgWrapRef = useRef(null);
  const panRef = useRef(pan);
  const zoomRef = useRef(zoom);
  const dragRef = useRef(null);

  useEffect(() => {
    panRef.current = pan;
  }, [pan]);
  useEffect(() => {
    zoomRef.current = zoom;
  }, [zoom]);

  const forest = useForestGlyphs();

  // تابلو: یک نشانه‌ی اضافه که در MAP_LANDMARKS نیست
  const landmarks = useMemo(() => {
    const board = worldToMap(MAP_BOARD_SPOT.x, MAP_BOARD_SPOT.z);
    return [
      ...MAP_LANDMARKS,
      {
        key: 'map-board',
        label: 'تابلوی نقشه',
        info: 'تابلوی چوبی کمپ — همان نقشه، این‌بار روی تخته',
        kind: 'landmark',
        emoji: '🗺️',
        tint: '#ffc66d',
        u: board.u,
        v: board.v,
      },
    ];
  }, []);

  // -------------------------------------------------------------------------
  // موقعیت‌ها: rAF با میان‌یابی — بدون re-render
  // -------------------------------------------------------------------------
  const markerPos = useRef(new Map()); // id → {u, v}

  useEffect(() => {
    if (!open) return undefined;
    let raf = 0;

    const lerp = (a, b, t) => a + (b - a) * t;

    const tick = () => {
      const local = usePlayerStore.getState().local;
      // بازیکن محلی
      const target = worldToMap(local.x, local.z);
      let pos = markerPos.current.get('local');
      if (!pos) {
        pos = { u: target.u, v: target.v };
        markerPos.current.set('local', pos);
      } else {
        pos.u = lerp(pos.u, target.u, 0.25);
        pos.v = lerp(pos.v, target.v, 0.25);
      }
      if (playerRef.current) {
        playerRef.current.setAttribute(
          'transform',
          `translate(${(pos.u * VIEW).toFixed(2)} ${(pos.v * VIEW).toFixed(2)})`
        );
      }
      if (playerArrowRef.current) {
        playerArrowRef.current.setAttribute('transform', `rotate(${((local.rot || 0) * 180) / Math.PI})`);
      }

      // بازیکنان دیگر
      for (const [id, entry] of remoteMap) {
        const t = worldToMap(entry.current.x, entry.current.z);
        let p = markerPos.current.get(id);
        if (!p) {
          p = { u: t.u, v: t.v };
          markerPos.current.set(id, p);
        } else {
          p.u = lerp(p.u, t.u, 0.2);
          p.v = lerp(p.v, t.v, 0.2);
        }
        const node = remoteRefs.current.get(id);
        if (node) {
          node.setAttribute('transform', `translate(${(p.u * VIEW).toFixed(2)} ${(p.v * VIEW).toFixed(2)})`);
        }
      }

      raf = requestAnimationFrame(tick);
    };

    // پاک‌سازی نشانه‌های بازیکنانی که رفته‌اند
    const prune = setInterval(() => {
      for (const id of markerPos.current.keys()) {
        if (id !== 'local' && !remoteMap.has(id)) markerPos.current.delete(id);
      }
    }, 2000);

    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      clearInterval(prune);
    };
  }, [open]);

  useEffect(() => {
    if (open) return;
    // ریست وضعیت نمایش فقط بعد از بسته شدن (بدون render آبشاری در حین باز بودن)
    const raf = requestAnimationFrame(() => {
      setZoom(1);
      setPan({ x: 0, y: 0 });
      setSelected(null);
      markerPos.current.clear();
    });
    return () => cancelAnimationFrame(raf);
  }, [open]);

  // ESC — در GameOverlay هم مدیریت می‌شود، این لایه برای اطمینان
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

  // زوم با چرخ موس — listener غیر passive تا preventDefault مجاز باشد
  useEffect(() => {
    if (!open) return undefined;
    const el = svgWrapRef.current;
    if (!el) return undefined;
    const onWheel = (e) => {
      e.preventDefault();
      setZoom((z) => Math.min(3, Math.max(1, z * (e.deltaY < 0 ? 1.12 : 0.89))));
      if (zoomRef.current <= 1.01) setPan({ x: 0, y: 0 });
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [open]);

  // درگ برای جابه‌جایی
  const onPointerDown = useCallback((e) => {
    if (zoomRef.current <= 1.01) return;
    if (e.target.closest?.('[data-landmark]')) return;
    dragRef.current = { x: e.clientX, y: e.clientY, pan: { ...panRef.current } };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  }, []);

  const onPointerMove = useCallback((e) => {
    const drag = dragRef.current;
    if (!drag) return;
    const max = 260 * (zoomRef.current - 1);
    setPan({
      x: Math.max(-max, Math.min(max, drag.pan.x + (e.clientX - drag.x))),
      y: Math.max(-max, Math.min(max, drag.pan.y + (e.clientY - drag.y))),
    });
  }, []);

  const onPointerUp = useCallback(() => {
    dragRef.current = null;
  }, []);

  // لیست ریموت‌ها از remoteIds (reactive) خوانده می‌شود تا آمدن/رفتن بازیکن
  // باعث re-render شود؛ موقعیت‌ها هنوز با rAF نرم به‌روز می‌شوند.
  const remotePlayers = useMemo(
    () => remoteIds.map((id) => remoteMap.get(id)).filter(Boolean),
    [remoteIds]
  );

  if (!open) return null;

  const px = (u) => u * VIEW;
  const py = (v) => v * VIEW;
  const riverD = toPathD(MAP_RIVER);

  const openLandmark = (lm) => {
    setSelected({ type: 'landmark', key: lm.key, label: lm.label, info: lm.info, emoji: lm.emoji || emojiFor(lm) });
  };

  const openPlayer = (id) => {
    const entry = remoteMap.get(id);
    if (!entry) return;
    const local = usePlayerStore.getState().local;
    const dist = Math.round(Math.hypot(entry.current.x - local.x, entry.current.z - local.z));
    setSelected({
      type: 'player',
      key: id,
      label: entry.username || 'بازیکن',
      info: `${dist} متر از تو دور است`,
      emoji: '🧑',
    });
  };

  return (
    <>
      <button
        type="button"
        aria-label="بستن نقشه"
        onClick={close}
        className="fixed inset-0 z-[100] cursor-default bg-black/60 backdrop-blur-[3px] cozy-fade-in"
      />

      <div className="fixed inset-0 z-[101] flex items-center justify-center p-3 sm:p-4">
        <div
          className="relative flex h-full w-full max-w-[640px] flex-col overflow-hidden rounded-[26px] border border-[#ffc66d]/25 bg-[#0f1424]/82 shadow-[0_30px_90px_-25px_rgba(0,0,0,0.95),0_0_0_1px_rgba(255,198,109,0.08)] backdrop-blur-2xl cozy-pop-in"
          style={{ maxHeight: '94vh' }}
        >
          {/* هاله‌ی گوشه‌ها */}
          <div className="pointer-events-none absolute -left-24 -top-24 h-64 w-64 rounded-full bg-[#3f88a8]/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -right-24 h-64 w-64 rounded-full bg-[#ff9a4d]/15 blur-3xl" />

          {/* سربرگ */}
          <div className="relative z-10 flex shrink-0 items-center justify-between border-b border-white/8 px-4 py-3">
            <div className="flex items-center gap-2 text-[14px] font-extrabold text-[#ffc66d]">
              <span
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#ffc66d]/30 bg-[#ffc66d]/10"
                aria-hidden="true"
              >
                <GameIcon name="map" className="h-4 w-4" strokeWidth={1.8} />
              </span>
              نقشه‌ی کمپ
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(1, Number((z - 0.25).toFixed(2))))}
                aria-label="کوچک‌نمایی"
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 text-lg leading-none text-[#f5ebdd]/70 hover:bg-white/10"
              >
                −
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(3, Number((z + 0.25).toFixed(2))))}
                aria-label="بزرگ‌نمایی"
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 text-lg leading-none text-[#f5ebdd]/70 hover:bg-white/10"
              >
                +
              </button>
              <button
                type="button"
                onClick={close}
                aria-label="بستن"
                className="ml-1 flex h-8 w-8 items-center justify-center rounded-xl text-[#f5ebdd]/60 hover:bg-white/10 hover:text-[#f5ebdd]"
              >
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>

          {/* خود نقشه */}
          <div className="relative z-10 flex min-h-0 flex-1 flex-col p-3">
            <div
              ref={svgWrapRef}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
              className="relative aspect-square w-full cursor-grab overflow-hidden rounded-2xl border border-white/10 bg-[#0b1220] shadow-inner active:cursor-grabbing"
              style={{ touchAction: 'none', maxHeight: 'calc(94vh - 220px)' }}
            >
              <svg viewBox={`0 0 ${VIEW} ${VIEW}`} className="absolute inset-0 h-full w-full select-none">
                <defs>
                  <linearGradient id="mp-river" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#7dd3fc" />
                    <stop offset="55%" stopColor="#3b82f6" />
                    <stop offset="100%" stopColor="#1d4ed8" />
                  </linearGradient>
                  <linearGradient id="mp-ocean" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#1e5b78" />
                    <stop offset="100%" stopColor="#0b2f45" />
                  </linearGradient>
                  <linearGradient id="mp-sand" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#e9d6a8" />
                    <stop offset="100%" stopColor="#d8bd83" />
                  </linearGradient>
                  <radialGradient id="mp-camp" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#ff9a4d" stopOpacity="0.55" />
                    <stop offset="70%" stopColor="#ff9a4d" stopOpacity="0.18" />
                    <stop offset="100%" stopColor="#ff9a4d" stopOpacity="0" />
                  </radialGradient>
                  <radialGradient id="mp-forest" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#3f6b45" stopOpacity="0.55" />
                    <stop offset="100%" stopColor="#3f6b45" stopOpacity="0" />
                  </radialGradient>
                  <pattern id="mp-waves" width="46" height="26" patternUnits="userSpaceOnUse">
                    <path d="M0 18 Q 11 10 23 18 T 46 18" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="2" />
                  </pattern>
                  <filter id="mp-glow" x="-60%" y="-60%" width="220%" height="220%">
                    <feGaussianBlur stdDeviation="7" result="b" />
                    <feMerge>
                      <feMergeNode in="b" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                  <filter id="mp-soft" x="-40%" y="-40%" width="180%" height="180%">
                    <feGaussianBlur stdDeviation="3" />
                  </filter>
                </defs>

                <g
                  transform={`translate(${VIEW / 2 + pan.x} ${VIEW / 2 + pan.y}) scale(${zoom}) translate(${-VIEW / 2} ${-VIEW / 2})`}
                >
                  {/* زمین */}
                  <rect x="0" y="0" width={VIEW} height={VIEW} fill="#17301f" />
                  <rect x="0" y="0" width={VIEW} height={VIEW} fill="url(#mp-forest)" opacity="0.8" />

                  {/* جنگل‌های تزئینی */}
                  {detailed &&
                    forest.map((g, i) => (
                      <Pine key={i} x={px(g.u)} y={py(g.v)} s={g.s} opacity={0.85} />
                    ))}

                  {/* مسیرهای خاکی */}
                  {detailed &&
                    MAP_PATHS.map((pts, i) => (
                      <path
                        key={i}
                        d={toPathD(pts)}
                        fill="none"
                        stroke="#c9a06a"
                        strokeOpacity="0.5"
                        strokeWidth="5"
                        strokeLinecap="round"
                        strokeDasharray="14 10"
                      />
                    ))}

                  {/* ساحل */}
                  <rect
                    x={px(MAP_FEATURES.sandBand.u)}
                    y="0"
                    width={px(MAP_FEATURES.sandBand.u2) - px(MAP_FEATURES.sandBand.u)}
                    height={VIEW}
                    fill="url(#mp-sand)"
                  />
                  <rect
                    x={px(MAP_FEATURES.sandBand.u)}
                    y="0"
                    width={px(MAP_FEATURES.sandBand.u2) - px(MAP_FEATURES.sandBand.u)}
                    height={VIEW}
                    fill="url(#mp-waves)"
                    opacity="0.5"
                  />

                  {/* اقیانوس */}
                  <rect
                    x={px(MAP_FEATURES.waterBand.u)}
                    y="0"
                    width={VIEW - px(MAP_FEATURES.waterBand.u)}
                    height={VIEW}
                    fill="url(#mp-ocean)"
                  />
                  <rect
                    x={px(MAP_FEATURES.waterBand.u)}
                    y="0"
                    width={VIEW - px(MAP_FEATURES.waterBand.u)}
                    height={VIEW}
                    fill="url(#mp-waves)"
                    opacity="0.28"
                  />
                  {/* فوم لبه‌ی ساحل */}
                  <line
                    x1={px(MAP_FEATURES.waterBand.u)}
                    y1="0"
                    x2={px(MAP_FEATURES.waterBand.u)}
                    y2={VIEW}
                    stroke="rgba(255,255,255,0.35)"
                    strokeWidth="3"
                    strokeDasharray="10 12"
                  />

                  {/* رودخانه: هاله + جریان */}
                  <path
                    d={riverD}
                    fill="none"
                    stroke="#3b82f6"
                    strokeOpacity="0.35"
                    strokeWidth={MAP_RIVER_WIDTH * VIEW + 16}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    filter="url(#mp-soft)"
                  />
                  <path
                    d={riverD}
                    fill="none"
                    stroke="url(#mp-river)"
                    strokeWidth={MAP_RIVER_WIDTH * VIEW}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d={riverD}
                    fill="none"
                    stroke="rgba(255,255,255,0.30)"
                    strokeWidth={MAP_RIVER_WIDTH * VIEW * 0.22}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeDasharray="26 34"
                  />

                  {/* برکه */}
                  <circle
                    cx={px(MAP_FEATURES.pond.u)}
                    cy={py(MAP_FEATURES.pond.v)}
                    r={MAP_FEATURES.pond.r * VIEW}
                    fill="url(#mp-ocean)"
                    stroke="rgba(255,255,255,0.22)"
                    strokeWidth="2"
                  />

                  {/* کمپ */}
                  <circle
                    cx={px(MAP_FEATURES.camp.u)}
                    cy={py(MAP_FEATURES.camp.v)}
                    r={MAP_FEATURES.camp.r * VIEW * 1.45}
                    fill="url(#mp-camp)"
                  />
                  <circle
                    cx={px(MAP_FEATURES.camp.u)}
                    cy={py(MAP_FEATURES.camp.v)}
                    r={MAP_FEATURES.camp.r * VIEW}
                    fill="none"
                    stroke="rgba(255,198,109,0.5)"
                    strokeWidth="2.5"
                    strokeDasharray="12 9"
                  />

                  {/* نشانه‌ها */}
                  {landmarks.map((lm) => {
                    const tint = lm.tint || KIND_TINT[lm.kind] || '#ffd166';
                    return (
                      <g
                        key={lm.key}
                        data-landmark="1"
                        transform={`translate(${px(lm.u)} ${py(lm.v)})`}
                        className="cursor-pointer"
                        onClick={(e) => {
                          e.stopPropagation();
                          openLandmark(lm);
                        }}
                      >
                        <circle r="26" fill={tint} opacity="0.16" />
                        {detailed ? (
                          <>
                            <circle r="16" fill={tint} opacity="0.9" filter="url(#mp-glow)" />
                            <text
                              y="6"
                              textAnchor="middle"
                              fontSize="19"
                              style={{ pointerEvents: 'none' }}
                            >
                              {lm.emoji || emojiFor(lm)}
                            </text>
                          </>
                        ) : (
                          <circle r="9" fill={tint} stroke="#fff8ec" strokeWidth="2" />
                        )}
                      </g>
                    );
                  })}

                  {/* بازیکنان دیگر */}
                  {remotePlayers.map((entry) => (
                    <g
                      key={entry.id}
                      ref={(node) => {
                        if (node) remoteRefs.current.set(entry.id, node);
                        else remoteRefs.current.delete(entry.id);
                      }}
                      transform={`translate(${px(worldToMap(entry.current.x, entry.current.z).u)} ${py(
                        worldToMap(entry.current.x, entry.current.z).v
                      )})`}
                      className="cursor-pointer"
                      onClick={(e) => {
                        e.stopPropagation();
                        openPlayer(entry.id);
                      }}
                    >
                      <circle r="11" fill={colorForName(entry.username)} opacity="0.9" stroke="#0b1220" strokeWidth="2" />
                    </g>
                  ))}

                  {/* بازیکن محلی */}
                  <g ref={playerRef} transform={`translate(${px(worldToMap(usePlayerStore.getState().local.x, usePlayerStore.getState().local.z).u)} ${py(worldToMap(usePlayerStore.getState().local.x, usePlayerStore.getState().local.z).v)})`}>
                    {animated && (
                      <circle r="14" fill="rgba(101,245,160,0.35)" filter="url(#mp-glow)">
                        <animate attributeName="r" values="14;22;14" dur="2s" repeatCount="indefinite" />
                      </circle>
                    )}
                    <circle r="12" fill="#22c55e" stroke="#eafff2" strokeWidth="2.5" />
                    <g ref={playerArrowRef}>
                      <path d="M0 -16 L7 -5 L0 -8 L-7 -5 Z" fill="#eafff2" />
                    </g>
                  </g>
                </g>
              </svg>

              {/* کارت اطلاعات نشانه‌ی انتخاب‌شده */}
              {selected && (
                <div className="absolute inset-x-3 bottom-3 z-10 flex items-start gap-2 rounded-2xl border border-white/12 bg-[#0b1220]/92 p-2.5 backdrop-blur-md cozy-fade-in">
                  <span className="mt-0.5 text-lg leading-none" aria-hidden="true">
                    {selected.emoji}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-[11.5px] font-bold text-[#ffc66d]">{selected.label}</div>
                    <div className="text-[10px] leading-relaxed text-[#f5ebdd]/65">
                      {selected.info || 'نقطه‌ی دیدنی کمپ'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelected(null)}
                    aria-label="بستن اطلاعات"
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-[#f5ebdd]/45 hover:bg-white/10 hover:text-[#f5ebdd]"
                  >
                    ✕
                  </button>
                </div>
              )}
            </div>

            {/* راهنمای نمادها */}
            <div className="mt-2.5 shrink-0">
              <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5">
                {[
                  { e: '🔥', t: 'کمپ' },
                  { e: '🍳', t: 'آشپزی' },
                  { e: '🎣', t: 'ماهیگیری' },
                  { e: '🏐', t: 'والیبال' },
                  { e: '🏖️', t: 'ساحل' },
                  { e: '🌲', t: 'جنگل' },
                  { e: '🌙', t: 'جادوگر مهتاب' },
                  { e: '🗺️', t: 'تابلوی نقشه' },
                  { e: '⛺', t: 'چادرها' },
                ].map((item) => (
                  <span key={item.t} className="flex items-center gap-1 text-[9.5px] text-[#f5ebdd]/65">
                    <span className="text-[12px] leading-none" aria-hidden="true">
                      {item.e}
                    </span>
                    {item.t}
                  </span>
                ))}
              </div>
              <p className="mt-2 text-center text-[9.5px] leading-relaxed text-[#f5ebdd]/40">
                دایره‌ی سبز جای تو را نشان می‌دهد. برای بستن ESC را بزن.
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
