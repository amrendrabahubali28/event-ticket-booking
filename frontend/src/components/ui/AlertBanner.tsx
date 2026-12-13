export interface AlertBannerProps {
  type: 'error' | 'success' | 'info';
  message: string;
  onDismiss?: () => void;
}

const STYLE_MAP: Record<AlertBannerProps['type'], string> = {
  error: 'border-rose-400/40 bg-rose-500/15 text-rose-100',
  success: 'border-emerald-400/40 bg-emerald-500/15 text-emerald-100',
  info: 'border-indigo-300/40 bg-indigo-500/20 text-indigo-100',
};

/**
 * Accessible live-region banner for form submission errors and success messages.
 */
export function AlertBanner({ type, message, onDismiss }: AlertBannerProps) {
  const isError = type === 'error';

  return (
    <div
      role={isError ? 'alert' : 'status'}
      aria-live={isError ? 'assertive' : 'polite'}
      className={`flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${STYLE_MAP[type]}`}
    >
      <p className="leading-snug">{message}</p>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="shrink-0 rounded-md px-1.5 py-0.5 text-xs font-semibold opacity-80 transition hover:bg-white/10 hover:opacity-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          ✕
        </button>
      )}
    </div>
  );
}
