'use client';

import { CheckCircle2, Circle, Clock, MonitorCheck, Ticket, Users } from 'lucide-react';
import type { OrganizationDetailsServiceItem } from '@/lib/home/data';
import { SERVICE_TYPE_META } from '@/lib/home/service-meta';
import { validateOrganizationServiceSelection } from '@/lib/organizations/service-selection';
import type { OrganizationDetailsItem } from '@/lib/home/data';

interface SelectableServiceCardProps {
  organization: OrganizationDetailsItem;
  service: OrganizationDetailsServiceItem;
  isSelected: boolean;
  onSelect: (serviceId: string) => void;
  largeText?: boolean;
}

export function SelectableServiceCard({
  organization,
  service,
  isSelected,
  onSelect,
  largeText = false,
}: SelectableServiceCardProps) {
  const { label: categoryLabel, Icon } = SERVICE_TYPE_META[service.serviceType];
  const validation = validateOrganizationServiceSelection(organization, service.id);
  const isSelectable = validation.ok;

  return (
    <button
      type="button"
      role="radio"
      aria-checked={isSelected}
      disabled={!isSelectable}
      onClick={() => {
        if (isSelectable) {
          onSelect(service.id);
        }
      }}
      className={`w-full rounded-2xl border p-4 text-left transition focus:outline-none focus:ring-2 focus:ring-[#1452DF]/30 sm:p-5 ${
        !isSelectable
          ? 'cursor-not-allowed border-slate-200 bg-slate-50/80 opacity-80'
          : isSelected
            ? 'border-[#1452DF] bg-[#EAF0FF]/55 ring-2 ring-[#1452DF]/20 shadow-xs'
            : 'border-slate-200 bg-white hover:border-slate-300 shadow-2xs'
      }`}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
              isSelected
                ? 'bg-[#1452DF] text-white'
                : isSelectable
                  ? 'bg-[#EAF0FF] text-[#1452DF]'
                  : 'bg-slate-200/80 text-slate-500'
            }`}
          >
            <Icon className="h-5 w-5" aria-hidden="true" />
          </div>

          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`font-bold text-slate-900 ${
                  largeText ? 'text-base sm:text-lg' : 'text-sm sm:text-base'
                }`}
              >
                {service.name}
              </span>
              <span className="rounded-md bg-white px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-700 ring-1 ring-slate-200">
                {service.tokenPrefix}
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  service.queueMode === 'walk_in'
                    ? 'bg-[#EAF0FF] text-[#1452DF]'
                    : 'bg-slate-200 text-slate-700'
                }`}
              >
                {service.queueMode === 'walk_in'
                  ? 'Walk-in queue'
                  : 'Fixed slot · Future feature'}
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

        <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-end">
          <span
            className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
              isSelected
                ? 'text-[#1452DF]'
                : isSelectable
                  ? 'text-slate-600'
                  : 'text-slate-500'
            }`}
          >
            {isSelected ? (
              <>
                <CheckCircle2 className="h-4 w-4 text-[#1452DF]" aria-hidden="true" />
                <span>Selected</span>
              </>
            ) : isSelectable ? (
              <>
                <Circle className="h-4 w-4 text-slate-400" aria-hidden="true" />
                <span>Select</span>
              </>
            ) : (
              <span>Unavailable</span>
            )}
          </span>

          {service.estimatedWaitMinutes !== null ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-xs font-bold text-[#1452DF] ring-1 ring-[#1452DF]/20">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {service.estimatedWaitMinutes === 0
                  ? '0 min wait'
                  : `Est. ${service.estimatedWaitMinutes} min`}
              </span>
            </span>
          ) : (
            <span className="inline-flex items-center rounded-full bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 ring-1 ring-slate-200">
              {service.queueMode === 'fixed_appointment'
                ? 'Scheduled slot (Phase 2)'
                : service.queueStatus === 'paused'
                  ? 'Queue paused'
                  : !service.hasLiveSession
                    ? 'No live session'
                    : !service.isOpen
                      ? 'Queue closed'
                      : 'Counters offline'}
            </span>
          )}
        </div>
      </div>

      {/* Availability & capacity details */}
      <div className="mt-3.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-slate-200/70 pt-3 text-xs text-slate-600">
        {service.queueMode === 'walk_in' ? (
          <>
            <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
              <Ticket className="h-3.5 w-3.5 text-[#1452DF]" aria-hidden="true" />
              <span>
                {service.tokensLeft !== null
                  ? `${service.tokensLeft} of ${service.dailyCapacity} walk-in tokens left`
                  : `Daily capacity: ${service.dailyCapacity}`}
              </span>
            </span>

            <span className="inline-flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              <span>
                {service.waitingCount !== null
                  ? `${service.waitingCount} in queue`
                  : 'No queue data'}
              </span>
            </span>

            <span className="inline-flex items-center gap-1.5">
              <MonitorCheck className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              <span>
                {service.onlineCountersCount}/{service.totalCountersCount} counters online
              </span>
            </span>

            <span>Avg. {service.avgServiceMinutes} min/visit</span>
          </>
        ) : (
          <span className="text-xs text-slate-500">
            Fixed-slot scheduling is deferred to Phase 2. Only today&apos;s walk-in diagnostic queues are active in MVP.
          </span>
        )}
      </div>

      {!isSelectable && service.queueMode === 'walk_in' && !validation.ok ? (
        <p className="mt-2 text-[11px] font-medium text-amber-800">{validation.reason}</p>
      ) : null}
    </button>
  );
}
