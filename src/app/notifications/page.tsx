import type { Metadata } from 'next';
import { Suspense } from 'react';
import { QSyncLoading } from '@/components/shared/QSyncLoading';
import { NotificationsView } from '@/components/notifications/NotificationsView';
import { getNotificationsPageData } from '@/lib/home/data';

export const metadata: Metadata = {
  title: 'Notifications — QSync',
  description: 'View your queue reminders, booking confirmations, and service alerts.',
};

async function NotificationsContent() {
  const data = await getNotificationsPageData();
  return <NotificationsView data={data} />;
}

export default function NotificationsPage() {
  return (
    <Suspense fallback={<QSyncLoading message="Loading your notifications..." />}>
      <NotificationsContent />
    </Suspense>
  );
}
