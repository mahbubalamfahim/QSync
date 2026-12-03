import Link from 'next/link';

interface QSyncLogoProps {
  inverted?: boolean;
  subtitle?: string;
}

export function QSyncLogo({ inverted = false, subtitle }: QSyncLogoProps) {
  return (
    <Link href="/" className="inline-flex items-center gap-2.5 focus:outline-none">
      <span
        className={`flex h-9 w-9 items-center justify-center rounded-xl font-bold shadow-sm ${
          inverted
            ? 'bg-white text-[#1452DF]'
            : 'bg-[#1452DF] text-white'
        }`}
        aria-hidden="true"
      >
        Q
      </span>
      <span className="flex flex-col">
        <span
          className={`text-lg font-bold tracking-tight leading-none ${
            inverted ? 'text-white' : 'text-slate-900'
          }`}
        >
          QSync
        </span>
        {subtitle ? (
          <span
            className={`mt-0.5 text-xs ${
              inverted ? 'text-blue-100' : 'text-slate-500'
            }`}
          >
            {subtitle}
          </span>
        ) : null}
      </span>
    </Link>
  );
}
