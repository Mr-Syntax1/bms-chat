function ReplyBar({ replyTo, onCancel }) {
  if (!replyTo) return null;

  const previewText = replyTo.text || replyTo.fileName || 'پیام';
  const senderLabel = replyTo.isMine ? 'شما' : replyTo.sender;

  return (
    <div className="chat-reply-bar flex items-center gap-3 border-t border-white/[0.06] px-3 py-2.5 animate-fade-in sm:px-5">
      <span className="h-9 w-1 shrink-0 rounded-full bg-linear-to-b from-primary-400 to-accent-400" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1.5 truncate text-[11px] font-semibold text-primary-200">
          <svg className="h-3.5 w-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17l-5-5 5-5M4 12h10a6 6 0 016 6v1" />
          </svg>
          پاسخ به {senderLabel}
        </p>
        <p className="mt-0.5 truncate text-xs text-surface-400" dir="auto">{previewText}</p>
      </div>
      <button
        type="button"
        onClick={onCancel}
        className="grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-xl text-surface-400 transition-colors duration-200 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
        aria-label="لغو پاسخ"
        title="لغو پاسخ"
      >
        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  );
}

export default ReplyBar;
