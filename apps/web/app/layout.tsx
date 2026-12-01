import type { Metadata, Viewport } from 'next';
import './globals.css';
import { dir, getLocale } from '@/lib/i18n';

export const metadata: Metadata = {
  title: 'ClinicPro — نظام إدارة العيادات',
  description: 'نظام متكامل لإدارة العيادات والمراكز الطبية في مصر: مواعيد، ملفات طبية، فواتير وتقارير.',
  applicationName: 'ClinicPro',
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#1d66f0',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = getLocale();
  return (
    <html lang={locale} dir={dir(locale)}>
      <body>{children}</body>
    </html>
  );
}
