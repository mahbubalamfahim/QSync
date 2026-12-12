'use client';

import { QSyncMascot } from './QSyncMascot';
import Link from 'next/link';

export interface QSyncLoadingProps {
  message?: string;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  animate?: boolean;
}

export function QSyncLoading({
  message = 'Loading...',
  className = 'flex min-h-screen w-full items-center justify-center bg-[#F6F8FC] px-4 md:px-12 py-10',
  size = 'md',
  animate = true,
}: QSyncLoadingProps) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-live="polite"
      aria-label={message}
      className={className}
    >
      <div className="flex flex-col items-center justify-center gap-4 md:gap-6 text-center w-full max-w-[1200px] mx-auto">
        {/* Header with logo and tagline */}
        <div className="flex flex-col items-center gap-3 md:gap-4">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl font-bold shadow-sm bg-[#1452DF] text-white">
              Q
            </span>
            <span className="flex flex-col">
              <span className="text-lg md:text-xl font-bold tracking-tight leading-none text-slate-900">
                QSync
              </span>
              <span className="mt-0.5 text-xs text-slate-600">
                Know the Wait Before You Go
              </span>
            </span>
          </Link>
        </div>

        {/* Central Queue Visualization SVG */}
        <div className="relative w-full max-w-[900px] md:max-w-[1000px] aspect-[1200/675] md:aspect-[1200/420]">
          <svg 
            className="w-full h-full"
            viewBox="0 0 1200 675" 
            xmlns="http://www.w3.org/2000/svg"
            preserveAspectRatio="xMidYMid meet"
          >
            <defs>
              <linearGradient id="bgGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#f7f9ff" />
                <stop offset="65%" stopColor="#f1f5fe" />
                <stop offset="100%" stopColor="#dfe8fc" />
              </linearGradient>
              <linearGradient id="blueCardGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#2868f6" />
                <stop offset="100%" stopColor="#194fd8" />
              </linearGradient>
              <linearGradient id="arcGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#4e89ff" />
                <stop offset="50%" stopColor="#2260ee" />
                <stop offset="100%" stopColor="#1649c9" />
              </linearGradient>
              <filter id="cardShadowSm" x="-20%" y="-20%" width="140%" height="140%">
                <feDropShadow dx="0" dy="8" stdDeviation="10" flood-color="#1e3a8a" flood-opacity="0.06" />
              </filter>
              <filter id="cardShadowMd" x="-20%" y="-20%" width="140%" height="140%">
                <feDropShadow dx="0" dy="10" stdDeviation="12" flood-color="#1e3a8a" flood-opacity="0.08" />
              </filter>
              <filter id="activeTicketShadow" x="-20%" y="-20%" width="140%" height="150%">
                <feDropShadow dx="0" dy="14" stdDeviation="16" flood-color="#1744bd" flood-opacity="0.32" />
              </filter>
              <filter id="glowDot" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation="3" result="blur" />
                <feComposite in="SourceGraphic" in2="blur" operator="over" />
              </filter>
              <g id="userIconSm">
                <circle cx="0" cy="-2.2" r="2.1" fill="none" stroke="#3b82f6" strokeWidth="1.2" />
                <path d="M -3.5 3.2 C -3.5 1.1, 3.5 1.1, 3.5 3.2" fill="none" stroke="#3b82f6" strokeWidth="1.2" strokeLinecap="round" />
              </g>
              <g id="userIconLg">
                <circle cx="0" cy="-3.2" r="3" fill="none" stroke="#ffffff" strokeWidth="1.6" />
                <path d="M -5 4.8 C -5 1.6, 5 1.6, 5 4.8" fill="none" stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round" />
              </g>
            </defs>

            {/* Centered queue visualization */}
            <g transform="translate(600, 305)">
              {/* Circular tracks */}
              <circle cx="0" cy="0" r="224" fill="none" stroke="#dbe5fb" strokeWidth="1.2" />
              <circle cx="0" cy="0" r="212" fill="none" stroke="#b8ccf8" strokeWidth="5" strokeDasharray="1.8 16.7" />
              <circle cx="0" cy="0" r="172" fill="none" stroke="#e4ecfd" strokeWidth="1" />

              {/* Decorative ellipses */}
              <ellipse cx="0" cy="148" rx="64" ry="12" fill="#dbe6fd" opacity="0.55" />
              <ellipse cx="0" cy="148" rx="44" ry="7" fill="none" stroke="#c3d5fa" strokeWidth="1" />

              {/* Glowing dot on arc */}
              <g transform="translate(203.0, 94.7)">
                <circle cx="0" cy="0" r="11" fill="#3b82f6" opacity="0.22" filter="url(#glowDot)" />
                <circle cx="0" cy="0" r="5.5" fill="#2563eb" stroke="#ffffff" strokeWidth="2" />
              </g>

              {/* Ticket cards positioned around the upper circle */}
              {/* A-017 - upper right area */}
              <g transform="translate(-14, -142)" filter="url(#cardShadowSm)">
                <path d="M -42 -26 L 42 -26 A 6 6 0 0 1 48 -20 L 48 -5 A 4.5 4.5 0 0 0 48 4 L 48 20 A 6 6 0 0 1 42 26 L -42 26 A 6 6 0 0 1 -42 20 L -48 4 A 6 6 0 0 1 -48 -5 L -48 -20 A 6 6 0 0 1 -42 -26 Z" fill="#ffffff" stroke="#e2e8f0" strokeWidth="0.8" />
                <text x="-38" y="-6" fontSize="13.5" fontWeight="700" fill="#1e293b">A-017</text>
                <g transform="translate(30, -10)">
                  <circle cx="0" cy="0" r="8" fill="#eff6ff" />
                  <use href="#userIconSm" transform="scale(0.75)" />
                </g>
                <line x1="-40" y1="6" x2="40" y2="6" stroke="#e2e8f0" strokeWidth="1" strokeDasharray="2.5 2.5" />
                <text x="-38" y="18" fontSize="8" fontWeight="500" fill="#94a3b8">ECG</text>
                <text x="38" y="18" textAnchor="end" fontSize="8" fontWeight="600" fill="#475569">14 min</text>
              </g>

              {/* A-016 - upper right area */}
              <g transform="translate(96, -74)" filter="url(#cardShadowSm)">
                <path d="M -54 -32 L 54 -32 A 7 7 0 0 1 61 -25 L 61 -6 A 5.5 5.5 0 0 0 61 5 L 61 25 A 7 7 0 0 1 54 32 L -54 32 A 7 7 0 0 1 -61 25 L -61 5 A 7 7 0 0 1 -61 -6 L -61 -25 A 7 7 0 0 1 -54 -32 Z" fill="#ffffff" stroke="#e2e8f0" strokeWidth="0.8" />
                <text x="-48" y="-8" fontSize="16" fontWeight="700" fill="#1e293b">A-016</text>
                <g transform="translate(38, -12)">
                  <circle cx="0" cy="0" r="10" fill="#eff6ff" />
                  <use href="#userIconSm" transform="scale(0.9)" />
                </g>
                <line x1="-50" y1="7" x2="50" y2="7" stroke="#e2e8f0" strokeWidth="1" strokeDasharray="3 3" />
                <text x="-48" y="22" fontSize="9.5" fontWeight="500" fill="#64748b">X-Ray</text>
                <text x="48" y="22" textAnchor="end" fontSize="9.5" fontWeight="600" fill="#334155">9 min</text>
              </g>

              {/* A-015 - upper left area */}
              <g transform="translate(-108, -48)" filter="url(#cardShadowMd)">
                <path d="M -60 -35 L 60 -35 A 8 8 0 0 1 68 -27 L 68 -6 A 6 6 0 0 0 68 6 L 68 27 A 8 8 0 0 1 60 35 L -60 35 A 8 8 0 0 1 -68 27 L -68 6 A 6 6 0 0 1 -68 -6 L -68 -27 A 8 8 0 0 1 -60 -35 Z" fill="#ffffff" stroke="#e2e8f0" strokeWidth="0.8" />
                <text x="-53" y="-9" fontSize="18" fontWeight="700" fill="#1e293b">A-015</text>
                <g transform="translate(43, -13)">
                  <circle cx="0" cy="0" r="11" fill="#eff6ff" />
                  <use href="#userIconSm" />
                </g>
                <line x1="-56" y1="8" x2="56" y2="8" stroke="#e2e8f0" strokeWidth="1" strokeDasharray="3 3" />
                <text x="-53" y="24" fontSize="10" fontWeight="500" fill="#64748b">Next up</text>
                <text x="53" y="24" textAnchor="end" fontSize="10" fontWeight="600" fill="#334155">4 min</text>
              </g>

              {/* Active ticket card A-014 - center, prominently displayed */}
              <g transform="translate(22, 58)" filter="url(#activeTicketShadow)">
                <path d="M -86 -48 L 86 -48 A 11 11 0 0 1 97 -37 L 97 -8 A 8 8 0 0 0 97 8 L 97 37 A 11 11 0 0 1 86 48 L -86 48 A 11 11 0 0 1 -97 37 L -97 8 A 8 8 0 0 0 -97 -8 L -97 -37 A 11 11 0 0 1 -86 -48 Z" fill="url(#blueCardGrad)" />
                <path d="M -85 -47 L 85 -47 A 10 10 0 0 1 96 -36 L 96 -8 A 8 8 0 0 0 96 8 L 96 36 A 10 10 0 0 1 85 47 L -85 47 A 10 10 0 0 1 -96 36 L -96 8 A 8 8 0 0 0 -96 -8 L -96 -36 A 10 10 0 0 1 -85 -47 Z" fill="none" stroke="#60a5fa" strokeWidth="0.8" opacity="0.6" />
                <text x="-78" y="-11" fontSize="25" fontWeight="800" fill="#ffffff" letterSpacing="-0.5">A-014</text>
                <g transform="translate(64, -17)">
                  <circle cx="0" cy="0" r="15" fill="#ffffff" fillOpacity="0.18" />
                  <use href="#userIconLg" />
                </g>
                <line x1="-82" y1="12" x2="82" y2="12" stroke="#ffffff" strokeOpacity="0.28" strokeWidth="1.2" strokeDasharray="4 4" />
                <text x="-78" y="33" fontSize="12" fontWeight="500" fill="#dbeafe">Now serving</text>
                <text x="78" y="33" textAnchor="end" fontSize="12.5" fontWeight="700" fill="#ffffff">Room 3</text>
              </g>
            </g>
          </svg>
        </div>

        {/* Loading message */}
        <div className="flex flex-col items-center gap-2">
          <p className="text-xl md:text-2xl font-semibold text-[#1e293b]">{message}</p>
          <p className="text-base text-[#64748b]">Getting everything ready for you.</p>
        </div>

        {/* Bottom feature strip */}
        <div className="mt-6 flex flex-col md:flex-row w-full max-w-3xl gap-3 md:gap-6">
          <div className="flex flex-col items-center gap-2 bg-white rounded-xl shadow-sm p-4 flex-1">
            <svg className="w-5 h-5 text-[#2563eb]" viewBox="0 0 24 24">
              <circle cx="12" cy="12" r="10" fill="none" stroke="#2563eb" strokeWidth="2"/>
              <path d="M12 8 L12 16" stroke="#2563eb" strokeWidth="2" strokeLinecap="round"/>
              <path d="M8 12 L16 12" stroke="#2563eb" strokeWidth="2" strokeLinecap="round"/>
            </svg>
            <p className="text-sm font-medium text-[#1e293b]">Real-Time Queue Updates</p>
          </div>
          <div className="flex flex-col items-center gap-2 bg-white rounded-xl shadow-sm p-4 flex-1">
            <svg className="w-5 h-5 text-[#2563eb]" viewBox="0 0 24 24">
              <circle cx="12" cy="12" r="10" fill="none" stroke="#2563eb" strokeWidth="2"/>
              <path d="M8 12 L12 8 L16 12" stroke="#2563eb" strokeWidth="2" strokeLinecap="round"/>
            </svg>
            <p className="text-sm font-medium text-[#1e293b]">Smart Queue Management</p>
          </div>
          <div className="flex flex-col items-center gap-2 bg-white rounded-xl shadow-sm p-4 flex-1">
            <svg className="w-5 h-5 text-[#2563eb]" viewBox="0 0 24 24">
              <path d="M12 2 L12 22" stroke="#2563eb" strokeWidth="2" strokeLinecap="round"/>
              <path d="M2 12 L12 2 L20 12" stroke="#2563eb" strokeWidth="2" strokeLinecap="round"/>
              <path d="M2 12 L12 2 L20 12 Z" fill="none" stroke="#2563eb" strokeWidth="2"/>
            </svg>
            <p className="text-sm font-medium text-[#1e293b]">Less Waiting, More Living</p>
          </div>
        </div>

        {/* Mascot with responsive sizing and animation */}
        <div className="mt-6">
          <QSyncMascot size={size} animate={animate} className="w-16 h-16" />
        </div>
      </div>
    </div>
  );
}