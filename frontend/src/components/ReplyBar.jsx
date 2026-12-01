function ReplyBar({ replyTo, onCancel }) {
  if (!replyTo) return null;

  const previewText = replyTo.text || replyTo.fileName || 'پیام';
  const senderLabel = replyTo.isMine ? 'شما' : replyTo.sender;

  return (
    <div className="flex items-center gap-2 px-3 py-2 border-t border-white/10 bg-surface-900/60 animate-fade-in">
      <div className="w-1 self-stretch rounded-full bg-primary-500" />
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold text-primary-300 truncate">
          پاسخ به {senderLabel}
        </p>
        <p className="text-xs text-surface-400 truncate">{previewText}</p>
      </div>
      <button
        type="button"
        onClick={onCancel}
        className="shrink-0 p-1.5 rounded-lg text-surface-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
        aria-label="لغو پاسخ"
        title="لغو پاسخ"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  );
}

export default ReplyBar;
