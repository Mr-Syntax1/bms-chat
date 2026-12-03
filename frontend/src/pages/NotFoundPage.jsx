import { Link } from 'react-router-dom';
import { CompassIcon, HomeIcon, MailIcon } from '../components/icons';
import { usePageMeta } from '../hooks/usePageMeta';

const FLOATERS = [
  { top: '12%', left: '14%', size: 10, delay: '0s', color: 'bg-primary-400/40' },
  { top: '22%', right: '16%', size: 7, delay: '1.4s', color: 'bg-accent-400/40' },
  { bottom: '20%', left: '20%', size: 6, delay: '2.6s', color: 'bg-cyan-400/40' },
  { bottom: '14%', right: '22%', size: 9, delay: '3.8s', color: 'bg-primary-300/40' },
];

export default function NotFoundPage() {
  usePageMeta({
    title: 'صفحه پیدا نشد — BMS Chat',
    description: 'صفحه‌ای که به دنبال آن هستید پیدا نشد.',
  });

  return (
    <div
      className="min-h-[100dvh] w-full flex items-center justify-center p-4 sm:p-6 relative bg-transparent text-surface-50 overflow-hidden"
      dir="rtl"
    >
      {/* ذرات شناور پس‌زمینه */}
      <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
        {FLOATERS.map((f, i) => (
          <span
            key={i}
            className={`absolute rounded-full ${f.color} animate-float blur-sm`}
            style={{
              top: f.top,
              left: f.left,
              right: f.right,
              bottom: f.bottom,
              width: f.size,
              height: f.size,
              animationDelay: f.delay,
            }}
          />
        ))}
      </div>

      <div className="relative w-full max-w-lg glass-panel-strong rounded-3xl p-8 sm:p-12 shadow-xl text-center animate-fade-in">
        {/* تصویرسازی */}
        <div className="flex justify-center mb-3">
          <div className="relative animate-float">
            <div className="absolute inset-0 rounded-full bg-primary-500/20 blur-2xl" aria-hidden="true" />
            <div className="relative w-24 h-24 rounded-3xl bg-linear-to-br from-primary-500/20 to-accent-500/20 border border-white/10 flex items-center justify-center text-primary-300">
              <CompassIcon className="w-12 h-12" />
            </div>
            <span className="absolute -top-2 -left-2 w-4 h-4 rounded-md border border-accent-400/50 rotate-12" aria-hidden="true" />
            <span className="absolute -bottom-1 -right-3 w-3 h-3 rounded-full bg-primary-400/60" aria-hidden="true" />
          </div>
        </div>

        <p className="text-gradient-primary text-7xl sm:text-8xl font-black tracking-tight leading-none animate-fade-in">
          404
        </p>

        <h1 className="mt-4 text-2xl font-bold text-surface-50">صفحه پیدا نشد</h1>
        <p className="mt-2 text-sm sm:text-base text-surface-400 leading-relaxed">
          صفحه‌ای که دنبالش بودید وجود ندارد یا جابه‌جا شده است.
        </p>

        <div className="mt-7 flex flex-col sm:flex-row items-stretch justify-center gap-2.5">
          <Link
            to="/"
            className="cozy-pop-in inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold bg-primary-600 hover:bg-primary-700 text-white shadow-glow-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
            style={{ animationDelay: '80ms' }}
          >
            <HomeIcon className="w-4 h-4" />
            بازگشت به خانه
          </Link>
          <a
            href="mailto:support@bms-chat.local?subject=گزارش%20مشکل%20صفحه"
            className="cozy-pop-in inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-medium text-surface-200 bg-white/5 hover:bg-white/10 border border-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
            style={{ animationDelay: '160ms' }}
          >
            <MailIcon className="w-4 h-4" />
            گزارش مشکل
          </a>
        </div>
      </div>
    </div>
  );
}
