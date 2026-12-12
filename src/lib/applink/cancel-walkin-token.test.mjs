import test from 'node:test';
import assert from 'node:assert/strict';
import { createClient } from '@supabase/supabase-js';

// Cancellation notification tests for public.cancel_walkin_token.
//
// These tests require a live Supabase database with:
//   - Migration 20261208000400_cancellation_notifications.sql applied
//   - Migration 20261210211816_fix_cancel_walkin_token_idempotent.sql applied
//   - Environment variables: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
//
// Example usage:
//   NEXT_PUBLIC_SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node test.mjs
//
// NOTE: This test file uses the Supabase JS client. It must be run against a
// live Supabase database with the required migrations applied.

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.warn('Skipping cancellation notification tests: missing Supabase env vars');
  process.exit(0);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
  autoRefreshToken: false,
});

const TEST_SUBSCRIBER_ID = 'tel:+155500000000'; // clearly fake subscriber

async function setupTest(supabase) {
  const { data: orgs } = await supabase
    .from('organizations')
    .select('id')
    .limit(1);
  if (!orgs || orgs.length === 0) throw new Error('No organizations found');

  const { data: services } = await supabase
    .from('services')
    .select('id')
    .limit(1);
  if (!services || services.length === 0) throw new Error('No services found');

  const { data: sessions } = await supabase
    .from('queue_sessions')
    .select('id')
    .eq('service_id', services[0].id)
    .eq('service_date', new Date().toISOString().split('T')[0])
    .limit(1);

  let sessionId;
  if (sessions && sessions.length > 0) {
    sessionId = sessions[0].id;
  } else {
    const { data: newSession } = await supabase
      .from('queue_sessions')
      .insert({
        organization_id: orgs[0].id,
        service_id: services[0].id,
        service_date: new Date().toISOString().split('T')[0],
        is_open: true,
        active_counters_count: 0,
        status: 'active',
      })
      .select('id')
      .single();
    sessionId = newSession.id;
  }

  const { data: token } = await supabase
    .from('tokens')
    .insert({
      subscriber_id: TEST_SUBSCRIBER_ID,
      service_id: services[0].id,
      organization_id: orgs[0].id,
      session_id: sessionId,
      status: 'waiting',
      status_reason: 'booking',
      payload: {},
      created_at: new Date().toISOString(),
    })
    .select()
    .single();

  return {
    orgId: orgs[0].id,
    serviceId: services[0].id,
    sessionId,
    tokenId: token.id,
  };
}

test('cancel_walkin_token: first cancellation succeeds and sets cancelled_at', async () => {
  const setupData = await setupTest(supabase);
  const { tokenId } = setupData;

  const { data: updated, error } = await supabase.rpc('cancel_walkin_token', { p_token_id: tokenId });

  assert.ok(!error, `Unexpected error: ${error?.message}`);
  assert.strictEqual(updated.status, 'cancelled');
  assert.ok(updated.cancelled_at, 'cancelled_at should be set on first cancellation');
  assert.strictEqual(updated.counter_id, null);
});

test('cancel_walkin_token: idempotent - second cancellation does not change cancelled_at', async () => {
  const setupData = await setupTest(supabase);
  const { tokenId } = setupData;

  // First cancellation
  const result1 = await supabase.rpc('cancel_walkin_token', { p_token_id: tokenId });
  assert.ok(!result1.error, `First cancel failed: ${result1.error?.message}`);
  const firstCancelledAt = result1.data.cancelled_at;

  // Second cancellation - should succeed without changing cancelled_at
  const result2 = await supabase.rpc('cancel_walkin_token', { p_token_id: tokenId });
  assert.ok(!result2.error, `Second cancel failed: ${result2.error?.message}`);
  assert.strictEqual(result2.data.status, 'cancelled');
  assert.strictEqual(result2.data.cancelled_at, firstCancelledAt, 'cancelled_at should not change on duplicate cancellation');
});

test('cancel_walkin_token: invalid status transitions remain rejected', async () => {
  const setupData = await setupTest(supabase);
  const { tokenId } = setupData;

  // Try to cancel a token that's already completed
  await supabase
    .from('tokens')
    .update({ status: 'completed' })
    .eq('id', tokenId);

  const { error } = await supabase.rpc('cancel_walkin_token', { p_token_id: tokenId });
  assert.ok(error, 'Should reject cancelling a completed token');
  assert.strictEqual(error.code, '22023'); // check violation
});

test('cancel_walkin_token: notification is emitted on cancellation', async () => {
  const setupData = await setupTest(supabase);
  const { tokenId } = setupData;

  const { error } = await supabase.rpc('cancel_walkin_token', { p_token_id: tokenId });
  assert.ok(!error, `Cancellation failed: ${error?.message}`);

  const { data: notifs } = await supabase
    .from('notifications')
    .select('*')
    .eq('token_id', tokenId)
    .eq('type', 'token_cancelled');

  assert.ok(notifs && notifs.length >= 1, 'Cancellation notification should exist');
});

test('cancel_walkin_token: already-cancelled token missing notification gets re-emitted', async () => {
  const setupData = await setupTest(supabase);
  const { tokenId } = setupData;

  // First cancellation creates the notification
  const result1 = await supabase.rpc('cancel_walkin_token', { p_token_id: tokenId });
  assert.ok(!result1.error, `First cancel failed: ${result1.error?.message}`);
  assert.strictEqual(result1.data.status, 'cancelled');
  assert.ok(result1.data.cancelled_at, 'cancelled_at should be set on first cancellation');

  // Delete the notification to simulate it was missing
  const { error: deleteError } = await supabase
    .from('notifications')
    .delete()
    .eq('token_id', tokenId)
    .eq('type', 'token_cancelled');
  assert.ok(!deleteError, `Delete failed: ${deleteError?.message}`);

  // Second cancellation should re-emit the notification without changing cancelled_at
  const result2 = await supabase.rpc('cancel_walkin_token', { p_token_id: tokenId });
  assert.ok(!result2.error, `Second cancel failed: ${result2.error?.message}`);
  assert.strictEqual(result2.data.status, 'cancelled');
  assert.strictEqual(result2.data.cancelled_at, result1.data.cancelled_at, 'cancelled_at should not change on duplicate cancellation');

  // Verify the notification was re-created
  const { data: notifs } = await supabase
    .from('notifications')
    .select('*')
    .eq('token_id', tokenId)
    .eq('type', 'token_cancelled');

  assert.ok(notifs && notifs.length >= 1, 'Cancellation notification should be re-created');
});

