// EmojiPickerPanel.jsx
import EmojiPicker from 'emoji-picker-react';
import { animateWillChange, clearWillChange } from '../lib/willChange';

export default function EmojiPickerPanel({ onEmojiSelect }) {
  return (
    <div className="w-full sm:w-[360px]" onAnimationStart={animateWillChange} onAnimationEnd={clearWillChange}>
      <EmojiPicker
        onEmojiClick={(emojiObject) => onEmojiSelect(emojiObject.emoji)}
        theme="dark"
        searchDisabled={false}
        skinTonesDisabled={false}
        width="100%"
        height={380}
        //  این استایل‌ها ظاهر آن را از دیسکورد هم مدرن‌تر و هماهنگ با تم شما می‌کند 
        style={{
          '--epr-bg-color': 'var(--color-surface-900)',
          '--epr-category-label-bg-color': 'var(--color-surface-900)',
          '--epr-category-icon-active-color': 'var(--app-primary)',
          '--epr-hover-bg-color': 'rgb(var(--app-primary-rgb) / 0.15)',
          '--epr-search-border-color': 'color-mix(in srgb, var(--color-surface-50) 10%, transparent)',
          '--epr-search-bg-color': 'var(--color-surface-800)',
          '--epr-emoji-variation-picker-bg-color': 'var(--color-surface-800)',
          '--epr-border-radius': '16px',
          '--epr-text-color': 'var(--color-surface-100)',
          '--epr-search-input-bg-color': 'var(--color-surface-800)',
          '--epr-search-input-text-color': 'var(--color-surface-50)',
        }}
      />
    </div>
  );
}