'use client';

import { useEffect, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Bell,
  Building2,
  Clock,
  Compass,
  Home,
  LogIn,
  MonitorCheck,
  Radio,
  RefreshCw,
  ShieldCheck,
  Ticket,
  User,
  Users,
} from 'lucide-react';
import type { BookingConfirmationData, BookingConfirmationItem } from '@/lib/home/data';
import { canTransitionTokenStatus } from '@/lib/queue-math';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import type { QueueCongestionStatus, TokenStatus } from '@/types/database';

interface LiveTokenTrackingViewProps {
  data: BookingConfirmationData;
  tokenId: string;
  renderedAtIso: string;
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

const QUEUE_STATUS_LABEL: Record<QueueCongestionStatus, string> = {
  normal: 'Normal pace',
  moderate: 'Moderate wait',
  busy: 'Busy queue',
  paused: 'Queue paused',
};

function getInitials(nameOrEmail: string): string {
  const parts = nameOrEmail.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
  }
  return nameOrEmail.slice(0, 2).toUpperCase();
}

function formatDhakaTime(isoTimestamp: string | null): string | null {
  if (!isoTimestamp) return null;
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Dhaka',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

function computeProgressPercent(item: BookingConfirmationItem): number {
  if (item.status === 'called' || item.status === 'serving' || item.status === 'completed') {
    return 100;
  }
  if (item.status === 'cancelled' || item.status === 'skipped') {
    return 0;
  }
  if (item.peopleAhead === null) {
    return 10;
  }
  if (item.peopleAhead === 0) {
    return 95;
  }
  const totalWaiting = item.sessionWaitingCount ?? item.peopleAhead + 1;
  if (totalWaiting <= 0) return 15;
  const completedShare = Math.max(0, totalWaiting - item.peopleAhead) / totalWaiting;
  return Math.max(12, Math.min(92, Math.round(completedShare * 100)));
}

function computeArrivalTimeLabel(
  renderedAtIso: string,
  estimatedWaitMinutes: number | null
): string | null {
  if (estimatedWaitMinutes === null) return null;
  const baseMs = Date.parse(renderedAtIso);
  if (!Number.isFinite(baseMs)) return null;
  return formatDhakaTime(new Date(baseMs + estimatedWaitMinutes * 60_000).toISOString());
}

function queueLoadLabel(load: 'low' | 'moderate' | 'high' | 'paused'): string {
  if (load === 'paused') return 'Paused';
  return load.charAt(0).toUpperCase() + load.slice(1);
}

function queueLoadColor(load: 'low' | 'moderate' | 'high' | 'paused'): string {
  switch (load) {
    case 'low':
      return 'text-emerald-700';
    case 'moderate':
      return 'text-amber-700';
    case 'high':
      return 'text-rose-700';
    default:
      return 'text-slate-500';
  }
}

function confidenceColor(confidence: 'high' | 'medium' | 'low'): string {
  switch (confidence) {
    case 'high':
      return 'text-emerald-700';
    case 'medium':
      return 'text-amber-700';
    default:
      return 'text-rose-700';
  }
}

export function LiveTokenTrackingView({
  data,
  tokenId,
  renderedAtIso,
}: LiveTokenTrackingViewProps) {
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

  const trackedTokenId = confirmation?.tokenId ?? null;
  const trackedSessionId = confirmation?.sessionId ?? null;
  const trackedServiceId = confirmation?.serviceId ?? null;

  useEffect(() => {
    if (!isConfigured || lowDataMode || !trackedTokenId || !trackedSessionId || !trackedServiceId) {
      return;
    }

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
      .channel(`live-track-${trackedTokenId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'tokens',
          filter: `id=eq.${trackedTokenId}`,
        },
        scheduleRefresh
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'queue_sessions',
          filter: `id=eq.${trackedSessionId}`,
        },
        scheduleRefresh
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'counters',
          filter: `service_id=eq.${trackedServiceId}`,
        },
        scheduleRefresh
      )
      .subscribe();

    return () => {
      if (refreshTimer) clearTimeout(refreshTimer);
      void supabase.removeChannel(channel);
    };
  }, [isConfigured, lowDataMode, trackedTokenId, trackedSessionId, trackedServiceId, router]);

  function handleManualRefresh() {
    startRefreshTransition(() => {
      router.refresh();
    });
  }

  const loginNextPath = `/tokens/${encodeURIComponent(tokenId)}`;
  const digitalTicketHref = confirmation
    ? `/tokens/${encodeURIComponent(confirmation.tokenId)}/confirmed`
    : '/';

  const isActiveStatus =
    confirmation !== null &&
    (confirmation.status === 'waiting' ||
      confirmation.status === 'called' ||
      confirmation.status === 'serving' ||
      confirmation.status === 'held');

  const isNowTurn =
    confirmation !== null &&
    (confirmation.status === 'called' || confirmation.status === 'serving');

  const progressPercent = confirmation ? computeProgressPercent(confirmation) : 0;
  const arrivalTimeLabel = confirmation
    ? computeArrivalTimeLabel(renderedAtIso, confirmation.estimatedWaitMinutes)
    : null;
  const smartEta = confirmation?.smartQueueEta ?? null;
  const lastUpdatedLabel = formatDhakaTime(confirmation?.lastUpdatedAt ?? null);

  return (
    <div className={`min-h-screen bg-[#F6F8FC] pb-24 sm:pb-12 ${largeText ? 'text-base' : ''}`}>
      {/* Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href={confirmation ? digitalTicketHref : '/'}
              aria-label="Back to digital ticket"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-[#1452DF]/30"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </Link>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="truncate text-base font-bold tracking-tight text-slate-900 sm:text-lg">
                  Live Queue Tracking
                </h1>
                {confirmation && isActiveStatus && !lowDataMode ? (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-700 ring-1 ring-emerald-200">
                    <Radio className="h-3 w-3 animate-pulse" aria-hidden="true" />
                    <span>LIVE</span>
                  </span>
                ) : null}
              </div>
              <p className={`truncate text-slate-500 ${largeText ? 'text-sm' : 'text-xs'}`}>
                {confirmation ? confirmation.organizationName : 'Real-time queue status'}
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
                Low-data mode · Manual refresh
              </span>
            ) : null}
          </div>

          {isConfigured && confirmation ? (
            <button
              type="button"
              onClick={handleManualRefresh}
              disabled={isRefreshing}
              aria-label="Refresh live queue status"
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
            Supabase is not configured yet. Set <code className="font-mono">.env.local</code> to track live queues.
          </div>
        ) : requiresAuth ? (
          <section
            aria-label="Sign in required"
            className="rounded-2xl border border-amber-200 bg-white p-6 text-center shadow-sm sm:p-8"
          >
            <h2 className="text-lg font-bold text-slate-900">
              Sign in to track your live token
            </h2>
            <p className="mt-1.5 text-xs text-slate-600 sm:text-sm">
              Walk-in tokens are private to your account. Sign in with the account that booked this token to view live queue updates.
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
              Could not load live queue tracking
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
            {/* NOW SERVING + YOUR TOKEN Hero Card (Figma Page 14) */}
            <section
              aria-label="Live queue status"
              className="rounded-2xl bg-gradient-to-br from-[#1452DF] to-[#0A3194] p-5 text-white shadow-sm sm:p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center rounded-full bg-white px-3 py-0.5 text-[11px] font-bold tracking-wider text-[#1452DF]">
                    {TOKEN_STATUS_LABEL[confirmation.status].toUpperCase()}
                  </span>
                  {confirmation.isDemo ? (
                    <span className="inline-flex items-center rounded-full bg-amber-300/20 px-2.5 py-0.5 text-[11px] font-semibold text-amber-100">
                      DEMO DATA
                    </span>
                  ) : null}
                </div>
                {lastUpdatedLabel ? (
                  <span className="text-[11px] text-blue-100">
                    Updated {lastUpdatedLabel} (Dhaka)
                  </span>
                ) : null}
              </div>

              <div className="mt-5 grid grid-cols-2 gap-4 rounded-2xl bg-white/10 p-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-200">
                    NOW SERVING
                  </p>
                  <p className="mt-1 font-mono text-2xl font-bold tracking-tight sm:text-3xl">
                    {confirmation.lastCalledTokenNumber ?? '—'}
                  </p>
                </div>
                <div className="border-l border-white/15 pl-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-200">
                    YOUR TOKEN
                  </p>
                  <p className="mt-1 font-mono text-2xl font-bold tracking-tight sm:text-3xl">
                    {confirmation.tokenNumber}
                  </p>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="mt-4 space-y-2">
                <div className="flex items-center justify-between text-xs text-blue-100">
                  <span>
                    {isNowTurn
                      ? 'Your turn — proceed to counter'
                      : confirmation.peopleAhead !== null
                        ? `${confirmation.peopleAhead} ${
                            confirmation.peopleAhead === 1 ? 'person' : 'people'
                          } ahead`
                        : 'Queue position unavailable'}
                  </span>
                  <span className="font-semibold text-white">
                    {confirmation.estimatedWaitMinutes !== null
                      ? isNowTurn
                        ? '0 min'
                        : `Est. ${confirmation.estimatedWaitMinutes} min`
                      : 'Wait unavailable'}
                  </span>
                </div>
                <div
                  role="progressbar"
                  aria-valuenow={progressPercent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="Queue progress"
                  className="h-2.5 w-full overflow-hidden rounded-full bg-white/20"
                >
                  <div
                    className="h-full rounded-full bg-emerald-400 transition-all duration-300"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/15 pt-3 text-xs text-blue-100">
                <span>
                  <strong className="font-semibold text-white">{confirmation.serviceName}</strong>
                  {confirmation.counterName ? ` · ${confirmation.counterName}` : ''}
                </span>
                <span>Visitor: {confirmation.passengerName}</span>
              </div>
            </section>

            {/* Smart Notification Status (Figma Page 14) */}
            <section
              aria-label="Smart notification status"
              className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs sm:p-5"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF0FF] text-[#1452DF]">
                <Bell className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="space-y-0.5">
                <h2 className="text-sm font-bold text-slate-900">
                  Smart queue alert
                </h2>
                <p className={`text-slate-600 ${largeText ? 'text-sm' : 'text-xs'}`}>
                  {isNowTurn
                    ? 'Your token is active at the counter now.'
                    : confirmation.twoAheadNotified
                      ? '2-people-ahead alert triggered for your token.'
                      : confirmation.peopleAhead !== null &&
                          confirmation.peopleAhead <= 2 &&
                          confirmation.status === 'waiting'
                        ? '2 or fewer people remain ahead of your token.'
                        : 'You will be notified automatically when 2 people remain ahead.'}
                </p>
              </div>
            </section>

            {/* Arrival Estimate, Online Counters & Pace (Figma Page 14) */}
            <section
              aria-label="Arrival estimate and counter pace"
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs sm:p-5"
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="flex items-start gap-3">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#1452DF]" aria-hidden="true" />
                  <div>
                    <p className="text-xs text-slate-500">Est. arrival turn</p>
                    <p className="mt-0.5 text-sm font-bold text-slate-900">
                      {arrivalTimeLabel ? `${arrivalTimeLabel} (Dhaka)` : 'Unavailable'}
                    </p>
                    <p className="text-[11px] text-slate-500">Estimated · not guaranteed</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <MonitorCheck
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#1452DF]"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-xs text-slate-500">Online counters</p>
                    <p className="mt-0.5 text-sm font-bold text-slate-900">
                      {confirmation.activeCountersCount !== null
                        ? `${confirmation.activeCountersCount} active`
                        : 'Unavailable'}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {confirmation.queueStatus
                        ? QUEUE_STATUS_LABEL[confirmation.queueStatus]
                        : 'Live status'}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Users className="mt-0.5 h-4 w-4 shrink-0 text-[#1452DF]" aria-hidden="true" />
                  <div>
                    <p className="text-xs text-slate-500">Service pace</p>
                    <p className="mt-0.5 text-sm font-bold text-slate-900">
                      {confirmation.avgServiceMinutes !== null
                        ? `${confirmation.avgServiceMinutes} min / visit`
                        : 'Unavailable'}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Formula: ceil((ahead × avg) ÷ counters)
                    </p>
                  </div>
                </div>
                </div>
              </section>

              {/* Smart Queue ETA */}
              <section
                aria-label="Smart queue ETA"
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs sm:p-5"
              >
                <div className="flex items-start gap-3">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#1452DF]" aria-hidden="true" />
                  <div>
                    <p className="text-xs text-slate-500">Estimated waiting time</p>
                    <p className="mt-0.5 text-sm font-bold text-slate-900">
                      {smartEta && smartEta.estimatedWaitMinutes !== null
                        ? smartEta.estimatedWaitMinutes === 0
                          ? 'Your turn now'
                          : `${smartEta.estimatedWaitMinutes} min`
                        : 'Unavailable'}
                    </p>
                    <p className="text-[11px] text-slate-500">{smartEta?.explanation ?? ''}</p>
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-3 border-t border-slate-100 pt-3 text-xs sm:text-sm">
                  <div>
                    <p className="text-slate-500">Queue load</p>
                    <p className={`font-bold ${queueLoadColor(smartEta?.queueLoad ?? 'low')}`}>
                      {queueLoadLabel(smartEta?.queueLoad ?? 'low')}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Confidence</p>
                    <p className={`font-bold ${confidenceColor(smartEta?.confidence ?? 'low')}`}>
                      {smartEta?.confidence ?? 'Low'}
                    </p>
                  </div>
                </div>
                {smartEta?.usesHistoricalAverage && (
                  <p className="mt-2 text-[11px] text-slate-500">
                    Based on real service history ({smartEta.completedTokenCount} completed visits).
                  </p>
                )}
                {!smartEta && (
                  <p className="mt-2 text-[11px] text-slate-500">
                    Queue estimate unavailable for this token.
                  </p>
                )}
              </section>

              {/* Actions (View digital ticket -> Page 13) */}
            <section
              aria-label="Ticket actions"
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs sm:p-5"
            >
              <div className="flex flex-wrap items-center gap-2.5">
                <Link
                  href={digitalTicketHref}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#1452DF] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#0E3FB3] sm:text-sm"
                >
                  <Ticket className="h-4 w-4" aria-hidden="true" />
                  <span>View digital ticket</span>
                </Link>
                <Link
                  href="/"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 sm:text-sm"
                >
                  <Home className="h-4 w-4" aria-hidden="true" />
                  <span>Back to Home</span>
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {confirmation.organizationSlug ? (
                  <Link
                    href={`/organizations/${confirmation.organizationSlug}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#1452DF] hover:underline"
                  >
                    <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Centre details</span>
                  </Link>
                ) : null}
                {canTransitionTokenStatus(confirmation.status, 'cancelled') ? (
                  <Link
                    href={`/tokens/${encodeURIComponent(confirmation.tokenId)}/cancel`}
                    className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-100"
                  >
                    Cancel Token
                  </Link>
                ) : null}
              </div>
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
