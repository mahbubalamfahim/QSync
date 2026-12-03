import type { Metadata } from 'next';
import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { OrganizationDetailsSkeleton } from '@/components/organizations/OrganizationDetailsSkeleton';
import { OrganizationDetailsView } from '@/components/organizations/OrganizationDetailsView';
import { getOrganizationDetailsData } from '@/lib/home/data';

type OrganizationDetailsPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({
  params,
}: OrganizationDetailsPageProps): Promise<Metadata> {
  const { slug } = await params;
  const data = await getOrganizationDetailsData(slug);

  if (!data.organization) {
    return {
      title: 'Organization Details — QSync',
      description:
        'Live walk-in queue visibility, active counters, and formula-based waiting estimates.',
    };
  }

  return {
    title: `${data.organization.name} — QSync`,
    description: `${data.organization.address} · Live walk-in queue status, active counters, and estimated wait times.`,
  };
}

async function OrganizationDetailsContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await getOrganizationDetailsData(slug);

  if (data.notFound) {
    notFound();
  }

  return <OrganizationDetailsView data={data} />;
}

export default function OrganizationDetailsPage({
  params,
}: OrganizationDetailsPageProps) {
  return (
    <Suspense fallback={<OrganizationDetailsSkeleton />}>
      <OrganizationDetailsContent params={params} />
    </Suspense>
  );
}
