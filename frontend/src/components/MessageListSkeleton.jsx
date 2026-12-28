import { useEffect, useRef, useState } from 'react';

const MIN_ROWS = 5;
const MAX_ROWS = 14;

function computeRows(height) {
  const safeHeight = Number.isFinite(height) && height > 0 ? height : 640;
  return Math.max(MIN_ROWS, Math.min(MAX_ROWS, Math.ceil(safeHeight / 86) + 1));
}

// Varied conversation groups: same-sender bursts, short/long messages,
// image/file attachments and outgoing bubbles.
const TEMPLATES = [
  {
    side: 'in',
    avatar: true,
    nameWidth: 66,
    bubbles: [
      { width: 54, lines: [96, 72] },
      { width: 36, lines: [86] },
    ],
  },
  {
    side: 'out',
    bubbles: [{ width: 44, lines: [88] }],
  },
  {
    side: 'in',
    avatar: true,
    nameWidth: 48,
    bubbles: [{ width: 64, lines: [98, 84, 56] }],
  },
  {
    side: 'out',
    bubbles: [
      { width: 58, lines: [94, 66] },
      { width: 32, lines: [78] },
    ],
  },
  {
    side: 'in',
    avatar: true,
    nameWidth: 82,
    bubbles: [{ width: 58, attachment: 'image', lines: [62] }],
  },
  {
    side: 'in',
    avatar: false,
    bubbles: [{ width: 28, lines: [74] }],
  },
  {
    side: 'out',
    bubbles: [{ width: 62, lines: [96, 52] }],
  },
  {
    side: 'in',
    avatar: true,
    nameWidth: 54,
    bubbles: [{ width: 56, attachment: 'file' }],
  },
  {
    side: 'in',
    avatar: false,
    bubbles: [
      { width: 42, lines: [82] },
      { width: 60, lines: [96, 68] },
      { width: 30, lines: [70] },
    ],
  },
  {
    side: 'out',
    bubbles: [{ width: 36, attachment: 'image', lines: [48] }],
  },
  {
    side: 'in',
    avatar: true,
    nameWidth: 70,
    bubbles: [{ width: 48, lines: [92] }],
  },
  {
    side: 'out',
    bubbles: [
      { width: 40, lines: [86] },
      { width: 52, lines: [94, 60] },
    ],
  },
];

function Bar({ className = '', style }) {
  return (
    <span
      className={`msg-skeleton-shimmer block rounded-full ${className}`}
      style={style}
    />
  );
}

export default function MessageListSkeleton({ dense = false }) {
  const rootRef = useRef(null);
  const [rows, setRows] = useState(() =>
    computeRows(typeof window !== 'undefined' ? window.innerHeight : 640)
  );

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return undefined;
    const target = el.parentElement || el;
    if (typeof ResizeObserver === 'undefined') return undefined;

    const observer = new ResizeObserver(() => {
      const height = target.clientHeight || window.innerHeight || 640;
      const next = computeRows(height);
      setRows((prev) => (prev === next ? prev : next));
    });
    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  const visibleRows = dense ? Math.min(rows, 8) : rows;

  return (
    <div
      ref={rootRef}
      className="flex h-full min-h-[280px] flex-col gap-3.5 sm:gap-4 overflow-hidden py-2"
      aria-hidden="true"
    >
      <div className="flex justify-center pb-1">
        <Bar className="h-5 w-24 opacity-70" />
      </div>

      {Array.from({ length: visibleRows }, (_, i) => {
        const template = TEMPLATES[i % TEMPLATES.length];
        const isOut = template.side === 'out';
        const delay = `${(i % 6) * 90}ms`;

        return (
          <div
            key={i}
            className={`flex gap-2.5 ${isOut ? 'justify-end' : 'justify-start'}`}
          >
            {!isOut && (
              <div className="w-10 shrink-0 pt-0.5">
                {template.avatar ? (
                  <Bar className="h-10 w-10 rounded-full" style={{ animationDelay: delay }} />
                ) : (
                  <span className="block h-10 w-10" />
                )}
              </div>
            )}

            <div
              className={`flex min-w-0 max-w-[82%] flex-col gap-1.5 ${
                isOut ? 'items-end' : 'items-start'
              }`}
            >
              {template.nameWidth ? (
                <Bar
                  className="h-2.5 rounded-md"
                  style={{ width: template.nameWidth, animationDelay: delay }}
                />
              ) : null}

              {template.bubbles.map((bubble, bi) => (
                <div
                  key={bi}
                  className={`w-full rounded-2xl border px-3.5 py-2.5 space-y-2 ${
                    isOut
                      ? 'bg-primary-500/[0.07] border-primary-400/[0.12] rounded-tr-sm'
                      : 'bg-white/[0.035] border-white/[0.05] rounded-tl-sm'
                  }`}
                  style={{ width: `min(${bubble.width}%, 360px)` }}
                >
                  {bubble.attachment === 'image' && (
                    <span
                      className="msg-skeleton-shimmer block h-24 sm:h-28 w-full rounded-xl"
                      style={{ animationDelay: delay }}
                    />
                  )}

                  {bubble.attachment === 'file' && (
                    <div className="flex items-center gap-2.5 py-1">
                      <Bar
                        className="h-9 w-9 rounded-lg shrink-0"
                        style={{ animationDelay: delay }}
                      />
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <Bar className="h-2.5 w-3/4" style={{ animationDelay: delay }} />
                        <Bar className="h-2 w-1/2 opacity-80" style={{ animationDelay: delay }} />
                      </div>
                    </div>
                  )}

                  {(bubble.lines || []).map((lineWidth, li) => (
                    <Bar
                      key={li}
                      className="h-2.5"
                      style={{
                        width: `${lineWidth}%`,
                        animationDelay: `${((i + li) % 5) * 80}ms`,
                      }}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
