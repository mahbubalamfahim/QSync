import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { AdminAccessFallback } from '@/components/admin/AdminAccessFallback';
import { AdminServicesCountersView } from '@/components/admin/AdminServicesCountersView';
import { QSyncLoading } from '@/components/shared/QSyncLoading';
import { getAdminWorkspaceData } from '@/lib/admin/data';

async function AdminServicesContent({
  searchParams,
}: {
  searchParams: Promise<{ org?: string | string[] }>;
}) {
  const resolved = await searchParams;
  const orgParam = Array.isArray(resolved.org) ? resolved.org[0] : resolved.org;
  const result = await getAdminWorkspaceData(orgParam);

  if (result.status === 'unauthenticated') {
    redirect('/admin/login');
  }

  if (result.status !== 'ready') {
    return (
        <main className="min-h-screen bg-background px-4 py-10">
        <div className="mx-auto max-w-2xl">
          <AdminAccessFallback result={result} />
        </div>
      </main>
    );
  }

  return <AdminServicesCountersView workspace={result.workspace} />;
}

export default function AdminServicesPage({
  searchParams,
}: {
  searchParams: Promise<{ org?: string | string[] }>;
}) {
  return (
    <Suspense fallback={<QSyncLoading message="Loading services & counters..." />}>
      <AdminServicesContent searchParams={searchParams} />
    </Suspense>
  );
}
