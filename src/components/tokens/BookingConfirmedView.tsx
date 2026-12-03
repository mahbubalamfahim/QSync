'use client';

import { useEffect, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Compass,
  Home,
  Info,
  LogIn,
  MapPin,
  QrCode,
  Radio,
  RefreshCw,
  ShieldCheck,
  User,
} from 'lucide-react';
import type { BookingConfirmationData } from '@/lib/home/data';
import { canTransitionTokenStatus } from '@/lib/queue-math';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import type { TokenStatus } from '@/types/database';

interface BookingConfirmedViewProps {
  data: BookingConfirmationData;
  tokenId: string;
}

const TOKEN_STATUS_LABEL: Record<TokenStatus, string> = {
  waiting: 'Waiting',
  called: 'Called',
  serving: 'Now serving',
  held: 'On hold',
  completed: 'Completed',
  skipped: 'Skipped',
  cancelled: 'Cancelled',
};

function getInitials(nameOrEmail: string): string {
  const parts = nameOrEmail.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
  }
  return nameOrEmail.slice(0, 2).toUpperCase();
}

function formatDhakaDateTime(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) return isoTimestamp;
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Dhaka',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

function formatDhakaDate(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00+06:00`);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Dhaka',
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  }).format(date);
}

/**
 * Renders a deterministic 7x7 Demo QR pattern from `qrPayload`
 * without calling any external QR image service.
 */
function DemoQrMatrix({ payload }: { payload: string }) {
  const cells: boolean[] = [];
  for (let i = 0; i < 49; i += 1) {
    const code = payload.charCodeAt(i % Math.max(1, payload.length)) || 0;
    const row = Math.floor(i / 7);
    const col = i % 7;
    const isCornerFinder =
      (row < 2 && col < 2) || (row < 2 && col > 4) || (row > 4 && col < 2);
    cells.push(isCornerFinder || (code + i * 7) % 2 === 0);
  }

  return (
    <div
      aria-label="Simulated Demo QR code"
      className="grid h-24 w-24 shrink-0 grid-cols-7 gap-0.5 rounded-xl border border-slate-200 bg-white p-2"
    >
      {cells.map((filled, idx) => (
        <span
          key={idx}
          className={`rounded-[1px] ${filled ? 'bg-slate-900' : 'bg-slate-100'}`}
        />
      ))}
    </div>
  );
}

export function BookingConfirmedView({ data, tokenId }: BookingConfirmedViewProps) {
  const router = useRouter();
  const [isRefreshing, startRefreshTransition] = useTransition();
  const { auth, confirmation, requiresAuth, loadError } = data;
  const {
    isConfigured,
    isSignedIn,
    displayName,
    largeTextMode: largeText,
    lowDataMode,
    hasOrgAccess,
  } = auth;

  const confirmedTokenId = confirmation?.tokenId ?? null;
  const confirmedSessionId = confirmation?.sessionId ?? null;

  useEffect(() => {
    if (!isConfigured || lowDataMode || !confirmedTokenId || !confirmedSessionId) return;

    const supabase = createSupabaseBrowserClient();
    let refreshTimer: ReturnType<typeof setTimeout> | null = null;

    const scheduleRefresh = () => {
      if (refreshTimer) clearTimeout(refreshTimer);
      refreshTimer = setTimeout(() => {
        startRefreshTransition(() => {
          router.refresh();
        });
      }, 400);
    };

    const channel = supabase
      .channel(`booking-confirmed-${confirmedTokenId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'tokens',
          filter: `id=eq.${confirmedTokenId}`,
        },
        scheduleRefresh
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'queue_sessions',
          filter: `id=eq.${confirmedSessionId}`,
        },
        scheduleRefresh
      )
      .subscribe();

    return () => {
      if (refreshTimer) clearTimeout(refreshTimer);
      void supabase.removeChannel(channel);
    };
  }, [isConfigured, lowDataMode, confirmedTokenId, confirmedSessionId, router]);

  function handleManualRefresh() {
    startRefreshTransition(() => {
      router.refresh();
    });
  }

  const orgDetailsHref = confirmation?.organizationSlug
    ? `/organizations/${confirmation.organizationSlug}`
    : '/explore';
  const loginNextPath = `/tokens/${encodeURIComponent(tokenId)}/confirmed`;

  return (
    <div className={`min-h-screen bg-[#F6F8FC] pb-24 sm:pb-12 ${largeText ? 'text-base' : ''}`}>
      {/* Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href="/"
              aria-label="Back to Home"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-[#1452DF]/30"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </Link>
            <div className="min-w-0">
              <h1 className="truncate text-base font-bold tracking-tight text-slate-900 sm:text-lg">
                Booking confirmed
              </h1>
              <p className={`truncate text-slate-500 ${largeText ? 'text-sm' : 'text-xs'}`}>
                {confirmation ? confirmation.organizationName : 'Walk-in queue ticket'}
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
              href="/explore"
              className="hidden rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:inline-flex"
            >
              Explore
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
              title={isSignedIn ? 'Account & preferences' : 'Sign in'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#EAF0FF] text-xs font-bold text-[#1452DF] ring-1 ring-[#1452DF]/20 transition hover:bg-[#dbe6ff]"
            >
              {displayName ? getInitials(displayName) : <User className="h-4 w-4" aria-hidden="true" />}
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-5 px-4 py-6 sm:px-6">
        {/* Demo transparency & Refresh */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {confirmation?.isDemo !== false ? (
              <span className="rounded-full bg-amber-100 px-3 py-1 text-[11px] font-semibold text-amber-900">
                Simulated DEMO DATA · Dhaka Diagnostic Centres
              </span>
            ) : null}
            {lowDataMode ? (
              <span className="rounded-full bg-slate-200/80 px-2.5 py-1 text-[11px] font-semibold text-slate-700">
                Low-data mode
              </span>
            ) : null}
          </div>

          {isConfigured && confirmation ? (
            <button
              type="button"
              onClick={handleManualRefresh}
              disabled={isRefreshing}
              aria-label="Refresh token status"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-[#1452DF]/30"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin text-[#1452DF]' : ''}`}
                aria-hidden="true"
              />
              <span>{isRefreshing ? 'Syncing' : 'Refresh'}</span>
            </button>
          ) : null}
        </div>

        {!isConfigured ? (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
            Supabase is not configured yet. Set <code className="font-mono">.env.local</code> to view booking confirmations.
          </div>
        ) : requiresAuth ? (
          <section
            aria-label="Sign in required"
            className="rounded-2xl border border-amber-200 bg-white p-6 text-center shadow-sm sm:p-8"
          >
            <h2 className="text-lg font-bold text-slate-900">
              Sign in to view your booking confirmation
            </h2>
            <p className="mt-1.5 text-xs text-slate-600 sm:text-sm">
              Walk-in tokens are private to your account. Sign in with the account that booked this token to view its confirmation details.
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
                href="/explore"
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 sm:text-sm"
              >
                Explore centres
              </Link>
            </div>
          </section>
        ) : loadError ? (
          <div
            role="alert"
            className="rounded-2xl border border-red-200 bg-white p-6 text-center shadow-2xs"
          >
            <p className="text-sm font-semibold text-red-700">
              Could not load booking confirmation
            </p>
            <p className="mt-1 text-xs text-slate-600">{loadError}</p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={handleManualRefresh}
                disabled={isRefreshing}
                className="rounded-xl bg-[#1452DF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0E3FB3] disabled:opacity-50"
              >
                {isRefreshing ? 'Retrying...' : 'Try again'}
              </button>
              <Link
                href="/"
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Back to Home
              </Link>
            </div>
          </div>
        ) : confirmation ? (
          <>
            {/* Confirmation Check Banner (Figma Page 13) */}
            <section
              aria-label="Booking confirmation status"
              className="flex items-start gap-3.5 rounded-2xl border border-emerald-200 bg-white p-4 shadow-2xs sm:p-5"
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <h2 className="text-base font-bold text-slate-900 sm:text-lg">
                  Your walk-in token is confirmed
                </h2>
                <p className={`text-slate-600 ${largeText ? 'text-sm' : 'text-xs sm:text-sm'}`}>
                  Show this token at the counter when your number is called. Refreshing this page safely reloads your existing booking without creating a duplicate token.
                </p>
              </div>
            </section>

            {/* Blue Token Card (Figma Page 13) */}
            <section
              aria-label="Confirmed token card"
              className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#1452DF] to-[#0A3194] p-5 text-white shadow-sm sm:p-6"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center rounded-full bg-white px-3 py-0.5 text-[11px] font-bold tracking-wider text-[#1452DF]">
                      CONFIRMED TOKEN
                    </span>
                    <span className="inline-flex items-center rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-medium text-blue-50">
                      {TOKEN_STATUS_LABEL[confirmation.status]}
                    </span>
                    {confirmation.isDemo ? (
                      <span className="inline-flex items-center rounded-full bg-amber-300/20 px-2.5 py-0.5 text-[11px] font-semibold text-amber-100">
                        DEMO DATA
                      </span>
                    ) : null}
                  </div>
                  <p className="pt-2 text-4xl font-bold tracking-tight sm:text-5xl">
                    {confirmation.tokenNumber}
                  </p>
                </div>

                <div className="text-left sm:text-right">
                  {confirmation.estimatedWaitMinutes !== null ? (
                    <>
                      <p className="text-2xl font-bold tracking-tight sm:text-3xl">
                        {confirmation.estimatedWaitMinutes === 0 &&
                        (confirmation.status === 'called' || confirmation.status === 'serving')
                          ? 'Your turn'
                          : `${confirmation.estimatedWaitMinutes} min`}
                      </p>
                      <p className="text-xs text-blue-100">
                        {confirmation.estimatedWaitMinutes === 0 &&
                        (confirmation.status === 'called' || confirmation.status === 'serving')
                          ? 'Proceed to counter'
                          : 'Est. wait · not guaranteed'}
                      </p>
                    </>
                  ) : (
                    <p className="text-xs font-medium text-blue-100">
                      Wait estimate unavailable
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-3 border-t border-white/15 pt-4 text-xs text-blue-100 sm:grid-cols-2">
                <div className="space-y-1">
                  <p className="flex items-center gap-1.5 font-semibold text-white">
                    <Building2 className="h-3.5 w-3.5 shrink-0 text-blue-200" aria-hidden="true" />
                    <span>{confirmation.organizationName}</span>
                  </p>
                  <p>
                    {confirmation.serviceName}
                    {confirmation.counterName ? ` · ${confirmation.counterName}` : ''}
                  </p>
                  {confirmation.organizationAddress ? (
                    <p className="flex items-start gap-1.5 text-blue-100/90">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-200" aria-hidden="true" />
                      <span>
                        {confirmation.organizationAddress}
                        {confirmation.organizationArea && confirmation.organizationCity
                          ? ` (${confirmation.organizationArea}, ${confirmation.organizationCity})`
                          : ''}
                      </span>
                    </p>
                  ) : null}
                </div>

                <div className="space-y-1 sm:text-right">
                  <p className="font-semibold text-white">
                    Visitor: {confirmation.passengerName}
                  </p>
                  <p className="inline-flex items-center gap-1.5 sm:justify-end">
                    <Calendar className="h-3.5 w-3.5 text-blue-200" aria-hidden="true" />
                    <span>
                      {confirmation.serviceDate
                        ? formatDhakaDate(confirmation.serviceDate)
                        : formatDhakaDateTime(confirmation.bookedAt)}
                    </span>
                  </p>
                  <p className="text-[11px] text-blue-200">
                    Booked {formatDhakaDateTime(confirmation.bookedAt)} (Dhaka)
                  </p>
                </div>
              </div>
            </section>

            {/* Queue Snapshot & Formula Breakdown (Figma Page 13) */}
            <section
              aria-label="Queue position and wait estimate"
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs sm:p-5"
            >
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div>
                  <p className="text-xs text-slate-500">People ahead</p>
                  <p className="mt-1 text-lg font-bold text-slate-900">
                    {confirmation.peopleAhead !== null ? confirmation.peopleAhead : 'Unavailable'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Now serving</p>
                  <p className="mt-1 font-mono text-lg font-bold text-slate-900">
                    {confirmation.lastCalledTokenNumber ?? 'Not called'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Online counters</p>
                  <p className="mt-1 text-lg font-bold text-slate-900">
                    {confirmation.activeCountersCount !== null
                      ? confirmation.activeCountersCount
                      : 'Unavailable'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Avg. service time</p>
                  <p className="mt-1 text-lg font-bold text-slate-900">
                    {confirmation.avgServiceMinutes !== null
                      ? `${confirmation.avgServiceMinutes} min`
                      : 'Unavailable'}
                  </p>
                </div>
              </div>

              <p className="mt-3 flex items-center gap-1.5 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
                <Clock className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                <span>
                  Formula: ceil((people ahead × avg. service minutes) ÷ online counters) using today&apos;s live session data.
                </span>
              </p>
            </section>

            {/* Demo QR & Offline Notice (Figma Page 13) */}
            <section
              aria-label="Demo digital ticket QR"
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs sm:p-5"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                <DemoQrMatrix payload={confirmation.qrPayload} />

                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-sm font-bold text-slate-900">
                      <QrCode className="h-4 w-4 text-[#1452DF]" aria-hidden="true" />
                      <span>Demo QR Ticket</span>
                    </span>
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-800">
                      DEMO DATA
                    </span>
                  </div>
                  <p className="truncate font-mono text-xs text-slate-500">
                    Ref: {confirmation.qrPayload}
                  </p>
                  <p className="flex items-start gap-1.5 text-xs text-slate-600">
                    <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                    <span>
                      Keep this confirmation open or note your token number (<strong className="font-semibold text-slate-800">{confirmation.tokenNumber}</strong>). Offline saved ticket support is planned for Phase 2.
                    </span>
                  </p>
                </div>
              </div>
            </section>

            {/* Navigation Actions */}
            <section
              aria-label="Next actions"
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs sm:p-5"
            >
              <div className="flex flex-wrap items-center gap-2.5">
                <Link
                  href={`/tokens/${encodeURIComponent(confirmation.tokenId)}`}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#1452DF] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#0E3FB3] sm:text-sm"
                >
                  <Radio className="h-4 w-4" aria-hidden="true" />
                  <span>Track live queue</span>
                </Link>
                <Link
                  href="/"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 sm:text-sm"
                >
                  <Home className="h-4 w-4" aria-hidden="true" />
                  <span>Go to Home</span>
                </Link>
                <Link
                  href={orgDetailsHref}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 sm:text-sm"
                >
                  <Building2 className="h-4 w-4" aria-hidden="true" />
                  <span>View centre details</span>
                </Link>
              </div>

              {canTransitionTokenStatus(confirmation.status, 'cancelled') ? (
                <Link
                  href={`/tokens/${encodeURIComponent(confirmation.tokenId)}/cancel`}
                  className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-100"
                >
                  Cancel Token
                </Link>
              ) : null}
            </section>
          </>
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
            className="flex flex-col items-center gap-1 py-2.5 text-[11px] font-semibold text-[#1452DF]"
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
