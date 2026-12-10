'use client';

import { QSyncMascot } from './QSyncMascot';

export interface QSyncLoadingProps {
  message?: string;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  animate?: boolean;
}

export function QSyncLoading({
  message = 'Loading...',
  className = 'min-h-screen bg-[#F6F8FC] px-4 py-10',
  size = 'md',
  animate = true,
}: QSyncLoadingProps) {
  return (
    <div className={className}>
      <div className="flex flex-col items-center justify-center gap-4">
        <QSyncMascot size={size} animate={animate} />
        <p className="text-sm font-medium text-slate-600 animate-pulse">
          {message}
        </p>
      </div>
    </div>
  );
}
