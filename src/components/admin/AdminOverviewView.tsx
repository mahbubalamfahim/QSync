import Link from 'next/link';
import { ArrowRight, Clock, Info } from 'lucide-react';
import { AdminWorkspaceShell } from '@/components/admin/AdminWorkspaceShell';
import type { AdminWorkspaceSnapshot } from '@/lib/admin/data';
import type { CounterStatus, QueueCongestionStatus } from '@/types/database';

const COUNTER_BADGE: Record<CounterStatus, string> = {
  online: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  standby: 'bg-amber-50 text-amber-800 ring-amber-200',
  offline: 'bg-slate-100 text-slate-600 ring-slate-200',
};

const QUEUE_BADGE: Record<QueueCongestionStatus, string> = {
  normal: 'bg-emerald-50 text-emerald-700',
  moderate: 'bg-amber-50 text-amber-800',
  busy: 'bg-orange-50 text-orange-800',
  paused: 'bg-slate-100 text-slate-600',
};

export function AdminOverviewView({ workspace }: { workspace: AdminWorkspaceSnapshot }) {
  const { activeOrg, kpis, services, counters } = workspace;

  const avgServiceTime =
    services.length > 0
      ? Math.round(services.reduce((sum, s) => sum + s.avgServiceMinutes, 0) / services.length)
      : 0;

  return (
    <AdminWorkspaceShell
      workspace={workspace}
      title="Overview Dashboard"
      subtitle="Real-time walk-in queue volume, service pace, and counter status for today."
    >
      {/* 5 KPI Cards (Figma Page 27) */}
      <section aria-label="Key operational metrics" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <p className="text-xs text-slate-500">Waiting now</p>
          <p className="mt-1.5 text-2xl font-bold text-slate-900">{kpis.totalWaiting}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <p className="text-xs text-slate-500">Called / Serving</p>
          <p className="mt-1.5 text-2xl font-bold text-[#1452DF]">{kpis.inProgressCount}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <p className="text-xs text-slate-500">Completed today</p>
          <p className="mt-1.5 text-2xl font-bold text-emerald-700">{kpis.completedToday}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <p className="text-xs text-slate-500">Online counters</p>
          <p className="mt-1.5 text-2xl font-bold text-slate-900">
            {kpis.onlineCounters}/{kpis.totalCounters}
          </p>
        </div>
        <div className="col-span-2 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs sm:col-span-1">
          <p className="text-xs text-slate-500">Skipped / Cancelled</p>
          <p className="mt-1.5 text-2xl font-bold text-slate-700">{kpis.skippedOrCancelled}</p>
        </div>
      </section>

      {/* Service Performance & Hourly Chart Note */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section
          aria-label="Service performance"
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 sm:text-base">
              Service performance
            </h2>
            <span className="text-xs text-slate-500">Avg. {avgServiceTime} min/visit</span>
          </div>

          <ul className="mt-4 space-y-3">
            {services.map((service) => (
              <li
                key={service.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-slate-900 sm:text-sm">
                      {service.name}
                    </span>
                    <span className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-600 ring-1 ring-slate-200">
                      {service.tokenPrefix}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    {service.waitingCount} waiting · {service.onlineCountersCount}/{service.totalCountersCount} counters online
                    {service.estimatedWaitMinutes !== null
                      ? ` · Est. ${service.estimatedWaitMinutes} min`
                      : ''}
                  </p>
                </div>

                {service.queueStatus ? (
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                      QUEUE_BADGE[service.queueStatus]
                    }`}
                  >
                    {service.queueStatus}
                  </span>
                ) : (
                  <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-500">
                    {service.queueMode === 'fixed_appointment' ? 'Scheduled' : 'No session'}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </section>

        <section
          aria-label="Token activity summary"
          className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs"
        >
          <div>
            <h2 className="text-sm font-bold text-slate-900 sm:text-base">
              Today&apos;s queue summary
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Live token counts across all active walk-in sessions for {workspace.todayDhakaDate}.
            </p>

            <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-slate-500">Total issued today</p>
                <p className="mt-1 text-lg font-bold text-slate-900">
                  {services.reduce((sum, s) => sum + s.lastSequence, 0)}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-slate-500">Daily walk-in capacity</p>
                <p className="mt-1 text-lg font-bold text-slate-900">
                  {kpis.totalDailyCapacity}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-4 flex items-start gap-2 rounded-xl border border-slate-100 bg-slate-50 p-3 text-[11px] text-slate-500">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
            <span>
              Hourly token activity bar charts and multi-day analytics are deferred to Phase 2 (Pages 32–34).
            </span>
          </div>
        </section>
      </div>

      {/* Live Counter Overview Table (Figma Page 27) */}
      <section
        aria-label="Live counter overview"
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-slate-900 sm:text-base">
            Live counter overview
          </h2>
          <Link
            href={`/admin/queue?org=${encodeURIComponent(activeOrg.id)}`}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#1452DF] hover:underline"
          >
            <span>Open Queue Management</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500">
                <th className="pb-2.5 font-semibold">Counter</th>
                <th className="pb-2.5 font-semibold">Service</th>
                <th className="pb-2.5 font-semibold">Status</th>
                <th className="pb-2.5 font-semibold">Current token</th>
                <th className="pb-2.5 text-right font-semibold">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {counters.map((counter) => (
                <tr key={counter.id}>
                  <td className="py-3 font-semibold text-slate-900">{counter.name}</td>
                  <td className="py-3 text-slate-600">{counter.serviceName}</td>
                  <td className="py-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ring-1 ${
                        COUNTER_BADGE[counter.status]
                      }`}
                    >
                      {counter.status}
                    </span>
                  </td>
                  <td className="py-3 font-mono text-xs font-semibold text-slate-800">
                    {counter.currentToken
                      ? `${counter.currentToken.tokenNumber} (${counter.currentToken.status})`
                      : 'Idle'}
                  </td>
                  <td className="py-3 text-right">
                    <Link
                      href={`/admin/queue?org=${encodeURIComponent(activeOrg.id)}&counterId=${encodeURIComponent(counter.id)}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#1452DF] hover:underline"
                    >
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Operate</span>
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </AdminWorkspaceShell>
  );
}
