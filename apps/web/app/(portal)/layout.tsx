import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getLocale, t } from '@/lib/i18n';
import { getAccessToken } from '@/lib/session';
import { apiFetch } from '@/lib/api';
import { LocaleSwitcher } from '@/components/locale-switcher';
import { ClinicProLogoMark } from '@/components/logo';
import { logoutAction } from '@/app/actions/auth';

interface MeResponse {
  user: { id: string; fullName: string; email: string };
  tenant: { clinicId: string | null; roles: string[] } | null;
}

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const token = getAccessToken();
  if (!token) redirect('/login');

  let me: MeResponse;
  try {
    me = await apiFetch<MeResponse>('/auth/me', { scoped: false });
  } catch {
    redirect('/login');
  }

  const locale = getLocale();
  const ar = locale === 'ar';

  const navItems = [
    { href: '/portal', label: ar ? 'ملفي الطبي' : 'My Portal' },
    { href: '/portal/book', label: ar ? 'حجز موعد' : 'Book Appointment' },
    { href: '/portal/link', label: ar ? 'ربط ملف طبي' : 'Link Medical File' },
  ];

  return (
    <div className="min-h-screen bg-[#f6f8fc]">
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-6">
            <Link href="/portal" className="flex items-center gap-2.5">
              <ClinicProLogoMark size={36} />
              <div>
                <p className="text-sm font-extrabold tracking-tight text-ink-900">
                  <span>Clinic</span>
                  <span className="text-brand-600">Pro</span>
                </p>
                <p className="text-[11px] text-ink-500">{ar ? 'بوابة المريض' : 'Patient Portal'}</p>
              </div>
            </Link>

            <nav className="hidden items-center gap-1 sm:flex">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="rounded-xl px-3 py-2 text-sm font-medium text-ink-700 hover:bg-brand-50 hover:text-brand-700"
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <LocaleSwitcher current={locale} />
            <span className="hidden text-sm font-medium text-ink-700 md:inline">{me.user.fullName}</span>
            <form action={logoutAction}>
              <button type="submit" className="btn-ghost text-sm">
                {t(locale, 'common.logout')}
              </button>
            </form>
          </div>
        </div>
        <nav className="flex gap-1 overflow-x-auto border-t border-slate-100 px-4 py-2 sm:hidden">
          {navItems.map((item) => (
            <Link key={item.href} href={item.href} className="whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium text-ink-700 hover:bg-brand-50">
              {item.label}
            </Link>
          ))}
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">{children}</main>
    </div>
  );
}
