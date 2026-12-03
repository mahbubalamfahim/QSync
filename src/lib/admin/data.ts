import { getAuthContext, type OrgMembershipWithOrg } from '@/lib/auth/session';
import { calculateEstimatedWaitMinutes } from '@/lib/queue-math';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import type {
  CounterStatus,
  MemberRole,
  QueueActionType,
  QueueCongestionStatus,
  QueueMode,
  ServiceType,
  TokenStatus,
} from '@/types/database';

export interface AdminServiceSummary {
  id: string;
  name: string;
  serviceType: ServiceType;
  tokenPrefix: string;
  avgServiceMinutes: number;
  dailyCapacity: number;
  queueMode: QueueMode;
  isActive: boolean;
  sessionId: string | null;
  isOpen: boolean;
  lastSequence: number;
  waitingCount: number;
  heldCount: number;
  queueStatus: QueueCongestionStatus | null;
  lastCalledTokenNumber: string | null;
  onlineCountersCount: number;
  totalCountersCount: number;
  estimatedWaitMinutes: number | null;
}

export interface AdminTokenItem {
  id: string;
  serviceId: string;
  sessionId: string;
  counterId: string | null;
  tokenNumber: string;
  sequenceNumber: number;
  passengerName: string;
  status: TokenStatus;
  bookedAt: string;
}

export interface AdminCounterItem {
  id: string;
  serviceId: string;
  serviceName: string;
  name: string;
  status: CounterStatus;
  currentTokenId: string | null;
  currentToken: AdminTokenItem | null;
  canOperate: boolean;
}

export interface AdminActivityLogItem {
  id: string;
  action: QueueActionType;
  serviceName: string | null;
  counterName: string | null;
  tokenNumber: string | null;
  createdAt: string;
}

export interface AdminWorkspaceSnapshot {
  userEmail: string | null;
  activeOrg: {
    id: string;
    orgCode: string;
    name: string;
    slug: string;
    area: string;
    city: string;
    isDemo: boolean;
    role: MemberRole;
  };
  memberships: Array<{
    organizationId: string;
    orgCode: string;
    name: string;
    role: MemberRole;
    isDemo: boolean;
  }>;
  todayDhakaDate: string;
  kpis: {
    totalWaiting: number;
    inProgressCount: number;
    completedToday: number;
    onlineCounters: number;
    totalCounters: number;
    skippedOrCancelled: number;
    activeServicesCount: number;
    totalDailyCapacity: number;
  };
  overloadedServices: AdminServiceSummary[];
  services: AdminServiceSummary[];
  counters: AdminCounterItem[];
  tokens: AdminTokenItem[];
  recentActivity: AdminActivityLogItem[];
  loadError: string | null;
}

export type AdminWorkspaceResult =
  | { status: 'unconfigured' }
  | { status: 'unauthenticated' }
  | { status: 'forbidden'; userEmail: string | null }
  | { status: 'ready'; workspace: AdminWorkspaceSnapshot };

function getCurrentDhakaDate(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Dhaka',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function resolveActiveMembership(
  memberships: OrgMembershipWithOrg[],
  requestedOrgId?: string
): OrgMembershipWithOrg {
  if (requestedOrgId) {
    const matched = memberships.find((m) => m.organization_id === requestedOrgId);
    if (matched) return matched;
  }
  return memberships[0];
}

export async function getAdminWorkspaceData(
  requestedOrgId?: string
): Promise<AdminWorkspaceResult> {
  const { isConfigured, user, orgMemberships } = await getAuthContext();

  if (!isConfigured) {
    return { status: 'unconfigured' };
  }

  if (!user) {
    return { status: 'unauthenticated' };
  }

  if (orgMemberships.length === 0) {
    return { status: 'forbidden', userEmail: user.email ?? null };
  }

  const activeMembership = resolveActiveMembership(orgMemberships, requestedOrgId);
  const orgId = activeMembership.organization_id;
  const todayDhakaDate = getCurrentDhakaDate();
  const supabase = await createSupabaseServerClient();

  const [orgResult, servicesResult, countersResult, sessionsResult, assignmentsResult, logsResult] =
    await Promise.all([
      supabase
        .from('organizations')
        .select('id, org_code, name, slug, area, city, is_demo')
        .eq('id', orgId)
        .maybeSingle(),
      supabase
        .from('services')
        .select(
          'id, service_type, name, token_prefix, avg_service_minutes, daily_capacity, queue_mode, is_active'
        )
        .eq('organization_id', orgId)
        .order('name', { ascending: true }),
      supabase
        .from('counters')
        .select('id, service_id, name, status, current_token_id')
        .eq('organization_id', orgId)
        .order('name', { ascending: true }),
      supabase
        .from('queue_sessions')
        .select(
          'id, service_id, is_open, last_sequence, waiting_count, held_count, last_called_token_number, queue_status'
        )
        .eq('organization_id', orgId)
        .eq('service_date', todayDhakaDate),
      supabase
        .from('counter_staff_assignments')
        .select('counter_id')
        .eq('organization_id', orgId)
        .eq('user_id', user.id)
        .eq('is_active', true),
      supabase
        .from('queue_activity_logs')
        .select('id, service_id, counter_id, action, metadata, created_at')
        .eq('organization_id', orgId)
        .order('created_at', { ascending: false })
        .limit(20),
    ]);

  const queryError =
    orgResult.error ||
    servicesResult.error ||
    countersResult.error ||
    sessionsResult.error ||
    assignmentsResult.error ||
    logsResult.error;

  if (queryError) {
    console.error('[getAdminWorkspaceData] Failed to load admin workspace:', queryError.message);
  }

  const sessionRows = sessionsResult.data ?? [];
  const sessionIds = sessionRows.map((s) => s.id);

  let tokenRows: Array<{
    id: string;
    service_id: string;
    session_id: string;
    counter_id: string | null;
    token_number: string;
    sequence_number: number;
    passenger_name: string;
    status: TokenStatus;
    booked_at: string;
  }> = [];

  if (sessionIds.length > 0) {
    const tokensResult = await supabase
      .from('tokens')
      .select(
        'id, service_id, session_id, counter_id, token_number, sequence_number, passenger_name, status, booked_at'
      )
      .eq('organization_id', orgId)
      .in('session_id', sessionIds)
      .order('sequence_number', { ascending: true });

    if (tokensResult.error) {
      console.error('[getAdminWorkspaceData] Failed to load today tokens:', tokensResult.error.message);
    } else {
      tokenRows = tokensResult.data ?? [];
    }
  }

  const orgRow = orgResult.data;
  const serviceRows = servicesResult.data ?? [];
  const counterRows = countersResult.data ?? [];
  const assignedCounterIds = new Set((assignmentsResult.data ?? []).map((a) => a.counter_id));

  const serviceNameById = new Map(serviceRows.map((s) => [s.id, s.name]));
  const counterNameById = new Map(counterRows.map((c) => [c.id, c.name]));
  const sessionByServiceId = new Map(sessionRows.map((s) => [s.service_id, s]));

  const tokens: AdminTokenItem[] = tokenRows.map((t) => ({
    id: t.id,
    serviceId: t.service_id,
    sessionId: t.session_id,
    counterId: t.counter_id,
    tokenNumber: t.token_number,
    sequenceNumber: t.sequence_number,
    passengerName: t.passenger_name,
    status: t.status,
    bookedAt: t.booked_at,
  }));
  const tokenById = new Map(tokens.map((t) => [t.id, t]));

  const counters: AdminCounterItem[] = counterRows.map((c) => ({
    id: c.id,
    serviceId: c.service_id,
    serviceName: serviceNameById.get(c.service_id) ?? 'Service',
    name: c.name,
    status: c.status,
    currentTokenId: c.current_token_id,
    currentToken: c.current_token_id ? (tokenById.get(c.current_token_id) ?? null) : null,
    canOperate:
      activeMembership.role === 'org_admin' || assignedCounterIds.has(c.id),
  }));

  const services: AdminServiceSummary[] = serviceRows.map((s) => {
    const serviceCounters = counters.filter((c) => c.serviceId === s.id);
    const onlineCountersCount = serviceCounters.filter((c) => c.status === 'online').length;
    const session = sessionByServiceId.get(s.id) ?? null;

    const canCalcWait =
      s.is_active &&
      s.queue_mode === 'walk_in' &&
      session !== null &&
      session.is_open &&
      session.queue_status !== 'paused' &&
      onlineCountersCount > 0 &&
      s.avg_service_minutes > 0;

    return {
      id: s.id,
      name: s.name,
      serviceType: s.service_type,
      tokenPrefix: s.token_prefix,
      avgServiceMinutes: s.avg_service_minutes,
      dailyCapacity: s.daily_capacity,
      queueMode: s.queue_mode,
      isActive: s.is_active,
      sessionId: session?.id ?? null,
      isOpen: session?.is_open ?? false,
      lastSequence: session?.last_sequence ?? 0,
      waitingCount: session?.waiting_count ?? 0,
      heldCount: session?.held_count ?? 0,
      queueStatus: session?.queue_status ?? null,
      lastCalledTokenNumber: session?.last_called_token_number ?? null,
      onlineCountersCount,
      totalCountersCount: serviceCounters.length,
      estimatedWaitMinutes: canCalcWait
        ? calculateEstimatedWaitMinutes({
            peopleAhead: session.waiting_count,
            avgServiceMinutes: s.avg_service_minutes,
            activeCounters: onlineCountersCount,
          })
        : null,
    };
  });

  const overloadedServices = services.filter(
    (s) => s.queueStatus === 'busy' || (s.waitingCount >= 8 && s.onlineCountersCount <= 1)
  );

  const recentActivity: AdminActivityLogItem[] = (logsResult.data ?? []).map((log) => {
    const meta =
      log.metadata && typeof log.metadata === 'object' && !Array.isArray(log.metadata)
        ? (log.metadata as Record<string, unknown>)
        : {};
    return {
      id: log.id,
      action: log.action,
      serviceName: log.service_id ? (serviceNameById.get(log.service_id) ?? null) : null,
      counterName: log.counter_id ? (counterNameById.get(log.counter_id) ?? null) : null,
      tokenNumber: typeof meta.token_number === 'string' ? meta.token_number : null,
      createdAt: log.created_at,
    };
  });

  const totalWaiting = services.reduce((sum, s) => sum + s.waitingCount, 0);
  const inProgressCount = tokens.filter(
    (t) => t.status === 'called' || t.status === 'serving'
  ).length;
  const completedToday = tokens.filter((t) => t.status === 'completed').length;
  const skippedOrCancelled = tokens.filter(
    (t) => t.status === 'skipped' || t.status === 'cancelled'
  ).length;
  const onlineCounters = counters.filter((c) => c.status === 'online').length;
  const activeServices = services.filter((s) => s.isActive);

  return {
    status: 'ready',
    workspace: {
      userEmail: user.email ?? null,
      activeOrg: {
        id: orgId,
        orgCode: orgRow?.org_code ?? activeMembership.organization?.org_code ?? orgId,
        name: orgRow?.name ?? activeMembership.organization?.name ?? 'Diagnostic Centre',
        slug: orgRow?.slug ?? '',
        area: orgRow?.area ?? '',
        city: orgRow?.city ?? '',
        isDemo: orgRow?.is_demo ?? activeMembership.organization?.is_demo ?? true,
        role: activeMembership.role,
      },
      memberships: orgMemberships.map((m) => ({
        organizationId: m.organization_id,
        orgCode: m.organization?.org_code ?? m.organization_id,
        name: m.organization?.name ?? 'Diagnostic Centre',
        role: m.role,
        isDemo: m.organization?.is_demo ?? true,
      })),
      todayDhakaDate,
      kpis: {
        totalWaiting,
        inProgressCount,
        completedToday,
        onlineCounters,
        totalCounters: counters.length,
        skippedOrCancelled,
        activeServicesCount: activeServices.length,
        totalDailyCapacity: activeServices.reduce((sum, s) => sum + s.dailyCapacity, 0),
      },
      overloadedServices,
      services,
      counters,
      tokens,
      recentActivity,
      loadError: queryError ? 'Some workspace data could not be loaded.' : null,
    },
  };
}
