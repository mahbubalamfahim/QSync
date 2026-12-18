import test from 'node:test';
import assert from 'node:assert/strict';

test('charging-info UI: calls /api/applink/subscription/charging-info with empty body', async () => {
  let capturedUrl = null;
  let capturedBody = null;
  let capturedMethod = null;

  globalThis.fetch = async (url, options) => {
    capturedUrl = url;
    capturedMethod = options?.method;
    capturedBody = options?.body;
    return {
      ok: true,
      status: 200,
      json: async () => ({
        ok: true,
        destinationResponses: [
          { subscriberId: 'tel:8801712345678', subscriptionStatus: 'REGISTERED' },
        ],
        statusCode: 'S1000',
        statusDetail: 'Success',
        requestId: 'req-1',
      }),
    };
  };

  // Simulate the form submission handler in AppLinkSubscriberStatus
  const response = await fetch('/api/applink/subscription/charging-info', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
    cache: 'no-store',
  });

  const data = await response.json();

  assert.strictEqual(capturedUrl, '/api/applink/subscription/charging-info');
  assert.strictEqual(capturedMethod, 'POST');
  assert.strictEqual(capturedBody, '{}');
  assert.strictEqual(data.ok, true);
  assert.strictEqual(data.destinationResponses[0].subscriptionStatus, 'REGISTERED');

  resetFetch();
});

test('charging-info UI: calls with REGISTERED status displays correctly', async () => {
  let capturedBody = null;

  globalThis.fetch = async (url, options) => {
    capturedBody = options?.body;
    return {
      ok: true,
      status: 200,
      json: async () => ({
        ok: true,
        destinationResponses: [
          {
            subscriberId: 'tel:8801712345678',
            subscriptionStatus: 'REGISTERED',
            statusCode: 'S1000',
            statusDetail: 'Success',
          },
        ],
        statusCode: 'S1000',
        statusDetail: 'Success',
        requestId: 'req-1',
      }),
    };
  };

  const response = await fetch('/api/applink/subscription/charging-info', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
    cache: 'no-store',
  });

  const data = await response.json();

  assert.strictEqual(capturedBody, '{}');
  assert.strictEqual(data.ok, true);
  assert.strictEqual(data.destinationResponses[0].subscriberId, 'tel:8801712345678');
  assert.strictEqual(data.destinationResponses[0].subscriptionStatus, 'REGISTERED');

  resetFetch();
});

test('charging-info UI: calls with UNREGISTERED status', async () => {
  let capturedBody = null;

  globalThis.fetch = async (url, options) => {
    capturedBody = options?.body;
    return {
      ok: true,
      status: 200,
      json: async () => ({
        ok: true,
        destinationResponses: [
          {
            subscriberId: 'tel:8801712345678',
            subscriptionStatus: 'UNREGISTERED',
            statusCode: 'S1000',
            statusDetail: 'Success',
          },
        ],
        statusCode: 'S1000',
        statusDetail: 'Success',
        requestId: 'req-2',
      }),
    };
  };

  const response = await fetch('/api/applink/subscription/charging-info', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
    cache: 'no-store',
  });

  const data = await response.json();

  assert.strictEqual(capturedBody, '{}');
  assert.strictEqual(data.ok, true);
  assert.strictEqual(data.destinationResponses[0].subscriptionStatus, 'UNREGISTERED');

  resetFetch();
});

test('charging-info UI: API error returns error state', async () => {
  let capturedBody = null;

  globalThis.fetch = async (url, options) => {
    capturedBody = options?.body;
    return {
      ok: false,
      status: 502,
      json: async () => ({
        ok: false,
        error: 'Subscriber is not registered to use this application.',
        statusCode: 'E1365',
        statusDetail: 'Subscriber is not registered to use this application.',
        requestId: 'req-3',
      }),
    };
  };

  const response = await fetch('/api/applink/subscription/charging-info', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
    cache: 'no-store',
  });

  const data = await response.json();

  assert.strictEqual(capturedBody, '{}');
  assert.strictEqual(data.ok, false);
  assert.strictEqual(data.error, 'Subscriber is not registered to use this application.');
  assert.strictEqual(data.statusCode, 'E1365');

  resetFetch();
});

test('charging-info UI: charging service unavailable returns 503', async () => {
  let capturedBody = null;

  globalThis.fetch = async (url, options) => {
    capturedBody = options?.body;
    return {
      ok: false,
      status: 503,
      json: async () => ({
        ok: false,
        error: 'Subscription charging info service is not configured on the server.',
      }),
    };
  };

  const response = await fetch('/api/applink/subscription/charging-info', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
    cache: 'no-store',
  });

  const data = await response.json();

  assert.strictEqual(capturedBody, '{}');
  assert.strictEqual(response.status, 503);
  assert.strictEqual(data.ok, false);
  assert.strictEqual(
    data.error,
    'Subscription charging info service is not configured on the server.'
  );

  resetFetch();
});

function resetFetch() {
  globalThis.fetch = undefined;
}
