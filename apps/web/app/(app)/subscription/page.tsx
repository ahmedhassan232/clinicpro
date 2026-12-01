import Link from 'next/link';
import { getLocale, t } from '@/lib/i18n';
import { apiFetch, ApiError } from '@/lib/api';
import { formatDateOnly, formatMoney, statusLabel, statusTone } from '@/lib/format';
import { Card, ErrorNote, PageHeader, StatCard } from '@/components/ui';

interface PlanRow {
  id: string;
  code: string;
  name: string;
  nameAr: string | null;
  monthlyPrice: string;
  annualPrice: string;
  maxUsers: number;
  maxBranches: number;
  maxDoctors: number;
  storageMb: number;
}

interface SubscriptionResponse {
  id: string;
  status: string;
  billingCycle: string;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  plan: PlanRow;
  invoices?: Array<{ id: string; amount: string; status: string; issuedAt: string }>;
}

export default async function SubscriptionPage() {
  const locale = getLocale();
  const ar = locale === 'ar';

  let subscription: SubscriptionResponse | null = null;
  let plans: PlanRow[] = [];
  let error: string | null = null;

  try {
    const [subRes, plansRes] = await Promise.allSettled([
      apiFetch<SubscriptionResponse>('/subscriptions/me'),
      apiFetch<PlanRow[]>('/subscriptions/plans'),
    ]);
    if (subRes.status === 'fulfilled') subscription = subRes.value;
    else error = subRes.reason instanceof ApiError ? subRes.reason.message : t(locale, 'common.error');
    if (plansRes.status === 'fulfilled') plans = plansRes.value;
  } catch (err) {
    error = err instanceof ApiError ? err.message : t(locale, 'common.error');
  }

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb={ar ? 'الرئيسية › الإدارة › الاشتراكات والباقات' : 'Home › Admin › Subscriptions & Plans'}
        title={ar ? 'الاشتراكات والباقات' : t(locale, 'subscription.title')}
        subtitle={ar ? 'باقتك الحالية وحدود الاستخدام والباقات المتاحة' : 'Your current plan, usage limits, and available plans'}
        actions={
          <Link href="/support" className="btn-primary btn-sm rounded-xl">
            {ar ? 'طلب ترقية الباقة' : 'Request Plan Upgrade'}
          </Link>
        }
      />
      <ErrorNote message={error ?? undefined} />

      {subscription ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label={t(locale, 'subscription.plan')}
            value={ar ? subscription.plan.nameAr ?? subscription.plan.name : subscription.plan.name}
            tone="brand"
          />
          <StatCard label={t(locale, 'common.status')} value={statusLabel(subscription.status, locale)} tone="emerald" />
          <StatCard label={t(locale, 'subscription.periodEnd')} value={formatDateOnly(subscription.currentPeriodEnd, locale)} tone="amber" />
          <StatCard
            label={ar ? 'السعر' : 'Price'}
            value={formatMoney(
              subscription.billingCycle === 'ANNUAL' ? subscription.plan.annualPrice : subscription.plan.monthlyPrice,
              locale,
            )}
            hint={subscription.billingCycle === 'ANNUAL' ? (ar ? 'سنوي' : 'Annual') : ar ? 'شهري' : 'Monthly'}
            tone="violet"
          />
        </div>
      ) : null}

      {plans.length > 0 ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {plans.map((plan, idx) => {
            const isCurrent = subscription?.plan.id === plan.id;
            const isFeatured = idx === 1 || plan.code.toLowerCase().includes('pro');
            return (
              <div
                key={plan.id}
                className={`relative flex flex-col justify-between rounded-2xl border bg-white p-6 shadow-sm ${
                  isFeatured ? 'border-brand-500 ring-2 ring-brand-100' : 'border-slate-200/80'
                }`}
              >
                {isFeatured ? (
                  <span className="absolute -top-3 end-5 rounded-full bg-emerald-500 px-3 py-0.5 text-[11px] font-bold text-white shadow-sm">
                    {ar ? 'الأكثر مبيعاً' : 'Most Popular'}
                  </span>
                ) : null}
                <div>
                  <h3 className="text-lg font-bold text-ink-900">{ar ? plan.nameAr ?? plan.name : plan.name}</h3>
                  <p className="mt-3 text-2xl font-extrabold text-brand-700">
                    {formatMoney(plan.monthlyPrice, locale)}
                    <span className="text-xs font-normal text-slate-500"> / {ar ? 'شهر' : 'month'}</span>
                  </p>
                  <ul className="mt-5 space-y-2.5 text-sm text-ink-700">
                    <li className="flex items-center gap-2">
                      <span className="text-emerald-600">✓</span>
                      <span>{ar ? `حتى ${plan.maxUsers} مستخدم` : `Up to ${plan.maxUsers} users`}</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="text-emerald-600">✓</span>
                      <span>{ar ? `حتى ${plan.maxBranches} فرع` : `Up to ${plan.maxBranches} branches`}</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="text-emerald-600">✓</span>
                      <span>{ar ? `حتى ${plan.maxDoctors} طبيب` : `Up to ${plan.maxDoctors} doctors`}</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="text-emerald-600">✓</span>
                      <span>{ar ? `${plan.storageMb} ميجابايت تخزين` : `${plan.storageMb} MB storage`}</span>
                    </li>
                  </ul>
                </div>
                <div className="mt-6">
                  {isCurrent ? (
                    <span className="block w-full rounded-xl bg-emerald-50 py-2.5 text-center text-xs font-bold text-emerald-700">
                      {ar ? 'باقتك الحالية' : 'Current Plan'}
                    </span>
                  ) : (
                    <Link href="/support" className={isFeatured ? 'btn-primary w-full rounded-xl' : 'btn-secondary w-full rounded-xl'}>
                      {ar ? 'اختر الباقة' : 'Choose Plan'}
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : null}

      {subscription ? (
        <Card title={ar ? 'فواتير الاشتراك' : 'Subscription invoices'}>
          {(subscription.invoices ?? []).length === 0 ? (
            <p className="text-sm text-ink-500">{t(locale, 'common.empty')}</p>
          ) : (
            <ul className="space-y-2.5 text-sm">
              {(subscription.invoices ?? []).map((invoice) => (
                <li key={invoice.id} className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-2.5">
                  <span dir="ltr" className="text-slate-600">{formatDateOnly(invoice.issuedAt, locale)}</span>
                  <span className="font-semibold text-ink-900">{formatMoney(invoice.amount, locale)}</span>
                  <span className={statusTone(invoice.status)}>{statusLabel(invoice.status, locale)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      ) : null}
    </div>
  );
}
