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
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updatePreference = () => setPrefersReducedMotion(media.matches);
    updatePreference();
    media.addEventListener('change', updatePreference);
    return () => media.removeEventListener('change', updatePreference);
  }, []);

  useEffect(() => {
    if (!animate || prefersReducedMotion) return;

    let resetTimer: ReturnType<typeof setTimeout> | null = null;
    const interval = setInterval(() => {
      setBlink(true);
      resetTimer = setTimeout(() => setBlink(false), 150);
    }, 4000);

    return () => {
      clearInterval(interval);
      if (resetTimer) clearTimeout(resetTimer);
    };
  }, [animate, prefersReducedMotion]);

  const pixelSize = size === 'sm' ? 48 : size === 'md' ? 64 : 96;
  const shouldAnimate = animate && !prefersReducedMotion;

  return (
    <div
      className={`flex items-center justify-center ${shouldAnimate ? 'qsync-mascot-float' : ''} ${className}`}
      style={{ width: pixelSize, height: pixelSize }}
    >
      <svg
        width={pixelSize}
        height={pixelSize}
        viewBox="0 0 200 200"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        {/* Background glow */}
        <circle cx="100" cy="100" r="85" fill="#1452DF" opacity={shouldAnimate ? 0.15 : 0.1}>
          {shouldAnimate ? (
            <animate
              attributeName="opacity"
              values="0.08;0.2;0.08"
              dur="3s"
              repeatCount="indefinite"
            />
          ) : null}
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
          <circle cx="75" cy="85" r="9" fill="#334155" opacity={blink ? 0 : 1} />
          <circle cx="125" cy="85" r="9" fill="#334155" opacity={blink ? 0 : 1} />
          <rect x="66" y="84" rx="1" ry="1" width="18" height="2" fill="#334155" opacity={blink ? 1 : 0} />
          <rect x="116" y="84" rx="1" ry="1" width="18" height="2" fill="#334155" opacity={blink ? 1 : 0} />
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
        <circle cx="70" cy="95" r="6" fill="#FBCFE8" opacity={shouldAnimate ? 0.6 : 0.3} />
        <circle cx="130" cy="95" r="6" fill="#FBCFE8" opacity={shouldAnimate ? 0.6 : 0.3} />
      </svg>

      {shouldAnimate ? (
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
      ) : null}
    </div>
  );
}
