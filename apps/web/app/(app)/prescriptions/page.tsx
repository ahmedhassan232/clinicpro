import Link from 'next/link';
import { getLocale, t } from '@/lib/i18n';
import { apiFetchEnvelope, ApiError } from '@/lib/api';
import { formatDateTime, getInitials, statusLabel, statusTone } from '@/lib/format';
import { Card, EmptyState, PageHeader, StatCard, TableWrap } from '@/components/ui';

interface PrescriptionRow {
  id: string;
  createdAt: string;
  status: string;
  patient?: { id: string; fullName: string } | null;
  doctor?: { fullName: string } | null;
  items: Array<{ id: string; medicationName: string; dosage: string | null; frequency: string | null }>;
}

export default async function PrescriptionsPage({
  searchParams,
}: {
  searchParams: { search?: string };
}) {
  const locale = getLocale();
  const ar = locale === 'ar';
  const search = searchParams.search?.trim().toLowerCase() ?? '';

  let rows: PrescriptionRow[] = [];
  let error: string | null = null;
  try {
    const res = await apiFetchEnvelope<PrescriptionRow[]>('/prescriptions?pageSize=50');
    rows = res.data;
  } catch (err) {
    error = err instanceof ApiError ? err.message : t(locale, 'common.error');
  }

  const visibleRows = search
    ? rows.filter((rx) => {
        const hay = `${rx.patient?.fullName ?? ''} ${rx.doctor?.fullName ?? ''} ${rx.items.map((i) => i.medicationName).join(' ')}`.toLowerCase();
        return hay.includes(search);
      })
    : rows;

  const totalItems = rows.reduce((sum, rx) => sum + rx.items.length, 0);

  return (
    <div className="space-y-5">
      <PageHeader
        breadcrumb={ar ? 'الرئيسية › الكشوفات › الوصفات الطبية' : 'Home › Clinical › Prescriptions'}
        title={ar ? 'إدارة الوصفات الطبية' : t(locale, 'nav.prescriptions')}
        subtitle={ar ? 'سجل الوصفات الطبية والأدوية والجرعات' : 'Recent prescriptions, medications, and dosages'}
      />

      {error ? (
        <div className="alert-error" role="alert">
          {error}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label={ar ? 'إجمالي الوصفات' : 'Total Prescriptions'} value={String(rows.length)} tone="brand" />
        <StatCard label={ar ? 'إجمالي الأدوية الموصوفة' : 'Prescribed Items'} value={String(totalItems)} tone="emerald" />
        <StatCard label={ar ? 'نتائج البحث' : 'Filtered Results'} value={String(visibleRows.length)} tone="slate" />
      </div>

      <div className="card p-4">
        <form className="flex flex-wrap items-center gap-3" action="/prescriptions" method="get">
          <input
            type="search"
            name="search"
            defaultValue={searchParams.search ?? ''}
            placeholder={ar ? 'ابحث باسم الدواء أو المريض أو الطبيب...' : 'Search by medication, patient, or doctor...'}
            className="input min-w-[220px] flex-1 bg-slate-50/70"
          />
          <button type="submit" className="btn-secondary rounded-xl">
            {t(locale, 'common.search')}
          </button>
          {search ? (
            <Link href="/prescriptions" className="btn-secondary rounded-xl text-xs">
              {ar ? 'مسح' : 'Clear'}
            </Link>
          ) : null}
        </form>
      </div>

      <Card>
        {visibleRows.length === 0 ? (
          <EmptyState message={t(locale, 'common.empty')} />
        ) : (
          <TableWrap>
            <table className="table">
              <thead>
                <tr>
                  <th className="w-10">#</th>
                  <th>{t(locale, 'appointments.patient')}</th>
                  <th>{t(locale, 'appointments.doctor')}</th>
                  <th>{ar ? 'الأدوية والجرعات' : 'Medications & Dosage'}</th>
                  <th>{t(locale, 'common.date')}</th>
                  <th>{t(locale, 'common.status')}</th>
                </tr>
              </thead>
              <tbody>
                {visibleRows.map((rx, idx) => (
                  <tr key={rx.id} className="hover:bg-slate-50/70">
                    <td className="text-xs text-slate-400">{idx + 1}</td>
                    <td>
                      {rx.patient ? (
                        <Link href={`/patients/${rx.patient.id}?tab=prescriptions`} className="flex items-center gap-2.5 font-semibold text-ink-900 hover:text-brand-600">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-xs font-bold text-emerald-700">
                            {getInitials(rx.patient.fullName)}
                          </span>
                          <span>{rx.patient.fullName}</span>
                        </Link>
                      ) : (
                        '-'
                      )}
                    </td>
                    <td>{rx.doctor?.fullName ?? '-'}</td>
                    <td>
                      <div className="flex flex-wrap gap-1.5">
                        {rx.items.map((item) => (
                          <span
                            key={item.id}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-ink-800"
                          >
                            <span>{item.medicationName}</span>
                            {item.dosage ? <span className="text-slate-500">({item.dosage})</span> : null}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td dir="ltr" className="whitespace-nowrap text-start text-slate-600">
                      {formatDateTime(rx.createdAt, locale)}
                    </td>
                    <td>
                      <span className={statusTone(rx.status)}>{statusLabel(rx.status, locale)}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        )}
      </Card>
    </div>
  );
}
