import { Component } from 'react';

/**
 * مرز خطای مخصوص صحنه‌ی سه‌بعدی.
 *
 * چرا لازم است؟
 * drei در کامپوننت <Html> یک گره‌ی DOM را به‌صورت imperative به ظرف Canvas
 * اضافه می‌کند و هنگام unmount با `target.removeChild(el)` آن را برمی‌دارد.
 * اگر R3F پیش از اجرای cleanup مربوط به Html، ظرف Canvas را از DOM جدا کند،
 * removeChild خطای NotFoundError می‌دهد ("node to be removed isn't a child").
 *
 * این مرز **همیشه mount می‌ماند** (حتی وقتی بازی بسته است) تا خطای teardown
 * هنگام بستن بازی توسط همین مرز گرفته شود، نه ErrorBoundary سراسری که کل
 * اپلیکیشن را به صفحه‌ی آفلاین می‌برد. با تغییر roomId وضعیت خطا ریست می‌شود
 * تا ورود بعدی به بازی سالم کار کند.
 */
export default class GameErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, roomId: props.roomId ?? null };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  static getDerivedStateFromProps(props, state) {
    // اتاق عوض شد → خطای قبلی را پاک کن تا بازی بعدی دوباره رندر شود
    if ((props.roomId ?? null) !== state.roomId) {
      return { hasError: false, roomId: props.roomId ?? null };
    }
    return null;
  }

  componentDidCatch(error, info) {
    console.error('[Game] 3D scene error caught (teardown isolated):', error, info?.componentStack);
    this.props.onError?.(error);
  }

  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}
