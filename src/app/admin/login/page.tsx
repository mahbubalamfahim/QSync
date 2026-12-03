import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import { QSyncLogo } from '@/components/auth/QSyncLogo';
import { AdminLoginForm } from '@/components/auth/AdminLoginForm';
import { isSupabaseConfigured } from '@/lib/env';

export default function AdminLoginPage() {
  return (
    <main className="grid min-h-screen grid-cols-1 lg:grid-cols-2">
      {/* Left Brand Panel (matches PDF Page 26 blue-and-white split) */}
      <section className="flex flex-col justify-between bg-gradient-to-br from-[#1452DF] to-[#0A3194] p-8 text-white lg:p-14">
        <div className="flex items-center justify-between">
          <QSyncLogo inverted />
          <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-blue-50">
            DEMO DATA WORKSPACE
          </span>
        </div>

        <div className="my-12 max-w-md space-y-6">
          <p className="text-xs font-semibold uppercase tracking-widest text-blue-200">
            Organization Workspace
          </p>
          <h1 className="text-4xl font-bold tracking-tight leading-tight">
            Better queues.
            <br />
            Clearer waits.
          </h1>
          <p className="text-sm text-blue-100 leading-relaxed">
            Manage diagnostic counters, call walk-in tokens in real time, and give patients transparent waiting estimates before they leave home.
          </p>

          <div className="rounded-2xl bg-white p-5 text-slate-900 shadow-lg">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span className="font-semibold text-slate-700">Know the Wait Before You Go</span>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 font-medium text-emerald-700">
                Realtime Ready
              </span>
            </div>
            <p className="mt-3 text-xs text-slate-600">
              Demo diagnostic centres seeded in PostgreSQL are simulated records and are not connected to real institutions.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-blue-100">
          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          <span>Role-based access enforced via Supabase Auth and Row Level Security.</span>
        </div>
      </section>

      {/* Right Login Form */}
      <section className="flex flex-col justify-center bg-white px-6 py-12 sm:px-12 lg:px-20">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-8 flex items-center justify-between text-sm">
            <Link href="/" className="font-medium text-slate-500 hover:text-slate-900">
              ← Back to QSync
            </Link>
            <Link href="/login" className="font-medium text-[#1452DF] hover:underline">
              Customer sign in
            </Link>
          </div>

          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Welcome back
          </h2>
          <p className="mt-1.5 text-sm text-slate-600">
            Sign in to your diagnostic centre workspace with your Organization ID and staff credentials.
          </p>

          <div className="mt-6">
            <AdminLoginForm isConfigured={isSupabaseConfigured()} />
          </div>
        </div>
      </section>
    </main>
  );
}
