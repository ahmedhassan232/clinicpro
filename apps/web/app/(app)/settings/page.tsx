import Link from 'next/link';
import { getLocale, t } from '@/lib/i18n';
import { apiFetch, ApiError } from '@/lib/api';
import { getActiveClinicId } from '@/lib/session';
import { Card, ErrorNote, PageHeader } from '@/components/ui';
import { ClinicProLogoMark } from '@/components/logo';
import { ActionForm } from '@/components/action-form';
import { updateClinicAction } from '@/app/actions/directory';

interface ClinicDetail {
  id: string;
  name: string;
  nameAr: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  governorate: string | null;
  city: string | null;
  currency: string;
  timezone: string;
  locale: string;
}

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: { tab?: string };
}) {
  const locale = getLocale();
  const ar = locale === 'ar';
  const clinicId = getActiveClinicId();
  const activeTab = searchParams.tab ?? 'info';

  let clinic: ClinicDetail | null = null;
  let error: string | null = null;
  if (clinicId) {
    try {
      clinic = await apiFetch<ClinicDetail>(`/clinics/${clinicId}`);
    } catch (err) {
      error = err instanceof ApiError ? err.message : t(locale, 'common.error');
    }
  }

  const tabs = [
    { id: 'info', label: ar ? 'معلومات العيادة' : 'Clinic Info' },
    { id: 'general', label: ar ? 'إعدادات عامة' : 'General & Locale' },
    { id: 'billing', label: ar ? 'الطباعة والفواتير' : 'Billing & Tax' },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        breadcrumb={ar ? 'الرئيسية › الإدارة › إعدادات العيادة' : 'Home › Admin › Clinic Settings'}
        title={ar ? 'إعدادات العيادة' : t(locale, 'settings.title')}
        subtitle={ar ? 'تخصيص بيانات العيادة والإعدادات المحلية' : 'Customize clinic profile and localization'}
      />
      <ErrorNote message={error ?? undefined} />

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        {tabs.map((tab) => (
          <Link
            key={tab.id}
            href={tab.id === 'info' ? '/settings' : `/settings?tab=${tab.id}`}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
              activeTab === tab.id ? 'bg-brand-600 text-white shadow-sm' : 'bg-white text-slate-600 hover:bg-slate-100'
            }`}
          >
            {tab.label}
          </Link>
        ))}
      </div>

      {activeTab === 'info' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <div className="card flex flex-col items-center p-6 text-center">
              <div className="flex h-24 w-24 items-center justify-center rounded-full bg-sky-50 ring-4 ring-sky-100/80">
                <ClinicProLogoMark size={54} />
              </div>
              <h2 className="mt-4 text-base font-bold text-ink-900">{clinic?.name ?? 'ClinicPro'}</h2>
              <p className="mt-1 text-xs text-slate-500">{clinic?.address ?? (ar ? 'القاهرة - مصر' : 'Cairo, Egypt')}</p>
              <span className="mt-2 rounded-full bg-slate-100 px-3 py-1 text-[11px] text-slate-500">512×512</span>
            </div>
          </div>

          <div className="lg:col-span-8">
            <Card title={t(locale, 'settings.clinicInfo')}>
              {clinic ? (
                <ActionForm
                  action={updateClinicAction}
                  submitLabel={ar ? 'حفظ التغييرات' : t(locale, 'common.save')}
                  fields={[
                    { name: 'clinicId', label: '', type: 'hidden', defaultValue: clinic.id },
                    { name: 'name', label: t(locale, 'common.name'), defaultValue: clinic.name, required: true },
                    { name: 'phone', label: t(locale, 'common.phone'), defaultValue: clinic.phone ?? '', dir: 'ltr' },
                    { name: 'email', label: t(locale, 'common.email'), type: 'email', defaultValue: clinic.email ?? '', dir: 'ltr' },
                    { name: 'governorate', label: ar ? 'المحافظة' : 'Governorate', defaultValue: clinic.governorate ?? '' },
                    { name: 'city', label: ar ? 'المدينة' : 'City', defaultValue: clinic.city ?? '' },
                    { name: 'address', label: ar ? 'العنوان' : 'Address', defaultValue: clinic.address ?? '', colSpan: 2 },
                  ]}
                />
              ) : (
                <p className="text-sm text-ink-500">{t(locale, 'common.empty')}</p>
              )}
            </Card>
          </div>
        </div>
      ) : null}

      {activeTab === 'general' ? (
        <Card title={ar ? 'الإعدادات المحلية' : 'Localization'}>
          <ul className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
            <li className="flex justify-between rounded-xl bg-slate-50 px-4 py-3">
              <span className="text-slate-500">{ar ? 'العملة' : 'Currency'}</span>
              <span className="font-bold text-ink-900" dir="ltr">{clinic?.currency ?? 'EGP'}</span>
            </li>
            <li className="flex justify-between rounded-xl bg-slate-50 px-4 py-3">
              <span className="text-slate-500">{ar ? 'المنطقة الزمنية' : 'Timezone'}</span>
              <span className="font-bold text-ink-900" dir="ltr">{clinic?.timezone ?? 'Africa/Cairo'}</span>
            </li>
            <li className="flex justify-between rounded-xl bg-slate-50 px-4 py-3">
              <span className="text-slate-500">{ar ? 'لغة العيادة' : 'Clinic locale'}</span>
              <span className="font-bold text-ink-900" dir="ltr">{clinic?.locale ?? 'ar-EG'}</span>
            </li>
          </ul>
        </Card>
      ) : null}

      {activeTab === 'billing' ? (
        <Card title={ar ? 'إعدادات الطباعة والفواتير' : 'Billing & Print Rules'}>
          <p className="text-sm leading-relaxed text-slate-600">
            {ar
              ? 'تُدار قواعد الضرائب والفوترة من إعدادات العيادة وتُراجع مع المستشار القانوني قبل الإطلاق التجاري.'
              : 'Tax and billing rules are configured per clinic and must be reviewed with legal counsel before commercial launch.'}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/subscription" className="btn-secondary btn-sm rounded-xl">
              {t(locale, 'nav.subscription')}
            </Link>
            <Link href="/account" className="btn-secondary btn-sm rounded-xl">
              {ar ? 'إعدادات الحساب' : 'Account Settings'}
            </Link>
          </div>
        </Card>
      ) : null}
    </div>
  );
}
