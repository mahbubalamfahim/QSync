import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { processSubscriptionNotification } from '@/lib/applink/notification.mjs';
import { verifyApplinkSubscriptionCallback } from '@/lib/applink/subscription';

interface SupabaseUpsertBuilder {
  upsert: (
    data: unknown,
    options?: { onConflict?: string; ignoreDuplicates?: boolean }
  ) => Promise<unknown>;
}

interface SupabaseClient {
  from: (table: string) => SupabaseUpsertBuilder;
}

export async function POST(request: Request): Promise<Response> {
  let rawBody = '';
  try {
    rawBody = await request.text();
  } catch {
    return NextResponse.json(
      { statusCode: 'S1000', statusDetail: 'Success' },
      { status: 200 }
    );
  }

  let payload: Record<string, unknown>;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json(
      { statusCode: 'S1000', statusDetail: 'Success' },
      { status: 200 }
    );
  }

  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return NextResponse.json(
      { statusCode: 'S1000', statusDetail: 'Success' },
      { status: 200 }
    );
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  ) as unknown as SupabaseClient;

  const result = await processSubscriptionNotification(
    payload,
    supabase,
    verifyApplinkSubscriptionCallback
  );

  return NextResponse.json(result.body, { status: result.status });
}
