'use client';

import { useState } from 'react';
import { ArrowRight, RefreshCw } from 'lucide-react';

interface ChargingInfoResult {
  ok: boolean;
  destinationResponses?: Array<{
    subscriberId?: string | null;
    subscriptionStatus?: string | null;
    statusCode?: string | null;
    statusDetail?: string | null;
  }>;
  statusCode?: string | null;
  statusDetail?: string | null;
  requestId?: string | null;
  error?: string | null;
}

type CheckState = 'idle' | 'checking' | 'success' | 'unavailable' | 'error';

export function AppLinkSubscriberStatus({
  isAuthenticated,
}: {
  /** When true, the status check card is rendered; otherwise hidden. */
  isAuthenticated: boolean;
}) {
  const [state, setState] = useState<CheckState>('idle');
  const [result, setResult] = useState<ChargingInfoResult | null>(null);
  const [lastChecked, setLastChecked] = useState<string | null>(null);

  if (!isAuthenticated) {
    return null;
  }

  async function checkSubscriberStatus(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setState('checking');
    setResult(null);

    try {
      const response = await fetch('/api/applink/subscription/charging-info', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
        cache: 'no-store',
      });

      const data = (await response.json()) as ChargingInfoResult;
      setResult(data);

      if (data.ok) {
        setState('success');
        setLastChecked(new Date().toISOString());
      } else if (response.status === 503) {
        setState('unavailable');
      } else if (data.statusCode) {
        setState('unavailable');
      } else {
        setState('error');
      }
    } catch {
      setState('error');
      setResult({
        ok: false,
        error: 'Failed to reach the subscriber charging info service.',
      });
    }
  }

  const variantMap: Record<CheckState, string> = {
    idle: 'border-border-subtle bg-surface text-foreground',
    checking: 'border-blue-200 bg-blue-50 text-blue-900',
    success: 'border-green-200 bg-green-50 text-green-900',
    unavailable: 'border-amber-200 bg-amber-50 text-amber-900',
    error: 'border-red-200 bg-red-50 text-red-900',
  };

  const statusColorMap: Record<string, string> = {
    REGISTERED: 'text-emerald-700 bg-emerald-50',
    UNREGISTERED: 'text-rose-700 bg-rose-50',
    INITIAL: 'text-amber-700 bg-amber-50',
    REG_PENDING: 'text-amber-700 bg-amber-50',
    TRIAL: 'text-blue-700 bg-blue-50',
    TEMPORARY_BLOCKED: 'text-rose-700 bg-rose-50',
  };

  const label = state === 'success' ? 'Success' : state === 'unavailable' ? 'Unavailable' : 'Error';

  return (
    <section className="space-y-6">
      <div className="rounded-2xl border border-border-subtle bg-surface p-6 shadow-sm">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#1452DF]">
              AppLink Subscriber Status
            </p>
            <h2 className="mt-1 text-xl font-bold text-foreground">Check Subscriber Status</h2>
            <p className="mt-2 text-sm text-muted">
              Check the signed-in user&#39;s AppLink subscription charging status using the
              phone number saved in their QSync profile. The request is made server-side;
              AppLink credentials are never sent to the browser.
            </p>
          </div>
        </div>

        <form onSubmit={checkSubscriberStatus} className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end">
          <button
            type="submit"
            disabled={state === 'checking'}
            className="w-full sm:w-auto flex items-center justify-center gap-2 rounded-xl border border-border-subtle bg-surface px-4 py-3 text-sm font-semibold text-[#1452DF] shadow-sm transition disabled:opacity-60 disabled:cursor-not-allowed hover:bg-[#1452DF] hover:text-white disabled:hover:bg-surface disabled:hover:text-[#1452DF]"
          >
            {state === 'checking' ? (
              <>
                <RefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Checking…</span>
              </>
            ) : (
              <>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
                <span>Check AppLink Subscriber Status</span>
              </>
            )}
          </button>
          {lastChecked && (
            <span className="text-xs text-muted">
              Last checked:{' '}
              <span className="font-medium text-muted">
                {new Date(lastChecked).toLocaleString()}
              </span>
            </span>
          )}
        </form>

        {result && state !== 'idle' && (
          <div
            className={`mt-4 rounded-xl border px-4 py-3 text-sm ${
              variantMap[state]
            }`}
          >
            <div className="flex items-center gap-2">
              <span className="font-semibold">{label}</span>
              {result.statusCode && (
                <span className="ml-auto text-xs opacity-70">
                  statusCode: {result.statusCode}
                </span>
              )}
            </div>
            <div className="mt-2 space-x-2 text-xs font-mono text-muted break-all">
              {result.destinationResponses?.map((entry, i) => (
                <div key={i} className="flex items-center gap-2">
                  {entry.subscriberId && (
                    <span className="font-mono opacity-60">{entry.subscriberId}</span>
                  )}
                  {entry.subscriptionStatus && (
                    <span className={`text-xs font-semibold ${statusColorMap[entry.subscriptionStatus] ?? 'text-muted'}`}>
                      {entry.subscriptionStatus}
                    </span>
                  )}
                  {entry.statusCode && (
                    <span className="text-xs opacity-60">
                      {entry.statusCode}
                    </span>
                  )}
                </div>
              ))}
              {result.statusDetail && (
                <span className="text-xs opacity-60">
                  statusDetail: {result.statusDetail}
                </span>
              )}
              {result.requestId && (
                <span className="text-xs opacity-60">
                  requestId: {result.requestId}
                </span>
              )}
            </div>
            {state === 'error' && result.error && (
              <p className="mt-2 text-xs text-red-600">{result.error}</p>
            )}
            {state === 'unavailable' && !result.error && !result.statusCode && (
              <p className="mt-2 text-xs text-muted">
                The subscriber charging info service is not configured on the server.
              </p>
            )}
            {state === 'success' && result.destinationResponses?.length === 0 && (
              <p className="mt-2 text-xs text-muted">
                No subscriber data returned by AppLink.
              </p>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
