import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { sileo } from 'sileo';
import Avatar from './Avatar';
import {
  CopyIcon,
  UsersIcon,
  LockIcon,
  ClockIcon,
  AlertTriangleIcon,
  CheckCircleIcon,
  XCircleIcon,
} from './icons';

function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('fa-IR', { year: 'numeric', month: 'long', day: 'numeric' });
}

function CopyLinkButton({ url }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        const el = document.createElement('textarea');
        el.value = url;
        el.setAttribute('readonly', '');
        el.style.position = 'absolute';
        el.style.left = '-9999px';
        document.body.appendChild(el);
        el.select();
        document.execCommand('copy');
        document.body.removeChild(el);
      }
      setCopied(true);
      sileo.success({ title: 'کپی شد', description: 'لینک دعوت کپی شد.' });
      setTimeout(() => setCopied(false), 1800);
    } catch {
      sileo.error({ title: 'خطا', description: 'کپی لینک ممکن نشد.' });
    }
  }, [url]);

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={`inline-flex items-center justify-center gap-2 w-full rounded-xl px-6 py-3 text-base font-medium transition-all duration-200 hover:scale-[1.02] active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400 ${
        copied
          ? 'bg-success-500/15 text-success-500 ring-1 ring-inset ring-success-500/30'
          : 'btn-primary'
      }`}
    >
      {copied ? <CheckCircleIcon className="w-5 h-5" /> : <CopyIcon className="w-5 h-5" />}
      {copied ? 'کپی شد' : 'کپی لینک دعوت'}
    </button>
  );
}

function InfoRow({ icon, label, value }) {
  return (
    <div className="flex items-center justify-between gap-3 bg-surface-900/50 border border-white/5 rounded-xl px-4 py-3">
      <span className="inline-flex items-center gap-2 text-sm text-surface-400">
        {icon}
        {label}
      </span>
      <span className="text-sm text-surface-100 font-medium truncate">{value}</span>
    </div>
  );
}

export default function RoomInfoModal({
  roomName,
  onClose,
  onGetRoomInfo,
  onCreateInvite,
  onJoin,
  onRemoveMember,
  currentUserId,
}) {
  const [info, setInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [removingId, setRemovingId] = useState(null);

  const origin = typeof window !== 'undefined' ? window.location.origin : '';

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const res = await onGetRoomInfo?.(roomName);
      if (cancelled) return;
      if (res?.room) setInfo(res.room);
      else if (res?.error) setError(res.error);
      setLoading(false);
    })();
    return () => { cancelled = true; };
  }, [roomName, onGetRoomInfo]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleJoin = useCallback(async () => {
    if (!roomName) return;
    setBusy(true);
    setError('');
    const res = await onJoin?.(roomName);
    if (res?.error) {
      setError(res.error);
      setBusy(false);
      return;
    }
    sileo.success({ title: 'عضو شدید', description: 'با موفقیت به اتاق پیوستید.' });
    const infoRes = await onGetRoomInfo?.(roomName);
    if (infoRes?.room) setInfo(infoRes.room);
    setBusy(false);
  }, [roomName, onJoin, onGetRoomInfo]);

  const handleRemove = useCallback(async (memberId, memberName) => {
    if (!window.confirm(`آیا «${memberName}» از اتاق حذف شود؟`)) return;
    setRemovingId(memberId);
    const res = await onRemoveMember?.(roomName, memberId);
    if (res?.error) {
      sileo.error({ title: 'خطا', description: res.error });
    } else {
      setInfo((prev) => prev ? {
        ...prev,
        members: (prev.members || []).filter((m) => m.id !== memberId),
        memberCount: Math.max(0, (prev.memberCount || 1) - 1),
      } : prev);
      sileo.success({ title: 'حذف شد', description: `${memberName} از اتاق حذف شد.` });
    }
    setRemovingId(null);
  }, [roomName, onRemoveMember]);

  const isPrivate = Boolean(info?.isPrivate);
  const isMember = Boolean(info?.isMember);
  const isAdmin = info?.role === 'admin';
  const inviteUrl = info?.invite?.code ? `${origin}/invite/${info.invite.code}` : '';

  const handleCopyInvite = useCallback(async () => {
    if (inviteUrl) return;
    setBusy(true);
    const res = await onCreateInvite?.(roomName, { expiresIn: '7d', maxUses: 0 });
    if (res?.error) {
      sileo.error({ title: 'خطا', description: res.error });
    } else if (res?.inviteCode) {
      setInfo((prev) => prev ? { ...prev, invite: { ...prev.invite, code: res.inviteCode } } : prev);
    }
    setBusy(false);
  }, [inviteUrl, roomName, onCreateInvite]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label="اطلاعات اتاق"
      onClick={() => onClose?.()}
    >
      <div
        dir="rtl"
        className="glass-panel-strong rounded-3xl p-6 sm:p-8 max-w-2xl w-[90vw] max-h-[90vh] overflow-y-auto scrollbar-thin cozy-pop-in relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => onClose?.()}
          className="absolute top-4 left-4 p-2 rounded-xl text-surface-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
          aria-label="بستن"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        <div className="flex items-center gap-3 mb-6 pl-10">
          <span className="w-12 h-12 rounded-2xl bg-linear-to-br from-primary-500/25 to-accent-500/25 flex items-center justify-center text-primary-300 shrink-0">
            {isPrivate ? <LockIcon className="w-6 h-6" /> : <UsersIcon className="w-6 h-6" />}
          </span>
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-surface-50 truncate">#{roomName}</h2>
            <p className="text-sm text-surface-400">
              {isPrivate ? 'کانال خصوصی' : 'کانال عمومی'}
            </p>
          </div>
        </div>

        {error && (
          <div className="flex items-center gap-2 text-sm text-red-300 bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 mb-5">
            <AlertTriangleIcon className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <p className="text-sm text-surface-500 text-center py-8">در حال بارگذاری...</p>
        ) : info ? (
          <>
            {info.description && (
              <p className="text-sm text-surface-300 bg-surface-900/40 border border-white/5 rounded-xl px-4 py-3 mb-4">
                {info.description}
              </p>
            )}

            <div className="space-y-2 mb-6">
              <InfoRow icon={<UsersIcon className="w-4 h-4" />} label="تعداد اعضا" value={`${info.memberCount} نفر`} />
              <InfoRow icon={<ClockIcon className="w-4 h-4" />} label="تاریخ ساخت" value={formatDate(info.createdAt)} />
              {info.createdByUsername && (
                <InfoRow icon={<LockIcon className="w-4 h-4" />} label="سازنده" value={info.createdByUsername} />
              )}
            </div>

            {isPrivate ? (
              isMember ? (
                <>
                  <section className="space-y-3 mb-6">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-semibold text-surface-200">اعضا</h3>
                      <span className="text-xs text-surface-500">{info.members?.length || 0} نفر</span>
                    </div>
                    <ul className="space-y-2 max-h-64 overflow-y-auto scrollbar-thin">
                      {(info.members || []).map((m) => {
                        const isMe = m.id === currentUserId;
                        const canRemove = isAdmin && !isMe && m.role !== 'admin';
                        return (
                          <li
                            key={m.id}
                            className="flex items-center justify-between gap-3 bg-surface-900/50 border border-white/5 rounded-xl px-3 py-2.5"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <Avatar username={m.username} avatarIndex={m.avatarIndex} size="xs" />
                              <div className="min-w-0">
                                <span className="block text-sm text-surface-100 truncate">@{m.username || 'کاربر'}</span>
                                <span className="block text-[11px] text-surface-500">
                                  عضویت از {formatDate(m.joinedAt)}
                                </span>
                              </div>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span
                                className={`text-[11px] px-2.5 py-1 rounded-lg font-medium ${m.role === 'admin'
                                  ? 'bg-primary-500/15 text-primary-300 ring-1 ring-inset ring-primary-500/30'
                                  : 'bg-surface-800 text-surface-400 ring-1 ring-inset ring-white/5'
                                  }`}
                              >
                                {m.role === 'admin' ? 'مدیر' : 'عضو'}
                              </span>
                              {canRemove && (
                                <button
                                  type="button"
                                  onClick={() => handleRemove(m.id, m.username)}
                                  disabled={removingId === m.id}
                                  className="p-1.5 rounded-lg text-error-500 bg-error-500/10 hover:bg-error-500/20 transition-colors disabled:opacity-50 cursor-pointer"
                                  title="حذف عضو"
                                  aria-label={`حذف ${m.username}`}
                                >
                                  <XCircleIcon className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </section>

                  {isAdmin && (
                    <section className="space-y-2">
                      <h3 className="text-sm font-semibold text-surface-200">لینک دعوت</h3>
                      {inviteUrl ? (
                        <CopyLinkButton url={inviteUrl} />
                      ) : (
                        <button
                          type="button"
                          onClick={handleCopyInvite}
                          disabled={busy}
                          className="btn-primary w-full rounded-xl px-6 py-3 text-base disabled:opacity-50 cursor-pointer"
                        >
                          ساخت لینک دعوت
                        </button>
                      )}
                    </section>
                  )}
                </>
              ) : (
                <p className="text-sm text-surface-400 bg-surface-900/40 border border-dashed border-white/10 rounded-xl px-4 py-4">
                  برای مشاهده اعضای این کانال خصوصی باید عضو آن باشید.
                </p>
              )
            ) : (
              <>
                <p className="text-sm text-primary-200 bg-primary-500/10 border border-primary-500/20 rounded-xl px-4 py-3 mb-6">
                  این اتاق عمومی است — همه می‌توانند عضو شوند.
                </p>
                {isMember ? (
                  <div className="inline-flex items-center justify-center gap-2 w-full rounded-xl px-6 py-3 text-base font-medium bg-success-500/10 text-success-500 ring-1 ring-inset ring-success-500/30">
                    <CheckCircleIcon className="w-5 h-5" />
                    شما عضو هستید
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleJoin}
                    disabled={busy}
                    className="btn-primary w-full rounded-xl px-6 py-3 text-base disabled:opacity-50 cursor-pointer"
                  >
                    عضویت در اتاق
                  </button>
                )}
              </>
            )}
          </>
        ) : null}
      </div>
    </div>,
    document.body,
  );
}
