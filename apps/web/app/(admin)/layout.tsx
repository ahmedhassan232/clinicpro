import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getLocale, t } from '@/lib/i18n';
import { getAccessToken } from '@/lib/session';
import { apiFetch } from '@/lib/api';
import { LocaleSwitcher } from '@/components/locale-switcher';
import { logoutAction } from '@/app/actions/auth';

interface MeResponse {
  user: { id: string; fullName: string; email: string };
  tenant: {
    permissions: string[];
    roles: string[];
    isPlatformAdmin?: boolean;
    clinicId: string | null;
  } | null;
}

const PLATFORM_ADMIN_PERMISSION = 'platform:admin';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const token = getAccessToken();
  if (!token) redirect('/login');

  let me: MeResponse;
  try {
    me = await apiFetch<MeResponse>('/auth/me');
  } catch {
    redirect('/login');
  }

  const permissions = new Set(me.tenant?.permissions ?? []);
  // Server-side gate: the platform console is only rendered for platform admins.
  // The API enforces the same permission on every request, so this is UX only.
  if (!permissions.has(PLATFORM_ADMIN_PERMISSION)) redirect('/dashboard');

  const locale = getLocale();
  const items = [
    { href: '/admin', label: locale === 'ar' ? 'نظرة عامة' : 'Overview' },
    { href: '/admin/clinics', label: locale === 'ar' ? 'العيادات' : 'Clinics' },
    { href: '/admin/subscriptions', label: locale === 'ar' ? 'الاشتراكات' : 'Subscriptions' },
    { href: '/admin/plans', label: locale === 'ar' ? 'الباقات والأسعار' : 'Plans & pricing' },
    { href: '/admin/addons', label: locale === 'ar' ? 'الإضافات المدفوعة' : 'Add-ons' },
    { href: '/admin/payments', label: locale === 'ar' ? 'مدفوعات المنصة' : 'Platform payments' },
    { href: '/admin/support', label: locale === 'ar' ? 'الدعم الفني' : 'Support tickets' },
  ];

  return (
    <div className="min-h-screen lg:flex">
      <aside className="hidden w-64 shrink-0 border-e border-slate-200 bg-white lg:flex lg:flex-col">
        <div className="flex items-center gap-2 px-5 py-5">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-ink-900 font-bold text-white">P</span>
          <div>
            <p className="text-sm font-bold text-ink-900">{t(locale, 'appName')}</p>
            <p className="text-xs text-ink-500">{locale === 'ar' ? 'لوحة إدارة المنصة' : 'Platform console'}</p>
          </div>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 pb-6">
          {items.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="block rounded-lg px-3 py-2 text-sm font-medium text-ink-700 hover:bg-brand-50 hover:text-brand-700"
            >
              {item.label}
            </Link>
          ))}
          <Link
            href="/dashboard"
            className="mt-4 block rounded-lg px-3 py-2 text-sm font-medium text-ink-500 hover:bg-slate-50"
          >
            {locale === 'ar' ? '→ عودة إلى التطبيق' : '→ Back to app'}
          </Link>
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2 lg:hidden">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-ink-900 text-sm font-bold text-white">
              P
            </span>
            <span className="text-sm font-bold text-ink-900">{locale === 'ar' ? 'لوحة المنصة' : 'Platform'}</span>
          </div>
          <div className="ms-auto flex items-center gap-3">
            <LocaleSwitcher current={locale} />
            <span className="hidden text-sm text-ink-600 sm:inline">{me.user.fullName}</span>
            <form action={logoutAction}>
              <button type="submit" className="btn-ghost text-sm">
                {t(locale, 'common.logout')}
              </button>
            </form>
          </div>
        </header>
        <nav className="flex gap-1 overflow-x-auto border-b border-slate-200 bg-white px-2 py-2 lg:hidden">
          {items.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium text-ink-700 hover:bg-brand-50"
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <main className="min-w-0 flex-1 bg-slate-50 px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
