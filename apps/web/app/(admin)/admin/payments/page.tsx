import { getLocale } from '@/lib/i18n';
import { apiFetchEnvelope, ApiError } from '@/lib/api';
import { formatDateTime, formatMoney, statusLabel } from '@/lib/format';
import { Card, EmptyState, ErrorNote, PageHeader, Pagination, TableWrap } from '@/components/ui';
import { ActionForm } from '@/components/action-form';
import { recordPlatformPaymentAction } from '@/app/actions/platform';

interface PlatformPaymentRow {
  id: string;
  amount: string;
  method: string;
  status: string;
  reference: string | null;
  paidAt: string;
  subscription: { id: string; clinic: { name: string; nameAr: string | null } };
}

interface SubscriptionOption {
  id: string;
  clinic: { name: string; nameAr: string | null };
  status: string;
}

export default async function AdminPaymentsPage({ searchParams }: { searchParams: { page?: string } }) {
  const locale = getLocale();
  const ar = locale === 'ar';
  const page = Number(searchParams.page ?? '1') || 1;

  let rows: PlatformPaymentRow[] = [];
  let total = 0;
  let totalPages = 1;
  let subscriptions: SubscriptionOption[] = [];
  let error: string | null = null;

  try {
    const [envelope, subscriptionEnvelope] = await Promise.all([
      apiFetchEnvelope<PlatformPaymentRow[]>(`/admin/payments?page=${page}&pageSize=20`, { scoped: false }),
      apiFetchEnvelope<SubscriptionOption[]>('/admin/subscriptions?pageSize=100', { scoped: false }),
    ]);
    rows = envelope.data;
    total = envelope.meta?.total ?? rows.length;
    totalPages = envelope.meta?.totalPages ?? 1;
    subscriptions = subscriptionEnvelope.data;
  } catch (err) {
    error = err instanceof ApiError ? err.message : ar ? 'تعذر تحميل المدفوعات.' : 'Could not load payments.';
  }

  const subscriptionOptions = subscriptions.map((subscription) => ({
    value: subscription.id,
    label: `${ar ? subscription.clinic.nameAr ?? subscription.clinic.name : subscription.clinic.name} — ${statusLabel(subscription.status, locale)}`,
  }));

  return (
    <>
      <PageHeader
        title={ar ? 'مدفوعات المنصة' : 'Platform payments'}
        subtitle={ar ? `${total} دفعة مسجلة` : `${total} payments recorded`}
      />
      <ErrorNote message={error ?? undefined} />

      <div className="mb-6">
        <Card title={ar ? 'تسجيل دفعة' : 'Record a payment'}>
          <ActionForm
            action={recordPlatformPaymentAction}
            submitLabel={ar ? 'تسجيل' : 'Record'}
            fields={[
              {
                name: 'subscriptionId',
                label: ar ? 'الاشتراك' : 'Subscription',
                type: 'select',
                required: true,
                options: subscriptionOptions,
                colSpan: 2,
              },
              { name: 'amount', label: ar ? 'المبلغ (ج.م)' : 'Amount (EGP)', type: 'number', required: true, min: 0.01, step: '0.01' },
              {
                name: 'method',
                label: ar ? 'طريقة الدفع' : 'Method',
                type: 'select',
                required: true,
                options: [
                  { value: 'CASH', label: ar ? 'نقدي' : 'Cash' },
                  { value: 'BANK_TRANSFER', label: ar ? 'تحويل بنكي' : 'Bank transfer' },
                  { value: 'CARD', label: ar ? 'بطاقة' : 'Card' },
                  { value: 'ONLINE', label: ar ? 'دفع إلكتروني' : 'Online' },
                  { value: 'OTHER', label: ar ? 'أخرى' : 'Other' },
                ],
              },
              { name: 'reference', label: ar ? 'مرجع العملية' : 'Reference' },
              {
                name: 'idempotencyKey',
                label: ar ? 'مفتاح منع التكرار' : 'Idempotency key',
                placeholder: ar ? 'اختياري — لمنع تسجيل نفس الدفعة مرتين' : 'Optional — prevents duplicates',
                colSpan: 2,
                dir: 'ltr',
              },
            ]}
          />
        </Card>
      </div>

      <Card title={ar ? 'سجل المدفوعات' : 'Payment history'}>
        {rows.length === 0 ? (
          <EmptyState message={ar ? 'لا توجد مدفوعات بعد.' : 'No payments yet.'} />
        ) : (
          <TableWrap>
            <table className="table">
              <thead>
                <tr>
                  <th>{ar ? 'العيادة' : 'Clinic'}</th>
                  <th>{ar ? 'المبلغ' : 'Amount'}</th>
                  <th>{ar ? 'الطريقة' : 'Method'}</th>
                  <th>{ar ? 'المرجع' : 'Reference'}</th>
                  <th>{ar ? 'الحالة' : 'Status'}</th>
                  <th>{ar ? 'التاريخ' : 'Date'}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id}>
                    <td className="font-semibold text-ink-900">
                      {ar ? row.subscription.clinic.nameAr ?? row.subscription.clinic.name : row.subscription.clinic.name}
                    </td>
                    <td>{formatMoney(row.amount, locale)}</td>
                    <td>{row.method}</td>
                    <td dir="ltr">{row.reference ?? '—'}</td>
                    <td>{statusLabel(row.status, locale)}</td>
                    <td>{formatDateTime(row.paidAt, locale)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        )}
      </Card>

      <Pagination page={page} totalPages={totalPages} basePath="/admin/payments" />
    </>
  );
}
