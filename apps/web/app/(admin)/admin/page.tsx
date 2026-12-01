import Link from 'next/link';
import { getLocale } from '@/lib/i18n';
import { apiFetch, ApiError } from '@/lib/api';
import { formatMoney } from '@/lib/format';
import { Card, EmptyState, ErrorNote, PageHeader, StatCard, TableWrap } from '@/components/ui';

interface Analytics {
  totalClinics: number;
  activeClinics: number;
  subscriptionsByStatus: Array<{ status: string; _count: number }>;
  platformRevenue: string;
  paymentsCount: number;
}

const STATUS_LABELS: Record<string, { ar: string; en: string }> = {
  TRIAL: { ar: 'تجريبي', en: 'Trial' },
  ACTIVE: { ar: 'نشط', en: 'Active' },
  PAST_DUE: { ar: 'متأخر', en: 'Past due' },
  CANCELLED: { ar: 'ملغي', en: 'Cancelled' },
  EXPIRED: { ar: 'منتهي', en: 'Expired' },
};

export default async function AdminOverviewPage() {
  const locale = getLocale();
  const ar = locale === 'ar';

  let analytics: Analytics | null = null;
  let error: string | null = null;
  try {
    analytics = await apiFetch<Analytics>('/admin/analytics', { scoped: false });
  } catch (err) {
    error = err instanceof ApiError ? err.message : ar ? 'تعذر تحميل المؤشرات.' : 'Could not load metrics.';
  }

  return (
    <>
      <PageHeader
        title={ar ? 'نظرة عامة على المنصة' : 'Platform overview'}
        subtitle={ar ? 'مؤشرات العيادات والاشتراكات والإيرادات' : 'Clinics, subscriptions and revenue metrics'}
        actions={
          <Link href="/admin/clinics" className="btn-secondary text-sm">
            {ar ? 'إدارة العيادات' : 'Manage clinics'}
          </Link>
        }
      />
      <ErrorNote message={error ?? undefined} />

      {analytics ? (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label={ar ? 'إجمالي العيادات' : 'Total clinics'} value={String(analytics.totalClinics)} tone="brand" />
            <StatCard label={ar ? 'عيادات نشطة' : 'Active clinics'} value={String(analytics.activeClinics)} tone="emerald" />
            <StatCard
              label={ar ? 'إيراد المنصة' : 'Platform revenue'}
              value={formatMoney(analytics.platformRevenue, locale)}
              tone="amber"
            />
            <StatCard label={ar ? 'عدد المدفوعات' : 'Payments'} value={String(analytics.paymentsCount)} tone="slate" />
          </div>

          <div className="mt-6">
            <Card title={ar ? 'الاشتراكات حسب الحالة' : 'Subscriptions by status'}>
              {analytics.subscriptionsByStatus.length === 0 ? (
                <EmptyState message={ar ? 'لا توجد اشتراكات بعد.' : 'No subscriptions yet.'} />
              ) : (
                <TableWrap>
                  <table className="table">
                    <thead>
                      <tr>
                        <th>{ar ? 'الحالة' : 'Status'}</th>
                        <th>{ar ? 'العدد' : 'Count'}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {analytics.subscriptionsByStatus.map((row) => (
                        <tr key={row.status}>
                          <td>{STATUS_LABELS[row.status]?.[locale] ?? row.status}</td>
                          <td className="font-semibold">{row._count}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </TableWrap>
              )}
            </Card>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Link href="/admin/subscriptions" className="card p-5 hover:border-brand-300">
              <p className="text-sm font-semibold text-ink-900">{ar ? 'إدارة الاشتراكات' : 'Manage subscriptions'}</p>
              <p className="mt-1 text-xs text-ink-500">
                {ar ? 'تغيير الباقة، الحالة، وفترة الفاتورة' : 'Change plan, status and billing period'}
              </p>
            </Link>
            <Link href="/admin/plans" className="card p-5 hover:border-brand-300">
              <p className="text-sm font-semibold text-ink-900">{ar ? 'الباقات والأسعار' : 'Plans & pricing'}</p>
              <p className="mt-1 text-xs text-ink-500">
                {ar ? 'تحرير الأسعار والحدود دون تعديل الكود' : 'Edit prices and limits without a code change'}
              </p>
            </Link>
            <Link href="/admin/payments" className="card p-5 hover:border-brand-300">
              <p className="text-sm font-semibold text-ink-900">{ar ? 'مدفوعات المنصة' : 'Platform payments'}</p>
              <p className="mt-1 text-xs text-ink-500">{ar ? 'تسجيل ومتابعة تحصيل الاشتراكات' : 'Record and track subscription payments'}</p>
            </Link>
          </div>
        </>
      ) : null}
    </>
  );
}
