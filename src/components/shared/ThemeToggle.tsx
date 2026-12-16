'use client';

import { Monitor, Moon, Sun } from 'lucide-react';
import { useTheme } from './ThemeProvider';

const THEME_LABELS: Record<'light' | 'dark' | 'system', string> = {
  light: 'Light',
  dark: 'Dark',
  system: 'System',
};

const THEME_ICONS: Record<'light' | 'dark' | 'system', React.ReactNode> = {
  light: <Sun className="w-5 h-5" aria-hidden="true" />,
  dark: <Moon className="w-5 h-5" aria-hidden="true" />,
  system: <Monitor className="w-5 h-5" aria-hidden="true" />,
};

export function ThemeToggle() {
  const { theme, resolvedTheme, setTheme } = useTheme();

  const nextTheme: Record<'light' | 'dark' | 'system', 'light' | 'dark' | 'system'> = {
    light: 'dark',
    dark: 'system',
    system: 'light',
  };

  const isDark = resolvedTheme === 'dark';

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label={`Switch theme (currently ${THEME_LABELS[theme]})`}
      onClick={() => setTheme(nextTheme[theme])}
      className="inline-flex items-center justify-center gap-2 rounded-xl border border-border-subtle bg-surface px-3 py-2 text-sm font-medium text-foreground shadow-sm hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1452DF]"
    >
      {THEME_ICONS[theme]}
      <span>{THEME_LABELS[theme]}</span>
      <span className="text-[10px] font-semibold text-muted uppercase tracking-wider">
        {isDark ? 'dark' : 'light'}
      </span>
    </button>
  );
}
