import type { Metadata } from 'next';
import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { ChooseServiceView } from '@/components/organizations/ChooseServiceView';
import { OrganizationDetailsSkeleton } from '@/components/organizations/OrganizationDetailsSkeleton';
import { getOrganizationDetailsData } from '@/lib/home/data';
import { validateOrganizationServiceSelection } from '@/lib/organizations/service-selection';

type ChooseServicePageProps = {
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
      title: 'Choose a Service — QSync',
      description: 'Select an active walk-in diagnostic service to prepare your queue token.',
    };
  }

  return {
    title: `Choose a Service · ${data.organization.name} — QSync`,
    description: `Select an active walk-in diagnostic service at ${data.organization.name}.`,
  };
}

async function ChooseServiceContent({
  params,
  searchParams,
}: ChooseServicePageProps) {
  const [{ slug }, resolvedSearchParams] = await Promise.all([params, searchParams]);
  const data = await getOrganizationDetailsData(slug);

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
    <ChooseServiceView
      data={data}
      initialServiceId={initialServiceId}
      initialValidationError={initialValidationError}
    />
  );
}

export default function ChooseServicePage({
  params,
  searchParams,
}: ChooseServicePageProps) {
  return (
    <Suspense fallback={<OrganizationDetailsSkeleton />}>
      <ChooseServiceContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
