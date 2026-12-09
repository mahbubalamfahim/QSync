import { validateCredentials } from './notification.mjs';

export async function verifyApplinkSubscriptionCallback(request, payload) {
  void request;
  const expectedAppId = process.env.APPLINK_APPLICATION_ID;
  const expectedPassword = process.env.APPLINK_PASSWORD;

  if (!expectedAppId || !expectedPassword) {
    return { verified: false, reason: 'missing_server_credentials' };
  }

  const verified = validateCredentials(payload, expectedAppId, expectedPassword);
  return {
    verified,
    reason: verified ? 'verified' : 'authentication_failed',
  };
}

export async function processVerifiedSubscriptionEvent(context, payload) {
  void context;
  void payload;
  return { processed: false };
}
