'use client';

import { useEffect, useTransition, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  AlertTriangle,
  LayoutDashboard,
  ListOrdered,
  LogOut,
  RefreshCw,
  Server,
  ShieldCheck,
} from 'lucide-react';
import { signOut } from '@/app/auth/actions';
import { QSyncLogo } from '@/components/auth/QSyncLogo';
import type { AdminWorkspaceSnapshot } from '@/lib/admin/data';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';

interface AdminWorkspaceShellProps {
  workspace: AdminWorkspaceSnapshot;
  title: string;
  subtitle: string;
  children: ReactNode;
}

const NAV_ITEMS = [
  { href: '/admin', label: 'Overview', Icon: LayoutDashboard },
  { href: '/admin/queue', label: 'Queue Management', Icon: ListOrdered },
  { href: '/admin/services', label: 'Services & Counters', Icon: Server },
] as const;

export function AdminWorkspaceShell({
  workspace,
  title,
  subtitle,
  children,
}: AdminWorkspaceShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [isRefreshing, startRefreshTransition] = useTransition();

  const { activeOrg, memberships, overloadedServices, todayDhakaDate, loadError, userEmail } =
    workspace;

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    let refreshTimer: ReturnType<typeof setTimeout> | null = null;

    const scheduleRefresh = () => {
      if (refreshTimer) clearTimeout(refreshTimer);
      refreshTimer = setTimeout(() => {
        startRefreshTransition(() => {
          router.refresh();
        });
      }, 350);
    };

    const channel = supabase
      .channel(`admin-workspace-${activeOrg.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'tokens', filter: `organization_id=eq.${activeOrg.id}` },
        scheduleRefresh
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'counters', filter: `organization_id=eq.${activeOrg.id}` },
        scheduleRefresh
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'queue_sessions',
          filter: `organization_id=eq.${activeOrg.id}`,
        },
        scheduleRefresh
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'queue_activity_logs',
          filter: `organization_id=eq.${activeOrg.id}`,
        },
        scheduleRefresh
      )
      .subscribe();

    return () => {
      if (refreshTimer) clearTimeout(refreshTimer);
      void supabase.removeChannel(channel);
    };
  }, [activeOrg.id, router]);

  function handleOrgSwitch(nextOrgId: string) {
    const params = new URLSearchParams();
    params.set('org', nextOrgId);
    router.push(`${pathname}?${params.toString()}`);
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Top Bar */}
      <header className="border-b border-border-subtle bg-surface">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <QSyncLogo subtitle="Organization Workspace" />
            <span className="hidden rounded-full bg-[#EAF0FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#1452DF] sm:inline-flex items-center gap-1">
              <ShieldCheck className="h-3 w-3" aria-hidden="true" />
              <span>{activeOrg.role === 'org_admin' ? 'Org Admin' : 'Counter Staff'}</span>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {memberships.length > 1 ? (
              <select
                aria-label="Switch organization"
                value={activeOrg.id}
                onChange={(e) => handleOrgSwitch(e.target.value)}
                className="rounded-xl border border-border-subtle bg-surface px-3 py-1.5 text-xs font-semibold text-muted"
              >
                {memberships.map((m) => (
                  <option key={m.organizationId} value={m.organizationId}>
                    {m.orgCode} · {m.name}
                  </option>
                ))}
              </select>
            ) : null}

            <button
              type="button"
              onClick={() => startRefreshTransition(() => router.refresh())}
              disabled={isRefreshing}
              className="inline-flex items-center gap-1.5 rounded-xl border border-border-subtle bg-surface px-3 py-1.5 text-xs font-semibold text-muted hover:bg-surface disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin text-[#1452DF]' : ''}`}
                aria-hidden="true"
              />
              <span>{isRefreshing ? 'Syncing' : 'Refresh'}</span>
            </button>

            <Link
              href="/"
              className="rounded-xl border border-border-subtle bg-surface px-3 py-1.5 text-xs font-semibold text-muted hover:bg-surface"
            >
              Customer Home
            </Link>

            <form action={signOut}>
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-xl border border-border-subtle bg-surface px-3 py-1.5 text-xs font-semibold text-muted hover:bg-red-50 hover:text-red-700"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sign out</span>
              </button>
            </form>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[220px_1fr]">
        {/* Sidebar Navigation (Figma Page 27) */}
        <aside className="space-y-3">
          <nav aria-label="Admin workspace navigation" className="flex gap-2 overflow-x-auto lg:flex-col">
            {NAV_ITEMS.map(({ href, label, Icon }) => {
              const active = pathname === href;
              const targetHref = `${href}?org=${encodeURIComponent(activeOrg.id)}`;
              return (
                <Link
                  key={href}
                  href={targetHref}
                  aria-current={active ? 'page' : undefined}
                  className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-semibold transition sm:text-sm ${
                    active
                      ? 'bg-[#1452DF] text-white shadow-xs'
                      : 'border border-border-subtle bg-surface text-muted hover:bg-surface'
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span>{label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="hidden rounded-2xl border border-border-subtle bg-surface p-4 text-xs text-muted lg:block">
            <p className="font-mono text-[11px] font-semibold text-[#1452DF]">
              {activeOrg.orgCode}
            </p>
            <p className="mt-1 font-semibold text-foreground">{activeOrg.name}</p>
            <p className="mt-1 text-[11px] text-muted">
              Date: {todayDhakaDate} (Dhaka)
            </p>
            {userEmail ? (
              <p className="mt-1 truncate text-[11px] text-muted">{userEmail}</p>
            ) : null}
          </div>
        </aside>

        {/* Main Workspace Content */}
        <main className="min-w-0 space-y-5">
          {/* Demo Snapshot Banner (Figma Page 27) */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-950">
            <div className="flex flex-wrap items-center gap-2">
              {activeOrg.isDemo ? (
                <span className="rounded-full bg-amber-200/80 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-900">
                  DEMO DATA
                </span>
              ) : null}
              <span>
                Live workspace snapshot for <strong>{activeOrg.name}</strong> ({todayDhakaDate})
              </span>
            </div>
            <span className="font-mono text-[11px] text-amber-800">{activeOrg.orgCode}</span>
          </div>

          {/* Overload Alert (Figma Pages 27-28) */}
          {overloadedServices.length > 0 ? (
            <div
              role="status"
              className="flex flex-col gap-2 rounded-2xl border border-orange-200 bg-orange-50 p-4 text-xs text-orange-950 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-orange-600" aria-hidden="true" />
                <div>
                  <p className="font-bold">Queue overload alert</p>
                  <p className="mt-0.5">
                    High wait volume detected on:{' '}
                    {overloadedServices.map((s) => `${s.name} (${s.waitingCount} waiting)`).join(', ')}.
                  </p>
                </div>
              </div>
              <Link
                href={`/admin/services?org=${encodeURIComponent(activeOrg.id)}`}
                className="shrink-0 rounded-xl bg-surface px-3 py-1.5 font-semibold text-orange-800 ring-1 ring-orange-200 hover:bg-orange-100/60"
              >
                Review counters
              </Link>
            </div>
          ) : null}

          {loadError ? (
            <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-800">
              {loadError}
            </div>
          ) : null}

          <div>
            <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
              {title}
            </h1>
            <p className="mt-0.5 text-xs text-muted sm:text-sm">{subtitle}</p>
          </div>

          {children}
        </main>
      </div>
    </div>
  );
}
