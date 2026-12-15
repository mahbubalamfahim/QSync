import type { Metadata } from 'next';
import { Suspense } from 'react';
import { NavigationProgress } from '@/components/shared/NavigationProgress';
import { QSyncLoading } from '@/components/shared/QSyncLoading';
import { ThemeProvider } from '@/components/shared/ThemeProvider';
import './globals.css';

export const metadata: Metadata = {
  title: 'QSync — Know the Wait Before You Go',
  description:
    'Live walk-in queue visibility and transparent waiting estimates for diagnostic centres.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <head>
        {/* Sets data-theme before first paint so the saved/system theme applies
            without a flash of the wrong theme. Runs in the browser only. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              '(function(){try{var t=localStorage.getItem("qsync-theme");var m=window.matchMedia("(prefers-color-scheme: dark)").matches;var r=(t==="system"||!t)?(m?"dark":"light"):t;document.documentElement.dataset.theme=r;}catch(e){}})()',
          }}
        />
      </head>
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <ThemeProvider>
          <Suspense fallback={null}>
            <NavigationProgress />
          </Suspense>
          <Suspense fallback={<QSyncLoading message="Loading QSync..." />}>
            {children}
          </Suspense>
        </ThemeProvider>
      </body>
    </html>
  );
}
