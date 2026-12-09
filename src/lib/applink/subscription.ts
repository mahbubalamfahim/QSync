import { verifyApplinkSubscriptionCallback, processVerifiedSubscriptionEvent } from './subscription.mjs';

export interface ApplinkVerificationResult {
  verified: boolean;
  reason: 'verified' | 'authentication_failed' | 'missing_server_credentials';
}

export interface ApplinkSubscriptionEventContext {
  receivedAt: string;
}

export interface ApplinkProcessingResult {
  processed: boolean;
}

export { verifyApplinkSubscriptionCallback, processVerifiedSubscriptionEvent };

export function parseInboundCallbackJson(
  rawBody: string
): { ok: true; payload: Record<string, unknown> } | { ok: false } {
  if (!rawBody.trim()) {
    return { ok: false };
  }

  try {
    const parsed: unknown = JSON.parse(rawBody);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false };
    }
    return { ok: true, payload: parsed as Record<string, unknown> };
  } catch {
    return { ok: false };
  }
}
