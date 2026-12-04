import { useEffect, useState } from 'react';
import { remoteMap, getSpatialSnapshot } from '../stores/usePlayerStore';

const REFRESH_MS = 1000;

/**
 * پنل کوچک «بازیکنان آنلاین»: فقط انسان‌های واقعی (NPCها اینجا نمی‌آیند).
 * فاصله‌ی هر بازیکن نسبت به بازیکن محلی، هر ثانیه از موقعیت زنده محاسبه می‌شود.
 * عمداً از interval استفاده می‌شود (نه useFrame) تا روی FPS اثر نگذارد.
 */
export default function RealPlayersList() {
  const [players, setPlayers] = useState([]);
  const [open, setOpen] = useState(true);

  useEffect(() => {
    const tick = () => {
      const snapshot = getSpatialSnapshot();
      const me = snapshot.find((p) => p.id === 'local');
      const rows = [];
      for (const [id, entry] of remoteMap) {
        const distance = me
          ? Math.round(Math.hypot(entry.current.x - me.x, entry.current.z - me.z))
          : null;
        rows.push({ id, username: entry.username || 'مهمان', distance });
      }
      rows.sort((a, b) => (a.distance ?? 9999) - (b.distance ?? 9999));
      // فقط وقتی داده واقعاً عوض شده set می‌کنیم (رندر بی‌مورد هر ثانیه)
      setPlayers((prev) => {
        if (prev.length === rows.length) {
          const same = rows.every(
            (row, i) =>
              prev[i].id === row.id &&
              prev[i].username === row.username &&
              prev[i].distance === row.distance,
          );
          if (same) return prev;
        }
        return rows;
      });
    };
    tick();
    const timer = setInterval(tick, REFRESH_MS);
    return () => clearInterval(timer);
  }, []);

  // بدون بازیکن واقعی دیگر، پنل را نشان نده (NPC حساب نمی‌شود)
  if (players.length === 0) return null;

  return (
    <div className="pointer-events-auto w-[232px] overflow-hidden rounded-xl border border-white/8 bg-[#171426]/72 backdrop-blur-md">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full cursor-pointer items-center justify-between gap-2 px-3 py-1.5 text-[10px] font-bold text-[#ffc66d]/85"
        aria-expanded={open}
      >
        <span className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-[#65F5A0]" />
          بازیکنان آنلاین ({players.length})
        </span>
        <svg
          className={`h-3 w-3 transition-transform ${open ? 'rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.4} d="M6 9l6 6 6-6" />
        </svg>
      </button>

      {open && (
        <ul className="space-y-1 px-2 pb-2">
          {players.map((p) => (
            <li
              key={p.id}
              className="flex items-center gap-2 rounded-lg bg-white/[0.04] px-2 py-1 text-[10.5px] text-[#f5ebdd]/85"
            >
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#5d9b78] to-[#3d6b52] text-[9px] font-extrabold text-[#f5ebdd]">
                {(p.username || '؟').trim().charAt(0).toUpperCase()}
              </span>
              <span className="min-w-0 flex-1 truncate" dir="auto">
                {p.username}
              </span>
              {p.distance != null && (
                <span className="shrink-0 font-mono text-[9.5px] text-[#65F5A0]/80">{p.distance}m</span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
