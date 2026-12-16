import test from 'node:test';
import assert from 'node:assert/strict';
import { buildRelayUrl } from './relayUrl.ts';

test('buildRelayUrl appends subscription query path to base URL', () => {
  assert.strictEqual(
    buildRelayUrl('https://almost-atom-wrapping-cia.trycloudflare.com', '/v1/subscription/query-base'),
    'https://almost-atom-wrapping-cia.trycloudflare.com/v1/subscription/query-base'
  );
});

test('buildRelayUrl appends SMS path to base URL', () => {
  assert.strictEqual(
    buildRelayUrl('https://almost-atom-wrapping-cia.trycloudflare.com', '/v1/sms/send'),
    'https://almost-atom-wrapping-cia.trycloudflare.com/v1/sms/send'
  );
});

test('buildRelayUrl normalizes trailing slash on base URL', () => {
  assert.strictEqual(
    buildRelayUrl('https://relay.example.com/', '/v1/sms/send'),
    'https://relay.example.com/v1/sms/send'
  );
  assert.strictEqual(
    buildRelayUrl('https://relay.example.com/', '/v1/subscription/query-base'),
    'https://relay.example.com/v1/subscription/query-base'
  );
});

test('buildRelayUrl does not double-append when path lacks leading slash', () => {
  assert.strictEqual(
    buildRelayUrl('https://relay.example.com', 'v1/sms/send'),
    'https://relay.example.com/v1/sms/send'
  );
});

test('buildRelayUrl handles empty base URL gracefully', () => {
  assert.strictEqual(buildRelayUrl('', '/v1/sms/send'), '/v1/sms/send');
  assert.strictEqual(buildRelayUrl(undefined, '/v1/sms/send'), '/v1/sms/send');
});
