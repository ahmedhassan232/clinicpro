import { getLocale } from '@/lib/i18n';
import { apiFetch, apiFetchEnvelope, ApiError } from '@/lib/api';
import { formatDateOnly, statusLabel } from '@/lib/format';
import { Card, EmptyState, ErrorNote, PageHeader, Pagination, TableWrap } from '@/components/ui';
import { ActionForm } from '@/components/action-form';
import { updateSubscriptionAction, createSubscriptionAction } from '@/app/actions/platform';

interface PlanRow {
  id: string;
  name: string;
  nameAr: string | null;
}

interface SubscriptionRow {
  id: string;
  clinicId: string;
  status: string;
  billingCycle: string;
  trialEndsAt: string | null;
  currentPeriodEnd: string;
  plan: PlanRow;
  clinic: { id: string; name: string; nameAr: string | null };
}

interface ClinicRow {
  id: string;
  name: string;
  nameAr: string | null;
}

const STATUS_OPTIONS = ['TRIAL', 'ACTIVE', 'PAST_DUE', 'CANCELLED', 'EXPIRED'];

export default async function AdminSubscriptionsPage({
  searchParams,
}: {
  searchParams: { page?: string; status?: string; clinicId?: string };
}) {
  const locale = getLocale();
  const ar = locale === 'ar';
  const page = Number(searchParams.page ?? '1') || 1;
  const status = searchParams.status ?? '';

  const params = new URLSearchParams({ page: String(page), pageSize: '20' });
  if (status) params.set('status', status);

  let rows: SubscriptionRow[] = [];
  let totalPages = 1;
  let plans: PlanRow[] = [];
  let clinics: ClinicRow[] = [];
  let error: string | null = null;

  try {
    const [envelope, planList, clinicEnvelope] = await Promise.all([
      apiFetchEnvelope<SubscriptionRow[]>(`/admin/subscriptions?${params.toString()}`, { scoped: false }),
      apiFetch<PlanRow[]>('/plans', { anonymous: true, scoped: false }),
      apiFetchEnvelope<ClinicRow[]>('/admin/clinics?pageSize=100', { scoped: false }),
    ]);
    rows = envelope.data;
    totalPages = envelope.meta?.totalPages ?? 1;
    plans = planList;
    clinics = clinicEnvelope.data;
  } catch (err) {
    error = err instanceof ApiError ? err.message : ar ? 'تعذر تحميل الاشتراكات.' : 'Could not load subscriptions.';
  }

  const planOptions = plans.map((plan) => ({
    value: plan.id,
    label: ar ? plan.nameAr ?? plan.name : plan.name,
  }));
  const statusOptions = STATUS_OPTIONS.map((value) => ({ value, label: statusLabel(value, locale) }));
  const cycleOptions = [
    { value: 'MONTHLY', label: ar ? 'شهري' : 'Monthly' },
    { value: 'ANNUAL', label: ar ? 'سنوي' : 'Annual' },
  ];
  const clinicOptions = clinics.map((clinic) => ({
    value: clinic.id,
    label: ar ? clinic.nameAr ?? clinic.name : clinic.name,
  }));

  return (
    <>
      <PageHeader
        title={ar ? 'الاشتراكات' : 'Subscriptions'}
        subtitle={ar ? 'تغيير الباقة والحالة وفترة الفاتورة لكل عيادة' : 'Change plan, status and billing period per clinic'}
      />
      <ErrorNote message={error ?? undefined} />

      <div className="mb-4 flex flex-wrap gap-2">
        <a href="/admin/subscriptions" className={`btn-ghost text-sm ${status === '' ? 'font-bold' : ''}`}>
          {ar ? 'الكل' : 'All'}
        </a>
        {STATUS_OPTIONS.map((option) => (
          <a
            key={option}
            href={`/admin/subscriptions?status=${option}`}
            className={`btn-ghost text-sm ${status === option ? 'font-bold' : ''}`}
          >
            {statusLabel(option, locale)}
          </a>
        ))}
      </div>

      <Card title={ar ? 'قائمة الاشتراكات' : 'Subscription list'}>
        {rows.length === 0 ? (
          <EmptyState message={ar ? 'لا توجد اشتراكات.' : 'No subscriptions.'} />
        ) : (
          <TableWrap>
            <table className="table">
              <thead>
                <tr>
                  <th>{ar ? 'العيادة' : 'Clinic'}</th>
                  <th>{ar ? 'الباقة' : 'Plan'}</th>
                  <th>{ar ? 'الحالة' : 'Status'}</th>
                  <th>{ar ? 'الدورة' : 'Cycle'}</th>
                  <th>{ar ? 'نهاية الفترة' : 'Period end'}</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id}>
                    <td className="font-semibold text-ink-900">
                      {ar ? row.clinic.nameAr ?? row.clinic.name : row.clinic.name}
                    </td>
                    <td>{ar ? row.plan.nameAr ?? row.plan.name : row.plan.name}</td>
                    <td>{statusLabel(row.status, locale)}</td>
                    <td>{row.billingCycle === 'ANNUAL' ? (ar ? 'سنوي' : 'Annual') : ar ? 'شهري' : 'Monthly'}</td>
                    <td>{formatDateOnly(row.currentPeriodEnd, locale)}</td>
                    <td className="text-end">
                      <details>
                        <summary className="cursor-pointer text-sm font-medium text-brand-700">
                          {ar ? 'تعديل' : 'Edit'}
                        </summary>
                        <div className="mt-3 min-w-[260px] rounded-lg border border-slate-200 bg-slate-50 p-3 text-start">
                          <ActionForm
                            action={updateSubscriptionAction}
                            columns={1}
                            submitLabel={ar ? 'حفظ' : 'Save'}
                            fields={[
                              { name: 'subscriptionId', type: 'hidden', label: 'id', defaultValue: row.id },
                              {
                                name: 'planId',
                                label: ar ? 'الباقة' : 'Plan',
                                type: 'select',
                                options: planOptions,
                                defaultValue: row.plan.id,
                              },
                              {
                                name: 'status',
                                label: ar ? 'الحالة' : 'Status',
                                type: 'select',
                                options: statusOptions,
                                defaultValue: row.status,
                              },
                              {
                                name: 'billingCycle',
                                label: ar ? 'دورة الفاتورة' : 'Billing cycle',
                                type: 'select',
                                options: cycleOptions,
                                defaultValue: row.billingCycle,
                              },
                              {
                                name: 'currentPeriodEnd',
                                label: ar ? 'نهاية الفترة' : 'Period end',
                                type: 'date',
                                defaultValue: row.currentPeriodEnd.slice(0, 10),
                              },
                            ]}
                          />
                        </div>
                      </details>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        )}
      </Card>

      <Pagination page={page} totalPages={totalPages} basePath="/admin/subscriptions" query={{ status }} />

      <div className="mt-6">
        <Card title={ar ? 'إنشاء اشتراك لعيادة' : 'Create a subscription'}>
          <ActionForm
            action={createSubscriptionAction}
            submitLabel={ar ? 'إنشاء' : 'Create'}
            fields={[
              {
                name: 'clinicId',
                label: ar ? 'العيادة' : 'Clinic',
                type: 'select',
                required: true,
                options: clinicOptions,
                defaultValue: searchParams.clinicId ?? '',
              },
              { name: 'planId', label: ar ? 'الباقة' : 'Plan', type: 'select', required: true, options: planOptions },
            ]}
          />
        </Card>
      </div>
    </>
  );
}
