import { useState } from 'react';
import ProgressiveImage from './ProgressiveImage';
import ImageLightbox from './ImageLightbox';
import {
  AVATAR_COLORS,
  AVATAR_IMAGES,
  resolveAvatarSrc,
  getAvatarIndex,
  resolveAvatarDisplaySrc,
} from '../lib/avatar';

const AVATAR_PIXELS = { xs: 32, sm: 40, md: 56, lg: 64, xl: 96, '2xl': 112, '3xl': 128 };

export default function Avatar({
  username,
  avatarIndex,
  avatarUrl,
  avatarThumbUrl,
  color,
  size = 'md',
  status,
  className = '',
  speaking = false,
  priority = false,
}) {
  const sizes = {
    xs: 'w-8 h-8',
    sm: 'w-10 h-10',
    md: 'w-14 h-14',
    lg: 'w-16 h-16',
    xl: 'w-24 h-24',
    '2xl': 'w-28 h-28',
    '3xl': 'w-32 h-32',
  };

  const statusSizes = {
    xs: 'w-2 h-2',
    sm: 'w-2.5 h-2.5',
    md: 'w-3.5 h-3.5',
    lg: 'w-4 h-4',
    xl: 'w-5 h-5',
    '2xl': 'w-6 h-6',
    '3xl': 'w-7 h-7',
  };

  // منطق هوشمند انتخاب ایندکس 
  let finalIndex;
  if (avatarIndex !== undefined && avatarIndex !== null) {
    finalIndex = avatarIndex; // اگر کاربر دستی انتخاب کرده باشد
  } else if (color) {
    finalIndex = AVATAR_COLORS.indexOf(color); // اگر رنگ دستی پاس داده شده باشد
  } else {
    finalIndex = getAvatarIndex(username); // حالت پیش‌فرض خودکار (بر اساس نام کاربری)
  }

  // اطمینان از معتبر بودن ایندکس (بین ۰ تا ۹)
  const safeIndex = (finalIndex >= 0 && finalIndex < 10) ? finalIndex : 5;

  const finalColor = AVATAR_COLORS[safeIndex];
  const avatarImage = AVATAR_IMAGES[safeIndex];
  const pixelSize = AVATAR_PIXELS[size] || AVATAR_PIXELS.md;

  const customSrc = resolveAvatarSrc(avatarUrl);
  const customThumb = resolveAvatarSrc(avatarThumbUrl);
  const [failedSrc, setFailedSrc] = useState(null);
  const showCustom = Boolean(customSrc) && failedSrc !== customSrc;

  return (
    <div className={`relative inline-flex ${className}`}>
      <div
        className={`${sizes[size]} relative rounded-full flex items-center justify-center shrink-0 shadow-lg ring-1 ring-white/10 transition-transform duration-200 hover:scale-105 overflow-hidden ${
          speaking ? 'speaking' : ''
        }`}
        style={{ backgroundColor: finalColor }}
      >
        {/* آواتار پیش‌فرض (در صورت نبود تصویر آپلودی یا خطای بارگذاری آن) */}
        {!showCustom && (
          <img
            src={avatarImage}
            alt={username || 'Avatar'}
            width={pixelSize}
            height={pixelSize}
            loading={priority ? 'eager' : 'lazy'}
            decoding="async"
            fetchPriority={priority ? 'high' : undefined}
            className="w-full h-full object-cover"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
              const fallback = e.currentTarget.parentElement.querySelector('.fallback-icon');
              if (fallback) fallback.classList.remove('hidden');
            }}
          />
        )}

        {showCustom && (
          <ProgressiveImage
            src={customSrc}
            placeholder={customThumb || undefined}
            alt={username || 'Avatar'}
            width={pixelSize}
            height={pixelSize}
            loading={priority ? 'eager' : 'lazy'}
            fetchPriority={priority ? 'high' : undefined}
            className="w-full h-full"
            onError={() => setFailedSrc(customSrc)}
          />
        )}

        {/* آیکون پیش‌فرض (فقط در صورتی نمایش داده می‌شود که عکس لود نشود) */}
        <div className="fallback-icon hidden w-full h-full items-center justify-center text-white/70">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-3/5 h-3/5">
            <path fillRule="evenodd" d="M7.5 6a4.5 4.5 0 119 0 4.5 4.5 0 01-9 0zM3.751 20.105a8.25 8.25 0 0116.498 0 .75.75 0 01-.437.695A18.683 18.683 0 0112 22.5c-2.786 0-5.433-.608-7.812-1.7a.75.75 0 01-.437-.695z" clipRule="evenodd" />
          </svg>
        </div>
      </div>

      {/* نشانگر وضعیت */}
      {status && (
        <span
          className={`
            absolute bottom-0 left-0 rounded-full border-2 border-surface-950
            ${statusSizes[size]}
            ${status === 'online' ? 'bg-green-500 speaking-dot' : ''}
            ${status === 'away' ? 'bg-yellow-500' : ''}
            ${status === 'offline' ? 'bg-surface-400' : ''}
            animate-scale-in
          `}
          aria-label={status === 'online' ? 'آنلاین' : status === 'away' ? 'دور از کیبورد' : 'آفلاین'}
        />
      )}
    </div>
  );
}

export function AvatarWithPreview({
  username,
  avatarIndex,
  avatarUrl,
  avatarThumbUrl,
  color,
  size = 'xl',
  status,
  priority = false,
  initialZoom = 1.25,
  label,
  className = '',
}) {
  const [open, setOpen] = useState(false);
  const src = resolveAvatarDisplaySrc({ avatarUrl, avatarIndex, username });
  const ariaLabel = label || `?????? ????? ??????? ${username || ''}`;

  const openLightbox = () => setOpen(true);

  return (
    <span className={`relative inline-flex ${className}`}>
      <span
        role="button"
        tabIndex={0}
        onClick={(event) => {
          event.stopPropagation();
          openLightbox();
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            event.stopPropagation();
            openLightbox();
          }
        }}
        aria-label={ariaLabel}
        title={ariaLabel}
        className="group relative inline-flex cursor-zoom-in rounded-full bg-surface-900/80 p-1 ring-1 ring-white/10 shadow-lg shadow-black/25 outline-none transition-colors duration-200 hover:ring-white/25 focus-visible:ring-2 focus-visible:ring-primary-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0a0c14]"
      >
        <Avatar
          username={username}
          avatarIndex={avatarIndex}
          avatarUrl={avatarUrl}
          avatarThumbUrl={avatarThumbUrl}
          color={color}
          size={size}
          status={status}
          priority={priority}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0.5 right-0.5 grid h-6 w-6 place-items-center rounded-full bg-surface-900/95 text-white/90 ring-1 ring-white/20 shadow-md transition-colors duration-200 group-hover:bg-black group-hover:text-white"
        >
          <svg className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <circle cx="11" cy="11" r="7" />
            <path strokeLinecap="round" d="M20 20l-3.5-3.5M11 8v6M8 11h6" />
          </svg>
        </span>
      </span>

      {open && (
        <ImageLightbox
          src={src}
          alt={`?????? ${username || ''}`}
          downloadName={`${username || 'avatar'}-avatar.webp`}
          initialZoom={initialZoom}
          withCredentials={Boolean(avatarUrl)}
          onClose={() => setOpen(false)}
        />
      )}
    </span>
  );
}
