import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../../../infra/applink-sms-relay/index.js';

// Save original environment
const origEnv = { ...process.env };

function resetEnv() {
  for (const k of Object.keys(process.env)) delete process.env[k];
  for (const [k, v] of Object.entries(origEnv)) process.env[k] = v;
}

function startServer(fetchImpl) {
  return new Promise((resolve, reject) => {
    const app = createApp({ fetchImpl });
    const server = app.listen(0, '127.0.0.1', () => {
      const port = server.address().port;
      resolve({ server, port, baseUrl: `http://127.0.0.1:${port}` });
    });
    server.on('error', reject);
  });
}

function postJson(port, path, body, headers = {}) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(body);
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port,
        path,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(data),
          ...headers,
        },
      },
      (res) => {
        let raw = '';
        res.on('data', (chunk) => (raw += chunk));
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, body: JSON.parse(raw) });
          } catch {
            resolve({ status: res.statusCode, body: raw });
          }
        });
      }
    );
    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

test('relay charging-info: success with REGISTERED status', async () => {
  resetEnv();
  process.env.RELAY_SHARED_SECRET = 'test-relay-secret';
  process.env.APPLINK_APPLICATION_ID = 'test-app-id';
  process.env.APPLINK_PASSWORD = 'test-password';

  const server = await startServer(async (url, options) => {
    assert.strictEqual(url, 'https://api.applink.com.bd/subscription/getSubscriberChargingInfo');
    assert.deepStrictEqual(JSON.parse(options.body), {
      applicationId: 'test-app-id',
      password: 'test-password',
      subscriberIds: ['tel:8801712345678'],
    });
    return {
      ok: true,
      status: 200,
      json: async () => ({
        statusCode: 'S1000',
        statusDetail: 'Success',
        destinationResponses: [
          {
            subscriberId: 'tel:8801712345678',
            subscriptionStatus: 'REGISTERED',
            statusCode: 'S1000',
            statusDetail: 'Success',
          },
        ],
      }),
    };
  });

  const result = await postJson(server.port, '/v1/subscription/get-subscriber-charging-info', {
    subscriberIds: ['tel:8801712345678'],
  }, { Authorization: 'Bearer test-relay-secret' });

  assert.strictEqual(result.status, 200);
  assert.strictEqual(result.body.ok, true);
  assert.strictEqual(result.body.acceptedByGateway, true);
  assert.deepStrictEqual(result.body.destinationResponses, [
    {
      subscriberId: 'tel:8801712345678',
      subscriptionStatus: 'REGISTERED',
      statusCode: 'S1000',
      statusDetail: 'Success',
    },
  ]);

  server.server.close();
  resetEnv();
});

test('relay charging-info: UNREGISTERED status', async () => {
  resetEnv();
  process.env.RELAY_SHARED_SECRET = 'test-relay-secret';
  process.env.APPLINK_APPLICATION_ID = 'test-app-id';
  process.env.APPLINK_PASSWORD = 'test-password';

  const server = await startServer(async (url, options) => {
    return {
      ok: true,
      status: 200,
      json: async () => ({
        statusCode: 'S1000',
        statusDetail: 'Success',
        destinationResponses: [
          {
            subscriberId: 'tel:8801712345678',
            subscriptionStatus: 'UNREGISTERED',
            statusCode: 'S1000',
            statusDetail: 'Success',
          },
        ],
      }),
    };
  });

  const result = await postJson(server.port, '/v1/subscription/get-subscriber-charging-info', {
    subscriberIds: ['tel:8801712345678'],
  }, { Authorization: 'Bearer test-relay-secret' });

  assert.strictEqual(result.status, 200);
  assert.strictEqual(result.body.ok, true);
  assert.strictEqual(result.body.destinationResponses[0].subscriptionStatus, 'UNREGISTERED');

  server.server.close();
  resetEnv();
});

test('relay charging-info: unknown status normalized', async () => {
  resetEnv();
  process.env.RELAY_SHARED_SECRET = 'test-relay-secret';
  process.env.APPLINK_APPLICATION_ID = 'test-app-id';
  process.env.APPLINK_PASSWORD = 'test-password';

  const server = await startServer(async (url, options) => {
    return {
      ok: true,
      status: 200,
      json: async () => ({
        statusCode: 'S1000',
        statusDetail: 'Success',
        destinationResponses: [
          {
            subscriberId: 'tel:8801712345678',
            subscriptionStatus: 'UNKNOWN_STATUS',
            statusCode: 'S1000',
            statusDetail: 'Success',
          },
        ],
      }),
    };
  });

  const result = await postJson(server.port, '/v1/subscription/get-subscriber-charging-info', {
    subscriberIds: ['tel:8801712345678'],
  }, { Authorization: 'Bearer test-relay-secret' });

  assert.strictEqual(result.status, 200);
  assert.strictEqual(result.body.ok, true);
  assert.strictEqual(result.body.destinationResponses[0].subscriptionStatus, 'UNKNOWN_STATUS');

  server.server.close();
  resetEnv();
});

test('relay charging-info: missing subscriberIds returns 400', async () => {
  resetEnv();
  process.env.RELAY_SHARED_SECRET = 'test-relay-secret';

  const server = await startServer(async (url, options) => {
    return { ok: false, status: 400, json: async () => ({ error: 'Invalid request' }) };
  });

  const result = await postJson(server.port, '/v1/subscription/get-subscriber-charging-info', {}, {
    Authorization: 'Bearer test-relay-secret',
  });

  assert.strictEqual(result.status, 400);

  server.server.close();
  resetEnv();
});

test('relay charging-info: missing auth returns 401', async () => {
  resetEnv();
  process.env.RELAY_SHARED_SECRET = 'test-relay-secret';

  const server = await startServer(async (url, options) => {
    return { ok: false, status: 401, json: async () => ({ error: 'Unauthorized' }) };
  });

  const result = await postJson(server.port, '/v1/subscription/get-subscriber-charging-info', {
    subscriberIds: ['tel:8801712345678'],
  });

  assert.strictEqual(result.status, 401);

  server.server.close();
  resetEnv();
});
