import Link from 'next/link';
import { getLocale, t } from '@/lib/i18n';
import { apiFetchEnvelope, ApiError } from '@/lib/api';
import { formatDateTime, statusLabel, statusTone } from '@/lib/format';
import { Card, EmptyState, PageHeader, StatCard, TableWrap } from '@/components/ui';

interface LabOrderRow {
  id: string;
  status: string;
  createdAt: string;
  patient?: { fullName: string } | null;
  items: Array<{ id: string; testName: string }>;
  results: Array<{ id: string; testName: string; value: string | null }>;
}

interface ImagingRow {
  id: string;
  modality: string;
  bodyPart: string | null;
  status: string;
  createdAt: string;
  patient?: { fullName: string } | null;
}

export default async function LabPage({
  searchParams,
}: {
  searchParams: { tab?: string };
}) {
  const locale = getLocale();
  const ar = locale === 'ar';
  const activeTab = searchParams.tab ?? 'all';

  let orders: LabOrderRow[] = [];
  let imaging: ImagingRow[] = [];
  let error: string | null = null;

  try {
    const [labRes, imagingRes] = await Promise.all([
      apiFetchEnvelope<LabOrderRow[]>('/lab-orders?pageSize=50'),
      apiFetchEnvelope<ImagingRow[]>('/imaging-orders?pageSize=50'),
    ]);
    orders = labRes.data;
    imaging = imagingRes.data;
  } catch (err) {
    error = err instanceof ApiError ? err.message : t(locale, 'common.error');
  }

  const completedLabCount = orders.filter((o) => o.status === 'COMPLETED').length;

  const tabs = [
    { id: 'all', label: ar ? `جميع الطلبات (${orders.length + imaging.length})` : `All (${orders.length + imaging.length})` },
    { id: 'lab', label: ar ? `التحاليل (${orders.length})` : `Lab (${orders.length})` },
    { id: 'imaging', label: ar ? `الأشعة (${imaging.length})` : `Imaging (${imaging.length})` },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        breadcrumb={ar ? 'الرئيسية › الرعاية الطبية › التحاليل والأشعة' : 'Home › Clinical › Lab & Imaging'}
        title={t(locale, 'nav.lab')}
        subtitle={ar ? 'طلبات التحاليل والأشعة ونتائجها' : 'Laboratory and imaging requests and results'}
      />

      {error ? (
        <div className="alert-error" role="alert">
          {error}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label={ar ? 'طلبات التحاليل' : 'Lab Orders'} value={String(orders.length)} tone="brand" />
        <StatCard label={ar ? 'طلبات الأشعة' : 'Imaging Orders'} value={String(imaging.length)} tone="violet" />
        <StatCard label={ar ? 'تحاليل مكتملة' : 'Completed Lab'} value={String(completedLabCount)} tone="emerald" />
      </div>

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        {tabs.map((tab) => (
          <Link
            key={tab.id}
            href={tab.id === 'all' ? '/lab' : `/lab?tab=${tab.id}`}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
              activeTab === tab.id ? 'bg-brand-600 text-white shadow-sm' : 'bg-white text-slate-600 hover:bg-slate-100'
            }`}
          >
            {tab.label}
          </Link>
        ))}
      </div>

      <div className="space-y-6">
        {activeTab === 'all' || activeTab === 'lab' ? (
          <Card title={ar ? 'طلبات التحاليل' : 'Lab orders'}>
            {orders.length === 0 ? (
              <EmptyState message={t(locale, 'common.empty')} />
            ) : (
              <TableWrap>
                <table className="table">
                  <thead>
                    <tr>
                      <th className="w-10">#</th>
                      <th>{t(locale, 'appointments.patient')}</th>
                      <th>{ar ? 'التحاليل' : 'Tests'}</th>
                      <th>{ar ? 'النتائج' : 'Results'}</th>
                      <th>{t(locale, 'common.date')}</th>
                      <th>{t(locale, 'common.status')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((order, idx) => (
                      <tr key={order.id} className="hover:bg-slate-50/70">
                        <td className="text-xs text-slate-400">{idx + 1}</td>
                        <td className="font-semibold text-ink-900">{order.patient?.fullName ?? '-'}</td>
                        <td>{order.items.map((item) => item.testName).join('، ') || '-'}</td>
                        <td>
                          <span className="badge-info">{order.results.length}</span>
                        </td>
                        <td dir="ltr" className="whitespace-nowrap text-start text-slate-600">
                          {formatDateTime(order.createdAt, locale)}
                        </td>
                        <td>
                          <span className={statusTone(order.status)}>{statusLabel(order.status, locale)}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </TableWrap>
            )}
          </Card>
        ) : null}

        {activeTab === 'all' || activeTab === 'imaging' ? (
          <Card title={ar ? 'طلبات الأشعة' : 'Imaging orders'}>
            {imaging.length === 0 ? (
              <EmptyState message={t(locale, 'common.empty')} />
            ) : (
              <TableWrap>
                <table className="table">
                  <thead>
                    <tr>
                      <th className="w-10">#</th>
                      <th>{t(locale, 'appointments.patient')}</th>
                      <th>{ar ? 'النوع' : 'Modality'}</th>
                      <th>{ar ? 'المنطقة' : 'Body part'}</th>
                      <th>{t(locale, 'common.date')}</th>
                      <th>{t(locale, 'common.status')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {imaging.map((order, idx) => (
                      <tr key={order.id} className="hover:bg-slate-50/70">
                        <td className="text-xs text-slate-400">{idx + 1}</td>
                        <td className="font-semibold text-ink-900">{order.patient?.fullName ?? '-'}</td>
                        <td className="font-medium text-ink-800">{order.modality}</td>
                        <td className="text-slate-600">{order.bodyPart ?? '-'}</td>
                        <td dir="ltr" className="whitespace-nowrap text-start text-slate-600">
                          {formatDateTime(order.createdAt, locale)}
                        </td>
                        <td>
                          <span className={statusTone(order.status)}>{statusLabel(order.status, locale)}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </TableWrap>
            )}
          </Card>
        ) : null}
      </div>
    </div>
  );
}
