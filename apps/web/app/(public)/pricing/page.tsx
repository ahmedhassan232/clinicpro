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
  storageMb: number;
}

export default async function PricingPage() {
  const locale = getLocale();
  const ar = locale === 'ar';
  const plans = await apiFetch<PlanRow[]>('/plans', { anonymous: true, scoped: false, cache: 'no-store' }).catch(
    () => [] as PlanRow[],
  );

  return (
    <section className="mx-auto w-full max-w-6xl px-6 py-16">
      <h1 className="text-3xl font-extrabold text-ink-900">{t(locale, 'landing.pricing')}</h1>
      <p className="mt-2 text-sm text-ink-500">
        {ar ? 'أسعار معلنة بالجنيه المصري، تُدار مركزيًا من لوحة إدارة المنصة.' : 'Prices in EGP, centrally managed from the platform admin dashboard.'}
      </p>

      <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
        {plans.map((plan) => (
          <div key={plan.id} className="card flex flex-col p-6">
            <h2 className="text-lg font-bold text-ink-900">{ar ? plan.nameAr ?? plan.name : plan.name}</h2>
            <p className="mt-1 text-sm text-ink-500">{plan.description ?? ''}</p>
            <p className="mt-5 text-2xl font-extrabold text-brand-700">{formatMoney(plan.monthlyPrice, locale)}</p>
            <p className="text-xs text-ink-500">
              {ar ? 'شهريًا' : 'per month'} · {formatMoney(plan.annualPrice, locale)} {ar ? 'سنويًا' : 'per year'}
            </p>
            <ul className="mt-5 flex-1 space-y-1.5 text-sm text-ink-700">
              <li>• {ar ? `${plan.maxUsers} مستخدم` : `${plan.maxUsers} users`}</li>
              <li>• {ar ? `${plan.maxBranches} فرع` : `${plan.maxBranches} branches`}</li>
              <li>• {ar ? `${plan.maxDoctors} طبيب` : `${plan.maxDoctors} doctors`}</li>
              <li>• {ar ? `${plan.storageMb} ميجابايت تخزين` : `${plan.storageMb} MB storage`}</li>
            </ul>
            <Link href="/register" className="btn-primary mt-6 w-full">
              {ar ? 'ابدأ الآن' : 'Get started'}
            </Link>
          </div>
        ))}
      </div>
    </section>
  );
}
