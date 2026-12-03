import type {
  OrganizationDetailsItem,
  OrganizationDetailsServiceItem,
} from '@/lib/home/data';

export const BOOKING_SELECTION_STORAGE_KEY = 'qsync:booking-selection:v1';

export interface BookingSelectionDraft {
  organizationId: string;
  organizationSlug: string;
  organizationName: string;
  serviceId: string;
  serviceName: string;
  tokenPrefix: string;
  savedAt: string;
}

export type ServiceSelectionValidationResult =
  | { ok: true; service: OrganizationDetailsServiceItem }
  | { ok: false; reason: string };

/**
 * Validates that the chosen service belongs to the current organization,
 * is active, supports walk-in booking, and still has open capacity today.
 */
export function validateOrganizationServiceSelection(
  organization: OrganizationDetailsItem,
  serviceId: string | null | undefined
): ServiceSelectionValidationResult {
  const normalizedId = typeof serviceId === 'string' ? serviceId.trim() : '';
  if (!normalizedId) {
    return {
      ok: false,
      reason: 'Select an active walk-in diagnostic service to continue.',
    };
  }

  const service = organization.services.find((item) => item.id === normalizedId);
  if (!service || service.organizationId !== organization.id || !service.isActive) {
    return {
      ok: false,
      reason: 'The selected service does not belong to this centre or is no longer active.',
    };
  }

  if (service.queueMode !== 'walk_in') {
    return {
      ok: false,
      reason: 'Scheduled fixed-slot appointments are deferred to Phase 2. Please choose a walk-in service.',
    };
  }

  if (!service.hasLiveSession || !service.isOpen) {
    return {
      ok: false,
      reason: `${service.name} is not accepting walk-in tokens right now.`,
    };
  }

  if (service.tokensLeft !== null && service.tokensLeft <= 0) {
    return {
      ok: false,
      reason: `${service.name} has reached today's daily walk-in token capacity.`,
    };
  }

  return { ok: true, service };
}
