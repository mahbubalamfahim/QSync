import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { buildRelayUrl } from '@/lib/applink/relayUrl';

const RELAY_URL = process.env.RELAY_URL;
const RELAY_SHARED_SECRET = process.env.RELAY_SHARED_SECRET;

interface SubscriptionQueryResponse {
  ok: boolean;
  baseSize?: string | null;
  version?: string | null;
  statusCode?: string | null;
  statusDetail?: string | null;
  requestId?: string | null;
  error?: string | null;
}

/**
 * POST /api/applink/subscription/query
 * Server-side endpoint to query subscription base info via AppLink.
 *
 * Authentication: the signed-in user's Supabase session (session cookie).
 * The browser never sends RELAY_SHARED_SECRET or AppLink credentials.
 * The route calls the SMS relay server-side; the relay holds AppLink
 * credentials in its own environment and calls the AppLink gateway.
 * Expects JSON body: {} (empty, no body fields required).
 */
export async function POST(): Promise<Response> {
  // Authenticate the signed-in user via Supabase session (server-side cookies).
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json(
      { ok: false, error: 'Authentication required to query subscription.' },
      { status: 401 }
    );
  }

  if (!RELAY_URL) {
    return NextResponse.json(
      { ok: false, error: 'Subscription query service is not configured on the server.' },
      { status: 503 }
    );
  }

  if (!RELAY_SHARED_SECRET) {
    return NextResponse.json(
      { ok: false, error: 'Subscription query service is not configured on the server.' },
      { status: 503 }
    );
  }

  try {
    const response = await fetch(buildRelayUrl(RELAY_URL, '/v1/subscription/query-base'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json;charset=utf-8',
        Authorization: `Bearer ${RELAY_SHARED_SECRET}`,
      },
      body: JSON.stringify({}),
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
    const baseSize =
      typeof responseData?.baseSize === 'string' ? responseData.baseSize : null;
    const version =
      typeof responseData?.version === 'string' ? responseData.version : null;

    const acceptedByGateway = response.ok && statusCode === 'S1000';

    const result: SubscriptionQueryResponse = {
      ok: acceptedByGateway,
      baseSize,
      version,
      statusCode,
      statusDetail,
      requestId,
      error: acceptedByGateway
        ? null
        : statusDetail || `AppLink subscription query failed (HTTP ${response.status})`,
    };

    return NextResponse.json(result, { status: acceptedByGateway ? 200 : 502 });
  } catch (error) {
    const messageText =
      error instanceof Error ? error.message : 'Failed to reach AppLink subscription query API via relay.';
    return NextResponse.json(
      { ok: false, error: messageText },
      { status: 502 }
    );
  }
}
