import type { Metadata } from 'next';
import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { BookTokenView } from '@/components/organizations/BookTokenView';
import { OrganizationDetailsSkeleton } from '@/components/organizations/OrganizationDetailsSkeleton';
import { getBookTokenPageData, getOrganizationDetailsData } from '@/lib/home/data';
import { validateOrganizationServiceSelection } from '@/lib/organizations/service-selection';

type BookTokenPageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ serviceId?: string | string[] }>;
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const data = await getOrganizationDetailsData(slug);

  if (!data.organization) {
    return {
      title: 'Book Your Token — QSync',
      description: 'Confirm your walk-in diagnostic queue token for today.',
    };
  }

  return {
    title: `Book Your Token · ${data.organization.name} — QSync`,
    description: `Confirm a walk-in queue token at ${data.organization.name}.`,
  };
}

async function BookTokenContent({ params, searchParams }: BookTokenPageProps) {
  const [{ slug }, resolvedSearchParams] = await Promise.all([params, searchParams]);
  const data = await getBookTokenPageData(slug);

  if (data.notFound) {
    notFound();
  }

  const rawServiceId = Array.isArray(resolvedSearchParams.serviceId)
    ? resolvedSearchParams.serviceId[0]
    : resolvedSearchParams.serviceId;

  let initialServiceId: string | null = null;
  let initialValidationError: string | null = null;

  if (data.organization && typeof rawServiceId === 'string' && rawServiceId.trim().length > 0) {
    const validation = validateOrganizationServiceSelection(data.organization, rawServiceId);
    if (validation.ok) {
      initialServiceId = validation.service.id;
    } else {
      initialValidationError = validation.reason;
    }
  }

  return (
    <BookTokenView
      data={data}
      initialServiceId={initialServiceId}
      initialValidationError={initialValidationError}
    />
  );
}

export default function BookTokenPage({ params, searchParams }: BookTokenPageProps) {
  return (
    <Suspense fallback={<OrganizationDetailsSkeleton />}>
      <BookTokenContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
