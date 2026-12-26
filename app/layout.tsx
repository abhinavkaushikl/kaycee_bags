import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { Inter_Tight } from 'next/font/google';

import { MotionProvider } from '@/components/providers/MotionProvider';
import './globals.css';

/**
 * Inter Tight, per the brief. It is the family that gets closest to the
 * reference's heavy grotesk at -0.05em without a licence — if Neue Montreal or
 * Helvetica Now Display get licensed, swap the loader here and nothing else
 * changes, because every weight is referenced through --font-display.
 */
const display = Inter_Tight({
  variable: '--font-display',
  subsets: ['latin'],
  weight: ['400', '500', '800', '900'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'KAYCEI — Puffer bags with weight',
  description:
    'Inflatable puffer bags and a kids line that fall, swing and settle. Scroll through the KAYCEI line-up.',
  openGraph: {
    title: 'KAYCEI',
    description: 'Inflatable puffer bags and a kids line that fall, swing and settle.',
    type: 'website',
  },
};

export const viewport: Viewport = {
  themeColor: '#0E0B1F',
  // The canvas is full-bleed colour; let it run under the notch.
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} antialiased`}>
      <body>
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  );
}
