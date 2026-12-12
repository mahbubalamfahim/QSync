'use client';

import { useEffect, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

export function NavigationProgress() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const routeKey = `${pathname}?${searchParams.toString()}`;

  const [navigatingFromKey, setNavigatingFromKey] = useState<string | null>(null);
  const isNavigating = navigatingFromKey !== null && navigatingFromKey === routeKey;

  useEffect(() => {
    if (!isNavigating) return;

    const safetyTimer = setTimeout(() => {
      setNavigatingFromKey(null);
    }, 15_000);

    return () => clearTimeout(safetyTimer);
  }, [isNavigating]);

  useEffect(() => {
    function handleDocumentClick(event: MouseEvent) {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const target = event.target;
      if (!(target instanceof Element)) return;

      const anchor = target.closest('a[href]');
      if (!(anchor instanceof HTMLAnchorElement)) return;
      if (anchor.target && anchor.target !== '_self') return;
      if (anchor.hasAttribute('download')) return;

      let nextUrl: URL;
      try {
        nextUrl = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }

      if (nextUrl.origin !== window.location.origin) return;

      const currentUrl = new URL(window.location.href);
      if (
        nextUrl.pathname === currentUrl.pathname &&
        nextUrl.search === currentUrl.search
      ) {
        return;
      }

      setNavigatingFromKey(`${currentUrl.pathname}?${new URLSearchParams(currentUrl.search).toString()}`);
    }

    document.addEventListener('click', handleDocumentClick);
    return () => document.removeEventListener('click', handleDocumentClick);
  }, []);

  if (!isNavigating) return null;

  return (
    <div
      role="progressbar"
      aria-label="Navigating to page"
      aria-valuetext="Loading"
      className="pointer-events-none fixed inset-x-0 top-0 z-50 h-1 overflow-hidden bg-[#EAF0FF]"
    >
      <div className="h-full w-2/5 animate-[qsyncNavSlide_1.1s_ease-in-out_infinite] rounded-r-full bg-[#1452DF]" />
      <style>{`
        @keyframes qsyncNavSlide {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(300%); }
        }
      `}</style>
    </div>
  );
}
