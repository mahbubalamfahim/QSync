'use client';

import { useEffect, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Building2,
  Clock,
  Compass,
  Home,
  Info,
  MapPin,
  MonitorCheck,
  RefreshCw,
  ShieldCheck,
  Ticket,
  User,
  Users,
} from 'lucide-react';
import { OrganizationServiceCard } from '@/components/organizations/OrganizationServiceCard';
import type { HomeOrganizationItem, OrganizationDetailsData } from '@/lib/home/data';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import type { OrganizationCategory } from '@/types/database';

interface OrganizationDetailsViewProps {
  data: OrganizationDetailsData;
}

const CATEGORY_LABEL: Record<OrganizationCategory, string> = {
  diagnostic_centre: 'Diagnostic Centre',
};

const STATUS_BADGE_CLASS: Record<HomeOrganizationItem['statusTone'], string> = {
  open: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  busy: 'bg-amber-50 text-amber-800 ring-amber-200',
  paused: 'bg-amber-50 text-amber-800 ring-amber-200',
  closed: 'bg-slate-100 text-slate-600 ring-slate-200',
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

export function OrganizationDetailsView({ data }: OrganizationDetailsViewProps) {
  const router = useRouter();
  const [isRefreshing, startRefreshTransition] = useTransition();
  const { auth, organization, loadError } = data;
  const {
    isConfigured,
    isSignedIn,
    displayName,
    largeTextMode: largeText,
    lowDataMode,
    hasOrgAccess,
  } = auth;

  const organizationId = organization?.id ?? null;

  useEffect(() => {
    if (!isConfigured || lowDataMode || !organizationId) return;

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
      .channel(`org-details-${organizationId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'queue_sessions',
          filter: `organization_id=eq.${organizationId}`,
        },
        scheduleRefresh
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'counters',
          filter: `organization_id=eq.${organizationId}`,
        },
        scheduleRefresh
      )
      .subscribe();

    return () => {
      if (refreshTimer) clearTimeout(refreshTimer);
      void supabase.removeChannel(channel);
    };
  }, [isConfigured, lowDataMode, organizationId, router]);

  function handleManualRefresh() {
    startRefreshTransition(() => {
      router.refresh();
    });
  }

  const lastSyncedLabel = formatDhakaTime(organization?.lastUpdatedAt ?? null);

  return (
    <div className={`min-h-screen bg-[#F6F8FC] pb-24 sm:pb-12 ${largeText ? 'text-base' : ''}`}>
      {/* Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href="/explore"
              aria-label="Back to Explore"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-[#1452DF]/30"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </Link>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold tracking-tight text-slate-900 sm:text-base">
                Organization Details
              </p>
              <p className={`truncate text-slate-500 ${largeText ? 'text-sm' : 'text-xs'}`}>
                {organization
                  ? `${organization.area}, ${organization.city}`
                  : 'Live walk-in queue visibility'}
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
        {/* Top Transparency & Refresh Row */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {organization?.isDemo !== false ? (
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

          {isConfigured ? (
            <button
              type="button"
              onClick={handleManualRefresh}
              disabled={isRefreshing}
              aria-label="Refresh organization queue status"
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
            Supabase is not configured yet. Set <code className="font-mono">.env.local</code> to load diagnostic centre details.
          </div>
        ) : loadError ? (
          <div
            role="alert"
            className="rounded-2xl border border-red-200 bg-white p-6 text-center shadow-2xs"
          >
            <p className="text-sm font-semibold text-red-700">
              Could not load diagnostic centre details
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
                href="/explore"
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Back to Explore
              </Link>
            </div>
          </div>
        ) : organization ? (
          <>
            {/* Organization Overview Card (Figma Page 10) */}
            <section
              aria-label="Organization overview"
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-start gap-3.5">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#EAF0FF] text-[#1452DF]">
                    <Building2 className="h-6 w-6" aria-hidden="true" />
                  </div>

                  <div className="min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-[#EAF0FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#1452DF]">
                        {CATEGORY_LABEL[organization.category]}
                      </span>
                      {organization.isDemo ? (
                        <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-amber-800">
                          DEMO DATA
                        </span>
                      ) : null}
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-medium text-slate-600">
                        {organization.orgCode}
                      </span>
                    </div>

                    <h1
                      className={`font-bold tracking-tight text-slate-900 ${
                        largeText ? 'text-2xl sm:text-3xl' : 'text-xl sm:text-2xl'
                      }`}
                    >
                      {organization.name}
                    </h1>

                    <div className={`space-y-1.5 text-slate-600 ${largeText ? 'text-sm' : 'text-xs sm:text-sm'}`}>
                      <p className="flex items-start gap-2">
                        <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                        <span>
                          {organization.address} ({organization.area}, {organization.city})
                        </span>
                      </p>
                      <p className="flex items-center gap-2">
                        <Clock className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                        <span>
                          Today&apos;s hours:{' '}
                          <strong className="font-semibold text-slate-800">
                            {organization.openingHoursLabel ?? 'Hours unavailable'}
                          </strong>
                          {organization.openingTimezone
                            ? ` (${organization.openingTimezone})`
                            : ''}
                        </span>
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-col sm:items-end">
                  <span
                    className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ring-1 ${
                      STATUS_BADGE_CLASS[organization.statusTone]
                    }`}
                  >
                    {organization.statusLabel}
                  </span>
                  {lastSyncedLabel ? (
                    <span className="text-[11px] text-slate-500">
                      Updated {lastSyncedLabel} (Dhaka)
                    </span>
                  ) : null}
                </div>
              </div>
            </section>

            {/* Live Queue & Counter Status (Figma Page 10) */}
            <section aria-label="Live queue and counter status" className="space-y-2.5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
                  <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                    <Users className="h-4 w-4 text-[#1452DF]" aria-hidden="true" />
                    <span>In queue</span>
                  </div>
                  <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
                    {organization.totalWaitingCount}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {organization.totalHeldCount > 0
                      ? `${organization.totalHeldCount} on hold · ${organization.statusLabel}`
                      : `Walk-in patients waiting · ${organization.statusLabel}`}
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
                  <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                    <Clock className="h-4 w-4 text-[#1452DF]" aria-hidden="true" />
                    <span>Est. wait</span>
                  </div>
                  <p className="mt-2 text-2xl font-bold tracking-tight text-[#1452DF]">
                    {organization.hasCalculableWait &&
                    organization.bestEstimatedWaitMinutes !== null
                      ? organization.bestEstimatedWaitMinutes === 0
                        ? '0 min'
                        : `${organization.bestEstimatedWaitMinutes} min`
                      : 'Unavailable'}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {organization.hasCalculableWait
                      ? 'Fastest active walk-in · not guaranteed'
                      : 'Requires open session & online counter'}
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
                  <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                    <MonitorCheck className="h-4 w-4 text-[#1452DF]" aria-hidden="true" />
                    <span>Counter availability</span>
                  </div>
                  <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
                    {organization.totalOnlineCounters}/{organization.totalCountersCount}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Online now
                    {organization.totalStandbyCounters > 0
                      ? ` · ${organization.totalStandbyCounters} standby`
                      : ''}
                    {organization.totalOfflineCounters > 0
                      ? ` · ${organization.totalOfflineCounters} offline`
                      : ''}
                  </p>
                </div>
              </div>

              <p className="flex items-center gap-1.5 px-1 text-[11px] text-slate-500">
                <Info className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                <span>
                  Wait formula: ceil((people waiting × avg. service minutes) ÷ online counters) using today&apos;s live session data.
                </span>
              </p>
            </section>

            {/* Available Services (Figma Page 10) */}
            <section aria-label="Available services" className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-slate-900 sm:text-lg">
                  Available services
                </h2>
                <span className="text-xs font-medium text-slate-500">
                  {organization.services.length}{' '}
                  {organization.services.length === 1 ? 'service' : 'services'}
                </span>
              </div>

              {organization.services.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-2xs">
                  <p className="text-sm font-semibold text-slate-900">
                    No active diagnostic services listed
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Services for this centre will appear here once enabled.
                  </p>
                </div>
              ) : (
                <ul className="space-y-3">
                  {organization.services.map((service) => (
                    <OrganizationServiceCard
                      key={service.id}
                      service={service}
                      largeText={largeText}
                    />
                  ))}
                </ul>
              )}
            </section>

            {/* Book Token CTA Card (Figma Page 10 -> Page 11 Choose a Service) */}
            <section
              aria-label="Walk-in token booking"
              className="rounded-2xl border border-[#1452DF]/20 bg-white p-5 shadow-sm"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <h2 className="text-sm font-bold text-slate-900 sm:text-base">
                    Ready to join a walk-in queue?
                  </h2>
                  <p className={`text-slate-600 ${largeText ? 'text-sm' : 'text-xs'}`}>
                    Choose a walk-in diagnostic service at this centre to prepare your queue token.
                  </p>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2.5">
                  <Link
                    href="/explore"
                    className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                  >
                    Compare centres
                  </Link>
                  {organization.services.length > 0 ? (
                    <Link
                      href={`/organizations/${organization.slug}/services`}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#1452DF] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#0E3FB3] focus:outline-none focus:ring-2 focus:ring-[#1452DF]/30 sm:text-sm"
                    >
                      <Ticket className="h-4 w-4" aria-hidden="true" />
                      <span>Book Token</span>
                    </Link>
                  ) : (
                    <button
                      type="button"
                      disabled
                      aria-disabled="true"
                      className="inline-flex cursor-not-allowed items-center gap-1.5 rounded-xl bg-slate-200 px-5 py-2.5 text-xs font-semibold text-slate-500 sm:text-sm"
                    >
                      <Ticket className="h-4 w-4" aria-hidden="true" />
                      <span>No services available</span>
                    </button>
                  )}
                </div>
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
            className="flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium text-slate-600 hover:text-[#1452DF]"
          >
            <Home className="h-4 w-4" aria-hidden="true" />
            <span>Home</span>
          </Link>
          <Link
            href="/explore"
            className="flex flex-col items-center gap-1 py-2.5 text-[11px] font-semibold text-[#1452DF]"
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
