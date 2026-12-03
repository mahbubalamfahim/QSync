'use client';

import { useActionState } from 'react';
import Link from 'next/link';
import { ArrowRight, Info, Lock, Mail } from 'lucide-react';
import { signInCustomer, type AuthActionState } from '@/app/auth/actions';

interface CustomerLoginFormProps {
  nextPath?: string;
  isConfigured: boolean;
  googleOAuthEnabled: boolean;
  phoneOtpEnabled: boolean;
  callbackError?: string;
}

const initialState: AuthActionState = {};

export function CustomerLoginForm({
  nextPath = '/account',
  isConfigured,
  googleOAuthEnabled,
  phoneOtpEnabled,
  callbackError,
}: CustomerLoginFormProps) {
  const [state, formAction, isPending] = useActionState(signInCustomer, initialState);

  return (
    <div className="space-y-6">
      {!isConfigured ? (
        <div
          role="status"
          className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-900"
        >
          Supabase credentials are not set yet. Add your project keys to{' '}
          <code className="font-mono text-xs">.env.local</code> before signing in.
        </div>
      ) : null}

      {callbackError ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700"
        >
          Authentication could not be completed ({callbackError}). Please sign in again.
        </div>
      ) : null}

      {state.error ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700"
        >
          {state.error}
        </div>
      ) : null}

      <form action={formAction} className="space-y-4">
        <input type="hidden" name="next" value={nextPath} />

        <div>
          <label htmlFor="email" className="block text-sm font-medium text-slate-700">
            Email address
          </label>
          <div className="relative mt-1.5">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="email"
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="nadia@example.com"
              className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1452DF] focus:outline-none focus:ring-2 focus:ring-[#1452DF]/20"
            />
          </div>
        </div>

        <div>
          <label htmlFor="password" className="block text-sm font-medium text-slate-700">
            Password
          </label>
          <div className="relative mt-1.5">
            <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="password"
              name="password"
              type="password"
              required
              minLength={8}
              autoComplete="current-password"
              placeholder="••••••••"
              className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1452DF] focus:outline-none focus:ring-2 focus:ring-[#1452DF]/20"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={isPending || !isConfigured}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1452DF] px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0E3FB3] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <span>{isPending ? 'Signing in...' : 'Continue'}</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </form>

      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600 space-y-1.5">
        <div className="flex items-center gap-1.5 font-medium text-slate-700">
          <Info className="h-3.5 w-3.5 text-[#1452DF]" aria-hidden="true" />
          <span>Optional sign-in providers</span>
        </div>
        <p>
          Google OAuth: {googleOAuthEnabled ? 'Configured' : 'Deferred until provider credentials are configured'}.
        </p>
        <p>
          Phone OTP: {phoneOtpEnabled ? 'Configured' : 'Deferred until an SMS provider is configured'}.
        </p>
      </div>

      <p className="text-center text-sm text-slate-600">
        New to QSync?{' '}
        <Link href="/signup" className="font-semibold text-[#1452DF] hover:underline">
          Create an account
        </Link>
      </p>
    </div>
  );
}
