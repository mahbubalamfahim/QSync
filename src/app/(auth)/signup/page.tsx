import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { QSyncLogo } from '@/components/auth/QSyncLogo';
import { CustomerSignupForm } from '@/components/auth/CustomerSignupForm';
import { isSupabaseConfigured } from '@/lib/env';

export default function CustomerSignupPage() {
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
          <span className="text-xs font-medium text-slate-400">Account</span>
        </div>

        <div className="mt-6">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Make it yours
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Create your QSync customer account to compare diagnostic centres and track live wait times.
          </p>
        </div>

        <div className="mt-6">
          <CustomerSignupForm isConfigured={isSupabaseConfigured()} />
        </div>
      </div>
    </main>
  );
}
