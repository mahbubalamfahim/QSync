'use client';

import { useEffect, useState } from 'react';

export interface QSyncMascotProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  animate?: boolean;
}

export function QSyncMascot({
  size = 'md',
  className = '',
  animate = true,
}: QSyncMascotProps) {
  const [blink, setBlink] = useState(false);

  // Blink eyes every 4 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      setBlink(true);
      setTimeout(() => setBlink(false), 150);
    }, 4000);
    return () => clearInterval(timer);
  }, []);

  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  return (
    <div
      className={`flex items-center justify-center ${className}`}
      style={{
        ...(size === 'sm' ? { width: 48, height: 48 } : size === 'md' ? { width: 64, height: 64 } : { width: 96, height: 96 }),
      }}
    >
      <svg
        width={size === 'sm' ? 48 : size === 'md' ? 64 : 96}
        height={size === 'sm' ? 48 : size === 'md' ? 64 : 96}
        viewBox="0 0 200 200"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Background glow */}
        <circle cx="100" cy="100" r="85" fill="#1452DF" opacity={animate && !prefersReducedMotion ? 0.15 : 0.1}>
          {animate && !prefersReducedMotion && (
            <animate
              attributeName="opacity"
              values="0.08;0.2;0.08"
              dur="3s"
              repeatCount="indefinite"
            />
          )}
        </circle>

        {/* Q token body - rounded pill shape */}
        <path
          d="M30 100 C30 60 170 60 170 100 C170 140 30 140 30 100 Z"
          fill="#ffffff"
          stroke="#1452DF"
          strokeWidth="8"
        />

        {/* Q tail - curves down from right side */}
        <path
          d="M170 100 Q185 100 185 115 Q185 130 170 130"
          fill="none"
          stroke="#1452DF"
          strokeWidth="8"
          strokeLinecap="round"
        />

        {/* Q inner dot */}
        <circle cx="170" cy="130" r="8" fill="#1452DF" />

        {/* Eyes */}
        <g transform="translate(0, -10)">
          <circle cx="75" cy="85" r="9" fill="#334155" />
          <circle cx="125" cy="85" r="9" fill="#334155" />
          {/* Eye blinks - white covers eyes when blinking */}
          <rect cx="75" cy="85" rx="4.5" ry="1" width="18" height="2" fill="#334155" opacity={blink ? 1 : 0} />
          <rect cx="125" cy="85" rx="4.5" ry="1" width="18" height="2" fill="#334155" opacity={blink ? 1 : 0} />
        </g>

        {/* Smile */}
        <path
          d="M85 115 Q100 125 115 115"
          fill="none"
          stroke="#334155"
          strokeWidth="3"
          strokeLinecap="round"
        />

        {/* Cheeks */}
        <circle cx="70" cy="95" r="6" fill="#FBCFE8" opacity={animate && !prefersReducedMotion ? 0.6 : 0.3} />
        <circle cx="130" cy="95" r="6" fill="#FBCFE8" opacity={animate && !prefersReducedMotion ? 0.6 : 0.3} />
      </svg>

      {/* Floating animation */}
      {animate && !prefersReducedMotion && (
        <style>
          {`
            @keyframes qsyncFloat {
              0% { transform: translateY(0); }
              50% { transform: translateY(-8px); }
              100% { transform: translateY(0); }
            }
            .qsync-mascot-float { animation: qsyncFloat 3s ease-in-out infinite; }
          `}
        </style>
      )}
    </div>
  );
}
