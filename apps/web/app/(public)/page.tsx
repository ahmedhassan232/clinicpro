import Link from 'next/link';
import { getLocale, t } from '@/lib/i18n';
import { apiFetch } from '@/lib/api';
import { formatMoney } from '@/lib/format';

interface PlanRow {
  id: string;
  name: string;
  nameAr: string | null;
  description: string | null;
  monthlyPrice: string;
  annualPrice: string;
  maxUsers: number;
  maxBranches: number;
  maxDoctors: number;
}

export default async function LandingPage() {
  const locale = getLocale();
  const ar = locale === 'ar';

  // Prices come from the Super Admin–managed plans table, never hardcoded.
  const plans = await apiFetch<PlanRow[]>('/plans', { anonymous: true, scoped: false, cache: 'no-store' }).catch(
    () => [] as PlanRow[],
  );

  const features = ar
    ? [
        ['المواعيد والحجوزات', 'منع تعارض المواعيد تلقائيًا، قوائم انتظار، وتذكيرات للمرضى.'],
        ['الملفات الطبية', 'زيارات، تشخيصات، علامات حيوية، وصفات وتحاليل — مع تسجيل كل اطلاع.'],
        ['الفواتير والخزينة', 'فواتير بضريبة قابلة للتخصيص، مدفوعات آمنة، استرداد، وتقارير مالية.'],
        ['تعدد الفروع والأدوار', 'صلاحيات دقيقة على مستوى العيادة والفرع، مع فصل كامل لبيانات كل عيادة.'],
        ['العربية والإنجليزية', 'واجهة عربية RTL افتراضيًا مع دعم كامل للإنجليزية، وعملة الجنيه المصري.'],
        ['تقارير لحظية', 'مؤشرات المرضى والمواعيد والإيرادات وأداء الأطباء والفروع.'],
      ]
    : [
        ['Appointments', 'Automatic double-booking prevention, waiting lists and patient reminders.'],
        ['Medical records', 'Encounters, diagnoses, vitals, prescriptions and labs — with access auditing.'],
        ['Billing & cashbox', 'Configurable tax invoices, secure payments, refunds and financial reports.'],
        ['Multi-branch RBAC', 'Fine-grained clinic and branch permissions with strict tenant isolation.'],
        ['Arabic & English', 'Arabic RTL by default with full English support and EGP currency.'],
        ['Live dashboards', 'Patients, appointments, revenue, doctor and branch performance metrics.'],
      ];

  return (
    <>
      <section className="bg-gradient-to-b from-brand-50 to-white">
        <div className="mx-auto grid w-full max-w-6xl items-center gap-10 px-6 py-16 lg:grid-cols-2 lg:py-24">
          <div>
            <span className="badge-info">{ar ? 'مصمم للسوق المصري' : 'Built for the Egyptian market'}</span>
            <h1 className="mt-4 text-3xl font-extrabold leading-tight text-ink-900 sm:text-4xl lg:text-5xl">
              {t(locale, 'landing.hero')}
            </h1>
            <p className="mt-4 max-w-xl text-lg text-ink-500">{t(locale, 'landing.heroSub')}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/register" className="btn-primary px-6 py-3">
                {ar ? 'ابدأ الفترة التجريبية' : 'Start free trial'}
              </Link>
              <Link href="/login" className="btn-secondary px-6 py-3">
                {t(locale, 'auth.login')}
              </Link>
            </div>
            <p className="mt-4 text-xs text-slate-500">
              {ar ? '١٤ يومًا تجريبية — بدون بطاقة بنكية.' : '14-day trial — no credit card required.'}
            </p>
          </div>
          <div className="card p-6">
            <div className="mb-4 flex items-center justify-between">
              <p className="text-sm font-semibold text-ink-700">{ar ? 'لوحة العيادة' : 'Clinic dashboard'}</p>
              <span className="badge-success">{ar ? 'مباشر' : 'Live'}</span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {[
                [ar ? 'مرضى اليوم' : "Today's patients", '24'],
                [ar ? 'مواعيد مؤكدة' : 'Confirmed', '18'],
                [ar ? 'إيرادات اليوم' : 'Revenue', formatMoney(7250, locale)],
                [ar ? 'مبالغ مستحقة' : 'Outstanding', formatMoney(1300, locale)],
              ].map(([label, value]) => (
                <div key={label} className="rounded-xl bg-slate-50 px-4 py-3">
                  <p className="text-xs text-ink-500">{label}</p>
                  <p className="mt-1 text-lg font-bold text-ink-900">{value}</p>
                </div>
              ))}
            </div>
            <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-[11px] text-amber-700">
              {ar
                ? 'الأرقام أعلاه توضيحية للتصميم فقط — لا تُعرض كبيانات حقيقية.'
                : 'Figures above are illustrative UI samples — not real data.'}
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-6 py-16">
        <h2 className="text-2xl font-bold text-ink-900">{t(locale, 'landing.features')}</h2>
        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {features.map(([title, description]) => (
            <div key={title} className="card p-5">
              <h3 className="text-base font-semibold text-ink-900">{title}</h3>
              <p className="mt-2 text-sm text-ink-500">{description}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-slate-50 py-16">
        <div className="mx-auto w-full max-w-6xl px-6">
          <h2 className="text-2xl font-bold text-ink-900">{t(locale, 'landing.pricing')}</h2>
          <p className="mt-2 text-sm text-ink-500">
            {ar
              ? 'الأسعار تُدار من لوحة إدارة المنصة وقابلة للتغيير في أي وقت.'
              : 'Prices are managed from the platform admin dashboard and can change at any time.'}
          </p>
          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
            {plans.length === 0 ? (
              <p className="text-sm text-ink-500">{ar ? 'تعذر تحميل الباقات حاليًا.' : 'Plans are temporarily unavailable.'}</p>
            ) : (
              plans.map((plan) => (
                <div key={plan.id} className="card p-6">
                  <h3 className="text-lg font-bold text-ink-900">{ar ? plan.nameAr ?? plan.name : plan.name}</h3>
                  <p className="mt-1 text-sm text-ink-500">{plan.description ?? ''}</p>
                  <p className="mt-4 text-2xl font-extrabold text-brand-700">
                    {formatMoney(plan.monthlyPrice, locale)}
                    <span className="text-sm font-medium text-ink-500"> / {ar ? 'شهريًا' : 'month'}</span>
                  </p>
                  <ul className="mt-4 space-y-1.5 text-sm text-ink-700">
                    <li>• {ar ? `حتى ${plan.maxUsers} مستخدم` : `Up to ${plan.maxUsers} users`}</li>
                    <li>• {ar ? `حتى ${plan.maxBranches} فرع` : `Up to ${plan.maxBranches} branches`}</li>
                    <li>• {ar ? `حتى ${plan.maxDoctors} طبيب` : `Up to ${plan.maxDoctors} doctors`}</li>
                  </ul>
                  <Link href="/register" className="btn-primary mt-6 w-full">
                    {ar ? 'اختر الباقة' : 'Choose plan'}
                  </Link>
                </div>
              ))
            )}
          </div>
        </div>
      </section>
    </>
  );
}
