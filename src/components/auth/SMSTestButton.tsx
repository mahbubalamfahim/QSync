'use client';

import { useState } from 'react';
import { ArrowRight, Phone } from 'lucide-react';

interface SMSTestButtonProps {
  /** When true, the button is rendered; otherwise hidden. */
  isAuthenticated: boolean;
}

interface SMSResponse {
  ok: boolean;
  messageId?: string;
  error?: string;
}

export function SMSTestButton({ isAuthenticated }: SMSTestButtonProps) {
  const [isSending, setIsSending] = useState(false);
  const [result, setResult] = useState<{ status: number; body: SMSResponse } | null>(null);

  async function sendSMS(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setIsSending(true);
    setResult(null);

    try {
      const response = await fetch('/api/applink/sms/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: '01967014853',
          message:
            'QSync SMS Integration Test. If you receive this message, SMS delivery is working.',
        }),
      });

      const data = (await response.json()) as SMSResponse;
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
      setIsSending(false);
    }
  }

  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col items-center justify-between gap-3 rounded-xl border border-blue-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col items-center gap-2">
          <div className="flex items-center justify-center rounded-lg bg-blue-50 p-2">
            <Phone className="w-5 h-5 text-blue-600" />
          </div>
          <h2 className="text-lg font-bold text-slate-900">Real-Time Queue Updates</h2>
          <p className="text-sm text-slate-600">
            Send a test queue update SMS to your phone. Linked to your QSync queue position.
          </p>
        </div>
        <div className="flex items-center justify-between pt-2 border-t border-slate-100">
          <span className="text-xs font-medium text-slate-600">
            Supabase Auth session
          </span>
          <span className="text-xs font-medium text-green-600">Verified</span>
        </div>
      </div>

      <div className="flex flex-col gap-4 mt-4">
        <div className="flex flex-col gap-2">
          <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
            <ArrowRight className="w-3 h-3 text-blue-600" />
            <span>Send test queue SMS</span>
          </label>
          <form onSubmit={sendSMS} className="mt-2 flex flex-col gap-2">
            <button
              type="submit"
              disabled={isSending}
              className="w-full flex items-center justify-center gap-2 rounded-xl border border-blue-200 bg-white px-4 py-3 text-sm font-semibold text-blue-700 shadow-sm transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSending ? (
                <>
                  <ArrowRight className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent text-blue-600" />
                  <span>Sending test SMS...</span>
                </>
              ) : (
                <>
                  <ArrowRight className="h-4 w-4 text-blue-600" />
                  <span>Send test SMS to 01967014853</span>
                </>
              )}
            </button>
          </form>
        </div>

        {result && (
          <div className="mt-4 rounded-xl shadow-sm overflow-hidden flex flex-col">
            <div className="flex items-center justify-between px-3 py-2 text-sm font-semibold text-white overflow-hidden flex-col flex-row flex-col items-center gap-2 px-3 py-2 text-sm text-white overflow-hidden flex-col flex-row flex-col items-center gap-2 px-3 py-2 text-sm text-white overflow-hidden flex-col flex-row items-center gap-2 px-3 py-2 text-sm font-semibold text-white">
              <div className="flex items-center gap-2 px-3 py-2 text-sm font-semibold text-white rounded-xl bg-blue-500 shadow-sm flex flex-row items-center gap-2 px-3 py-2 text-sm text-white overflow-hidden flex-col flex-row flex-col items-center gap-2 px-3 py-2 text-sm font-semibold text-white">
                <span className="text-sm font-semibold text-white">{result.status === 200 && result.body.ok ? 'Delivered' : 'Failed'}</span>
                <span className="ml-auto text-xs text-white/80">HTTP {result.status}</span>
              </div>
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

export default SMSTestButton;