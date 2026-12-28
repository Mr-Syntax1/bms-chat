import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

const MAX_AVATAR_BYTES = 5 * 1024 * 1024;
const MIN_ZOOM = 1;
const MAX_ZOOM = 4;
const OUTPUT_SIZE = 512;

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function computeStageSize() {
  if (typeof window === 'undefined') return 280;
  const width = window.innerWidth - 56;
  const height = window.innerHeight - 330;
  return Math.max(200, Math.min(340, Math.min(width, height)));
}

function loadImageElement(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('محتوای فایل یک تصویر معتبر نیست.'));
    img.src = url;
  });
}

function Icon({ path, className = 'w-5 h-5', strokeWidth = 2 }) {
  return (
    <svg
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path strokeLinecap="round" strokeLinejoin="round" d={path} />
    </svg>
  );
}

const ICONS = {
  close: 'M6 18L18 6M6 6l12 12',
  minus: 'M5 12h14',
  plus: 'M12 5v14M5 12h14',
  reset: 'M4 4v6h6M20 20v-6h-6M5.5 15a7 7 0 0012 2M18.5 9a7 7 0 00-12-2',
  up: 'M12 19V5M5 12l7-7 7 7',
  down: 'M12 5v14M19 12l-7 7-7-7',
  left: 'M19 12H5M12 19l-7-7 7-7',
  right: 'M5 12h14M12 5l7 7-7 7',
};

export default function AvatarCropEditor({ file, onCancel, onApply, uploading = false }) {
  const [stageSize, setStageSize] = useState(computeStageSize);
  const [source, setSource] = useState(null);
  const [dims, setDims] = useState(null);
  const [decoding, setDecoding] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [applying, setApplying] = useState(false);
  const [applyError, setApplyError] = useState('');

  const sourceRef = useRef(null);
  const canvasRef = useRef(null);
  const pointersRef = useRef(new Map());
  const dragRef = useRef(null);
  const pinchRef = useRef(null);
  const zoomRef = useRef(1);
  const offsetRef = useRef({ x: 0, y: 0 });

  const busy = applying || uploading;

  // Decode the selected file once, honoring EXIF orientation.
  useEffect(() => {
    let cancelled = false;
    let objectUrl = null;

    const release = () => {
      const current = sourceRef.current;
      sourceRef.current = null;
      if (current && typeof current.close === 'function') {
        try { current.close(); } catch { /* ignore */ }
      }
    };

    release();
    pointersRef.current.clear();
    dragRef.current = null;
    pinchRef.current = null;
    zoomRef.current = 1;
    offsetRef.current = { x: 0, y: 0 };

    const run = async () => {
      try {
        if (!file) throw new Error('فایلی انتخاب نشده است.');
        if (!file.type || !file.type.startsWith('image/')) {
          throw new Error('لطفاً یک فایل تصویری انتخاب کنید.');
        }
        if (file.size > MAX_AVATAR_BYTES) {
          throw new Error('حجم تصویر نباید بیشتر از ۵ مگابایت باشد.');
        }
        if (file.size === 0) {
          throw new Error('فایل تصویر خالی است.');
        }

        let decoded = null;
        if (typeof createImageBitmap === 'function') {
          try {
            decoded = await createImageBitmap(file, { imageOrientation: 'from-image' });
          } catch {
            decoded = null;
          }
        }
        if (!decoded) {
          objectUrl = URL.createObjectURL(file);
          decoded = await loadImageElement(objectUrl);
        }
        if (cancelled) {
          if (decoded && typeof decoded.close === 'function') {
            try { decoded.close(); } catch { /* ignore */ }
          }
          return;
        }

        const width = decoded.width || decoded.naturalWidth || 0;
        const height = decoded.height || decoded.naturalHeight || 0;
        if (!width || !height) throw new Error('ابعاد تصویر نامعتبر است.');
        if (width < 16 || height < 16) throw new Error('ابعاد تصویر بسیار کوچک است.');

        sourceRef.current = decoded;
        setSource(decoded);
        setDims({ width, height });
      } catch (err) {
        if (!cancelled) setLoadError(err?.message || 'بارگذاری تصویر ناموفق بود.');
      } finally {
        if (!cancelled) setDecoding(false);
      }
    };

    run();

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      release();
    };
  }, [file]);

  useEffect(() => {
    const onResize = () => setStageSize(computeStageSize());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && !busy) onCancel?.();
    };
    window.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [busy, onCancel]);

  const boundsFor = useCallback((z) => {
    if (!dims) return { maxX: 0, maxY: 0 };
    const base = Math.max(stageSize / dims.width, stageSize / dims.height);
    const dispW = dims.width * base * z;
    const dispH = dims.height * base * z;
    return {
      maxX: Math.max(0, (dispW - stageSize) / 2),
      maxY: Math.max(0, (dispH - stageSize) / 2),
    };
  }, [dims, stageSize]);

  const clampOffset = useCallback((next, z) => {
    const { maxX, maxY } = boundsFor(z);
    return {
      x: clamp(next.x, -maxX, maxX),
      y: clamp(next.y, -maxY, maxY),
    };
  }, [boundsFor]);

  const applyTransform = useCallback((nextZoom, nextOffset) => {
    const z = clamp(Number.isFinite(nextZoom) ? nextZoom : 1, MIN_ZOOM, MAX_ZOOM);
    const clamped = clampOffset(nextOffset, z);
    zoomRef.current = z;
    offsetRef.current = clamped;
    setZoom(z);
    setOffset(clamped);
  }, [clampOffset]);

  const zoomTo = useCallback((target) => {
    const z = clamp(target, MIN_ZOOM, MAX_ZOOM);
    const ratio = z / zoomRef.current;
    applyTransform(z, {
      x: offsetRef.current.x * ratio,
      y: offsetRef.current.y * ratio,
    });
  }, [applyTransform]);

  const resetTransform = useCallback(() => {
    applyTransform(1, { x: 0, y: 0 });
  }, [applyTransform]);

  const moveBy = useCallback((dx, dy) => {
    applyTransform(zoomRef.current, {
      x: offsetRef.current.x + dx,
      y: offsetRef.current.y + dy,
    });
  }, [applyTransform]);

  // Keep the image covering the crop square when the viewport resizes.
  useEffect(() => {
    if (!dims) return;
    const next = clampOffset(offsetRef.current, zoomRef.current);
    if (next.x !== offsetRef.current.x || next.y !== offsetRef.current.y) {
      offsetRef.current = next;
      setOffset(next);
    }
  }, [dims, stageSize, clampOffset]);

  // Draw the live preview.
  useEffect(() => {
    if (!source || !dims) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pixelSize = Math.round(stageSize * dpr);
    if (canvas.width !== pixelSize || canvas.height !== pixelSize) {
      canvas.width = pixelSize;
      canvas.height = pixelSize;
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#09090d';
    ctx.fillRect(0, 0, stageSize, stageSize);

    const base = Math.max(stageSize / dims.width, stageSize / dims.height);
    const scale = base * zoom;
    const dispW = dims.width * scale;
    const dispH = dims.height * scale;
    const left = (stageSize - dispW) / 2 + offset.x;
    const top = (stageSize - dispH) / 2 + offset.y;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(source, left, top, dispW, dispH);
  }, [source, dims, stageSize, zoom, offset]);

  const handlePointerDown = (e) => {
    if (decoding || busy || !source) return;
    e.preventDefault();
    try { e.currentTarget.setPointerCapture?.(e.pointerId); } catch { /* ignore */ }
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointersRef.current.size === 1) {
      dragRef.current = {
        startX: e.clientX,
        startY: e.clientY,
        startOffset: { ...offsetRef.current },
      };
      setDragging(true);
    } else if (pointersRef.current.size === 2) {
      const pts = [...pointersRef.current.values()];
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      pinchRef.current = {
        startDist: Math.max(dist, 1),
        startZoom: zoomRef.current,
        startOffset: { ...offsetRef.current },
      };
      dragRef.current = null;
    }
  };

  const handlePointerMove = (e) => {
    const pointer = pointersRef.current.get(e.pointerId);
    if (!pointer) return;
    pointer.x = e.clientX;
    pointer.y = e.clientY;

    if (pointersRef.current.size === 2 && pinchRef.current) {
      const pts = [...pointersRef.current.values()];
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const pinch = pinchRef.current;
      const targetZoom = clamp(pinch.startZoom * (dist / pinch.startDist), MIN_ZOOM, MAX_ZOOM);
      const ratio = targetZoom / pinch.startZoom;
      applyTransform(targetZoom, {
        x: pinch.startOffset.x * ratio,
        y: pinch.startOffset.y * ratio,
      });
      return;
    }

    if (pointersRef.current.size === 1 && dragRef.current) {
      const drag = dragRef.current;
      applyTransform(zoomRef.current, {
        x: drag.startOffset.x + (e.clientX - drag.startX),
        y: drag.startOffset.y + (e.clientY - drag.startY),
      });
    }
  };

  const handlePointerUp = (e) => {
    pointersRef.current.delete(e.pointerId);
    try { e.currentTarget.releasePointerCapture?.(e.pointerId); } catch { /* ignore */ }

    if (pointersRef.current.size < 2) pinchRef.current = null;

    if (pointersRef.current.size === 1) {
      const [pt] = [...pointersRef.current.values()];
      dragRef.current = {
        startX: pt.x,
        startY: pt.y,
        startOffset: { ...offsetRef.current },
      };
    } else if (pointersRef.current.size === 0) {
      dragRef.current = null;
      setDragging(false);
    }
  };

  const handleStageKeyDown = (e) => {
    if (busy || !source) return;
    const step = e.shiftKey ? 32 : 14;
    if (e.key === 'ArrowUp') { e.preventDefault(); moveBy(0, -step); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); moveBy(0, step); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); moveBy(-step, 0); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); moveBy(step, 0); }
    else if (e.key === '+' || e.key === '=') { e.preventDefault(); zoomTo(zoomRef.current + 0.15); }
    else if (e.key === '-') { e.preventDefault(); zoomTo(zoomRef.current - 0.15); }
    else if (e.key === '0') { e.preventDefault(); resetTransform(); }
  };

  const createCroppedBlob = async () => {
    if (!source || !dims) throw new Error('تصویر آماده نیست.');
    const base = Math.max(stageSize / dims.width, stageSize / dims.height);
    const scale = base * zoomRef.current;
    const dispW = dims.width * scale;
    const dispH = dims.height * scale;
    const left = (stageSize - dispW) / 2 + offsetRef.current.x;
    const top = (stageSize - dispH) / 2 + offsetRef.current.y;
    const srcSize = stageSize / scale;
    const srcX = clamp(-left / scale, 0, Math.max(0, dims.width - srcSize));
    const srcY = clamp(-top / scale, 0, Math.max(0, dims.height - srcSize));

    const canvas = document.createElement('canvas');
    canvas.width = OUTPUT_SIZE;
    canvas.height = OUTPUT_SIZE;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('پردازش تصویر در این مرورگر ممکن نیست.');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.fillStyle = '#0b0b10';
    ctx.fillRect(0, 0, OUTPUT_SIZE, OUTPUT_SIZE);
    ctx.drawImage(source, srcX, srcY, srcSize, srcSize, 0, 0, OUTPUT_SIZE, OUTPUT_SIZE);

    const toBlob = (type, quality) => new Promise((resolve) => canvas.toBlob(resolve, type, quality));
    let blob = await toBlob('image/webp', 0.92);
    if (!blob) blob = await toBlob('image/jpeg', 0.9);
    if (!blob) throw new Error('ذخیره‌ی تصویر برش‌خورده ناموفق بود.');
    return blob;
  };

  const handleApply = async () => {
    if (!source || busy) return;
    setApplying(true);
    setApplyError('');
    try {
      const blob = await createCroppedBlob();
      await onApply?.(blob);
    } catch (err) {
      setApplyError(err?.message || 'ذخیره‌ی تصویر ناموفق بود.');
    } finally {
      setApplying(false);
    }
  };

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="avatar-editor-root fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="تنظیم تصویر پروفایل"
    >
      <div
        className="avatar-editor-backdrop absolute inset-0 bg-black/70 backdrop-blur-md"
        onClick={() => { if (!busy) onCancel?.(); }}
      />

      <div className="avatar-editor-panel relative w-full max-w-md max-h-[calc(100dvh-1.5rem)] overflow-y-auto rounded-3xl bg-[#101014] ring-1 ring-white/[0.09] shadow-2xl shadow-black/60">
        <header className="flex items-center justify-between gap-3 px-5 pt-5 pb-3 sm:px-6">
          <div className="min-w-0">
            <h2 className="text-base font-bold text-surface-50">تنظیم تصویر پروفایل</h2>
            <p className="mt-0.5 text-[11px] leading-5 text-surface-500">
              تصویر را بکشید یا بزرگ‌نمایی کنید تا داخل دایره دقیقاً همان چیزی باشد که نمایش داده می‌شود.
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            aria-label="بستن"
            className="shrink-0 grid place-items-center w-10 h-10 rounded-full text-surface-400 hover:text-surface-50 hover:bg-white/[0.06] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
          >
            <Icon path={ICONS.close} className="w-[18px] h-[18px]" />
          </button>
        </header>

        <div className="px-5 sm:px-6 pb-5 sm:pb-6">
          <div className="flex justify-center">
            <div
              className="relative rounded-[28px] overflow-hidden bg-black/50 ring-1 ring-white/[0.08] shadow-inner"
              style={{ width: stageSize, height: stageSize, touchAction: 'none' }}
              tabIndex={0}
              role="application"
              aria-label="ناحیه برش تصویر"
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              onKeyDown={handleStageKeyDown}
            >
              {source && (
                <canvas
                  ref={canvasRef}
                  className={`block w-full h-full ${dragging ? 'cursor-grabbing' : 'cursor-grab'}`}
                  style={{ width: stageSize, height: stageSize }}
                />
              )}

              {/* Dim everything outside the circular crop */}
              {source && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background: 'rgba(0,0,0,0.62)',
                    WebkitMaskImage: `radial-gradient(circle ${stageSize / 2}px at center, transparent calc(100% - 1px), #000 100%)`,
                    maskImage: `radial-gradient(circle ${stageSize / 2}px at center, transparent calc(100% - 1px), #000 100%)`,
                  }}
                />
              )}

              {source && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-full border-2 border-white/90 shadow-[0_0_0_1px_rgba(0,0,0,0.35),inset_0_0_24px_rgba(0,0,0,0.18)]"
                />
              )}

              {(decoding || applying || uploading) && !loadError && (
                <div className="absolute inset-0 grid place-items-center bg-black/45">
                  <span
                    className="inline-flex flex-col items-center gap-2 text-[11px] font-medium text-white/85"
                    role="status"
                    aria-live="polite"
                  >
                    <span className="w-8 h-8 rounded-full border-2 border-white/25 border-t-white animate-spin" />
                    {busy ? 'در حال ذخیره‌ی تصویر…' : 'در حال آماده‌سازی تصویر…'}
                  </span>
                </div>
              )}

              {loadError && !decoding && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/75 px-5 text-center">
                  <span className="grid place-items-center w-11 h-11 rounded-2xl bg-red-500/15 text-red-300">
                    <Icon path="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" className="w-5 h-5" />
                  </span>
                  <p className="text-xs leading-6 text-red-200">{loadError}</p>
                </div>
              )}
            </div>
          </div>

          {!loadError && (
            <>
              <div className="mt-4 flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => zoomTo(zoomRef.current - 0.15)}
                  disabled={busy || decoding || !source || zoom <= MIN_ZOOM}
                  aria-label="کوچک‌نمایی"
                  className="grid place-items-center w-10 h-10 shrink-0 rounded-xl bg-white/[0.05] text-surface-200 ring-1 ring-white/10 hover:bg-white/[0.09] active:scale-95 transition-all cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
                >
                  <Icon path={ICONS.minus} className="w-[18px] h-[18px]" />
                </button>

                <input
                  type="range"
                  min={MIN_ZOOM}
                  max={MAX_ZOOM}
                  step={0.01}
                  value={zoom}
                  onChange={(e) => zoomTo(Number(e.target.value))}
                  disabled={busy || decoding || !source}
                  aria-label="بزرگ‌نمایی تصویر"
                  className="flex-1 min-w-0 h-1.5 rounded-full accent-primary-400 cursor-pointer disabled:opacity-40"
                />

                <button
                  type="button"
                  onClick={() => zoomTo(zoomRef.current + 0.15)}
                  disabled={busy || decoding || !source || zoom >= MAX_ZOOM}
                  aria-label="بزرگ‌نمایی"
                  className="grid place-items-center w-10 h-10 shrink-0 rounded-xl bg-white/[0.05] text-surface-200 ring-1 ring-white/10 hover:bg-white/[0.09] active:scale-95 transition-all cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
                >
                  <Icon path={ICONS.plus} className="w-[18px] h-[18px]" />
                </button>
              </div>

              <div className="mt-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-1.5">
                  {[
                    { dir: 'right', icon: ICONS.right, label: 'جابه‌جایی به راست', dx: 18, dy: 0 },
                    { dir: 'left', icon: ICONS.left, label: 'جابه‌جایی به چپ', dx: -18, dy: 0 },
                    { dir: 'up', icon: ICONS.up, label: 'جابه‌جایی به بالا', dx: 0, dy: -18 },
                    { dir: 'down', icon: ICONS.down, label: 'جابه‌جایی به پایین', dx: 0, dy: 18 },
                  ].map((item) => (
                    <button
                      key={item.dir}
                      type="button"
                      onClick={() => moveBy(item.dx, item.dy)}
                      disabled={busy || decoding || !source}
                      aria-label={item.label}
                      title={item.label}
                      className="grid place-items-center w-10 h-10 rounded-xl bg-white/[0.04] text-surface-300 ring-1 ring-white/[0.07] hover:bg-white/[0.08] hover:text-surface-50 active:scale-95 transition-all cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
                    >
                      <Icon path={item.icon} className="w-[17px] h-[17px]" />
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={resetTransform}
                  disabled={busy || decoding || !source}
                  className="inline-flex items-center gap-1.5 rounded-xl px-3 h-10 text-xs font-medium text-surface-300 bg-white/[0.04] ring-1 ring-white/[0.07] hover:bg-white/[0.08] hover:text-surface-50 transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
                >
                  <Icon path={ICONS.reset} className="w-4 h-4" />
                  بازنشانی
                </button>
              </div>

              <div className="mt-2 flex items-center justify-between px-1 text-[10px] text-surface-600">
                <span>کشیدن با ماوس یا لمس · دو انگشت برای بزرگ‌نمایی</span>
                <span dir="ltr" className="tabular-nums">{Math.round(zoom * 100)}%</span>
              </div>
            </>
          )}

          {applyError && (
            <p role="alert" className="mt-3 rounded-xl bg-red-500/10 px-3 py-2 text-xs leading-6 text-red-300 ring-1 ring-red-500/20">
              {applyError}
            </p>
          )}

          <div className="mt-5 flex flex-col-reverse sm:flex-row gap-2">
            <button
              type="button"
              onClick={onCancel}
              disabled={busy}
              className="inline-flex items-center justify-center gap-2 rounded-xl px-4 h-11 sm:h-10 text-sm font-semibold text-surface-200 bg-white/[0.05] ring-1 ring-white/10 hover:bg-white/[0.09] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
            >
              انصراف
            </button>
            <button
              type="button"
              onClick={handleApply}
              disabled={busy || decoding || !source || Boolean(loadError)}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-4 h-11 sm:h-10 text-sm font-semibold text-white bg-linear-to-br from-primary-500 to-primary-600 shadow-lg shadow-primary-500/25 ring-1 ring-primary-400/40 hover:shadow-primary-500/40 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-45 disabled:pointer-events-none focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-300"
            >
              {busy ? (
                <>
                  <span className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                  در حال ذخیره…
                </>
              ) : (
                'تأیید و ذخیره'
              )}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
