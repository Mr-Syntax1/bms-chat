import { useCallback, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useFocusTrap } from '../hooks/useFocusTrap';

export default function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title = 'تأیید',
  message = '',
  confirmLabel = 'تأیید',
  cancelLabel = 'انصراف',
  danger = false,
}) {
  const trapRef = useFocusTrap(isOpen);

  const handleClose = useCallback(() => onClose?.(), [onClose]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') handleClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isOpen, handleClose]);

  if (!isOpen || typeof document === 'undefined') return null;

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-md"
        onClick={handleClose}
        aria-hidden="true"
      />
      <div
        ref={trapRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="relative glass-panel-strong rounded-2xl p-6 max-w-sm w-full cozy-pop-in"
      >
        <h3 className="text-lg font-bold text-surface-50 mb-2">{title}</h3>
        <p className="text-sm text-surface-400 mb-6">{message}</p>
        <div className="flex gap-3 justify-end">
          <button
            type="button"
            onClick={handleClose}
            className="px-4 py-2 rounded-xl bg-surface-800 hover:bg-surface-700 text-surface-300 cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm?.();
              handleClose();
            }}
            className={`px-4 py-2 rounded-xl cursor-pointer text-white ${
              danger ? 'bg-error-500 hover:bg-error-600' : 'btn-primary'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
