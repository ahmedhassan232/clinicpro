import Link from 'next/link';
import { getLocale, t } from '@/lib/i18n';
import { apiFetch, ApiError } from '@/lib/api';
import { getInitials, roleLabel } from '@/lib/format';
import { Card, ErrorNote, PageHeader } from '@/components/ui';
import { LocaleSwitcher } from '@/components/locale-switcher';

interface MeResponse {
  user: { id: string; fullName: string; email: string; phone?: string | null };
  tenant: {
    clinicId: string | null;
    clinicName: string | null;
    roles: string[];
  } | null;
}

export default async function AccountPage({
  searchParams,
}: {
  searchParams: { tab?: string };
}) {
  const locale = getLocale();
  const ar = locale === 'ar';
  const activeTab = searchParams.tab ?? 'profile';

  let me: MeResponse | null = null;
  let error: string | null = null;
  try {
    me = await apiFetch<MeResponse>('/auth/me');
  } catch (err) {
    error = err instanceof ApiError ? err.message : t(locale, 'common.error');
  }

  const tabs = [
    { id: 'profile', label: ar ? 'الملف الشخصي' : 'Profile' },
    { id: 'language', label: ar ? 'تفضيلات اللغة' : 'Language' },
    { id: 'security', label: ar ? 'الخصوصية والأمان' : 'Privacy & Security' },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        breadcrumb={ar ? 'الرئيسية › إعدادات الحساب' : 'Home › Account Settings'}
        title={ar ? 'إعدادات الحساب' : 'Account Settings'}
        subtitle={ar ? 'إدارة حسابك الشخصي وتفضيلات اللغة والأمان' : 'Manage your personal account, language, and security preferences'}
      />
      <ErrorNote message={error ?? undefined} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <div className="card p-4">
            <div className="mb-4 flex items-center gap-3 border-b border-slate-100 pb-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-600 to-sky-500 text-sm font-bold text-white shadow-sm">
                {getInitials(me?.user.fullName ?? 'CP')}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-ink-900">{me?.user.fullName ?? '-'}</p>
                <p className="truncate text-xs text-slate-500">{me?.user.email ?? '-'}</p>
              </div>
            </div>
            <ul className="space-y-1">
              {tabs.map((tab) => (
                <li key={tab.id}>
                  <Link
                    href={tab.id === 'profile' ? '/account' : `/account?tab=${tab.id}`}
                    className={`block rounded-xl px-3.5 py-2 text-sm font-semibold transition ${
                      activeTab === tab.id ? 'bg-brand-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {tab.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="lg:col-span-8">
          {activeTab === 'profile' ? (
            <Card title={ar ? 'بيانات الحساب' : 'Account Details'}>
              <dl className="space-y-3 text-sm">
                <div className="flex justify-between rounded-xl bg-slate-50 px-4 py-3">
                  <dt className="text-slate-500">{t(locale, 'common.name')}</dt>
                  <dd className="font-semibold text-ink-900">{me?.user.fullName ?? '-'}</dd>
                </div>
                <div className="flex justify-between rounded-xl bg-slate-50 px-4 py-3">
                  <dt className="text-slate-500">{t(locale, 'common.email')}</dt>
                  <dd dir="ltr" className="font-semibold text-ink-900">{me?.user.email ?? '-'}</dd>
                </div>
                <div className="flex justify-between rounded-xl bg-slate-50 px-4 py-3">
                  <dt className="text-slate-500">{ar ? 'العيادة النشطة' : 'Active Clinic'}</dt>
                  <dd className="font-semibold text-ink-900">{me?.tenant?.clinicName ?? '-'}</dd>
                </div>
                <div className="flex justify-between rounded-xl bg-slate-50 px-4 py-3">
                  <dt className="text-slate-500">{ar ? 'الأدوار' : 'Roles'}</dt>
                  <dd className="font-semibold text-ink-900">
                    {(me?.tenant?.roles ?? []).map((r) => roleLabel(r, locale)).join('، ') || '-'}
                  </dd>
                </div>
              </dl>
            </Card>
          ) : null}

          {activeTab === 'language' ? (
            <Card title={ar ? 'تفضيلات اللغة والاتجاه' : 'Language & Direction Preferences'}>
              <p className="mb-4 text-sm text-slate-600">
                {ar
                  ? 'يمكنك التبديل بين اللغة العربية (RTL) والإنجليزية (LTR) في أي وقت.'
                  : 'Switch between Arabic (RTL) and English (LTR) at any time.'}
              </p>
              <LocaleSwitcher current={locale} />
            </Card>
          ) : null}

          {activeTab === 'security' ? (
            <Card title={ar ? 'الخصوصية والأمان' : 'Privacy & Security'}>
              <p className="text-sm leading-relaxed text-slate-600">
                {ar
                  ? 'يتم حماية جلساتك برموز وصول مشفرة، وتُسجل جميع العمليات الحساسة داخل سجل العمليات الخاص بالعيادة.'
                  : 'Your sessions are protected by signed tokens, and all sensitive clinical/financial actions are logged in the clinic audit trail.'}
              </p>
              <div className="mt-4">
                <Link href="/audit" className="btn-secondary btn-sm rounded-xl">
                  {t(locale, 'nav.audit')}
                </Link>
              </div>
            </Card>
          ) : null}
        </div>
      </div>
    </div>
  );
}
