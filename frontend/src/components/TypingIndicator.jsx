export default function TypingIndicator({ users }) {
  if (users.length === 0) return null;

  const text = users.length === 1
    ? `${users[0]} در حال تایپ است...`
    : users.length === 2
      ? `${users[0]} و ${users[1]} در حال تایپ هستند...`
      : `${users.length} نفر در حال تایپ...`;

  return (
    <div className="px-4 py-1.5 animate-slide-up sm:px-6">
      <div className="chat-typing-pill inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[11px] font-medium text-surface-300">
        <span className="flex items-center gap-1" aria-hidden="true">
          <span className="h-1.5 w-1.5 rounded-full bg-primary-400 animate-bounce" style={{ animationDelay: '0ms' }} />
          <span className="h-1.5 w-1.5 rounded-full bg-primary-400 animate-bounce" style={{ animationDelay: '150ms' }} />
          <span className="h-1.5 w-1.5 rounded-full bg-primary-400 animate-bounce" style={{ animationDelay: '300ms' }} />
        </span>
        <span dir="auto">{text}</span>
      </div>
    </div>
  );
}
