import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { apiRequest } from '../hooks/useChat';
import { usePageMeta } from '../hooks/usePageMeta';
import {
  UsersIcon,
  LockIcon,
  ClockIcon,
  CheckCircleIcon,
  AlertTriangleIcon,
  RefreshIcon,
} from '../components/icons';

const STATE = {
  LOADING: 'loading',
  READY: 'ready',
  EXPIRED: 'expired',
  MAX_USES: 'max_uses',
  INVALID: 'invalid',
  JOINED: 'joined',
};

function ErrorState({ kind }) {
  const config = {
    [STATE.EXPIRED]: {
      icon: <ClockIcon className="w-10 h-10" />,
      title: 'لینک دعوت منقضی شده',
      text: 'این لینک دعوت منقضی شده است. از مدیر اتاق لینک جدید بخواهید.',
    },
    [STATE.MAX_USES]: {
      icon: <UsersIcon className="w-10 h-10" />,
      title: 'ظرفیت دعوت تکمیل شده',
      text: 'این لینک به حداکثر تعداد استفاده رسیده است.',
    },
    [STATE.INVALID]: {
      icon: <AlertTriangleIcon className="w-10 h-10" />,
      title: 'لینک نامعتبر',
      text: 'این لینک دعوت وجود ندارد یا غیرفعال شده است.',
    },
    [STATE.JOINED]: {
      icon: <CheckCircleIcon className="w-10 h-10" />,
      title: 'شما از قبل عضو هستید',
      text: 'شما در حال حاضر عضو این اتاق هستید.',
    },
  }[kind] || {
    icon: <AlertTriangleIcon className="w-10 h-10" />,
    title: 'خطا',
    text: 'مشکلی پیش آمد. دوباره تلاش کنید.',
  };

  return (
    <div className="flex flex-col items-center text-center gap-3 animate-fade-in">
      <div className="w-16 h-16 rounded-2xl bg-surface-900/70 border border-white/10 flex items-center justify-center text-primary-300">
        {config.icon}
      </div>
      <h2 className="text-lg font-bold text-surface-50">{config.title}</h2>
      <p className="text-sm text-surface-400 leading-relaxed">{config.text}</p>
      <Link
        to="/"
        className="mt-2 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium bg-primary-600 hover:bg-primary-700 text-white shadow-glow-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
      >
        بازگشت به خانه
      </Link>
    </div>
  );
}

export default function InvitePage({ user, chat }) {
  const { code } = useParams();
  const navigate = useNavigate();

  usePageMeta({
    title: 'دعوت به اتاق — BMS Chat',
    description: 'شما به یک اتاق چت دعوت شده‌اید. برای پیوستن کلیک کنید.',
  });
  const [state, setState] = useState(STATE.LOADING);
  const [info, setInfo] = useState(null);
  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState('');

  const fetchInfo = useCallback(async () => {
    try {
      const res = await apiRequest(`/api/rooms/invite/${encodeURIComponent(code)}/info`);
      if (res.isMember) return { state: STATE.JOINED, room: res.room || null };
      return { state: STATE.READY, room: res.room || null };
    } catch (err) {
      const kind = err?.message || 'invalid';
      if (kind === 'expired') return { state: STATE.EXPIRED, room: null };
      if (kind === 'max_uses') return { state: STATE.MAX_USES, room: null };
      return { state: STATE.INVALID, room: null };
    }
  }, [code]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const result = await fetchInfo();
      if (cancelled) return;
      setInfo(result.room);
      setState(result.state);
    })();
    return () => { cancelled = true; };
  }, [fetchInfo]);

  const loadInfo = useCallback(async () => {
    setState(STATE.LOADING);
    setJoinError('');
    const result = await fetchInfo();
    setInfo(result.room);
    setState(result.state);
  }, [fetchInfo]);

  const handleJoin = useCallback(async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    setJoining(true);
    setJoinError('');
    const res = await chat?.joinByInvite?.(code);
    if (res?.error) {
      setJoinError(res.error);
      if (res.error === 'expired') setState(STATE.EXPIRED);
      else if (res.error === 'max_uses') setState(STATE.MAX_USES);
      else if (res.error === 'invalid') setState(STATE.INVALID);
    } else {
      setState(STATE.JOINED);
      setTimeout(() => navigate('/chat'), 800);
    }
    setJoining(false);
  }, [user, chat, code, navigate]);

  return (
    <div className="min-h-[100dvh] w-full flex items-center justify-center p-4 sm:p-6 relative bg-transparent text-surface-50" dir="rtl">
      <div className="w-full max-w-md glass-panel-strong rounded-3xl p-8 sm:p-10 shadow-xl animate-fade-in">
        {state === STATE.LOADING && (
          <div className="flex flex-col items-center gap-3 py-8">
            <span className="w-8 h-8 rounded-full border-2 border-primary-500/30 border-t-primary-400 animate-spin" />
            <p className="text-sm text-surface-400">در حال بررسی لینک دعوت...</p>
          </div>
        )}

        {state !== STATE.LOADING && state !== STATE.READY && state !== STATE.JOINED && (
          <ErrorState kind={state} />
        )}

        {state === STATE.JOINED && (
          <div className="flex flex-col items-center text-center gap-3 animate-fade-in">
            <div className="w-16 h-16 rounded-2xl bg-success-500/15 border border-success-500/30 flex items-center justify-center text-success-500">
              <CheckCircleIcon className="w-9 h-9" />
            </div>
            <h2 className="text-lg font-bold text-surface-50">شما عضو این اتاق هستید</h2>
            <p className="text-sm text-surface-400">
              {info?.name ? `اتاق #${info.name}` : 'این اتاق'} در دسترس شماست.
            </p>
            <Link
              to="/chat"
              className="mt-2 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium bg-primary-600 hover:bg-primary-700 text-white shadow-glow-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
            >
              ورود به اتاق
            </Link>
          </div>
        )}

        {state === STATE.READY && (
          <div className="flex flex-col items-center text-center gap-4 animate-fade-in">
            <div className="w-20 h-20 rounded-3xl bg-linear-to-br from-primary-500/25 to-accent-500/25 border border-white/10 flex items-center justify-center text-primary-300 shadow-glow-primary">
              <LockIcon className="w-9 h-9" />
            </div>

            <div className="space-y-1">
              <h1 className="text-2xl font-black text-surface-50 tracking-tight break-all">
                #{info?.name}
              </h1>
              {info?.inviterUsername && (
                <p className="text-xs text-surface-500">دعوت از طرف @{info.inviterUsername}</p>
              )}
            </div>

            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface-900/60 border border-white/10 text-xs text-surface-300">
              <UsersIcon className="w-4 h-4" />
              {info?.memberCount ?? 0} عضو
            </span>

            {joinError && (
              <p className="text-xs text-red-300 bg-red-500/10 border border-red-500/20 rounded-xl px-3 py-2 w-full">
                {joinError}
              </p>
            )}

            {user ? (
              <button
                type="button"
                onClick={handleJoin}
                disabled={joining}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-semibold bg-primary-600 hover:bg-primary-700 text-white shadow-glow-primary transition-colors disabled:opacity-50 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
              >
                {joining ? (
                  <>
                    <span className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                    در حال پیوستن...
                  </>
                ) : (
                  <>
                    <UsersIcon className="w-4 h-4" />
                    پیوستن به اتاق
                  </>
                )}
              </button>
            ) : (
              <div className="w-full space-y-2">
                <p className="text-xs text-surface-500">برای پیوستن ابتدا وارد حساب خود شوید.</p>
                <div className="flex gap-2">
                  <Link
                    to="/login"
                    className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium bg-primary-600 hover:bg-primary-700 text-white shadow-glow-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
                  >
                    ورود
                  </Link>
                  <Link
                    to="/register"
                    className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium bg-surface-800 hover:bg-surface-700 text-surface-100 border border-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
                  >
                    ثبت‌نام
                  </Link>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={loadInfo}
              className="inline-flex items-center gap-1.5 text-xs text-surface-500 hover:text-surface-300 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400 rounded"
            >
              <RefreshIcon className="w-3.5 h-3.5" />
              بررسی مجدد
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
