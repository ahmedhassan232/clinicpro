import { getLocale, t } from '@/lib/i18n';
import { apiFetch, apiFetchEnvelope, ApiError } from '@/lib/api';
import { formatMoney } from '@/lib/format';
import { Card, EmptyState, ErrorNote, PageHeader, TableWrap } from '@/components/ui';
import { ActionForm } from '@/components/action-form';
import { attachSubscriptionAddonAction, createAddonAction } from '@/app/actions/support';

interface AddonRow {
  id: string;
  name: string;
  nameAr: string | null;
  description: string | null;
  monthlyPrice: string;
  isActive: boolean;
  _count?: { subscriptions: number };
}

interface SubscriptionRow {
  id: string;
  clinic: { name: string };
  plan: { name: string };
}

export default async function AdminAddonsPage() {
  const locale = getLocale();
  const ar = locale === 'ar';

  let addons: AddonRow[] = [];
  let subscriptions: SubscriptionRow[] = [];
  let error: string | null = null;

  try {
    const [addonsRes, subsRes] = await Promise.all([
      apiFetch<AddonRow[]>('/admin/addons', { scoped: false }),
      apiFetchEnvelope<SubscriptionRow[]>('/admin/subscriptions?pageSize=100', { scoped: false }),
    ]);
    addons = addonsRes;
    subscriptions = subsRes.data;
  } catch (err) {
    error = err instanceof ApiError ? err.message : t(locale, 'common.error');
  }

  const addonOptions = addons.map((a) => ({
    value: a.id,
    label: `${ar && a.nameAr ? a.nameAr : a.name} (${formatMoney(a.monthlyPrice, locale)})`,
  }));

  const subscriptionOptions = subscriptions.map((s) => ({
    value: s.id,
    label: `${s.clinic.name} — ${s.plan.name}`,
  }));

  return (
    <>
      <PageHeader
        title={ar ? 'الإضافات المدفوعة' : 'Platform Add-ons'}
        subtitle={ar ? 'إدارة المزايا الإضافية وربطها باشتراكات العيادات' : 'Manage paid add-ons and attach them to clinic subscriptions'}
      />
      <ErrorNote message={error ?? undefined} />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <Card title={ar ? 'الإضافات المتاحة' : 'Available add-ons'}>
            {addons.length === 0 ? (
              <EmptyState message={t(locale, 'common.empty')} />
            ) : (
              <TableWrap>
                <table className="table">
                  <thead>
                    <tr>
                      <th>{t(locale, 'common.name')}</th>
                      <th>{ar ? 'السعر الشهري' : 'Monthly price'}</th>
                      <th>{ar ? 'العيادات المشتركة' : 'Subscribed clinics'}</th>
                      <th>{t(locale, 'common.status')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {addons.map((addon) => (
                      <tr key={addon.id}>
                        <td>
                          <p className="font-medium text-ink-900">{ar && addon.nameAr ? addon.nameAr : addon.name}</p>
                          {addon.description ? <p className="text-xs text-ink-500">{addon.description}</p> : null}
                        </td>
                        <td className="font-semibold">{formatMoney(addon.monthlyPrice, locale)}</td>
                        <td>{addon._count?.subscriptions ?? 0}</td>
                        <td>
                          <span className={addon.isActive ? 'badge-success' : 'badge-muted'}>
                            {addon.isActive ? (ar ? 'نشط' : 'Active') : ar ? 'معطل' : 'Inactive'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </TableWrap>
            )}
          </Card>
        </div>

        <div className="space-y-6">
          <Card title={ar ? 'إنشاء إضافة جديدة' : 'Create add-on'}>
            <ActionForm
              action={createAddonAction}
              columns={1}
              submitLabel={t(locale, 'common.create')}
              fields={[
                { name: 'name', label: ar ? 'الاسم (EN)' : 'Name', required: true },
                { name: 'nameAr', label: ar ? 'الاسم (عربي)' : 'Arabic name' },
                { name: 'monthlyPrice', label: ar ? 'السعر الشهري (ج.م)' : 'Monthly price', type: 'number', min: 0, step: '0.01', required: true },
                { name: 'description', label: ar ? 'الوصف' : 'Description', type: 'textarea' },
              ]}
            />
          </Card>

          <Card title={ar ? 'تفعيل إضافة لعيادة' : 'Attach add-on to subscription'}>
            <ActionForm
              action={attachSubscriptionAddonAction}
              columns={1}
              submitLabel={t(locale, 'common.save')}
              fields={[
                { name: 'subscriptionId', label: ar ? 'الاشتراك' : 'Subscription', type: 'select', options: subscriptionOptions, required: true },
                { name: 'addonId', label: ar ? 'الإضافة' : 'Add-on', type: 'select', options: addonOptions, required: true },
                { name: 'quantity', label: ar ? 'الكمية' : 'Quantity', type: 'number', min: 1, defaultValue: '1', required: true },
              ]}
            />
          </Card>
        </div>
      </div>
    </>
  );
}
