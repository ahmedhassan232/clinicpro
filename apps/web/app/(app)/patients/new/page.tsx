import Link from 'next/link';
import { getLocale, t } from '@/lib/i18n';
import { createPatientAction } from '@/app/actions/patients';
import { ActionForm } from '@/components/action-form';
import { Card, PageHeader } from '@/components/ui';

export default function NewPatientPage() {
  const locale = getLocale();
  const ar = locale === 'ar';
  return (
    <div className="space-y-5">
      <PageHeader
        breadcrumb={ar ? 'الرئيسية › المرضى › إضافة مريض جديد' : 'Home › Patients › Add Patient'}
        title={ar ? 'إضافة مريض جديد' : t(locale, 'patients.new')}
        subtitle={ar ? 'سيتم إنشاء رقم ملف طبي فريد تلقائيًا.' : 'A unique medical record number is generated automatically.'}
        actions={
          <Link href="/patients" className="btn-secondary btn-sm rounded-xl">
            {t(locale, 'common.back')}
          </Link>
        }
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <div className="card flex flex-col items-center p-6 text-center">
            <div className="flex h-24 w-24 items-center justify-center rounded-full bg-brand-50 text-brand-600 ring-4 ring-brand-50/60">
              <svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
            </div>
            <h2 className="mt-4 text-base font-bold text-ink-900">
              {ar ? 'ملف مريض جديد' : 'New Patient Profile'}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              {ar
                ? 'أدخل البيانات الأساسية بدقة لضمان سهولة الحجز والمتابعة وإصدار الفواتير.'
                : 'Enter accurate patient details for smooth scheduling, clinical care, and billing.'}
            </p>
            <div className="mt-5 w-full rounded-xl border border-slate-100 bg-slate-50/80 p-3 text-start text-xs text-slate-600">
              <p className="font-semibold text-ink-800">{ar ? 'ملاحظات سريعة:' : 'Quick tips:'}</p>
              <ul className="mt-1.5 space-y-1 list-disc ps-4">
                <li>{ar ? 'رقم الهاتف بصيغة مصرية (01xxxxxxxxx)' : 'Use valid phone format (01xxxxxxxxx)'}</li>
                <li>{ar ? 'توليد رقم الملف الطبي (MRN) تلقائيًا' : 'MRN is auto-generated upon save'}</li>
              </ul>
            </div>
          </div>
        </div>

        <div className="lg:col-span-8">
          <Card title={ar ? 'البيانات الشخصية' : 'Personal Information'}>
            <ActionForm
              action={createPatientAction}
              submitLabel={ar ? 'حفظ البيانات' : t(locale, 'common.create')}
              fields={[
                { name: 'fullName', label: ar ? 'الاسم الكامل' : t(locale, 'common.name'), required: true, placeholder: 'محمد أحمد علي' },
                { name: 'phone', label: t(locale, 'common.phone'), required: true, type: 'tel', dir: 'ltr', placeholder: '01xxxxxxxxx' },
                {
                  name: 'gender',
                  label: t(locale, 'patients.gender'),
                  type: 'select',
                  required: true,
                  options: [
                    { value: 'MALE', label: t(locale, 'patients.male') },
                    { value: 'FEMALE', label: t(locale, 'patients.female') },
                  ],
                },
                { name: 'dateOfBirth', label: t(locale, 'patients.birthDate'), type: 'date', dir: 'ltr' },
                { name: 'email', label: t(locale, 'common.email'), type: 'email', dir: 'ltr', placeholder: 'patient@email.com' },
                { name: 'nationalId', label: ar ? 'الرقم القومي' : 'National ID', dir: 'ltr', placeholder: '29901011234567' },
                { name: 'address', label: ar ? 'العنوان' : 'Address', colSpan: 2, placeholder: ar ? 'القاهرة - مصر' : 'Cairo, Egypt' },
                { name: 'notes', label: t(locale, 'common.notes'), type: 'textarea', colSpan: 2 },
              ]}
            />
          </Card>
        </div>
      </div>
    </div>
  );
}
