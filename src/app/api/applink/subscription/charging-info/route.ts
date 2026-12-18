import { NextResponse } from 'next/server';
import { buildRelayUrl } from '@/lib/applink/relayUrl';
import { normalizeBangladeshiPhone, formatApplinkAddress } from '@/lib/applink/sms';
import { getAuthContext } from '@/lib/auth/session';

const RELAY_URL = process.env.RELAY_URL;
const RELAY_SHARED_SECRET = process.env.RELAY_SHARED_SECRET;

interface DestinationResult {
  subscriberId?: string | null;
  subscriptionStatus?: string | null;
  statusCode?: string | null;
  statusDetail?: string | null;
}

interface SubscriptionChargingInfoResponse {
  ok: boolean;
  destinationResponses?: DestinationResult[];
  statusCode?: string | null;
  statusDetail?: string | null;
  requestId?: string | null;
  error?: string | null;
}

/**
 * Mask a subscriber ID for safe display in logs and UI.
 * Shows only the last 4 digits of the phone portion.
 */
function maskSubscriberId(subscriberId: string | null): string {
  if (!subscriberId) {
    return 'unknown';
  }
  const digits = String(subscriberId).replace(/\D/g, '');
  if (digits.length <= 4) {
    return '••••';
  }
  return `tel:••••••••••${digits.slice(-4)}`;
}

const VALID_SUBSCRIPTION_STATUSES = new Set([
  'REGISTERED',
  'UNREGISTERED',
  'INITIAL',
  'REG_PENDING',
  'TRIAL',
  'TEMPORARY_BLOCKED',
]);

/**
 * POST /api/applink/subscription/charging-info
 * Server-side endpoint to check the signed-in user's subscription charging
 * status via AppLink's getSubscriberChargingInfo endpoint.
 *
 * Authentication: the signed-in user's Supabase session (session cookie).
 * The browser never sends RELAY_SHARED_SECRET or AppLink credentials.
 * The route calls the SMS relay server-side; the relay holds AppLink
 * credentials in its own environment and calls the AppLink gateway.
 * Expects JSON body: {} (empty, uses the signed-in user's saved phone number).
 */
export async function POST(_request: Request): Promise<Response> {
  // Authenticate the signed-in user via Supabase session (server-side cookies).
  const { isConfigured, user, profile } = await getAuthContext();

  if (!isConfigured || !user) {
    return NextResponse.json(
      { ok: false, error: 'Authentication required to check subscription status.' },
      { status: 401 }
    );
  }

  if (!RELAY_URL) {
    return NextResponse.json(
      { ok: false, error: 'Subscription charging info service is not configured on the server.' },
      { status: 503 }
    );
  }

  if (!RELAY_SHARED_SECRET) {
    return NextResponse.json(
      { ok: false, error: 'Subscription charging info service is not configured on the server.' },
      { status: 503 }
    );
  }

  // Use the user's saved phone number as the subscriber ID.
  const phone = profile?.phone ?? null;
  if (!phone) {
    return NextResponse.json(
      {
        ok: false,
        error: 'No phone number on file. Please add a phone number to your profile before checking subscription status.',
        destinationResponses: [],
      },
      { status: 400 }
    );
  }

  const normalizedPhone = normalizeBangladeshiPhone(phone);
  if (normalizedPhone === null) {
    return NextResponse.json(
      {
        ok: false,
        error: 'Invalid phone number on file. Please update your phone number.',
        destinationResponses: [],
      },
      { status: 400 }
    );
  }

  const subscriberId = formatApplinkAddress(normalizedPhone);

  try {
    const response = await fetch(buildRelayUrl(RELAY_URL, '/v1/subscription/get-subscriber-charging-info'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json;charset=utf-8',
        Authorization: `Bearer ${RELAY_SHARED_SECRET}`,
      },
      body: JSON.stringify({
        subscriberIds: [subscriberId],
      }),
      cache: 'no-store',
    });

    let responseData: Record<string, unknown> | null = null;
    try {
      const json: unknown = await response.json();
      if (json && typeof json === 'object' && !Array.isArray(json)) {
        responseData = json as Record<string, unknown>;
      }
    } catch {
      responseData = null;
    }

    const statusCode =
      typeof responseData?.statusCode === 'string' ? responseData.statusCode : null;
    const statusDetail =
      typeof responseData?.statusDetail === 'string' ? responseData.statusDetail : null;
    const requestId =
      typeof responseData?.requestId === 'string' ? responseData.requestId : null;

    const destinationResponses: DestinationResult[] = [];

    const rawResponses = Array.isArray(responseData?.destinationResponses) ? responseData.destinationResponses : [];
    for (const entry of rawResponses) {
      const subId = typeof entry?.subscriberId === 'string' ? entry.subscriberId : null;
      const status = typeof entry?.subscriptionStatus === 'string' ? entry.subscriptionStatus : null;
      const entryStatusCode = typeof entry?.statusCode === 'string' ? entry.statusCode : null;
      const entryStatusDetail = typeof entry?.statusDetail === 'string' ? entry.statusDetail : null;

      // Normalize any unknown status to TEMPORARY_BLOCKED for safe handling.
      const normalizedStatus = VALID_SUBSCRIPTION_STATUSES.has(status ?? '') ? status : null;

      destinationResponses.push({
        subscriberId: maskSubscriberId(subId),
        subscriptionStatus: normalizedStatus ?? (status ?? null),
        statusCode: entryStatusCode,
        statusDetail: entryStatusDetail,
      });
    }

    const acceptedByGateway = response.ok && statusCode === 'S1000';

    const result: SubscriptionChargingInfoResponse = {
      ok: acceptedByGateway,
      destinationResponses,
      statusCode,
      statusDetail,
      requestId,
      error: acceptedByGateway
        ? null
        : statusDetail || `AppLink subscription charging info failed (HTTP ${response.status})`,
    };

    return NextResponse.json(result, { status: acceptedByGateway ? 200 : 502 });
  } catch (error) {
    const messageText =
      error instanceof Error ? error.message : 'Failed to reach AppLink subscription charging info API via relay.';
    return NextResponse.json(
      { ok: false, error: messageText, destinationResponses: [] },
      { status: 502 }
    );
  }
}
