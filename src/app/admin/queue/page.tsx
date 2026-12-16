import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { AdminAccessFallback } from '@/components/admin/AdminAccessFallback';
import { AdminQueueManagementView } from '@/components/admin/AdminQueueManagementView';
import { QSyncLoading } from '@/components/shared/QSyncLoading';
import { getAdminWorkspaceData } from '@/lib/admin/data';

async function AdminQueueContent({
  searchParams,
}: {
  searchParams: Promise<{ org?: string | string[]; counterId?: string | string[] }>;
}) {
  const resolved = await searchParams;
  const orgParam = Array.isArray(resolved.org) ? resolved.org[0] : resolved.org;
  const counterParam = Array.isArray(resolved.counterId)
    ? resolved.counterId[0]
    : resolved.counterId;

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

  return (
    <AdminQueueManagementView
      workspace={result.workspace}
      initialCounterId={counterParam}
    />
  );
}

export default function AdminQueuePage({
  searchParams,
}: {
  searchParams: Promise<{ org?: string | string[]; counterId?: string | string[] }>;
}) {
  return (
    <Suspense fallback={<QSyncLoading message="Loading queue management..." />}>
      <AdminQueueContent searchParams={searchParams} />
    </Suspense>
  );
}
