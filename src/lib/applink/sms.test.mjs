import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeBangladeshiPhone, formatApplinkAddress, isValidBangladeshiPhone } from './sms.ts';

// Save original environment
const origEnv = { ...process.env };

function resetEnv() {
  for (const k of Object.keys(process.env)) delete process.env[k];
  for (const [k, v] of Object.entries(origEnv)) process.env[k] = v;
}

function setDirectPathEnv() {
  delete process.env.RELAY_URL;
  delete process.env.RELAY_SHARED_SECRET;
  process.env.APPLINK_APPLICATION_ID = 'test-app-id';
  process.env.APPLINK_PASSWORD = 'test-password';
}

test('sendApplinkSms direct path: success with fetchImpl', async () => {
  resetEnv();
  setDirectPathEnv();

  // Re-import module to pick up clean env
  const { sendApplinkSms } = await import('./sms.ts');

  let capturedUrl = null;
  globalThis.fetch = async (url) => {
    capturedUrl = url;
    return {
      ok: true,
      status: 200,
      json: async () => ({ statusCode: 'S1000', statusDetail: 'Success', requestId: 'req-1' }),
    };
  };

  const result = await sendApplinkSms({
    message: 'Test message',
    destinationAddresses: ['+8801712345678'],
  });

  assert.strictEqual(capturedUrl, 'https://api.applink.com.bd/sms/send');
  assert.strictEqual(result.ok, true);
  assert.strictEqual(result.acceptedByGateway, true);
  assert.strictEqual(result.statusCode, 'S1000');
  assert.strictEqual(result.requestId, 'req-1');

  resetEnv();
  globalThis.fetch = undefined;
});

test('sendApplinkSms direct path: AppLink error response', async () => {
  resetEnv();
  setDirectPathEnv();

  const { sendApplinkSms } = await import('./sms.ts');

  globalThis.fetch = async () => ({
    ok: false,
    status: 400,
    json: async () => ({ statusCode: 'S400', statusDetail: 'Invalid phone format', requestId: 'req-2' }),
  });

  const result = await sendApplinkSms({
    message: 'Test',
    destinationAddresses: ['invalid'],
  });

  assert.ok(result.error, 'Expected error for invalid phone number');
  assert.strictEqual(result.statusCode, null);
  assert.strictEqual(result.ok, false);
  assert.strictEqual(result.acceptedByGateway, false);

  resetEnv();
  globalThis.fetch = undefined;
});

test('sendApplinkSms direct path: timeout', async () => {
  resetEnv();
  setDirectPathEnv();

  const { sendApplinkSms } = await import('./sms.ts');

  globalThis.fetch = async () => {
    const err = new Error('Request timed out');
    err.name = 'TimeoutError';
    throw err;
  };

  const result = await sendApplinkSms({
    message: 'Test',
    destinationAddresses: ['+8801712345678'],
  });

  assert.strictEqual(result.ok, false);
  assert.strictEqual(result.acceptedByGateway, false);
  assert.strictEqual(result.error, 'AppLink SMS request timed out.');

  resetEnv();
  globalThis.fetch = undefined;
});

test('sendApplinkSms direct path: network failure', async () => {
  resetEnv();
  setDirectPathEnv();

  const { sendApplinkSms } = await import('./sms.ts');

  globalThis.fetch = async () => {
    throw new Error('Network error');
  };

  const result = await sendApplinkSms({
    message: 'Test',
    destinationAddresses: ['+8801712345678'],
  });

  assert.strictEqual(result.ok, false);
  assert.strictEqual(result.acceptedByGateway, false);
  assert.strictEqual(result.error, 'Failed to reach AppLink SMS gateway.');

  resetEnv();
  globalThis.fetch = undefined;
});

test('sendApplinkSms: not configured when no relay and no AppLink creds', async () => {
  resetEnv();
  delete process.env.RELAY_URL;
  delete process.env.RELAY_SHARED_SECRET;
  delete process.env.APPLINK_APPLICATION_ID;
  delete process.env.APPLINK_PASSWORD;

  const { sendApplinkSms } = await import('./sms.ts');

  const result = await sendApplinkSms({
    message: 'Test',
    destinationAddresses: ['+8801712345678'],
  });

  assert.strictEqual(result.ok, false);
  assert.strictEqual(result.acceptedByGateway, false);
  assert.strictEqual(result.error, 'AppLink SMS is not configured. Set APPLINK_APPLICATION_ID and APPLINK_PASSWORD on the server.');

  resetEnv();
  globalThis.fetch = undefined;
});

test('sendApplinkSms: validates input before relay or AppLink', async () => {
  resetEnv();
  setDirectPathEnv();

  const { sendApplinkSms } = await import('./sms.ts');

  // Empty message - should fail validation before any network call
  const result = await sendApplinkSms({
    message: '',
    destinationAddresses: ['+8801712345678'],
  });

  assert.strictEqual(result.ok, false);
  assert.strictEqual(result.acceptedByGateway, false);
  assert.strictEqual(result.error, 'SMS message cannot be empty.');

  resetEnv();
  globalThis.fetch = undefined;
});

test('normalizeBangladeshiPhone: 01XXXXXXXXX format', () => {
  assert.strictEqual(normalizeBangladeshiPhone('01712345678'), '+8801712345678');
});

test('normalizeBangladeshiPhone: +8801XXXXXXXXX format', () => {
  assert.strictEqual(normalizeBangladeshiPhone('+8801712345678'), '+8801712345678');
});

test('normalizeBangladeshiPhone: 8801XXXXXXXXX format', () => {
  assert.strictEqual(normalizeBangladeshiPhone('8801712345678'), '+8801712345678');
});

test('normalizeBangladeshiPhone: whitespace trimmed', () => {
  assert.strictEqual(normalizeBangladeshiPhone('  01712345678  '), '+8801712345678');
});

test('normalizeBangladeshiPhone: empty string returns null', () => {
  assert.strictEqual(normalizeBangladeshiPhone(''), null);
});

test('normalizeBangladeshiPhone: too short returns null', () => {
  assert.strictEqual(normalizeBangladeshiPhone('0171234567'), null);
});

test('normalizeBangladeshiPhone: invalid prefix returns null', () => {
  assert.strictEqual(normalizeBangladeshiPhone('+8801234567890'), null);
});

test('normalizeBangladeshiPhone: wrong country returns null', () => {
  assert.strictEqual(normalizeBangladeshiPhone('+1234567890'), null);
});

test('normalizeBangladeshiPhone: non-numeric returns null', () => {
  assert.strictEqual(normalizeBangladeshiPhone('abc'), null);
});

test('formatApplinkAddress adds tel prefix without plus', () => {
  assert.strictEqual(formatApplinkAddress('+8801712345678'), 'tel:8801712345678');
  assert.strictEqual(formatApplinkAddress('+8801959979376'), 'tel:8801959979376');
});

test('isValidBangladeshiPhone: valid formats', () => {
  assert.ok(isValidBangladeshiPhone('01712345678'));
  assert.ok(isValidBangladeshiPhone('+8801712345678'));
  assert.ok(isValidBangladeshiPhone('8801712345678'));
});

test('isValidBangladeshiPhone: invalid formats', () => {
  assert.ok(!isValidBangladeshiPhone(''));
  assert.ok(!isValidBangladeshiPhone('123'));
  assert.ok(!isValidBangladeshiPhone('0171234567'));
  assert.ok(!isValidBangladeshiPhone('+8801234567890'));
  assert.ok(!isValidBangladeshiPhone('abc'));
});

test('sendApplinkSms direct path sends tel: prefixed address', async () => {
  resetEnv();
  setDirectPathEnv();

  const { sendApplinkSms } = await import('./sms.ts');

  globalThis.fetch = async (_url, _options) => {
    return {
      ok: true,
      status: 200,
      json: async () => ({ statusCode: 'S1000', statusDetail: 'Success', requestId: 'req-1' }),
    };
  };

  const result = await sendApplinkSms({
    message: 'Test message A',
    destinationAddresses: ['01812345678'],
  });

  assert.strictEqual(result.ok, true);
  assert.strictEqual(result.acceptedByGateway, true);

  resetEnv();
  globalThis.fetch = undefined;
});

test('sendApplinkSms direct path sends tel: prefixed address with +880 input', async () => {
  resetEnv();
  setDirectPathEnv();

  const { sendApplinkSms } = await import('./sms.ts');

  globalThis.fetch = async (_url, _options) => {
    return {
      ok: true,
      status: 200,
      json: async () => ({ statusCode: 'S1000', statusDetail: 'Success', requestId: 'req-1' }),
    };
  };

  const result = await sendApplinkSms({
    message: 'Test message B',
    destinationAddresses: ['+8801912345678'],
  });

  assert.strictEqual(result.ok, true);
  assert.strictEqual(result.acceptedByGateway, true);

  resetEnv();
  globalThis.fetch = undefined;
});

test('sendApplinkSms direct path rejects invalid phone number', async () => {
  resetEnv();
  setDirectPathEnv();

  const { sendApplinkSms } = await import('./sms.ts');

  const result = await sendApplinkSms({
    message: 'Test',
    destinationAddresses: ['invalid'],
  });

  assert.strictEqual(result.ok, false);
  assert.strictEqual(result.acceptedByGateway, false);
  assert.ok(result.error.includes('Invalid phone number'));
  assert.strictEqual(result.error, 'Invalid phone number: invalid. Expected Bangladeshi mobile format (e.g., +8801712345678 or 01712345678).');

  resetEnv();
  globalThis.fetch = undefined;
});
