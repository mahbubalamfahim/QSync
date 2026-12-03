import Link from 'next/link';
import { ArrowRight, Building2, ChevronDown, ChevronUp, Clock, MapPin } from 'lucide-react';
import type { HomeOrganizationItem } from '@/lib/home/data';
import type { ServiceType } from '@/types/database';

interface OrganizationCardProps {
  organization: HomeOrganizationItem;
  isExpanded: boolean;
  onToggleExpand: () => void;
  highlightedServiceName: string | null;
  highlightedServiceType?: ServiceType | null;
  distanceKm?: number | null;
  largeText?: boolean;
}

const STATUS_BADGE_CLASS: Record<HomeOrganizationItem['statusTone'], string> = {
  open: 'bg-emerald-50 text-emerald-700',
  busy: 'bg-amber-50 text-amber-800',
  paused: 'bg-amber-50 text-amber-800',
  closed: 'bg-slate-100 text-slate-600',
};

export function OrganizationCard({
  organization,
  isExpanded,
  onToggleExpand,
  highlightedServiceName,
  highlightedServiceType = null,
  distanceKm = null,
  largeText = false,
}: OrganizationCardProps) {
  const servicesListId = `org-services-${organization.id}`;
  const detailsHref = `/organizations/${organization.slug}`;

  return (
    <article
      id={`org-card-${organization.id}`}
      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-slate-300 sm:p-5"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EAF0FF] text-[#1452DF]">
            <Building2 className="h-5 w-5" aria-hidden="true" />
          </div>

          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className={`font-bold text-slate-900 ${largeText ? 'text-base sm:text-lg' : 'text-sm sm:text-base'}`}>
                <Link
                  href={detailsHref}
                  className="rounded-md transition hover:text-[#1452DF] focus:outline-none focus:ring-2 focus:ring-[#1452DF]/30"
                >
                  {organization.name}
                </Link>
              </h3>
              {organization.isDemo ? (
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-800">
                  DEMO DATA
                </span>
              ) : null}
            </div>

            <p className={`flex flex-wrap items-center gap-x-2 gap-y-0.5 text-slate-500 ${largeText ? 'text-sm' : 'text-xs'}`}>
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                <span>
                  {organization.area}, {organization.city}
                  {typeof distanceKm === 'number' ? ` · ${distanceKm.toFixed(1)} km` : ''}
                </span>
              </span>
              {organization.openingHoursLabel ? (
                <span>· {organization.openingHoursLabel}</span>
              ) : null}
              <span className="font-mono text-[11px] text-slate-400">
                · {organization.orgCode}
              </span>
            </p>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  STATUS_BADGE_CLASS[organization.statusTone]
                }`}
              >
                {organization.statusLabel}
              </span>
              <span className="text-xs text-slate-500">
                {organization.totalOnlineCounters} active{' '}
                {organization.totalOnlineCounters === 1 ? 'counter' : 'counters'} ·{' '}
                {organization.totalWaitingCount} waiting
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-3 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
          <div className="text-left sm:text-right">
            {organization.hasCalculableWait && organization.bestEstimatedWaitMinutes !== null ? (
              <>
                <p className="inline-flex items-center gap-1 text-sm font-bold text-[#1452DF]">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {organization.bestEstimatedWaitMinutes === 0
                      ? '0 min wait'
                      : `${organization.bestEstimatedWaitMinutes} min wait`}
                  </span>
                </p>
                <p className="text-[11px] text-slate-500">Est. fastest walk-in</p>
              </>
            ) : (
              <p className="text-xs font-medium text-slate-500">Wait time unavailable</p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={onToggleExpand}
              aria-expanded={isExpanded}
              aria-controls={servicesListId}
              className={`inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 font-semibold text-slate-700 transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-[#1452DF]/30 ${
                largeText ? 'text-sm' : 'text-xs'
              }`}
            >
              <span>{isExpanded ? 'Hide services' : `Services (${organization.services.length})`}</span>
              {isExpanded ? (
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>

            <Link
              href={detailsHref}
              aria-label={`View details for ${organization.name}`}
              className={`inline-flex items-center gap-1 rounded-xl bg-[#EAF0FF] px-3 py-1.5 font-semibold text-[#1452DF] transition hover:bg-[#dbe6ff] focus:outline-none focus:ring-2 focus:ring-[#1452DF]/30 ${
                largeText ? 'text-sm' : 'text-xs'
              }`}
            >
              <span>View details</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>

      {isExpanded ? (
        <div id={servicesListId} className="mt-4 space-y-2 border-t border-slate-100 pt-3.5">
          <p className="text-xs font-medium text-slate-500">{organization.address}</p>

          {organization.services.length === 0 ? (
            <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-500">
              No active services listed for this centre.
            </p>
          ) : (
            <ul className="space-y-2">
              {organization.services.map((service) => {
                const isHighlighted =
                  (highlightedServiceName !== null &&
                    service.name.toLowerCase() === highlightedServiceName.toLowerCase()) ||
                  (highlightedServiceType !== null &&
                    service.serviceType === highlightedServiceType);

                return (
                  <li
                    key={service.id}
                    className={`flex flex-col gap-2 rounded-xl border p-3 sm:flex-row sm:items-center sm:justify-between ${
                      isHighlighted
                        ? 'border-[#1452DF]/40 bg-[#EAF0FF]/60'
                        : 'border-slate-100 bg-slate-50/70'
                    }`}
                  >
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold text-slate-900 sm:text-sm">
                          {service.name}
                        </span>
                        <span className="rounded-md bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-600 ring-1 ring-slate-200">
                          {service.tokenPrefix}
                        </span>
                        <span className="text-[11px] text-slate-500">
                          {service.queueMode === 'walk_in' ? 'Walk-in' : 'Scheduled'}
                        </span>
                      </div>
                      {service.description ? (
                        <p className="text-xs text-slate-600">{service.description}</p>
                      ) : null}
                      <p className="text-[11px] text-slate-500">
                        Avg. {service.avgServiceMinutes} min/visit ·{' '}
                        {service.onlineCountersCount}/{service.totalCountersCount} counters online
                        {service.waitingCount !== null
                          ? ` · ${service.waitingCount} waiting`
                          : ''}
                        {service.lastCalledTokenNumber
                          ? ` · Last called ${service.lastCalledTokenNumber}`
                          : ''}
                      </p>
                    </div>

                    <div className="shrink-0 text-left sm:text-right">
                      {service.estimatedWaitMinutes !== null ? (
                        <span className="inline-flex items-center rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-[#1452DF] ring-1 ring-[#1452DF]/20">
                          Est. {service.estimatedWaitMinutes} min
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-full bg-white px-2.5 py-1 text-xs font-medium text-slate-500 ring-1 ring-slate-200">
                          {service.queueMode === 'fixed_appointment'
                            ? 'Fixed slot only'
                            : service.queueStatus === 'paused'
                              ? 'Paused'
                              : !service.hasLiveSession
                                ? 'No live session'
                                : !service.isOpen
                                  ? 'Session closed'
                                  : 'Counters offline'}
                        </span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      ) : null}
    </article>
  );
}
