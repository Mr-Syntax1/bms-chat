import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import EmojiPicker from './EmojiPicker';

const VIEWPORT_MARGIN = 10;
const GAP = 2;
const FALLBACK_WIDTH = 200;
const FALLBACK_HEIGHT = 260;

function computePosition(x, y, menuWidth, menuHeight, anchor) {
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;

  let left = x;
  if (left + menuWidth > viewportWidth - VIEWPORT_MARGIN) {
    left = viewportWidth - menuWidth - VIEWPORT_MARGIN;
  }
  if (left < VIEWPORT_MARGIN) left = VIEWPORT_MARGIN;

  let top = y;
  const spaceBelow = viewportHeight - y - VIEWPORT_MARGIN;
  const spaceAbove = (anchor ? anchor.top : y) - VIEWPORT_MARGIN;

  if (menuHeight > spaceBelow && spaceAbove >= menuHeight) {
    top = (anchor ? anchor.top : y) - menuHeight - GAP;
  } else if (menuHeight > spaceBelow && !anchor) {
    top = y - menuHeight - GAP;
  }

  if (top + menuHeight > viewportHeight - VIEWPORT_MARGIN) {
    top = viewportHeight - menuHeight - VIEWPORT_MARGIN;
  }
  if (top < VIEWPORT_MARGIN) top = VIEWPORT_MARGIN;

  return { left, top };
}

export default function ContextMenu({ 
  x, 
  y, 
  anchor = null,
  items, 
  onClose, 
  children,
  className = ''
}) {
  const menuRef = useRef(null);
  const panelRef = useRef(null);
  const [isVisible, setIsVisible] = useState(false);
  const [openPickerFor, setOpenPickerFor] = useState(null);
  const isOpen = x !== null && y !== null && Boolean(items?.length);

  // بستن پنل ایموجی هنگام بسته‌شدن منو
  const [prevIsOpen, setPrevIsOpen] = useState(isOpen);
  if (isOpen !== prevIsOpen) {
    setPrevIsOpen(isOpen);
    if (!isOpen) setOpenPickerFor(null);
  }
  const [position, setPosition] = useState(() =>
    isOpen ? computePosition(x, y, FALLBACK_WIDTH, FALLBACK_HEIGHT, anchor) : { left: 0, top: 0 }
  );

  // محاسبه موقعیت بر اساس اندازه واقعی منو — قبل از paint، بدون پرش
  useLayoutEffect(() => {
    if (!isOpen) return;
    const panel = panelRef.current;
    const menuWidth = panel?.offsetWidth || FALLBACK_WIDTH;
    const menuHeight = panel?.offsetHeight || FALLBACK_HEIGHT;
    setPosition(computePosition(x, y, menuWidth, menuHeight, anchor));
  }, [isOpen, x, y, anchor, items, openPickerFor]);

  // 👈 فقط برای انیمیشن ورود (بدون setState در useEffect)
  useEffect(() => {
    if (isOpen) {
      // یک فریم صبر می‌کنیم تا مرورگر المان را رندر کند، بعد انیمیشن را فعال می‌کنیم
      const timer = setTimeout(() => setIsVisible(true), 10);
      return () => clearTimeout(timer);
    }
  }, [isOpen, x, y, items]);

  // بستن با کلیک بیرون یا دکمه Escape — فقط زمانی که منو باز است
  useEffect(() => {
    if (!isOpen) return undefined;
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        onClose?.();
      }
    };
    const handleKeyDown = (e) => {
      if (e.key !== 'Escape') return;
      if (openPickerFor) {
        setOpenPickerFor(null);
        return;
      }
      onClose?.();
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose, openPickerFor]);

  // اگر آیتمی وجود نداشت، منو را رندر نکن
  if (!isOpen) return null;

  // چیدمان تلگرامی: بخش ایموجی‌ها همیشه بالای منو و جدا از گزینه‌های متنی
  const reactionItems = items.filter((item) => item.type === 'reactions');
  const actionItems = items.filter((item) => item.type !== 'reactions');

  return createPortal(
    <div
      ref={menuRef}
      className={`context-menu-fixed fixed z-[100] pointer-events-auto ${className}`}
      style={{ left: position.left, top: position.top }}
      role="menu"
      aria-orientation="vertical"
    >
      <div
        ref={panelRef}
        className={`
          bg-surface-800/95 backdrop-blur-md rounded-xl border border-white/10 shadow-2xl p-1 min-w-[180px]
          context-menu-animating
          transition-all duration-200 ease-out origin-top
          ${isVisible ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-95 -translate-y-2'}
        `}
        onAnimationEnd={(e) => e.currentTarget.classList.remove('context-menu-animating')}
      >
        {/* بخش ایموجی‌ها — div مستقل با گوشه‌های گرد */}
        {reactionItems.length > 0 && (
          <div className="rounded-lg bg-surface-900/40 border border-white/5 p-1">
            {reactionItems.map((item, index) => {
              const pickerKey = `reactions-${index}`;
              const pickerOpen = openPickerFor === pickerKey;
              return (
                <div key={pickerKey}>
                  <div className="flex items-center justify-between gap-0.5 px-0.5">
                    {item.emojis.map((emoji) => (
                      <button
                        key={emoji}
                        onClick={() => {
                          item.onSelect?.(emoji);
                          onClose?.();
                        }}
                        className="text-xl leading-none w-8 h-8 grid place-items-center rounded-lg hover:bg-white/10 active:scale-90 transition-all cursor-pointer"
                        role="menuitem"
                        tabIndex={-1}
                        aria-label={`واکنش ${emoji}`}
                      >
                        {emoji}
                      </button>
                    ))}
                    {Array.isArray(item.moreEmojis) && item.moreEmojis.length > 0 && (
                      <button
                        onClick={() => setOpenPickerFor((prev) => (prev === pickerKey ? null : pickerKey))}
                        className={`text-lg leading-none w-8 h-8 grid place-items-center rounded-lg transition-all cursor-pointer active:scale-90 ${pickerOpen ? 'bg-surface-700 text-white' : 'text-surface-300 hover:bg-white/10'
                          }`}
                        role="menuitem"
                        tabIndex={-1}
                        aria-haspopup="true"
                        aria-expanded={pickerOpen}
                        aria-label="ایموجی‌های بیشتر"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v14M5 12h14" />
                        </svg>
                      </button>
                    )}
                  </div>
                  {pickerOpen && (
                    <EmojiPicker
                      emojis={item.moreEmojis}
                      onSelect={(emoji) => {
                        item.onSelect?.(emoji);
                        setOpenPickerFor(null);
                        onClose?.();
                      }}
                      onClose={() => setOpenPickerFor(null)}
                    />
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* جداکننده بین بخش ایموجی و گزینه‌های متنی */}
        {reactionItems.length > 0 && actionItems.length > 0 && (
          <div className="border-t border-white/10 my-1" role="separator" />
        )}

        {/* بخش گزینه‌های متنی — div مستقل */}
        {actionItems.length > 0 && (
          <div className="rounded-lg">
            {actionItems.map((item, index) => (
              <button
                key={`${item.label}-${index}`}
                onClick={() => {
                  item.onClick?.();
                  onClose?.();
                }}
                disabled={item.disabled}
                className={`
                  w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-start transition-colors duration-150
                  ${item.danger
                    ? 'text-red-400 hover:bg-red-500/10 hover:text-red-300'
                    : 'text-surface-300 hover:bg-white/5 hover:text-white'
                  }
                  ${item.disabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'}
                `}
                role="menuitem"
                tabIndex={-1}
              >
                {item.icon && <span className="w-5 h-5 flex-shrink-0">{item.icon}</span>}
                <span className="truncate">{item.label}</span>
                {item.shortcut && (
                  <span className="ms-auto text-xs text-surface-500 font-mono">{item.shortcut}</span>
                )}
              </button>
            ))}
          </div>
        )}

        {children && (
          <>
            <div className="border-t border-white/10 my-1" />
            {children}
          </>
        )}
      </div>
    </div>,
    document.body
  );
}

// (MenuItem و MenuDivider بدون تغییر)
export const MenuItem = ({ label, onClick, icon, danger, disabled, shortcut }) => (
  <button
    onClick={onClick}
    disabled={disabled}
    className={`
      w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-start transition-colors duration-150
      ${danger 
        ? 'text-red-400 hover:bg-red-500/10 hover:text-red-300' 
        : 'text-surface-300 hover:bg-white/5 hover:text-white'
      }
      ${disabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'}
    `}
    role="menuitem"
    tabIndex={-1}
  >
    {icon && <span className="w-5 h-5 flex-shrink-0">{icon}</span>}
    <span className="truncate">{label}</span>
    {shortcut && <span className="ms-auto text-xs text-surface-500 font-mono">{shortcut}</span>}
  </button>
);

export const MenuDivider = () => (
  <div className="border-t border-white/10 my-1" role="separator" />
);