import type { TokenStatus } from '@/types/database';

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
