'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Info } from 'lucide-react';
import { AdminWorkspaceShell } from '@/components/admin/AdminWorkspaceShell';
import type { AdminWorkspaceSnapshot } from '@/lib/admin/data';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import type { CounterStatus } from '@/types/database';

const COUNTER_STATUS_OPTIONS: CounterStatus[] = ['online', 'standby', 'offline'];

const COUNTER_CARD_STYLE: Record<CounterStatus, string> = {
  online: 'border-emerald-200 bg-emerald-50/60',
  standby: 'border-amber-200 bg-amber-50/60',
  offline: 'border-slate-200 bg-slate-50',
};

export function AdminServicesCountersView({
  workspace,
}: {
  workspace: AdminWorkspaceSnapshot;
}) {
  const router = useRouter();
  const [, startRefreshTransition] = useTransition();
  const [updatingCounterId, setUpdatingCounterId] = useState<string | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);

  const { activeOrg, kpis, services, counters } = workspace;
  const isOrgAdmin = activeOrg.role === 'org_admin';

  async function handleCounterStatusChange(counterId: string, nextStatus: CounterStatus) {
    if (!isOrgAdmin || updatingCounterId) return;

    setUpdatingCounterId(counterId);
    setStatusError(null);

    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase
      .from('counters')
      .update({ status: nextStatus })
      .eq('id', counterId)
      .eq('organization_id', activeOrg.id);

    setUpdatingCounterId(null);

    if (error) {
      setStatusError(error.message || 'Could not update counter status.');
      return;
    }

    startRefreshTransition(() => {
      router.refresh();
    });
  }

  return (
    <AdminWorkspaceShell
      workspace={workspace}
      title="Services & Counters"
      subtitle="Manage diagnostic service availability and monitor live counter allocation."
    >
      {/* 3 KPI Cards (Figma Page 29) */}
      <section aria-label="Service and counter KPIs" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <p className="text-xs text-slate-500">Active services</p>
          <p className="mt-1.5 text-2xl font-bold text-slate-900">
            {kpis.activeServicesCount}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <p className="text-xs text-slate-500">Counters online</p>
          <p className="mt-1.5 text-2xl font-bold text-emerald-700">
            {kpis.onlineCounters}/{kpis.totalCounters}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <p className="text-xs text-slate-500">Daily walk-in capacity</p>
          <p className="mt-1.5 text-2xl font-bold text-[#1452DF]">
            {kpis.totalDailyCapacity}
          </p>
        </div>
      </section>

      {statusError ? (
        <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-800">
          {statusError}
        </div>
      ) : null}

      {/* Service Availability Table (Figma Page 29) */}
      <section
        aria-label="Service availability"
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs"
      >
        <h2 className="text-sm font-bold text-slate-900 sm:text-base">
          Service availability
        </h2>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500">
                <th className="pb-2.5 font-semibold">Service</th>
                <th className="pb-2.5 font-semibold">Mode</th>
                <th className="pb-2.5 font-semibold">Avg. min</th>
                <th className="pb-2.5 font-semibold">Issued / Cap</th>
                <th className="pb-2.5 font-semibold">Waiting</th>
                <th className="pb-2.5 text-right font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {services.map((service) => (
                <tr key={service.id}>
                  <td className="py-3">
                    <span className="font-semibold text-slate-900">{service.name}</span>{' '}
                    <span className="ml-1 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-600">
                      {service.tokenPrefix}
                    </span>
                  </td>
                  <td className="py-3 text-slate-600">
                    {service.queueMode === 'walk_in' ? 'Walk-in' : 'Scheduled'}
                  </td>
                  <td className="py-3 text-slate-600">{service.avgServiceMinutes} min</td>
                  <td className="py-3 text-slate-700">
                    {service.lastSequence} / {service.dailyCapacity}
                  </td>
                  <td className="py-3 font-semibold text-slate-900">{service.waitingCount}</td>
                  <td className="py-3 text-right">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        service.isActive
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {service.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Counter Allocation Cards (Figma Page 29) */}
      <section
        aria-label="Counter allocation"
        className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900 sm:text-base">
              Counter allocation
            </h2>
            <p className="text-xs text-slate-500">
              {isOrgAdmin
                ? 'Org admins can toggle counter availability between Online, Standby, and Offline.'
                : 'Read-only counter allocation view (Org Admin role required to change counter status).'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {counters.map((counter) => {
            const service = services.find((s) => s.id === counter.serviceId);
            const isOverloaded = service?.queueStatus === 'busy';

            return (
              <div
                key={counter.id}
                className={`rounded-2xl border p-4 ${COUNTER_CARD_STYLE[counter.status]}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-slate-900">{counter.name}</p>
                    <p className="text-xs text-slate-600">{counter.serviceName}</p>
                  </div>
                  {isOverloaded ? (
                    <span className="rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-bold uppercase text-orange-800">
                      Overloaded
                    </span>
                  ) : null}
                </div>

                <p className="mt-2 text-xs text-slate-600">
                  Current token:{' '}
                  <strong className="font-mono text-slate-900">
                    {counter.currentToken ? counter.currentToken.tokenNumber : 'Idle'}
                  </strong>
                </p>

                {isOrgAdmin ? (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {COUNTER_STATUS_OPTIONS.map((option) => {
                      const active = counter.status === option;
                      return (
                        <button
                          key={option}
                          type="button"
                          disabled={active || updatingCounterId === counter.id}
                          onClick={() => handleCounterStatusChange(counter.id, option)}
                          className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold capitalize transition ${
                            active
                              ? 'bg-[#1452DF] text-white'
                              : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-50'
                          }`}
                        >
                          {option}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="mt-3 text-xs font-semibold capitalize text-slate-700">
                    Status: {counter.status}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        <p className="flex items-center gap-1.5 pt-2 text-[11px] text-slate-500">
          <Info className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
          <span>
            Formal staff allocation requests (Pages 35–36) and Team Management (Page 30) are deferred to Phase 2.
          </span>
        </p>
      </section>
    </AdminWorkspaceShell>
  );
}
