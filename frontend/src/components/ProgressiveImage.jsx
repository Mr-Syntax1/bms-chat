import { useState } from 'react';

/**
 * تصویر با placeholder محو و fade-in تدریجی به نسخه‌ی اصلی.
 * - placeholder اختیاری (مثلاً thumbnail واقعی آواتار) قبل از دانلود تصویر اصلی
 *   به صورت blur شده نمایش داده می‌شود.
 * - در نبود placeholder، یک اسکلت متحرک سبک نمایش داده می‌شود.
 * - ابعاد ثابت/نسبت ابعاد از پرش چیدمان جلوگیری می‌کند.
 */
export default function ProgressiveImage({
  src,
  placeholder,
  alt = '',
  className = '',
  imgClassName = '',
  width,
  height,
  loading = 'lazy',
  decoding = 'async',
  fetchPriority,
  sizes,
  style,
  onLoad,
  onError,
  fallback = null,
  intrinsic = false,
}) {
  const [state, setState] = useState({ src: null, loaded: false, failed: false });
  const isCurrent = state.src === src;
  const loaded = isCurrent && state.loaded;
  const failed = isCurrent && state.failed;

  if (!src || failed) {
    return fallback;
  }

  return (
    <div className={`progressive-image ${intrinsic ? 'progressive-image--intrinsic' : ''} ${className}`} style={style}>
      {!loaded && !placeholder && <span className="progressive-image__skeleton" aria-hidden="true" />}
      {placeholder && (
        <img
          src={placeholder}
          alt=""
          aria-hidden="true"
          className="progressive-image__placeholder"
          style={{ opacity: loaded ? 0 : 1 }}
          width={width}
          height={height}
          decoding="async"
          draggable={false}
        />
      )}
      <img
        src={src}
        alt={alt}
        width={width}
        height={height}
        sizes={sizes}
        loading={loading}
        decoding={decoding}
        fetchPriority={fetchPriority}
        draggable={false}
        onLoad={(e) => {
          setState({ src, loaded: true, failed: false });
          onLoad?.(e);
        }}
        onError={(e) => {
          setState({ src, loaded: false, failed: true });
          onError?.(e);
        }}
        className={`progressive-image__full ${loaded ? 'is-loaded' : ''} ${imgClassName}`}
      />
    </div>
  );
}
