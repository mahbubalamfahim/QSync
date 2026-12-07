import { NextResponse } from 'next/server';
import {
  parseInboundCallbackJson,
  processVerifiedSubscriptionEvent,
  verifyApplinkSubscriptionCallback,
} from '@/lib/applink/subscription';

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store',
};

export async function POST(request: Request) {
  let rawBody = '';
  try {
    rawBody = await request.text();
  } catch {
    return NextResponse.json(
      {
        ok: false,
        accepted: false,
        processed: false,
        error: 'Unable to read request body.',
      },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const parsed = parseInboundCallbackJson(rawBody);
  if (!parsed.ok) {
    return NextResponse.json(
      {
        ok: false,
        accepted: false,
        processed: false,
        error: 'Invalid JSON payload.',
      },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const verification = await verifyApplinkSubscriptionCallback(request, parsed.payload);
  if (!verification.verified) {
    return NextResponse.json(
      {
        ok: false,
        accepted: false,
        processed: false,
        error:
          'Subscription callback authentication is not yet verified against AppLink specification.',
      },
      { status: 401, headers: NO_STORE_HEADERS }
    );
  }

  const processingResult = await processVerifiedSubscriptionEvent(
    { receivedAt: new Date().toISOString() },
    parsed.payload
  );

  if (!processingResult.processed) {
    return NextResponse.json(
      {
        ok: false,
        accepted: false,
        processed: false,
        error:
          'Subscription event processing is not yet implemented pending AppLink specification.',
      },
      { status: 501, headers: NO_STORE_HEADERS }
    );
  }

  return NextResponse.json(
    {
      ok: true,
      accepted: true,
      processed: true,
    },
    { status: 200, headers: NO_STORE_HEADERS }
  );
}
