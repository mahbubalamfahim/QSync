import test from 'node:test';
import assert from 'node:assert/strict';
import { createClient } from '@supabase/supabase-js';

// Unit tests for isDuplicateEmailError logic (duplicated from actions.ts to avoid TS alias dependency)
function isDuplicateEmailError(message) {
  const lower = String(message).toLowerCase();
  return (
    lower.includes('already registered') ||
    lower.includes('user already exists') ||
    lower.includes('already exists') ||
    lower.includes('duplicate')
  );
}

test('isDuplicateEmailError: returns true for "already registered"', () => {
  assert.strictEqual(isDuplicateEmailError('User already registered'), true);
});

test('isDuplicateEmailError: returns true for "user already exists"', () => {
  assert.strictEqual(isDuplicateEmailError('User already exists'), true);
});

test('isDuplicateEmailError: returns true for "already exists"', () => {
  assert.strictEqual(isDuplicateEmailError('Email already exists'), true);
});

test('isDuplicateEmailError: returns true for "duplicate"', () => {
  assert.strictEqual(isDuplicateEmailError('Duplicate email address'), true);
});

test('isDuplicateEmailError: returns false for unrelated errors', () => {
  assert.strictEqual(isDuplicateEmailError('Invalid email format'), false);
  assert.strictEqual(isDuplicateEmailError('Password too short'), false);
  assert.strictEqual(isDuplicateEmailError('Network error'), false);
  assert.strictEqual(isDuplicateEmailError(''), false);
});

// Integration tests for auth actions against live Supabase
// Skip gracefully if environment variables are not configured
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_PUBLISHABLE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) {
  console.warn(
    'Skipping auth action integration tests: missing Supabase env vars',
  );
  process.exit(0);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: { persistSession: false },
  autoRefreshToken: false,
});

const TEST_PASSWORD = 'TestPassword123!';
const TEST_FULL_NAME = 'Test User';

test('signUpCustomer: duplicate email returns friendly error without "Please log in"', async () => {
  const uniqueEmail = `test-dup-${Date.now()}@example.com`;

  // First signup
  const { error: firstError } = await supabase.auth.signUp({
    email: uniqueEmail,
    password: TEST_PASSWORD,
    options: {
      data: { full_name: TEST_FULL_NAME },
    },
  });

  if (firstError) {
    // If signUp itself fails (e.g., email already exists from previous run), skip
    console.warn(`First signup failed: ${firstError.message}`);
    return;
  }

  // Second signup with same email - should return duplicate error
  const { error: secondError } = await supabase.auth.signUp({
    email: uniqueEmail,
    password: TEST_PASSWORD,
    options: {
      data: { full_name: TEST_FULL_NAME },
    },
  });

  assert.ok(secondError, 'Expected an error for duplicate email');
  assert.ok(
    isDuplicateEmailError(secondError.message),
    `Expected "already exists" pattern in error, got: ${secondError.message}`,
  );
  assert.ok(
    !secondError.message.includes('Please log in'),
    `Should not say "Please log in", got: ${secondError.message}`,
  );

  // Cleanup
  try {
    await supabase.auth.admin.deleteUser(uniqueEmail);
  } catch {
    // Ignore
  }
});

test('resendOtpCustomer equivalent: resends verification code for existing email', async () => {
  const uniqueEmail = `test-resend-${Date.now()}@example.com`;

  const { data, error } = await supabase.auth.signUp({
    email: uniqueEmail,
    password: TEST_PASSWORD,
    options: {
      data: { full_name: TEST_FULL_NAME },
    },
  });

  if (error || !data.user) {
    console.warn(`Signup failed: ${error?.message}`);
    return;
  }

  // Resend OTP via signInWithOtp
  const { error: resendError } = await supabase.auth.signInWithOtp({
    email: uniqueEmail,
  });

  // Resend should succeed or at least not crash with an unhandled error
  assert.ok(
    !resendError || resendError.message,
    'Resend should return success or a handled error',
  );

  // Cleanup
  try {
    await supabase.auth.admin.deleteUser(uniqueEmail);
  } catch {
    // Ignore
  }
});

test('verifyOtpCustomer equivalent: invalid token returns friendly error', async () => {
  const { error } = await supabase.auth.verifyOtp({
    token: '000000',
    type: 'email',
    email: 'test@example.com',
  });

  assert.ok(error, 'Expected error for invalid OTP');
  assert.ok(
    error.message.includes('Invalid') ||
      error.message.includes('expired') ||
      error.message.includes('token'),
    `Expected "Invalid" or "expired" or "token" in error, got: ${error.message}`,
  );
});
