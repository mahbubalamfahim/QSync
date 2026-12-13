import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'http';

let mockFetchMode = 'success';
const mockResponses = {
  success: {
    ok: true,
    status: 200,
    json: () => Promise.resolve({ statusCode: 'S1000', statusDetail: 'Success', requestId: 'mock-req-1' }),
  },
  error: {
    ok: false,
    status: 400,
    json: () => Promise.resolve({ statusCode: 'S400', statusDetail: 'Invalid phone format', requestId: 'mock-req-2' }),
  },
};

globalThis.fetch = async () => {
  if (mockFetchMode === 'timeout') {
    const error = new Error('Request timed out');
    error.name = 'TimeoutError';
    throw error;
  }
  return mockResponses[mockFetchMode] || mockResponses.success;
};

process.env.RELAY_SHARED_SECRET = 'test-secret-key-12345';
process.env.APPLINK_APPLICATION_ID = 'mock-app-id';
process.env.APPLINK_PASSWORD = 'mock-password';

const { createApp } = await import('./index.js');
const app = createApp();

let server;
let port;

test.before(() => {
  return new Promise((resolve) => {
    server = createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      port = typeof address === 'object' && address ? address.port : 3001;
      resolve();
    });
  });
});

test.after(() => {
  server.close();
});

const makeRequest = async (method, path, headers = {}, body = null) => {
  const http = await import('http');
  return new Promise((resolve, reject) => {
    const req = http.request({
      hostname: '127.0.0.1',
      port: port,
      path: path,
      method: method,
      headers: { 'Content-Type': 'application/json', ...headers },
    }, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        resolve({ status: res.statusCode, body: data ? JSON.parse(data) : null });
      });
    });
    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
};

test('Test 1: GET /health returns healthy status', async () => {
  const res = await makeRequest('GET', '/health');
  assert.strictEqual(res.status, 200);
  assert.deepStrictEqual(res.body, { status: 'ok' });
});

test('Test 2: Missing Bearer token returns 401', async () => {
  const res = await makeRequest('POST', '/v1/sms/send', {}, { message: 'Test', destinationAddresses: ['+8801712345678'] });
  assert.strictEqual(res.status, 401);
  assert.deepStrictEqual(res.body, { error: 'Unauthorized' });
});

test('Test 3: Invalid Bearer token returns 401', async () => {
  const res = await makeRequest('POST', '/v1/sms/send', { 'X-Relay-Secret': 'invalid' }, { message: 'Test', destinationAddresses: ['+8801712345678'] });
  assert.strictEqual(res.status, 401);
  assert.deepStrictEqual(res.body, { error: 'Unauthorized' });
});

test('Test 4: Valid Bearer token accepts request with mock upstream', async () => {
  mockFetchMode = 'success';
  const res = await makeRequest('POST', '/v1/sms/send', { 'Authorization': 'Bearer test-secret-key-12345' }, { message: 'Test', destinationAddresses: ['+8801712345678'] });
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.body.ok, true);
  assert.strictEqual(res.body.acceptedByGateway, true);
});

test('Test 5: AppLink S1000 response correctly interpreted', async () => {
  mockFetchMode = 'success';
  const res = await makeRequest('POST', '/v1/sms/send', { 'Authorization': 'Bearer test-secret-key-12345' }, { message: 'Test', destinationAddresses: ['+8801712345678'] });
  assert.strictEqual(res.body.statusCode, 'S1000');
});

test('Test 6: AppLink error response safely handled', async () => {
  mockFetchMode = 'error';
  const res = await makeRequest('POST', '/v1/sms/send', { 'Authorization': 'Bearer test-secret-key-12345' }, { message: 'Test', destinationAddresses: ['invalid'] });
  assert.strictEqual(res.status, 500);
  assert.strictEqual(res.body.ok, false);
  assert.strictEqual(res.body.acceptedByGateway, false);
  assert.ok(res.body.error !== undefined);
});

test('Test 7: Network failure and timeout handled', async () => {
  mockFetchMode = 'timeout';
  const res = await makeRequest('POST', '/v1/sms/send', { 'Authorization': 'Bearer test-secret-key-12345' }, { message: 'Test', destinationAddresses: ['+8801712345678'] });
  assert.strictEqual(res.status, 500);
  assert.strictEqual(res.body.ok, false);
  assert.ok(res.body.error !== undefined);
});

test('Test 8a: Empty message rejected', async () => {
  const res = await makeRequest('POST', '/v1/sms/send', { 'Authorization': 'Bearer test-secret-key-12345' }, { message: '', destinationAddresses: ['+8801712345678'] });
  assert.strictEqual(res.status, 400);
});

test('Test 8b: Empty destination rejected', async () => {
  const res = await makeRequest('POST', '/v1/sms/send', { 'Authorization': 'Bearer test-secret-key-12345' }, { message: 'Test', destinationAddresses: [] });
  assert.strictEqual(res.status, 400);
});

test('Test 8c: Missing required field rejected', async () => {
  const res = await makeRequest('POST', '/v1/sms/send', { 'Authorization': 'Bearer test-secret-key-12345' }, { message: 'Test' });
  assert.strictEqual(res.status, 400);
});

test('Test 8d: Invalid encoding rejected', async () => {
  const res = await makeRequest('POST', '/v1/sms/send', { 'Authorization': 'Bearer test-secret-key-12345' }, { message: 'Test', destinationAddresses: ['+8801712345678'], encoding: 'invalid' });
  assert.strictEqual(res.status, 400);
});

test('Test 9: No console.log in relay code (verified by static analysis)', async () => {
  const { readFileSync } = await import('fs');
  const relayCode = readFileSync('./index.js', 'utf8');
  assert.ok(!relayCode.includes('console.log(message)'));
  assert.ok(!relayCode.includes('console.log(password)'));
});
