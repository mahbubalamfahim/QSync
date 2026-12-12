'use client';

import Link from 'next/link';
import { useActionState, useState } from 'react';
import { ArrowLeft, ArrowRight, Mail, RefreshCw } from 'lucide-react';
import {
  resendOtpCustomer,
  verifyOtpCustomer,
} from '@/app/auth/actions';
import { QSyncLogo } from '@/components/auth/QSyncLogo';

const initialState: { error?: string; success?: string } = {};

interface VerifyOtpContentProps {
  email: string;
}

function VerifyOtpContent({ email }: VerifyOtpContentProps) {
  const [state, formAction, isPending] = useActionState(verifyOtpCustomer, initialState);
  const [resendState, resendAction, resendPending] = useActionState(
    resendOtpCustomer,
    initialState
  );
  const [code, setCode] = useState('');

  return (
    <div className="space-y-6">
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

      {resendState.error ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700"
        >
          {resendState.error}
        </div>
      ) : null}

      {resendState.success ? (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-800"
        >
          {resendState.success}
        </div>
      ) : null}

      <form action={formAction} className="space-y-4">
        <input type="hidden" name="email" value={email} />

        <div>
          <label htmlFor="otp-code" className="block text-sm font-medium text-slate-700">
            Verification code
          </label>
          <p className="text-xs text-slate-500">
            We sent a verification code to <span className="font-medium">{email}</span>
          </p>
          <div className="relative mt-1.5">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="otp-code"
              name="token"
              type="text"
              required
              maxLength={10}
              minLength={6}
              autoComplete="one-time-code"
              inputMode="numeric"
              placeholder="12345678"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-4 text-sm font-mono text-slate-900 placeholder:text-slate-400 focus:border-[#1452DF] focus:outline-none focus:ring-2 focus:ring-[#1452DF]/20"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={isPending || !email || code.length < 6}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1452DF] px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0E3FB3] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <span>{isPending ? 'Verifying...' : 'Verify code'}</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </form>

      <form action={resendAction} className="space-y-4">
        <input type="hidden" name="email" value={email} />
        <button
          type="submit"
          disabled={resendPending}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {resendPending ? (
            <>
              <RefreshCw className="h-3 w-3 animate-spin" aria-hidden="true" />
              <span>Resending...</span>
            </>
          ) : (
            <>
              <RefreshCw className="h-3 w-3" aria-hidden="true" />
              <span>Resend code</span>
            </>
          )}
        </button>
      </form>

      <p className="text-center text-xs text-slate-500">
        QSync — Know the Wait Before You Go
      </p>

      <p className="text-center text-sm text-slate-600">
        Already verified?{' '}
        <Link href="/login" className="font-semibold text-[#1452DF] hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}

interface VerifyOtpPageProps {
  searchParams: Promise<{ email?: string }>;
}

async function VerifyOtpPageContent({ searchParams }: VerifyOtpPageProps) {
  const params = await searchParams;
  const email = params.email ?? '';

  return (
    <div className="space-y-6">
      {!email ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700"
        >
          Email address is missing. Please sign up again.
        </div>
      ) : null}

      {email ? <VerifyOtpContent email={email} /> : null}

      <p className="text-center text-xs text-slate-500">
        QSync — Know the Wait Before You Go
      </p>

      <p className="text-center text-sm text-slate-600">
        Already verified?{' '}
        <Link href="/login" className="font-semibold text-[#1452DF] hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}

export default function VerifyOtpPage({
  searchParams,
}: VerifyOtpPageProps) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F6F8FC] px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex items-center justify-between">
          <Link
            href="/login"
            aria-label="Back to sign in"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </Link>
          <QSyncLogo />
          <span className="text-xs font-medium text-slate-400">Verify</span>
        </div>

        <div className="mt-6">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Verify your email
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Enter the verification code sent to your email address.
          </p>
        </div>

        <div className="mt-6">
          <VerifyOtpPageContent searchParams={searchParams} />
        </div>
      </div>
    </main>
  );
}