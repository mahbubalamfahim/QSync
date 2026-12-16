'use client';

export function DashboardSkeleton({
  className = 'min-h-screen bg-background px-4 py-10',
}: {
  className?: string;
}) {
  return (
    <div className={className}>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col gap-3">
          <div className="h-8 animate-pulse rounded-xl bg-surface" />
          <div className="h-4 w-1/3 animate-pulse rounded-lg bg-surface" />
        </div>

        {/* KPI Cards skeleton */}
        <section className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="rounded-2xl border border-border-subtle bg-surface p-4 shadow-2xl animate-pulse"
            >
              <div className="h-4 w-20 rounded-lg bg-surface" />
              <div className="mt-2 h-6 w-full rounded-lg bg-surface" />
              <div className="mt-2 h-6 w-1/2 rounded-lg bg-surface" />
            </div>
          ))}
        </section>

        {/* Content area skeleton */}
        <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="h-64 animate-pulse rounded-2xl bg-surface" />
          <div className="h-64 animate-pulse rounded-2xl bg-surface" />
        </div>
        <div className="mt-4 h-64 animate-pulse rounded-2xl bg-surface" />
      </div>
    </div>
  );
}
