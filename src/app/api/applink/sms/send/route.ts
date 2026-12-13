import { NextResponse } from 'next/server';
import { sendApplinkSms, isApplinkSmsConfigured, normalizeBangladeshiPhone } from '@/lib/applink/sms';
import { getAuthContext } from '@/lib/auth/session';

interface SendSmsRequestBody {
  to: string;
  message: string;
}

/**
 * POST /api/applink/sms/send
 * Server-side endpoint to send an SMS via AppLink.
 * Expects JSON body: { to: string, message: string }
 * Requires authentication. Never exposes AppLink credentials to the client.
 */
export async function POST(request: Request): Promise<Response> {
  // Require authentication - only signed-in users can send SMS
  const auth = await getAuthContext();
  if (!auth.user) {
    return NextResponse.json(
      { ok: false, error: 'Authentication required to send SMS.' },
      { status: 401 }
    );
  }

  if (!isApplinkSmsConfigured()) {
    return NextResponse.json(
      { ok: false, error: 'SMS service is not configured on the server.' },
      { status: 503 }
    );
  }

  let body: SendSmsRequestBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Invalid JSON request body.' },
      { status: 400 }
    );
  }

  const { to, message } = body;

  if (!to || typeof to !== 'string') {
    return NextResponse.json(
      { ok: false, error: 'Recipient phone number is required.' },
      { status: 400 }
    );
  }

  if (!message || typeof message !== 'string' || message.trim().length === 0) {
    return NextResponse.json(
      { ok: false, error: 'Message text is required.' },
      { status: 400 }
    );
  }

  const normalizedPhone = normalizeBangladeshiPhone(to);
  if (normalizedPhone === null) {
    return NextResponse.json(
      {
        ok: false,
        error:
          'Invalid phone number. Use Bangladeshi mobile format (e.g., +8801712345678 or 01712345678).',
      },
      { status: 400 }
    );
  }

  const result = await sendApplinkSms({
    message: message.trim(),
    destinationAddresses: [normalizedPhone],
  });

  if (!result.ok) {
    return NextResponse.json(
      { ok: false, error: result.error || 'SMS sending failed.' },
      { status: 502 }
    );
  }

  return NextResponse.json({
    ok: true,
    messageId: result.requestId,
  });
}
