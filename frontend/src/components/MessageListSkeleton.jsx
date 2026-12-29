import { useEffect, useRef, useState } from 'react';

const MAX_GROUPS = 18;
const WAVE_HEIGHTS = [
  34, 62, 46, 82, 55, 92, 40, 72, 50, 86, 64, 44, 78, 58, 96, 60,
  38, 80, 52, 70, 46, 66, 36, 56, 84, 48, 62, 42,
];

// Realistic chat groups: text (short/medium/long), same-sender bursts,
// image, video, voice and file attachments, incoming and outgoing.
const GROUPS = [
  {
    side: 'in',
    avatar: true,
    name: 68,
    items: [
      { type: 'text', lines: [220, 150] },
      { type: 'text', lines: [112] },
    ],
  },
  {
    side: 'out',
    items: [{ type: 'text', lines: [236, 128] }],
  },
  {
    side: 'in',
    avatar: true,
    name: 52,
    items: [{ type: 'text', lines: [268, 228, 146] }],
  },
  {
    side: 'out',
    items: [{ type: 'image', width: 244, height: 164 }],
  },
  {
    side: 'in',
    avatar: true,
    name: 76,
    items: [{ type: 'voice', width: 286 }],
  },
  {
    side: 'in',
    avatar: false,
    items: [{ type: 'text', lines: [88] }],
  },
  {
    side: 'out',
    items: [{ type: 'voice', width: 272 }],
  },
  {
    side: 'in',
    avatar: true,
    name: 60,
    items: [{ type: 'video', width: 282, height: 164 }],
  },
  {
    side: 'in',
    avatar: false,
    items: [{ type: 'text', lines: [182, 120] }],
  },
  {
    side: 'out',
    items: [{ type: 'file', width: 238 }],
  },
  {
    side: 'in',
    avatar: true,
    name: 72,
    items: [{ type: 'image', width: 232, height: 152 }],
  },
  {
    side: 'out',
    items: [{ type: 'text', lines: [152] }],
  },
  {
    side: 'in',
    avatar: false,
    items: [{ type: 'file', width: 248 }],
  },
];

function estimateItem(item) {
  if (item.type === 'text') {
    return item.lines.length * 12 + (item.lines.length - 1) * 8 + 24;
  }
  if (item.type === 'image') return item.height + 46;
  if (item.type === 'video') return item.height + 46;
  if (item.type === 'voice') return 68;
  if (item.type === 'file') return 62;
  return 60;
}

function estimateGroup(group) {
  const nameHeight = group.name ? 18 : 0;
  const itemsHeight = group.items.reduce((sum, item) => sum + estimateItem(item) + 6, 0);
  return nameHeight + itemsHeight + 12;
}

function buildGroups(height) {
  const safeHeight = Number.isFinite(height) && height > 0 ? height : 640;
  const list = [];
  let total = 26;
  let i = 0;
  while (total < safeHeight && i < MAX_GROUPS) {
    const template = GROUPS[i % GROUPS.length];
    list.push({ key: i, template });
    total += estimateGroup(template) + 14;
    i += 1;
  }
  return list;
}

function Bar({ className = '', style }) {
  return (
    <span
      className={`msg-skeleton-shimmer block rounded-full ${className}`}
      style={style}
    />
  );
}

function TextBubble({ item, outgoing, delay }) {
  const tone = outgoing
    ? 'bg-primary-500/[0.08] border-primary-400/[0.14] rounded-tr-sm'
    : 'bg-white/[0.035] border-white/[0.055] rounded-tl-sm';

  return (
    <div className={`w-fit max-w-full rounded-2xl border px-3.5 py-2.5 space-y-2 ${tone}`}>
      {item.lines.map((lineWidth, lineIndex) => (
        <Bar
          key={lineIndex}
          className="h-2.5 max-w-full"
          style={{
            width: lineWidth,
            animationDelay: `${delay + lineIndex * 70}ms`,
          }}
        />
      ))}
    </div>
  );
}

function AttachmentFooter({ delay, dark }) {
  return (
    <div className="mt-2 flex items-center gap-2 px-0.5">
      <span
        className="msg-skeleton-shimmer block h-3.5 w-3.5 rounded-md shrink-0"
        style={{ animationDelay: `${delay}ms` }}
      />
      <Bar
        className={`h-2 max-w-[55%] ${dark ? 'opacity-80' : ''}`}
        style={{ width: 92, animationDelay: `${delay + 60}ms` }}
      />
      <Bar
        className="h-2 w-10 ms-auto opacity-70"
        style={{ animationDelay: `${delay + 120}ms` }}
      />
    </div>
  );
}

function AttachmentBubble({ item, outgoing, delay }) {
  const tone = outgoing
    ? 'bg-primary-500/[0.08] border-primary-400/[0.14] rounded-tr-sm'
    : 'bg-white/[0.035] border-white/[0.055] rounded-tl-sm';

  const isVideo = item.type === 'video';

  return (
    <div
      className={`max-w-full rounded-2xl border p-2.5 ${tone}`}
      style={{ width: item.width }}
    >
      <span
        className="relative block w-full overflow-hidden rounded-xl"
        style={{ height: item.height }}
      >
        <span
          className="msg-skeleton-shimmer absolute inset-0 rounded-xl"
          style={{ animationDelay: `${delay}ms` }}
        />
        {isVideo && (
          <span className="absolute inset-0 grid place-items-center">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-black/25 ring-1 ring-white/15">
              <span className="ms-0.5 block h-0 w-0 border-y-[6px] border-y-transparent border-s-[10px] border-s-white/45" />
            </span>
          </span>
        )}
      </span>
      <AttachmentFooter delay={delay} dark={outgoing} />
    </div>
  );
}

function VoiceBubble({ item, outgoing, delay }) {
  const tone = outgoing
    ? 'bg-primary-500/[0.08] border-primary-400/[0.14] rounded-tr-sm'
    : 'bg-white/[0.035] border-white/[0.055] rounded-tl-sm';

  return (
    <div
      dir="ltr"
      className={`flex max-w-full items-center gap-3 rounded-2xl border p-2.5 pe-3.5 ${tone}`}
      style={{ width: item.width }}
    >
      <span
        className="msg-skeleton-shimmer block h-11 w-11 shrink-0 rounded-full"
        style={{ animationDelay: `${delay}ms` }}
      />

      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex h-8 items-center gap-[3px] overflow-hidden">
          {WAVE_HEIGHTS.map((height, index) => (
            <span
              key={index}
              className="msg-skeleton-shimmer block min-w-[2px] flex-1 rounded-full"
              style={{
                height: `${height}%`,
                animationDelay: `${delay + (index % 5) * 45}ms`,
              }}
            />
          ))}
        </div>

        <div className="flex items-center justify-between gap-2">
          <Bar className="h-2 w-9" style={{ animationDelay: `${delay}ms` }} />
          <Bar
            className="h-2 w-20 max-w-[45%] opacity-80"
            style={{ animationDelay: `${delay + 60}ms` }}
          />
          <Bar
            className="h-2 w-7 opacity-80"
            style={{ animationDelay: `${delay + 110}ms` }}
          />
        </div>
      </div>
    </div>
  );
}

function FileBubble({ item, outgoing, delay }) {
  const tone = outgoing
    ? 'bg-primary-500/[0.08] border-primary-400/[0.14] rounded-tr-sm'
    : 'bg-white/[0.035] border-white/[0.055] rounded-tl-sm';

  return (
    <div
      className={`flex max-w-full items-center gap-3 rounded-2xl border p-3 ${tone}`}
      style={{ width: item.width }}
    >
      <Bar
        className="h-10 w-10 shrink-0 rounded-xl"
        style={{ animationDelay: `${delay}ms` }}
      />
      <div className="min-w-0 flex-1 space-y-2">
        <Bar
          className="h-2.5 w-3/4 max-w-full"
          style={{ animationDelay: `${delay + 50}ms` }}
        />
        <Bar
          className="h-2 w-1/2 max-w-full opacity-80"
          style={{ animationDelay: `${delay + 110}ms` }}
        />
      </div>
    </div>
  );
}

function SkeletonMessage({ item, outgoing, delay }) {
  if (item.type === 'text') return <TextBubble item={item} outgoing={outgoing} delay={delay} />;
  if (item.type === 'voice') return <VoiceBubble item={item} outgoing={outgoing} delay={delay} />;
  if (item.type === 'file') return <FileBubble item={item} outgoing={outgoing} delay={delay} />;
  return <AttachmentBubble item={item} outgoing={outgoing} delay={delay} />;
}

export default function MessageListSkeleton() {
  const rootRef = useRef(null);
  const [containerHeight, setContainerHeight] = useState(() =>
    typeof window !== 'undefined' ? Math.max(360, window.innerHeight - 150) : 640
  );

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return undefined;
    const target = el.parentElement || el;

    const update = () => {
      const height = target.clientHeight || window.innerHeight || 640;
      setContainerHeight((prev) => (Math.abs(prev - height) < 12 ? prev : height));
    };

    const raf = requestAnimationFrame(update);
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', update);
      return () => {
        cancelAnimationFrame(raf);
        window.removeEventListener('resize', update);
      };
    }

    const observer = new ResizeObserver(update);
    observer.observe(target);
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
    };
  }, []);

  const groups = buildGroups(containerHeight);

  return (
    <div
      ref={rootRef}
      dir="ltr"
      className="flex h-full min-h-[280px] flex-col gap-3.5 overflow-hidden py-2 sm:gap-4"
      aria-hidden="true"
    >
      <div className="flex justify-center pb-1">
        <Bar className="h-5 w-24 opacity-70" />
      </div>

      {groups.map(({ key, template }) => {
        const isOut = template.side === 'out';
        const delay = (key % 6) * 85;

        return (
          <div
            key={key}
            className={`flex gap-2.5 ${isOut ? 'justify-end' : 'justify-start'}`}
          >
            {!isOut && (
              <div className="w-10 shrink-0 pt-0.5">
                {template.avatar ? (
                  <Bar
                    className="h-10 w-10 rounded-full"
                    style={{ animationDelay: `${delay}ms` }}
                  />
                ) : (
                  <span className="block h-10 w-10" />
                )}
              </div>
            )}

            <div
              className={`flex min-w-0 max-w-[82%] flex-col gap-1.5 sm:max-w-[75%] ${
                isOut ? 'items-end' : 'items-start'
              }`}
            >
              {template.name ? (
                <Bar
                  className="h-2.5 rounded-md"
                  style={{ width: template.name, animationDelay: `${delay}ms` }}
                />
              ) : null}

              {template.items.map((item, index) => (
                <SkeletonMessage
                  key={index}
                  item={item}
                  outgoing={isOut}
                  delay={delay + index * 45}
                />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
