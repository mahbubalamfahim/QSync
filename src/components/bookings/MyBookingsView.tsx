'use client';

import { useEffect, useMemo, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Building2,
  Calendar,
  Compass,
  Home,
  Info,
  LogIn,
  Radio,
  RefreshCw,
  ShieldCheck,
  Ticket,
  User,
} from 'lucide-react';
import type { MyBookingItem, MyBookingsData } from '@/lib/home/data';
import { canTransitionTokenStatus } from '@/lib/queue-math';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import type { TokenStatus } from '@/types/database';

interface MyBookingsViewProps {
  data: MyBookingsData;
}

type BookingFilterTab = 'all' | 'upcoming' | 'completed' | 'cancelled';

const ACTIVE_STATUSES = new Set<TokenStatus>(['waiting', 'called', 'serving', 'held']);

const STATUS_BADGE: Record<TokenStatus, { label: string; className: string }> = {
  waiting: { label: 'Waiting', className: 'bg-blue-50 text-[#1452DF] ring-blue-200' },
  called: { label: 'Called', className: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
  serving: { label: 'Now serving', className: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
  held: { label: 'On hold', className: 'bg-amber-50 text-amber-800 ring-amber-200' },
  completed: { label: 'Completed', className: 'bg-surface text-muted ring-border-subtle' },
  skipped: { label: 'Skipped', className: 'bg-amber-50 text-amber-800 ring-amber-200' },
  cancelled: { label: 'Cancelled', className: 'bg-red-50 text-red-700 ring-red-200' },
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

function BookingHistoryCard({ item }: { item: MyBookingItem }) {
  const badge = STATUS_BADGE[item.status];
  const isActive = ACTIVE_STATUSES.has(item.status);

  return (
    <li className="rounded-2xl border border-border-subtle bg-surface p-4 shadow-2xs sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-sm font-bold text-foreground sm:text-base">
              {item.tokenNumber}
            </span>
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ${badge.className}`}
            >
              {badge.label}
            </span>
            {item.isDemo ? (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-800">
                DEMO DATA
              </span>
            ) : null}
          </div>

          <p className="text-sm font-semibold text-foreground">{item.organizationName}</p>
          <p className="text-xs text-muted">
            {item.serviceName}
            {item.counterName ? ` · ${item.counterName}` : ''}
            {` · Visitor: ${item.passengerName}`}
          </p>
          <p className="inline-flex items-center gap-1 text-[11px] text-muted">
            <Calendar className="h-3 w-3" aria-hidden="true" />
            <span>Booked {formatDhakaDateTime(item.bookedAt)} (Dhaka)</span>
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {isActive ? (
            <Link
              href={`/tokens/${encodeURIComponent(item.id)}`}
              className="inline-flex items-center gap-1 rounded-xl bg-[#1452DF] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#0E3FB3]"
            >
              <Radio className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Track live queue</span>
            </Link>
          ) : null}
          <Link
            href={`/tokens/${encodeURIComponent(item.id)}/confirmed`}
            className="rounded-xl border border-border-subtle bg-surface px-3 py-1.5 text-xs font-semibold text-muted transition hover:bg-surface"
          >
            View ticket
          </Link>
          {item.organizationSlug ? (
            <Link
              href={`/organizations/${item.organizationSlug}`}
              className="rounded-xl border border-border-subtle bg-surface px-3 py-1.5 text-xs font-semibold text-[#1452DF] transition hover:bg-surface"
            >
              Centre
            </Link>
          ) : null}
          {canTransitionTokenStatus(item.status, 'cancelled') ? (
            <Link
              href={`/tokens/${encodeURIComponent(item.id)}/cancel`}
              className="rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 transition hover:bg-red-100"
            >
              Cancel
            </Link>
          ) : null}
        </div>
      </div>
    </li>
  );
}

export function MyBookingsView({ data }: MyBookingsViewProps) {
  const router = useRouter();
  const [isRefreshing, startRefreshTransition] = useTransition();
  const [activeTab, setActiveTab] = useState<BookingFilterTab>('all');

  const { auth, bookings, requiresAuth, loadError } = data;
  const {
    isConfigured,
    isSignedIn,
    userId,
    displayName,
    largeTextMode: largeText,
    lowDataMode,
    hasOrgAccess,
  } = auth;

  useEffect(() => {
    if (!isConfigured || lowDataMode || !userId) return;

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
      .channel(`my-bookings-${userId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'tokens',
          filter: `user_id=eq.${userId}`,
        },
        scheduleRefresh
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'queue_sessions',
        },
        scheduleRefresh
      )
      .subscribe();

    return () => {
      if (refreshTimer) clearTimeout(refreshTimer);
      void supabase.removeChannel(channel);
    };
  }, [isConfigured, lowDataMode, userId, router]);

  const activeBookings = useMemo(
    () => bookings.filter((b) => ACTIVE_STATUSES.has(b.status)),
    [bookings]
  );
  const completedBookings = useMemo(
    () => bookings.filter((b) => b.status === 'completed'),
    [bookings]
  );
  const cancelledBookings = useMemo(
    () => bookings.filter((b) => b.status === 'cancelled'),
    [bookings]
  );
  const historyBookings = useMemo(
    () => bookings.filter((b) => !ACTIVE_STATUSES.has(b.status)),
    [bookings]
  );

  const primaryActive = activeBookings[0] ?? null;

  const filteredList = useMemo(() => {
    if (activeTab === 'upcoming') return activeBookings;
    if (activeTab === 'completed') return completedBookings;
    if (activeTab === 'cancelled') return cancelledBookings;
    return historyBookings;
  }, [activeTab, activeBookings, completedBookings, cancelledBookings, historyBookings]);

  function handleManualRefresh() {
    startRefreshTransition(() => {
      router.refresh();
    });
  }

  return (
    <div className={`min-h-screen bg-background pb-24 sm:pb-12 ${largeText ? 'text-base' : ''}`}>
      {/* Header */}
      <header className="border-b border-border-subtle bg-surface">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href="/"
              aria-label="Back to Home"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border-subtle bg-surface text-muted transition hover:bg-surface focus:outline-none focus:ring-2 focus:ring-[#1452DF]/30"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </Link>
            <div className="min-w-0">
              <h1 className="truncate text-base font-bold tracking-tight text-foreground sm:text-lg">
                My Bookings
              </h1>
              <p className={`truncate text-muted ${largeText ? 'text-sm' : 'text-xs'}`}>
                Active walk-in queues and recent visit history
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              href="/"
              className="hidden rounded-xl border border-border-subtle bg-surface px-3 py-1.5 text-xs font-semibold text-muted hover:bg-surface sm:inline-flex"
            >
              Home
            </Link>
            <Link
              href="/explore"
              className="hidden rounded-xl border border-border-subtle bg-surface px-3 py-1.5 text-xs font-semibold text-muted hover:bg-surface sm:inline-flex"
            >
              Explore
            </Link>

            {hasOrgAccess ? (
              <Link
                href="/admin"
                className="inline-flex items-center gap-1.5 rounded-xl border border-border-subtle bg-surface px-3 py-1.5 text-xs font-semibold text-muted hover:bg-surface"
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
        {/* Demo & Refresh Row */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-amber-100 px-3 py-1 text-[11px] font-semibold text-amber-900">
              Simulated DEMO DATA · Dhaka Diagnostic Centres
            </span>
            {lowDataMode ? (
              <span className="rounded-full bg-surface/80 px-2.5 py-1 text-[11px] font-semibold text-muted">
                Low-data mode
              </span>
            ) : null}
          </div>

          {isConfigured && isSignedIn ? (
            <button
              type="button"
              onClick={handleManualRefresh}
              disabled={isRefreshing}
              aria-label="Refresh bookings"
              className="inline-flex items-center gap-1.5 rounded-xl border border-border-subtle bg-surface px-3 py-1.5 text-xs font-semibold text-muted transition hover:bg-surface disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-[#1452DF]/30"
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
            Supabase is not configured yet. Set <code className="font-mono">.env.local</code> to view your bookings.
          </div>
        ) : requiresAuth ? (
          <section
            aria-label="Sign in required"
            className="rounded-2xl border border-amber-200 bg-surface p-6 text-center shadow-sm sm:p-8"
          >
            <h2 className="text-lg font-bold text-foreground">
              Sign in to view your bookings
            </h2>
            <p className="mt-1.5 text-xs text-muted sm:text-sm">
              Sign in with your customer account to track active walk-in tokens and review your past visits.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2.5">
              <Link
                href="/login?next=%2Fbookings"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1452DF] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#0E3FB3] sm:text-sm"
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                <span>Sign in</span>
              </Link>
              <Link
                href="/explore"
                className="rounded-xl border border-border-subtle bg-surface px-4 py-2.5 text-xs font-semibold text-muted transition hover:bg-surface sm:text-sm"
              >
                Explore centres
              </Link>
            </div>
          </section>
        ) : loadError ? (
          <div
            role="alert"
            className="rounded-2xl border border-red-200 bg-surface p-6 text-center shadow-2xs"
          >
            <p className="text-sm font-semibold text-red-700">Could not load your bookings</p>
            <p className="mt-1 text-xs text-muted">{loadError}</p>
            <button
              type="button"
              onClick={handleManualRefresh}
              disabled={isRefreshing}
              className="mt-4 rounded-xl bg-[#1452DF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0E3FB3] disabled:opacity-50"
            >
              {isRefreshing ? 'Retrying...' : 'Try again'}
            </button>
          </div>
        ) : (
          <>
            {/* Filter Tabs (Figma Page 16) */}
            <div
              role="tablist"
              aria-label="Filter bookings"
              className="flex flex-wrap gap-2"
            >
              {(
                [
                  { id: 'all', label: `All (${bookings.length})` },
                  { id: 'upcoming', label: `Upcoming (${activeBookings.length})` },
                  { id: 'completed', label: `Completed (${completedBookings.length})` },
                  { id: 'cancelled', label: `Cancelled (${cancelledBookings.length})` },
                ] as const
              ).map((tab) => {
                const selected = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setActiveTab(tab.id)}
                    className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition focus:outline-none focus:ring-2 focus:ring-[#1452DF]/30 sm:text-sm ${
                      selected
                        ? 'border-[#1452DF] bg-[#1452DF] text-white'
                        : 'border-border-subtle bg-surface text-muted hover:bg-surface'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {bookings.length === 0 ? (
              <section className="rounded-2xl border border-border-subtle bg-surface p-6 text-center shadow-2xs sm:p-8">
                <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-[#EAF0FF] text-[#1452DF]">
                  <Ticket className="h-5 w-5" aria-hidden="true" />
                </div>
                <h2 className="mt-3 text-base font-bold text-foreground">No bookings yet</h2>
                <p className="mt-1 text-xs text-muted sm:text-sm">
                  Book a walk-in token at a Dhaka demo diagnostic centre to see it here.
                </p>
                <Link
                  href="/explore"
                  className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#1452DF] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#0E3FB3] sm:text-sm"
                >
                  <Compass className="h-4 w-4" aria-hidden="true" />
                  <span>Explore diagnostic centres</span>
                </Link>
              </section>
            ) : (
              <>
                {/* ACTIVE Card (Figma Page 16) */}
                {primaryActive && activeTab === 'all' ? (
                  <section
                    aria-label="Active walk-in booking"
                    className="rounded-2xl bg-gradient-to-br from-[#1452DF] to-[#0A3194] p-5 text-white shadow-sm sm:p-6"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center rounded-full bg-surface px-3 py-0.5 text-[11px] font-bold tracking-wider text-[#1452DF]">
                            ACTIVE
                          </span>
                          <span className="inline-flex items-center rounded-full bg-surface/15 px-2.5 py-0.5 text-[11px] font-medium text-blue-50">
                            {STATUS_BADGE[primaryActive.status].label}
                          </span>
                          {primaryActive.isDemo ? (
                            <span className="inline-flex items-center rounded-full bg-amber-300/20 px-2.5 py-0.5 text-[11px] font-semibold text-amber-100">
                              DEMO DATA
                            </span>
                          ) : null}
                        </div>
                        <p className="pt-2 font-mono text-3xl font-bold tracking-tight sm:text-4xl">
                          {primaryActive.tokenNumber}
                        </p>
                      </div>

                      <div className="text-left sm:text-right">
                        {primaryActive.estimatedWaitMinutes !== null ? (
                          <>
                            <p className="text-2xl font-bold tracking-tight">
                              {primaryActive.estimatedWaitMinutes === 0 &&
                              (primaryActive.status === 'called' || primaryActive.status === 'serving')
                                ? 'Your turn'
                                : `${primaryActive.estimatedWaitMinutes} min`}
                            </p>
                            <p className="text-xs text-blue-100">Est. wait · not guaranteed</p>
                          </>
                        ) : (
                          <p className="text-xs text-blue-100">Wait estimate unavailable</p>
                        )}
                      </div>
                    </div>

                    <div className="mt-3 space-y-0.5 text-xs text-blue-100">
                      <p className="flex items-center gap-1.5 text-sm font-semibold text-white">
                        <Building2 className="h-4 w-4 text-blue-200" aria-hidden="true" />
                        <span>{primaryActive.organizationName}</span>
                      </p>
                      <p>
                        {primaryActive.serviceName}
                        {primaryActive.peopleAhead !== null
                          ? ` · ${primaryActive.peopleAhead} ${
                              primaryActive.peopleAhead === 1 ? 'person' : 'people'
                            } ahead`
                          : ''}
                        {` · Visitor: ${primaryActive.passengerName}`}
                      </p>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-2.5 border-t border-white/15 pt-3.5">
                      <Link
                        href={`/tokens/${encodeURIComponent(primaryActive.id)}`}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-surface px-4 py-2 text-xs font-semibold text-[#1452DF] transition hover:bg-blue-50 sm:text-sm"
                      >
                        <Radio className="h-4 w-4" aria-hidden="true" />
                        <span>Track live queue</span>
                      </Link>
                      <Link
                        href={`/tokens/${encodeURIComponent(primaryActive.id)}/confirmed`}
                        className="rounded-xl border border-white/30 px-4 py-2 text-xs font-semibold text-white transition hover:bg-surface/10 sm:text-sm"
                      >
                        View digital ticket
                      </Link>
                      {canTransitionTokenStatus(primaryActive.status, 'cancelled') ? (
                        <Link
                          href={`/tokens/${encodeURIComponent(primaryActive.id)}/cancel`}
                          className="rounded-xl border border-red-200/40 bg-red-500/20 px-4 py-2 text-xs font-semibold text-white transition hover:bg-red-500/35 sm:text-sm"
                        >
                          Cancel Token
                        </Link>
                      ) : null}
                    </div>
                  </section>
                ) : null}

                {activeTab === 'upcoming' ? (
                  <p className="flex items-center gap-1.5 text-xs text-muted">
                    <Info className="h-3.5 w-3.5 shrink-0 text-muted" aria-hidden="true" />
                    <span>
                      Showing active walk-in queues for today. Scheduled future appointments are deferred to Phase 2.
                    </span>
                  </p>
                ) : null}

                {/* Filtered List / Recent History */}
                <section
                  aria-label={
                    activeTab === 'all' ? 'Recent history' : `${activeTab} bookings`
                  }
                  className="space-y-3"
                >
                  <h2 className="text-sm font-bold text-foreground sm:text-base">
                    {activeTab === 'all'
                      ? 'Recent history'
                      : activeTab === 'upcoming'
                        ? 'Active & upcoming queues'
                        : activeTab === 'completed'
                          ? 'Completed visits'
                          : 'Cancelled tokens'}
                  </h2>

                  {filteredList.length === 0 ? (
                    <div className="rounded-2xl border border-border-subtle bg-surface p-6 text-center shadow-2xs">
                      <p className="text-sm font-semibold text-foreground">
                        No {activeTab === 'all' ? 'past' : activeTab} bookings found
                      </p>
                      <button
                        type="button"
                        onClick={() => setActiveTab('all')}
                        className="mt-3 text-xs font-semibold text-[#1452DF] hover:underline"
                      >
                        Show all bookings
                      </button>
                    </div>
                  ) : (
                    <ul className="space-y-3">
                      {filteredList.map((item) => (
                        <BookingHistoryCard key={item.id} item={item} />
                      ))}
                    </ul>
                  )}
                </section>
              </>
            )}
          </>
        )}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Primary navigation"
        className="fixed inset-x-0 bottom-0 z-20 border-t border-border-subtle bg-surface/95 backdrop-blur sm:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-3">
          <Link
            href="/"
            className="flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium text-muted hover:text-[#1452DF]"
          >
            <Home className="h-4 w-4" aria-hidden="true" />
            <span>Home</span>
          </Link>
          <Link
            href="/explore"
            className="flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium text-muted hover:text-[#1452DF]"
          >
            <Compass className="h-4 w-4" aria-hidden="true" />
            <span>Explore</span>
          </Link>
          <Link
            href={isSignedIn ? '/account' : '/login'}
            className="flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium text-muted hover:text-[#1452DF]"
          >
            <User className="h-4 w-4" aria-hidden="true" />
            <span>{isSignedIn ? 'Profile' : 'Sign in'}</span>
          </Link>
        </div>
      </nav>
    </div>
  );
}
