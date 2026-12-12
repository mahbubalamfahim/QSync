import { Suspense } from 'react';
import { QSyncLoading } from '@/components/shared/QSyncLoading';
import { CustomerHomeView } from '@/components/home/CustomerHomeView';
import { getCustomerHomeData } from '@/lib/home/data';

async function HomeContent() {
  const data = await getCustomerHomeData();
  return <CustomerHomeView data={data} />;
}

export default function HomePage() {
  return (
    <Suspense fallback={<QSyncLoading message="Loading QSync..." />}>
      <HomeContent />
    </Suspense>
  );
}
