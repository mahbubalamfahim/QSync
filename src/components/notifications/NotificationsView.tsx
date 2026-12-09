'use client';

import { useEffect, useMemo, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Bell,
  BellOff,
  CheckCheck,
  Compass,
  Home,
  LogIn,
  Radio,
  RefreshCw,
  Settings,
  Ticket,
  User,
} from 'lucide-react';
import type { NotificationsPageData, NotificationsPageItem } from '@/lib/home/data';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import type { NotificationType } from '@/types/database';

interface NotificationsViewProps {
  data: NotificationsPageData;
}

const TYPE_META: Record<NotificationType, { label: string; badgeClass: string }> = {
  two_ahead: {
    label: 'Queue reminder',
    badgeClass: 'bg-amber-50 text-amber-800 ring-amber-200',
  },
  token_called: {
    label: 'Queue reminder',
    badgeClass: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  },
  booking_confirmed: {
    label: 'Token booking confirmation',
    badgeClass: 'bg-blue-50 text-[#1452DF] ring-blue-200',
  },
  token_cancelled: {
    label: 'Token cancelled',
    badgeClass: 'bg-slate-100 text-slate-700 ring-slate-200',
  },
  token_held: {
    label: 'Queue position updated',
    badgeClass: 'bg-amber-50 text-amber-800 ring-amber-200',
  },
  token_skipped: {
    label: 'Queue position updated',
    badgeClass: 'bg-red-50 text-red-700 ring-red-200',
  },
  announcement: {
    label: 'Service announcement',
    badgeClass: 'bg-slate-100 text-slate-700 ring-slate-200',
  },
};

function getInitials(nameOrEmail: string): string {
  const parts = nameOrEmail.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
  }
  return nameOrEmail.slice(0, 2).toUpperCase();
}

function getDhakaDateKey(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Dhaka',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

function formatDhakaTime(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) return isoTimestamp;
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Dhaka',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

function getHistoricalBadgeLabel(tokenStatus: NotificationsPageItem['tokenStatus']): string | null {
  if (tokenStatus === 'cancelled') return 'Historical · Token cancelled';
  if (tokenStatus === 'completed') return 'Historical · Token completed';
  if (tokenStatus === 'skipped') return 'Historical · Token skipped';
  return null;
}

function NotificationCard({
  item,
  largeText,
  isUpdating,
  onMarkOneRead,
}: {
  item: NotificationsPageItem;
  largeText: boolean;
  isUpdating: boolean;
  onMarkOneRead: (notificationId: string) => void;
}) {
  const meta = TYPE_META[item.type] ?? TYPE_META.announcement;
  const historicalLabel = getHistoricalBadgeLabel(item.tokenStatus);
  const isHistorical = historicalLabel !== null;
  const isActiveUnread = !item.isRead && !isHistorical;

  return (
    <li
      className={`rounded-2xl border p-4 shadow-2xs transition ${
        isHistorical
          ? 'border-slate-200 bg-slate-50/80'
          : isActiveUnread
            ? 'border-blue-200 bg-[#EAF0FF]/55'
            : 'border-slate-200 bg-white'
      }`}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            {isActiveUnread ? (
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#1452DF]"
                aria-label="Unread alert"
              />
            ) : null}
            {historicalLabel ? (
              <span className="inline-flex items-center rounded-full bg-slate-200/80 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 ring-1 ring-slate-300">
                {historicalLabel}
              </span>
            ) : (
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ${meta.badgeClass}`}
              >
                {meta.label}
              </span>
            )}
            <span className="text-[11px] text-slate-500">
              {formatDhakaTime(item.createdAt)} (Dhaka)
            </span>
          </div>

          <h3
            className={`font-semibold ${
              isHistorical ? 'text-slate-700' : 'text-slate-900'
            } ${largeText ? 'text-base' : 'text-sm'}`}
          >
            {item.title}
          </h3>
          <p className={`text-slate-600 ${largeText ? 'text-sm' : 'text-xs'}`}>{item.body}</p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {!item.isRead ? (
            <button
              type="button"
              onClick={() => onMarkOneRead(item.id)}
              disabled={isUpdating}
              className="rounded-xl border border-blue-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#1452DF] transition hover:bg-[#EAF0FF] disabled:opacity-50"
            >
              Mark read
            </button>
          ) : null}
          {item.tokenId ? (
            <Link
              href={`/tokens/${encodeURIComponent(item.tokenId)}`}
              className={
                isHistorical
                  ? 'inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50'
                  : 'inline-flex items-center gap-1 rounded-xl bg-[#1452DF] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#0E3FB3]'
              }
            >
              {!isHistorical ? <Radio className="h-3.5 w-3.5" aria-hidden="true" /> : null}
              <span>{isHistorical ? 'View token' : 'Track token'}</span>
            </Link>
          ) : null}
        </div>
      </div>
    </li>
  );
}

export function NotificationsView({ data }: NotificationsViewProps) {
  const router = useRouter();
  const [isRefreshing, startRefreshTransition] = useTransition();
  const [locallyReadIds, setLocallyReadIds] = useState<Record<string, boolean>>({});
  const [isUpdating, setIsUpdating] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const largeText = data.auth.largeTextMode;
  const lowDataMode = data.auth.lowDataMode;
  const isConfigured = data.auth.isConfigured;
  const userId = data.auth.userId;

  useEffect(() => {
    if (!isConfigured || !userId || lowDataMode) return;

    const supabase = createSupabaseBrowserClient();
    const channel = supabase
      .channel(`qsync-notifications-page-${userId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`,
        },
        () => {
          startRefreshTransition(() => {
            router.refresh();
          });
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'tokens',
          filter: `user_id=eq.${userId}`,
        },
        () => {
          startRefreshTransition(() => {
            router.refresh();
          });
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [isConfigured, lowDataMode, router, userId]);

  const notifications = useMemo(
    () =>
      data.notifications.map((item) => ({
        ...item,
        isRead: item.isRead || Boolean(locallyReadIds[item.id]),
      })),
    [data.notifications, locallyReadIds]
  );

  const unreadIds = useMemo(
    () => notifications.filter((item) => !item.isRead).map((item) => item.id),
    [notifications]
  );

  const { todaysAlerts, earlierAlerts } = useMemo(() => {
    const today: NotificationsPageItem[] = [];
    const earlier: NotificationsPageItem[] = [];
    for (const item of notifications) {
      if (getDhakaDateKey(item.createdAt) === data.todayDhakaDate) {
        today.push(item);
      } else {
        earlier.push(item);
      }
    }
    return { todaysAlerts: today, earlierAlerts: earlier };
  }, [data.todayDhakaDate, notifications]);

  function handleManualRefresh() {
    startRefreshTransition(() => {
      router.refresh();
    });
  }

  async function markNotificationIdsRead(targetIds: string[], errorText: string) {
    if (!isConfigured || !userId || targetIds.length === 0) return;

    const previous = locallyReadIds;
    setActionError(null);
    setIsUpdating(true);
    setLocallyReadIds((prev) => {
      const next = { ...prev };
      for (const id of targetIds) {
        next[id] = true;
      }
      return next;
    });

    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .in('id', targetIds)
      .eq('user_id', userId);

    setIsUpdating(false);

    if (error) {
      setLocallyReadIds(previous);
      setActionError(errorText);
      return;
    }

    startRefreshTransition(() => {
      router.refresh();
    });
  }

  return (
    <div
      className={`min-h-screen bg-[#F6F8FC] text-slate-900 pb-24 sm:pb-10 ${
        largeText ? 'text-base' : 'text-sm'
      }`}
    >
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <Link
              href="/"
              aria-label="Back to Home"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </Link>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate text-base font-bold text-slate-900 sm:text-lg">
                  Notifications
                </h1>
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-800">
                  DEMO DATA
                </span>
                {lowDataMode ? (
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                    Low data mode
                  </span>
                ) : null}
              </div>
              <p className="truncate text-[11px] text-slate-500">
                Queue reminders, token confirmations &amp; service alerts
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleManualRefresh}
              disabled={isRefreshing}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>Refresh</span>
            </button>

            <nav aria-label="Primary navigation" className="hidden items-center gap-1 sm:flex">
              <Link
                href="/"
                className="rounded-xl px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100"
              >
                Home
              </Link>
              <Link
                href="/bookings"
                className="rounded-xl px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100"
              >
                My Bookings
              </Link>
              <Link
                href="/explore"
                className="rounded-xl px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100"
              >
                Explore
              </Link>
              <Link
                href="/account"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#EAF0FF] text-xs font-bold text-[#1452DF]"
                aria-label="Account"
              >
                {data.auth.displayName ? (
                  getInitials(data.auth.displayName)
                ) : (
                  <User className="h-4 w-4" aria-hidden="true" />
                )}
              </Link>
            </nav>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-5 px-4 py-6 sm:px-6">
        {data.requiresAuth ? (
          <section className="rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm sm:p-8">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EAF0FF] text-[#1452DF]">
              <Bell className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2 className="mt-4 text-lg font-bold text-slate-900">
              Sign in to view your notifications
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Queue reminders, booking confirmations, and status updates are private to your account.
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/login?next=%2Fnotifications"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1452DF] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#0E3FB3] sm:text-sm"
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                <span>Sign in</span>
              </Link>
              <Link
                href="/explore"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 sm:text-sm"
              >
                <span>Browse centres</span>
              </Link>
            </div>
          </section>
        ) : data.loadError ? (
          <section
            role="alert"
            className="rounded-2xl border border-red-200 bg-white p-6 text-center shadow-sm"
          >
            <p className="text-sm font-semibold text-red-700">{data.loadError}</p>
            <button
              type="button"
              onClick={handleManualRefresh}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#1452DF] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#0E3FB3]"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Retry</span>
            </button>
          </section>
        ) : (
          <>
            <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                    data.notificationsEnabled
                      ? 'bg-[#EAF0FF] text-[#1452DF]'
                      : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {data.notificationsEnabled ? (
                    <Bell className="h-5 w-5" aria-hidden="true" />
                  ) : (
                    <BellOff className="h-5 w-5" aria-hidden="true" />
                  )}
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    Queue reminders:{' '}
                    <span
                      className={
                        data.notificationsEnabled ? 'text-emerald-700' : 'text-amber-700'
                      }
                    >
                      {data.notificationsEnabled ? 'Enabled' : 'Paused'}
                    </span>
                  </p>
                  <p className="text-xs text-slate-500">
                    Manage reminder preferences and accessibility modes in Account settings.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {unreadIds.length > 0 ? (
                  <button
                    type="button"
                    onClick={() =>
                      void markNotificationIdsRead(
                        unreadIds,
                        'Could not mark all notifications as read.'
                      )
                    }
                    disabled={isUpdating}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#1452DF] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#0E3FB3] disabled:opacity-50"
                  >
                    <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {isUpdating
                        ? 'Updating...'
                        : `Mark all as read (${unreadIds.length})`}
                    </span>
                  </button>
                ) : null}
                <Link
                  href="/account"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  <Settings className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Reminder settings</span>
                </Link>
              </div>
            </section>

            {actionError ? (
              <p role="alert" className="rounded-xl bg-red-50 px-4 py-2.5 text-xs text-red-700">
                {actionError}
              </p>
            ) : null}

            {notifications.length === 0 ? (
              <section className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-2xs">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
                  <Bell className="h-6 w-6" aria-hidden="true" />
                </div>
                <h2 className="mt-4 text-base font-bold text-slate-900">
                  No notifications yet
                </h2>
                <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                  Booking confirmations, 2-ahead reminders, and counter calls will appear here.
                </p>
                <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                  <Link
                    href="/explore"
                    className="rounded-xl bg-[#1452DF] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#0E3FB3]"
                  >
                    Explore centres
                  </Link>
                  <Link
                    href="/bookings"
                    className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                  >
                    My Bookings
                  </Link>
                </div>
              </section>
            ) : (
              <div className="space-y-6">
                {todaysAlerts.length > 0 ? (
                  <section aria-label="Today's alerts" className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Today&apos;s alerts ({todaysAlerts.length})
                      </h2>
                    </div>
                    <ul className="space-y-3">
                      {todaysAlerts.map((item) => (
                        <NotificationCard
                          key={item.id}
                          item={item}
                          largeText={largeText}
                          isUpdating={isUpdating}
                          onMarkOneRead={(id) =>
                            void markNotificationIdsRead([id], 'Could not mark notification as read.')
                          }
                        />
                      ))}
                    </ul>
                  </section>
                ) : null}

                {earlierAlerts.length > 0 ? (
                  <section aria-label="Earlier alerts" className="space-y-3">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Earlier alerts ({earlierAlerts.length})
                    </h2>
                    <ul className="space-y-3">
                      {earlierAlerts.map((item) => (
                        <NotificationCard
                          key={item.id}
                          item={item}
                          largeText={largeText}
                          isUpdating={isUpdating}
                          onMarkOneRead={(id) =>
                            void markNotificationIdsRead([id], 'Could not mark notification as read.')
                          }
                        />
                      ))}
                    </ul>
                  </section>
                ) : null}
              </div>
            )}
          </>
        )}
      </main>

      <nav
        aria-label="Mobile bottom navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur sm:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-4 px-2 py-2 text-[11px] font-semibold text-slate-600">
          <Link href="/" className="flex flex-col items-center gap-1 py-1 hover:text-[#1452DF]">
            <Home className="h-4 w-4" aria-hidden="true" />
            <span>Home</span>
          </Link>
          <Link
            href="/explore"
            className="flex flex-col items-center gap-1 py-1 hover:text-[#1452DF]"
          >
            <Compass className="h-4 w-4" aria-hidden="true" />
            <span>Explore</span>
          </Link>
          <Link
            href="/bookings"
            className="flex flex-col items-center gap-1 py-1 hover:text-[#1452DF]"
          >
            <Ticket className="h-4 w-4" aria-hidden="true" />
            <span>Bookings</span>
          </Link>
          <Link
            href="/account"
            className="flex flex-col items-center gap-1 py-1 hover:text-[#1452DF]"
          >
            <User className="h-4 w-4" aria-hidden="true" />
            <span>Account</span>
          </Link>
        </div>
      </nav>
    </div>
  );
}
