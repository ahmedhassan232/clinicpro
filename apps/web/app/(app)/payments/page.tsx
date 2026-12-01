import Link from 'next/link';
import { getLocale, t } from '@/lib/i18n';
import { apiFetchEnvelope, ApiError } from '@/lib/api';
import { formatDateTime, formatMoney } from '@/lib/format';
import { Card, EmptyState, PageHeader, Pagination, StatCard, TableWrap } from '@/components/ui';

interface PaymentRow {
  id: string;
  amount: string;
  method: string;
  status: string;
  createdAt: string;
  invoice?: { id: string; number: string } | null;
}

export default async function PaymentsPage({ searchParams }: { searchParams: { page?: string } }) {
  const locale = getLocale();
  const ar = locale === 'ar';
  const page = Number(searchParams.page ?? '1') || 1;

  let rows: PaymentRow[] = [];
  let meta = { page: 1, totalPages: 1, total: 0 };
  let error: string | null = null;
  try {
    const res = await apiFetchEnvelope<PaymentRow[]>(`/payments?page=${page}&pageSize=30`);
    rows = res.data;
    meta = res.meta ?? meta;
  } catch (err) {
    error = err instanceof ApiError ? err.message : t(locale, 'common.error');
  }

  const totalPayments = rows.reduce((sum, r) => sum + Number(r.amount || 0), 0);
  const cashCount = rows.filter((r) => r.method === 'CASH').length;

  return (
    <div className="space-y-5">
      <PageHeader
        breadcrumb={ar ? 'الرئيسية › المالية › المدفوعات' : 'Home › Finance › Payments'}
        title={ar ? 'إدارة المدفوعات' : t(locale, 'nav.payments')}
        subtitle={ar ? 'متابعة مدفوعات الفواتير وطرق السداد' : 'Payments linked to invoices and payment methods'}
        actions={
          <Link href="/invoices" className="btn-secondary btn-sm rounded-xl">
            {t(locale, 'nav.invoices')}
          </Link>
        }
      />

      {error ? (
        <div className="alert-error" role="alert">
          {error}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label={ar ? 'إجمالي المدفوعات (الصفحة)' : 'Total Payments (Page)'} value={formatMoney(totalPayments, locale)} tone="emerald" />
        <StatCard label={ar ? 'عدد العمليات' : 'Transactions'} value={String(meta.total || rows.length)} tone="brand" />
        <StatCard label={ar ? 'سداد نقدي' : 'Cash Payments'} value={String(cashCount)} tone="violet" />
      </div>

      <Card>
        {rows.length === 0 ? (
          <EmptyState message={t(locale, 'common.empty')} />
        ) : (
          <TableWrap>
            <table className="table">
              <thead>
                <tr>
                  <th className="w-10">#</th>
                  <th>{t(locale, 'invoices.number')}</th>
                  <th>{t(locale, 'common.amount')}</th>
                  <th>{t(locale, 'invoices.method')}</th>
                  <th>{t(locale, 'common.date')}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((payment, idx) => (
                  <tr key={payment.id} className="hover:bg-slate-50/70">
                    <td className="text-xs text-slate-400">{(meta.page - 1) * 30 + idx + 1}</td>
                    <td className="font-mono text-xs" dir="ltr">
                      {payment.invoice ? (
                        <Link href={`/invoices/${payment.invoice.id}`} className="font-semibold text-brand-700 hover:underline">
                          {payment.invoice.number}
                        </Link>
                      ) : (
                        '-'
                      )}
                    </td>
                    <td className="font-bold text-emerald-700">{formatMoney(payment.amount, locale)}</td>
                    <td>
                      <span className="badge-info">{payment.method}</span>
                    </td>
                    <td dir="ltr" className="whitespace-nowrap text-start text-slate-600">
                      {formatDateTime(payment.createdAt, locale)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        )}
        <Pagination page={meta.page} totalPages={meta.totalPages} basePath="/payments" />
      </Card>
    </div>
  );
}
