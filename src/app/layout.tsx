import type { Metadata } from 'next';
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
        {children}
      </body>
    </html>
  );
}
