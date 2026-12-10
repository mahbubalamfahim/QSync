'use client';

import { QSyncLogo } from '@/components/auth/QSyncLogo';

export function QSyncLoading({
  className = 'min-h-screen bg-[#F6F8FC] px-4 py-10',
}: {
  className?: string;
}) {
  return (
    <div className={className}>
      <div className="mx-auto max-w-md space-y-6">
        <QSyncLogo subtitle="Loading..." />
        <div className="space-y-3">
          <div className="h-8 animate-pulse rounded-xl bg-white" />
          <div className="h-6 w-3/4 animate-pulse rounded-lg bg-white" />
          <div className="h-4 w-1/2 animate-pulse rounded-lg bg-white" />
        </div>
      </div>
    </div>
  );
}
