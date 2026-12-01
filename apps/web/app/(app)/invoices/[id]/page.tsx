import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getLocale, t } from '@/lib/i18n';
import { apiFetch, ApiError } from '@/lib/api';
import { formatDateTime, formatMoney, statusLabel, statusTone } from '@/lib/format';
import { Card, EmptyState, PageHeader, TableWrap } from '@/components/ui';
import { PaymentForm } from './payment-form';

interface InvoiceDetail {
  id: string;
  number: string;
  status: string;
  subtotal: string;
  discount: string;
  tax: string;
  taxRate: string;
  total: string;
  paidAmount: string;
  balance: string;
  createdAt: string;
  notes: string | null;
  patient?: { id: string; fullName: string; mrn: string; phone: string | null } | null;
  items: Array<{ id: string; description: string; quantity: number; unitPrice: string; lineTotal: string }>;
  payments: Array<{ id: string; amount: string; method: string; createdAt: string }>;
  refunds: Array<{ id: string; amount: string; reason: string | null; createdAt: string }>;
}

export default async function InvoiceDetailPage({ params }: { params: { id: string } }) {
  const locale = getLocale();

  let invoice: InvoiceDetail;
  try {
    invoice = await apiFetch<InvoiceDetail>(`/invoices/${params.id}`);
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) notFound();
    throw err;
  }

  const payable = Number(invoice.balance) > 0 && invoice.status !== 'CANCELLED';

  return (
    <>
      <PageHeader
        title={`${t(locale, 'invoices.number')} ${invoice.number}`}
        subtitle={invoice.patient?.fullName ?? ''}
        actions={
          <Link href="/invoices" className="btn-secondary btn-sm">
            {t(locale, 'common.back')}
          </Link>
        }
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-4">
          <Card title={t(locale, 'invoices.description')}>
            <TableWrap>
              <table className="table">
                <thead>
                  <tr>
                    <th>{t(locale, 'invoices.description')}</th>
                    <th>{t(locale, 'invoices.quantity')}</th>
                    <th>{t(locale, 'invoices.unitPrice')}</th>
                    <th>{t(locale, 'common.total')}</th>
                  </tr>
                </thead>
                <tbody>
                  {invoice.items.map((item) => (
                    <tr key={item.id}>
                      <td className="font-medium text-ink-900">{item.description}</td>
                      <td>{item.quantity}</td>
                      <td>{formatMoney(item.unitPrice, locale)}</td>
                      <td>{formatMoney(item.lineTotal, locale)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrap>
            <dl className="mt-4 ms-auto w-full max-w-xs space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-ink-500">{locale === 'ar' ? 'المجموع' : 'Subtotal'}</dt>
                <dd>{formatMoney(invoice.subtotal, locale)}</dd>
              </div>
              {Number(invoice.discount) > 0 ? (
                <div className="flex justify-between">
                  <dt className="text-ink-500">{locale === 'ar' ? 'الخصم' : 'Discount'}</dt>
                  <dd>-{formatMoney(invoice.discount, locale)}</dd>
                </div>
              ) : null}
              <div className="flex justify-between">
                <dt className="text-ink-500">
                  {locale === 'ar' ? `ضريبة (${invoice.taxRate}%)` : `Tax (${invoice.taxRate}%)`}
                </dt>
                <dd>{formatMoney(invoice.tax, locale)}</dd>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2 font-bold">
                <dt>{t(locale, 'common.total')}</dt>
                <dd>{formatMoney(invoice.total, locale)}</dd>
              </div>
              <div className="flex justify-between text-emerald-700">
                <dt>{t(locale, 'invoices.paid')}</dt>
                <dd>{formatMoney(invoice.paidAmount, locale)}</dd>
              </div>
              <div className="flex justify-between font-bold text-rose-600">
                <dt>{t(locale, 'invoices.balance')}</dt>
                <dd>{formatMoney(invoice.balance, locale)}</dd>
              </div>
            </dl>
          </Card>

          <Card title={t(locale, 'nav.payments')}>
            {invoice.payments.length === 0 ? (
              <EmptyState message={t(locale, 'common.empty')} />
            ) : (
              <TableWrap>
                <table className="table">
                  <thead>
                    <tr>
                      <th>{t(locale, 'common.date')}</th>
                      <th>{t(locale, 'invoices.method')}</th>
                      <th>{t(locale, 'common.amount')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {invoice.payments.map((payment) => (
                      <tr key={payment.id}>
                        <td dir="ltr" className="text-start">{formatDateTime(payment.createdAt, locale)}</td>
                        <td>{payment.method}</td>
                        <td>{formatMoney(payment.amount, locale)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </TableWrap>
            )}
            {invoice.refunds.length > 0 ? (
              <div className="mt-4">
                <p className="mb-2 text-xs font-semibold text-ink-500">{locale === 'ar' ? 'المبالغ المستردة' : 'Refunds'}</p>
                <ul className="space-y-1 text-sm">
                  {invoice.refunds.map((refund) => (
                    <li key={refund.id} className="flex justify-between rounded-lg bg-rose-50 px-3 py-2 text-rose-700">
                      <span>{refund.reason ?? '-'}</span>
                      <span>{formatMoney(refund.amount, locale)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </Card>
        </div>

        <div className="space-y-4">
          <Card title={t(locale, 'common.status')}>
            <span className={statusTone(invoice.status)}>{statusLabel(invoice.status, locale)}</span>
            <p className="mt-3 text-xs text-ink-500">{formatDateTime(invoice.createdAt, locale)}</p>
            {invoice.patient ? (
              <Link href={`/patients/${invoice.patient.id}`} className="mt-4 block text-sm font-semibold text-brand-700 hover:underline">
                {invoice.patient.fullName} — {invoice.patient.mrn}
              </Link>
            ) : null}
          </Card>

          {payable ? (
            <Card title={t(locale, 'invoices.pay')}>
              <PaymentForm
                invoiceId={invoice.id}
                balance={invoice.balance}
                labels={{
                  amount: t(locale, 'invoices.amount'),
                  method: t(locale, 'invoices.method'),
                  submit: t(locale, 'invoices.pay'),
                  cash: locale === 'ar' ? 'نقدي' : 'Cash',
                  bank: locale === 'ar' ? 'تحويل بنكي' : 'Bank transfer',
                  card: locale === 'ar' ? 'بطاقة' : 'Card',
                  online: locale === 'ar' ? 'دفع إلكتروني' : 'Online',
                  other: locale === 'ar' ? 'أخرى' : 'Other',
                }}
              />
            </Card>
          ) : null}
        </div>
      </div>
    </>
  );
}
