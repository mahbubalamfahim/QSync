import { createClient } from '@supabase/supabase-js';

export interface SubscriptionEvent {
  /** Masked subscriber reference (only the last digits are shown). */
  subscriberId: string;
  status: string;
  createdAt: string;
}

/**
 * Fetches the most recent AppLink subscription notification events.
 *
 * Reads via the service-role key because `app_link_subscription_events` has
 * RLS enabled with no client-facing policies. This function is server-only and
 * must never be called from the browser. Subscriber references are masked so
 * no personal phone numbers are exposed to the UI.
 *
 * Returns an empty array when the server is not configured or the read fails,
 * so the UI degrades gracefully instead of surfacing an error.
 */
export async function getRecentSubscriptionEvents(
  limit = 10
): Promise<SubscriptionEvent[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceRoleKey) {
    return [];
  }

  const supabase = createClient(url, serviceRoleKey, {
    auth: { persistSession: false },
  });

  try {
    const { data, error } = await supabase
      .from('app_link_subscription_events')
      .select('subscriber_id, status, created_at')
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error || !data) {
      return [];
    }

    return data.map((row) => ({
      subscriberId: maskSubscriber(row.subscriber_id),
      status: row.status,
      createdAt: row.created_at,
    }));
  } catch {
    return [];
  }
}

/**
 * Masks a subscriber reference (e.g. tel:+8801712345678) so only the last
 * four digits are visible. Never returns the full identifier.
 */
function maskSubscriber(subscriberId: string): string {
  if (!subscriberId) {
    return 'unknown';
  }
  const digits = String(subscriberId).replace(/\D/g, '');
  if (digits.length <= 4) {
    return '••••';
  }
  return `••••••••••${digits.slice(-4)}`;
}
