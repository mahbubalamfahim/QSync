import test from 'node:test';
import assert from 'node:assert/strict';

// Set relay env vars BEFORE importing sms.ts (which imports client.ts that reads env at load time)
process.env.RELAY_URL = 'http://relay.example.com/v1/sms/send';
process.env.RELAY_SHARED_SECRET = 'test-relay-secret';

const origEnv = { ...process.env };

function resetEnv() {
  for (const k of Object.keys(process.env)) delete process.env[k];
  for (const [k, v] of Object.entries(origEnv)) process.env[k] = v;
}

test('sendApplinkSms relay path: success', async () => {
  // Keep relay env vars set
  process.env.RELAY_URL = 'http://relay.example.com/v1/sms/send';
  process.env.RELAY_SHARED_SECRET = 'test-relay-secret';

  let capturedUrl = null;
  let capturedHeaders = null;
  globalThis.fetch = async (url, options) => {
    capturedUrl = url;
    capturedHeaders = options.headers;
    return {
      ok: true,
      status: 200,
      json: async () => ({ ok: true, acceptedByGateway: true, delivered: false, httpStatus: 200, statusCode: 'S1000', statusDetail: 'Success', requestId: 'req-relay-1', error: null }),
    };
  };

  const { sendApplinkSms } = await import('./sms.ts');

  const result = await sendApplinkSms({
    message: 'Test message',
    destinationAddresses: ['+8801712345678'],
  });

  // Should call relay, not AppLink directly
  assert.strictEqual(capturedUrl, 'http://relay.example.com/v1/sms/send');
  assert.strictEqual(capturedHeaders['Authorization'], 'Bearer test-relay-secret');
  assert.strictEqual(result.ok, true);
  assert.strictEqual(result.acceptedByGateway, true);
  assert.strictEqual(result.statusCode, 'S1000');
  assert.strictEqual(result.requestId, 'req-relay-1');

  resetEnv();
  globalThis.fetch = undefined;
});

test('sendApplinkSms relay path: relay authentication failure (401)', async () => {
  process.env.RELAY_URL = 'http://relay.example.com/v1/sms/send';
  process.env.RELAY_SHARED_SECRET = 'test-relay-secret';

  globalThis.fetch = async () => ({
    ok: false,
    status: 401,
    json: async () => ({ error: 'Unauthorized' }),
  });

  const { sendApplinkSms } = await import('./sms.ts');

  const result = await sendApplinkSms({
    message: 'Test',
    destinationAddresses: ['+8801712345678'],
  });

  assert.strictEqual(result.ok, false);
  assert.strictEqual(result.acceptedByGateway, false);
  assert.strictEqual(result.httpStatus, 401);
  assert.strictEqual(result.error, 'Unauthorized');

  resetEnv();
  globalThis.fetch = undefined;
});

test('sendApplinkSms relay path: timeout', async () => {
  process.env.RELAY_URL = 'http://relay.example.com/v1/sms/send';
  process.env.RELAY_SHARED_SECRET = 'test-relay-secret';

  globalThis.fetch = async () => {
    const err = new Error('Request timed out');
    err.name = 'TimeoutError';
    throw err;
  };

  const { sendApplinkSms } = await import('./sms.ts');

  const result = await sendApplinkSms({
    message: 'Test',
    destinationAddresses: ['+8801712345678'],
  });

  assert.strictEqual(result.ok, false);
  assert.strictEqual(result.acceptedByGateway, false);
  assert.strictEqual(result.error, 'Failed to send SMS relay: Request timed out');

  resetEnv();
  globalThis.fetch = undefined;
});

test('sendApplinkSms relay path: relay returns AppLink error', async () => {
  process.env.RELAY_URL = 'http://relay.example.com/v1/sms/send';
  process.env.RELAY_SHARED_SECRET = 'test-relay-secret';

  globalThis.fetch = async () => ({
    ok: true,
    status: 200,
    json: async () => ({ ok: false, acceptedByGateway: false, delivered: false, httpStatus: 500, statusCode: 'S400', statusDetail: 'Invalid phone format', requestId: 'req-relay-2', error: null }),
  });

  const { sendApplinkSms } = await import('./sms.ts');

  const result = await sendApplinkSms({
    message: 'Test',
    destinationAddresses: ['+8801712345678'],
  });

  assert.strictEqual(result.ok, false);
  assert.strictEqual(result.acceptedByGateway, false);
  assert.strictEqual(result.statusCode, 'S400');
  assert.strictEqual(result.statusDetail, 'Invalid phone format');

  resetEnv();
  globalThis.fetch = undefined;
});

test('sendApplinkSms: relay env vars missing falls back to not configured', async () => {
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
