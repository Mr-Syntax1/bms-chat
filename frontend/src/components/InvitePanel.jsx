import { useCallback, useEffect, useState } from 'react';
import { sileo } from 'sileo';
import {
  CopyIcon,
  RefreshIcon,
  XCircleIcon,
  ClockIcon,
  UsersIcon,
  LockIcon,
  AlertTriangleIcon,
} from './icons';

const EXPIRY_OPTIONS = [
  { value: '24h', label: '۲۴ ساعت' },
  { value: '7d', label: '۷ روز' },
  { value: '30d', label: '۳۰ روز' },
  { value: 'never', label: 'بدون انقضا' },
];

const MAX_USES_OPTIONS = [
  { value: 5, label: '۵ نفر' },
  { value: 10, label: '۱۰ نفر' },
  { value: 25, label: '۲۵ نفر' },
  { value: 0, label: 'نامحدود' },
];

function formatExpiry(value) {
  if (!value) return 'بدون انقضا';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'بدون انقضا';
  return date.toLocaleDateString('fa-IR', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function CopyButton({ text }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const el = document.createElement('textarea');
        el.value = text;
        el.setAttribute('readonly', '');
        el.style.position = 'absolute';
        el.style.left = '-9999px';
        document.body.appendChild(el);
        el.select();
        document.execCommand('copy');
        document.body.removeChild(el);
      }
      setCopied(true);
      sileo.success({ title: 'کپی شد', description: 'لینک دعوت در کلیپ‌بورد کپی شد.' });
      setTimeout(() => setCopied(false), 1800);
    } catch {
      sileo.error({ title: 'خطا', description: 'کپی لینک ممکن نشد.' });
    }
  }, [text]);

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="shrink-0 p-2.5 rounded-xl text-surface-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
      aria-label="کپی لینک دعوت"
      title="کپی لینک"
    >
      <CopyIcon className={`w-5 h-5 ${copied ? 'text-success-500' : ''}`} />
    </button>
  );
}

export default function InvitePanel({
  roomName,
  onCreateInvite,
  onRevokeInvite,
  onGetMembers,
  onInviteUser,
}) {
  const [invite, setInvite] = useState(null);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [expiresIn, setExpiresIn] = useState('7d');
  const [maxUses, setMaxUses] = useState(0);
  const [username, setUsername] = useState('');
  const [error, setError] = useState('');

  const origin = typeof window !== 'undefined' ? window.location.origin : '';

  // ادغام متادیتای سرور با لینک نمایش‌داده‌شده تا رفرش، URL ساخته‌شده را پاک نکند
  const applyServerInvite = useCallback((meta) => {
    if (!meta) return;
    setInvite((prev) => ({
      ...(prev || {}),
      expiresAt: meta.expiresAt ?? null,
      maxUses: meta.maxUses ?? 0,
      uses: meta.uses ?? 0,
      // اولویت: کد سرور، بعد لینک ساخته‌شده در این نشست
      code: meta.code || prev?.code || null,
      url: prev?.url || null,
    }));
  }, []);

  const loadMembers = useCallback(async () => {
    if (!roomName) return;
    setLoading(true);
    const res = await onGetMembers?.(roomName);
    if (res?.members) {
      setMembers(res.members);
      applyServerInvite(res.invite);
    }
    setLoading(false);
  }, [roomName, onGetMembers, applyServerInvite]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const res = await onGetMembers?.(roomName);
      if (cancelled) return;
      if (res?.members) {
        setMembers(res.members);
        applyServerInvite(res.invite);
      }
      setLoading(false);
    })();
    return () => { cancelled = true; };
  }, [roomName, onGetMembers, applyServerInvite]);

  const handleGenerate = useCallback(async () => {
    setBusy(true);
    setError('');
    const res = await onCreateInvite?.(roomName, { expiresIn, maxUses });
    if (res?.error) {
      setError(res.error);
    } else if (res?.inviteCode) {
      setInvite({
        code: res.inviteCode,
        url: `${origin}/invite/${res.inviteCode}`,
        expiresAt: res.expiresAt,
        maxUses: res.maxUses,
        uses: res.uses,
      });
      sileo.success({ title: 'لینک ساخته شد', description: 'لینک دعوت جدید آماده است.' });
    }
    setBusy(false);
  }, [onCreateInvite, roomName, expiresIn, maxUses, origin]);

  const handleRevoke = useCallback(async () => {
    setBusy(true);
    setError('');
    const res = await onRevokeInvite?.(roomName);
    if (res?.error) setError(res.error);
    else {
      setInvite((prev) => (prev ? { ...prev, code: null, url: null, expiresAt: null, maxUses: 0, uses: 0 } : null));
      sileo.success({ title: 'غیرفعال شد', description: 'لینک دعوت غیرفعال شد.' });
    }
    setBusy(false);
  }, [onRevokeInvite, roomName]);

  const handleInviteUser = useCallback(async (e) => {
    e.preventDefault();
    const trimmed = username.trim();
    if (!trimmed) return;
    setBusy(true);
    setError('');
    const res = await onInviteUser?.(roomName, trimmed);
    if (res?.error) {
      setError(res.error);
    } else if (res?.member) {
      setMembers((prev) => [...prev, res.member]);
      setUsername('');
      sileo.success({ title: 'دعوت شد', description: `${res.member.username} به اتاق اضافه شد.` });
    }
    setBusy(false);
  }, [onInviteUser, roomName, username]);

  const inviteUrl = invite?.url
    || (invite?.code ? `${origin}/invite/${invite.code}` : '');
  // لینک فعالی روی سرور هست ولی کد خام فقط یک‌بار هنگام ساخت برگردانده می‌شود
  const hasActiveInvite = Boolean(invite && (invite.expiresAt || invite.maxUses > 0 || invite.uses > 0));

  return (
    <div className="glass-panel-strong rounded-2xl p-4 sm:p-5 space-y-5 animate-fade-in" dir="rtl">
      <div className="flex items-center gap-2">
        <span className="w-9 h-9 rounded-xl bg-linear-to-br from-primary-500/25 to-accent-500/25 flex items-center justify-center text-primary-300">
          <LockIcon className="w-5 h-5" />
        </span>
        <div>
          <h3 className="text-sm font-bold text-surface-50">مدیریت دعوت</h3>
          <p className="text-xs text-surface-500">اتاق خصوصی #{roomName}</p>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 text-xs text-red-300 bg-red-500/10 border border-red-500/20 rounded-xl px-3 py-2">
          <AlertTriangleIcon className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* لینک دعوت */}
      <div className="space-y-3">
        <label className="block text-xs font-medium text-surface-400">لینک دعوت</label>
        {inviteUrl ? (
          <div className="flex items-center gap-2 bg-surface-900/60 border border-white/10 rounded-xl px-3 py-2">
            <input
              type="text"
              readOnly
              value={inviteUrl}
              dir="ltr"
              className="flex-1 min-w-0 bg-transparent text-xs text-surface-200 outline-none truncate"
              aria-label="لینک دعوت فعلی"
              onFocus={(e) => e.target.select()}
            />
            <CopyButton text={inviteUrl} />
          </div>
        ) : hasActiveInvite ? (
          <div className="text-xs text-surface-400 bg-surface-900/40 border border-dashed border-white/10 rounded-xl px-3 py-3 space-y-1.5">
            <p>لینک دعوتی فعال است، اما کد آن فقط هنگام ساخت نمایش داده می‌شود.</p>
            <p className="text-[11px] text-surface-500">برای دریافت لینک جدید، «ساخت مجدد» را بزنید.</p>
          </div>
        ) : (
          <p className="text-xs text-surface-500 bg-surface-900/40 border border-dashed border-white/10 rounded-xl px-3 py-3">
            هنوز لینک دعوتی ساخته نشده است.
          </p>
        )}

        {(inviteUrl || hasActiveInvite) && (
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-surface-400">
            <span className="inline-flex items-center gap-1 bg-surface-900/50 border border-white/10 rounded-lg px-2 py-1">
              <ClockIcon className="w-3.5 h-3.5" />
              {formatExpiry(invite?.expiresAt)}
            </span>
            <span className="inline-flex items-center gap-1 bg-surface-900/50 border border-white/10 rounded-lg px-2 py-1">
              <UsersIcon className="w-3.5 h-3.5" />
              {invite?.maxUses > 0 ? `${invite.uses || 0} از ${invite.maxUses}` : 'نامحدود'}
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div>
            <label htmlFor="invite-expiry" className="block text-[11px] text-surface-500 mb-1">انقضا</label>
            <select
              id="invite-expiry"
              value={expiresIn}
              onChange={(e) => setExpiresIn(e.target.value)}
              className="w-full bg-surface-900/60 border border-white/10 text-surface-200 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
            >
              {EXPIRY_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="invite-max-uses" className="block text-[11px] text-surface-500 mb-1">حداکثر استفاده</label>
            <select
              id="invite-max-uses"
              value={maxUses}
              onChange={(e) => setMaxUses(Number(e.target.value))}
              className="w-full bg-surface-900/60 border border-white/10 text-surface-200 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
            >
              {MAX_USES_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleGenerate}
            disabled={busy}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium bg-primary-600 hover:bg-primary-700 text-white shadow-glow-primary transition-colors disabled:opacity-50 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
          >
            <RefreshIcon className="w-4 h-4" />
            {inviteUrl || hasActiveInvite ? 'ساخت مجدد' : 'ساخت لینک'}
          </button>
          {(inviteUrl || hasActiveInvite) && (
            <button
              type="button"
              onClick={handleRevoke}
              disabled={busy}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium text-red-300 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 transition-colors disabled:opacity-50 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
            >
              <XCircleIcon className="w-4 h-4" />
              غیرفعال‌سازی
            </button>
          )}
        </div>
      </div>

      <div className="border-t border-white/10" />

      {/* دعوت با نام کاربری */}
      <form onSubmit={handleInviteUser} className="space-y-2">
        <label htmlFor="invite-username" className="block text-xs font-medium text-surface-400">دعوت با نام کاربری</label>
        <div className="flex gap-2">
          <input
            id="invite-username"
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="نام کاربری..."
            className="flex-1 min-w-0 bg-surface-900/60 border border-white/10 text-surface-100 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
            disabled={busy}
            autoComplete="off"
          />
          <button
            type="submit"
            disabled={busy || !username.trim()}
            className="shrink-0 px-3.5 py-2 rounded-xl text-xs font-medium bg-surface-800 hover:bg-surface-700 text-surface-100 border border-white/10 transition-colors disabled:opacity-50 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
          >
            دعوت
          </button>
        </div>
      </form>

      <div className="border-t border-white/10" />

      {/* اعضا */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-surface-400">اعضا</span>
          <button
            type="button"
            onClick={loadMembers}
            className="text-[11px] text-primary-300 hover:text-primary-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400 rounded"
          >
            به‌روزرسانی
          </button>
        </div>
        {loading ? (
          <p className="text-xs text-surface-500">در حال بارگذاری...</p>
        ) : members.length === 0 ? (
          <p className="text-xs text-surface-500">عضوی یافت نشد.</p>
        ) : (
          <ul className="space-y-1.5 max-h-56 overflow-y-auto scrollbar-thin">
            {members.map((m) => (
              <li
                key={m.userId}
                className="flex items-center justify-between gap-2 bg-surface-900/50 border border-white/5 rounded-xl px-3 py-2"
              >
                <span className="text-xs text-surface-200 truncate">@{m.username}</span>
                <span
                  className={`shrink-0 text-[10px] px-2 py-0.5 rounded-md font-medium ${m.role === 'admin'
                    ? 'bg-primary-500/15 text-primary-300 ring-1 ring-inset ring-primary-500/30'
                    : 'bg-surface-800 text-surface-400 ring-1 ring-inset ring-white/5'
                    }`}
                >
                  {m.role === 'admin' ? 'مدیر' : 'عضو'}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
