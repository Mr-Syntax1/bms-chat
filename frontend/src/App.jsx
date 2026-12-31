import { setAblyAuthToken, closeAbly } from './lib/ably';
import { setApiToken, getApiToken } from './hooks/useChat';
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { useState, useEffect, useRef, Component, lazy, Suspense } from 'react';
import OfflinePage from './pages/OfflinePage';
const Login = lazy(() => import('./components/Login'));
const Register = lazy(() => import('./components/Register'));
const Chat = lazy(() => import('./components/Chat'));
const Profile = lazy(() => import('./pages/Profile'));
const Settings = lazy(() => import('./pages/Settings'));
const InvitePage = lazy(() => import('./pages/InvitePage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));
import { useChat, setChatNavigator } from './hooks/useChat';
import ToastProvider from './providers/ToastProvider';
import LoadingSpinner from './components/LoadingSpinner';
import { loadUiPrefs, applyUiPrefs, subscribeUiPrefs } from './lib/uiPrefs';
import {
  applyBackgroundTheme,
  applyInitialCachedAppearance,
  loadCachedAppearance,
  saveCachedAppearance,
} from './lib/backgroundPresets';
import { ensurePushSubscription } from './lib/pushNotifications';
import { initNotificationSound } from './lib/notificationSound';
import {
  loadAuthToken,
  saveAuthToken,
  clearAuthToken,
} from './lib/authToken';
import { setSessionExpiredHandler } from './lib/session';
import { cancelAllUploads } from './lib/uploadManager';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

applyInitialCachedAppearance();

function NavigationBridge() {
  const navigate = useNavigate();
  useEffect(() => {
    setChatNavigator((to, options) => navigate(to, options));
    return () => setChatNavigator(null);
  }, [navigate]);
  return null;
}

// هدایت به صفحه‌ی آفلاین وقتی مرورگر قطع بودن اینترنت را گزارش می‌دهد
function NetworkGuard() {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const goOffline = () => {
      if (location.pathname === '/offline') return;
      const from = `${location.pathname}${location.search}`;
      navigate(`/offline?from=${encodeURIComponent(from)}`, { replace: true });
    };

    const handleOffline = () => goOffline();

    // اگر صفحه در حالت آفلاین باز شده باشد، رویداد offline شلیک نمی‌شود
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      goOffline();
    }

    window.addEventListener('offline', handleOffline);
    return () => window.removeEventListener('offline', handleOffline);
  }, [navigate, location.pathname, location.search]);

  return null;
}

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error('[App] Unhandled render error:', error, info?.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return <OfflinePage />;
    }
    return this.props.children;
  }
}

function App() {
  const [authUser, setAuthUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const chat = useChat();
  const [uiPrefs, setUiPrefs] = useState(loadUiPrefs);
  const { connectSocket, disconnectSocket, logout: chatLogout } = chat;

  // وقتی نشست منقضی/باطل می‌شود، state محلی و Ably کاملاً پاک شوند.
  useEffect(() => {
    setSessionExpiredHandler(() => {
      try { cancelAllUploads(); } catch { /* ignore */ }
      try { chatLogout(); } catch { /* ignore */ }
      setAuthUser(null);
    });
    return () => setSessionExpiredHandler(null);
  }, [chatLogout]);

  useEffect(() => {
    applyUiPrefs(uiPrefs);
    return subscribeUiPrefs(setUiPrefs);
  }, []);

  // پس‌زمینه‌ی چت متعلق به کاربر است و از تنظیمات سرور اعمال می‌شود.
  // برای بازدیدکننده‌ی بدون نشست (ورود/ثبت‌نام) آخرین پس‌زمینه‌ی ذخیره‌شده روی
  // همین دستگاه اعمال می‌شود تا هرگز به‌طور ناخواسته به پیش‌فرض برنگردد.
  const backgroundSettings = authUser?.settings;
  useEffect(() => {
    if (backgroundSettings) {
      applyBackgroundTheme(backgroundSettings);
      saveCachedAppearance(backgroundSettings);
    } else {
      applyBackgroundTheme(loadCachedAppearance());
    }
  }, [backgroundSettings]);

  useEffect(() => initNotificationSound(), []);

  // اتصال Ably یک‌بار در سطح App (نه در Chat) تا با تغییر مسیر قطع نشود.
  // فقط بعد از مشخص شدن کاربر اجرا می‌شود؛ پس currentUserRef پیش از presence پر است.
  // کاربرِ تأییدشده به connectSocket پاس داده می‌شود تا درخواست تکراری /auth/me حذف شود.
  const authUserRef = useRef(null);
  useEffect(() => {
    authUserRef.current = authUser;
  }, [authUser]);
  useEffect(() => {
    if (!authUser?.id) return undefined;
    connectSocket(authUserRef.current);
    return () => disconnectSocket();
  }, [authUser?.id, connectSocket, disconnectSocket]);

  // خودترمیمی اشتراک پوش: اگر کاربر آن را روشن کرده، هنگام بارگذاری، اشتراک
  // موجود را با کلید VAPID فعلی اعتبارسنجی و در صورت نیاز تازه می‌کنیم.
  const pushPrefEnabled = uiPrefs.push === true;
  useEffect(() => {
    if (!authUser?.id || !pushPrefEnabled) return undefined;
    let cancelled = false;
    ensurePushSubscription()
      .then((res) => {
        if (!cancelled && import.meta.env.DEV && res?.error) {
          console.warn('[Push] ensurePushSubscription failed:', res.error);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [authUser?.id, pushPrefEnabled]);

  // بررسی احراز هویت هنگام بارگذاری صفحه
  useEffect(() => {
    const storedToken = loadAuthToken();
    if (storedToken) {
      // توکن ذخیره‌شده (fallback iOS) را قبل از درخواست‌های دیگر فعال کن
      setAblyAuthToken(storedToken);
      setApiToken(storedToken);
    }

    fetch(`${API_URL}/auth/me`, {
      credentials: 'include',
      headers: storedToken ? { Authorization: `Bearer ${storedToken}` } : undefined,
    })
      .then((res) => {
        if (res.status === 401 || res.status === 403) {
          clearAuthToken();
          setApiToken(null);
          setAblyAuthToken(null);
          return null;
        }
        return res.ok ? res.json() : null;
      })
      .then((data) => {
        if (data?.user) {
          setAuthUser(data.user);
          if (data.token) {
            saveAuthToken(data.token);
            setAblyAuthToken(data.token);
            setApiToken(data.token);
          }
        }
        setAuthLoading(false);
      })
      .catch((err) => {
        // خطای شبکه (نه 401) → صفحه آفلاین، نه صفحه ورود
        const networkFailure = err instanceof TypeError
          || err?.message?.includes('Failed to fetch')
          || (typeof navigator !== 'undefined' && navigator.onLine === false);
        if (networkFailure && window.location.pathname !== '/offline') {
          window.location.href = `/offline?from=${encodeURIComponent(window.location.pathname)}`;
        }
        setAuthLoading(false);
      });
  }, []);

  const handleUserUpdate = (user, token) => {
    setAuthUser(user);
    // استفاده‌ی useChat از ref داخلی، بعد از تغییر نام/آواتار هم به‌روز بماند
    chat.updateCurrentUser?.(user);
    if (token) {
      saveAuthToken(token);
      setAblyAuthToken(token);
      setApiToken(token);
    }
  };

  const handleAuth = (userData, token) => {
    setAuthUser(userData);
    if (token) {
      saveAuthToken(token);
      setAblyAuthToken(token);
      setApiToken(token);
    }
  };

  const handleLogout = async () => {
    const token = getApiToken();
    try { cancelAllUploads(); } catch { /* ignore */ }

    try {
      await fetch(`${API_URL}/auth/logout`, {
        method: 'POST',
        credentials: 'include',
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
    } catch (err) {
      if (import.meta.env.DEV) console.warn('[Auth] Logout request failed:', err);
    }

    setAuthUser(null);

    try {
      await chat.logout();
    } catch (err) {
      if (import.meta.env.DEV) console.warn('[Auth] Chat cleanup failed:', err);
    }

    clearAuthToken();
    setApiToken(null);
    setAblyAuthToken(null);
    closeAbly();

    // رفرش کامل تضمین می‌کند state و اتصال‌های قدیمی باقی نمانند.
    if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
      window.location.replace('/login');
    }
  };

  if (authLoading) {
    return (
      <ToastProvider>
        <div className="h-[100dvh] w-full flex items-center justify-center text-white relative overflow-hidden bg-transparent">
          {/* کامپوننت لودینگ شما اینجا قرار می‌گیرد و به صورت خودکار وسط‌چین می‌شود */}
          <LoadingSpinner text="در حال بارگذاری..." />
        </div>
      </ToastProvider>
    );
  }

  return (
    <div className="h-[100dvh] w-full overflow-hidden relative text-surface-50 bg-transparent">
      <ToastProvider>
        <BrowserRouter>
          <NavigationBridge />
          <NetworkGuard />
          <ErrorBoundary>
            <Suspense
              fallback={
                <div className="h-[100dvh] w-full flex items-center justify-center text-white relative overflow-hidden bg-transparent">
                  <LoadingSpinner text="در حال بارگذاری..." />
                </div>
              }
            >
            <Routes>
            <Route
              path="/login"
              element={
                authUser ? <Navigate to="/chat" replace /> : <Login onAuth={handleAuth} />
              }
            />
            <Route
              path="/register"
              element={
                authUser ? <Navigate to="/chat" replace /> : <Register onAuth={handleAuth} />
              }
            />
            <Route
              path="/chat"
              element={
                authUser ? (
                  <Chat chat={chat} user={authUser} onLogout={handleLogout} />
                ) : (
                  <Navigate to="/login" replace />
                )
              }
            />
            <Route
              path="/profile"
              element={
                authUser ? (
                  <Profile currentUser={authUser} />
                ) : (
                  <Navigate to="/login" replace />
                )
              }
            />
            <Route
              path="/profile/:username"
              element={
                authUser ? (
                  <Profile currentUser={authUser} />
                ) : (
                  <Navigate to="/login" replace />
                )
              }
            />
            <Route
              path="/settings"
              element={
                authUser ? (
                  <Settings currentUser={authUser} onLogout={handleLogout} onUserUpdate={handleUserUpdate} />
                ) : (
                  <Navigate to="/login" replace />
                )
              }
            />
            <Route
              path="/invite/:code"
              element={<InvitePage user={authUser} chat={chat} />}
            />
            <Route path="/offline" element={<OfflinePage />} />
            <Route
              path="/"
              element={<Navigate to={authUser ? '/chat' : '/login'} replace />}
            />
            <Route path="*" element={<NotFoundPage />} />
            </Routes>
            </Suspense>
          </ErrorBoundary>
        </BrowserRouter>
      </ToastProvider>
    </div>
  );
}

export default App;