import { Toaster } from 'sileo';
import { createPortal } from 'react-dom';

const toaster = (
  <Toaster
    position="top-center"
    theme="dark"
    options={{ // به جای toastOptions از options استفاده کن
      duration: 4000,
      fill: '#171717', // این خط پس‌زمینه را تیره می‌کند
      styles: { //  برای اینکه متن‌ها روی پس‌زمینه تیره خوانا باشند
        title: 'text-white! text-center!',
        description: 'text-white/75! text-center!', 
      },
    }}
  />
);

export default function ToastProvider({ children }) {
  // Toaster را به body پورتال می‌کنیم تا از stacking context والد (مثل #root با
  // z-index:1) خارج شود و روی مودال‌های z-[100] که هم به body پورتال شده‌اند بیفتد.
  const portalTarget = typeof document !== 'undefined' ? document.body : null;

  return (
    <>
      {children}
      {portalTarget ? createPortal(toaster, portalTarget) : null}
    </>
  );
}