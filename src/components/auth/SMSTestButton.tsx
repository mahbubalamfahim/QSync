'use client';

import { useState } from 'react';
import { Send } from 'lucide-react';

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
    <div className="mt-8 flex flex-col gap-4">
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 shadow-sm">
        <div className="flex flex-wrap items-start gap-2 mb-3">
          <span className="text-xs font-bold text-red-900 uppercase tracking-wider">
            Temporary Test
          </span>
          <span className="text-xs font-medium text-red-700">
            Remove after production verification
          </span>
        </div>
        <p className="text-sm text-red-700">
          This button sends a real SMS to <span className="font-mono text-sm font-bold">01967014853</span>.
          It is for one-time verification of the Queue Flow SMS integration only.
        </p>
      </div>

      <form onSubmit={sendSMS} className="space-y-3">
        <button
          type="submit"
          disabled={isSending}
          className="flex w-full items-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-3 text-sm font-semibold text-red-700 transition hover:bg-red-50 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isSending ? (
            <>
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
              <span>Sending test SMS...</span>
            </>
          ) : (
            <>
              <Send className="h-4 w-4" aria-hidden="true" />
              <span>Send test SMS to 01967014853</span>
            </>
          )}
        </button>
      </form>

      {result && (
        <div className="flex flex-wrap items-start gap-2">
          <div
            className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm ${
              result.status === 200 && result.body.ok
                ? 'bg-green-50 text-green-700 border border-green-200'
                : 'bg-red-50 text-red-700 border border-red-200'
            }`}
          >
            <span className="font-semibold">
              {result.status === 200 && result.body.ok ? 'Success' : 'Error'}
            </span>
            <span>HTTP {result.status}</span>
          </div>
          <div className="text-sm text-slate-600">
            <span className="font-mono text-xs font-bold text-slate-400">
              {JSON.stringify(result.body)}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
