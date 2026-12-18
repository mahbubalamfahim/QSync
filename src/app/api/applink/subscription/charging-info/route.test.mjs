import test from 'node:test';
import assert from 'node:assert/strict';

// Unit test for maskSubscriberId logic (extracted from route.ts to avoid Next.js import dependency)
function maskSubscriberId(subscriberId) {
  if (!subscriberId) {
    return 'unknown';
  }
  const digits = String(subscriberId).replace(/\D/g, '');
  if (digits.length <= 4) {
    return '••••';
  }
  return `tel:••••••••••${digits.slice(-4)}`;
}

// Unit test for subscription status normalization
const VALID_SUBSCRIPTION_STATUSES = new Set([
  'REGISTERED',
  'UNREGISTERED',
  'INITIAL',
  'REG_PENDING',
  'TRIAL',
  'TEMPORARY_BLOCKED',
]);

function normalizeSubscriptionStatus(status) {
  return VALID_SUBSCRIPTION_STATUSES.has(status ?? '') ? status : null;
}

test('maskSubscriberId: masks phone showing last 4 digits', () => {
  assert.strictEqual(maskSubscriberId(null), 'unknown');
assert.strictEqual(maskSubscriberId('tel:+8801712345678'), 'tel:••••••••••5678');
assert.strictEqual(maskSubscriberId('tel:8801959979376'), 'tel:••••••••••9376');
assert.strictEqual(maskSubscriberId('tel:1234'), '••••');
});

test('normalizeSubscriptionStatus: accepts valid statuses', () => {
  assert.strictEqual(normalizeSubscriptionStatus('REGISTERED'), 'REGISTERED');
  assert.strictEqual(normalizeSubscriptionStatus('UNREGISTERED'), 'UNREGISTERED');
  assert.strictEqual(normalizeSubscriptionStatus('INITIAL'), 'INITIAL');
  assert.strictEqual(normalizeSubscriptionStatus('REG_PENDING'), 'REG_PENDING');
  assert.strictEqual(normalizeSubscriptionStatus('TRIAL'), 'TRIAL');
  assert.strictEqual(normalizeSubscriptionStatus('TEMPORARY_BLOCKED'), 'TEMPORARY_BLOCKED');
});

test('normalizeSubscriptionStatus: rejects invalid statuses', () => {
  assert.strictEqual(normalizeSubscriptionStatus('UNKNOWN_STATUS'), null);
  assert.strictEqual(normalizeSubscriptionStatus(null), null);
  assert.strictEqual(normalizeSubscriptionStatus(''), null);
});

test('buildRelayUrl path for charging-info is correct', async () => {
  const { buildRelayUrl } = await import('../../../../../lib/applink/relayUrl.ts');
  assert.strictEqual(
    buildRelayUrl('https://relay.example.com', '/v1/subscription/get-subscriber-charging-info'),
    'https://relay.example.com/v1/subscription/get-subscriber-charging-info'
  );
});
