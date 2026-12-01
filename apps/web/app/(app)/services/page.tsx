import { getLocale, t } from '@/lib/i18n';
import { apiFetchEnvelope, ApiError } from '@/lib/api';
import { formatMoney } from '@/lib/format';
import { Card, EmptyState, PageHeader, TableWrap } from '@/components/ui';
import { ActionForm } from '@/components/action-form';
import { createServiceAction } from '@/app/actions/directory';

interface ServiceRow {
  id: string;
  name: string;
  price: string;
  durationMinutes: number;
  isActive: boolean;
}

export default async function ServicesPage() {
  const locale = getLocale();
  let services: ServiceRow[] = [];
  let error: string | null = null;
  try {
    const res = await apiFetchEnvelope<ServiceRow[]>('/services?pageSize=100');
    services = res.data;
  } catch (err) {
    error = err instanceof ApiError ? err.message : t(locale, 'common.error');
  }

  return (
    <>
      <PageHeader title={t(locale, 'nav.services')} subtitle={locale === 'ar' ? 'الخدمات الطبية والأسعار' : 'Medical services and pricing'} />
      {error ? (
        <div className="alert-error mb-4" role="alert">
          {error}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <Card title={t(locale, 'nav.services')}>
            {services.length === 0 ? (
              <EmptyState message={t(locale, 'common.empty')} />
            ) : (
              <TableWrap>
                <table className="table">
                  <thead>
                    <tr>
                      <th>{t(locale, 'common.name')}</th>
                      <th>{t(locale, 'invoices.unitPrice')}</th>
                      <th>{t(locale, 'doctors.duration')}</th>
                      <th>{t(locale, 'common.status')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {services.map((service) => (
                      <tr key={service.id}>
                        <td className="font-medium text-ink-900">{service.name}</td>
                        <td>{formatMoney(service.price, locale)}</td>
                        <td>{service.durationMinutes}</td>
                        <td>
                          <span className={service.isActive ? 'badge-success' : 'badge-muted'}>
                            {service.isActive ? (locale === 'ar' ? 'نشطة' : 'Active') : locale === 'ar' ? 'موقوفة' : 'Inactive'}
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
        <Card title={locale === 'ar' ? 'خدمة جديدة' : 'New service'}>
          <ActionForm
            action={createServiceAction}
            columns={1}
            submitLabel={t(locale, 'common.create')}
            fields={[
              { name: 'name', label: t(locale, 'common.name'), required: true },
              { name: 'price', label: t(locale, 'invoices.unitPrice'), type: 'number', required: true, min: 0, step: '0.01' },
              { name: 'durationMinutes', label: t(locale, 'doctors.duration'), type: 'number', min: 5, defaultValue: '15' },
            ]}
          />
        </Card>
      </div>
    </>
  );
}
