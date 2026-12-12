import type { Metadata } from 'next';
import { Suspense } from 'react';
import { NavigationProgress } from '@/components/shared/NavigationProgress';
import { QSyncLoading } from '@/components/shared/QSyncLoading';
import './globals.css';

export const metadata: Metadata = {
  title: 'QSync — Know the Wait Before You Go',
  description:
    'Live walk-in queue visibility and transparent waiting estimates for diagnostic centres.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <Suspense fallback={null}>
          <NavigationProgress />
        </Suspense>
        <Suspense fallback={<QSyncLoading message="Loading QSync..." />}>
          {children}
        </Suspense>
      </body>
    </html>
  );
}
