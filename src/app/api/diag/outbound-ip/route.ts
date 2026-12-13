import { NextResponse } from 'next/server';
import { getAuthContext } from '@/lib/auth/session';

/**
 * GET /api/diag/outbound-ip
 *
 * Diagnostic endpoint that returns the outbound public IP address as seen
 * from the server making this request. Requires authentication.
 *
 * This is used to determine the outbound IP that AppLink sees when QSync
 * makes outbound API calls, so it can be added to AppLink's IP allowlist.
 */
export async function GET(): Promise<Response> {
  // Require authentication - only signed-in users can check outbound IP
  const auth = await getAuthContext();
  if (!auth.user) {
    return NextResponse.json(
      { ok: false, error: 'Authentication required.' },
      { status: 401 }
    );
  }

  try {
    const response = await fetch('https://api.ipify.org', {
      method: 'GET',
      headers: { Accept: 'text/plain' },
      cache: 'no-store',
    });

    if (!response.ok) {
      return NextResponse.json(
        { ok: false, error: `Upstream request failed with status ${response.status}` },
        { status: 502 }
      );
    }

    const ip = await response.text();
    const trimmedIp = ip.trim();

    // Validate that the response looks like an IP address
    const ipRegex = /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
    if (!ipRegex.test(trimmedIp)) {
      return NextResponse.json(
        { ok: false, error: 'Unexpected response format from IP lookup service.' },
        { status: 502 }
      );
    }

    return NextResponse.json({
      ok: true,
      ip: trimmedIp,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Failed to reach IP lookup service.' },
      { status: 502 }
    );
  }
}
