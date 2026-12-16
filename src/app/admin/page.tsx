import { Suspense } from 'react';
import { QSyncLoading } from '@/components/shared/QSyncLoading';
import { redirect } from 'next/navigation';
import { AdminAccessFallback } from '@/components/admin/AdminAccessFallback';
import { AdminOverviewView } from '@/components/admin/AdminOverviewView';
import { getAdminWorkspaceData } from '@/lib/admin/data';

async function AdminOverviewContent({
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

  return <AdminOverviewView workspace={result.workspace} />;
}

export default function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ org?: string | string[] }>;
}) {
  return (
    <Suspense fallback={<QSyncLoading message="Loading admin dashboard..." />}>
      <AdminOverviewContent searchParams={searchParams} />
    </Suspense>
  );
}
