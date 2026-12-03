'use client';

import { useActionState, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Check, Lock, Mail, User } from 'lucide-react';
import { signUpCustomer, type AuthActionState } from '@/app/auth/actions';

interface CustomerSignupFormProps {
  isConfigured: boolean;
}

const initialState: AuthActionState = {};

export function CustomerSignupForm({ isConfigured }: CustomerSignupFormProps) {
  const [state, formAction, isPending] = useActionState(signUpCustomer, initialState);
  const [language, setLanguage] = useState<'en' | 'bn'>('en');

  return (
    <div className="space-y-6">
      {!isConfigured ? (
        <div
          role="status"
          className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-900"
        >
          Supabase credentials are not set yet. Add your project keys to{' '}
          <code className="font-mono text-xs">.env.local</code> before creating an account.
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

      {state.success ? (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-800"
        >
          {state.success}
        </div>
      ) : null}

      <form action={formAction} className="space-y-4">
        <input type="hidden" name="preferredLanguage" value={language} />

        <div>
          <label htmlFor="fullName" className="block text-sm font-medium text-slate-700">
            Full name
          </label>
          <div className="relative mt-1.5">
            <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="fullName"
              name="fullName"
              type="text"
              required
              minLength={2}
              autoComplete="name"
              placeholder="Nadia Rahman"
              className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1452DF] focus:outline-none focus:ring-2 focus:ring-[#1452DF]/20"
            />
          </div>
        </div>

        <div>
          <label htmlFor="signup-email" className="block text-sm font-medium text-slate-700">
            Email address
          </label>
          <div className="relative mt-1.5">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="signup-email"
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
          <label htmlFor="signup-password" className="block text-sm font-medium text-slate-700">
            Password
          </label>
          <div className="relative mt-1.5">
            <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="signup-password"
              name="password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              placeholder="Minimum 8 characters"
              className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1452DF] focus:outline-none focus:ring-2 focus:ring-[#1452DF]/20"
            />
          </div>
        </div>

        <fieldset>
          <legend className="block text-sm font-medium text-slate-700">
            Preferred language
          </legend>
          <div className="mt-1.5 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setLanguage('en')}
              aria-pressed={language === 'en'}
              className={`flex items-center justify-between rounded-xl border px-4 py-3 text-sm font-medium transition ${
                language === 'en'
                  ? 'border-[#1452DF] bg-[#EAF0FF] text-[#1452DF]'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <span>English</span>
              {language === 'en' ? <Check className="h-4 w-4" aria-hidden="true" /> : null}
            </button>
            <button
              type="button"
              onClick={() => setLanguage('bn')}
              aria-pressed={language === 'bn'}
              className={`flex items-center justify-between rounded-xl border px-4 py-3 text-sm font-medium transition ${
                language === 'bn'
                  ? 'border-[#1452DF] bg-[#EAF0FF] text-[#1452DF]'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <span>বাংলা (Bangla)</span>
              {language === 'bn' ? <Check className="h-4 w-4" aria-hidden="true" /> : null}
            </button>
          </div>
        </fieldset>

        <button
          type="submit"
          disabled={isPending || !isConfigured}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1452DF] px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0E3FB3] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <span>{isPending ? 'Creating account...' : 'Finish setup'}</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </form>

      <p className="text-center text-xs text-slate-500">
        QSync — Know the Wait Before You Go
      </p>

      <p className="text-center text-sm text-slate-600">
        Already registered?{' '}
        <Link href="/login" className="font-semibold text-[#1452DF] hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
