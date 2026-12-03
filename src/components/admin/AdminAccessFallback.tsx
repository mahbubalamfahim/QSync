import Link from 'next/link';
import { signOut } from '@/app/auth/actions';
import type { AdminWorkspaceResult } from '@/lib/admin/data';

export function AdminAccessFallback({
  result,
}: {
  result: Exclude<AdminWorkspaceResult, { status: 'ready' | 'unauthenticated' }>;
}) {
  if (result.status === 'unconfigured') {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
        Supabase is not configured yet. Configure <code className="font-mono">.env.local</code> to access the workspace.
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-red-200 bg-white p-6 shadow-sm">
      <h1 className="text-lg font-bold text-slate-900">Workspace access required</h1>
      <p className="mt-2 text-sm text-slate-600">
        Your account ({result.userEmail ?? 'signed in'}) is authenticated, but does not have an active{' '}
        <code className="font-mono text-xs">org_admin</code> or{' '}
        <code className="font-mono text-xs">counter_staff</code> membership.
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <Link
          href="/account"
          className="rounded-xl bg-[#1452DF] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0E3FB3]"
        >
          Go to Customer Account
        </Link>
        <form action={signOut}>
          <button
            type="submit"
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Sign out
          </button>
        </form>
      </div>
    </div>
  );
}
