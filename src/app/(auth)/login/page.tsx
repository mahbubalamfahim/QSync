import { Suspense } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { QSyncLogo } from '@/components/auth/QSyncLogo';
import { CustomerLoginForm } from '@/components/auth/CustomerLoginForm';
import { authFeatureFlags, isSupabaseConfigured } from '@/lib/env';
import { QSyncLoading } from '@/components/shared/QSyncLoading';

async function LoginContent({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const params = await searchParams;

  return (
    <CustomerLoginForm
      nextPath={params.next ?? '/'}
      callbackError={params.error}
      isConfigured={isSupabaseConfigured()}
      googleOAuthEnabled={authFeatureFlags.googleOAuthEnabled}
      phoneOtpEnabled={authFeatureFlags.phoneOtpEnabled}
    />
  );
}

export default function CustomerLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F6F8FC] px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            aria-label="Back to home"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </Link>
          <QSyncLogo />
          <span className="text-xs font-medium text-slate-400">Customer</span>
        </div>

        <div className="mt-6">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Your time matters.
            <br />
            Let&apos;s get you started.
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Sign in with your email and password to manage walk-in tokens and track live queues.
          </p>
        </div>

        <div className="mt-6">
          <Suspense
            fallback={
              <QSyncLoading
                message="Loading sign in..."
                size="sm"
                className="flex min-h-[240px] w-full items-center justify-center rounded-xl bg-slate-50 px-4 py-8"
              />
            }
          >
            <LoginContent searchParams={searchParams} />
          </Suspense>
        </div>
      </div>
    </main>
  );
}
