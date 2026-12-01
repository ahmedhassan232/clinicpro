import { getLocale } from '@/lib/i18n';
import { apiFetch, ApiError } from '@/lib/api';
import { formatMoney } from '@/lib/format';
import { Card, EmptyState, ErrorNote, PageHeader } from '@/components/ui';
import { ActionForm } from '@/components/action-form';
import { updatePlanAction } from '@/app/actions/platform';

interface Plan {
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
  isActive: boolean;
}

export default async function AdminPlansPage() {
  const locale = getLocale();
  const ar = locale === 'ar';

  let plans: Plan[] = [];
  let error: string | null = null;
  try {
    plans = await apiFetch<Plan[]>('/plans', { anonymous: true, scoped: false });
  } catch (err) {
    error = err instanceof ApiError ? err.message : ar ? 'تعذر تحميل الباقات.' : 'Could not load plans.';
  }

  return (
    <>
      <PageHeader
        title={ar ? 'الباقات والأسعار' : 'Plans & pricing'}
        subtitle={
          ar
            ? 'الأسعار والحدود تُحفظ في قاعدة البيانات وتُستخدم مباشرة في صفحات المنصة والتسجيل'
            : 'Prices and limits are stored in the database and drive the public pricing page'
        }
      />
      <ErrorNote message={error ?? undefined} />

      {plans.length === 0 ? (
        <Card>
          <EmptyState message={ar ? 'لا توجد باقات.' : 'No plans.'} />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {plans.map((plan) => (
            <Card
              key={plan.id}
              title={ar ? plan.nameAr ?? plan.name : plan.name}
              actions={
                <span className={`badge ${plan.isActive ? 'badge-success' : 'badge-muted'}`}>
                  {plan.isActive ? (ar ? 'مفعّلة' : 'Active') : ar ? 'موقوفة' : 'Inactive'}
                </span>
              }
            >
              <div className="mb-4 grid grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-xs text-ink-500">{ar ? 'شهري' : 'Monthly'}</p>
                  <p className="font-semibold">{formatMoney(plan.monthlyPrice, locale)}</p>
                </div>
                <div>
                  <p className="text-xs text-ink-500">{ar ? 'سنوي' : 'Annual'}</p>
                  <p className="font-semibold">{formatMoney(plan.annualPrice, locale)}</p>
                </div>
                <div>
                  <p className="text-xs text-ink-500">{ar ? 'حد المستخدمين' : 'Max users'}</p>
                  <p className="font-semibold">{plan.maxUsers}</p>
                </div>
                <div>
                  <p className="text-xs text-ink-500">{ar ? 'حد الفروع' : 'Max branches'}</p>
                  <p className="font-semibold">{plan.maxBranches}</p>
                </div>
                <div>
                  <p className="text-xs text-ink-500">{ar ? 'حد الأطباء' : 'Max doctors'}</p>
                  <p className="font-semibold">{plan.maxDoctors}</p>
                </div>
                <div>
                  <p className="text-xs text-ink-500">{ar ? 'التخزين (ميجابايت)' : 'Storage (MB)'}</p>
                  <p className="font-semibold">{plan.storageMb}</p>
                </div>
              </div>

              <details>
                <summary className="cursor-pointer text-sm font-medium text-brand-700">
                  {ar ? 'تعديل الأسعار والحدود' : 'Edit prices and limits'}
                </summary>
                <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <ActionForm
                    action={updatePlanAction}
                    submitLabel={ar ? 'حفظ' : 'Save'}
                    fields={[
                      { name: 'planId', type: 'hidden', label: 'id', defaultValue: plan.id },
                      {
                        name: 'monthlyPrice',
                        label: ar ? 'السعر الشهري (ج.م)' : 'Monthly price (EGP)',
                        type: 'number',
                        min: 0,
                        step: '0.01',
                        defaultValue: plan.monthlyPrice,
                      },
                      {
                        name: 'annualPrice',
                        label: ar ? 'السعر السنوي (ج.م)' : 'Annual price (EGP)',
                        type: 'number',
                        min: 0,
                        step: '0.01',
                        defaultValue: plan.annualPrice,
                      },
                      { name: 'maxUsers', label: ar ? 'حد المستخدمين' : 'Max users', type: 'number', min: 0, defaultValue: String(plan.maxUsers) },
                      { name: 'maxBranches', label: ar ? 'حد الفروع' : 'Max branches', type: 'number', min: 0, defaultValue: String(plan.maxBranches) },
                      { name: 'maxDoctors', label: ar ? 'حد الأطباء' : 'Max doctors', type: 'number', min: 0, defaultValue: String(plan.maxDoctors) },
                      { name: 'storageMb', label: ar ? 'التخزين (م.ب)' : 'Storage (MB)', type: 'number', min: 0, defaultValue: String(plan.storageMb) },
                      {
                        name: 'isActive',
                        label: ar ? 'الحالة' : 'Status',
                        type: 'select',
                        options: [
                          { value: 'true', label: ar ? 'مفعّلة' : 'Active' },
                          { value: 'false', label: ar ? 'موقوفة' : 'Inactive' },
                        ],
                        defaultValue: String(plan.isActive),
                      },
                    ]}
                  />
                </div>
              </details>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
