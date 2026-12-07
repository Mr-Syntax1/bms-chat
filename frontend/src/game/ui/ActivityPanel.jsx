import { useEffect, useState } from 'react';
import { usePlayerStore } from '../stores/usePlayerStore';
import {
  ACTIVITIES,
  ACTIVITY_BY_ID,
  activity,
  subscribeActivity,
  startGroupActivity,
  joinGroupActivity,
  leaveGroupActivity,
  endGroupActivity,
} from '../groupActivities';
import { playPositionalOneShot } from '../audio';
import { UI_CLICK_SOUND } from '../sounds';
import { GameIcon } from './icons';

/**
 * پنل فعالیت‌های گروهی کمپ (فاز ۳) — با کلید V باز می‌شود.
 * پنج فعالیت: قایم‌باشک، ماهیگیری گروهی، آشپزی اشتراکی، دورهمی آتش، والیبال.
 */
export default function ActivityPanel({ onClose }) {
  const peerCount = usePlayerStore((s) => s.peerCount);
  const selfId = usePlayerStore((s) => s.selfId);
  // با هر رویداد گسسته‌ی فعالیت یک نسخه‌ی تازه از وضعیت می‌سازیم
  const [snapshot, setSnapshot] = useState(() => readSnapshot());

  useEffect(() => subscribeActivity(() => setSnapshot(readSnapshot())), []);

  // شمارنده‌ی زمان باقی‌مانده هر ثانیه (فقط وقتی فعالیت فعال است)
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (snapshot.phase !== 'running') return undefined;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [snapshot.phase]);

  const click = () => {
    const { local } = usePlayerStore.getState();
    playPositionalOneShot(UI_CLICK_SOUND, [local.x, 1.2, local.z], { volume: 0.5 });
  };

  const handleStart = (def) => {
    click();
    const name = usePlayerStore.getState().username || 'میزبان';
    startGroupActivity(def.id, { hostName: name });
  };

  const remaining = snapshot.phase === 'running'
    ? Math.max(0, Math.ceil(snapshot.endsAt / 1000 - now / 1000))
    : 0;
  const joined = snapshot.participants.some((p) => String(p.id) === String(selfId));

  return (
    <div className="pointer-events-auto absolute bottom-3 left-1/2 z-[61] w-[min(600px,94vw)] -translate-x-1/2 rounded-2xl border border-white/12 bg-[#171426]/94 shadow-[0_24px_60px_-18px_rgba(0,0,0,0.9)] backdrop-blur-xl cozy-pop-in">
      <div className="flex items-center justify-between border-b border-white/8 px-3 py-2">
        <div className="flex items-center gap-2 text-[12px] font-bold text-[#ffc66d]">
          <GameIcon name="party" className="h-4 w-4" strokeWidth={1.7} />
          فعالیت گروهی
          <span className="rounded-full bg-white/8 px-1.5 py-0.5 text-[9px] text-[#f5ebdd]/60">
            {Math.max(peerCount, 1)} نفر
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="بستن فعالیت‌ها"
          className="flex h-7 w-7 items-center justify-center rounded-lg text-[#f5ebdd]/60 hover:bg-white/10 hover:text-[#f5ebdd]"
        >
          <GameIcon name="close" className="h-4 w-4" strokeWidth={2} />
        </button>
      </div>

      {snapshot.phase === 'idle' && (
        <div className="max-h-[42vh] space-y-1.5 overflow-y-auto px-3 py-2.5">
          {ACTIVITIES.map((def) => {
            const enough = Math.max(peerCount, 1) >= def.minPlayers;
            return (
              <div
                key={def.id}
                className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-2.5 py-2"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#ff9a4d]/15 text-[#ffc66d]">
                  <GameIcon name={def.icon} className="h-4 w-4" strokeWidth={1.7} />
                </span>
                <div className="min-w-0 flex-1 leading-tight">
                  <div className="text-[12px] font-bold text-[#f5ebdd]">{def.name}</div>
                  <div className="truncate text-[9.5px] text-[#f5ebdd]/50">{def.hint}</div>
                </div>
                <button
                  type="button"
                  onClick={() => handleStart(def)}
                  disabled={!enough}
                  className={`shrink-0 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    enough
                      ? 'border-[#65F5A0]/40 bg-[#65F5A0]/14 text-[#65F5A0] hover:bg-[#65F5A0]/22'
                      : 'cursor-not-allowed border-white/10 bg-white/[0.03] text-[#f5ebdd]/35'
                  }`}
                  title={enough ? 'شروع' : `حداقل ${def.minPlayers} نفر لازم است`}
                >
                  شروع
                </button>
              </div>
            );
          })}
        </div>
      )}

      {snapshot.phase === 'running' && (
        <div className="space-y-2.5 px-3 py-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-bold text-[#ffc66d]">
              {ACTIVITY_BY_ID[snapshot.id]?.name}
            </span>
            <span className="rounded-full bg-white/8 px-2 py-0.5 font-mono text-[10px] text-[#f5ebdd]/70">
              {Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, '0')}
            </span>
          </div>

          {snapshot.id === 'hide-seek' && (
            <div className="rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-[10.5px] text-[#f5ebdd]/65">
              {snapshot.hideLeft > 0
                ? `زمان پنهان‌شدن: ${Math.ceil(snapshot.hideLeft / 1000)} ثانیه`
                : 'وقت شکار! پنهان‌شده‌ها را پیدا کن.'}
              {' '}
              شکارچی:{' '}
              {snapshot.participants.find((p) => String(p.id) === String(snapshot.seekerId))?.username ||
                'میزبان'}
            </div>
          )}

          <div className="space-y-1">
            {snapshot.participants.length === 0 && (
              <div className="py-2 text-center text-[10.5px] text-[#f5ebdd]/40">هنوز کسی نپیوسته</div>
            )}
            {snapshot.participants.map((p) => {
              const isMe = String(p.id) === String(selfId);
              const maxScore = Math.max(1, ...snapshot.participants.map((x) => x.score));
              return (
                <div
                  key={p.id}
                  className={`flex items-center gap-2 rounded-lg px-2 py-1 ${
                    isMe ? 'bg-[#ff9a4d]/12' : 'bg-white/[0.03]'
                  }`}
                >
                  <span className="w-16 shrink-0 truncate text-[10.5px] text-[#f5ebdd]/80">
                    {p.username}
                    {isMe ? ' (شما)' : ''}
                  </span>
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/8">
                    <div
                      className="h-full rounded-full bg-[#ffc66d] transition-[width] duration-300"
                      style={{ width: `${Math.round((p.score / maxScore) * 100)}%` }}
                    />
                  </div>
                  <span className="w-7 shrink-0 text-end font-mono text-[10px] text-[#ffc66d]">
                    {p.score}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            {joined ? (
              <button
                type="button"
                onClick={() => {
                  click();
                  leaveGroupActivity();
                }}
                className="flex-1 rounded-xl border border-white/12 bg-white/[0.04] py-1.5 text-[11px] font-semibold text-[#f5ebdd]/75 hover:bg-white/10"
              >
                ترک فعالیت
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  click();
                  joinGroupActivity();
                }}
                className="flex-1 rounded-xl border border-[#65F5A0]/40 bg-[#65F5A0]/14 py-1.5 text-[11px] font-semibold text-[#65F5A0] hover:bg-[#65F5A0]/22"
              >
                پیوستن به فعالیت
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                click();
                endGroupActivity('host');
              }}
              className="rounded-xl border border-[#ef4444]/35 bg-[#ef4444]/10 px-3 py-1.5 text-[11px] font-semibold text-[#ef4444] hover:bg-[#ef4444]/18"
            >
              پایان
            </button>
          </div>
        </div>
      )}

      {snapshot.phase === 'ended' && (
        <div className="space-y-2 px-3 py-2.5">
          <div className="text-center text-[12px] font-bold text-[#ffc66d]">
            نتیجه‌ی «{ACTIVITY_BY_ID[snapshot.id]?.name}»
          </div>
          <div className="space-y-1">
            {snapshot.participants.map((p, i) => (
              <div
                key={p.id}
                className="flex items-center gap-2 rounded-lg bg-white/[0.03] px-2 py-1 text-[11px]"
              >
                <span className="w-5 shrink-0 text-center font-mono text-[#ffc66d]">{i + 1}</span>
                <span className="flex-1 truncate text-[#f5ebdd]/80">{p.username}</span>
                <span className="font-mono text-[#ffc66d]">{p.score}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function readSnapshot() {
  return {
    id: activity.id,
    phase: activity.phase,
    seekerId: activity.meta?.seekerId ?? null,
    hideLeft: activity.meta?.hideLeft ?? 0,
    endsAt: activity.startedAt + activity.duration * 1000,
    participants: Array.from(activity.participants.values()).sort((a, b) => b.score - a.score),
  };
}
