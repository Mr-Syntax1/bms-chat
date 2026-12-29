import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { sileo } from 'sileo';
import Avatar from './Avatar';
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
  { value: '24h', label: '۱ روزه' },
  { value: '7d', label: '۷ روزه' },
  { value: '30d', label: '۳۰ روزه' },
  { value: 'never', label: 'بدون انقضا' },
];

const MAX_USES_OPTIONS = [
  { value: 5, label: '۵ نفر' },
  { value: 10, label: '۱۰ نفر' },
  { value: 25, label: '۲۵ نفر' },
  { value: 0, label: 'نامحدود' },
];

const selectClass =
  'h-11 w-full rounded-xl surface-control px-3.5 text-[16px] text-surface-100 outline-none transition focus:border-primary-500/60 focus:ring-2 focus:ring-primary-500/20 cursor-pointer disabled:opacity-50';

function Spinner() {
  return <span className="inline-block h-4 w-4 rounded-full border-2 border-current border-t-transparent animate-spin opacity-80" />;
}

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

function copyText(text) {
  if (navigator.clipboard?.writeText) return navigator.clipboard.writeText(text);
  const el = document.createElement('textarea');
  el.value = text;
  el.setAttribute('readonly', '');
  el.style.position = 'absolute';
  el.style.left = '-9999px';
  document.body.appendChild(el);
  el.select();
  document.execCommand('copy');
  document.body.removeChild(el);
  return Promise.resolve();
}

function CopyButton({ text, className = '' }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(async () => {
    try {
      await copyText(text);
      setCopied(true);
      sileo.success({ title: 'کپی شد', description: 'لینک دعوت در کلیپ‌بورد قرار گرفت.' });
      setTimeout(() => setCopied(false), 1800);
    } catch {
      sileo.error({ title: 'خطا', description: 'کپی لینک انجام نشد.' });
    }
  }, [text]);

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={`inline-flex h-11 items-center justify-center gap-2 rounded-xl px-4 text-xs font-semibold transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-400 ${
        copied
          ? 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/25'
          : 'bg-primary-600 text-white hover:bg-primary-500'
      } ${className}`}
      aria-label="کپی لینک دعوت"
    >
      {copied ? <CheckCircleIcon className="h-4 w-4" /> : <CopyIcon className="h-4 w-4" />}
      <span>{copied ? 'کپی شد' : 'کپی لینک'}</span>
    </button>
  );
}

function SectionHeader({ icon, title, description }) {
  return (
    <div className="flex items-start gap-2.5">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-primary-500/10 text-primary-300 ring-1 ring-primary-500/15">
        {icon}
      </span>
      <div className="min-w-0">
        <h3 className="text-sm font-semibold text-surface-100">{title}</h3>
        {description && (
          <p className="mt-0.5 text-[11px] leading-5 text-surface-500">{description}</p>
        )}
      </div>
    </div>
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
  const navigate = useNavigate();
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

  const inviteUrl = invite?.url || (invite?.code ? `${origin}/invite/${invite.code}` : '');
  const hasActiveInvite = Boolean(invite && (invite.expiresAt || invite.maxUses > 0 || invite.uses > 0));

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-black/70 backdrop-blur-md sm:items-center sm:p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label="مدیریت دعوت"
      onClick={() => onClose?.()}
    >
      <div
        ref={trapRef}
        dir="rtl"
        className="surface-card relative flex h-[100dvh] max-h-[100dvh] w-full flex-col overflow-hidden rounded-none sm:h-auto sm:max-h-[88dvh] sm:max-w-2xl sm:rounded-3xl animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 justify-center pb-1 pt-3 sm:hidden">
          <span className="h-1.5 w-10 rounded-full bg-white/15" aria-hidden="true" />
        </div>

        <header className="flex shrink-0 items-center gap-3 border-b border-white/[0.06] px-4 py-3.5 sm:px-6 sm:py-5">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-primary-500/10 text-primary-300 ring-1 ring-primary-500/20">
            {isPrivate ? <LockIcon className="h-5 w-5" /> : <UsersIcon className="h-5 w-5" />}
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-base font-bold text-surface-50 sm:text-lg">مدیریت دعوت</h2>
            <p className="mt-0.5 truncate text-[11px] text-surface-500 sm:text-xs">#{roomName}</p>
          </div>
          <button
            type="button"
            onClick={() => onClose?.()}
            aria-label="بستن"
            title="بستن (Esc)"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-surface-400 transition-colors hover:bg-white/[0.06] hover:text-surface-50 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </header>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 py-4 scrollbar-thin sm:px-6 sm:py-5">
          {!isPrivate && (
            <div className="flex items-start gap-2 rounded-xl border border-sky-500/20 bg-sky-500/10 px-4 py-3 text-xs leading-6 text-sky-100">
              <UsersIcon className="mt-0.5 h-4 w-4 shrink-0 text-sky-300" />
              <span>
                این اتاق عمومی است و لینک دعوت برای دعوت دوستان به آن کاربرد دارد؛ لینک جدید لینک قبلی را غیرفعال می‌کند.
              </span>
            </div>
          )}

          {error && (
            <div className="flex items-center gap-2 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-300" role="alert">
              <AlertTriangleIcon className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <section className="surface-control space-y-3 rounded-2xl p-4">
            <SectionHeader
              icon={<UsersIcon className="h-[18px] w-[18px]" />}
              title="لینک دعوت"
              description="لینک را کپی کنید و برای دوستانتان بفرستید."
            />

            {inviteUrl ? (
              <div className="space-y-3">
                <div className="flex items-center gap-2 rounded-xl border border-white/[0.07] bg-surface-950/50 p-1.5">
                  <input
                    type="text"
                    readOnly
                    value={inviteUrl}
                    dir="ltr"
                    className="min-w-0 flex-1 truncate bg-transparent px-2 font-mono text-[11px] text-surface-300 outline-none"
                    aria-label="لینک دعوت فعلی"
                    onFocus={(e) => e.target.select()}
                  />
                  <CopyButton text={inviteUrl} />
                </div>
                {(invite?.expiresAt || invite?.maxUses > 0 || invite?.uses > 0) && (
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-surface-400">
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/[0.04] px-2.5 py-1.5 ring-1 ring-white/[0.05]">
                      <ClockIcon className="h-3.5 w-3.5" />
                      {formatExpiry(invite?.expiresAt)}
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/[0.04] px-2.5 py-1.5 ring-1 ring-white/[0.05]">
                      <UsersIcon className="h-3.5 w-3.5" />
                      {invite?.maxUses > 0 ? `${invite.uses || 0} از ${invite.maxUses}` : 'نامحدود'}
                    </span>
                  </div>
                )}
              </div>
            ) : hasActiveInvite ? (
              <div className="rounded-xl border border-dashed border-amber-500/25 bg-amber-500/[0.06] px-4 py-3 text-xs leading-6 text-amber-100/90">
                <p>لینک دعوت فعلی منقضی یا غیرفعال است. برای ساخت لینک تازه از بخش پایین استفاده کنید.</p>
                <p className="mt-1 text-[11px] text-amber-200/60">
                  ساخته‌شدن لینک جدید، لینک قبلی را غیرفعال می‌کند.
                </p>
              </div>
            ) : (
              <p className="rounded-xl border border-dashed border-white/10 bg-white/[0.02] px-4 py-3 text-xs leading-6 text-surface-500">
                هنوز لینک دعوتی ساخته نشده است.
              </p>
            )}
          </section>

          <section className="surface-control space-y-3 rounded-2xl p-4">
            <SectionHeader
              icon={<ClockIcon className="h-[18px] w-[18px]" />}
              title="تنظیمات لینک جدید"
              description="مدت اعتبار و ظرفیت استفاده را مشخص کنید."
            />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="min-w-0">
                <label htmlFor="invite-expiry" className="mb-1.5 block text-[11px] font-medium text-surface-400">
                  مدت اعتبار
                </label>
                <select
                  id="invite-expiry"
                  value={expiresIn}
                  onChange={(e) => setExpiresIn(e.target.value)}
                  className={selectClass}
                  disabled={busy}
                >
                  {EXPIRY_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </div>
              <div className="min-w-0">
                <label htmlFor="invite-max-uses" className="mb-1.5 block text-[11px] font-medium text-surface-400">
                  حداکثر استفاده
                </label>
                <select
                  id="invite-max-uses"
                  value={maxUses}
                  onChange={(e) => setMaxUses(Number(e.target.value))}
                  className={selectClass}
                  disabled={busy}
                >
                  {MAX_USES_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <button
                type="button"
                onClick={handleGenerate}
                disabled={busy}
                className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-primary-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-primary-500 cursor-pointer disabled:opacity-50 disabled:pointer-events-none focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
              >
                {busy ? <Spinner /> : <RefreshIcon className="h-4 w-4" />}
                {inviteUrl || hasActiveInvite ? 'ساخت لینک جدید' : 'ساخت لینک دعوت'}
              </button>
              {(inviteUrl || hasActiveInvite) && (
                <button
                  type="button"
                  onClick={handleRevoke}
                  disabled={busy}
                  className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-red-500/20 bg-red-500/10 px-4 text-xs font-semibold text-red-300 transition-colors hover:bg-red-500/20 cursor-pointer disabled:opacity-50 disabled:pointer-events-none focus:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
                >
                  <XCircleIcon className="h-4 w-4" />
                  غیرفعال‌سازی لینک
                </button>
              )}
            </div>
          </section>

          <section className="surface-control space-y-3 rounded-2xl p-4">
            <SectionHeader
              icon={<UsersIcon className="h-[18px] w-[18px]" />}
              title="دعوت مستقیم کاربر"
              description="نام کاربری را وارد کنید تا مستقیم به اتاق اضافه شود."
            />
            <form onSubmit={handleInviteUser} className="space-y-2">
              <label htmlFor="invite-username" className="sr-only">نام کاربری</label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  id="invite-username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="نام کاربری…"
                  dir="rtl"
                  className="h-11 min-w-0 flex-1 rounded-xl surface-control px-3.5 text-[16px] text-surface-100 placeholder:text-surface-600 outline-none transition focus:border-primary-500/60 focus:ring-2 focus:ring-primary-500/20 disabled:opacity-50"
                  disabled={busy}
                  autoComplete="off"
                />
                <button
                  type="submit"
                  disabled={busy || !username.trim()}
                  className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-white/[0.06] px-5 text-xs font-semibold text-surface-100 ring-1 ring-white/10 transition-colors hover:bg-white/[0.10] cursor-pointer disabled:opacity-40 disabled:pointer-events-none focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
                >
                  {busy && <Spinner />}
                  دعوت
                </button>
              </div>
            </form>
          </section>

          {isPrivate && (
            <section className="surface-control space-y-2.5 rounded-2xl p-4">
              <div className="flex items-center justify-between gap-2">
                <SectionHeader
                  icon={<UsersIcon className="h-[18px] w-[18px]" />}
                  title={`اعضا (${members.length})`}
                  description="فهرست اعضای فعلی اتاق خصوصی"
                />
                <button
                  type="button"
                  onClick={loadMembers}
                  disabled={loading}
                  className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-surface-400 transition-colors hover:bg-white/[0.06] hover:text-surface-100 cursor-pointer disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
                  aria-label="بارگذاری مجدد اعضا"
                  title="بارگذاری مجدد اعضا"
                >
                  <RefreshIcon className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                </button>
              </div>

              {loading ? (
                <div className="space-y-2 animate-pulse" role="status" aria-label="در حال بارگذاری اعضا">
                  <div className="h-14 rounded-xl bg-white/[0.04]" />
                  <div className="h-14 rounded-xl bg-white/[0.04]" />
                  <div className="h-14 rounded-xl bg-white/[0.04]" />
                </div>
              ) : members.length === 0 ? (
                <p className="rounded-xl border border-dashed border-white/10 bg-white/[0.02] px-4 py-3 text-xs text-surface-500">
                  عضوی یافت نشد.
                </p>
              ) : (
                <ul className="max-h-64 space-y-2 overflow-y-auto pe-1 scrollbar-thin">
                  {members.map((m) => (
                    <li key={m.userId} className="flex items-center gap-2 rounded-xl bg-white/[0.03] p-1.5 ring-1 ring-white/[0.04]">
                      <button
                        type="button"
                        onClick={() => m.username && navigate(`/profile/${encodeURIComponent(m.username)}`)}
                        disabled={!m.username}
                        className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg p-1.5 text-start transition-colors hover:bg-white/[0.04] cursor-pointer disabled:cursor-default focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
                        aria-label={`مشاهده پروفایل ${m.username || ''}`}
                      >
                        <Avatar
                          username={m.username}
                          avatarIndex={m.avatarIndex}
                          avatarUrl={m.avatarUrl}
                          avatarThumbUrl={m.avatarThumbUrl}
                          size="xs"
                        />
                        <span className="min-w-0">
                          <span className="block truncate text-sm text-surface-100">{m.username || 'کاربر'}</span>
                          {m.joinedAt && (
                            <span className="mt-0.5 block text-[10px] text-surface-500">
                              عضو از {formatJoined(m.joinedAt)}
                            </span>
                          )}
                        </span>
                      </button>
                      <span
                        className={`shrink-0 rounded-lg px-2 py-1 text-[10px] font-medium ${
                          m.role === 'admin'
                            ? 'bg-primary-500/15 text-primary-300 ring-1 ring-inset ring-primary-500/25'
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
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
