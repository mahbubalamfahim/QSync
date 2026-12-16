import Link from 'next/link';
import { ArrowLeft, Building2, Compass, Home } from 'lucide-react';

export default function OrganizationNotFound() {
  return (
    <div className="min-h-screen bg-background px-4 py-12 sm:px-6">
      <div className="mx-auto max-w-lg rounded-2xl border border-border-subtle bg-surface p-6 text-center shadow-sm sm:p-8">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EAF0FF] text-[#1452DF]">
          <Building2 className="h-6 w-6" aria-hidden="true" />
        </div>

        <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-muted">
          404 · Not found
        </p>
        <h1 className="mt-1 text-xl font-bold text-foreground sm:text-2xl">
          Diagnostic centre not found
        </h1>
        <p className="mt-2 text-sm text-muted">
          This diagnostic centre may have been moved, deactivated, or the link may be incorrect.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/explore"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#1452DF] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#0E3FB3] sm:text-sm"
          >
            <Compass className="h-4 w-4" aria-hidden="true" />
            <span>Explore centres</span>
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl border border-border-subtle bg-surface px-4 py-2.5 text-xs font-semibold text-muted transition hover:bg-surface sm:text-sm"
          >
            <Home className="h-4 w-4" aria-hidden="true" />
            <span>Back to Home</span>
          </Link>
        </div>

        <div className="mt-5 border-t border-border-subtle pt-4">
          <Link
            href="/explore"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#1452DF] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Browse all Dhaka demo diagnostic centres</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
