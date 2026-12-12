'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { isSupabaseConfigured } from '@/lib/env';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import {
  adminSignInSchema,
  customerSignInSchema,
  customerSignUpSchema,
  updateProfileSchema,
} from '@/lib/validators/auth';

export interface AuthActionState {
  error?: string;
  success?: string;
}

function getAppUrl(): string {
  const configuredUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configuredUrl) {
    return configuredUrl;
  }
  // Local development fallback only
  return 'http://localhost:3000';
}

function isDuplicateEmailError(message: string): boolean {
  const lower = message.toLowerCase();
  return (
    lower.includes('already registered') ||
    lower.includes('user already exists') ||
    lower.includes('already exists') ||
    lower.includes('duplicate')
  );
}

export async function signInCustomer(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  if (!isSupabaseConfigured()) {
    return { error: 'Supabase environment variables are not configured yet.' };
  }

  const parsed = customerSignInSchema.safeParse({
    email: formData.get('email'),
    password: formData.get('password'),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Invalid login input.' };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    return { error: 'Invalid email or password.' };
  }

  const nextPath = String(formData.get('next') ?? '/');
  const safeNext = nextPath.startsWith('/') && !nextPath.startsWith('//') ? nextPath : '/';

  revalidatePath('/', 'layout');
  redirect(safeNext);
}

export async function signUpCustomer(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  if (!isSupabaseConfigured()) {
    return { error: 'Supabase environment variables are not configured yet.' };
  }

  const parsed = customerSignUpSchema.safeParse({
    fullName: formData.get('fullName'),
    email: formData.get('email'),
    password: formData.get('password'),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Invalid sign-up details.' };
  }

  const supabase = await createSupabaseServerClient();
  const appUrl = getAppUrl();

  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      emailRedirectTo: `${appUrl}/auth/callback`,
      data: {
        full_name: parsed.data.fullName,
      },
    },
  });

  if (error) {
    if (isDuplicateEmailError(error.message)) {
      return { error: 'This email is already registered. Please use another email or sign in.' };
    }
    return { error: 'Unable to create account. Please try again.' };
  }

  if (!data.user) {
    return { error: 'Unable to create account. Please try again.' };
  }

  // Supabase may return error: null but empty identities for an existing email
  // when email confirmations are enabled. Treat missing/empty identities as a
  // duplicate email and refuse signup.
  const identities = data.user.identities;
  if (!identities || identities.length === 0) {
    return { error: 'This email is already registered. Please use another email or sign in.' };
  }

  // Store full name in profile if user was created
  const { error: profileError } = await supabase
    .from('profiles')
    .insert({
      id: data.user.id,
      full_name: parsed.data.fullName,
      preferred_language: 'en',
    });

  if (profileError) {
    // Non-fatal: profile insert failure should not block signup flow
    console.error('[signUpCustomer] Profile insert failed:', profileError.message);
  }

  // With email confirmations enabled (production), signUp() sends exactly one
  // confirmation email containing a token. The user verifies it at /verify-otp
  // using verifyOtp({ type: 'email' }). No session is created yet.
  //
  // With confirmations disabled (local development), signUp() auto-confirms the
  // user and returns a session. The user can proceed directly to /account.
  if (data.session) {
    revalidatePath('/', 'layout');
    redirect('/account');
  }

  revalidatePath('/', 'layout');
  redirect(`/verify-otp?email=${encodeURIComponent(parsed.data.email)}`);
}

export async function verifyOtpCustomer(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  if (!isSupabaseConfigured()) {
    return { error: 'Supabase environment variables are not configured yet.' };
  }

  const email = String(formData.get('email') ?? '');
  const token = String(formData.get('token') ?? '');

  if (!email || !token) {
    return { error: 'Email and verification code are required.' };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.verifyOtp({
    token,
    type: 'email',
    email,
  });

  if (error) {
    if (isDuplicateEmailError(error.message) || error.message.includes('invalid')) {
      return { error: 'Invalid or expired verification code. Please request a new code.' };
    }
    return { error: 'Unable to verify code. Please try again.' };
  }

  revalidatePath('/', 'layout');
  redirect('/account');
}

export async function resendOtpCustomer(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  if (!isSupabaseConfigured()) {
    return { error: 'Supabase environment variables are not configured yet.' };
  }

  const email = String(formData.get('email') ?? '');

  if (!email) {
    return { error: 'Email address is required.' };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
  });

  if (error) {
    return { error: 'Unable to resend verification code. Please try again.' };
  }

  return { success: 'A new verification code has been sent to your email.' };
}

export async function signInAdminWorkspace(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  if (!isSupabaseConfigured()) {
    return { error: 'Supabase environment variables are not configured yet.' };
  }

  const parsed = adminSignInSchema.safeParse({
    orgCode: formData.get('orgCode'),
    email: formData.get('email'),
    password: formData.get('password'),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Invalid workspace credentials.' };
  }

  const supabase = await createSupabaseServerClient();

  const { data: authData, error: signInError } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (signInError || !authData.user) {
    return { error: 'Invalid email or password.' };
  }

  const { data: org } = await supabase
    .from('organizations')
    .select('id, org_code')
    .eq('org_code', parsed.data.orgCode)
    .eq('is_active', true)
    .maybeSingle();

  if (!org) {
    await supabase.auth.signOut();
    return { error: 'Organization ID was not found or is inactive.' };
  }

  const { data: membership } = await supabase
    .from('organization_members')
    .select('id, role, is_active')
    .eq('organization_id', org.id)
    .eq('user_id', authData.user.id)
    .eq('is_active', true)
    .maybeSingle();

  if (!membership) {
    await supabase.auth.signOut();
    return { error: 'Your account is not authorized for this organization workspace.' };
  }

  revalidatePath('/', 'layout');
  redirect('/admin');
}

export async function updateProfile(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  if (!isSupabaseConfigured()) {
    return { error: 'Supabase environment variables are not configured yet.' };
  }

  const parsed = updateProfileSchema.safeParse({
    fullName: formData.get('fullName'),
    preferredLanguage: formData.get('preferredLanguage'),
    largeTextMode: formData.get('largeTextMode') === 'on',
    lowDataMode: formData.get('lowDataMode') === 'on',
    notificationsEnabled: formData.get('notificationsEnabled') === 'on',
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Invalid profile values.' };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: 'Session expired. Please sign in again.' };
  }

  const { error } = await supabase
    .from('profiles')
    .update({
      full_name: parsed.data.fullName,
      preferred_language: parsed.data.preferredLanguage,
      large_text_mode: parsed.data.largeTextMode,
      low_data_mode: parsed.data.lowDataMode,
      notifications_enabled: parsed.data.notificationsEnabled,
    })
    .eq('id', user.id);

  if (error) {
    console.error('[updateProfile] Failed to update profile:', {
      code: error.code,
      message: error.message,
      details: error.details,
      hint: error.hint,
      userId: user.id,
    });
    return { error: 'Unable to update profile right now.' };
  }

  revalidatePath('/account');
  return { success: 'Preferences saved.' };
}

export async function signOut(): Promise<void> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut();
  }
  revalidatePath('/', 'layout');
  redirect('/');
}