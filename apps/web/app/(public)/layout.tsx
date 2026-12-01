import Link from 'next/link';
import { getLocale, t } from '@/lib/i18n';
import { LocaleSwitcher } from '@/components/locale-switcher';

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  const locale = getLocale();
  const nav = [
    { href: '/features', label: t(locale, 'landing.features') },
    { href: '/pricing', label: t(locale, 'landing.pricing') },
    { href: '/about', label: locale === 'ar' ? 'من نحن' : 'About' },
    { href: '/contact', label: locale === 'ar' ? 'تواصل معنا' : 'Contact' },
  ];
  return (
    <div className="min-h-screen bg-white">
      <header className="sticky top-0 z-20 border-b border-slate-100 bg-white/90 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-6 py-4">
          <Link href="/" className="flex items-center gap-2 text-lg font-bold text-brand-700">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600 text-white">C</span>
            {t(locale, 'appName')}
          </Link>
          <nav className="hidden items-center gap-6 text-sm font-medium text-ink-700 md:flex">
            {nav.map((item) => (
              <Link key={item.href} href={item.href} className="hover:text-brand-700">
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <LocaleSwitcher current={locale} />
            <Link href="/login" className="btn-secondary btn-sm">
              {t(locale, 'auth.login')}
            </Link>
            <Link href="/register" className="btn-primary btn-sm">
              {t(locale, 'landing.cta')}
            </Link>
          </div>
        </div>
      </header>
      <main>{children}</main>
      <footer className="border-t border-slate-100 bg-slate-50">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-6 py-8 text-sm text-ink-500 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} ClinicPro — {locale === 'ar' ? 'القاهرة، مصر' : 'Cairo, Egypt'}</p>
          <div className="flex gap-4">
            <Link href="/privacy" className="hover:text-brand-700">
              {locale === 'ar' ? 'سياسة الخصوصية' : 'Privacy Policy'}
            </Link>
            <Link href="/terms" className="hover:text-brand-700">
              {locale === 'ar' ? 'شروط الخدمة' : 'Terms of Service'}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
