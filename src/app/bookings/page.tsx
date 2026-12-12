import type { Metadata } from 'next';
import { Suspense } from 'react';
import { QSyncLoading } from '@/components/shared/QSyncLoading';
import { MyBookingsView } from '@/components/bookings/MyBookingsView';
import { getMyBookingsData } from '@/lib/home/data';

export const metadata: Metadata = {
  title: 'My Bookings — QSync',
  description: 'View your active walk-in queue tokens and recent diagnostic centre visit history.',
};

async function MyBookingsContent() {
  const data = await getMyBookingsData();
  return <MyBookingsView data={data} />;
}

export default function MyBookingsPage() {
  return (
    <Suspense fallback={<QSyncLoading message="Loading your bookings..." />}>
      <MyBookingsContent />
    </Suspense>
  );
}
