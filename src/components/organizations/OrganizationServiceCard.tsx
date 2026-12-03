import { Clock, MonitorCheck, Users } from 'lucide-react';
import type { OrganizationDetailsServiceItem } from '@/lib/home/data';
import { SERVICE_TYPE_META } from '@/lib/home/service-meta';
import type { CounterStatus, QueueCongestionStatus } from '@/types/database';

interface OrganizationServiceCardProps {
  service: OrganizationDetailsServiceItem;
  largeText?: boolean;
}

const CONGESTION_BADGE: Record<
  QueueCongestionStatus,
  { label: string; className: string }
> = {
  normal: { label: 'Normal flow', className: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
  moderate: { label: 'Moderate wait', className: 'bg-amber-50 text-amber-800 ring-amber-200' },
  busy: { label: 'Busy queue', className: 'bg-orange-50 text-orange-800 ring-orange-200' },
  paused: { label: 'Queue paused', className: 'bg-slate-100 text-slate-700 ring-slate-200' },
};

const COUNTER_STATUS_STYLE: Record<
  CounterStatus,
  { label: string; dotClass: string; pillClass: string }
> = {
  online: {
    label: 'Online',
    dotClass: 'bg-emerald-500',
    pillClass: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  },
  standby: {
    label: 'Standby',
    dotClass: 'bg-amber-500',
    pillClass: 'border-amber-200 bg-amber-50 text-amber-800',
  },
  offline: {
    label: 'Offline',
    dotClass: 'bg-slate-400',
    pillClass: 'border-slate-200 bg-slate-100 text-slate-600',
  },
};

function getUnavailableWaitLabel(service: OrganizationDetailsServiceItem): string {
  if (service.queueMode === 'fixed_appointment') {
    return 'Fixed appointment slot';
  }
  if (!service.hasLiveSession) {
    return 'No live session today';
  }
  if (!service.isOpen) {
    return 'Session closed';
  }
  if (service.queueStatus === 'paused') {
    return 'Queue paused';
  }
  if (service.onlineCountersCount === 0) {
    return 'Counters offline';
  }
  return 'Estimate unavailable';
}

export function OrganizationServiceCard({
  service,
  largeText = false,
}: OrganizationServiceCardProps) {
  const { label: categoryLabel, Icon } = SERVICE_TYPE_META[service.serviceType];
  const congestion = service.queueStatus ? CONGESTION_BADGE[service.queueStatus] : null;

  return (
    <li className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF0FF] text-[#1452DF]">
            <Icon className="h-5 w-5" aria-hidden="true" />
          </div>

          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className={`font-bold text-slate-900 ${largeText ? 'text-base sm:text-lg' : 'text-sm sm:text-base'}`}>
                {service.name}
              </h3>
              <span className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-700 ring-1 ring-slate-200">
                {service.tokenPrefix}
              </span>
              <span className="rounded-full bg-[#EAF0FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#1452DF]">
                {service.queueMode === 'walk_in' ? 'Walk-in queue' : 'Scheduled slot'}
              </span>
              <span className="text-[11px] font-medium text-slate-500">
                {categoryLabel}
              </span>
            </div>

            {service.description ? (
              <p className={`text-slate-600 ${largeText ? 'text-sm' : 'text-xs'}`}>
                {service.description}
              </p>
            ) : null}
          </div>
        </div>

        <div className="shrink-0 sm:text-right">
          {service.estimatedWaitMinutes !== null ? (
            <div className="inline-flex flex-col items-start sm:items-end">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF0FF] px-3 py-1 text-xs font-bold text-[#1452DF]">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {service.estimatedWaitMinutes === 0
                    ? '0 min wait'
                    : `Est. ${service.estimatedWaitMinutes} min`}
                </span>
              </span>
              <span className="mt-1 text-[11px] text-slate-500">
                Formula-based · not guaranteed
              </span>
            </div>
          ) : (
            <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
              {getUnavailableWaitLabel(service)}
            </span>
          )}
        </div>
      </div>

      {/* Live queue metrics & counter availability */}
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-slate-100 pt-3 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <Users className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
          <span>
            {service.waitingCount !== null
              ? `${service.waitingCount} in queue`
              : 'No walk-in queue'}
            {service.heldCount && service.heldCount > 0
              ? ` · ${service.heldCount} on hold`
              : ''}
          </span>
        </span>

        <span className="inline-flex items-center gap-1.5">
          <MonitorCheck className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
          <span>
            {service.onlineCountersCount}/{service.totalCountersCount}{' '}
            {service.totalCountersCount === 1 ? 'counter' : 'counters'} online
          </span>
        </span>

        <span>Avg. {service.avgServiceMinutes} min/visit</span>
        <span>Daily cap: {service.dailyCapacity}</span>

        {service.lastCalledTokenNumber ? (
          <span className="font-medium text-slate-700">
            Last called: <span className="font-mono">{service.lastCalledTokenNumber}</span>
          </span>
        ) : null}

        {congestion && service.queueMode === 'walk_in' && service.hasLiveSession ? (
          <span
            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ${congestion.className}`}
          >
            {congestion.label}
          </span>
        ) : null}
      </div>

      {/* Individual counter availability */}
      {service.counters.length > 0 ? (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {service.counters.map((counter) => {
            const style = COUNTER_STATUS_STYLE[counter.status];
            return (
              <span
                key={counter.id}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium ${style.pillClass}`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${style.dotClass}`} aria-hidden="true" />
                <span>
                  {counter.name} · {style.label}
                </span>
              </span>
            );
          })}
        </div>
      ) : (
        <p className="mt-3 text-[11px] text-slate-500">
          {service.queueMode === 'fixed_appointment'
            ? 'Scheduled specialist service — walk-in counters are not assigned.'
            : 'No counters configured for this service.'}
        </p>
      )}
    </li>
  );
}
