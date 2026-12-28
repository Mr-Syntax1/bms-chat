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

function CopyableInviteLink({ url }) {
  const handleCopy = useCallback(async () => {
    try {
      await copyToClipboard(url);
      sileo.success({ title: 'لینک دعوت کپی شد' });
    } catch {
      sileo.error({ title: 'خطا', description: 'کپی لینک ممکن نشد.' });
    }
  }, [url]);

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="w-full glass-panel rounded-xl px-4 py-3 flex items-center justify-between gap-2 cursor-pointer hover:bg-white/5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
      aria-label="کپی لینک دعوت"
    >
      <span className="truncate text-sm text-surface-300 font-mono" dir="ltr">{url}</span>
      <CopyIcon className="w-5 h-5 shrink-0 text-primary-400" />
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
      } else if (res?.error) setError(res.error);
      setLoading(false);
    })();
    return () => { cancelled = true; };
  }, [roomName, onGetRoomInfo]);

  // لینک دعوت را برای همه اعضا می‌گیریم تا قابل کپی باشد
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
    sileo.success({ title: 'عضو شدید', description: 'با موفقیت به اتاق پیوستید.' });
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
      setInfo((prev) => prev ? {
        ...prev,
        members: (prev.members || []).filter((m) => m.id !== memberId),
        memberCount: Math.max(0, (prev.memberCount || 1) - 1),
      } : prev);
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
      setInfo((prev) => prev ? { ...prev, invite: { ...prev.invite, code: res.inviteCode } } : prev);
      setInviteInfo((prev) => ({ ...(prev || {}), success: true, inviteCode: res.inviteCode }));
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

        <div className="flex items-center gap-3 mb-6 ps-10">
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
            {/* توضیحات اتاق — ادمین قابل ویرایش، بقیه فقط خواندنی */}
            <section className="mb-6 space-y-2">
              <label className="block text-xs text-surface-400">توضیحات اتاق</label>
              {isAdmin ? (
                <>
                  <textarea
                    value={bioDraft}
                    onChange={(e) => setBioDraft(e.target.value)}
                    maxLength={200}
                    rows={2}
                    placeholder="درباره این اتاق بنویسید..."
                    className="w-full bg-surface-800/60 border border-white/10 rounded-xl px-4 py-3 text-[16px] text-surface-50 focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none resize-none"
                  />
                  <button
                    type="button"
                    onClick={handleSaveBio}
                    disabled={savingBio || bioDraft.trim() === (info.description || '')}
                    className="btn-primary rounded-xl px-5 py-2.5 text-sm cursor-pointer disabled:opacity-50"
                  >
                    {savingBio ? 'در حال ذخیره...' : 'ذخیره توضیحات'}
                  </button>
                </>
              ) : (
                <p className="text-sm text-surface-300 leading-relaxed">
                  {info.description || 'توضیحاتی برای این اتاق ثبت نشده است.'}
                </p>
              )}
            </section>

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
                            <button
                              type="button"
                              onClick={() => m.username && navigate(`/profile/${encodeURIComponent(m.username)}`)}
                              disabled={!m.username}
                              className="flex items-center gap-2.5 min-w-0 flex-1 text-start cursor-pointer hover:bg-white/5 rounded-lg p-1.5 -m-1.5 transition-colors disabled:cursor-default focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
                              aria-label={`مشاهده پروفایل ${m.username || ''}`}
                            >
                              <Avatar
                                username={m.username}
                                avatarIndex={m.avatarIndex}
                                avatarUrl={m.avatarUrl}
                                avatarThumbUrl={m.avatarThumbUrl}
                                size="xs"
                              />
                              <div className="min-w-0">
                                <span className="block text-sm text-surface-100 truncate">{m.username || 'کاربر'}</span>
                                <span className="block text-[11px] text-surface-500">
                                  عضویت از {formatDate(m.joinedAt)}
                                </span>
                              </div>
                            </button>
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
                                  onClick={() => setConfirmState({ memberId: m.id, memberName: m.username, type: 'remove' })}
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

                  <section className="space-y-2">
                    <h3 className="text-sm font-semibold text-surface-200">لینک دعوت</h3>
                    {inviteUrl ? (
                      <CopyableInviteLink url={inviteUrl} />
                    ) : isAdmin ? (
                      <button
                        type="button"
                        onClick={handleCreateInvite}
                        disabled={busy}
                        className="btn-primary w-full rounded-xl px-6 py-3 text-base disabled:opacity-50 cursor-pointer"
                      >
                        ساخت لینک دعوت
                      </button>
                    ) : (
                      <p className="text-xs text-surface-500">لینک دعوتی هنوز ساخته نشده است.</p>
                    )}
                  </section>
                </>
              ) : (
                <p className="text-sm text-surface-400 bg-surface-900/40 border border-dashed border-white/10 rounded-xl px-4 py-4">
                  برای مشاهده اعضای این کانال خصوصی باید عضو آن باشید.
                </p>
              )
            ) : isMember ? (
              <section className="space-y-2">
                <h3 className="text-sm font-semibold text-surface-200">لینک دعوت</h3>
                {inviteUrl ? (
                  <CopyableInviteLink url={inviteUrl} />
                ) : isAdmin ? (
                  <button
                    type="button"
                    onClick={handleCreateInvite}
                    disabled={busy}
                    className="btn-primary w-full rounded-xl px-6 py-3 text-base disabled:opacity-50 cursor-pointer"
                  >
                    ساخت لینک دعوت
                  </button>
                ) : (
                  <p className="text-xs text-surface-500">لینک دعوتی هنوز ساخته نشده است.</p>
                )}
              </section>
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
        ) : null}
      </div>

      <ConfirmDialog
        isOpen={confirmState?.type === 'remove'}
        onClose={() => setConfirmState(null)}
        onConfirm={() => handleRemove(confirmState?.memberId, confirmState?.memberName)}
        title="حذف عضو"
        message={`آیا از حذف «${confirmState?.memberName || ''}» از اتاق مطمئن هستید؟`}
        confirmLabel="حذف"
        danger
      />
    </div>,
    document.body,
  );
}
