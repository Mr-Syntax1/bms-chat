import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { sileo } from 'sileo';
import { useFocusTrap } from '../hooks/useFocusTrap';
import {
  CopyIcon,
  RefreshIcon,
  XCircleIcon,
  ClockIcon,
  UsersIcon,
  LockIcon,
  AlertTriangleIcon,
  CheckCircleIcon,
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

const selectClass = 'w-full bg-surface-900/60 border border-white/10 text-surface-100 rounded-xl px-4 py-3 text-[16px] focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none cursor-pointer';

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

function formatJoined(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('fa-IR', { year: 'numeric', month: 'short', day: 'numeric' });
}

function CopyButton({ text, className = '' }) {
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
      className={`inline-flex items-center justify-center gap-2 font-medium rounded-xl transition-all duration-200 hover:scale-105 active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400 ${
        copied
          ? 'bg-success-500/15 text-success-500 ring-1 ring-inset ring-success-500/30'
          : 'bg-primary-600 hover:bg-primary-700 text-white shadow-glow-primary'
      } ${className}`}
      aria-label="کپی لینک دعوت"
    >
      {copied ? <CheckCircleIcon className="w-5 h-5" /> : <CopyIcon className="w-5 h-5" />}
      <span>{copied ? 'کپی شد' : 'کپی لینک'}</span>
    </button>
  );
}

export default function InvitePanel({
  roomName,
  isPrivate = true,
  onClose,
  onCreateInvite,
  onRevokeInvite,
  onGetMembers,
  onInviteUser,
  onGetInviteInfo,
}) {
  const [invite, setInvite] = useState(null);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [expiresIn, setExpiresIn] = useState('7d');
  const [maxUses, setMaxUses] = useState(0);
  const [username, setUsername] = useState('');
  const [error, setError] = useState('');
  const trapRef = useFocusTrap(true);

  const origin = typeof window !== 'undefined' ? window.location.origin : '';

  const applyServerInvite = useCallback((meta) => {
    if (!meta) return;
    setInvite((prev) => ({
      ...(prev || {}),
      expiresAt: meta.expiresAt ?? null,
      maxUses: meta.maxUses ?? 0,
      uses: meta.uses ?? 0,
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

  // وضعیت لینک دعوت را از سرور می‌گیریم تا پس از رفرش هم باقی بماند
  useEffect(() => {
    let cancelled = false;
    if (!roomName || !onGetInviteInfo) return undefined;
    (async () => {
      const res = await onGetInviteInfo(roomName);
      if (cancelled || !res?.success) return;
      setInvite((prev) => ({
        ...(prev || {}),
        code: res.inviteCode || prev?.code || null,
        url: res.inviteUrl
          ? `${typeof window !== 'undefined' ? window.location.origin : ''}${res.inviteUrl}`
          : prev?.url || null,
        expiresAt: res.expiresAt ?? prev?.expiresAt ?? null,
        maxUses: res.maxUses ?? prev?.maxUses ?? 0,
        uses: res.currentUses ?? res.uses ?? prev?.uses ?? 0,
      }));
    })();
    return () => { cancelled = true; };
  }, [roomName, onGetInviteInfo]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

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
  const hasActiveInvite = Boolean(invite && (invite.expiresAt || invite.maxUses > 0 || invite.uses > 0));

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label="مدیریت دعوت"
      onClick={() => onClose?.()}
    >
      <div
        ref={trapRef}
        dir="rtl"
        className="glass-panel-strong rounded-3xl p-6 sm:p-8 max-w-2xl w-[90vw] max-h-[90vh] overflow-y-auto scrollbar-thin cozy-pop-in relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => onClose?.()}
          className="absolute top-4 start-4 p-2 rounded-xl text-surface-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
          aria-label="بستن"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        {/* هدر */}
        <div className="flex items-center gap-3 mb-6 ps-10">
          <span className="w-12 h-12 rounded-2xl bg-linear-to-br from-primary-500/25 to-accent-500/25 flex items-center justify-center text-primary-300 shrink-0">
            {isPrivate ? <LockIcon className="w-6 h-6" /> : <UsersIcon className="w-6 h-6" />}
          </span>
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-surface-50">مدیریت دعوت</h2>
            <p className="text-sm text-surface-400 truncate">#{roomName}</p>
          </div>
        </div>

        {!isPrivate && (
          <div className="flex items-center gap-2 text-sm text-primary-200 bg-primary-500/10 border border-primary-500/20 rounded-xl px-4 py-3 mb-5">
            <UsersIcon className="w-4 h-4 shrink-0" />
            <span>این اتاق عمومی است و همه می‌توانند آن را ببینند. لینک دعوت همچنان قابل استفاده است.</span>
          </div>
        )}

        {error && (
          <div className="flex items-center gap-2 text-sm text-red-300 bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 mb-5">
            <AlertTriangleIcon className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* بخش ۱: لینک دعوت */}
        <section className="space-y-3 mb-6">
          <label className="block text-sm font-medium text-surface-300">لینک دعوت</label>
          {inviteUrl ? (
            <>
              <div className="flex items-center gap-2 bg-surface-900/60 border border-white/10 rounded-xl px-4 py-3">
                <input
                  type="text"
                  readOnly
                  value={inviteUrl}
                  dir="ltr"
                  className="flex-1 min-w-0 bg-transparent text-[16px] text-surface-200 outline-none truncate"
                  aria-label="لینک دعوت فعلی"
                  onFocus={(e) => e.target.select()}
                />
              </div>
              <CopyButton text={inviteUrl} className="w-full px-6 py-3 text-base" />
            </>
          ) : hasActiveInvite ? (
            <div className="text-sm text-surface-400 bg-surface-900/40 border border-dashed border-white/10 rounded-xl px-4 py-4 space-y-1.5">
              <p>لینک دعوتی فعال است، اما کد آن فقط هنگام ساخت نمایش داده می‌شود.</p>
              <p className="text-xs text-surface-500">برای دریافت لینک جدید، «ساخت مجدد» را بزنید.</p>
            </div>
          ) : (
            <p className="text-sm text-surface-500 bg-surface-900/40 border border-dashed border-white/10 rounded-xl px-4 py-4">
              هنوز لینک دعوتی ساخته نشده است.
            </p>
          )}

          {(inviteUrl || hasActiveInvite) && (
            <div className="flex flex-wrap items-center gap-2 text-xs text-surface-400">
              <span className="inline-flex items-center gap-1.5 bg-surface-900/50 border border-white/10 rounded-xl px-3 py-2">
                <ClockIcon className="w-4 h-4" />
                {formatExpiry(invite?.expiresAt)}
              </span>
              <span className="inline-flex items-center gap-1.5 bg-surface-900/50 border border-white/10 rounded-xl px-3 py-2">
                <UsersIcon className="w-4 h-4" />
                {invite?.maxUses > 0 ? `${invite.uses || 0} از ${invite.maxUses}` : 'نامحدود'}
              </span>
            </div>
          )}
        </section>

        {/* بخش ۲: تنظیمات */}
        <section className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
          <div>
            <label htmlFor="invite-expiry" className="block text-xs text-surface-400 mb-1.5">انقضا</label>
            <select
              id="invite-expiry"
              value={expiresIn}
              onChange={(e) => setExpiresIn(e.target.value)}
              className={selectClass}
            >
              {EXPIRY_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="invite-max-uses" className="block text-xs text-surface-400 mb-1.5">حداکثر استفاده</label>
            <select
              id="invite-max-uses"
              value={maxUses}
              onChange={(e) => setMaxUses(Number(e.target.value))}
              className={selectClass}
            >
              {MAX_USES_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>
        </section>

        {/* بخش ۳: دکمه‌ها */}
        <section className="flex flex-col sm:flex-row gap-3 mb-6">
          <button
            type="button"
            onClick={handleGenerate}
            disabled={busy}
            className="btn-primary flex-1 inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3 text-base disabled:opacity-50 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
          >
            <RefreshIcon className="w-5 h-5" />
            {inviteUrl || hasActiveInvite ? 'ساخت مجدد' : 'ساخت لینک'}
          </button>
          {(inviteUrl || hasActiveInvite) && (
            <button
              type="button"
              onClick={handleRevoke}
              disabled={busy}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3 text-base font-medium bg-error-500/10 hover:bg-error-500/20 text-error-500 border border-error-500/20 transition-colors disabled:opacity-50 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
            >
              <XCircleIcon className="w-5 h-5" />
              غیرفعال‌سازی
            </button>
          )}
        </section>

        <div className="border-t border-white/10 mb-6" />

        {/* بخش ۴: دعوت با نام کاربری */}
        <section className="mb-6">
          <form onSubmit={handleInviteUser} className="space-y-2">
            <label htmlFor="invite-username" className="block text-sm font-medium text-surface-300">دعوت با نام کاربری</label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                id="invite-username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="نام کاربری..."
                className="input-sm flex-1 rounded-xl px-4 py-3 bg-surface-900/60 border border-white/10 text-surface-100 text-[16px] focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
                disabled={busy}
                autoComplete="off"
              />
              <button
                type="submit"
                disabled={busy || !username.trim()}
                className="shrink-0 rounded-xl px-6 py-3 text-base font-medium bg-surface-800 hover:bg-surface-700 text-surface-100 border border-white/10 transition-colors disabled:opacity-50 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
              >
                دعوت
              </button>
            </div>
          </form>
        </section>

        {/* بخش ۵: اعضا — فقط برای اتاق خصوصی */}
        {isPrivate && (
          <>
            <div className="border-t border-white/10 mb-6" />
            <section className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-surface-300">اعضا ({members.length})</span>
                <button
                  type="button"
                  onClick={loadMembers}
                  className="text-xs text-primary-300 hover:text-primary-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400 rounded"
                >
                  به‌روزرسانی
                </button>
              </div>
              {loading ? (
                <p className="text-sm text-surface-500">در حال بارگذاری...</p>
              ) : members.length === 0 ? (
                <p className="text-sm text-surface-500">عضوی یافت نشد.</p>
              ) : (
                <ul className="space-y-2 max-h-64 overflow-y-auto scrollbar-thin">
                  {members.map((m) => (
                    <li
                      key={m.userId}
                      className="flex items-center justify-between gap-3 bg-surface-900/50 border border-white/5 rounded-xl px-4 py-3"
                    >
                      <div className="min-w-0">
                        <span className="block text-sm text-surface-100 truncate">{m.username}</span>
                        {m.joinedAt && (
                          <span className="block text-[11px] text-surface-500 mt-0.5">
                            عضویت از {formatJoined(m.joinedAt)}
                          </span>
                        )}
                      </div>
                      <span
                        className={`shrink-0 text-[11px] px-2.5 py-1 rounded-lg font-medium ${m.role === 'admin'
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
            </section>
          </>
        )}
      </div>
    </div>,
    document.body,
  );
}
