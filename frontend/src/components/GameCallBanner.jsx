import { useEffect, useState } from 'react';
import { getChannel } from '../lib/ably';
import { sanitizeRoomName } from '../lib/roomName';

// باید دقیقاً با getGamePresenceChannelName در useGameSync.js یکسان باشد
// (عمداً این‌جا تکرار شده تا بنرِ چت، ماژول سنگین بازی را import نکند).
const gamePresenceChannelName = (roomId) => `game-presence-${sanitizeRoomName(roomId)}`;

const fmtCount = (n) => Number(n || 0).toLocaleString('fa-IR');

/**
 * بنر «X نفر در حال بازی» بالای چت همان اتاق.
 * داده از presence کانال `game-presence-<sanitized>` می‌آید که useGameSync
 * هنگام ورود بازیکن به بازی در آن enter می‌کند و هنگام خروج leave.
 * وقتی کسی در بازی نیست، هیچ چیزی رندر نمی‌شود.
 */
export default function GameCallBanner({ roomName, currentUserId, onJoinGame }) {
  const [players, setPlayers] = useState([]);

  useEffect(() => {
    if (!roomName) return undefined;

    const channel = getChannel(gamePresenceChannelName(roomName));
    let cancelled = false;

    const normalize = (member) => {
      const data = member?.data ?? {};
      return {
        userId: String(member.clientId ?? data.userId ?? ''),
        username: data.username || 'بازیکن',
      };
    };

    const refresh = async () => {
      try {
        const members = (await channel.presence.get()) || [];
        if (cancelled) return;
        // عضو خودِ کاربر را از شمارش حذف می‌کنیم؛ بنر برای «بقیه در حال بازی‌اند».
        const others = members
          .map(normalize)
          .filter((p) => p.userId && p.userId !== String(currentUserId ?? ''));
        setPlayers(others);
      } catch {
        /* ignore */
      }
    };

    const onEnter = () => refresh();
    const onLeave = () => refresh();

    refresh();
    channel.presence.subscribe('enter', onEnter).catch(() => {});
    channel.presence.subscribe('leave', onLeave).catch(() => {});

    // اطمینان از attach شدن کانال برای دریافت حضور، بدون ورود خودِ کاربر
    if (channel.state !== 'attached' && channel.state !== 'attaching') {
      channel.attach().catch(() => {});
    }

    return () => {
      cancelled = true;
      try {
        channel.presence.unsubscribe('enter');
        channel.presence.unsubscribe('leave');
      } catch {
        /* ignore */
      }
    };
  }, [roomName, currentUserId]);

  if (players.length === 0) return null;

  const visible = players.slice(0, 3);
  const extra = players.length - visible.length;

  return (
    <div dir="rtl" className="px-2 pt-2 sm:px-3 lg:px-4">
      <button
        type="button"
        onClick={() => onJoinGame?.()}
        className="group flex w-full cursor-pointer items-center gap-3 rounded-2xl border border-primary-400/25 bg-primary-500/[0.08] px-3 py-2.5 text-right shadow-lg backdrop-blur-xl transition-colors hover:bg-primary-500/[0.14]"
      >
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-primary-500/20 text-primary-300">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true">
            <path d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
            <path d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </span>

        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13px] font-bold text-surface-50 sm:text-sm">
            {fmtCount(players.length)} نفر در حال بازی هستند
          </span>
          <span className="mt-0.5 block text-[11px] text-surface-400 sm:text-xs">
            برای پیوستن به کمپ کلیک کنید
          </span>
        </span>

        <span className="flex items-center">
          {visible.map((p) => (
            <span
              key={p.userId}
              className="-ms-2 first:ms-0 grid h-7 w-7 place-items-center rounded-full bg-primary-500 text-[10px] font-bold text-white ring-2 ring-surface-950/80"
              title={p.username}
            >
              {p.username?.[0]?.toUpperCase() || '؟'}
            </span>
          ))}
          {extra > 0 && (
            <span className="-ms-2 grid h-7 w-7 place-items-center rounded-full bg-surface-700 text-[10px] font-bold text-surface-300 ring-2 ring-surface-950/80">
              +{fmtCount(extra)}
            </span>
          )}
        </span>

        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0 rotate-180 text-surface-400 transition-transform group-hover:-translate-x-0.5" aria-hidden="true">
          <path d="M15 18l-6-6 6-6" />
        </svg>
      </button>
    </div>
  );
}
