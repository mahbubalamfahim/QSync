import { z } from 'zod';
import { createHash } from 'crypto';

export const subscriberNotificationSchema = z.object({
  timeStamp: z.string().min(1),
  version: z.string().min(1),
  applicationId: z.string().min(1),
  password: z.string().min(1),
  subscriberId: z.string().min(1),
  frequency: z.enum(['daily', 'weekly', 'monthly', 'yearly']),
  status: z.enum(['REGISTERED', 'UNREGISTERED', 'TRIAL', 'INITIAL', 'REG_PENDING', 'TEMPORARY_BLOCKED']),
});

export function computeFingerprint(payload) {
  return createHash('sha256').update(
    payload.subscriberId + payload.status + payload.timeStamp
  ).digest('hex');
}

export function validateCredentials(payload, expectedAppId, expectedPassword) {
  if (!payload || typeof payload !== 'object') {
    return false;
  }
  return (
    payload.applicationId === expectedAppId &&
    payload.password === expectedPassword
  );
}

export function redactPassword(payload) {
  if (!payload || typeof payload !== 'object') {
    return payload;
  }
  const result = { ...payload };
  delete result.password;
  return result;
}

export async function processSubscriptionNotification(payload, supabase, verifyFn) {
  const verification = await verifyFn(new Request('http://localhost/'), payload);
  if (!verification.verified) {
    return {
      status: 401,
      body: { statusCode: 'E1313', statusDetail: 'Authentication failed' },
    };
  }

  const validated = subscriberNotificationSchema.safeParse(payload);
  if (!validated.success) {
    return {
      status: 400,
      body: { statusCode: 'E1312', statusDetail: 'Request is invalid' },
    };
  }

  const fingerprint = computeFingerprint(validated.data);

  try {
    const { error } = await supabase
      .from('app_link_subscription_events')
      .upsert(
        {
          subscriber_id: validated.data.subscriberId,
          status: validated.data.status,
          payload: redactPassword(validated.data),
          fingerprint,
          created_at: new Date().toISOString(),
        },
        { onConflict: 'fingerprint', ignoreDuplicates: true }
      );

    if (error) {
      console.error('[AppLink] DB persistence error:', error.message);
      return {
        status: 500,
        body: { statusCode: '500', statusDetail: 'PersistenceError' },
      };
    }
  } catch (err) {
    console.error('[AppLink] DB persistence error:', err);
    return {
      status: 500,
      body: { statusCode: '500', statusDetail: 'PersistenceError' },
    };
  }

  return {
    status: 200,
    body: { statusCode: 'S1000', statusDetail: 'Request was successfully processed' },
  };
}
