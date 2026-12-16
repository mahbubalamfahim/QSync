export function OrganizationDetailsSkeleton() {
  return (
    <div
      className="min-h-screen bg-background"
      role="status"
      aria-busy="true"
      aria-label="Loading diagnostic centre details"
    >
      <div className="h-18 border-b border-border-subtle bg-surface" />
      <div className="mx-auto max-w-4xl space-y-5 px-4 py-6 sm:px-6">
        <div className="h-6 w-56 animate-pulse rounded-full bg-amber-100/70" />
        <div className="h-44 animate-pulse rounded-2xl border border-border-subtle bg-surface p-6" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <div
              key={index}
              className="h-24 animate-pulse rounded-2xl border border-border-subtle bg-surface"
            />
          ))}
        </div>
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <div
              key={index}
              className="h-32 animate-pulse rounded-2xl border border-border-subtle bg-surface"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
