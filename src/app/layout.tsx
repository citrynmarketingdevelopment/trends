import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { getLocale } from 'next-intl/server';
import '../styles/globals.css';
import './queue.css';

export const metadata: Metadata = { title: 'Trends Collision Center', robots: { index: false, follow: false } };

export default async function Layout({ children }: { children: ReactNode }) {
  return <html lang={await getLocale()}><body className="trends-ui">{children}</body></html>;
}
