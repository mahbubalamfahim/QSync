import { NextResponse } from 'next/server';

const RELAY_URL = process.env.RELAY_URL;
const RELAY_SHARED_SECRET = process.env.RELAY_SHARED_SECRET;

interface SubscriptionQueryResponse {
  ok: boolean;
  baseSize?: string;
  version?: string;
  statusCode?: string | null;
  statusDetail?: string | null;
  requestId?: string | null;
  error?: string | null;
}

/**
 * POST /api/applink/subscription/query
 * Server-side endpoint to query subscription base info via AppLink.
 * Expects JSON body: {} (empty, no body fields required)
 * Requires authentication via RELAY_SHARED_SECRET. Never exposes
 * AppLink credentials to the client.
 * Routes through the SMS relay (RELAY_URL) which holds AppLink credentials.
 */
export async function POST(request: Request): Promise<Response> {
  // Require authentication - only signed-in / relay-authenticated users can query
  const relaySecret = process.env.RELAY_SHARED_SECRET;
  if (!relaySecret) {
    return NextResponse.json(
      { ok: false, error: 'Subscription query service is not configured on the server.' },
      { status: 503 }
    );
  }

  const authHeader = request.headers.get('authorization');
  const expected = `Bearer ${relaySecret}`;
  if (!authHeader || authHeader !== expected) {
    return NextResponse.json(
      { ok: false, error: 'Authentication required to query subscription.' },
      { status: 401 }
    );
  }

  const relayUrl = process.env.RELAY_URL;
  if (!relayUrl) {
    return NextResponse.json(
      { ok: false, error: 'Relay URL is not configured on the server.' },
      { status: 503 }
    );
  }

  try {
    const response = await fetch(`${relayUrl}/v1/subscription/query-base`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json;charset=utf-8',
        Authorization: `Bearer ${relaySecret}`,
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
      typeof responseData?.statusCode === 'string'
        ? responseData.statusCode
        : null;
    const statusDetail =
      typeof responseData?.statusDetail === 'string'
        ? responseData.statusDetail
        : null;
    const requestId =
      typeof responseData?.requestId === 'string'
        ? responseData.requestId
        : null;

    const acceptedByGateway = response.ok && statusCode === 'S1000';

    return NextResponse.json(
      {
        ok: acceptedByGateway,
        baseSize: responseData?.baseSize ?? null,
        version: responseData?.version ?? null,
        statusCode,
        statusDetail,
        requestId,
        error: acceptedByGateway
          ? null
          : statusDetail || `AppLink subscription query failed (HTTP ${response.status})`,
      },
      { status: acceptedByGateway ? 200 : 502 }
    );
  } catch (error) {
    const messageText =
      error instanceof Error ? error.message : 'Failed to reach AppLink subscription query API via relay.';
    return NextResponse.json(
      { ok: false, error: messageText },
      { status: 502 }
    );
  }
}
