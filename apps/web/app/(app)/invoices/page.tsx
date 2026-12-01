import Link from 'next/link';
import { getLocale, t } from '@/lib/i18n';
import { apiFetchEnvelope, ApiError } from '@/lib/api';
import { formatDateTime, formatMoney, statusLabel, statusTone } from '@/lib/format';
import { Card, EmptyState, PageHeader, Pagination, StatCard, TableWrap } from '@/components/ui';

interface InvoiceRow {
  id: string;
  number: string;
  total: string;
  paidAmount: string;
  balance: string;
  status: string;
  createdAt: string;
  patient?: { id: string; fullName: string } | null;
}

export default async function InvoicesPage({ searchParams }: { searchParams: { page?: string; status?: string } }) {
  const locale = getLocale();
  const ar = locale === 'ar';
  const page = Number(searchParams.page ?? '1') || 1;
  const status = searchParams.status ?? '';

  let rows: InvoiceRow[] = [];
  let meta = { page: 1, totalPages: 1, total: 0 };
  let error: string | null = null;

  try {
    const query = new URLSearchParams({ page: String(page), pageSize: '20' });
    if (status) query.set('status', status);
    const res = await apiFetchEnvelope<InvoiceRow[]>(`/invoices?${query.toString()}`);
    rows = res.data;
    meta = res.meta ?? meta;
  } catch (err) {
    error = err instanceof ApiError ? err.message : t(locale, 'common.error');
  }

  const filters = ['ISSUED', 'PARTIALLY_PAID', 'PAID', 'CANCELLED'];
  const totalBilled = rows.reduce((sum, r) => sum + Number(r.total || 0), 0);
  const totalPaid = rows.reduce((sum, r) => sum + Number(r.paidAmount || 0), 0);
  const totalBalance = rows.reduce((sum, r) => sum + Number(r.balance || 0), 0);

  return (
    <div className="space-y-5">
      <PageHeader
        breadcrumb={ar ? 'الرئيسية › المالية › الفواتير' : 'Home › Finance › Invoices'}
        title={ar ? 'إدارة الفواتير' : t(locale, 'invoices.title')}
        subtitle={t(locale, 'invoices.subtitle')}
        actions={
          <Link href="/invoices/new" className="btn-primary rounded-xl shadow-sm">
            + {t(locale, 'invoices.new')}
          </Link>
        }
      />

      {error ? (
        <div className="alert-error" role="alert">
          {error}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label={ar ? 'عدد الفواتير' : 'Invoices Count'} value={String(meta.total || rows.length)} tone="brand" />
        <StatCard label={ar ? 'إجمالي الفواتير' : 'Total Billed'} value={formatMoney(totalBilled, locale)} tone="violet" />
        <StatCard label={ar ? 'المدفوع' : 'Paid'} value={formatMoney(totalPaid, locale)} tone="emerald" />
        <StatCard label={ar ? 'المستحق' : 'Outstanding'} value={formatMoney(totalBalance, locale)} tone="amber" />
      </div>

      <div className="card p-4">
        <div className="flex flex-wrap gap-2">
          <Link
            href="/invoices"
            className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
              !status ? 'bg-brand-600 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {t(locale, 'common.all')}
          </Link>
          {filters.map((value) => (
            <Link
              key={value}
              href={`/invoices?status=${value}`}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                status === value ? 'bg-brand-600 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {statusLabel(value, locale)}
            </Link>
          ))}
        </div>
      </div>

      <Card>
        {rows.length === 0 ? (
          <EmptyState
            message={t(locale, 'common.empty')}
            action={
              <Link href="/invoices/new" className="btn-primary btn-sm rounded-xl">
                {t(locale, 'invoices.new')}
              </Link>
            }
          />
        ) : (
          <TableWrap>
            <table className="table">
              <thead>
                <tr>
                  <th className="w-10">#</th>
                  <th>{t(locale, 'invoices.number')}</th>
                  <th>{t(locale, 'appointments.patient')}</th>
                  <th>{t(locale, 'common.date')}</th>
                  <th>{t(locale, 'common.total')}</th>
                  <th>{t(locale, 'invoices.paid')}</th>
                  <th>{t(locale, 'invoices.balance')}</th>
                  <th>{t(locale, 'common.status')}</th>
                  <th>{t(locale, 'common.actions')}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((invoice, idx) => (
                  <tr key={invoice.id} className="hover:bg-slate-50/70">
                    <td className="text-xs text-slate-400">{(meta.page - 1) * 20 + idx + 1}</td>
                    <td className="font-mono text-xs font-semibold text-ink-800" dir="ltr">
                      {invoice.number}
                    </td>
                    <td className="font-semibold text-ink-900">{invoice.patient?.fullName ?? '-'}</td>
                    <td dir="ltr" className="whitespace-nowrap text-start text-slate-600">
                      {formatDateTime(invoice.createdAt, locale)}
                    </td>
                    <td className="font-medium">{formatMoney(invoice.total, locale)}</td>
                    <td className="text-emerald-700">{formatMoney(invoice.paidAmount, locale)}</td>
                    <td className={Number(invoice.balance) > 0 ? 'font-bold text-rose-600' : 'text-slate-500'}>
                      {formatMoney(invoice.balance, locale)}
                    </td>
                    <td>
                      <span className={statusTone(invoice.status)}>{statusLabel(invoice.status, locale)}</span>
                    </td>
                    <td>
                      <Link
                        href={`/invoices/${invoice.id}`}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-brand-700 hover:bg-brand-50"
                      >
                        {ar ? 'عرض' : 'View'}
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        )}
        <Pagination page={meta.page} totalPages={meta.totalPages} basePath="/invoices" query={{ status: status || undefined }} />
      </Card>
    </div>
  );
}
