'use client';

import { useEffect, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Clock,
  Compass,
  Home,
  Info,
  MapPin,
  RefreshCw,
  ShieldCheck,
  User,
} from 'lucide-react';
import { SelectableServiceCard } from '@/components/organizations/SelectableServiceCard';
import type { OrganizationDetailsData } from '@/lib/home/data';
import {
  BOOKING_SELECTION_STORAGE_KEY,
  type BookingSelectionDraft,
  validateOrganizationServiceSelection,
} from '@/lib/organizations/service-selection';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';

interface ChooseServiceViewProps {
  data: OrganizationDetailsData;
  initialServiceId: string | null;
  initialValidationError: string | null;
}

function getInitials(nameOrEmail: string): string {
  const parts = nameOrEmail.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
  }
  return nameOrEmail.slice(0, 2).toUpperCase();
}

export function ChooseServiceView({
  data,
  initialServiceId,
  initialValidationError,
}: ChooseServiceViewProps) {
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

  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(initialServiceId);
  const [validationError, setValidationError] = useState<string | null>(initialValidationError);

  const organizationId = organization?.id ?? null;
  const backHref = organization ? `/organizations/${organization.slug}` : '/explore';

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
      .channel(`choose-service-${organizationId}`)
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

  function handleSelectService(serviceId: string) {
    if (!organization) return;

    const result = validateOrganizationServiceSelection(organization, serviceId);
    if (!result.ok) {
      setValidationError(result.reason);
      return;
    }

    setSelectedServiceId(result.service.id);
    setValidationError(null);

    if (typeof window !== 'undefined') {
      const nextUrl = new URL(window.location.href);
      nextUrl.searchParams.set('serviceId', result.service.id);
      window.history.replaceState(null, '', nextUrl.toString());
    }
  }

  function handleContinue() {
    if (!organization) return;

    const result = validateOrganizationServiceSelection(organization, selectedServiceId);
    if (!result.ok) {
      setValidationError(result.reason);
      return;
    }

    const draft: BookingSelectionDraft = {
      organizationId: organization.id,
      organizationSlug: organization.slug,
      organizationName: organization.name,
      serviceId: result.service.id,
      serviceName: result.service.name,
      tokenPrefix: result.service.tokenPrefix,
      savedAt: new Date().toISOString(),
    };

    try {
      window.sessionStorage.setItem(BOOKING_SELECTION_STORAGE_KEY, JSON.stringify(draft));
    } catch {
      // Ignore storage quota / privacy mode errors; URL ?serviceId= still preserves selection.
    }

    setValidationError(null);
    router.push(`/organizations/${organization.slug}/book?serviceId=${encodeURIComponent(result.service.id)}`);
  }

  const currentValidation =
    organization && selectedServiceId
      ? validateOrganizationServiceSelection(organization, selectedServiceId)
      : null;

  const selectableCount = organization
    ? organization.services.filter(
        (service) => validateOrganizationServiceSelection(organization, service.id).ok
      ).length
    : 0;

  return (
    <div className={`min-h-screen bg-[#F6F8FC] pb-24 sm:pb-12 ${largeText ? 'text-base' : ''}`}>
      {/* Header matching Figma Page 11 */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href={backHref}
              aria-label="Back to organization details"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-[#1452DF]/30"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </Link>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="truncate text-base font-bold tracking-tight text-slate-900 sm:text-lg">
                  Choose a service
                </h1>
                <span className="shrink-0 rounded-full bg-[#EAF0FF] px-2 py-0.5 text-[11px] font-semibold text-[#1452DF]">
                  1 of 2
                </span>
              </div>
              <p className={`truncate text-slate-500 ${largeText ? 'text-sm' : 'text-xs'}`}>
                {organization ? organization.name : 'Walk-in diagnostic queue selection'}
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
              aria-label="Refresh service availability"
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
            Supabase is not configured yet. Set <code className="font-mono">.env.local</code> to load diagnostic services.
          </div>
        ) : loadError ? (
          <div
            role="alert"
            className="rounded-2xl border border-red-200 bg-white p-6 text-center shadow-2xs"
          >
            <p className="text-sm font-semibold text-red-700">
              Could not load services for this diagnostic centre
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
                href={backHref}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Back to centre
              </Link>
            </div>
          </div>
        ) : organization ? (
          <>
            {/* Organization Summary (Figma Page 11) */}
            <section
              aria-label="Selected organization summary"
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs sm:p-5"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF0FF] text-[#1452DF]">
                    <Building2 className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-sm font-bold text-slate-900 sm:text-base">
                        {organization.name}
                      </h2>
                      {organization.isDemo ? (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-800">
                          DEMO DATA
                        </span>
                      ) : null}
                      <span className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-600">
                        {organization.orgCode}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                        <span>
                          {organization.address} ({organization.area}, {organization.city})
                        </span>
                      </span>
                      {organization.openingHoursLabel ? (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                          <span>Today: {organization.openingHoursLabel}</span>
                        </span>
                      ) : null}
                    </div>
                  </div>
                </div>

                <Link
                  href={backHref}
                  className="shrink-0 self-start rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 sm:self-center"
                >
                  View centre details
                </Link>
              </div>
            </section>

            {validationError ? (
              <div
                role="alert"
                className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900 sm:text-sm"
              >
                {validationError}
              </div>
            ) : null}

            {/* Selectable Services List (Figma Page 11) */}
            <section aria-label="Select a diagnostic service" className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-slate-900 sm:text-lg">
                    Select a diagnostic service
                  </h2>
                  <p className={`text-slate-500 ${largeText ? 'text-sm' : 'text-xs'}`}>
                    Choose one active walk-in service for today&apos;s queue.
                  </p>
                </div>
                <span className="text-xs font-medium text-slate-500">
                  {selectableCount} walk-in{' '}
                  {selectableCount === 1 ? 'service' : 'services'} available
                </span>
              </div>

              {organization.services.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-2xs sm:p-8">
                  <p className="text-sm font-semibold text-slate-900">
                    No active services available at this centre
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Please check back later or browse other diagnostic centres in Dhaka.
                  </p>
                  <div className="mt-4 flex flex-wrap justify-center gap-2">
                    <Link
                      href="/explore"
                      className="rounded-xl bg-[#1452DF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0E3FB3]"
                    >
                      Explore other centres
                    </Link>
                    <Link
                      href={backHref}
                      className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Back to centre
                    </Link>
                  </div>
                </div>
              ) : (
                <>
                  {selectableCount === 0 ? (
                    <div
                      role="status"
                      className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 sm:text-sm"
                    >
                      <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>
                        No walk-in queues are open for booking at this centre right now. Scheduled services remain disabled until Phase 2.
                      </span>
                    </div>
                  ) : null}

                  <div
                    role="radiogroup"
                    aria-label="Diagnostic services"
                    className="space-y-3"
                  >
                    {organization.services.map((service) => (
                      <SelectableServiceCard
                        key={service.id}
                        organization={organization}
                        service={service}
                        isSelected={selectedServiceId === service.id}
                        onSelect={handleSelectService}
                        largeText={largeText}
                      />
                    ))}
                  </div>
                </>
              )}
            </section>

            {/* Continue CTA & Next-Step Selection Preservation (Page 12 not implemented yet) */}
            {organization.services.length > 0 ? (
              <section
                aria-label="Continue to booking step"
                className="rounded-2xl border border-[#1452DF]/20 bg-white p-5 shadow-sm"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-1">
                    {currentValidation?.ok ? (
                      <>
                        <p className="text-xs font-semibold uppercase tracking-wide text-[#1452DF]">
                          Selected service
                        </p>
                        <p className="text-sm font-bold text-slate-900 sm:text-base">
                          {currentValidation.service.name} ({currentValidation.service.tokenPrefix})
                        </p>
                        <p className="text-xs text-slate-600">
                          {currentValidation.service.tokensLeft !== null
                            ? `${currentValidation.service.tokensLeft} walk-in tokens left today`
                            : 'Walk-in queue open'}
                          {currentValidation.service.estimatedWaitMinutes !== null
                            ? ` · Est. ${currentValidation.service.estimatedWaitMinutes} min wait`
                            : ''}
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="text-sm font-bold text-slate-900 sm:text-base">
                          Select a walk-in service to continue
                        </p>
                        <p className={`text-slate-600 ${largeText ? 'text-sm' : 'text-xs'}`}>
                          Your chosen diagnostic centre and service will carry forward to Step 2 (Book Your Token).
                        </p>
                      </>
                    )}
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2.5">
                    <Link
                      href={backHref}
                      className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                    >
                      Back
                    </Link>
                    <button
                      type="button"
                      onClick={handleContinue}
                      disabled={!currentValidation?.ok}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#1452DF] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#0E3FB3] disabled:cursor-not-allowed disabled:bg-[#1452DF]/45 focus:outline-none focus:ring-2 focus:ring-[#1452DF]/30 sm:text-sm"
                    >
                      <span>Continue</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </section>
            ) : null}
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
