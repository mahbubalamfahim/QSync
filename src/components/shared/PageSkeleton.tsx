'use client';

export function PageSkeleton({
  className = 'min-h-screen bg-background px-4 py-10',
}: {
  className?: string;
}) {
  return (
    <div className={className}>
      <div className="mx-auto max-w-4xl space-y-6 px-4 sm:px-6 lg:px-8">
        {/* Header area skeleton */}
        <div className="flex flex-col gap-3">
          <div className="h-8 animate-pulse rounded-xl bg-surface" />
          <div className="h-4 w-1/3 animate-pulse rounded-lg bg-surface" />
        </div>

        {/* Content area skeleton */}
        <div className="mt-4 space-y-4">
          <div className="h-40 animate-pulse rounded-2xl bg-surface" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="h-32 animate-pulse rounded-2xl bg-surface" />
            <div className="h-32 animate-pulse rounded-2xl bg-surface" />
            <div className="h-32 animate-pulse rounded-2xl bg-surface" />
          </div>
          <div className="h-40 animate-pulse rounded-2xl bg-surface" />
          <div className="h-32 animate-pulse rounded-2xl bg-surface" />
        </div>
      </div>
    </div>
  );
}
