import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ExploreOrganizationsView } from '@/components/explore/ExploreOrganizationsView';
import { getExploreOrganizationsData } from '@/lib/home/data';

export const metadata: Metadata = {
  title: 'Explore Diagnostic Centres — QSync',
  description:
    'Search and filter Dhaka demo diagnostic centres by service, area, distance, and live walk-in wait times.',
};

function ExploreSkeleton() {
  return (
    <div className="min-h-screen bg-[#F6F8FC]">
      <div className="h-20 border-b border-slate-200 bg-white" />
      <div className="mx-auto max-w-4xl space-y-5 px-4 py-6 sm:px-6">
        <div className="h-12 animate-pulse rounded-2xl bg-white" />
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="h-9 w-28 animate-pulse rounded-xl bg-white" />
          ))}
        </div>
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="h-28 animate-pulse rounded-2xl bg-white" />
          ))}
        </div>
      </div>
    </div>
  );
}

async function ExploreContent() {
  const data = await getExploreOrganizationsData();
  return <ExploreOrganizationsView data={data} />;
}

export default function ExplorePage() {
  return (
    <Suspense fallback={<ExploreSkeleton />}>
      <ExploreContent />
    </Suspense>
  );
}
