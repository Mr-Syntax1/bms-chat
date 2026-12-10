import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useFocusTrap } from '../hooks/useFocusTrap';

const STEPS = [
  'دکمه Share (مربع با فلش بالا) را در Safari بزنید.',
  'گزینه «Add to Home Screen» را انتخاب کنید.',
  'روی «Add» بزنید تا اپ نصب شود.',
  'اپ را از آیکون روی Home Screen باز کنید.',
  'در Settings، اعلان پوش را روشن کنید.',
];

export default function IOSInstallGuide({ onClose }) {
  const trapRef = useFocusTrap(true);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <section
        ref={trapRef}
        role="dialog"
        aria-modal="true"
        aria-label="راهنمای نصب روی iPhone"
        className="glass-panel-strong rounded-3xl p-6 sm:p-7 w-full max-w-sm text-start"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="text-lg font-bold text-surface-50 mb-4">نصب اپلیکیشن روی iPhone</h3>
        <ol className="space-y-3 text-sm text-surface-300">
          {STEPS.map((step, index) => (
            <li key={step} className="flex items-start gap-3">
              <span className="mt-0.5 grid place-items-center w-6 h-6 shrink-0 rounded-full bg-primary-500/20 text-primary-300 text-xs font-bold">
                {index + 1}
              </span>
              <span className="leading-6">{step}</span>
            </li>
          ))}
        </ol>
        <button
          type="button"
          onClick={onClose}
          className="mt-6 w-full rounded-xl px-4 py-3 text-sm font-medium text-white bg-primary-600 hover:bg-primary-500 transition-colors cursor-pointer"
        >
          فهمیدم
        </button>
      </section>
    </div>,
    document.body
  );
}
