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

  const nextPath = String(formData.get('next') ?? '/account');
  const safeNext = nextPath.startsWith('/') && !nextPath.startsWith('//') ? nextPath : '/account';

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
    preferredLanguage: formData.get('preferredLanguage') ?? 'en',
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Invalid sign-up details.' };
  }

  const supabase = await createSupabaseServerClient();
  const appUrl = process.env.NEXT_PUBLIC_APP_URL?.trim() || 'http://localhost:3000';

  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      emailRedirectTo: `${appUrl}/auth/callback`,
      data: {
        full_name: parsed.data.fullName,
        preferred_language: parsed.data.preferredLanguage,
      },
    },
  });

  if (error) {
    return { error: error.message };
  }

  if (data.user && data.session) {
    await supabase
      .from('profiles')
      .update({
        full_name: parsed.data.fullName,
        preferred_language: parsed.data.preferredLanguage,
      })
      .eq('id', data.user.id);

    revalidatePath('/', 'layout');
    redirect('/account');
  }

  return {
    success:
      'Account created. Check your email for the confirmation link before signing in.',
  };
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
