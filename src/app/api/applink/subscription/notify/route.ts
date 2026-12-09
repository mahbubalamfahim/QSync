import { z } from 'zod';
import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const subscriberNotificationSchema = z.object({
  timeStamp: z.string().min(1),
  version: z.string().min(1),
  applicationId: z.string().min(1),
  password: z.string().min(1),
  subscriberId: z.string().min(1),
  frequency: z.enum(['daily', 'weekly', 'monthly', 'yearly']),
  status: z.enum(['REGISTERED', 'UNREGISTERED', 'TRIAL', 'INITIAL', 'REG_PENDING', 'TEMPORARY_BLOCKED']),
});

const APP_ID = process.env.APPLINK_APPLICATION_ID;
const APP_PASSWORD = process.env.APPLINK_PASSWORD;

const ACK = { statusCode: 'S1000', statusDetail: 'Success' };

function redactPassword(payload: Record<string, unknown>): Record<string, unknown> {
  if (!payload || typeof payload !== 'object') {
    return payload as Record<string, unknown>;
  }
  const result = { ...payload };
  delete result.password;
  return result;
}

function computeFingerprint(payload: any): string {
  const crypto = require('crypto');
  return crypto.createHash('sha256').update(
    payload.subscriberId + '|' + payload.status + '|' + payload.timeStamp
  ).digest('hex');
}

export async function POST(request: Request) {
  let rawBody = '';
  try {
    rawBody = await request.text();
  } catch {
    return NextResponse.json({ statusCode: 'S1000', statusDetail: 'Success' }, { status: 200 });
  }

  let payload: Record<string, unknown>;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ statusCode: 'S1000', statusDetail: 'Success' }, { status: 200 });
  }

  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return NextResponse.json({ statusCode: 'S1000', statusDetail: 'Success' }, { status: 200 });
  }

  const validated = subscriberNotificationSchema.safeParse(payload);
  if (!validated.success) {
    return NextResponse.json({ statusCode: 'S1000', statusDetail: 'Success' }, { status: 200 });
  }

  // Credential check - must not silently bypass
  if (!APP_ID || !APP_PASSWORD) {
    console.error('[AppLink] Missing APPLINK credentials');
    return NextResponse.json({ statusCode: 'S1000', statusDetail: 'Success' }, { status: 200 });
  }

  if (APP_ID && validated.data.applicationId !== APP_ID) {
    return NextResponse.json({ statusCode: 'S1000', statusDetail: 'Success' }, { status: 200 });
  }

  if (APP_PASSWORD && validated.data.password !== APP_PASSWORD) {
    return NextResponse.json({ statusCode: 'S1000', statusDetail: 'Success' }, { status: 200 });
  }

  // Only process REGISTERED and UNREGISTERED events
  if (!['REGISTERED', 'UNREGISTERED'].includes(validated.data.status)) {
    return NextResponse.json({ statusCode: 'S1000', statusDetail: 'Success' }, { status: 200 });
  }

  const fingerprint = computeFingerprint(validated.data);

  // Persist event using service-role Supabase client
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  try {
    await supabase
      .from('public.app_link_subscription_events')
      .insert({
        subscriber_id: validated.data.subscriberId,
        status: validated.data.status,
        payload: redactPassword(validated.data),
        fingerprint,
        created_at: new Date().toISOString(),
      })
      .onConflict('fingerprint')
      .ignore();
  } catch (err) {
    console.error('[AppLink] DB persistence error:', err);
    // Per contract: never return S1000 when persistence fails
    return NextResponse.json(
      { statusCode: '500', statusDetail: 'PersistenceError' },
      { status: 500 }
    );
  }

  await processSubscriptionEvent(validated.data);

  return NextResponse.json({ statusCode: 'S1000', statusDetail: 'Success' }, { status: 200 });
}