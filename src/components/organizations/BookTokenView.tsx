'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Building2,
  Calendar,
  Clock,
  Compass,
  Home,
  Info,
  LogIn,
  MapPin,
  MonitorCheck,
  RefreshCw,
  ShieldCheck,
  Ticket,
  User,
  Users,
} from 'lucide-react';
import type { BookTokenPageData } from '@/lib/home/data';
import { SERVICE_TYPE_META } from '@/lib/home/service-meta';
import {
  BOOKING_SELECTION_STORAGE_KEY,
  type BookingSelectionDraft,
  validateOrganizationServiceSelection,
} from '@/lib/organizations/service-selection';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import { SkeletonButton } from '@/components/shared/SkeletonButton';

interface BookTokenViewProps {
  data: BookTokenPageData;
  initialServiceId: string | null;
  initialValidationError: string | null;
}

const PREFERRED_ARRIVAL_OPTIONS = [
  'Arrive now',
  'Within 30 min',
  'Within 1 hour',
  'Later today',
] as const;

function getInitials(nameOrEmail: string): string {
  const parts = nameOrEmail.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
  }
  return nameOrEmail.slice(0, 2).toUpperCase();
}

function formatDhakaDateLabel(isoDate: string): string {
  const parsed = new Date(`${isoDate}T00:00:00+06:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Dhaka',
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  }).format(parsed);
}

export function BookTokenView({
  data,
  initialServiceId,
  initialValidationError,
}: BookTokenViewProps) {
  const router = useRouter();
  const [isRefreshing, startRefreshTransition] = useTransition();
  const { auth, organization, loadError, todayDhakaDate, familyMembers } = data;
  const {
    isConfigured,
    isSignedIn,
    displayName,
    largeTextMode: largeText,
    lowDataMode,
    hasOrgAccess,
    phone: userPhone,
  } = auth;

  const resolvedServiceId = initialServiceId;
  const validationError = initialValidationError;
  const [preferredArrival, setPreferredArrival] = useState<string>(PREFERRED_ARRIVAL_OPTIONS[0]);
  const [visitorPickerOpen, setVisitorPickerOpen] = useState(false);
  const [selectedFamilyMemberId, setSelectedFamilyMemberId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const idempotencyKeyRef = useRef<string | null>(null);

  const organizationId = organization?.id ?? null;
  const servicesHref = organization
    ? `/organizations/${organization.slug}/services${
        resolvedServiceId ? `?serviceId=${encodeURIComponent(resolvedServiceId)}` : ''
      }`
    : '/explore';
  const detailsHref = organization ? `/organizations/${organization.slug}` : '/explore';

  // Restore preserved service selection from sessionStorage if URL ?serviceId= was omitted.
  useEffect(() => {
    if (initialServiceId || initialValidationError || !organization) return;

    try {
      const raw = window.sessionStorage.getItem(BOOKING_SELECTION_STORAGE_KEY);
      if (!raw) return;
      const draft = JSON.parse(raw) as Partial<BookingSelectionDraft>;
      if (draft.organizationId !== organization.id || typeof draft.serviceId !== 'string') return;

      const check = validateOrganizationServiceSelection(organization, draft.serviceId);
      if (check.ok) {
        router.replace(
          `/organizations/${organization.slug}/book?serviceId=${encodeURIComponent(check.service.id)}`
        );
      }
    } catch {
      // Ignore invalid JSON or restricted storage.
    }
  }, [initialServiceId, initialValidationError, organization, router]);

  // Live queue updates scoped to this organization.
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
      .channel(`book-token-${organizationId}`)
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

  function handleSelectVisitor(familyMemberId: string | null) {
    setSelectedFamilyMemberId(familyMemberId);
    idempotencyKeyRef.current = null;
    setSubmitError(null);
    setVisitorPickerOpen(false);
  }

  const serviceValidation =
    organization && resolvedServiceId
      ? validateOrganizationServiceSelection(organization, resolvedServiceId)
      : null;
  const selectedService = serviceValidation?.ok ? serviceValidation.service : null;

  const selectedFamilyMember = selectedFamilyMemberId
    ? familyMembers.find((member) => member.id === selectedFamilyMemberId) ?? null
    : null;
  const visitorDisplayLabel = selectedFamilyMember
    ? `${selectedFamilyMember.fullName} (${selectedFamilyMember.relationship})`
    : `Myself (${displayName ?? 'Customer'})`;

  const loginNextPath = organization
    ? `/organizations/${organization.slug}/book${
        resolvedServiceId ? `?serviceId=${encodeURIComponent(resolvedServiceId)}` : ''
      }`
    : '/explore';

  async function handleConfirmBooking() {
    if (!organization || !selectedService || !isSignedIn || !isConfigured || isSubmitting) {
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);

    if (!idempotencyKeyRef.current) {
      idempotencyKeyRef.current =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    }

    const supabase = createSupabaseBrowserClient();
    const { data: tokenRow, error } = await supabase.rpc('book_walkin_token', {
      p_organization_id: organization.id,
      p_service_id: selectedService.id,
      p_family_member_id: selectedFamilyMemberId,
      p_idempotency_key: idempotencyKeyRef.current,
    });

    setIsSubmitting(false);

    if (error || !tokenRow) {
      setSubmitError(
        error?.message || 'Unable to confirm your walk-in token right now. Please try again.'
      );
      return;
    }

    // Send SMS confirmation to the user's phone number if available.
    if (userPhone) {
      try {
        const smsResponse = await fetch('/api/applink/sms/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            to: userPhone,
            message: `Your QSync walk-in token ${tokenRow.token_number} is confirmed for ${selectedService.name} at ${organization.name}. Queue position: ${tokenRow.sequence_number}.`,
          }),
        });
        const smsResult = await smsResponse.json();
        if (!smsResult.ok) {
          console.warn('[Booking] SMS not sent:', smsResult.error);
          // Non-fatal: booking succeeded even if SMS failed.
        }
      } catch (smsError) {
        console.warn('[Booking] SMS request failed:', smsError);
        // Non-fatal: booking succeeded even if SMS request failed.
      }
    }

    try {
      window.sessionStorage.removeItem(BOOKING_SELECTION_STORAGE_KEY);
    } catch {
      // Ignore storage errors.
    }

    router.push(`/tokens/${encodeURIComponent(tokenRow.id)}/confirmed`);
  }

  const ServiceIcon = selectedService
    ? SERVICE_TYPE_META[selectedService.serviceType].Icon
    : Ticket;

  return (
    <div className={`min-h-screen bg-[#F6F8FC] pb-24 sm:pb-12 ${largeText ? 'text-base' : ''}`}>
      {/* Header matching Figma Page 12 */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href={servicesHref}
              aria-label="Back to service selection"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-[#1452DF]/30"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </Link>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="truncate text-base font-bold tracking-tight text-slate-900 sm:text-lg">
                  Book your token
                </h1>
                <span className="shrink-0 rounded-full bg-[#EAF0FF] px-2 py-0.5 text-[11px] font-semibold text-[#1452DF]">
                  2 of 2
                </span>
              </div>
              <p className={`truncate text-slate-500 ${largeText ? 'text-sm' : 'text-xs'}`}>
                {organization ? organization.name : 'Today walk-in queue booking'}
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
              aria-label="Refresh queue status"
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
            Supabase is not configured yet. Set <code className="font-mono">.env.local</code> to book walk-in tokens.
          </div>
        ) : loadError ? (
          <div
            role="alert"
            className="rounded-2xl border border-red-200 bg-white p-6 text-center shadow-2xs"
          >
            <p className="text-sm font-semibold text-red-700">
              Could not load booking details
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
                href={servicesHref}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Back to services
              </Link>
            </div>
          </div>
        ) : organization && !selectedService ? (
          /* Missing or invalid service selection state */
          <section
            aria-label="Service selection required"
            className="rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-2xs sm:p-8"
          >
            <p className="text-base font-bold text-slate-900">
              {validationError ? 'Selected service is unavailable' : 'Choose a diagnostic service first'}
            </p>
            <p className="mt-1.5 text-xs text-slate-600 sm:text-sm">
              {validationError ??
                'Select an active walk-in service at this centre before confirming a walk-in token.'}
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2.5">
              <Link
                href={`/organizations/${organization.slug}/services`}
                className="rounded-xl bg-[#1452DF] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#0E3FB3] sm:text-sm"
              >
                Choose a service
              </Link>
              <Link
                href={detailsHref}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 sm:text-sm"
              >
                Back to centre
              </Link>
            </div>
          </section>
        ) : organization && selectedService ? (
          <>
            {/* Selected Organization & Service Summary (Figma Page 12) */}
            <section
              aria-label="Selected diagnostic centre and service"
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs sm:p-5"
            >
              <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF0FF] text-[#1452DF]">
                    <Building2 className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="space-y-1">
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
                    <p className="flex items-center gap-1.5 text-xs text-slate-600">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                      <span>
                        {organization.address} ({organization.area}, {organization.city})
                      </span>
                    </p>
                  </div>
                </div>

                <Link
                  href={servicesHref}
                  className="shrink-0 self-start rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#1452DF] transition hover:bg-slate-50"
                >
                  Change service
                </Link>
              </div>

              <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-[#1452DF]">
                    <ServiceIcon className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-slate-900">
                        {selectedService.name}
                      </span>
                      <span className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-700">
                        {selectedService.tokenPrefix}
                      </span>
                      <span className="rounded-full bg-[#EAF0FF] px-2 py-0.5 text-[11px] font-semibold text-[#1452DF]">
                        Walk-in queue
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1">
                        <Ticket className="h-3.5 w-3.5 text-[#1452DF]" aria-hidden="true" />
                        <span>
                          {selectedService.tokensLeft !== null
                            ? `${selectedService.tokensLeft} of ${selectedService.dailyCapacity} tokens left`
                            : `Capacity: ${selectedService.dailyCapacity}`}
                        </span>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                        <span>{selectedService.waitingCount ?? 0} in queue</span>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MonitorCheck className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                        <span>
                          {selectedService.onlineCountersCount}/{selectedService.totalCountersCount} counters online
                        </span>
                      </span>
                    </div>
                  </div>
                </div>

                {selectedService.estimatedWaitMinutes !== null ? (
                  <span className="inline-flex shrink-0 items-center gap-1 self-start rounded-full bg-[#EAF0FF] px-3 py-1 text-xs font-bold text-[#1452DF] sm:self-center">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {selectedService.estimatedWaitMinutes === 0
                        ? '0 min wait'
                        : `Est. ${selectedService.estimatedWaitMinutes} min`}
                    </span>
                  </span>
                ) : null}
              </div>
            </section>

            {/* Date Selector (Today Walk-In Only; Future dates Phase 2) */}
            <section
              aria-label="Queue date"
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs sm:p-5"
            >
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-[#1452DF]" aria-hidden="true" />
                <h2 className="text-sm font-bold text-slate-900 sm:text-base">
                  Queue date
                </h2>
              </div>

              <div className="mt-3 flex flex-wrap gap-2.5">
                <button
                  type="button"
                  aria-pressed="true"
                  className="rounded-xl border border-[#1452DF] bg-[#EAF0FF] px-4 py-2 text-xs font-semibold text-[#1452DF] sm:text-sm"
                >
                  Today · {formatDhakaDateLabel(todayDhakaDate)}
                </button>
                <button
                  type="button"
                  disabled
                  aria-disabled="true"
                  className="cursor-not-allowed rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-medium text-slate-400 sm:text-sm"
                >
                  Future dates · Phase 2
                </button>
              </div>

              <p className="mt-2.5 text-xs text-slate-500">
                Walk-in token booking is active for today&apos;s <code className="font-mono">Asia/Dhaka</code> queue only.
              </p>
            </section>

            {/* Preferred Arrival Chips (Advisory only — not a fixed slot) */}
            <section
              aria-label="Preferred arrival window"
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs sm:p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-[#1452DF]" aria-hidden="true" />
                  <h2 className="text-sm font-bold text-slate-900 sm:text-base">
                    Preferred arrival
                  </h2>
                </div>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                  Not a fixed slot
                </span>
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                {PREFERRED_ARRIVAL_OPTIONS.map((option) => {
                  const active = preferredArrival === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setPreferredArrival(option)}
                      aria-pressed={active}
                      className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition focus:outline-none focus:ring-2 focus:ring-[#1452DF]/30 ${
                        active
                          ? 'border-[#1452DF] bg-[#1452DF] text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {option}
                    </button>
                  );
                })}
              </div>

              <p className="mt-2.5 flex items-start gap-1.5 text-xs text-slate-500">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                <span>
                  This is an advisory arrival preference only, not a scheduled appointment slot. Your token joins today&apos;s live walk-in queue immediately.
                </span>
              </p>
            </section>

            {/* Visitor Selector (Myself or saved family_members) */}
            <section
              aria-label="Visitor details"
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs sm:p-5"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <p className="text-xs font-medium text-slate-500">Visitor</p>
                  <p className="text-sm font-bold text-slate-900 sm:text-base">
                    {visitorDisplayLabel}
                  </p>
                </div>

                {isSignedIn ? (
                  <button
                    type="button"
                    onClick={() => setVisitorPickerOpen((prev) => !prev)}
                    aria-expanded={visitorPickerOpen}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#1452DF] transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-[#1452DF]/30"
                  >
                    {visitorPickerOpen ? 'Done' : 'Change'}
                  </button>
                ) : null}
              </div>

              {visitorPickerOpen && isSignedIn ? (
                <div className="mt-3 space-y-2 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={() => handleSelectVisitor(null)}
                    className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition ${
                      selectedFamilyMemberId === null
                        ? 'border-[#1452DF] bg-[#EAF0FF] text-[#1452DF]'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span>Myself ({displayName ?? 'Customer'})</span>
                    {selectedFamilyMemberId === null ? <span>Selected</span> : null}
                  </button>

                  {familyMembers.map((member) => {
                    const active = selectedFamilyMemberId === member.id;
                    return (
                      <button
                        key={member.id}
                        type="button"
                        onClick={() => handleSelectVisitor(member.id)}
                        className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition ${
                          active
                            ? 'border-[#1452DF] bg-[#EAF0FF] text-[#1452DF]'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <span>
                          {member.fullName} · {member.relationship}
                        </span>
                        {active ? <span>Selected</span> : null}
                      </button>
                    );
                  })}

                  <p className="text-[11px] text-slate-500">
                    {familyMembers.length === 0
                      ? 'No saved family profiles yet. Family profile management is planned for Phase 2.'
                      : 'No identity document is stored here.'}
                  </p>
                </div>
              ) : null}
            </section>

            {/* Auth Gate or Confirm Booking CTA */}
            {!isSignedIn ? (
              <section
                aria-label="Sign in required to book"
                className="rounded-2xl border border-amber-200 bg-amber-50 p-5 shadow-2xs"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-1">
                    <h2 className="text-sm font-bold text-amber-950 sm:text-base">
                      Sign in required to confirm your token
                    </h2>
                    <p className="text-xs text-amber-900">
                      Sign in or create an account to issue a walk-in token under your profile and track live queue alerts.
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2.5">
                    <Link
                      href={`/login?next=${encodeURIComponent(loginNextPath)}`}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#1452DF] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#0E3FB3] sm:text-sm"
                    >
                      <LogIn className="h-4 w-4" aria-hidden="true" />
                      <span>Sign in to book</span>
                    </Link>
                    <Link
                      href={`/signup?next=${encodeURIComponent(loginNextPath)}`}
                      className="rounded-xl border border-amber-300 bg-white px-4 py-2.5 text-xs font-semibold text-amber-950 transition hover:bg-amber-100/60 sm:text-sm"
                    >
                      Create account
                    </Link>
                  </div>
                </div>
              </section>
            ) : null}

            {submitError ? (
              <div
                role="alert"
                className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800 sm:text-sm"
              >
                {submitError}
              </div>
            ) : null}

            <section
              aria-label="Confirm walk-in token booking"
              className="rounded-2xl border border-[#1452DF]/20 bg-white p-5 shadow-sm"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <p className="text-sm font-bold text-slate-900 sm:text-base">
                    Confirm walk-in token
                  </p>
                  <p className={`text-slate-600 ${largeText ? 'text-sm' : 'text-xs'}`}>
                    Issues a live walk-in token for today ({formatDhakaDateLabel(todayDhakaDate)}) · {preferredArrival}.
                  </p>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2.5">
                  <Link
                    href={servicesHref}
                    className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                  >
                    Back
                  </Link>
                  <SkeletonButton
                    type="button"
                    onClick={handleConfirmBooking}
                    isLoading={isSubmitting}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#1452DF] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#0E3FB3] disabled:cursor-not-allowed disabled:bg-[#1452DF]/45 focus:outline-none focus:ring-2 focus:ring-[#1452DF]/30 sm:text-sm"
                  >
                    <Ticket className="h-4 w-4" aria-hidden="true" />
                    <span>{isSubmitting ? 'Confirming...' : 'Confirm Booking'}</span>
                  </SkeletonButton>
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
