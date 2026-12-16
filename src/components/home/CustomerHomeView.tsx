'use client';

import { useEffect, useMemo, useRef, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Bell,
  Compass,
  Home,
  LayoutGrid,
  RefreshCw,
  Search,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import { QSyncLogo } from '@/components/auth/QSyncLogo';
import { ActiveTokenCard } from '@/components/home/ActiveTokenCard';
import { AlertsPanel } from '@/components/home/AlertsPanel';
import { OrganizationCard } from '@/components/home/OrganizationCard';
import type { CustomerHomeData, HomeNotificationItem } from '@/lib/home/data';
import { SERVICE_TYPE_META } from '@/lib/home/service-meta';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import type { ServiceType } from '@/types/database';

interface CustomerHomeViewProps {
  data: CustomerHomeData;
}

function getInitials(nameOrEmail: string): string {
  const parts = nameOrEmail.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
  }
  return nameOrEmail.slice(0, 2).toUpperCase();
}

function getCategoryGridClass(totalCards: number): string {
  if (totalCards === 5) return 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5';
  if (totalCards === 3) return 'grid-cols-2 sm:grid-cols-3';
  return 'grid-cols-2 sm:grid-cols-4';
}

export function CustomerHomeView({ data }: CustomerHomeViewProps) {
  const router = useRouter();
  const [isRefreshing, startRefreshTransition] = useTransition();
  const { auth, organizations, activeToken, notifications, loadError } = data;
  const {
    isConfigured,
    isSignedIn,
    userId,
    displayName,
    largeTextMode: largeText,
    lowDataMode,
    hasOrgAccess,
  } = auth;

  const [locallyReadIds, setLocallyReadIds] = useState<Record<string, boolean>>({});
  const [alertsUpdating, setAlertsUpdating] = useState(false);
  const [alertsError, setAlertsError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedServiceType, setSelectedServiceType] = useState<ServiceType | null>(null);
  const [selectedServiceName, setSelectedServiceName] = useState<string | null>(null);
  const [walkInOnly, setWalkInOnly] = useState(false);
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [expandedOrgIds, setExpandedOrgIds] = useState<Record<string, boolean>>({});

  const centresSectionRef = useRef<HTMLElement>(null);

  const effectiveNotifications = useMemo<HomeNotificationItem[]>(
    () =>
      notifications.map((item) =>
        locallyReadIds[item.id] ? { ...item, isRead: true } : item
      ),
    [notifications, locallyReadIds]
  );

  useEffect(() => {
    if (!isConfigured || lowDataMode) return;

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
      .channel('customer-home-live')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'queue_sessions' },
        scheduleRefresh
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'counters' },
        scheduleRefresh
      );

    if (userId) {
      channel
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
            table: 'notifications',
            filter: `user_id=eq.${userId}`,
          },
          scheduleRefresh
        );
    }

    channel.subscribe();

    return () => {
      if (refreshTimer) clearTimeout(refreshTimer);
      void supabase.removeChannel(channel);
    };
  }, [isConfigured, lowDataMode, userId, router]);

  const unreadAlertsCount = effectiveNotifications.filter((n) => !n.isRead).length;

  const availableCategories = useMemo(() => {
    const types = new Set<ServiceType>();
    for (const org of organizations) {
      for (const service of org.services) {
        types.add(service.serviceType);
      }
    }
    return Array.from(types).map((type) => ({
      type,
      ...SERVICE_TYPE_META[type],
    }));
  }, [organizations]);

  const popularServiceNames = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const org of organizations) {
      for (const service of org.services) {
        if (!seen.has(service.name)) {
          seen.add(service.name);
          list.push(service.name);
        }
      }
    }
    return list.slice(0, 6);
  }, [organizations]);

  const filteredOrganizations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return organizations.filter((org) => {
      if (
        selectedServiceType !== null &&
        !org.services.some((s) => s.serviceType === selectedServiceType)
      ) {
        return false;
      }

      if (
        selectedServiceName !== null &&
        !org.services.some(
          (s) => s.name.toLowerCase() === selectedServiceName.toLowerCase()
        )
      ) {
        return false;
      }

      if (walkInOnly && !org.hasCalculableWait) {
        return false;
      }

      if (!q) return true;

      const orgMatch =
        org.name.toLowerCase().includes(q) ||
        org.area.toLowerCase().includes(q) ||
        org.city.toLowerCase().includes(q) ||
        org.orgCode.toLowerCase().includes(q);

      const serviceMatch = org.services.some(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.serviceType.toLowerCase().includes(q)
      );

      return orgMatch || serviceMatch;
    });
  }, [
    organizations,
    searchQuery,
    selectedServiceType,
    selectedServiceName,
    walkInOnly,
  ]);

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    selectedServiceType !== null ||
    selectedServiceName !== null ||
    walkInOnly;

  const allVisibleExpanded =
    filteredOrganizations.length > 0 &&
    filteredOrganizations.every((org) => Boolean(expandedOrgIds[org.id]));

  function resetFilters() {
    setSearchQuery('');
    setSelectedServiceType(null);
    setSelectedServiceName(null);
    setWalkInOnly(false);
  }

  function toggleOrgExpanded(orgId: string) {
    setExpandedOrgIds((prev) => ({
      ...prev,
      [orgId]: !prev[orgId],
    }));
  }

  function toggleExpandAllVisible() {
    setExpandedOrgIds((prev) => {
      const next = { ...prev };
      for (const org of filteredOrganizations) {
        next[org.id] = !allVisibleExpanded;
      }
      return next;
    });
  }

  function handleSelectServiceChip(serviceName: string) {
    const isDeselecting = selectedServiceName === serviceName;
    setSelectedServiceType(null);
    setSelectedServiceName(isDeselecting ? null : serviceName);

    if (!isDeselecting) {
      const matchingUpdates: Record<string, boolean> = {};
      for (const org of organizations) {
        if (org.services.some((s) => s.name.toLowerCase() === serviceName.toLowerCase())) {
          matchingUpdates[org.id] = true;
        }
      }
      setExpandedOrgIds((prev) => ({ ...prev, ...matchingUpdates }));
    }

    centresSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function inspectOrganization(organizationId: string) {
    if (!filteredOrganizations.some((org) => org.id === organizationId)) {
      resetFilters();
    }
    setExpandedOrgIds((prev) => ({ ...prev, [organizationId]: true }));
    requestAnimationFrame(() => {
      const card = document.getElementById(`org-card-${organizationId}`);
      if (card) {
        card.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else {
        centresSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  }

  function jumpToCentres() {
    centresSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function handleManualRefresh() {
    startRefreshTransition(() => {
      router.refresh();
    });
  }

  async function markNotificationIdsRead(targetIds: string[], errorText: string) {
    if (!isConfigured || !userId || targetIds.length === 0) return;

    const previous = locallyReadIds;
    setAlertsError(null);
    setAlertsUpdating(true);
    setLocallyReadIds((prev) => {
      const next = { ...prev };
      for (const id of targetIds) {
        next[id] = true;
      }
      return next;
    });

    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .in('id', targetIds)
      .eq('user_id', userId);

    setAlertsUpdating(false);

    if (error) {
      setLocallyReadIds(previous);
      setAlertsError(errorText);
    }
  }

  async function handleMarkAllRead() {
    const unreadIds = effectiveNotifications.filter((n) => !n.isRead).map((n) => n.id);
    await markNotificationIdsRead(
      unreadIds,
      'Could not update alert status. Please try again.'
    );
  }

  async function handleMarkOneRead(notificationId: string) {
    await markNotificationIdsRead(
      [notificationId],
      'Could not mark alert as read. Please try again.'
    );
  }

  return (
    <div className={`min-h-screen bg-background pb-24 sm:pb-12 ${largeText ? 'text-base' : ''}`}>
      {/* Top Bar */}
      <header className="border-b border-border-subtle bg-surface">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3.5 sm:px-6">
          <QSyncLogo subtitle="Diagnostic Centres MVP" />

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/explore"
              className="hidden items-center gap-1.5 rounded-xl border border-border-subtle bg-surface px-3 py-1.5 text-xs font-semibold text-muted transition hover:bg-surface sm:inline-flex"
            >
              <Compass className="h-3.5 w-3.5 text-[#1452DF]" aria-hidden="true" />
              <span>Explore</span>
            </Link>

            {isSignedIn ? (
              <Link
                href="/bookings"
                className="hidden items-center gap-1.5 rounded-xl border border-border-subtle bg-surface px-3 py-1.5 text-xs font-semibold text-muted transition hover:bg-surface sm:inline-flex"
              >
                <span>My Bookings</span>
              </Link>
            ) : null}

            {hasOrgAccess ? (
              <Link
                href="/admin"
                className="inline-flex items-center gap-1.5 rounded-xl border border-border-subtle bg-surface px-3 py-1.5 text-xs font-semibold text-muted hover:bg-surface"
              >
                <ShieldCheck className="h-3.5 w-3.5 text-[#1452DF]" aria-hidden="true" />
                <span>Admin</span>
              </Link>
            ) : null}

            <button
              type="button"
              onClick={() => setAlertsOpen((prev) => !prev)}
              aria-expanded={alertsOpen}
              className="relative inline-flex items-center gap-1.5 rounded-xl border border-border-subtle bg-surface px-3 py-1.5 text-xs font-semibold text-[#1452DF] shadow-2xs transition hover:bg-surface focus:outline-none focus:ring-2 focus:ring-[#1452DF]/30"
            >
              <Bell className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Alerts</span>
              {unreadAlertsCount > 0 ? (
                <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#1452DF] px-1 text-[10px] font-bold text-white">
                  {unreadAlertsCount}
                </span>
              ) : null}
            </button>

            {!isSignedIn ? (
              <Link
                href="/login"
                className="hidden rounded-xl bg-[#EAF0FF] px-3 py-1.5 text-xs font-semibold text-[#1452DF] transition hover:bg-[#dbe6ff] sm:inline-flex"
              >
                Sign in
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

      <main className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6">
        {/* Greeting Header (Figma Page 8) */}
        <section className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className={`font-medium text-muted ${largeText ? 'text-sm' : 'text-xs'}`}>
              {isSignedIn ? 'Hello, Welcome Back!' : 'Welcome to QSync'}
            </p>
            <h1 className="mt-0.5 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {displayName ?? 'Know the Wait Before You Go'}
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {lowDataMode ? (
              <span className="rounded-full bg-surface/80 px-2.5 py-1 text-[11px] font-semibold text-muted">
                Low-data mode
              </span>
            ) : null}
            <span className="rounded-full bg-amber-100 px-3 py-1 text-[11px] font-semibold text-amber-900">
              Simulated DEMO DATA · Diagnostic Centres
            </span>
          </div>
        </section>

        <AlertsPanel
          isOpen={alertsOpen}
          isSignedIn={isSignedIn}
          notifications={effectiveNotifications}
          isUpdating={alertsUpdating}
          errorMessage={alertsError}
          largeText={largeText}
          onMarkAllRead={handleMarkAllRead}
          onMarkOneRead={handleMarkOneRead}
          onClose={() => setAlertsOpen(false)}
        />

        {!isConfigured ? (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            Supabase is not configured yet. Set <code className="font-mono">.env.local</code> to load diagnostic centres.
          </div>
        ) : null}

        {loadError ? (
          <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {loadError}
          </div>
        ) : null}

        {/* Search Input (Figma Page 8) */}
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Find diagnostic centres, areas, or services"
            aria-label="Find diagnostic centres, areas, or services"
            className={`w-full rounded-2xl border border-border-subtle bg-surface py-3.5 pl-11 pr-10 text-foreground shadow-2xs placeholder:text-muted focus:border-[#1452DF] focus:outline-none focus:ring-2 focus:ring-[#1452DF]/20 ${
              largeText ? 'text-base' : 'text-sm'
            }`}
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-muted hover:bg-surface hover:text-muted"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        {/* Active Token / Queue Status Hero Card (Figma Page 8) */}
        <ActiveTokenCard
          activeToken={activeToken}
          isSignedIn={isSignedIn}
          largeText={largeText}
          onJumpToCentres={jumpToCentres}
          onInspectOrganization={inspectOrganization}
        />

        {/* Diagnostic Service Categories (Figma Page 8 icon grid) */}
        {availableCategories.length > 0 ? (
          <section aria-label="Diagnostic service categories" className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-foreground sm:text-lg">
                Diagnostic Services
              </h2>
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs font-semibold text-[#1452DF] hover:underline focus:outline-none"
              >
                View all
              </button>
            </div>

            <div className={`grid gap-3 ${getCategoryGridClass(availableCategories.length + 1)}`}>
              <button
                type="button"
                onClick={() => {
                  setSelectedServiceType(null);
                  setSelectedServiceName(null);
                }}
                aria-pressed={selectedServiceType === null && selectedServiceName === null}
                className={`flex flex-col items-center justify-center gap-2 rounded-2xl border p-4 text-center shadow-2xs transition focus:outline-none focus:ring-2 focus:ring-[#1452DF]/30 ${
                  selectedServiceType === null && selectedServiceName === null
                    ? 'border-[#1452DF] bg-[#EAF0FF]/60 text-[#1452DF]'
                    : 'border-border-subtle bg-surface text-muted hover:border-slate-300'
                }`}
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EAF0FF] text-[#1452DF]">
                  <LayoutGrid className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className={`font-semibold ${largeText ? 'text-sm' : 'text-xs'}`}>
                  All Centres
                </span>
              </button>

              {availableCategories.map(({ type, label, Icon }) => {
                const isSelected = selectedServiceType === type;
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => {
                      setSelectedServiceName(null);
                      setSelectedServiceType((prev) => (prev === type ? null : type));
                    }}
                    aria-pressed={isSelected}
                    className={`flex flex-col items-center justify-center gap-2 rounded-2xl border p-4 text-center shadow-2xs transition focus:outline-none focus:ring-2 focus:ring-[#1452DF]/30 ${
                      isSelected
                        ? 'border-[#1452DF] bg-[#EAF0FF]/60 text-[#1452DF]'
                        : 'border-border-subtle bg-surface text-muted hover:border-slate-300'
                    }`}
                  >
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EAF0FF] text-[#1452DF]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className={`font-semibold ${largeText ? 'text-sm' : 'text-xs'}`}>
                      {label}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        ) : null}

        {/* Nearby Diagnostic Centres (Figma Page 8) */}
        <section ref={centresSectionRef} aria-label="Diagnostic centres" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-foreground sm:text-lg">
                Nearby diagnostic centres
              </h2>
              <p className={`text-muted ${largeText ? 'text-sm' : 'text-xs'}`}>
                {loadError
                  ? 'Live centre directory could not be loaded'
                  : `Showing ${filteredOrganizations.length} of ${organizations.length} centres`}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {isConfigured ? (
                <button
                  type="button"
                  onClick={handleManualRefresh}
                  disabled={isRefreshing}
                  aria-label="Refresh live queue wait times"
                  className="inline-flex items-center gap-1 rounded-xl border border-border-subtle bg-surface px-2.5 py-1.5 text-xs font-semibold text-muted transition hover:bg-surface disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-[#1452DF]/30"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin text-[#1452DF]' : ''}`}
                    aria-hidden="true"
                  />
                  <span>{isRefreshing ? 'Refreshing' : 'Refresh'}</span>
                </button>
              ) : null}

              <button
                type="button"
                onClick={() => setWalkInOnly((prev) => !prev)}
                aria-pressed={walkInOnly}
                className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition focus:outline-none focus:ring-2 focus:ring-[#1452DF]/30 ${
                  walkInOnly
                    ? 'border-[#1452DF] bg-[#EAF0FF] text-[#1452DF]'
                    : 'border-border-subtle bg-surface text-muted hover:bg-surface'
                }`}
              >
                Walk-in open
              </button>

              {hasActiveFilters ? (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-xs font-semibold text-[#1452DF] hover:underline"
                >
                  See all ({organizations.length})
                </button>
              ) : filteredOrganizations.length > 0 ? (
                <button
                  type="button"
                  onClick={toggleExpandAllVisible}
                  className="text-xs font-semibold text-[#1452DF] hover:underline"
                >
                  {allVisibleExpanded ? 'Collapse all' : 'Expand all'}
                </button>
              ) : null}

              <Link
                href="/explore"
                className="text-xs font-semibold text-[#1452DF] hover:underline"
              >
                Explore directory
              </Link>
            </div>
          </div>

          {loadError ? (
            <div className="rounded-2xl border border-red-200 bg-surface p-6 text-center shadow-2xs">
              <p className="text-sm font-semibold text-red-700">
                Could not load diagnostic centres
              </p>
              <p className="mt-1 text-xs text-muted">{loadError}</p>
              {isConfigured ? (
                <button
                  type="button"
                  onClick={handleManualRefresh}
                  disabled={isRefreshing}
                  className="mt-4 rounded-xl bg-[#1452DF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0E3FB3] disabled:opacity-50"
                >
                  {isRefreshing ? 'Retrying...' : 'Try again'}
                </button>
              ) : null}
            </div>
          ) : organizations.length === 0 ? (
            <div className="rounded-2xl border border-border-subtle bg-surface p-6 text-center shadow-2xs">
              <p className="text-sm font-semibold text-foreground">
                No diagnostic centres available right now
              </p>
              <p className="mt-1 text-xs text-muted">
                Active diagnostic centres will appear here once published.
              </p>
            </div>
          ) : filteredOrganizations.length === 0 ? (
            <div className="rounded-2xl border border-border-subtle bg-surface p-6 text-center shadow-2xs">
              <p className="text-sm font-semibold text-foreground">
                No diagnostic centres match your filters
              </p>
              <p className="mt-1 text-xs text-muted">
                Try clearing your search or selecting another diagnostic service.
              </p>
              {hasActiveFilters ? (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-4 rounded-xl bg-[#1452DF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0E3FB3]"
                >
                  Clear filters
                </button>
              ) : null}
            </div>
          ) : (
            <div className="space-y-3">
              {filteredOrganizations.map((org) => (
                <OrganizationCard
                  key={org.id}
                  organization={org}
                  isExpanded={Boolean(expandedOrgIds[org.id])}
                  onToggleExpand={() => toggleOrgExpanded(org.id)}
                  highlightedServiceName={selectedServiceName}
                  largeText={largeText}
                />
              ))}
            </div>
          )}
        </section>

        {/* Popular Services Chips (Figma Page 8) */}
        {popularServiceNames.length > 0 ? (
          <section aria-label="Popular services" className="space-y-3">
            <h2 className="text-base font-bold text-foreground sm:text-lg">
              Popular services
            </h2>
            <div className="flex flex-wrap gap-2">
              {popularServiceNames.map((serviceName) => {
                const isSelected = selectedServiceName === serviceName;
                return (
                  <button
                    key={serviceName}
                    type="button"
                    onClick={() => handleSelectServiceChip(serviceName)}
                    aria-pressed={isSelected}
                    className={`rounded-full px-3.5 py-2 font-semibold transition focus:outline-none focus:ring-2 focus:ring-[#1452DF]/30 ${
                      largeText ? 'text-sm' : 'text-xs'
                    } ${
                      isSelected
                        ? 'bg-[#1452DF] text-white'
                        : 'bg-[#EAF0FF] text-[#1452DF] hover:bg-[#dbe6ff]'
                    }`}
                  >
                    {serviceName}
                  </button>
                );
              })}
            </div>
          </section>
        ) : null}
      </main>

      {/* Mobile Bottom Navigation (functional routes/actions only) */}
      <nav
        aria-label="Primary navigation"
        className="fixed inset-x-0 bottom-0 z-20 border-t border-border-subtle bg-surface/95 backdrop-blur sm:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-3">
          <Link
            href="/"
            aria-current="page"
            className="flex flex-col items-center gap-1 py-2.5 text-[11px] font-semibold text-[#1452DF]"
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
