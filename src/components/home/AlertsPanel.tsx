import Link from 'next/link';
import { Bell, CheckCheck, X } from 'lucide-react';
import type { HomeNotificationItem } from '@/lib/home/data';

interface AlertsPanelProps {
  isOpen: boolean;
  isSignedIn: boolean;
  notifications: HomeNotificationItem[];
  isUpdating?: boolean;
  errorMessage?: string | null;
  largeText?: boolean;
  onMarkAllRead?: () => void;
  onMarkOneRead?: (notificationId: string) => void;
  onClose: () => void;
}

function formatAlertTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Dhaka',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function AlertsPanel({
  isOpen,
  isSignedIn,
  notifications,
  isUpdating = false,
  errorMessage = null,
  largeText = false,
  onMarkAllRead,
  onMarkOneRead,
  onClose,
}: AlertsPanelProps) {
  if (!isOpen) return null;

  const hasUnread = notifications.some((item) => !item.isRead);

  return (
    <section
      aria-label="Queue alerts"
      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Bell className="h-4 w-4 text-[#1452DF]" aria-hidden="true" />
          <h2 className={`font-bold text-slate-900 ${largeText ? 'text-base' : 'text-sm'}`}>
            Alerts
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/notifications"
            className="rounded-lg px-2 py-1 text-xs font-semibold text-[#1452DF] transition hover:bg-[#EAF0FF] focus:outline-none focus:ring-2 focus:ring-[#1452DF]/30"
          >
            View all
          </Link>

          {isSignedIn && hasUnread && onMarkAllRead ? (
            <button
              type="button"
              onClick={onMarkAllRead}
              disabled={isUpdating}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-[#1452DF] transition hover:bg-[#EAF0FF] disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-[#1452DF]/30"
            >
              <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isUpdating ? 'Updating...' : 'Mark all as read'}</span>
            </button>
          ) : null}

          <button
            type="button"
            onClick={onClose}
            aria-label="Close alerts"
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-[#1452DF]/30"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {errorMessage ? (
        <p role="alert" className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
          {errorMessage}
        </p>
      ) : null}

      {!isSignedIn ? (
        <div
          className={`mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 p-3 text-slate-600 ${
            largeText ? 'text-sm' : 'text-xs'
          }`}
        >
          <span>Sign in to receive queue position reminders and alerts.</span>
          <Link href="/login" className="font-semibold text-[#1452DF] hover:underline">
            Sign in
          </Link>
        </div>
      ) : notifications.length === 0 ? (
        <p
          className={`mt-3 rounded-xl bg-slate-50 p-3 text-slate-600 ${
            largeText ? 'text-sm' : 'text-xs'
          }`}
        >
          No queue alerts right now. Reminders appear here when you hold an active token.
        </p>
      ) : (
        <ul className="mt-3 space-y-2">
          {notifications.map((item) => (
            <li
              key={item.id}
              className={`rounded-xl border p-3 ${largeText ? 'text-sm' : 'text-xs'} ${
                item.isRead
                  ? 'border-slate-100 bg-slate-50/70'
                  : 'border-blue-200 bg-[#EAF0FF]/60'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <p className="font-semibold text-slate-900">{item.title}</p>
                <div className="flex shrink-0 items-center gap-2">
                  {!item.isRead && onMarkOneRead ? (
                    <button
                      type="button"
                      onClick={() => onMarkOneRead(item.id)}
                      disabled={isUpdating}
                      className="text-[11px] font-semibold text-[#1452DF] hover:underline disabled:opacity-50"
                    >
                      Mark read
                    </button>
                  ) : null}
                  {!item.isRead ? (
                    <span className="h-2 w-2 rounded-full bg-[#1452DF]" aria-label="Unread" />
                  ) : null}
                </div>
              </div>
              <p className="mt-0.5 text-slate-600">{item.body}</p>
              <p className="mt-1 text-[11px] text-slate-400">{formatAlertTime(item.createdAt)}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
