import { createServer } from 'http';

const TEST_APP_ID = 'TEST_APP_001';
const TEST_PASSWORD = 'test-secret-password-12345';

process.env.APPLINK_APPLICATION_ID = TEST_APP_ID;
process.env.APPLINK_PASSWORD = TEST_PASSWORD;

const routeModule = await import('./route.ts');

let server;
let port;

test.before(async () => {
  const app = await routeModule.POST;
  server = createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  port = server.address().port;
});

test.after(async () => {
  server.close();
});

async function makeRequest(body) {
  const http = await import('http');
  return new Promise((resolve) => {
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port,
        path: '/api/applink/subscription/notify',
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => resolve({ status: res.statusCode, body: data ? JSON.parse(data) : null }));
      }
    );
    req.write(JSON.stringify(body));
    req.end();
  });
}

test('returns 200 S1000 for valid REGISTERED notification', async () => {
  const res = await makeRequest({
    timeStamp: '20261208140000',
    version: '1.0',
    applicationId: TEST_APP_ID,
    password: TEST_PASSWORD,
    subscriberId: 'tel:8801712345678',
    frequency: 'monthly',
    status: 'REGISTERED',
  });
  assert.strictEqual(res.status, 200);
  assert.deepStrictEqual(res.body, { statusCode: 'S1000', statusDetail: 'Success' });
}

test('returns 200 S1000 for valid UNREGISTERED notification', async () => {
  const res = await makeRequest({
    timeStamp: '20261208140001',
    version: '1.0',
    applicationId: TEST_APP_ID,
    password: TEST_PASSWORD,
    subscriberId: 'tel:8801712345678',
    frequency: 'monthly',
    status: 'UNREGISTERED',
  });
  assert.strictEqual(res.status, 200);
  assert.deepStrictEqual(res.body, { statusCode: 'S1000', statusDetail: 'Success' });
}

test('returns 200 S1000 for malformed JSON', async () => {
  const http = await import('http');
  await new Promise((resolve) => {
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port,
        path: '/api/applink/subscription/notify',
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => {
          assert.strictEqual(res.statusCode, 200);
          assert.deepStrictEqual(JSON.parse(data), { statusCode: 'S1000', statusDetail: 'Success' });
          resolve();
        });
      });
    req.write('{ invalid json');
    req.end();
  });
}

test('returns 200 S1000 for empty body', async () => {
  const http = await import('http');
  await new Promise((resolve) => {
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port,
        path: '/api/applink/subscription/notify',
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => {
          assert.strictEqual(res.statusCode, 200);
          assert.deepStrictEqual(JSON.parse(data), { statusCode: 'S1000', statusDetail: 'Success' });
          resolve();
        });
      });
    req.end();
  });

test('returns 200 S1000 for wrong applicationId', async () => {
  const res = await makeRequest({
    timeStamp: '20261208140002',
    version: '1.0',
    applicationId: 'WRONG_APP_999',
    password: TEST_PASSWORD,
    subscriberId: 'tel:8801712345678',
    frequency: 'monthly',
    status: 'REGISTERED',
  });
  assert.strictEqual(res.status, 200);
  assert.deepStrictEqual(res.body, { statusCode: 'S1000', statusDetail: 'Success' });
}

test('returns 200 S1000 for wrong password', async () => {
  const res = await makeRequest({
    timeStamp: '20261208140003',
    version: '1.0',
    applicationId: TEST_APP_ID,
    password: 'wrong-password',
    subscriberId: 'tel:8801712345678',
    frequency: 'monthly',
    status: 'REGISTERED',
  });
  assert.strictEqual(res.status, 200);
  assert.deepStrictEqual(res.body, { statusCode: 'S1000', statusDetail: 'Success' });
}

test('returns 200 S1000 for missing required fields', async () => {
  const res = await makeRequest({ applicationId: TEST_APP_ID });
  assert.strictEqual(res.status, 200);
  assert.deepStrictEqual(res.body, { statusCode: 'S1000', statusDetail: 'Success' });
}

test('returns 200 S1000 for duplicate notification (idempotency)', async () => {
  const payload = {
    timeStamp: '20261208140004',
    version: '1.0',
    applicationId: TEST_APP_ID,
    password: TEST_PASSWORD,
    subscriberId: 'tel:8801712345678',
    frequency: 'monthly',
    status: 'REGISTERED',
  };
  const res1 = await makeRequest(payload);
  assert.strictEqual(res1.status, 200);
  assert.deepStrictEqual(res1.body, { statusCode: 'S1000', statusDetail: 'Success' });
  const res2 = await makeRequest(payload);
  assert.strictEqual(res2.status, 200);
  assert.deepStrictEqual(res2.body, { statusCode: 'S1000', statusDetail: 'Success' });
}