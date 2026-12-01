import { useCallback, useEffect, useRef, useState } from 'react';

const COLUMNS = 8;

export default function EmojiPicker({ emojis, onSelect, onClose }) {
  const [focusIndex, setFocusIndex] = useState(0);
  const containerRef = useRef(null);

  useEffect(() => {
    containerRef.current?.focus();
  }, []);

  const moveFocus = useCallback((delta) => {
    setFocusIndex((prev) => {
      const next = prev + delta;
      if (next < 0) return 0;
      if (next > emojis.length - 1) return emojis.length - 1;
      return next;
    });
  }, [emojis.length]);

  const handleKeyDown = useCallback((e) => {
    switch (e.key) {
      case 'ArrowRight':
        e.preventDefault();
        moveFocus(1);
        break;
      case 'ArrowLeft':
        e.preventDefault();
        moveFocus(-1);
        break;
      case 'ArrowDown':
        e.preventDefault();
        moveFocus(COLUMNS);
        break;
      case 'ArrowUp':
        e.preventDefault();
        moveFocus(-COLUMNS);
        break;
      case 'Home':
        e.preventDefault();
        setFocusIndex(0);
        break;
      case 'End':
        e.preventDefault();
        setFocusIndex(emojis.length - 1);
        break;
      case 'Enter':
      case ' ': {
        e.preventDefault();
        const emoji = emojis[focusIndex];
        if (emoji) onSelect?.(emoji);
        break;
      }
      case 'Escape':
        e.preventDefault();
        onClose?.();
        break;
      default:
        break;
    }
  }, [emojis, focusIndex, moveFocus, onSelect, onClose]);

  return (
    <div
      ref={containerRef}
      role="grid"
      aria-label="انتخاب واکنش"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      className="emoji-picker-panel outline-none p-2"
    >
      <div className="grid grid-cols-8 gap-1">
        {emojis.map((emoji, index) => (
          <button
            key={`${emoji}-${index}`}
            type="button"
            role="gridcell"
            tabIndex={-1}
            onClick={() => onSelect?.(emoji)}
            onMouseEnter={() => setFocusIndex(index)}
            className={`emoji-picker-cell text-xl leading-none w-8 h-8 grid place-items-center rounded-lg transition-all cursor-pointer active:scale-90 ${index === focusIndex
              ? 'bg-surface-700 ring-1 ring-primary-500/60'
              : 'hover:bg-surface-700'
              }`}
            aria-label={`واکنش ${emoji}`}
            aria-selected={index === focusIndex}
          >
            {emoji}
          </button>
        ))}
      </div>
    </div>
  );
}
