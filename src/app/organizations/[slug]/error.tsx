'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { AlertTriangle, Compass, Home, RefreshCw } from 'lucide-react';

export default function OrganizationDetailsError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error('[OrganizationDetailsError]', error);
  }, [error]);

  return (
    <div className="min-h-screen bg-background px-4 py-12 sm:px-6">
      <div
        role="alert"
        className="mx-auto max-w-lg rounded-2xl border border-red-200 bg-surface p-6 text-center shadow-sm sm:p-8"
      >
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600">
          <AlertTriangle className="h-6 w-6" aria-hidden="true" />
        </div>

        <h1 className="mt-4 text-xl font-bold text-foreground sm:text-2xl">
          Something went wrong
        </h1>
        <p className="mt-2 text-sm text-muted">
          We couldn&apos;t load this diagnostic centre&apos;s live queue details right now. Please try again.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => retry()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#1452DF] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#0E3FB3] sm:text-sm"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>Try again</span>
          </button>
          <Link
            href="/explore"
            className="inline-flex items-center gap-1.5 rounded-xl border border-border-subtle bg-surface px-4 py-2.5 text-xs font-semibold text-muted transition hover:bg-surface sm:text-sm"
          >
            <Compass className="h-4 w-4" aria-hidden="true" />
            <span>Explore centres</span>
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl border border-border-subtle bg-surface px-4 py-2.5 text-xs font-semibold text-muted transition hover:bg-surface sm:text-sm"
          >
            <Home className="h-4 w-4" aria-hidden="true" />
            <span>Home</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
