export interface ApplinkVerificationResult {
  verified: boolean;
  reason: 'unverified_callback_spec';
}

export interface ApplinkSubscriptionEventContext {
  receivedAt: string;
}

export interface ApplinkProcessingResult {
  processed: boolean;
}

/**
 * Safely parses an inbound JSON object without assuming the outbound AppLink
 * API schema or logging any raw payload fields, phone numbers, or credentials.
 */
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

/**
 * Isolated callback authentication hook.
 *
 * Intentionally rejects all requests until AppLink Support (Ticket
 * #2026120339000021) confirms the official inbound callback authentication
 * mechanism (headers, signature, IP allowlist, or payload credentials).
 */
export async function verifyApplinkSubscriptionCallback(
  request: Request,
  payload: Record<string, unknown>
): Promise<ApplinkVerificationResult> {
  void request;
  void payload;
  return {
    verified: false,
    reason: 'unverified_callback_spec',
  };
}

/**
 * Isolated subscription processing hook.
 *
 * Intentionally unimplemented until callback authentication and the exact
 * inbound payload contract are confirmed by AppLink Support.
 */
export async function processVerifiedSubscriptionEvent(
  context: ApplinkSubscriptionEventContext,
  payload: Record<string, unknown>
): Promise<ApplinkProcessingResult> {
  void context;
  void payload;
  // No-op: database writes remain disabled until AppLink specification is confirmed.
  return { processed: false };
}
