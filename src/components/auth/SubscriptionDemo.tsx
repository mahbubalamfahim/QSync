'use client';

import { useState } from 'react';
import { ArrowRight } from 'lucide-react';

interface SubscriptionDemoProps {
  /** When true, the button is rendered; otherwise hidden. */
  isAuthenticated: boolean;
}

interface SubscriptionResponse {
  ok: boolean;
  baseSize?: string;
  version?: string;
  statusCode?: string | null;
  statusDetail?: string | null;
  requestId?: string | null;
  error?: string | null;
}

export function SubscriptionDemo({ isAuthenticated }: SubscriptionDemoProps) {
  const [isChecking, setIsChecking] = useState(false);
  const [result, setResult] = useState<{ status: number; body: SubscriptionResponse } | null>(null);

  async function querySubscription(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setIsChecking(true);
    setResult(null);

    try {
      const response = await fetch('/api/applink/subscription/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });

      const data = (await response.json()) as SubscriptionResponse;
      setResult({ status: response.status, body: data });
    } catch (error) {
      setResult({
        status: 0,
        body: {
          ok: false,
          error: error instanceof Error ? error.message : 'Unknown error',
        },
      });
    } finally {
      setIsChecking(false);
    }
  }

  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col items-center gap-2 rounded-xl border border-blue-200 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-2">
          <div className="flex items-center justify-center rounded-lg bg-blue-50 p-2">
            <ArrowRight className="w-5 h-5 text-blue-600" />
          </div>
          <div className="flex flex-col gap-0.5">
            <h2 className="text-lg font-bold text-slate-900">Queue Flow Status</h2>
            <p className="text-sm text-slate-600">
              Query queue status from QSync via Supabase queue tables.
            </p>
          </div>
        </div>
        <div className="flex items-center justify-between pt-2 border-t border-slate-100">
          <span className="text-xs font-medium text-slate-600">
            Supabase Queue Updates
          </span>
          <span className="text-xs font-medium text-green-600">Verified</span>
        </div>
      </div>

      <div className="flex flex-col gap-4 mt-4">
        <div className="flex flex-col gap-2">
          <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
            <ArrowRight className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
            <span>Check Queue Status</span>
          </label>
          <form onSubmit={querySubscription} className="mt-2 flex flex-col gap-2">
            <button
              type="submit"
              disabled={isChecking}
              className="w-full flex items-center justify-center gap-2 rounded-xl border border-blue-200 bg-white px-4 py-3 text-sm font-semibold text-blue-700 shadow-sm transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isChecking ? (
                <>
                  <ArrowRight className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent text-blue-600" />
                  <span>Querying queue status...</span>
                </>
              ) : (
                <>
                  <ArrowRight className="h-4 w-4 text-blue-600" />
                  <span>Check Queue Status</span>
                </>
              )}
            </button>
          </form>
        </div>

        {result && (
          <div className="mt-4 rounded-xl shadow-sm overflow-hidden flex flex-col">
            <div className="flex items-center gap-2 px-3 py-2 text-sm font-semibold text-white overflow-hidden flex-col flex-row flex-col items-center gap-2 px-3 py-2 text-sm font-semibold text-white overflow-hidden flex-col flex-row items-center gap-2 px-3 py-2 text-sm font-semibold text-white">
              <span className="font-semibold">{result.status === 200 && result.body.ok ? 'Success' : 'Error'}</span>
              <span className="ml-auto text-xs text-slate-400">HTTP {result.status}</span>
            </div>
            <div className="text-sm text-slate-600">
              <span className="font-mono text-xs font-bold text-slate-400">{JSON.stringify(result.body)}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default SubscriptionDemo;