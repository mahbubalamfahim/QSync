import type { Metadata } from 'next';
import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { OrganizationDetailsSkeleton } from '@/components/organizations/OrganizationDetailsSkeleton';
import { CancelTokenView } from '@/components/tokens/CancelTokenView';
import { getBookingConfirmationData } from '@/lib/home/data';

type CancelTokenPageProps = {
  params: Promise<{ id: string }>;
};

export const metadata: Metadata = {
  title: 'Cancel Token — QSync',
  description: 'Confirm cancellation of your walk-in queue token.',
};

async function CancelTokenContent({ params }: CancelTokenPageProps) {
  const { id } = await params;
  const data = await getBookingConfirmationData(id);

  if (data.notFound) {
    notFound();
  }

  return <CancelTokenView data={data} tokenId={id} />;
}

export default function CancelTokenPage({ params }: CancelTokenPageProps) {
  return (
    <Suspense fallback={<OrganizationDetailsSkeleton />}>
      <CancelTokenContent params={params} />
    </Suspense>
  );
}
