import { cache } from 'react';
import { connection } from 'next/server';
import { getAuthContext } from '@/lib/auth/session';
import { isSupabaseConfigured } from '@/lib/env';
import { calculateEstimatedWaitMinutes, computeSmartQueueEta, HISTORICAL_DATA_SUFFICIENCY_THRESHOLD } from '@/lib/queue-math';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { SmartQueueEta } from '@/lib/queue-math';
import type {
  Counter,
  CounterStatus,
  Notification,
  Organization,
  OrganizationCategory,
  QueueCongestionStatus,
  QueueMode,
  QueueSession,
  Service,
  ServiceType,
  Token,
} from '@/types/database';

export interface HomeServiceItem {
  id: string;
  organizationId: string;
  isActive: boolean;
  name: string;
  description: string;
  serviceType: ServiceType;
  tokenPrefix: string;
  avgServiceMinutes: number;
  dailyCapacity: number;
  queueMode: QueueMode;
  onlineCountersCount: number;
  totalCountersCount: number;
  hasLiveSession: boolean;
  isOpen: boolean;
  waitingCount: number | null;
  heldCount: number | null;
  queueStatus: QueueCongestionStatus | null;
  lastCalledTokenNumber: string | null;
  estimatedWaitMinutes: number | null;
}

export interface HomeOrganizationItem {
  id: string;
  orgCode: string;
  name: string;
  slug: string;
  address: string;
  area: string;
  city: string;
  latitude: number | null;
  longitude: number | null;
  openingHoursLabel: string | null;
  isDemo: boolean;
  services: HomeServiceItem[];
  totalWaitingCount: number;
  totalOnlineCounters: number;
  bestEstimatedWaitMinutes: number | null;
  hasCalculableWait: boolean;
  statusLabel: string;
  statusTone: 'open' | 'busy' | 'paused' | 'closed';
}

export interface HomeActiveToken {
  id: string;
  organizationId: string;
  serviceId: string;
  tokenNumber: string;
  status: Token['status'];
  passengerName: string;
  organizationName: string;
  serviceName: string;
  counterName: string | null;
  lastCalledTokenNumber: string | null;
  peopleAhead: number | null;
  avgServiceMinutes: number | null;
  activeCountersCount: number | null;
  estimatedWaitMinutes: number | null;
  isDemo: boolean;
}

export interface HomeNotificationItem {
  id: string;
  title: string;
  body: string;
  type: Notification['type'];
  isRead: boolean;
  createdAt: string;
}

export interface HomeAuthSummary {
  isConfigured: boolean;
  isSignedIn: boolean;
  userId: string | null;
  displayName: string | null;
  largeTextMode: boolean;
  lowDataMode: boolean;
  preferredLanguage: 'en' | 'bn';
  hasOrgAccess: boolean;
  phone: string | null;
}

export interface CustomerHomeData {
  auth: HomeAuthSummary;
  organizations: HomeOrganizationItem[];
  activeToken: HomeActiveToken | null;
  notifications: HomeNotificationItem[];
  loadError: string | null;
}

export interface ExploreOrganizationsData {
  auth: HomeAuthSummary;
  organizations: HomeOrganizationItem[];
  loadError: string | null;
}

export interface OrganizationCounterSummary {
  id: string;
  name: string;
  status: CounterStatus;
}

export interface OrganizationDetailsServiceItem extends HomeServiceItem {
  counters: OrganizationCounterSummary[];
  lastUpdatedAt: string | null;
  lastSequence: number | null;
  tokensLeft: number | null;
}

export interface OrganizationDetailsItem extends Omit<HomeOrganizationItem, 'services'> {
  category: OrganizationCategory;
  openingTimezone: string | null;
  services: OrganizationDetailsServiceItem[];
  totalCountersCount: number;
  totalStandbyCounters: number;
  totalOfflineCounters: number;
  totalHeldCount: number;
  lastUpdatedAt: string | null;
}

export interface OrganizationDetailsData {
  auth: HomeAuthSummary;
  organization: OrganizationDetailsItem | null;
  notFound: boolean;
  loadError: string | null;
}

export interface BookingFamilyMemberOption {
  id: string;
  fullName: string;
  relationship: string;
  isDemo: boolean;
}

export interface BookTokenPageData extends OrganizationDetailsData {
  todayDhakaDate: string;
  familyMembers: BookingFamilyMemberOption[];
}

export interface BookingConfirmationItem {
  tokenId: string;
  sessionId: string;
  organizationId: string;
  organizationSlug: string | null;
  organizationName: string;
  organizationOrgCode: string | null;
  organizationAddress: string | null;
  organizationArea: string | null;
  organizationCity: string | null;
  isDemo: boolean;
  serviceId: string;
  serviceName: string;
  tokenPrefix: string | null;
  tokenNumber: string;
  status: Token['status'];
  passengerName: string;
  qrPayload: string;
  bookedAt: string;
  serviceDate: string | null;
  counterName: string | null;
  lastCalledTokenNumber: string | null;
  peopleAhead: number | null;
  avgServiceMinutes: number | null;
  activeCountersCount: number | null;
  estimatedWaitMinutes: number | null;
  twoAheadNotified: boolean;
  sessionWaitingCount: number | null;
  queueStatus: QueueCongestionStatus | null;
  lastUpdatedAt: string | null;
  smartQueueEta: SmartQueueEta | null;
}

export interface BookingConfirmationData {
  auth: HomeAuthSummary;
  confirmation: BookingConfirmationItem | null;
  requiresAuth: boolean;
  notFound: boolean;
  loadError: string | null;
}

export interface MyBookingItem {
  id: string;
  organizationId: string;
  organizationSlug: string | null;
  organizationName: string;
  organizationArea: string | null;
  organizationCity: string | null;
  isDemo: boolean;
  serviceId: string;
  serviceName: string;
  tokenPrefix: string | null;
  tokenNumber: string;
  status: Token['status'];
  passengerName: string;
  counterName: string | null;
  bookedAt: string;
  completedAt: string | null;
  cancelledAt: string | null;
  skippedAt: string | null;
  peopleAhead: number | null;
  estimatedWaitMinutes: number | null;
}

export interface MyBookingsData {
  auth: HomeAuthSummary;
  bookings: MyBookingItem[];
  requiresAuth: boolean;
  loadError: string | null;
}

export interface NotificationsPageItem extends HomeNotificationItem {
  tokenId: string | null;
  organizationId: string | null;
  tokenStatus: Token['status'] | null;
}

export interface NotificationsPageData {
  auth: HomeAuthSummary;
  notifications: NotificationsPageItem[];
  notificationsEnabled: boolean;
  todayDhakaDate: string;
  requiresAuth: boolean;
  loadError: string | null;
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SLUG_REGEX = /^[a-z0-9-]+$/;
const ACTIVE_TOKEN_STATUSES = new Set<Token['status']>(['waiting', 'called', 'serving', 'held']);

function getCurrentDhakaDate(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Dhaka',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function parseTokenSequence(
  tokenNumber: string | null | undefined,
  tokenPrefix: string
): number | null {
  if (!tokenNumber || !tokenNumber.startsWith(tokenPrefix)) return null;
  const numericPart = tokenNumber.slice(tokenPrefix.length);
  if (!/^\d+$/.test(numericPart)) return null;
  const parsed = Number.parseInt(numericPart, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function formatOpeningHours(openingHours: Organization['opening_hours']): string | null {
  if (!openingHours || typeof openingHours !== 'object' || Array.isArray(openingHours)) {
    return null;
  }
  const open = typeof openingHours.open === 'string' ? openingHours.open : null;
  const close = typeof openingHours.close === 'string' ? openingHours.close : null;
  if (!open || !close) return null;
  return `${open} – ${close}`;
}

function getOpeningTimezone(openingHours: Organization['opening_hours']): string | null {
  if (!openingHours || typeof openingHours !== 'object' || Array.isArray(openingHours)) {
    return null;
  }
  return typeof openingHours.timezone === 'string' ? openingHours.timezone : null;
}

type ServiceDirectoryRow = Pick<
  Service,
  | 'id'
  | 'organization_id'
  | 'service_type'
  | 'name'
  | 'description'
  | 'token_prefix'
  | 'avg_service_minutes'
  | 'daily_capacity'
  | 'queue_mode'
  | 'is_active'
>;

type CounterDirectoryRow = Pick<Counter, 'id' | 'organization_id' | 'service_id' | 'name' | 'status'>;

type SessionDirectoryRow = Pick<
  QueueSession,
  | 'id'
  | 'organization_id'
  | 'service_id'
  | 'service_date'
  | 'is_open'
  | 'waiting_count'
  | 'held_count'
  | 'active_counters_count'
  | 'last_called_token_number'
  | 'queue_status'
> & { last_updated_at?: string; last_sequence?: number };

function buildServiceItem(
  service: ServiceDirectoryRow,
  serviceCounters: CounterDirectoryRow[],
  session: SessionDirectoryRow | null
): HomeServiceItem {
  const onlineFromCounters = serviceCounters.filter((c) => c.status === 'online').length;

  // Only compute wait time from actual open walk-in session data with online counters.
  const canCalculateWait =
    service.queue_mode === 'walk_in' &&
    session !== null &&
    session.is_open &&
    session.queue_status !== 'paused' &&
    onlineFromCounters > 0 &&
    service.avg_service_minutes > 0;

  const estimatedWaitMinutes = canCalculateWait
    ? calculateEstimatedWaitMinutes({
        peopleAhead: session.waiting_count,
        avgServiceMinutes: service.avg_service_minutes,
        activeCounters: onlineFromCounters,
      })
    : null;

  return {
    id: service.id,
    organizationId: service.organization_id,
    isActive: service.is_active,
    name: service.name,
    description: service.description,
    serviceType: service.service_type,
    tokenPrefix: service.token_prefix,
    avgServiceMinutes: service.avg_service_minutes,
    dailyCapacity: service.daily_capacity,
    queueMode: service.queue_mode,
    onlineCountersCount: onlineFromCounters,
    totalCountersCount: serviceCounters.length,
    hasLiveSession: session !== null,
    isOpen: session?.is_open ?? false,
    waitingCount: session ? session.waiting_count : null,
    heldCount: session ? session.held_count : null,
    queueStatus: session ? session.queue_status : null,
    lastCalledTokenNumber: session?.last_called_token_number ?? null,
    estimatedWaitMinutes,
  };
}

function summarizeOrganizationServices(services: HomeServiceItem[]) {
  const calculableWaits = services
    .map((s) => s.estimatedWaitMinutes)
    .filter((wait): wait is number => wait !== null);

  const bestEstimatedWaitMinutes =
    calculableWaits.length > 0 ? Math.min(...calculableWaits) : null;
  const totalWaitingCount = services.reduce((sum, s) => sum + (s.waitingCount ?? 0), 0);
  const totalOnlineCounters = services.reduce((sum, s) => sum + s.onlineCountersCount, 0);
  const { statusLabel, statusTone } = deriveOrganizationStatus(services);

  return {
    totalWaitingCount,
    totalOnlineCounters,
    bestEstimatedWaitMinutes,
    hasCalculableWait: bestEstimatedWaitMinutes !== null,
    statusLabel,
    statusTone,
  };
}

function deriveOrganizationStatus(services: HomeServiceItem[]): {
  statusLabel: string;
  statusTone: HomeOrganizationItem['statusTone'];
} {
  const openWalkIn = services.filter((s) => s.queueMode === 'walk_in' && s.hasLiveSession && s.isOpen);
  if (openWalkIn.length === 0) {
    return { statusLabel: 'No live walk-in queue', statusTone: 'closed' };
  }

  const active = openWalkIn.filter((s) => s.queueStatus !== 'paused' && s.onlineCountersCount > 0);
  if (active.length === 0) {
    const anyPaused = openWalkIn.some((s) => s.queueStatus === 'paused');
    return anyPaused
      ? { statusLabel: 'Queue paused', statusTone: 'paused' }
      : { statusLabel: 'Counters offline', statusTone: 'closed' };
  }

  if (active.some((s) => s.queueStatus === 'normal')) {
    return { statusLabel: 'Available', statusTone: 'open' };
  }
  if (active.some((s) => s.queueStatus === 'moderate')) {
    return { statusLabel: 'Moderate wait', statusTone: 'busy' };
  }
  return { statusLabel: 'Busy', statusTone: 'busy' };
}

async function loadOrganizationDirectory(
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>
) {
  const todayDhaka = getCurrentDhakaDate();

  const [orgsResult, servicesResult, countersResult, sessionsResult] = await Promise.all([
    supabase
      .from('organizations')
      .select(
        'id, org_code, name, slug, address, area, city, latitude, longitude, opening_hours, is_demo, is_active'
      )
      .eq('is_active', true)
      .order('name', { ascending: true }),
    supabase
      .from('services')
      .select(
        'id, organization_id, service_type, name, description, token_prefix, avg_service_minutes, daily_capacity, queue_mode, is_active'
      )
      .eq('is_active', true)
      .order('name', { ascending: true }),
    supabase
      .from('counters')
      .select('id, organization_id, service_id, name, status'),
    supabase
      .from('queue_sessions')
      .select(
        'id, organization_id, service_id, service_date, is_open, waiting_count, held_count, active_counters_count, last_called_token_number, queue_status'
      )
      .eq('service_date', todayDhaka),
  ]);

  if (orgsResult.error || servicesResult.error || countersResult.error || sessionsResult.error) {
    console.error('[loadOrganizationDirectory] Supabase directory query failed:', {
      organizations: orgsResult.error
        ? { code: orgsResult.error.code, message: orgsResult.error.message, hint: orgsResult.error.hint }
        : null,
      services: servicesResult.error
        ? { code: servicesResult.error.code, message: servicesResult.error.message, hint: servicesResult.error.hint }
        : null,
      counters: countersResult.error
        ? { code: countersResult.error.code, message: countersResult.error.message, hint: countersResult.error.hint }
        : null,
      queue_sessions: sessionsResult.error
        ? { code: sessionsResult.error.code, message: sessionsResult.error.message, hint: sessionsResult.error.hint }
        : null,
    });

    return {
      organizations: [] as HomeOrganizationItem[],
      orgById: new Map<string, Pick<Organization, 'id' | 'org_code' | 'name' | 'slug' | 'address' | 'area' | 'city' | 'latitude' | 'longitude' | 'opening_hours' | 'is_demo' | 'is_active'>>(),
      serviceById: new Map<string, Pick<Service, 'id' | 'organization_id' | 'service_type' | 'name' | 'description' | 'token_prefix' | 'avg_service_minutes' | 'daily_capacity' | 'queue_mode' | 'is_active'>>(),
      serviceItemById: new Map<string, HomeServiceItem>(),
      sessionByServiceId: new Map<string, Pick<QueueSession, 'id' | 'organization_id' | 'service_id' | 'service_date' | 'is_open' | 'waiting_count' | 'held_count' | 'active_counters_count' | 'last_called_token_number' | 'queue_status'>>(),
      counterNameById: new Map<string, string>(),
      loadError: 'Unable to load diagnostic centres right now.',
    };
  }

  const orgRows = (orgsResult.data ?? []) as Pick<
    Organization,
    | 'id'
    | 'org_code'
    | 'name'
    | 'slug'
    | 'address'
    | 'area'
    | 'city'
    | 'latitude'
    | 'longitude'
    | 'opening_hours'
    | 'is_demo'
    | 'is_active'
  >[];
  const serviceRows = (servicesResult.data ?? []) as Pick<
    Service,
    | 'id'
    | 'organization_id'
    | 'service_type'
    | 'name'
    | 'description'
    | 'token_prefix'
    | 'avg_service_minutes'
    | 'daily_capacity'
    | 'queue_mode'
    | 'is_active'
  >[];
  const counterRows = (countersResult.data ?? []) as Pick<
    Counter,
    'id' | 'organization_id' | 'service_id' | 'name' | 'status'
  >[];
  const sessionRows = (sessionsResult.data ?? []) as Pick<
    QueueSession,
    | 'id'
    | 'organization_id'
    | 'service_id'
    | 'service_date'
    | 'is_open'
    | 'waiting_count'
    | 'held_count'
    | 'active_counters_count'
    | 'last_called_token_number'
    | 'queue_status'
  >[];

  const sessionByServiceId = new Map(sessionRows.map((s) => [s.service_id, s]));
  const countersByServiceId = new Map<string, typeof counterRows>();
  const counterNameById = new Map<string, string>();
  for (const counter of counterRows) {
    counterNameById.set(counter.id, counter.name);
    const list = countersByServiceId.get(counter.service_id) ?? [];
    list.push(counter);
    countersByServiceId.set(counter.service_id, list);
  }

  const servicesByOrgId = new Map<string, HomeServiceItem[]>();
  const serviceItemById = new Map<string, HomeServiceItem>();
  const serviceById = new Map(serviceRows.map((s) => [s.id, s]));
  const orgById = new Map(orgRows.map((o) => [o.id, o]));

  for (const service of serviceRows) {
    const serviceCounters = countersByServiceId.get(service.id) ?? [];
    const session = sessionByServiceId.get(service.id) ?? null;
    const item = buildServiceItem(service, serviceCounters, session);

    serviceItemById.set(service.id, item);
    const orgServices = servicesByOrgId.get(service.organization_id) ?? [];
    orgServices.push(item);
    servicesByOrgId.set(service.organization_id, orgServices);
  }

  const organizations: HomeOrganizationItem[] = orgRows.map((org) => {
    const services = servicesByOrgId.get(org.id) ?? [];
    const summary = summarizeOrganizationServices(services);

    return {
      id: org.id,
      orgCode: org.org_code,
      name: org.name,
      slug: org.slug,
      address: org.address,
      area: org.area,
      city: org.city,
      latitude: org.latitude,
      longitude: org.longitude,
      openingHoursLabel: formatOpeningHours(org.opening_hours),
      isDemo: org.is_demo,
      services,
      ...summary,
    };
  });

  return {
    organizations,
    orgById,
    serviceById,
    serviceItemById,
    sessionByServiceId,
    counterNameById,
    loadError: null as string | null,
  };
}

function toAuthSummary(auth: Awaited<ReturnType<typeof getAuthContext>>): HomeAuthSummary {
  return {
    isConfigured: auth.isConfigured,
    isSignedIn: Boolean(auth.user),
    userId: auth.user?.id ?? null,
    displayName: auth.profile?.full_name?.trim() || auth.user?.email || null,
    largeTextMode: auth.profile?.large_text_mode ?? false,
    lowDataMode: auth.profile?.low_data_mode ?? false,
    preferredLanguage: auth.profile?.preferred_language ?? 'en',
    hasOrgAccess: auth.orgMemberships.length > 0,
    phone: auth.profile?.phone ?? null,
  };
}

export async function getExploreOrganizationsData(): Promise<ExploreOrganizationsData> {
  if (!isSupabaseConfigured()) {
    return {
      auth: {
        isConfigured: false,
        isSignedIn: false,
        userId: null,
        displayName: null,
        largeTextMode: false,
        lowDataMode: false,
        preferredLanguage: 'en',
        hasOrgAccess: false,
        phone: null,
      },
      organizations: [],
      loadError: null,
    };
  }

  await connection();
  const [auth, supabase] = await Promise.all([getAuthContext(), createSupabaseServerClient()]);
  const directory = await loadOrganizationDirectory(supabase);

  return {
    auth: toAuthSummary(auth),
    organizations: directory.organizations,
    loadError: directory.loadError,
  };
}

export const getOrganizationDetailsData = cache(async function getOrganizationDetailsData(
  slugOrId: string
): Promise<OrganizationDetailsData> {
  const unconfiguredAuth: HomeAuthSummary = {
    isConfigured: false,
    isSignedIn: false,
    userId: null,
    displayName: null,
    largeTextMode: false,
    lowDataMode: false,
    preferredLanguage: 'en',
    hasOrgAccess: false,
    phone: null,
  };

  if (!isSupabaseConfigured()) {
    return {
      auth: unconfiguredAuth,
      organization: null,
      notFound: false,
      loadError: null,
    };
  }

  await connection();

  const normalizedParam = decodeURIComponent(slugOrId).trim();
  const isUuid = UUID_REGEX.test(normalizedParam);
  const isSlug = SLUG_REGEX.test(normalizedParam);

  const [auth, supabase] = await Promise.all([getAuthContext(), createSupabaseServerClient()]);
  const authSummary = toAuthSummary(auth);

  if (!isUuid && !isSlug) {
    return {
      auth: authSummary,
      organization: null,
      notFound: true,
      loadError: null,
    };
  }

  const orgQuery = supabase
    .from('organizations')
    .select(
      'id, org_code, name, slug, category, address, area, city, latitude, longitude, opening_hours, is_demo, is_active'
    )
    .eq('is_active', true);

  const { data: orgRow, error: orgError } = isUuid
    ? await orgQuery.eq('id', normalizedParam).maybeSingle()
    : await orgQuery.eq('slug', normalizedParam).maybeSingle();

  if (orgError) {
    console.error('[getOrganizationDetailsData] Organization lookup failed:', {
      slugOrId: normalizedParam,
      code: orgError.code,
      message: orgError.message,
      hint: orgError.hint,
    });
    return {
      auth: authSummary,
      organization: null,
      notFound: false,
      loadError: 'Unable to load diagnostic centre details right now.',
    };
  }

  if (!orgRow) {
    return {
      auth: authSummary,
      organization: null,
      notFound: true,
      loadError: null,
    };
  }

  const todayDhaka = getCurrentDhakaDate();

  const [servicesResult, countersResult, sessionsResult] = await Promise.all([
    supabase
      .from('services')
      .select(
        'id, organization_id, service_type, name, description, token_prefix, avg_service_minutes, daily_capacity, queue_mode, is_active'
      )
      .eq('organization_id', orgRow.id)
      .eq('is_active', true)
      .order('name', { ascending: true }),
    supabase
      .from('counters')
      .select('id, organization_id, service_id, name, status')
      .eq('organization_id', orgRow.id)
      .order('name', { ascending: true }),
    supabase
      .from('queue_sessions')
      .select(
        'id, organization_id, service_id, service_date, is_open, last_sequence, waiting_count, held_count, active_counters_count, last_called_token_number, queue_status, last_updated_at'
      )
      .eq('organization_id', orgRow.id)
      .eq('service_date', todayDhaka),
  ]);

  if (servicesResult.error || countersResult.error || sessionsResult.error) {
    console.error('[getOrganizationDetailsData] Related operational queries failed:', {
      organizationId: orgRow.id,
      services: servicesResult.error
        ? {
            code: servicesResult.error.code,
            message: servicesResult.error.message,
            hint: servicesResult.error.hint,
          }
        : null,
      counters: countersResult.error
        ? {
            code: countersResult.error.code,
            message: countersResult.error.message,
            hint: countersResult.error.hint,
          }
        : null,
      queue_sessions: sessionsResult.error
        ? {
            code: sessionsResult.error.code,
            message: sessionsResult.error.message,
            hint: sessionsResult.error.hint,
          }
        : null,
    });

    return {
      auth: authSummary,
      organization: null,
      notFound: false,
      loadError: 'Unable to load diagnostic centre services and queue status right now.',
    };
  }

  const serviceRows = (servicesResult.data ?? []) as ServiceDirectoryRow[];
  const counterRows = (countersResult.data ?? []) as CounterDirectoryRow[];
  const sessionRows = (sessionsResult.data ?? []) as SessionDirectoryRow[];

  const sessionByServiceId = new Map(sessionRows.map((s) => [s.service_id, s]));
  const countersByServiceId = new Map<string, CounterDirectoryRow[]>();
  for (const counter of counterRows) {
    const list = countersByServiceId.get(counter.service_id) ?? [];
    list.push(counter);
    countersByServiceId.set(counter.service_id, list);
  }

  const detailServices: OrganizationDetailsServiceItem[] = serviceRows.map((service) => {
    const serviceCounters = countersByServiceId.get(service.id) ?? [];
    const session = sessionByServiceId.get(service.id) ?? null;
    const baseItem = buildServiceItem(service, serviceCounters, session);
    const lastSequence =
      session !== null && typeof session.last_sequence === 'number'
        ? session.last_sequence
        : null;
    const tokensLeft =
      service.queue_mode === 'walk_in' && lastSequence !== null
        ? Math.max(0, service.daily_capacity - lastSequence)
        : null;

    return {
      ...baseItem,
      counters: serviceCounters.map((c) => ({
        id: c.id,
        name: c.name,
        status: c.status,
      })),
      lastUpdatedAt: session?.last_updated_at ?? null,
      lastSequence,
      tokensLeft,
    };
  });

  const summary = summarizeOrganizationServices(detailServices);
  const totalCountersCount = counterRows.length;
  const totalStandbyCounters = counterRows.filter((c) => c.status === 'standby').length;
  const totalOfflineCounters = counterRows.filter((c) => c.status === 'offline').length;
  const totalHeldCount = detailServices.reduce((sum, s) => sum + (s.heldCount ?? 0), 0);

  let latestUpdatedMs = 0;
  let lastUpdatedAt: string | null = null;
  for (const session of sessionRows) {
    if (!session.last_updated_at) continue;
    const ms = Date.parse(session.last_updated_at);
    if (Number.isFinite(ms) && ms > latestUpdatedMs) {
      latestUpdatedMs = ms;
      lastUpdatedAt = session.last_updated_at;
    }
  }

  return {
    auth: authSummary,
    organization: {
      id: orgRow.id,
      orgCode: orgRow.org_code,
      name: orgRow.name,
      slug: orgRow.slug,
      category: orgRow.category,
      address: orgRow.address,
      area: orgRow.area,
      city: orgRow.city,
      latitude: orgRow.latitude,
      longitude: orgRow.longitude,
      openingHoursLabel: formatOpeningHours(orgRow.opening_hours),
      openingTimezone: getOpeningTimezone(orgRow.opening_hours),
      isDemo: orgRow.is_demo,
      services: detailServices,
      ...summary,
      totalCountersCount,
      totalStandbyCounters,
      totalOfflineCounters,
      totalHeldCount,
      lastUpdatedAt,
    },
    notFound: false,
    loadError: null,
  };
});

export async function getBookTokenPageData(slugOrId: string): Promise<BookTokenPageData> {
  const details = await getOrganizationDetailsData(slugOrId);
  const todayDhakaDate = getCurrentDhakaDate();

  if (!details.auth.isConfigured || !details.auth.userId || details.notFound || details.loadError) {
    return {
      ...details,
      todayDhakaDate,
      familyMembers: [],
    };
  }

  const supabase = await createSupabaseServerClient();
  const { data: familyRows, error: familyError } = await supabase
    .from('family_members')
    .select('id, full_name, relationship, is_demo')
    .eq('profile_id', details.auth.userId)
    .order('created_at', { ascending: true });

  if (familyError) {
    console.error('[getBookTokenPageData] Failed to load family members:', familyError.message);
  }

  return {
    ...details,
    todayDhakaDate,
    familyMembers: (familyRows ?? []).map((member) => ({
      id: member.id,
      fullName: member.full_name,
      relationship: member.relationship,
      isDemo: member.is_demo,
    })),
  };
}

export async function getCustomerHomeData(): Promise<CustomerHomeData> {
  if (!isSupabaseConfigured()) {
    return {
      auth: {
        isConfigured: false,
        isSignedIn: false,
        userId: null,
        displayName: null,
        largeTextMode: false,
        lowDataMode: false,
        preferredLanguage: 'en',
        hasOrgAccess: false,
        phone: null,
      },
      organizations: [],
      activeToken: null,
      notifications: [],
      loadError: null,
    };
  }

  await connection();

  const auth = await getAuthContext();
  const supabase = await createSupabaseServerClient();
  const authSummary = toAuthSummary(auth);
  const {
    organizations,
    orgById,
    serviceById,
    serviceItemById,
    sessionByServiceId,
    counterNameById,
    loadError,
  } = await loadOrganizationDirectory(supabase);

  if (loadError) {
    return {
      auth: authSummary,
      organizations: [],
      activeToken: null,
      notifications: [],
      loadError,
    };
  }

  let activeToken: HomeActiveToken | null = null;
  let notifications: HomeNotificationItem[] = [];

  if (auth.user) {
    const [tokensResult, notificationsResult] = await Promise.all([
      supabase
        .from('tokens')
        .select(
          'id, organization_id, service_id, session_id, counter_id, passenger_name, token_number, sequence_number, status'
        )
        .eq('user_id', auth.user.id)
        .in('status', ['waiting', 'called', 'serving', 'held'])
        .order('booked_at', { ascending: false })
        .limit(1),
      supabase
        .from('notifications')
        .select('id, token_id, title, body, type, is_read, created_at')
        .eq('user_id', auth.user.id)
        .order('created_at', { ascending: false })
        .limit(25),
    ]);

    if (tokensResult.error) {
      console.error('[getCustomerHomeData] Failed to load active token:', tokensResult.error.message);
    }
    if (notificationsResult.error) {
      console.error(
        '[getCustomerHomeData] Failed to load notifications:',
        notificationsResult.error.message
      );
    }

    const tokenRow = tokensResult.data?.[0];
    if (tokenRow) {
      const org = orgById.get(tokenRow.organization_id);
      const service = serviceById.get(tokenRow.service_id);
      const serviceItem = serviceItemById.get(tokenRow.service_id);
      const session = sessionByServiceId.get(tokenRow.service_id);
      const isSameSession = session !== undefined && session.id === tokenRow.session_id;

      let peopleAhead: number | null = null;
      if (tokenRow.status === 'called' || tokenRow.status === 'serving') {
        peopleAhead = 0;
      } else if (tokenRow.status === 'waiting' && isSameSession && session) {
        const lastCalledSeq = service
          ? parseTokenSequence(session.last_called_token_number, service.token_prefix)
          : null;
        const seqUpperBound =
          lastCalledSeq !== null && lastCalledSeq < tokenRow.sequence_number
            ? tokenRow.sequence_number - lastCalledSeq - 1
            : Math.max(0, tokenRow.sequence_number - 1);
        peopleAhead = Math.min(Math.max(0, session.waiting_count - 1), seqUpperBound);
      }

      const estimatedWaitMinutes =
        peopleAhead !== null &&
        isSameSession &&
        serviceItem !== undefined &&
        serviceItem.isOpen &&
        serviceItem.queueStatus !== 'paused' &&
        serviceItem.onlineCountersCount > 0 &&
        serviceItem.avgServiceMinutes > 0
          ? calculateEstimatedWaitMinutes({
              peopleAhead,
              avgServiceMinutes: serviceItem.avgServiceMinutes,
              activeCounters: serviceItem.onlineCountersCount,
            })
          : null;

      activeToken = {
        id: tokenRow.id,
        organizationId: tokenRow.organization_id,
        serviceId: tokenRow.service_id,
        tokenNumber: tokenRow.token_number,
        status: tokenRow.status,
        passengerName: tokenRow.passenger_name,
        organizationName: org?.name ?? 'Diagnostic Centre',
        serviceName: service?.name ?? 'Walk-in Service',
        counterName: tokenRow.counter_id ? (counterNameById.get(tokenRow.counter_id) ?? null) : null,
        lastCalledTokenNumber: isSameSession ? (session?.last_called_token_number ?? null) : null,
        peopleAhead,
        avgServiceMinutes: serviceItem?.avgServiceMinutes ?? null,
        activeCountersCount: serviceItem?.onlineCountersCount ?? null,
        estimatedWaitMinutes,
        isDemo: org?.is_demo ?? true,
      };
    }

    const rawNotifications = notificationsResult.data ?? [];
    const notificationTokenIds = Array.from(
      new Set(
        rawNotifications
          .map((n) => n.token_id)
          .filter((id): id is string => typeof id === 'string' && id.length > 0)
      )
    );

    const tokenStatusById = new Map<string, Token['status']>();
    if (notificationTokenIds.length > 0) {
      const { data: notificationTokens, error: notificationTokensError } = await supabase
        .from('tokens')
        .select('id, status')
        .eq('user_id', auth.user.id)
        .in('id', notificationTokenIds);

      if (notificationTokensError) {
        console.error(
          '[getCustomerHomeData] Failed to load notification token statuses:',
          notificationTokensError.message
        );
      } else {
        for (const t of notificationTokens ?? []) {
          tokenStatusById.set(t.id, t.status);
        }
      }
    }

    notifications = rawNotifications
      .filter((n) => {
        if (!n.token_id) return true;
        const tokenStatus = tokenStatusById.get(n.token_id) ?? null;
        if (
          n.type === 'two_ahead' ||
          n.type === 'token_called' ||
          n.type === 'token_held' ||
          n.type === 'booking_confirmed'
        ) {
          return tokenStatus !== null && ACTIVE_TOKEN_STATUSES.has(tokenStatus);
        }
        if (n.type === 'token_skipped') {
          return tokenStatus !== null && tokenStatus !== 'cancelled';
        }
        return true;
      })
      .slice(0, 10)
      .map((n) => ({
        id: n.id,
        title: n.title,
        body: n.body,
        type: n.type,
        isRead: n.is_read,
        createdAt: n.created_at,
      }));
  }

  return {
    auth: authSummary,
    organizations,
    activeToken,
    notifications,
    loadError: null,
  };
}

export const getBookingConfirmationData = cache(async function getBookingConfirmationData(
  tokenId: string
): Promise<BookingConfirmationData> {
  const unconfiguredAuth: HomeAuthSummary = {
    isConfigured: false,
    isSignedIn: false,
    userId: null,
    displayName: null,
    largeTextMode: false,
    lowDataMode: false,
    preferredLanguage: 'en',
    hasOrgAccess: false,
    phone: null,
  };

  if (!isSupabaseConfigured()) {
    return {
      auth: unconfiguredAuth,
      confirmation: null,
      requiresAuth: false,
      notFound: false,
      loadError: null,
    };
  }

  await connection();

  const normalizedId = decodeURIComponent(tokenId).trim();
  const [auth, supabase] = await Promise.all([getAuthContext(), createSupabaseServerClient()]);
  const authSummary = toAuthSummary(auth);

  if (!UUID_REGEX.test(normalizedId)) {
    return {
      auth: authSummary,
      confirmation: null,
      requiresAuth: false,
      notFound: true,
      loadError: null,
    };
  }

  if (!auth.user) {
    return {
      auth: authSummary,
      confirmation: null,
      requiresAuth: true,
      notFound: false,
      loadError: null,
    };
  }

  const { data: tokenRow, error: tokenError } = await supabase
    .from('tokens')
    .select(
      'id, organization_id, service_id, session_id, counter_id, user_id, passenger_name, sequence_number, token_number, status, qr_payload, two_ahead_notified, booked_at'
    )
    .eq('id', normalizedId)
    .eq('user_id', auth.user.id)
    .maybeSingle();

  if (tokenError) {
    console.error('[getBookingConfirmationData] Token lookup failed:', {
      tokenId: normalizedId,
      code: tokenError.code,
      message: tokenError.message,
    });
    return {
      auth: authSummary,
      confirmation: null,
      requiresAuth: false,
      notFound: false,
      loadError: 'Unable to load your booking confirmation right now.',
    };
  }

  if (!tokenRow) {
    return {
      auth: authSummary,
      confirmation: null,
      requiresAuth: false,
      notFound: true,
      loadError: null,
    };
  }

  const [orgResult, serviceResult, countersResult, sessionResult] = await Promise.all([
    supabase
      .from('organizations')
      .select('id, org_code, name, slug, address, area, city, is_demo')
      .eq('id', tokenRow.organization_id)
      .maybeSingle(),
    supabase
      .from('services')
      .select('id, name, token_prefix, avg_service_minutes')
      .eq('id', tokenRow.service_id)
      .maybeSingle(),
    supabase
      .from('counters')
      .select('id, name, status')
      .eq('service_id', tokenRow.service_id),
    supabase
      .from('queue_sessions')
      .select(
        'id, service_date, is_open, waiting_count, last_called_token_number, queue_status, last_updated_at'
      )
      .eq('id', tokenRow.session_id)
      .maybeSingle(),
  ]);

  if (orgResult.error || serviceResult.error || countersResult.error || sessionResult.error) {
    console.error('[getBookingConfirmationData] Related token details lookup failed:', {
      tokenId: tokenRow.id,
      org: orgResult.error?.message ?? null,
      service: serviceResult.error?.message ?? null,
      counters: countersResult.error?.message ?? null,
      session: sessionResult.error?.message ?? null,
    });
  }

  const org = orgResult.data ?? null;
  const service = serviceResult.data ?? null;
  const counters = countersResult.data ?? [];
  const session = sessionResult.data ?? null;

  const onlineCountersCount = counters.filter((c) => c.status === 'online').length;
  const counterName = tokenRow.counter_id
    ? (counters.find((c) => c.id === tokenRow.counter_id)?.name ?? null)
    : null;

  // Historical average service duration from real completed visits for this
  // service. Only trusted when enough completed visits exist.
  let historicalAverageMinutes: number | null = null;
  let completedTokenCount = 0;
  try {
    const { data: completedRows } = await supabase
      .from('tokens')
      .select('serving_started_at, completed_at')
      .eq('service_id', tokenRow.service_id)
      .eq('status', 'completed')
      .not('serving_started_at', 'is', null)
      .not('completed_at', 'is', null)
      .order('completed_at', { ascending: false })
      .limit(50);

    const rows = completedRows ?? [];
    const durations = rows
      .map((row) => {
        const startMs = Date.parse(row.serving_started_at ?? '');
        const endMs = Date.parse(row.completed_at ?? '');
        if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs < startMs) {
          return null;
        }
        return (endMs - startMs) / 60_000;
      })
      .filter((d): d is number => d !== null && d > 0);

    completedTokenCount = durations.length;
    if (completedTokenCount >= HISTORICAL_DATA_SUFFICIENCY_THRESHOLD) {
      const sum = durations.reduce((acc, value) => acc + value, 0);
      historicalAverageMinutes = Math.round((sum / completedTokenCount) * 10) / 10;
    }
  } catch {
    historicalAverageMinutes = null;
    completedTokenCount = 0;
  }

  let peopleAhead: number | null = null;
  if (tokenRow.status === 'called' || tokenRow.status === 'serving') {
    peopleAhead = 0;
  } else if (tokenRow.status === 'waiting' && session) {
    const lastCalledSeq = service
      ? parseTokenSequence(session.last_called_token_number, service.token_prefix)
      : null;
    const seqUpperBound =
      lastCalledSeq !== null && lastCalledSeq < tokenRow.sequence_number
        ? tokenRow.sequence_number - lastCalledSeq - 1
        : Math.max(0, tokenRow.sequence_number - 1);
    peopleAhead = Math.min(Math.max(0, session.waiting_count - 1), seqUpperBound);
  }

  const estimatedWaitMinutes =
    peopleAhead !== null &&
    session !== null &&
    session.is_open &&
    session.queue_status !== 'paused' &&
    onlineCountersCount > 0 &&
    service !== null &&
    service.avg_service_minutes > 0
      ? calculateEstimatedWaitMinutes({
          peopleAhead,
          avgServiceMinutes: service.avg_service_minutes,
          activeCounters: onlineCountersCount,
        })
      : null;

  const smartQueueEta: SmartQueueEta | null = session !== null
    ? computeSmartQueueEta({
        peopleAhead,
        serviceAvgMinutes: service ? service.avg_service_minutes : null,
        historicalAverageMinutes,
        completedTokenCount,
        activeCounters: onlineCountersCount > 0 ? onlineCountersCount : null,
        queueStatus: session.queue_status,
        isOpen: session.is_open,
        waitingCount: session.waiting_count,
      })
    : null;

  return {
    auth: authSummary,
    confirmation: {
      tokenId: tokenRow.id,
      sessionId: tokenRow.session_id,
      organizationId: tokenRow.organization_id,
      organizationSlug: org?.slug ?? null,
      organizationName: org?.name ?? 'Diagnostic Centre',
      organizationOrgCode: org?.org_code ?? null,
      organizationAddress: org?.address ?? null,
      organizationArea: org?.area ?? null,
      organizationCity: org?.city ?? null,
      isDemo: org?.is_demo ?? true,
      serviceId: tokenRow.service_id,
      serviceName: service?.name ?? 'Walk-in Service',
      tokenPrefix: service?.token_prefix ?? null,
      tokenNumber: tokenRow.token_number,
      status: tokenRow.status,
      passengerName: tokenRow.passenger_name,
      qrPayload: tokenRow.qr_payload,
      bookedAt: tokenRow.booked_at,
      serviceDate: session?.service_date ?? null,
      counterName,
      lastCalledTokenNumber: session?.last_called_token_number ?? null,
      peopleAhead,
      avgServiceMinutes: service?.avg_service_minutes ?? null,
      activeCountersCount: counters.length > 0 ? onlineCountersCount : null,
      estimatedWaitMinutes,
      twoAheadNotified: tokenRow.two_ahead_notified,
      sessionWaitingCount: session?.waiting_count ?? null,
      queueStatus: session?.queue_status ?? null,
      lastUpdatedAt: session?.last_updated_at ?? null,
      smartQueueEta,
    },
    requiresAuth: false,
    notFound: false,
    loadError: null,
  };
});

export async function getMyBookingsData(): Promise<MyBookingsData> {
  const unconfiguredAuth: HomeAuthSummary = {
    isConfigured: false,
    isSignedIn: false,
    userId: null,
    displayName: null,
    largeTextMode: false,
    lowDataMode: false,
    preferredLanguage: 'en',
    hasOrgAccess: false,
    phone: null,
  };

  if (!isSupabaseConfigured()) {
    return {
      auth: unconfiguredAuth,
      bookings: [],
      requiresAuth: false,
      loadError: null,
    };
  }

  await connection();

  const [auth, supabase] = await Promise.all([getAuthContext(), createSupabaseServerClient()]);
  const authSummary = toAuthSummary(auth);

  if (!auth.user) {
    return {
      auth: authSummary,
      bookings: [],
      requiresAuth: true,
      loadError: null,
    };
  }

  const [tokensResult, directory] = await Promise.all([
    supabase
      .from('tokens')
      .select(
        'id, organization_id, service_id, session_id, counter_id, passenger_name, sequence_number, token_number, status, booked_at, completed_at, cancelled_at, skipped_at'
      )
      .eq('user_id', auth.user.id)
      .order('booked_at', { ascending: false })
      .limit(50),
    loadOrganizationDirectory(supabase),
  ]);

  if (tokensResult.error) {
    console.error('[getMyBookingsData] Failed to load user bookings:', tokensResult.error.message);
    return {
      auth: authSummary,
      bookings: [],
      requiresAuth: false,
      loadError: 'Unable to load your bookings right now.',
    };
  }

  const bookings: MyBookingItem[] = (tokensResult.data ?? []).map((tokenRow) => {
    const org = directory.orgById.get(tokenRow.organization_id);
    const service = directory.serviceById.get(tokenRow.service_id);
    const serviceItem = directory.serviceItemById.get(tokenRow.service_id);
    const session = directory.sessionByServiceId.get(tokenRow.service_id);
    const isSameSession = session !== undefined && session.id === tokenRow.session_id;

    let peopleAhead: number | null = null;
    if (tokenRow.status === 'called' || tokenRow.status === 'serving') {
      peopleAhead = 0;
    } else if (tokenRow.status === 'waiting' && isSameSession && session) {
      const lastCalledSeq = service
        ? parseTokenSequence(session.last_called_token_number, service.token_prefix)
        : null;
      const seqUpperBound =
        lastCalledSeq !== null && lastCalledSeq < tokenRow.sequence_number
          ? tokenRow.sequence_number - lastCalledSeq - 1
          : Math.max(0, tokenRow.sequence_number - 1);
      peopleAhead = Math.min(Math.max(0, session.waiting_count - 1), seqUpperBound);
    }

    const estimatedWaitMinutes =
      peopleAhead !== null &&
      isSameSession &&
      serviceItem !== undefined &&
      serviceItem.isOpen &&
      serviceItem.queueStatus !== 'paused' &&
      serviceItem.onlineCountersCount > 0 &&
      serviceItem.avgServiceMinutes > 0
        ? calculateEstimatedWaitMinutes({
            peopleAhead,
            avgServiceMinutes: serviceItem.avgServiceMinutes,
            activeCounters: serviceItem.onlineCountersCount,
          })
        : null;

    return {
      id: tokenRow.id,
      organizationId: tokenRow.organization_id,
      organizationSlug: org?.slug ?? null,
      organizationName: org?.name ?? 'Diagnostic Centre',
      organizationArea: org?.area ?? null,
      organizationCity: org?.city ?? null,
      isDemo: org?.is_demo ?? true,
      serviceId: tokenRow.service_id,
      serviceName: service?.name ?? 'Walk-in Service',
      tokenPrefix: service?.token_prefix ?? null,
      tokenNumber: tokenRow.token_number,
      status: tokenRow.status,
      passengerName: tokenRow.passenger_name,
      counterName: tokenRow.counter_id
        ? (directory.counterNameById.get(tokenRow.counter_id) ?? null)
        : null,
      bookedAt: tokenRow.booked_at,
      completedAt: tokenRow.completed_at,
      cancelledAt: tokenRow.cancelled_at,
      skippedAt: tokenRow.skipped_at,
      peopleAhead,
      estimatedWaitMinutes,
    };
  });

  return {
    auth: authSummary,
    bookings,
    requiresAuth: false,
    loadError: null,
  };
}

export async function getNotificationsPageData(): Promise<NotificationsPageData> {
  const unconfiguredAuth: HomeAuthSummary = {
    isConfigured: false,
    isSignedIn: false,
    userId: null,
    displayName: null,
    largeTextMode: false,
    lowDataMode: false,
    preferredLanguage: 'en',
    hasOrgAccess: false,
    phone: null,
  };

  if (!isSupabaseConfigured()) {
    return {
      auth: unconfiguredAuth,
      notifications: [],
      notificationsEnabled: true,
      todayDhakaDate: '',
      requiresAuth: false,
      loadError: null,
    };
  }

  await connection();
  const todayDhakaDate = getCurrentDhakaDate();

  const [auth, supabase] = await Promise.all([getAuthContext(), createSupabaseServerClient()]);
  const authSummary = toAuthSummary(auth);
  const notificationsEnabled = auth.profile?.notifications_enabled ?? true;

  if (!auth.user) {
    return {
      auth: authSummary,
      notifications: [],
      notificationsEnabled,
      todayDhakaDate,
      requiresAuth: true,
      loadError: null,
    };
  }

  const { data: notificationRows, error } = await supabase
    .from('notifications')
    .select('id, token_id, organization_id, type, title, body, is_read, created_at')
    .eq('user_id', auth.user.id)
    .order('created_at', { ascending: false })
    .limit(50);

  if (error) {
    console.error('[getNotificationsPageData] Failed to load notifications:', error.message);
    return {
      auth: authSummary,
      notifications: [],
      notificationsEnabled,
      todayDhakaDate,
      requiresAuth: false,
      loadError: 'Unable to load your notifications right now.',
    };
  }

  const rawRows = notificationRows ?? [];
  const tokenIds = Array.from(
    new Set(
      rawRows
        .map((row) => row.token_id)
        .filter((id): id is string => typeof id === 'string' && id.length > 0)
    )
  );

  const tokenStatusById = new Map<string, Token['status']>();
  if (tokenIds.length > 0) {
    const { data: tokenRows, error: tokensError } = await supabase
      .from('tokens')
      .select('id, status')
      .eq('user_id', auth.user.id)
      .in('id', tokenIds);

    if (tokensError) {
      console.error(
        '[getNotificationsPageData] Failed to load token statuses:',
        tokensError.message
      );
    } else {
      for (const t of tokenRows ?? []) {
        tokenStatusById.set(t.id, t.status);
      }
    }
  }

  const notifications: NotificationsPageItem[] = rawRows.map((row) => ({
    id: row.id,
    tokenId: row.token_id,
    organizationId: row.organization_id,
    tokenStatus: row.token_id ? (tokenStatusById.get(row.token_id) ?? null) : null,
    type: row.type,
    title: row.title,
    body: row.body,
    isRead: row.is_read,
    createdAt: row.created_at,
  }));

  return {
    auth: authSummary,
    notifications,
    notificationsEnabled,
    todayDhakaDate,
    requiresAuth: false,
    loadError: null,
  };
}
