import type { Metadata } from 'next';
import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { QSyncLoading } from '@/components/shared/QSyncLoading';
import { LiveTokenTrackingView } from '@/components/tokens/LiveTokenTrackingView';
import { getBookingConfirmationData } from '@/lib/home/data';

type LiveTokenTrackingPageProps = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({
  params,
}: LiveTokenTrackingPageProps): Promise<Metadata> {
  const { id } = await params;
  const data = await getBookingConfirmationData(id);

  if (!data.confirmation) {
    return {
      title: 'Live Queue Tracking — QSync',
      description: 'Track your live walk-in queue position and estimated wait time.',
    };
  }

  return {
    title: `Track ${data.confirmation.tokenNumber} · ${data.confirmation.organizationName} — QSync`,
    description: `Live queue status for token ${data.confirmation.tokenNumber} (${data.confirmation.serviceName}).`,
  };
}

async function LiveTokenTrackingContent({ params }: LiveTokenTrackingPageProps) {
  const { id } = await params;
  const data = await getBookingConfirmationData(id);

  if (data.notFound) {
    notFound();
  }

  return (
    <LiveTokenTrackingView
      data={data}
      tokenId={id}
      renderedAtIso={new Date().toISOString()}
    />
  );
}

export default function LiveTokenTrackingPage({ params }: LiveTokenTrackingPageProps) {
  return (
    <Suspense fallback={<QSyncLoading message="Loading live queue status..." />}>
      <LiveTokenTrackingContent params={params} />
    </Suspense>
  );
}
