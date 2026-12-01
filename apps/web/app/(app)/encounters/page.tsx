import Link from 'next/link';
import { getLocale, t } from '@/lib/i18n';
import { apiFetch, ApiError } from '@/lib/api';
import { formatDateTime, getInitials, statusLabel, statusTone } from '@/lib/format';
import { Card, EmptyState, PageHeader, StatCard, TableWrap } from '@/components/ui';

interface EncounterRow {
  id: string;
  createdAt: string;
  status: string;
  chiefComplaint: string | null;
  patient?: { id: string; fullName: string } | null;
  doctor?: { fullName: string } | null;
}

export default async function EncountersPage({
  searchParams,
}: {
  searchParams: { search?: string; status?: string };
}) {
  const locale = getLocale();
  const ar = locale === 'ar';
  const search = searchParams.search?.trim().toLowerCase() ?? '';
  const statusFilter = searchParams.status ?? '';

  let rows: EncounterRow[] = [];
  let error: string | null = null;
  try {
    rows = await apiFetch<EncounterRow[]>('/encounters');
  } catch (err) {
    error = err instanceof ApiError ? err.message : t(locale, 'common.error');
  }

  const visibleRows = rows.filter((row) => {
    if (statusFilter && row.status !== statusFilter) return false;
    if (search) {
      const hay = `${row.patient?.fullName ?? ''} ${row.doctor?.fullName ?? ''} ${row.chiefComplaint ?? ''}`.toLowerCase();
      if (!hay.includes(search)) return false;
    }
    return true;
  });

  const completedCount = rows.filter((r) => r.status === 'COMPLETED').length;
  const activeCount = rows.length - completedCount;

  return (
    <div className="space-y-5">
      <PageHeader
        breadcrumb={ar ? 'الرئيسية › الكشوفات الطبية' : 'Home › Encounters'}
        title={ar ? 'الكشوفات الطبية' : t(locale, 'nav.encounters')}
        subtitle={ar ? 'الزيارات الطبية والملاحظات السريرية — الوصول مسجل في سجل العمليات' : 'Clinical encounters — every access is audit-logged'}
      />

      {error ? (
        <div className="alert-error" role="alert">
          {error}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label={ar ? 'إجمالي الكشوفات' : 'Total Encounters'} value={String(rows.length)} tone="brand" />
        <StatCard label={ar ? 'مكتملة' : 'Completed'} value={String(completedCount)} tone="emerald" />
        <StatCard label={ar ? 'قيد المتابعة' : 'In Progress'} value={String(activeCount)} tone="amber" />
      </div>

      <div className="card p-4">
        <form className="flex flex-wrap items-center gap-3" action="/encounters" method="get">
          <input
            type="search"
            name="search"
            defaultValue={searchParams.search ?? ''}
            placeholder={ar ? 'ابحث بالمريض أو الطبيب أو الشكوى...' : 'Search by patient, doctor, or complaint...'}
            className="input min-w-[200px] flex-1 bg-slate-50/70"
          />
          <select name="status" defaultValue={statusFilter} className="input w-44 bg-slate-50/70">
            <option value="">{t(locale, 'common.all')}</option>
            <option value="OPEN">{statusLabel('OPEN', locale)}</option>
            <option value="IN_PROGRESS">{statusLabel('IN_PROGRESS', locale)}</option>
            <option value="COMPLETED">{statusLabel('COMPLETED', locale)}</option>
          </select>
          <button type="submit" className="btn-secondary rounded-xl">
            {t(locale, 'common.search')}
          </button>
          {search || statusFilter ? (
            <Link href="/encounters" className="btn-secondary rounded-xl text-xs">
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
                  <th>{ar ? 'الشكوى' : 'Complaint'}</th>
                  <th>{t(locale, 'common.date')}</th>
                  <th>{t(locale, 'common.status')}</th>
                  <th>{t(locale, 'common.actions')}</th>
                </tr>
              </thead>
              <tbody>
                {visibleRows.map((encounter, idx) => (
                  <tr key={encounter.id} className="hover:bg-slate-50/70">
                    <td className="text-xs text-slate-400">{idx + 1}</td>
                    <td>
                      {encounter.patient ? (
                        <Link href={`/patients/${encounter.patient.id}`} className="flex items-center gap-2.5 font-semibold text-ink-900 hover:text-brand-600">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-bold text-brand-700">
                            {getInitials(encounter.patient.fullName)}
                          </span>
                          <span>{encounter.patient.fullName}</span>
                        </Link>
                      ) : (
                        '-'
                      )}
                    </td>
                    <td>{encounter.doctor?.fullName ?? '-'}</td>
                    <td className="max-w-xs truncate text-slate-600">{encounter.chiefComplaint ?? '-'}</td>
                    <td dir="ltr" className="whitespace-nowrap text-start text-slate-600">
                      {formatDateTime(encounter.createdAt, locale)}
                    </td>
                    <td>
                      <span className={statusTone(encounter.status)}>{statusLabel(encounter.status, locale)}</span>
                    </td>
                    <td>
                      {encounter.patient ? (
                        <Link
                          href={`/patients/${encounter.patient.id}?tab=encounters`}
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-brand-700 hover:bg-brand-50"
                        >
                          {ar ? 'الملف الطبي' : 'Medical File'}
                        </Link>
                      ) : (
                        '-'
                      )}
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
