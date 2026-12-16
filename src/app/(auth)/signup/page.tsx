import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { QSyncLogo } from '@/components/auth/QSyncLogo';
import { CustomerSignupForm } from '@/components/auth/CustomerSignupForm';
import { isSupabaseConfigured } from '@/lib/env';

export default function CustomerSignupPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-border-subtle bg-surface p-6 shadow-sm sm:p-8">
        <div className="flex items-center justify-between">
          <Link
            href="/login"
            aria-label="Back to sign in"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border-subtle text-muted hover:bg-surface"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </Link>
          <QSyncLogo />
          <span className="text-xs font-medium text-muted">Account</span>
        </div>

        <div className="mt-6">
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Make it yours
          </h1>
          <p className="mt-1.5 text-sm text-muted">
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
