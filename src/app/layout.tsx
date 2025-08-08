import { Metadata } from 'next';
import * as React from 'react';

import '@/styles/globals.css';

export const metadata: Metadata = {
  title: 'Flight Extraction System',
  description: 'AI-powered flight information extraction from emails',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang='en'>
      <body>{children}</body>
    </html>
  );
}
