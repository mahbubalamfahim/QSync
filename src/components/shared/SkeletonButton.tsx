'use client';

export interface SkeletonButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  isLoading?: boolean;
  children: React.ReactNode;
}

export function SkeletonButton({
  isLoading,
  children,
  className,
  ...props
}: SkeletonButtonProps) {
  return (
    <button
      disabled={isLoading}
      className={[
        'inline-flex items-center gap-1.5 rounded-xl border border-border-subtle bg-surface px-4 py-2.5 text-xs font-semibold text-foreground transition hover:bg-surface disabled:opacity-50 disabled:cursor-not-allowed',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      {isLoading ? (
        <>
          <svg
            className="h-3.5 w-3.5 animate-spin text-white"
            viewBox="0 0 24 24"
          >
            <circle
              cx="12"
              cy="12"
              r="9"
              stroke="currentColor"
              strokeWidth="2"
              fill="none"
              strokeLinecap="round"
            />
          </svg>
          <span className="text-white">Loading...</span>
        </>
      ) : (
        children
      )}
    </button>
  );
}
