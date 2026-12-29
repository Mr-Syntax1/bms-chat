import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { sileo } from 'sileo';
import Avatar from './Avatar';
import ConfirmDialog from './ConfirmDialog';
import { useFocusTrap } from '../hooks/useFocusTrap';
import {
  CopyIcon,
  UsersIcon,
  LockIcon,
  ClockIcon,
  AlertTriangleIcon,
  XCircleIcon,
  CheckCircleIcon,
} from './icons';

function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('fa-IR', { year: 'numeric', month: 'long', day: 'numeric' });
}

function copyToClipboard(text) {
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

function Spinner() {
  return <span className="inline-block h-4 w-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />;
}

function CopyableInviteLink({ url }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(async () => {
    try {
      await copyToClipboard(url);
      setCopied(true);
      sileo.success({ title: 'کپی شد', description: 'لینک دعوت در کلیپ‌بورد قرار گرفت.' });
      setTimeout(() => setCopied(false), 1800);
    } catch {
      sileo.error({ title: 'خطا', description: 'کپی لینک انجام نشد.' });
    }
  }, [url]);

  return (
    <div className="flex items-center gap-2 rounded-xl surface-control p-1.5">
      <span
        dir="ltr"
        className="min-w-0 flex-1 truncate px-2 font-mono text-[11px] text-surface-300 select-all"
      >
        {url}
      </span>
      <button
        type="button"
        onClick={handleCopy}
        aria-label="کپی لینک دعوت"
        className={`inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-400 ${
          copied
            ? 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/25'
            : 'bg-primary-600 text-white hover:bg-primary-500'
        }`}
      >
        {copied ? <CheckCircleIcon className="h-4 w-4" /> : <CopyIcon className="h-4 w-4" />}
        {copied ? 'کپی شد' : 'کپی'}
      </button>
    </div>
  );
}

function StatCard({ icon, label, value }) {
  return (
    <div className="surface-card flex min-w-0 items-center gap-2.5 rounded-xl p-3">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-primary-500/10 text-primary-300 ring-1 ring-primary-500/15">
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[10px] text-surface-500">{label}</span>
        <span className="mt-0.5 block truncate text-xs font-semibold text-surface-100">{value}</span>
      </span>
    </div>
  );
}

function InviteSection({ inviteUrl, isAdmin, busy, onCreateInvite }) {
  return (
    <section className="surface-control space-y-3 rounded-2xl p-4">
      <div className="flex items-center gap-2.5">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-primary-500/10 text-primary-300 ring-1 ring-primary-500/15">
          <UsersIcon className="h-[18px] w-[18px]" />
        </span>
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-surface-100">دعوت به اتاق</h3>
          <p className="mt-0.5 text-[11px] leading-5 text-surface-500">
            لینک دعوت را برای دوستانتان بفرستید تا عضو این اتاق شوند.
          </p>
        </div>
      </div>

      {inviteUrl ? (
        <CopyableInviteLink url={inviteUrl} />
      ) : isAdmin ? (
        <button
          type="button"
          onClick={onCreateInvite}
          disabled={busy}
          className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-primary-500 active:scale-[0.99] cursor-pointer disabled:opacity-50 disabled:pointer-events-none focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
        >
          {busy ? <Spinner /> : <UsersIcon className="h-[18px] w-[18px]" />}
          {busy ? 'در حال ساخت لینک…' : 'ساخت لینک دعوت'}
        </button>
      ) : (
        <p className="rounded-xl border border-dashed border-white/10 bg-white/[0.02] px-4 py-3 text-xs leading-6 text-surface-500">
          فقط مدیر اتاق می‌تواند لینک دعوت بسازد.
        </p>
      )}
    </section>
  );
}

export default function RoomInfoModal({
  roomName,
  onClose,
  onGetRoomInfo,
  onGetInviteInfo,
  onCreateInvite,
  onUpdateDescription,
  onJoin,
  onRemoveMember,
  currentUserId,
}) {
  const navigate = useNavigate();
  const [info, setInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [removingId, setRemovingId] = useState(null);
  const [inviteInfo, setInviteInfo] = useState(null);
  const [bioDraft, setBioDraft] = useState('');
  const [savingBio, setSavingBio] = useState(false);
  const [confirmState, setConfirmState] = useState(null);
  const trapRef = useFocusTrap(!confirmState);

  const origin = typeof window !== 'undefined' ? window.location.origin : '';

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const res = await onGetRoomInfo?.(roomName);
      if (cancelled) return;
      if (res?.room) {
        setInfo(res.room);
        setBioDraft(res.room.description || '');
      } else if (res?.error) {
        setError(res.error);
      }
      setLoading(false);
    })();
    return () => { cancelled = true; };
  }, [roomName, onGetRoomInfo]);

  useEffect(() => {
    let cancelled = false;
    if (!roomName || !onGetInviteInfo) return undefined;
    (async () => {
      const res = await onGetInviteInfo(roomName);
      if (!cancelled && res?.success) setInviteInfo(res);
    })();
    return () => { cancelled = true; };
  }, [roomName, onGetInviteInfo]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !confirmState) onClose?.();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose, confirmState]);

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
    sileo.success({ title: 'عضو شدید', description: 'با موفقیت به اتاق عضو شدید.' });
    const infoRes = await onGetRoomInfo?.(roomName);
    if (infoRes?.room) {
      setInfo(infoRes.room);
      setBioDraft(infoRes.room.description || '');
    }
    setBusy(false);
  }, [roomName, onJoin, onGetRoomInfo]);

  const handleRemove = useCallback(async (memberId, memberName) => {
    setRemovingId(memberId);
    const res = await onRemoveMember?.(roomName, memberId);
    if (res?.error) {
      sileo.error({ title: 'خطا', description: res.error });
    } else {
      setInfo((prev) => (prev ? {
        ...prev,
        members: (prev.members || []).filter((m) => m.id !== memberId),
        memberCount: Math.max(0, (prev.memberCount || 1) - 1),
      } : prev));
      sileo.success({ title: 'حذف شد', description: `${memberName} از اتاق حذف شد.` });
    }
    setRemovingId(null);
  }, [roomName, onRemoveMember]);

  const handleSaveBio = useCallback(async () => {
    if (!roomName) return;
    setSavingBio(true);
    const res = await onUpdateDescription?.(roomName, bioDraft.trim());
    if (res?.error) {
      sileo.error({ title: 'خطا', description: res.error });
    } else {
      const value = res?.description ?? bioDraft.trim();
      setInfo((prev) => (prev ? { ...prev, description: value } : prev));
      setBioDraft(value);
      sileo.success({ title: 'ذخیره شد', description: 'توضیحات اتاق به‌روزرسانی شد.' });
    }
    setSavingBio(false);
  }, [roomName, onUpdateDescription, bioDraft]);

  const isPrivate = Boolean(info?.isPrivate);
  const isMember = Boolean(info?.isMember);
  const isAdmin = info?.role === 'admin';
  const inviteCode = inviteInfo?.inviteCode || info?.invite?.code || null;
  const inviteUrl = inviteCode ? `${origin}/invite/${inviteCode}` : '';

  const handleCreateInvite = useCallback(async () => {
    if (inviteUrl) return;
    setBusy(true);
    const res = await onCreateInvite?.(roomName, { expiresIn: '7d', maxUses: 0 });
    if (res?.error) {
      sileo.error({ title: 'خطا', description: res.error });
    } else if (res?.inviteCode) {
      setInfo((prev) => (prev ? { ...prev, invite: { ...prev.invite, code: res.inviteCode } } : prev));
      setInviteInfo((prev) => ({ ...(prev || {}), success: true, inviteCode: res.inviteCode }));
    }
    setBusy(false);
  }, [inviteUrl, roomName, onCreateInvite]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-black/70 backdrop-blur-md sm:items-center sm:p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label="اطلاعات اتاق"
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
            <h2 className="truncate text-base font-bold text-surface-50 sm:text-lg">#{roomName}</h2>
            <p className="mt-0.5 truncate text-[11px] text-surface-500 sm:text-xs">
              {isPrivate ? 'کانال خصوصی' : 'کانال عمومی'}
              {info?.memberCount ? ` • ${info.memberCount} نفر` : ''}
            </p>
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
          {error && (
            <div className="flex items-center gap-2 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-300" role="alert">
              <AlertTriangleIcon className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {loading ? (
            <div className="space-y-3 animate-pulse" role="status" aria-label="در حال بارگذاری اطلاعات اتاق">
              <div className="surface-control h-28 rounded-2xl" />
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <div className="surface-control h-[66px] rounded-xl" />
                <div className="surface-control h-[66px] rounded-xl" />
                <div className="surface-control h-[66px] rounded-xl" />
              </div>
              <div className="surface-control h-40 rounded-2xl" />
            </div>
          ) : info ? (
            <>
              <section className="surface-control space-y-3 rounded-2xl p-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-surface-100">درباره اتاق</h3>
                  {isAdmin && (
                    <span className="text-[10px] tabular-nums text-surface-500">{bioDraft.length}/200</span>
                  )}
                </div>
                {isAdmin ? (
                  <>
                    <textarea
                      value={bioDraft}
                      onChange={(e) => setBioDraft(e.target.value)}
                      maxLength={200}
                      rows={3}
                      dir="auto"
                      placeholder="یه توضیح کوتاه درباره‌ی این اتاق بنویسید…"
                      className="min-h-[84px] w-full resize-none rounded-xl border border-white/[0.07] bg-surface-950/50 px-3.5 py-3 text-[16px] leading-7 text-surface-100 placeholder:text-surface-600 outline-none transition focus:border-primary-500/60 focus:ring-2 focus:ring-primary-500/20"
                    />
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={handleSaveBio}
                        disabled={savingBio || bioDraft.trim() === (info.description || '')}
                        className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-primary-500 cursor-pointer disabled:opacity-40 disabled:pointer-events-none focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
                      >
                        {savingBio && <Spinner />}
                        {savingBio ? 'در حال ذخیره…' : 'ذخیره توضیحات'}
                      </button>
                    </div>
                  </>
                ) : (
                  <p className="whitespace-pre-wrap break-words text-sm leading-7 text-surface-300">
                    {info.description || 'هنوز توضیحی برای این اتاق ثبت نشده.'}
                  </p>
                )}
              </section>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <StatCard
                  icon={<UsersIcon className="h-4 w-4" />}
                  label="تعداد اعضا"
                  value={`${info.memberCount} نفر`}
                />
                <StatCard
                  icon={<ClockIcon className="h-4 w-4" />}
                  label="تاریخ ساخت"
                  value={formatDate(info.createdAt)}
                />
                {info.createdByUsername && (
                  <StatCard
                    icon={<LockIcon className="h-4 w-4" />}
                    label="سازنده"
                    value={info.createdByUsername}
                  />
                )}
              </div>

              {isPrivate ? (
                isMember ? (
                  <>
                    <section className="space-y-2.5">
                      <div className="flex items-center justify-between px-1">
                        <h3 className="text-sm font-semibold text-surface-100">اعضا</h3>
                        <span className="rounded-full bg-white/[0.05] px-2.5 py-1 text-[10px] text-surface-400">
                          {(info.members || []).length} نفر
                        </span>
                      </div>
                      <ul className="max-h-64 space-y-2 overflow-y-auto pe-1 scrollbar-thin">
                        {(info.members || []).map((m) => {
                          const isMe = m.id === currentUserId;
                          const canRemove = isAdmin && !isMe && m.role !== 'admin';
                          return (
                            <li
                              key={m.id}
                              className="surface-control flex items-center gap-2 rounded-xl p-2"
                            >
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
                                  <span className="block truncate text-sm text-surface-100">
                                    {m.username || 'کاربر'}
                                  </span>
                                  <span className="block text-[10px] text-surface-500">
                                    عضو از {formatDate(m.joinedAt)}
                                  </span>
                                </span>
                              </button>
                              <div className="flex shrink-0 items-center gap-1.5">
                                <span
                                  className={`rounded-lg px-2 py-1 text-[10px] font-medium ${
                                    m.role === 'admin'
                                      ? 'bg-primary-500/15 text-primary-300 ring-1 ring-inset ring-primary-500/25'
                                      : 'bg-surface-800 text-surface-400 ring-1 ring-inset ring-white/5'
                                  }`}
                                >
                                  {m.role === 'admin' ? 'مدیر' : 'عضو'}
                                </span>
                                {canRemove && (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmState({ memberId: m.id, memberName: m.username, type: 'remove' })}
                                    disabled={removingId === m.id}
                                    className="grid h-11 w-11 place-items-center rounded-xl bg-red-500/10 text-red-300 transition-colors hover:bg-red-500/20 cursor-pointer disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
                                    title="حذف عضو"
                                    aria-label={`حذف ${m.username}`}
                                  >
                                    <XCircleIcon className="h-4 w-4" />
                                  </button>
                                )}
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    </section>

                    <InviteSection
                      inviteUrl={inviteUrl}
                      isAdmin={isAdmin}
                      busy={busy}
                      onCreateInvite={handleCreateInvite}
                    />
                  </>
                ) : (
                  <p className="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] px-4 py-4 text-sm leading-7 text-surface-400">
                    برای مشاهده‌ی اعضای این کانال خصوصی باید عضو آن شوید.
                  </p>
                )
              ) : isMember ? (
                <InviteSection
                  inviteUrl={inviteUrl}
                  isAdmin={isAdmin}
                  busy={busy}
                  onCreateInvite={handleCreateInvite}
                />
              ) : (
                <button
                  type="button"
                  onClick={handleJoin}
                  disabled={busy}
                  className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-primary-500 cursor-pointer disabled:opacity-50 disabled:pointer-events-none focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
                >
                  {busy && <Spinner />}
                  عضویت در اتاق
                </button>
              )}
            </>
          ) : null}
        </div>
      </div>

      <ConfirmDialog
        isOpen={confirmState?.type === 'remove'}
        onClose={() => setConfirmState(null)}
        onConfirm={() => handleRemove(confirmState?.memberId, confirmState?.memberName)}
        title="حذف عضو"
        message={`آیا از حذف «${confirmState?.memberName || ''}» از این اتاق مطمئن هستید؟`}
        confirmLabel="حذف"
        danger
      />
    </div>,
    document.body,
  );
}
