'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  CheckCircle2,
  PauseCircle,
  Play,
  RotateCcw,
  SkipForward,
  UserCheck,
} from 'lucide-react';
import { AdminWorkspaceShell } from '@/components/admin/AdminWorkspaceShell';
import type { AdminWorkspaceSnapshot } from '@/lib/admin/data';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';

interface AdminQueueManagementViewProps {
  workspace: AdminWorkspaceSnapshot;
  initialCounterId?: string;
}

function formatDhakaTime(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) return isoTimestamp;
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Dhaka',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function AdminQueueManagementView({
  workspace,
  initialCounterId,
}: AdminQueueManagementViewProps) {
  const router = useRouter();
  const [, startRefreshTransition] = useTransition();
  const { counters, services, tokens, recentActivity } = workspace;

  const defaultCounter =
    (initialCounterId ? counters.find((c) => c.id === initialCounterId) : null) ??
    counters.find((c) => c.canOperate && c.status === 'online') ??
    counters[0] ??
    null;

  const [selectedCounterId, setSelectedCounterId] = useState<string>(defaultCounter?.id ?? '');
  const [actionBusy, setActionBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const selectedCounter =
    counters.find((c) => c.id === selectedCounterId) ?? defaultCounter;
  const selectedService = selectedCounter
    ? (services.find((s) => s.id === selectedCounter.serviceId) ?? null)
    : null;

  const waitingTokens = selectedCounter
    ? tokens.filter(
        (t) => t.serviceId === selectedCounter.serviceId && t.status === 'waiting'
      )
    : [];
  const heldTokens = selectedCounter
    ? tokens.filter(
        (t) => t.serviceId === selectedCounter.serviceId && t.status === 'held'
      )
    : [];
  const upNextTokens = waitingTokens.slice(0, 3);

  async function runQueueAction(
    action: 'call_next' | 'start_serving' | 'complete' | 'hold' | 'skip' | 'recall',
    targetTokenId?: string
  ) {
    if (!selectedCounter || actionBusy) return;

    setActionBusy(true);
    setActionError(null);
    setActionNotice(null);

    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.rpc('advance_queue_action', {
      p_counter_id: selectedCounter.id,
      p_action: action,
      p_target_token_id: targetTokenId ?? null,
    });

    setActionBusy(false);

    if (error) {
      setActionError(error.message || 'Queue action failed. Please try again.');
      return;
    }

    if (data) {
      setActionNotice(
        `Updated ${data.token_number} (${data.status}) on ${selectedCounter.name}.`
      );
    }

    startRefreshTransition(() => {
      router.refresh();
    });
  }

  const currentToken = selectedCounter?.currentToken ?? null;
  const canOperateOnline =
    Boolean(selectedCounter?.canOperate) && selectedCounter?.status === 'online';

  return (
    <AdminWorkspaceShell
      workspace={workspace}
      title="Queue Management"
      subtitle="Call next walk-in tokens, manage active counter service, and monitor live activity."
    >
      {counters.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
          No counters configured for this organization yet.
        </div>
      ) : selectedCounter ? (
        <>
          {/* Counter Selector (Figma Page 28) */}
          <section
            aria-label="Counter selector"
            className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="space-y-0.5">
              <label
                htmlFor="admin-counter-select"
                className="text-xs font-semibold uppercase tracking-wide text-slate-500"
              >
                Active counter
              </label>
              <p className="text-xs text-slate-600">
                {selectedCounter.serviceName} · Status:{' '}
                <strong className="capitalize text-slate-900">{selectedCounter.status}</strong>
              </p>
            </div>

            <select
              id="admin-counter-select"
              value={selectedCounter.id}
              onChange={(e) => {
                setSelectedCounterId(e.target.value);
                setActionError(null);
                setActionNotice(null);
              }}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-800 sm:text-sm"
            >
              {counters.map((counter) => (
                <option key={counter.id} value={counter.id}>
                  {counter.name} — {counter.serviceName} ({counter.status})
                  {!counter.canOperate ? ' [View only]' : ''}
                </option>
              ))}
            </select>
          </section>

          {!selectedCounter.canOperate ? (
            <div
              role="status"
              className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900"
            >
              Your role (<code className="font-mono">{workspace.activeOrg.role}</code>) does not have an active counter assignment for {selectedCounter.name}. Actions are disabled and enforced by server RBAC.
            </div>
          ) : selectedCounter.status !== 'online' ? (
            <div
              role="status"
              className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900"
            >
              {selectedCounter.name} is currently <strong>{selectedCounter.status}</strong>. Set it to <strong>online</strong> in Services &amp; Counters before calling tokens.
            </div>
          ) : null}

          {actionError ? (
            <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-800">
              {actionError}
            </div>
          ) : null}

          {actionNotice ? (
            <div role="status" className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-medium text-emerald-900">
              {actionNotice}
            </div>
          ) : null}

          {/* NOW SERVING Card + Queue Snapshot (Figma Page 28) */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.4fr_1fr]">
            <section
              aria-label="Now serving control card"
              className="rounded-2xl bg-gradient-to-br from-[#1452DF] to-[#0A3194] p-5 text-white shadow-sm sm:p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex rounded-full bg-white px-3 py-0.5 text-[11px] font-bold tracking-wider text-[#1452DF]">
                  NOW SERVING
                </span>
                <span className="text-xs text-blue-100">{selectedCounter.name}</span>
              </div>

              {currentToken ? (
                <div className="mt-4 space-y-1">
                  <p className="font-mono text-4xl font-bold tracking-tight">
                    {currentToken.tokenNumber}
                  </p>
                  <p className="text-sm font-semibold text-white">
                    Visitor: {currentToken.passengerName}
                  </p>
                  <p className="text-xs capitalize text-blue-100">
                    Status: {currentToken.status}
                  </p>
                </div>
              ) : (
                <div className="mt-4 space-y-1">
                  <p className="text-2xl font-bold tracking-tight">Counter idle</p>
                  <p className="text-xs text-blue-100">
                    {waitingTokens.length > 0
                      ? `${waitingTokens.length} waiting in ${selectedCounter.serviceName}. Call the next token when ready.`
                      : 'No waiting tokens in this service queue right now.'}
                  </p>
                </div>
              )}

              <div className="mt-5 flex flex-wrap gap-2 border-t border-white/15 pt-4">
                {!currentToken ? (
                  <button
                    type="button"
                    onClick={() => runQueueAction('call_next')}
                    disabled={!canOperateOnline || actionBusy || waitingTokens.length === 0}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-semibold text-[#1452DF] transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <UserCheck className="h-4 w-4" aria-hidden="true" />
                    <span>Next token</span>
                  </button>
                ) : (
                  <>
                    {currentToken.status === 'called' ? (
                      <button
                        type="button"
                        onClick={() => runQueueAction('start_serving')}
                        disabled={!canOperateOnline || actionBusy}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-[#1452DF] transition hover:bg-blue-50 disabled:opacity-50"
                      >
                        <Play className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Start serving</span>
                      </button>
                    ) : null}

                    <button
                      type="button"
                      onClick={() => runQueueAction('complete')}
                      disabled={!canOperateOnline || actionBusy}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-600 disabled:opacity-50"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Complete</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => runQueueAction('hold')}
                      disabled={!canOperateOnline || actionBusy}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-white/30 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-white/20 disabled:opacity-50"
                    >
                      <PauseCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Hold token</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => runQueueAction('skip')}
                      disabled={!canOperateOnline || actionBusy}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-white/30 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-white/20 disabled:opacity-50"
                    >
                      <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Skip token</span>
                    </button>
                  </>
                )}
              </div>
            </section>

            {/* Queue Snapshot & Up Next (Figma Page 28) */}
            <section
              aria-label="Queue snapshot and up next"
              className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs"
            >
              <h2 className="text-sm font-bold text-slate-900">Queue snapshot</h2>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-slate-500">Waiting</p>
                  <p className="mt-1 text-xl font-bold text-slate-900">
                    {selectedService?.waitingCount ?? waitingTokens.length}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-slate-500">On hold</p>
                  <p className="mt-1 text-xl font-bold text-amber-700">
                    {selectedService?.heldCount ?? heldTokens.length}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-slate-500">Online counters</p>
                  <p className="mt-1 text-xl font-bold text-slate-900">
                    {selectedService?.onlineCountersCount ?? 0}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-slate-500">Est. wait</p>
                  <p className="mt-1 text-xl font-bold text-[#1452DF]">
                    {selectedService?.estimatedWaitMinutes !== null &&
                    selectedService?.estimatedWaitMinutes !== undefined
                      ? `${selectedService.estimatedWaitMinutes}m`
                      : '—'}
                  </p>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-700">Up next</p>
                {upNextTokens.length === 0 ? (
                  <p className="mt-1 text-xs text-slate-500">Queue is empty.</p>
                ) : (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {upNextTokens.map((t) => (
                      <span
                        key={t.id}
                        className="rounded-lg bg-[#EAF0FF] px-2.5 py-1 font-mono text-xs font-bold text-[#1452DF]"
                      >
                        {t.tokenNumber}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </div>

          {/* Waiting Queue Table & Held Tokens */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <section
              aria-label="Waiting queue"
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs"
            >
              <h2 className="text-sm font-bold text-slate-900 sm:text-base">
                Waiting queue ({waitingTokens.length})
              </h2>

              {waitingTokens.length === 0 ? (
                <p className="mt-3 text-xs text-slate-500">No waiting tokens for this service.</p>
              ) : (
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="pb-2 font-semibold">Token</th>
                        <th className="pb-2 font-semibold">Visitor</th>
                        <th className="pb-2 font-semibold">Booked</th>
                        <th className="pb-2 text-right font-semibold">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {waitingTokens.map((t) => (
                        <tr key={t.id}>
                          <td className="py-2.5 font-mono font-bold text-slate-900">
                            {t.tokenNumber}
                          </td>
                          <td className="py-2.5 text-slate-700">{t.passengerName}</td>
                          <td className="py-2.5 text-slate-500">{formatDhakaTime(t.bookedAt)}</td>
                          <td className="py-2.5 text-right">
                            <button
                              type="button"
                              onClick={() => runQueueAction('skip', t.id)}
                              disabled={!canOperateOnline || actionBusy}
                              className="font-semibold text-slate-600 hover:text-red-700 disabled:opacity-40"
                            >
                              Skip
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {heldTokens.length > 0 ? (
                <div className="mt-5 border-t border-slate-100 pt-4">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-amber-800">
                    On hold ({heldTokens.length})
                  </h3>
                  <ul className="mt-2 space-y-2">
                    {heldTokens.map((t) => (
                      <li
                        key={t.id}
                        className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs"
                      >
                        <span>
                          <strong className="font-mono text-slate-900">{t.tokenNumber}</strong> ·{' '}
                          {t.passengerName}
                        </span>
                        <button
                          type="button"
                          onClick={() => runQueueAction('recall', t.id)}
                          disabled={!canOperateOnline || actionBusy || currentToken !== null}
                          title={
                            currentToken !== null
                              ? 'Complete or hold the current token before recalling'
                              : 'Recall token to this counter'
                          }
                          className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 font-semibold text-[#1452DF] ring-1 ring-amber-200 hover:bg-blue-50 disabled:opacity-40"
                        >
                          <RotateCcw className="h-3 w-3" aria-hidden="true" />
                          <span>Recall</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </section>

            {/* Recent Activity Feed (Figma Page 28) */}
            <section
              aria-label="Recent queue activity"
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs"
            >
              <h2 className="text-sm font-bold text-slate-900 sm:text-base">
                Recent activity
              </h2>
              {recentActivity.length === 0 ? (
                <p className="mt-3 text-xs text-slate-500">No queue activity recorded yet.</p>
              ) : (
                <ul className="mt-3 space-y-2.5">
                  {recentActivity.slice(0, 10).map((log) => (
                    <li
                      key={log.id}
                      className="flex items-center justify-between gap-3 border-b border-slate-100 pb-2 text-xs last:border-b-0"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-800">
                          {log.tokenNumber ? (
                            <span className="font-mono text-[#1452DF]">{log.tokenNumber} </span>
                          ) : null}
                          <span className="capitalize">{log.action.replace(/_/g, ' ')}</span>
                        </p>
                        <p className="truncate text-[11px] text-slate-500">
                          {[log.counterName, log.serviceName].filter(Boolean).join(' · ') ||
                            'Organization event'}
                        </p>
                      </div>
                      <span className="shrink-0 text-[11px] text-slate-400">
                        {formatDhakaTime(log.createdAt)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </>
      ) : null}
    </AdminWorkspaceShell>
  );
}
