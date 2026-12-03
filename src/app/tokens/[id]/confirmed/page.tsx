import type { Metadata } from 'next';
import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { OrganizationDetailsSkeleton } from '@/components/organizations/OrganizationDetailsSkeleton';
import { BookingConfirmedView } from '@/components/tokens/BookingConfirmedView';
import { getBookingConfirmationData } from '@/lib/home/data';

type BookingConfirmedPageProps = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({
  params,
}: BookingConfirmedPageProps): Promise<Metadata> {
  const { id } = await params;
  const data = await getBookingConfirmationData(id);

  if (!data.confirmation) {
    return {
      title: 'Booking Confirmed — QSync',
      description: 'View your confirmed walk-in queue token details.',
    };
  }

  return {
    title: `Token ${data.confirmation.tokenNumber} Confirmed — QSync`,
    description: `Confirmed walk-in token ${data.confirmation.tokenNumber} for ${data.confirmation.serviceName} at ${data.confirmation.organizationName}.`,
  };
}

async function BookingConfirmedContent({ params }: BookingConfirmedPageProps) {
  const { id } = await params;
  const data = await getBookingConfirmationData(id);

  if (data.notFound) {
    notFound();
  }

  return <BookingConfirmedView data={data} tokenId={id} />;
}

export default function BookingConfirmedPage({ params }: BookingConfirmedPageProps) {
  return (
    <Suspense fallback={<OrganizationDetailsSkeleton />}>
      <BookingConfirmedContent params={params} />
    </Suspense>
  );
}
