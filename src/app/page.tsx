import { Suspense } from 'react';
import { CustomerHomeView } from '@/components/home/CustomerHomeView';
import { getCustomerHomeData } from '@/lib/home/data';

function HomeSkeleton() {
  return (
    <div className="min-h-screen bg-[#F6F8FC]">
      <div className="h-16 border-b border-slate-200 bg-white" />
      <div className="mx-auto max-w-4xl space-y-5 px-4 py-6 sm:px-6">
        <div className="h-14 w-64 animate-pulse rounded-2xl bg-slate-200/70" />
        <div className="h-12 animate-pulse rounded-2xl bg-white" />
        <div className="h-44 animate-pulse rounded-2xl bg-[#1452DF]/20" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="h-24 animate-pulse rounded-2xl bg-white" />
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

async function HomeContent() {
  const data = await getCustomerHomeData();
  return <CustomerHomeView data={data} />;
}

export default function HomePage() {
  return (
    <Suspense fallback={<HomeSkeleton />}>
      <HomeContent />
    </Suspense>
  );
}
