'use client';

'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  Compass,
  Home,
  LogIn,
  ShieldCheck,
  Ticket,
  User,
} from 'lucide-react';
import type { BookingConfirmationData } from '@/lib/home/data';
import { canTransitionTokenStatus } from '@/lib/queue-math';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import { SkeletonButton } from '@/components/shared/SkeletonButton';

interface CancelTokenViewProps {
  data: BookingConfirmationData;
  tokenId: string;
}

function getInitials(nameOrEmail: string): string {
  const parts = nameOrEmail.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
  }
  return nameOrEmail.slice(0, 2).toUpperCase();
}

export function CancelTokenView({ data, tokenId }: CancelTokenViewProps) {
  const router = useRouter();
  const [isRefreshing, startRefreshTransition] = useTransition();
  const [isCancelling, setIsCancelling] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [cancelledLocally, setCancelledLocally] = useState(false);

  const { auth, confirmation, requiresAuth, loadError } = data;
  const {
    isConfigured,
    isSignedIn,
    displayName,
    largeTextMode: largeText,
    hasOrgAccess,
  } = auth;

  const isAlreadyCancelled =
    cancelledLocally || confirmation?.status === 'cancelled';
  const isEligibleToCancel =
    confirmation !== null &&
    !isAlreadyCancelled &&
    canTransitionTokenStatus(confirmation.status, 'cancelled');

  const trackHref = `/tokens/${encodeURIComponent(tokenId)}`;
  const loginNextPath = `/tokens/${encodeURIComponent(tokenId)}/cancel`;
  const bookAnotherHref = confirmation?.organizationSlug
    ? `/organizations/${confirmation.organizationSlug}/services`
    : '/explore';

  async function handleConfirmCancel() {
    if (!confirmation || !isSignedIn || !isConfigured || isCancelling) return;

    if (confirmation.status === 'cancelled') {
      setCancelledLocally(true);
      return;
    }

    setIsCancelling(true);
    setCancelError(null);

    const supabase = createSupabaseBrowserClient();
    const { data: updatedToken, error } = await supabase.rpc('cancel_walkin_token', {
      p_token_id: confirmation.tokenId,
    });

    if (error) {
      // Idempotency check: if another tab/request already cancelled this token, treat as cancelled.
      const { data: currentRow } = await supabase
        .from('tokens')
        .select('status')
        .eq('id', confirmation.tokenId)
        .maybeSingle();

      setIsCancelling(false);

      if (currentRow?.status === 'cancelled') {
        setCancelledLocally(true);
        startRefreshTransition(() => {
          router.refresh();
        });
        return;
      }

      setCancelError(
        error.message || 'Unable to cancel this token right now. Please try again.'
      );
      return;
    }

    setIsCancelling(false);

    if (updatedToken?.status === 'cancelled') {
      setCancelledLocally(true);
      startRefreshTransition(() => {
        router.refresh();
      });
    }
  }

  return (
    <div className={`min-h-screen bg-[#F6F8FC] pb-24 sm:pb-12 ${largeText ? 'text-base' : ''}`}>
      {/* Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href={isAlreadyCancelled ? '/bookings' : trackHref}
              aria-label="Back"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-[#1452DF]/30"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </Link>
            <div className="min-w-0">
              <h1 className="truncate text-base font-bold tracking-tight text-slate-900 sm:text-lg">
                {isAlreadyCancelled ? 'Token Cancelled' : 'Cancel Your Token?'}
              </h1>
              <p className={`truncate text-slate-500 ${largeText ? 'text-sm' : 'text-xs'}`}>
                {confirmation ? confirmation.organizationName : 'Walk-in token cancellation'}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              href="/"
              className="hidden rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:inline-flex"
            >
              Home
            </Link>
            <Link
              href="/bookings"
              className="hidden rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:inline-flex"
            >
              My Bookings
            </Link>

            {hasOrgAccess ? (
              <Link
                href="/admin"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <ShieldCheck className="h-3.5 w-3.5 text-[#1452DF]" aria-hidden="true" />
                <span>Admin</span>
              </Link>
            ) : null}

            <Link
              href={isSignedIn ? '/account' : '/login'}
              aria-label={isSignedIn ? 'Open customer account' : 'Sign in'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#EAF0FF] text-xs font-bold text-[#1452DF] ring-1 ring-[#1452DF]/20 transition hover:bg-[#dbe6ff]"
            >
              {displayName ? getInitials(displayName) : <User className="h-4 w-4" aria-hidden="true" />}
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-5 px-4 py-6 sm:px-6">
        {confirmation?.isDemo !== false ? (
          <div>
            <span className="rounded-full bg-amber-100 px-3 py-1 text-[11px] font-semibold text-amber-900">
              Simulated DEMO DATA · Dhaka Diagnostic Centres
            </span>
          </div>
        ) : null}

        {!isConfigured ? (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
            Supabase is not configured yet. Set <code className="font-mono">.env.local</code> to manage tokens.
          </div>
        ) : requiresAuth ? (
          <section
            aria-label="Sign in required"
            className="rounded-2xl border border-amber-200 bg-white p-6 text-center shadow-sm sm:p-8"
          >
            <h2 className="text-lg font-bold text-slate-900">
              Sign in to manage this token
            </h2>
            <p className="mt-1.5 text-xs text-slate-600 sm:text-sm">
              Only the customer account that booked this walk-in token can cancel it.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2.5">
              <Link
                href={`/login?next=${encodeURIComponent(loginNextPath)}`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1452DF] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#0E3FB3] sm:text-sm"
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                <span>Sign in</span>
              </Link>
              <Link
                href="/"
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 sm:text-sm"
              >
                Back to Home
              </Link>
            </div>
          </section>
        ) : loadError ? (
          <div
            role="alert"
            className="rounded-2xl border border-red-200 bg-white p-6 text-center shadow-2xs"
          >
            <p className="text-sm font-semibold text-red-700">
              Could not load token details
            </p>
            <p className="mt-1 text-xs text-slate-600">{loadError}</p>
            <button
              type="button"
              onClick={() => startRefreshTransition(() => router.refresh())}
              disabled={isRefreshing}
              className="mt-4 rounded-xl bg-[#1452DF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0E3FB3] disabled:opacity-50"
            >
              {isRefreshing ? 'Retrying...' : 'Try again'}
            </button>
          </div>
        ) : confirmation && isAlreadyCancelled ? (
          /* Figma Page 21 — Token Cancelled */
          <section
            aria-label="Token cancelled confirmation"
            className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
          >
            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
                    Token {confirmation.tokenNumber} cancelled
                  </h2>
                  {confirmation.isDemo ? (
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-800">
                      DEMO DATA
                    </span>
                  ) : null}
                </div>
                <p className={`text-slate-600 ${largeText ? 'text-sm' : 'text-xs sm:text-sm'}`}>
                  Token <strong className="font-semibold text-slate-900">{confirmation.tokenNumber}</strong> has been cancelled and <strong>will no longer be called</strong>. Queue counts have been updated without affecting other tokens.
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-slate-100 bg-slate-50 p-4 text-xs text-slate-600 space-y-1">
              <p className="font-semibold text-slate-900">{confirmation.organizationName}</p>
              <p>{confirmation.serviceName}</p>
              <p>Visitor: {confirmation.passengerName}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                href={bookAnotherHref}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1452DF] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#0E3FB3] sm:text-sm"
              >
                <Ticket className="h-4 w-4" aria-hidden="true" />
                <span>Book another visit</span>
              </Link>
              <Link
                href="/bookings"
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 sm:text-sm"
              >
                My Bookings
              </Link>
              <Link
                href="/"
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 sm:text-sm"
              >
                Home
              </Link>
            </div>
          </section>
        ) : confirmation && !isEligibleToCancel ? (
          /* Ineligible status (serving, completed, skipped) */
          <section
            aria-label="Token cannot be cancelled"
            className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
          >
            <h2 className="text-lg font-bold text-slate-900">
              Token {confirmation.tokenNumber} cannot be cancelled
            </h2>
            <p className="text-xs text-slate-600 sm:text-sm">
              Its current status is <strong className="capitalize">{confirmation.status}</strong>. Only waiting, called, or held walk-in tokens can be cancelled.
            </p>
            <div className="flex flex-wrap gap-2.5">
              <Link
                href={trackHref}
                className="rounded-xl bg-[#1452DF] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#0E3FB3] sm:text-sm"
              >
                View token status
              </Link>
              <Link
                href="/bookings"
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 sm:text-sm"
              >
                My Bookings
              </Link>
            </div>
          </section>
        ) : confirmation ? (
          /* Figma Page 20 — Cancel Your Token? Confirmation Dialog */
          <section
            aria-label="Confirm token cancellation"
            className="space-y-5 rounded-2xl border border-red-200 bg-white p-6 shadow-sm sm:p-8"
          >
            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600">
                <AlertTriangle className="h-6 w-6" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
                  Cancel token {confirmation.tokenNumber}?
                </h2>
                <p className={`text-slate-600 ${largeText ? 'text-sm' : 'text-xs sm:text-sm'}`}>
                  This action is irreversible. Once cancelled, your position in today&apos;s walk-in queue will be released and you will need to book a new token if you still plan to visit.
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700 space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-base font-bold text-slate-900">
                  {confirmation.tokenNumber}
                </span>
                <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold capitalize text-slate-700 ring-1 ring-slate-200">
                  {confirmation.status}
                </span>
              </div>
              <p className="flex items-center gap-1.5 pt-1 font-semibold text-slate-900">
                <Building2 className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                <span>{confirmation.organizationName}</span>
              </p>
              <p>
                {confirmation.serviceName} · Visitor: {confirmation.passengerName}
              </p>
            </div>

            {cancelError ? (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800 sm:text-sm"
              >
                {cancelError}
              </div>
            ) : null}

            <div className="flex flex-wrap items-center gap-3">
              <Link
                href={trackHref}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 sm:text-sm"
              >
                Keep my token
              </Link>
                <SkeletonButton
                  type="button"
                  onClick={handleConfirmCancel}
                  isLoading={isCancelling}
                  className="rounded-xl bg-red-600 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-red-700 disabled:opacity-50 sm:text-sm"
                >
                  {isCancelling ? 'Cancelling...' : 'Yes, cancel'}
                </SkeletonButton>
            </div>
          </section>
        ) : null}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Primary navigation"
        className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/95 backdrop-blur sm:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-3">
          <Link
            href="/"
            className="flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium text-slate-600 hover:text-[#1452DF]"
          >
            <Home className="h-4 w-4" aria-hidden="true" />
            <span>Home</span>
          </Link>
          <Link
            href="/explore"
            className="flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium text-slate-600 hover:text-[#1452DF]"
          >
            <Compass className="h-4 w-4" aria-hidden="true" />
            <span>Explore</span>
          </Link>
          <Link
            href={isSignedIn ? '/account' : '/login'}
            className="flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium text-slate-600 hover:text-[#1452DF]"
          >
            <User className="h-4 w-4" aria-hidden="true" />
            <span>{isSignedIn ? 'Profile' : 'Sign in'}</span>
          </Link>
        </div>
      </nav>
    </div>
  );
}
