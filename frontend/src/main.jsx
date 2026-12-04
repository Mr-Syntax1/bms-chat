import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { installThreeConsoleFilter } from './lib/threeConsole.js'

// هشدار منسوخ‌شدن THREE.Clock از داخل @react-three/fiber می‌آید (نه کد ما)
installThreeConsoleFilter()

// پرامپت نصب ممکن است قبل از mount شدن ری‌اکت شلیک شود؛ پس همین‌جا و در اولین فرصت می‌گیریمش.
if (typeof window !== 'undefined') {
  window.__deferredInstallPrompt = window.__deferredInstallPrompt || null;

  window.addEventListener('beforeinstallprompt', (e) => {
    // جلوگیری از پرامپت خودکار مرورگر تا خودمان با کلیک کاربر نشانش دهیم.
    e.preventDefault();
    window.__deferredInstallPrompt = e;
    window.dispatchEvent(new Event('pwa:beforeinstallprompt'));
  });

  window.addEventListener('appinstalled', () => {
    window.__deferredInstallPrompt = null;
  });

  // قطع شبکه: به صفحه آفلاین برو (بازگشت پس از وصل شدن در OfflinePage انجام می‌شود)
  window.addEventListener('offline', () => {
    if (window.location.pathname !== '/offline') {
      const from = `${window.location.pathname}${window.location.search}`;
      window.location.href = `/offline?from=${encodeURIComponent(from)}`;
    }
  });
}

createRoot(document.getElementById('root')).render(
    <StrictMode>
      <App />
    </StrictMode>
)
