import Link from 'next/link';
import { getLocale, t } from '@/lib/i18n';
import { LocaleSwitcher } from '@/components/locale-switcher';
import { ClinicProLogo, ClinicProLogoMark } from '@/components/logo';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const locale = getLocale();
  const ar = locale === 'ar';

  return (
    <div className="min-h-screen bg-[#f0f5fb] flex flex-col">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-4">
        <Link href="/">
          <ClinicProLogo size={36} />
        </Link>
        <LocaleSwitcher current={locale} />
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 items-center justify-center px-4 pb-12 pt-2">
        <div className="grid w-full overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-xl lg:grid-cols-12">
          <div className="hidden flex-col justify-between bg-gradient-to-br from-brand-700 via-brand-600 to-sky-500 p-10 text-white lg:col-span-5 lg:flex">
            <div>
              <div className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-white/95 shadow-lg">
                <ClinicProLogoMark size={42} />
              </div>
              <h2 className="mt-6 text-3xl font-bold tracking-tight">{t(locale, 'appName')}</h2>
              <p className="mt-2 text-sm text-white/85">
                {ar ? 'إدارة عيادتك بكل سهولة واحترافية' : 'Manage your clinic with ease and precision'}
              </p>
            </div>

            <ul className="space-y-4 text-sm text-white/95">
              <li className="flex items-center gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/15">✓</span>
                <span>{ar ? 'إدارة شاملة للمرضى والمواعيد' : 'Complete patient & appointment management'}</span>
              </li>
              <li className="flex items-center gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/15">✓</span>
                <span>{ar ? 'تقارير دقيقة ومفصلة لحظياً' : 'Accurate real-time financial & clinical reports'}</span>
              </li>
              <li className="flex items-center gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/15">✓</span>
                <span>{ar ? 'أمان عالي وعزل تام لبيانات كل عيادة' : 'High security with strict multi-tenant isolation'}</span>
              </li>
            </ul>

            <p className="text-xs text-white/70">ClinicPro SaaS • Egypt</p>
          </div>

          <div className="p-7 sm:p-10 lg:col-span-7">{children}</div>
        </div>
      </main>
    </div>
  );
}
