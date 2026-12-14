'use client';

export interface QSyncMascotProps {
  size?: 'sm' | 'md' | 'lg';
  animate?: boolean;
}

export function QSyncMascot({
  size = 'md',
  animate = true,
  className = '',
}: QSyncLoadingProps) {
  return (
    <div className={`w-${size === 'sm' ? 12 : size === 'md' ? 20 : 24} h-16 w-16 mx-auto flex items-center justify-center`}>
      <svg className="w-full h-full" viewBox="0 0 100 67" xmlns="http://www.w3.org/2000/svg">
        <circle cx="50" cy="34" r="24" fill="none" stroke="#1e3a8a" strokeWidth="2" />
        <circle cx="50" cy="34" r="18" fill="none" stroke="#b8ccf8" strokeWidth="5" strokeDasharray="1.8 16.7" />
        <circle cx="0" cy="0" r="172" fill="none" stroke="#e4ecfd" strokeWidth="1" />

        <ellipse cx="0" cy="148" rx="64" ry="12" fill="#dbe6fd" opacity="0.55" />
        <ellipse cx="0" cy="148" rx="44" ry="7" fill="none" stroke="#c3d5fa" strokeWidth="1" />

        <g transform="translate(203.0, 94.7)">
          <circle cx="0" cy="0" r="11" fill="#3b82f6" opacity="0.22" filter="url(#glowDot)" />
          <circle cx="0" cy="0" r="5.5" fill="#2563eb" stroke="#ffffff" strokeWidth="2" />
        </g>

        <g transform="translate(-14, -142)" filter="url(#cardShadowSm)">
          <path d="M -42 -26 L 42 -26 A 6 6 0 0 1 48 -20 L 48 -5 A 4.5 4.5 0 0 0 48 4 L 48 20 A 6 6 0 0 1 42 26 L -42 26 A 6 6 0 0 1 -42 20 L -48 4 A 6 6 0 0 1 -48 -5 L -48 -20 A 6 6 0 0 1 -42 -26 Z" fill="#ffffff" stroke="#e2e8f0" stroke-width="0.8" />
          <text x="-38" y="-6" font-size="13.5" font-weight="700" fill="#1e293b">A-017</text>
          <g transform="translate(30, -10)">
            <circle cx="0" cy="0" r="8" fill="#eff6ff" />
            <use href="#userIconSm" transform="scale(0.75)" />
          </g>
          <line x1="-40" y1="6" x2="40" y2="6" stroke="#e2e8f0" stroke-width="1" stroke-dasharray="2.5 2.5" />
          <text x="-38" y="18" font-size="8" font-weight="500" fill="#94a3b8">ECG</text>
          <text x="38" y="18" text-anchor="end" font-size="8" font-weight="600" fill="#475569">14 min</text>
        </g>

        <g transform="translate(96, -74)" filter="url(#cardShadowSm)">
          <path d="M -54 -32 L 54 -32 A 7 7 0 0 1 61 -25 L 61 -6 A 5.5 5.5 0 0 0 61 5 L 61 25 A 7 7 0 0 1 54 32 L -54 32 A 7 7 0 0 1 -61 25 L -61 5 A 7 7 0 0 1 -61 -6 L -61 -25 A 7 7 0 0 1 -54 -32 Z" fill="#ffffff" stroke="#e2e8f0" stroke-width="0.8" />
          <text x="-48" y="-8" font-size="16" font-weight="700" fill="#1e293b">A-016</text>
          <g transform="translate(38, -12)">
            <circle cx="0" cy="0" r="10" fill="#eff6ff" />
            <use href="#userIconSm" transform="scale(0.9)" />
          </g>
          <line x1="-50" y1="7" x2="50" y2="7" stroke="#e2e8f0" stroke-width="1" stroke-dasharray="3 3" />
          <text x="-48" y="22" font-size="9.5" font-weight="500" fill="#64748b">X-Ray</text>
          <text x="48" y="22" text-anchor="end" font-size="9.5" font-weight="600" fill="#334155">9 min</text>
            </g>

            {/* Ticket cards - A-015 - upper left area */}
            <g transform="translate(-108, -48)" filter="url(#cardShadowMd)">
              <path d="M -60 -35 L 60 -35 A 8 8 0 0 1 68 -27 L 68 -6 A 6 6 0 0 0 68 6 L 68 27 A 8 8 0 0 1 60 35 L -60 35 A 8 8 0 0 1 -68 27 L -68 6 A 6 6 0 0 1 -68 -6 L -60 -35 A 7 7 0 0 1 -60 -35 Z" fill="#ffffff" stroke="#e2e8f0" stroke-width="0.8" />
              <text x="-53" y="-9" font-size="18" font-weight="700" fill="#1e293b">A-015</text>
              <g transform="translate(43, -13)">
                <circle cx="0" cy="0" r="11" fill="#eff6ff" />
                <use href="#userIconSm" />
              </g>
              <line x1="-56" y1="8" x2="56" y2="8" stroke="#e2e8f0" stroke-width="1" stroke-dasharray="3 3" />
              <text x="-53" y="24" font-size="10" font-weight="500" fill="#64748b">Next up</text>
              <text x="53" y="24" text-anchor="end" font-size="10" font-weight="600" fill="#334155">4 min</text>
            </g>

            {/* Active ticket card A-014 - center, prominently displayed */}
            <g transform="translate(22, 58)" filter="url(#activeTicketShadow)">
              <path d="M -86 -48 L 86 -48 A 11 11 0 0 1 97 -37 L 97 -8 A 8 8 0 0 0 97 8 L 97 37 A 10 10 0 0 1 86 48 L -86 48 A 11 11 0 0 1 -97 37 L -97 8 A 8 8 0 0 0 -97 -8 L -97 -37 A 11 11 0 0 1 -86 -48 Z" fill="url(#blueCardGrad)" />
              <text x="-78" y="-11" font-size="25" font-weight="800" fill="#ffffff" letter-spacing="-0.5">A-014</text>
              <g transform="translate(64, -17)">
                <circle cx="0" cy="0" r="15" fill="#ffffff" fill-opacity="0.18" />
                <use href="#userIconLg" />
              </g>
              <line x1="-82" y1="12" x2="82" y2="12" stroke="#ffffff" stroke-opacity="0.28" stroke-width="1.2" stroke-dasharray="4 4" />
              <text x="-78" y="33" font-size="12" font-weight="500" fill="#dbeafe">Now serving</text>
              <text x="78" y="33" text-anchor="end" font-size="12.5" font-weight="700" fill="#ffffff">Room 3</text>
            </g>
          </g>
        </svg>

        {/* Loading message */}
        <div className="flex flex-col items-center gap-2">
          <p className="text-xl font-semibold text-[#1e293b]">{message}</p>
          <p className="text-base text-[#64748b]">Getting everything ready for you.</p>
        </div>

        {/* Bottom feature strip */}
        <div className="mt-6 flex flex-col md:flex-row w-full max-w-3xl gap-3 md:gap-6">
          <div className="flex flex-col items-center gap-2 bg-white rounded-xl shadow-sm p-4 flex-1">
            <svg className="w-5 h-5 text-[#2563eb]" viewBox="0 0 24 24">
              <circle cx="12" cy="12" r="10" fill="none" stroke="#2563eb" strokeWidth="2" />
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
        </div>
      </div>
    </div>
  );
}

export default QSyncLoading;