import type { Metadata } from 'next';
import { Suspense } from 'react';
import { NotificationsView } from '@/components/notifications/NotificationsView';
import { OrganizationDetailsSkeleton } from '@/components/organizations/OrganizationDetailsSkeleton';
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
    <Suspense fallback={<OrganizationDetailsSkeleton />}>
      <NotificationsContent />
    </Suspense>
  );
}
