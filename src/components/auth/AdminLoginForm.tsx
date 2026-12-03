'use client';

import { useActionState } from 'react';
import { ArrowRight, Building2, Lock, Mail } from 'lucide-react';
import { signInAdminWorkspace, type AuthActionState } from '@/app/auth/actions';

interface AdminLoginFormProps {
  isConfigured: boolean;
}

const initialState: AuthActionState = {};

export function AdminLoginForm({ isConfigured }: AdminLoginFormProps) {
  const [state, formAction, isPending] = useActionState(signInAdminWorkspace, initialState);

  return (
    <div className="space-y-5">
      {!isConfigured ? (
        <div
          role="status"
          className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-900"
        >
          Supabase credentials are not set yet. Configure{' '}
          <code className="font-mono text-xs">.env.local</code> before signing in.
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
        <div>
          <label htmlFor="orgCode" className="block text-sm font-medium text-slate-700">
            Organization ID
          </label>
          <div className="relative mt-1.5">
            <Building2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="orgCode"
              name="orgCode"
              type="text"
              required
              placeholder="PDC-DEMO-01"
              className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-4 text-sm uppercase text-slate-900 placeholder:normal-case placeholder:text-slate-400 focus:border-[#1452DF] focus:outline-none focus:ring-2 focus:ring-[#1452DF]/20"
            />
          </div>
        </div>

        <div>
          <label htmlFor="admin-email" className="block text-sm font-medium text-slate-700">
            Work email
          </label>
          <div className="relative mt-1.5">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="admin-email"
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="admin@diagnostic-demo.example"
              className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1452DF] focus:outline-none focus:ring-2 focus:ring-[#1452DF]/20"
            />
          </div>
        </div>

        <div>
          <label htmlFor="admin-password" className="block text-sm font-medium text-slate-700">
            Password
          </label>
          <div className="relative mt-1.5">
            <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="admin-password"
              name="password"
              type="password"
              required
              minLength={8}
              autoComplete="current-password"
              placeholder="••••••••••••"
              className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1452DF] focus:outline-none focus:ring-2 focus:ring-[#1452DF]/20"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={isPending || !isConfigured}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1452DF] px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0E3FB3] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <span>{isPending ? 'Verifying workspace...' : 'Sign in to workspace'}</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </form>
    </div>
  );
}
