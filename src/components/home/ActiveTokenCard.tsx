'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ChevronDown, ChevronUp, Clock, Ticket } from 'lucide-react';
import type { HomeActiveToken } from '@/lib/home/data';

interface ActiveTokenCardProps {
  activeToken: HomeActiveToken | null;
  isSignedIn: boolean;
  largeText?: boolean;
  onJumpToCentres: () => void;
  onInspectOrganization?: (organizationId: string) => void;
}

const TOKEN_STATUS_LABEL: Record<HomeActiveToken['status'], string> = {
  waiting: 'Waiting',
  called: 'Called',
  serving: 'Now serving',
  held: 'On hold',
  completed: 'Completed',
  skipped: 'Skipped',
  cancelled: 'Cancelled',
};

export function ActiveTokenCard({
  activeToken,
  isSignedIn,
  largeText = false,
  onJumpToCentres,
  onInspectOrganization,
}: ActiveTokenCardProps) {
  const [showEstimateDetails, setShowEstimateDetails] = useState(false);

  if (activeToken) {
    const isNowTurn =
      activeToken.estimatedWaitMinutes === 0 &&
      (activeToken.status === 'called' || activeToken.status === 'serving');

    return (
      <section
        aria-label="Active queue token"
        className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#1452DF] to-[#0A3194] p-5 text-white shadow-sm sm:p-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-full bg-surface px-3 py-0.5 text-[11px] font-bold tracking-wider text-[#1452DF]">
                ACTIVE TOKEN
              </span>
              <span className="inline-flex items-center rounded-full bg-surface/15 px-2.5 py-0.5 text-[11px] font-medium text-blue-50">
                {TOKEN_STATUS_LABEL[activeToken.status]}
              </span>
              {activeToken.isDemo ? (
                <span className="inline-flex items-center rounded-full bg-amber-300/20 px-2.5 py-0.5 text-[11px] font-semibold text-amber-100">
                  DEMO DATA
                </span>
              ) : null}
            </div>
            <p className="pt-2 text-3xl font-bold tracking-tight sm:text-4xl">
              {activeToken.tokenNumber}
            </p>
          </div>

          <div className="text-left sm:text-right">
            {activeToken.estimatedWaitMinutes !== null ? (
              <>
                <p className="text-2xl font-bold tracking-tight">
                  {isNowTurn ? 'Your turn' : `${activeToken.estimatedWaitMinutes} min`}
                </p>
                <p className="text-xs text-blue-100">
                  {isNowTurn ? 'Proceed to counter' : 'Estimated · not guaranteed'}
                </p>
              </>
            ) : (
              <p className="text-xs font-medium text-blue-100">
                Wait estimate unavailable
              </p>
            )}
          </div>
        </div>

        <div className="mt-4 space-y-0.5">
          <p className={`font-semibold text-white ${largeText ? 'text-base' : 'text-sm'}`}>
            {activeToken.organizationName}
          </p>
          <p className={`text-blue-100 ${largeText ? 'text-sm' : 'text-xs'}`}>
            {activeToken.serviceName}
            {activeToken.counterName ? ` · ${activeToken.counterName}` : ''}
            {activeToken.peopleAhead !== null
              ? ` · ${activeToken.peopleAhead} ${
                  activeToken.peopleAhead === 1 ? 'person' : 'people'
                } ahead`
              : ''}
            {activeToken.passengerName ? ` · For ${activeToken.passengerName}` : ''}
          </p>
        </div>

        <div className="mt-4 border-t border-white/15 pt-3">
          <button
            type="button"
            onClick={() => setShowEstimateDetails((prev) => !prev)}
            aria-expanded={showEstimateDetails}
            className={`flex w-full items-center justify-between gap-2 rounded-lg py-1 text-left font-semibold text-white transition hover:text-blue-100 focus:outline-none focus:ring-2 focus:ring-white/60 ${
              largeText ? 'text-sm' : 'text-xs'
            }`}
          >
            <span>Track queue &amp; arrival estimate</span>
            {showEstimateDetails ? (
              <ChevronUp className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
          </button>

          {showEstimateDetails ? (
            <div className="mt-3 space-y-3 rounded-xl bg-surface/10 p-3.5 text-xs text-blue-50">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div>
                  <p className="text-[11px] text-blue-200">Now serving</p>
                  <p className="mt-0.5 font-semibold text-white">
                    {activeToken.lastCalledTokenNumber ?? 'Not called yet'}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-blue-200">People ahead</p>
                  <p className="mt-0.5 font-semibold text-white">
                    {activeToken.peopleAhead !== null ? activeToken.peopleAhead : 'Unavailable'}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-blue-200">Online counters</p>
                  <p className="mt-0.5 font-semibold text-white">
                    {activeToken.activeCountersCount !== null
                      ? activeToken.activeCountersCount
                      : 'Unavailable'}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-blue-200">Avg. service time</p>
                  <p className="mt-0.5 font-semibold text-white">
                    {activeToken.avgServiceMinutes !== null
                      ? `${activeToken.avgServiceMinutes} min`
                      : 'Unavailable'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/15 pt-2.5">
                <span className="text-[11px] text-blue-100">
                  Formula: ceil(people ahead × avg. service ÷ active counters)
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onInspectOrganization
                      ? onInspectOrganization(activeToken.organizationId)
                      : onJumpToCentres()
                  }
                  className="inline-flex items-center gap-1 rounded-lg bg-surface px-2.5 py-1 text-xs font-semibold text-[#1452DF] transition hover:bg-blue-50 focus:outline-none focus:ring-2 focus:ring-white/60"
                >
                  <span>View centre</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          ) : null}
        </div>

        {/* Subtle bottom progress indicator inspired by Figma Page 8 */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-1 bg-surface/15"
        >
          <div className="h-full w-2/3 bg-emerald-400" />
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="Queue status overview"
      className="rounded-2xl bg-gradient-to-br from-[#1452DF] to-[#0A3194] p-5 text-white shadow-sm sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-0.5 text-[11px] font-bold tracking-wider text-[#1452DF]">
            <Ticket className="h-3 w-3" aria-hidden="true" />
            <span>{isSignedIn ? 'NO ACTIVE TOKEN' : 'KNOW THE WAIT BEFORE YOU GO'}</span>
          </span>
          <h2 className={`font-bold tracking-tight ${largeText ? 'text-2xl sm:text-3xl' : 'text-xl sm:text-2xl'}`}>
            {isSignedIn
              ? 'No active walk-in token right now'
              : 'Compare live diagnostic queues before you leave'}
          </h2>
          <p className={`max-w-xl leading-relaxed text-blue-100 ${largeText ? 'text-sm sm:text-base' : 'text-xs sm:text-sm'}`}>
            {isSignedIn
              ? 'Review real-time counter availability and transparent waiting estimates across demo diagnostic centres below.'
              : 'Sign in to track your active walk-in tokens and receive queue alerts, or browse live demo diagnostic centre wait times below.'}
          </p>
        </div>

        <div className="flex items-center gap-1.5 rounded-xl bg-surface/15 px-3 py-1.5 text-xs font-medium text-blue-50">
          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Formula-based wait times</span>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2.5 border-t border-white/15 pt-3.5">
        <button
          type="button"
          onClick={onJumpToCentres}
          className={`inline-flex items-center gap-1.5 rounded-xl bg-surface px-3.5 py-2 font-semibold text-[#1452DF] transition hover:bg-blue-50 focus:outline-none focus:ring-2 focus:ring-white/70 ${
            largeText ? 'text-sm' : 'text-xs'
          }`}
        >
          <span>Browse diagnostic centres</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>

        {isSignedIn ? (
          <Link
            href="/account"
            className={`inline-flex items-center rounded-xl border border-white/30 px-3.5 py-2 font-semibold text-white transition hover:bg-surface/10 focus:outline-none focus:ring-2 focus:ring-white/60 ${
              largeText ? 'text-sm' : 'text-xs'
            }`}
          >
            Account &amp; preferences
          </Link>
        ) : (
          <>
            <Link
              href="/login"
              className={`inline-flex items-center rounded-xl border border-white/30 px-3.5 py-2 font-semibold text-white transition hover:bg-surface/10 focus:outline-none focus:ring-2 focus:ring-white/60 ${
                largeText ? 'text-sm' : 'text-xs'
              }`}
            >
              Customer sign in
            </Link>
            <Link
              href="/signup"
              className={`inline-flex items-center rounded-xl border border-white/30 px-3.5 py-2 font-semibold text-white transition hover:bg-surface/10 focus:outline-none focus:ring-2 focus:ring-white/60 ${
                largeText ? 'text-sm' : 'text-xs'
              }`}
            >
              Create account
            </Link>
          </>
        )}
      </div>
    </section>
  );
}
