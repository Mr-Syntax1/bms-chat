import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { WifiOffIcon, RefreshIcon, ArrowRightIcon } from '../components/icons';
import { usePageMeta } from '../hooks/usePageMeta';

export default function OfflinePage() {
  const navigate = useNavigate();

  usePageMeta({
    title: 'اتصال برقرار نیست — BMS Chat',
    description: 'اتصال به اینترنت برقرار نیست. لطفاً بررسی کنید.',
  });
  const [searchParams] = useSearchParams();
  const from = searchParams.get('from') || '';

  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine
  );
  const [retrying, setRetrying] = useState(false);
  const [redirecting, setRedirecting] = useState(false);
  const redirectTimerRef = useRef(null);

  const goBack = useCallback(() => {
    if (from) {
      navigate(from, { replace: true });
      return;
    }
    if (window.history.length > 1) navigate(-1);
    else navigate('/', { replace: true });
  }, [from, navigate]);

  const retry = useCallback(() => {
    setRetrying(true);
    if (typeof navigator !== 'undefined' && navigator.onLine) {
      goBack();
    } else {
      setIsOnline(false);
    }
    setTimeout(() => setRetrying(false), 900);
  }, [goBack]);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      setRedirecting(true);
      clearTimeout(redirectTimerRef.current);
      redirectTimerRef.current = setTimeout(() => {
        navigate(from || '/', { replace: true });
      }, 1500);
    };

    const handleOffline = () => {
      setIsOnline(false);
      setRedirecting(false);
      clearTimeout(redirectTimerRef.current);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      clearTimeout(redirectTimerRef.current);
    };
  }, [from, navigate]);

  return (
    <div
      className="min-h-[100dvh] w-full flex items-center justify-center p-4 sm:p-6 relative bg-transparent text-surface-50 overflow-hidden"
      dir="rtl"
    >
      <div className="w-full max-w-lg glass-panel-strong rounded-3xl p-8 sm:p-12 shadow-xl text-center animate-fade-in">
        {/* تصویرسازی سیگنال قطع */}
        <div className="flex justify-center mb-5">
          <div className="relative w-24 h-24">
            <span className="absolute inset-0 rounded-full border border-primary-500/20 animate-ping-slow" aria-hidden="true" />
            <span className="absolute inset-2 rounded-full border border-accent-500/20 animate-ping-slow" style={{ animationDelay: '1.2s' }} aria-hidden="true" />
            <div className="relative w-full h-full rounded-3xl bg-linear-to-br from-primary-500/20 to-accent-500/20 border border-white/10 flex items-center justify-center text-primary-300">
              <WifiOffIcon className="w-12 h-12" />
            </div>
          </div>
        </div>

        <h1 className="text-2xl font-bold text-surface-50">اتصال به اینترنت برقرار نیست</h1>
        <p className="mt-2 text-sm sm:text-base text-surface-400 leading-relaxed">
          لطفاً اتصال اینترنت خود را بررسی کنید و دوباره تلاش کنید.
        </p>

        {/* وضعیت */}
        <div className="mt-5 inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-surface-900/60 border border-white/10 text-xs">
          <span className={`w-2 h-2 rounded-full ${isOnline ? 'bg-success-500' : 'bg-red-500'} ${isOnline ? '' : 'animate-pulse-soft'}`} />
          <span className={isOnline ? 'text-success-500' : 'text-red-300'}>
            {isOnline ? 'آنلاین — در حال اتصال...' : 'آفلاین'}
          </span>
        </div>

        {from && redirecting && (
          <p className="mt-3 inline-flex items-center gap-2 text-xs text-surface-400">
            <span className="w-4 h-4 rounded-full border-2 border-primary-500/30 border-t-primary-400 animate-spin" />
            در حال انتقال به صفحه ورود...
          </p>
        )}

        <div className="mt-7 flex flex-col sm:flex-row items-stretch justify-center gap-2.5">
          <button
            type="button"
            onClick={retry}
            disabled={retrying}
            className="cozy-pop-in inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold bg-primary-600 hover:bg-primary-700 text-white shadow-glow-primary transition-colors disabled:opacity-60 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
          >
            <RefreshIcon className={`w-4 h-4 ${retrying ? 'animate-spin' : ''}`} />
            تلاش دوباره
          </button>
          <button
            type="button"
            onClick={goBack}
            className="cozy-pop-in inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-medium text-surface-200 bg-white/5 hover:bg-white/10 border border-white/10 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
            style={{ animationDelay: '80ms' }}
          >
            <ArrowRightIcon className="w-4 h-4" />
            بازگشت به صفحه قبل
          </button>
        </div>
      </div>
    </div>
  );
}
