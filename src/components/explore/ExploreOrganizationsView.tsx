'use client';

import { useEffect, useMemo, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Compass,
  Home,
  MapPin,
  Navigation,
  RefreshCw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  User,
  X,
} from 'lucide-react';
import { OrganizationCard } from '@/components/home/OrganizationCard';
import type { ExploreOrganizationsData, HomeOrganizationItem } from '@/lib/home/data';
import { calculateDistanceKm, SERVICE_TYPE_META } from '@/lib/home/service-meta';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import type { ServiceType } from '@/types/database';

interface ExploreOrganizationsViewProps {
  data: ExploreOrganizationsData;
}

type SortOption = 'shortest_wait' | 'name_asc' | 'most_counters' | 'nearest';

function getInitials(nameOrEmail: string): string {
  const parts = nameOrEmail.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
  }
  return nameOrEmail.slice(0, 2).toUpperCase();
}

export function ExploreOrganizationsView({ data }: ExploreOrganizationsViewProps) {
  const router = useRouter();
  const [isRefreshing, startRefreshTransition] = useTransition();
  const { auth, organizations, loadError } = data;
  const {
    isConfigured,
    isSignedIn,
    displayName,
    largeTextMode: largeText,
    lowDataMode,
    hasOrgAccess,
  } = auth;

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedServiceType, setSelectedServiceType] = useState<ServiceType | null>(null);
  const [selectedArea, setSelectedArea] = useState<string | null>(null);
  const [walkInOnly, setWalkInOnly] = useState(false);
  const [within5Km, setWithin5Km] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('shortest_wait');
  const [expandedOrgIds, setExpandedOrgIds] = useState<Record<string, boolean>>({});

  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locationBusy, setLocationBusy] = useState(false);
  const [locationNotice, setLocationNotice] = useState<string | null>(null);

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
      .channel('explore-directory-live')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'queue_sessions' },
        scheduleRefresh
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'counters' },
        scheduleRefresh
      )
      .subscribe();

    return () => {
      if (refreshTimer) clearTimeout(refreshTimer);
      void supabase.removeChannel(channel);
    };
  }, [isConfigured, lowDataMode, router]);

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

  const availableAreas = useMemo(() => {
    const areas = new Set<string>();
    for (const org of organizations) {
      if (org.area.trim()) {
        areas.add(org.area.trim());
      }
    }
    return Array.from(areas).sort((a, b) => a.localeCompare(b));
  }, [organizations]);

  const organizationsWithDistance = useMemo(() => {
    return organizations.map((org) => ({
      org,
      distanceKm: userCoords
        ? calculateDistanceKm(userCoords.lat, userCoords.lng, org.latitude, org.longitude)
        : null,
    }));
  }, [organizations, userCoords]);

  const filteredAndSorted = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const filtered = organizationsWithDistance.filter(({ org, distanceKm }) => {
      if (
        selectedServiceType !== null &&
        !org.services.some((s) => s.serviceType === selectedServiceType)
      ) {
        return false;
      }

      if (selectedArea !== null && org.area !== selectedArea) {
        return false;
      }

      if (walkInOnly && !org.hasCalculableWait) {
        return false;
      }

      if (within5Km && userCoords) {
        if (distanceKm === null || distanceKm > 5) {
          return false;
        }
      }

      if (!q) return true;

      const orgMatch =
        org.name.toLowerCase().includes(q) ||
        org.area.toLowerCase().includes(q) ||
        org.city.toLowerCase().includes(q) ||
        org.address.toLowerCase().includes(q) ||
        org.orgCode.toLowerCase().includes(q);

      const serviceMatch = org.services.some(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.description.toLowerCase().includes(q) ||
          s.serviceType.toLowerCase().includes(q)
      );

      return orgMatch || serviceMatch;
    });

    const sorted = [...filtered].sort((a, b) => {
      if (sortBy === 'name_asc') {
        return a.org.name.localeCompare(b.org.name);
      }

      if (sortBy === 'most_counters') {
        if (b.org.totalOnlineCounters !== a.org.totalOnlineCounters) {
          return b.org.totalOnlineCounters - a.org.totalOnlineCounters;
        }
        return compareByWaitThenName(a.org, b.org);
      }

      if (sortBy === 'nearest' && userCoords) {
        const distA = a.distanceKm ?? Number.POSITIVE_INFINITY;
        const distB = b.distanceKm ?? Number.POSITIVE_INFINITY;
        if (distA !== distB) return distA - distB;
        return compareByWaitThenName(a.org, b.org);
      }

      return compareByWaitThenName(a.org, b.org);
    });

    return sorted;
  }, [
    organizationsWithDistance,
    searchQuery,
    selectedServiceType,
    selectedArea,
    walkInOnly,
    within5Km,
    userCoords,
    sortBy,
  ]);

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    selectedServiceType !== null ||
    selectedArea !== null ||
    walkInOnly ||
    within5Km;

  const allVisibleExpanded =
    filteredAndSorted.length > 0 &&
    filteredAndSorted.every(({ org }) => Boolean(expandedOrgIds[org.id]));

  function resetAllFilters() {
    setSearchQuery('');
    setSelectedServiceType(null);
    setSelectedArea(null);
    setWalkInOnly(false);
    setWithin5Km(false);
    setLocationNotice(null);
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
      for (const { org } of filteredAndSorted) {
        next[org.id] = !allVisibleExpanded;
      }
      return next;
    });
  }

  function handleToggleWithin5Km() {
    if (within5Km) {
      setWithin5Km(false);
      setLocationNotice(null);
      if (sortBy === 'nearest') {
        setSortBy('shortest_wait');
      }
      return;
    }

    if (userCoords) {
      setWithin5Km(true);
      setLocationNotice(null);
      return;
    }

    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setLocationNotice('Browser location is unavailable here. Use the area filter instead.');
      return;
    }

    setLocationBusy(true);
    setLocationNotice(null);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setUserCoords({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
        setWithin5Km(true);
        setSortBy('nearest');
        setLocationBusy(false);
      },
      () => {
        setLocationBusy(false);
        setWithin5Km(false);
        setLocationNotice(
          'Location permission was not granted. Use the area filter to narrow by neighbourhood.'
        );
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 }
    );
  }

  function handleManualRefresh() {
    startRefreshTransition(() => {
      router.refresh();
    });
  }

  return (
    <div className={`min-h-screen bg-[#F6F8FC] pb-24 sm:pb-12 ${largeText ? 'text-base' : ''}`}>
      {/* Header matching Figma Page 9 */}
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
              <h1 className="truncate text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
                Find an organization
              </h1>
              <p className={`truncate text-slate-500 ${largeText ? 'text-sm' : 'text-xs'}`}>
                The right service, closer to you.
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

            {hasOrgAccess ? (
              <Link
                href="/admin"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <ShieldCheck className="h-3.5 w-3.5 text-[#1452DF]" aria-hidden="true" />
                <span>Admin</span>
              </Link>
            ) : null}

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

      <main className="mx-auto max-w-4xl space-y-5 px-4 py-6 sm:px-6">
        {/* Demo transparency banner */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="rounded-full bg-amber-100 px-3 py-1 text-[11px] font-semibold text-amber-900">
            Simulated DEMO DATA · Dhaka Diagnostic Centres
          </span>
          {lowDataMode ? (
            <span className="rounded-full bg-slate-200/80 px-2.5 py-1 text-[11px] font-semibold text-slate-700">
              Low-data mode
            </span>
          ) : null}
        </div>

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

        {/* Search Input (Figma Page 9) */}
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search organizations, areas, or services"
            aria-label="Search organizations"
            className={`w-full rounded-2xl border border-slate-200 bg-white py-3.5 pl-11 pr-10 text-slate-900 shadow-2xs placeholder:text-slate-400 focus:border-[#1452DF] focus:outline-none focus:ring-2 focus:ring-[#1452DF]/20 ${
              largeText ? 'text-base' : 'text-sm'
            }`}
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        {/* Service Category Pills (Figma Page 9) */}
        {availableCategories.length > 0 ? (
          <section aria-label="Service category filters" className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedServiceType(null)}
              aria-pressed={selectedServiceType === null}
              className={`rounded-xl border px-3.5 py-2 font-semibold transition focus:outline-none focus:ring-2 focus:ring-[#1452DF]/30 ${
                largeText ? 'text-sm' : 'text-xs'
              } ${
                selectedServiceType === null
                  ? 'border-[#1452DF] bg-[#1452DF] text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              All services
            </button>

            {availableCategories.map(({ type, label, Icon }) => {
              const isSelected = selectedServiceType === type;
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() =>
                    setSelectedServiceType((prev) => (prev === type ? null : type))
                  }
                  aria-pressed={isSelected}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 font-semibold transition focus:outline-none focus:ring-2 focus:ring-[#1452DF]/30 ${
                    largeText ? 'text-sm' : 'text-xs'
                  } ${
                    isSelected
                      ? 'border-[#1452DF] bg-[#1452DF] text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{label}</span>
                </button>
              );
            })}
          </section>
        ) : null}

        {/* Area, Distance, Walk-in & Sort Controls */}
        <section
          aria-label="Filter and sort controls"
          className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex flex-wrap items-center gap-2">
            {availableAreas.length > 0 ? (
              <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5">
                <MapPin className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                <select
                  aria-label="Filter by Dhaka area"
                  value={selectedArea ?? ''}
                  onChange={(e) => setSelectedArea(e.target.value || null)}
                  className="bg-transparent text-xs font-semibold text-slate-700 focus:outline-none"
                >
                  <option value="">All Dhaka areas</option>
                  {availableAreas.map((area) => (
                    <option key={area} value={area}>
                      {area}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}

            <button
              type="button"
              onClick={() => setWalkInOnly((prev) => !prev)}
              aria-pressed={walkInOnly}
              className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition focus:outline-none focus:ring-2 focus:ring-[#1452DF]/30 ${
                walkInOnly
                  ? 'border-[#1452DF] bg-[#EAF0FF] text-[#1452DF]'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              Walk-in open
            </button>

            <button
              type="button"
              onClick={handleToggleWithin5Km}
              disabled={locationBusy}
              aria-pressed={within5Km}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-[#1452DF]/30 ${
                within5Km
                  ? 'border-[#1452DF] bg-[#EAF0FF] text-[#1452DF]'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{locationBusy ? 'Locating...' : 'Within 5 km'}</span>
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 sm:justify-end">
            <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5">
              <SlidersHorizontal className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
              <select
                aria-label="Sort diagnostic centres"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="bg-transparent text-xs font-semibold text-slate-700 focus:outline-none"
              >
                <option value="shortest_wait">Sort: Shortest wait</option>
                <option value="most_counters">Sort: Most active counters</option>
                <option value="name_asc">Sort: Name (A–Z)</option>
                {userCoords ? <option value="nearest">Sort: Nearest first</option> : null}
              </select>
            </div>

            {isConfigured ? (
              <button
                type="button"
                onClick={handleManualRefresh}
                disabled={isRefreshing}
                aria-label="Refresh live queue wait times"
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-[#1452DF]/30"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin text-[#1452DF]' : ''}`}
                  aria-hidden="true"
                />
                <span>{isRefreshing ? 'Syncing' : 'Refresh'}</span>
              </button>
            ) : null}
          </div>
        </section>

        {locationNotice ? (
          <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs text-amber-900">
            {locationNotice}
          </p>
        ) : null}

        {/* Organizations Near You List (Figma Page 9 & Page 37) */}
        <section aria-label="Organizations near you" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900 sm:text-lg">
                Organizations near you
              </h2>
              <p className={`text-slate-500 ${largeText ? 'text-sm' : 'text-xs'}`}>
                {loadError
                  ? 'Live organization directory could not be loaded'
                  : `Dhaka · ${selectedArea ?? 'All areas'}${
                      within5Km && userCoords ? ' · Within 5 km' : ''
                    } · Showing ${filteredAndSorted.length} of ${organizations.length} centres`}
              </p>
            </div>

            <div className="flex items-center gap-3">
              {hasActiveFilters ? (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="text-xs font-semibold text-[#1452DF] hover:underline"
                >
                  Clear filters
                </button>
              ) : null}

              {filteredAndSorted.length > 0 ? (
                <button
                  type="button"
                  onClick={toggleExpandAllVisible}
                  className="text-xs font-semibold text-[#1452DF] hover:underline"
                >
                  {allVisibleExpanded ? 'Collapse all' : 'Expand all'}
                </button>
              ) : null}
            </div>
          </div>

          {loadError ? (
            <div className="rounded-2xl border border-red-200 bg-white p-6 text-center shadow-2xs">
              <p className="text-sm font-semibold text-red-700">
                Could not load diagnostic centres
              </p>
              <p className="mt-1 text-xs text-slate-600">{loadError}</p>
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
            <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-2xs">
              <p className="text-sm font-semibold text-slate-900">
                No diagnostic centres available right now
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Active diagnostic centres will appear here once published.
              </p>
            </div>
          ) : filteredAndSorted.length === 0 ? (
            /* Empty Search State matching Figma Page 37 */
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs sm:p-8">
              <h3 className="text-base font-bold text-slate-900">
                No organizations found
              </h3>
              <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                No matches{within5Km && userCoords ? ' within 5 km' : ''}
                {selectedArea ? ` in ${selectedArea}` : ' in Dhaka'}
              </p>

              <div className="mt-4 rounded-xl bg-slate-50 p-4">
                <p className="text-sm font-semibold text-slate-900">
                  Try a nearby area or a broader service category.
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  Check the spelling or remove the area, walk-in, or distance filter.
                </p>
              </div>

              <button
                type="button"
                onClick={resetAllFilters}
                className="mt-5 w-full rounded-xl bg-[#1452DF] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0E3FB3] sm:w-auto sm:px-6"
              >
                Clear search
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredAndSorted.map(({ org, distanceKm }) => (
                <OrganizationCard
                  key={org.id}
                  organization={org}
                  isExpanded={Boolean(expandedOrgIds[org.id])}
                  onToggleExpand={() => toggleOrgExpanded(org.id)}
                  highlightedServiceName={null}
                  highlightedServiceType={selectedServiceType}
                  distanceKm={distanceKm}
                  largeText={largeText}
                />
              ))}
            </div>
          )}
        </section>
      </main>

      {/* Mobile Bottom Navigation (functional routes only) */}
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
            aria-current="page"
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

function compareByWaitThenName(a: HomeOrganizationItem, b: HomeOrganizationItem): number {
  const waitA = a.bestEstimatedWaitMinutes ?? Number.POSITIVE_INFINITY;
  const waitB = b.bestEstimatedWaitMinutes ?? Number.POSITIVE_INFINITY;
  if (waitA !== waitB) return waitA - waitB;
  return a.name.localeCompare(b.name);
}
