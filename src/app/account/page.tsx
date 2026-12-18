import { Suspense } from 'react';
import { QSyncLoading } from '@/components/shared/QSyncLoading';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { LogOut } from 'lucide-react';
import { signOut } from '@/app/auth/actions';
import { ProfileForm } from '@/components/auth/ProfileForm';
import { QSyncLogo } from '@/components/auth/QSyncLogo';
import { SMSTestButton } from '@/components/auth/SMSTestButton';
import { AppLinkIntegration } from '@/components/auth/AppLinkIntegration';
import { AppLinkSubscriberStatus } from '@/components/auth/AppLinkSubscriberStatus';
import { getAuthContext } from '@/lib/auth/session';
import { getRecentSubscriptionEvents } from '@/lib/applink/subscription-events';
import { ThemeToggle } from '@/components/shared/ThemeToggle';

async function AccountContent() {
  const { isConfigured, user, profile, orgMemberships, emailConfirmed } = await getAuthContext();

  const isAdmin = orgMemberships.some((m) => m.role === 'org_admin');
  let events: Awaited<ReturnType<typeof getRecentSubscriptionEvents>> = [];
  if (isAdmin) {
    events = await getRecentSubscriptionEvents();
  }

  if (!isConfigured) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
        Supabase is not configured yet. Set <code className="font-mono">.env.local</code> first.
      </div>
    );
  }

  if (!user) {
    redirect('/login?next=/account');
  }

  if (!emailConfirmed) {
    redirect(`/verify-otp?email=${encodeURIComponent(user.email ?? '')}`);
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-border-subtle bg-surface p-6 shadow-sm">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#1452DF]">
              Customer Account Foundation
            </p>
            <h1 className="mt-1 text-xl font-bold text-foreground">
              {profile?.full_name || user.email}
            </h1>
            <p className="text-sm text-muted">
              Authenticated via Supabase Email/Password
            </p>
          </div>

          <form action={signOut}>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl border border-border-subtle px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Logout</span>
            </button>
          </form>
        </div>

          <div className="mt-6">
            <ProfileForm profile={profile} email={user.email ?? null} />
          </div>

          <div className="flex flex-col gap-4 md:flex-row">
            <SMSTestButton isAuthenticated={true} />
            <AppLinkIntegration isAuthenticated={true} />
            <AppLinkSubscriberStatus isAuthenticated={true} />
          </div>
      </div>

      {orgMemberships.length > 0 ? (
        <div className="rounded-2xl border border-blue-200 bg-[#EAF0FF] p-5 text-sm">
          <p className="font-semibold text-foreground">Organization Workspace Access</p>
          <p className="mt-1 text-muted">
            Your account belongs to {orgMemberships.length} workspace(s).
          </p>
          <Link
            href="/admin"
            className="mt-3 inline-block rounded-xl bg-[#1452DF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0E3FB3]"
          >
            Open Admin Workspace
          </Link>
        </div>
      ) : null}

      {orgMemberships.some((m) => m.role === 'org_admin') && (
        <div className="rounded-2xl border border-border-subtle bg-surface p-6 shadow-sm">
          <h3 className="text-sm font-semibold text-foreground mb-3">
            Subscription Notification Events
          </h3>
          {events.length === 0 ? (
            <p className="text-xs text-muted">
              No recent subscription notification events.
            </p>
          ) : (
            <ul className="space-y-2">
              {events.map((e, i) => (
                <li
                  key={i}
                  className="text-xs border-b border-border-subtle pb-2 last:border-0 flex flex-col sm:flex-row sm:justify-between sm:items-end gap-1"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-muted">{e.subscriberId}</span>
                    <span className="font-semibold text-muted">{e.status}</span>
                  </div>
                  <span className="text-muted">
                    {new Date(e.createdAt).toLocaleString()}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

export default function AccountPage() {
  return (
    <main className="min-h-screen bg-background px-4 py-8">
      <div className="mx-auto max-w-lg space-y-6">
        <header className="flex items-center justify-between">
          <QSyncLogo subtitle="Know the Wait Before You Go" />
          <div className="flex items-center gap-4">
            <Link href="/bookings" className="text-sm font-medium text-[#1452DF] hover:underline">
              My Bookings
            </Link>
            <Link href="/" className="text-sm font-medium text-[#1452DF] hover:underline">
              Home
            </Link>
            <ThemeToggle />
          </div>
        </header>

        <Suspense
          fallback={
            <QSyncLoading
              message="Loading your account..."
              className="flex min-h-[360px] w-full items-center justify-center rounded-2xl border border-border-subtle bg-surface px-4 py-10 shadow-sm"
            />
          }
        >
          <AccountContent />
        </Suspense>
      </div>
    </main>
  );
}
