'use client';

import { QSyncMascot } from './QSyncMascot';

export interface QSyncLoadingProps {
  /** Accessible loading message shown beneath the mascot. */
  message?: string;
  /** Mascot size: 'sm' | 'md' | 'lg'. */
  size?: 'sm' | 'md' | 'lg';
  /** Whether the mascot animates (respects prefers-reduced-motion). */
  animate?: boolean;
  /** Additional tailwind classes applied to the root container. */
  className?: string;
}

export function QSyncLoading({
  message = 'Loading...',
  size = 'md',
  animate = true,
  className = '',
}: QSyncLoadingProps) {
  return (
    <div
      role="status"
      aria-label={message}
      className={`flex flex-col items-center justify-center gap-4 text-slate-600 ${className}`}
    >
      <QSyncMascot size={size} animate={animate} className="mx-auto" />
      <p className="text-base font-medium text-foreground">{message}</p>
    </div>
  );
}

export default QSyncLoading;
