import type { Metadata } from 'next';
import { Suspense } from 'react';
import { QSyncLoading } from '@/components/shared/QSyncLoading';
import { ExploreOrganizationsView } from '@/components/explore/ExploreOrganizationsView';
import { getExploreOrganizationsData } from '@/lib/home/data';

export const metadata: Metadata = {
  title: 'Explore Diagnostic Centres — QSync',
  description:
    'Search and filter Dhaka demo diagnostic centres by service, area, distance, and live walk-in wait times.',
};

async function ExploreContent() {
  const data = await getExploreOrganizationsData();
  return <ExploreOrganizationsView data={data} />;
}

export default function ExplorePage() {
  return (
    <Suspense fallback={<QSyncLoading message="Finding diagnostic centres..." />}>
      <ExploreContent />
    </Suspense>
  );
}
