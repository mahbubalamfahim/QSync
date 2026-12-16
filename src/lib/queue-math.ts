import type { QueueCongestionStatus, TokenStatus } from '@/types/database';

/**
 * Validated token status transitions matching the database trigger
 * `private.enforce_token_status_transition()`.
 */
export const ALLOWED_TOKEN_TRANSITIONS: Record<TokenStatus, readonly TokenStatus[]> = {
  waiting: ['called', 'serving', 'held', 'skipped', 'cancelled'],
  called: ['serving', 'held', 'completed', 'skipped', 'cancelled'],
  serving: ['completed', 'held', 'skipped'],
  held: ['called', 'serving', 'skipped', 'cancelled'],
  completed: [],
  skipped: [],
  cancelled: [],
};

export function canTransitionTokenStatus(from: TokenStatus, to: TokenStatus): boolean {
  if (from === to) return true;
  return ALLOWED_TOKEN_TRANSITIONS[from].includes(to);
}

/**
 * Minimum number of completed visits with real service durations required
 * before a historical average is trusted over the service's configured
 * average service duration. Below this threshold a clearly-labeled basic
 * estimate is used instead.
 */
export const HISTORICAL_DATA_SUFFICIENCY_THRESHOLD = 3;

export type QueueLoad = 'low' | 'moderate' | 'high' | 'paused';

export interface SmartQueueEta {
  estimatedWaitMinutes: number | null;
  /** Current queue load: 'low' | 'moderate' | 'high' | 'paused'. */
  queueLoad: QueueLoad;
  confidence: 'high' | 'medium' | 'low';
  /** Human-readable explanation of how the estimate was derived. */
  explanation: string;
  /** True when the estimate is based on real completed-visit durations. */
  usesHistoricalAverage: boolean;
  /** The historical average duration in minutes (null when insufficient data). */
  historicalAverageMinutes: number | null;
  /** Number of completed visits used for the historical average. */
  completedTokenCount: number;
}

/**
 * Transparent, deterministic waiting-time calculation.
 * Never uses AI prediction. Uses queue length, avg service time, and active counters.
 */
export function calculateEstimatedWaitMinutes(params: {
  peopleAhead: number;
  avgServiceMinutes: number;
  activeCounters: number;
}): number {
  const people = Math.max(0, params.peopleAhead);
  if (people === 0) return 0;
  const avgService = Math.max(1, params.avgServiceMinutes);
  const counters = Math.max(1, params.activeCounters);
  return Math.ceil((people * avgService) / counters);
}

/**
 * Computes a Smart Queue ETA from real queue data.
 *
 * - Uses the historical average service duration (from completed visits) only
 *   when at least HISTORICAL_DATA_SUFFICIENCY_THRESHOLD completed visits exist;
 *   otherwise falls back to the service's configured average (labeled basic).
 * - Never fabricates historical data and never claims AI prediction.
 * - Handles empty queues, paused counters, missing durations, and missing
 *   counter information.
 */
export function computeSmartQueueEta(params: {
  peopleAhead: number | null;
  serviceAvgMinutes: number | null;
  historicalAverageMinutes: number | null;
  completedTokenCount: number;
  activeCounters: number | null;
  queueStatus: QueueCongestionStatus | null;
  isOpen: boolean | null;
  waitingCount: number | null;
}): SmartQueueEta {
  const {
    peopleAhead,
    serviceAvgMinutes,
    historicalAverageMinutes,
    completedTokenCount,
    activeCounters,
    queueStatus,
    isOpen,
    waitingCount,
  } = params;

  const counters = activeCounters !== null && activeCounters > 0 ? activeCounters : 1;
  const usesHistorical = historicalAverageMinutes !== null;
  const avgMinutes = usesHistorical ? historicalAverageMinutes : serviceAvgMinutes;

  const paused = queueStatus === 'paused' || isOpen === false;

  let queueLoad: QueueLoad = 'low';
  if (paused) {
    queueLoad = 'paused';
  } else if (waitingCount !== null && waitingCount > 0) {
    const loadFactor = waitingCount / counters;
    if (loadFactor <= 2) queueLoad = 'low';
    else if (loadFactor <= 5) queueLoad = 'moderate';
    else queueLoad = 'high';
  } else {
    queueLoad = 'low';
  }

  let estimatedWaitMinutes: number | null = null;
  if (!paused && peopleAhead !== null && avgMinutes !== null) {
    estimatedWaitMinutes = calculateEstimatedWaitMinutes({
      peopleAhead: Math.max(0, peopleAhead),
      avgServiceMinutes: avgMinutes,
      activeCounters: counters,
    });
  }

  let confidence: 'high' | 'medium' | 'low' = 'low';
  if (paused || avgMinutes === null || counters <= 0) {
    confidence = 'low';
  } else if (usesHistorical) {
    confidence = 'high';
  } else {
    confidence = 'medium';
  }

  let explanation = '';
  if (paused) {
    explanation = 'The queue is currently paused, so no wait estimate is available.';
  } else if (peopleAhead === 0) {
    explanation = "It's your turn — you should be called shortly.";
  } else if (estimatedWaitMinutes === null) {
    explanation = 'Unable to estimate the wait: service duration or counter information is missing.';
  } else {
    const source = usesHistorical
      ? `real service history (${completedTokenCount} completed visits)`
      : 'standard service duration';
    explanation = `Based on ${peopleAhead} person${peopleAhead === 1 ? '' : 's'} ahead and an average service time of ${avgMinutes} minute${avgMinutes === 1 ? '' : 's'} per visit across ${counters} active counter${counters === 1 ? '' : 's'} (${source}).`;
  }

  return {
    estimatedWaitMinutes,
    queueLoad,
    confidence,
    explanation,
    usesHistoricalAverage: usesHistorical,
    historicalAverageMinutes: usesHistorical ? historicalAverageMinutes : null,
    completedTokenCount,
  };
}

/**
 * Formats an ISO timestamp to Dhaka local time.
 */
export function formatDhakaTime(isoTimestamp: string | null): string | null {
  if (!isoTimestamp) return null;
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Dhaka',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

/**
 * Computes the estimated arrival time label.
 *
 * Uses the fresher of lastUpdatedAt or renderedAtIso as the base time so the
 * estimated arrival is never earlier than the most recent data update.
 */
export function computeArrivalTimeLabel(
  renderedAtIso: string | null,
  lastUpdatedAt: string | null,
  estimatedWaitMinutes: number | null
): string | null {
  if (estimatedWaitMinutes === null) return null;
  const baseIso = lastUpdatedAt ?? renderedAtIso;
  if (!baseIso) return null;
  const baseMs = Date.parse(baseIso);
  if (!Number.isFinite(baseMs)) return null;
  return formatDhakaTime(new Date(baseMs + estimatedWaitMinutes * 60_000).toISOString());
}

/**
 * Computes the smart queue alert message from current confirmation state.
 *
 * Ensures the alert reflects the current queue position, not a stale
 * historical twoAheadNotified flag.
 */
export function computeSmartQueueAlertMessage(confirmation: {
  status: string;
  peopleAhead: number | null;
  twoAheadNotified: boolean;
}): string {
  if (confirmation.peopleAhead === 0) {
    return "It's your turn — you should be called shortly.";
  }
  if (confirmation.twoAheadNotified && confirmation.peopleAhead !== null) {
    return '2-people-ahead alert triggered for your token.';
  }
  if (
    confirmation.peopleAhead !== null &&
    confirmation.peopleAhead <= 2 &&
    confirmation.status === 'waiting'
  ) {
    return '2 or fewer people remain ahead of your token.';
  }
  return 'You will be notified automatically when 2 people remain ahead.';
}
