import Link from 'next/link';
import { getLocale, t } from '@/lib/i18n';
import { apiFetchEnvelope, ApiError } from '@/lib/api';
import { formatDateOnly, getInitials } from '@/lib/format';
import { Card, EmptyState, PageHeader, Pagination, TableWrap } from '@/components/ui';

interface PatientRow {
  id: string;
  mrn: string;
  fullName: string;
  phone: string | null;
  gender: string;
  dateOfBirth: string | null;
  createdAt: string;
}

export default async function PatientsPage({
  searchParams,
}: {
  searchParams: { page?: string; search?: string; gender?: string };
}) {
  const locale = getLocale();
  const ar = locale === 'ar';
  const page = Number(searchParams.page ?? '1') || 1;
  const search = searchParams.search?.trim() ?? '';
  const genderFilter = searchParams.gender?.trim() ?? '';

  let rows: PatientRow[] = [];
  let meta = { page: 1, totalPages: 1, total: 0 };
  let error: string | null = null;

  try {
    const query = new URLSearchParams({ page: String(page), pageSize: '20' });
    if (search) query.set('search', search);
    const res = await apiFetchEnvelope<PatientRow[]>(`/patients?${query.toString()}`);
    rows = res.data;
    meta = res.meta ?? meta;
  } catch (err) {
    error = err instanceof ApiError ? err.message : t(locale, 'common.error');
  }

  const visibleRows = genderFilter ? rows.filter((r) => r.gender === genderFilter) : rows;
  const startIdx = visibleRows.length === 0 ? 0 : (meta.page - 1) * 20 + 1;
  const endIdx = (meta.page - 1) * 20 + visibleRows.length;

  return (
    <div className="space-y-5">
      <PageHeader
        breadcrumb={ar ? 'الرئيسية › المرضى' : 'Home › Patients'}
        title={ar ? 'إدارة المرضى' : t(locale, 'patients.title')}
        subtitle={t(locale, 'patients.subtitle')}
        actions={
          <Link href="/patients/new" className="btn-primary rounded-xl shadow-sm">
            + {t(locale, 'patients.new')}
          </Link>
        }
      />

      {error ? (
        <div className="alert-error" role="alert">
          {error}
        </div>
      ) : null}

      <div className="card p-4">
        <form className="flex flex-wrap items-center gap-3" action="/patients" method="get">
          <div className="relative min-w-[220px] flex-1">
            <input
              type="search"
              name="search"
              defaultValue={search}
              placeholder={t(locale, 'patients.searchPlaceholder')}
              className="input bg-slate-50/70 pe-9"
              aria-label={t(locale, 'common.search')}
            />
            <span className="pointer-events-none absolute inset-y-0 end-3 flex items-center text-slate-400">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.3-4.3" strokeLinecap="round" />
              </svg>
            </span>
          </div>
          <select name="gender" defaultValue={genderFilter} className="input w-40 bg-slate-50/70" aria-label={t(locale, 'patients.gender')}>
            <option value="">{ar ? 'جميع الأنواع' : 'All genders'}</option>
            <option value="MALE">{t(locale, 'patients.male')}</option>
            <option value="FEMALE">{t(locale, 'patients.female')}</option>
          </select>
          <button type="submit" className="btn-secondary rounded-xl">
            {t(locale, 'common.search')}
          </button>
          {search || genderFilter ? (
            <Link href="/patients" className="btn-secondary rounded-xl text-xs">
              {ar ? 'مسح' : 'Clear'}
            </Link>
          ) : null}
        </form>
      </div>

      <Card>
        {visibleRows.length === 0 ? (
          <EmptyState
            message={t(locale, 'common.empty')}
            action={
              <Link href="/patients/new" className="btn-primary btn-sm rounded-xl">
                {t(locale, 'patients.new')}
              </Link>
            }
          />
        ) : (
          <TableWrap>
            <table className="table">
              <thead>
                <tr>
                  <th className="w-12">#</th>
                  <th>{t(locale, 'common.name')}</th>
                  <th>{t(locale, 'patients.mrn')}</th>
                  <th>{t(locale, 'common.phone')}</th>
                  <th>{t(locale, 'patients.gender')}</th>
                  <th>{t(locale, 'patients.birthDate')}</th>
                  <th>{t(locale, 'common.status')}</th>
                  <th>{t(locale, 'common.actions')}</th>
                </tr>
              </thead>
              <tbody>
                {visibleRows.map((patient, idx) => (
                  <tr key={patient.id} className="transition-colors hover:bg-slate-50/70">
                    <td className="text-xs font-medium text-slate-400">{startIdx + idx}</td>
                    <td>
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-bold text-brand-700">
                          {getInitials(patient.fullName)}
                        </span>
                        <Link href={`/patients/${patient.id}`} className="font-semibold text-ink-900 hover:text-brand-600">
                          {patient.fullName}
                        </Link>
                      </div>
                    </td>
                    <td className="font-mono text-xs text-slate-600" dir="ltr">
                      {patient.mrn}
                    </td>
                    <td dir="ltr" className="text-start text-slate-600">
                      {patient.phone ?? '-'}
                    </td>
                    <td>
                      <span className={patient.gender === 'MALE' ? 'badge-info' : 'badge bg-pink-50 text-pink-700'}>
                        {patient.gender === 'MALE' ? t(locale, 'patients.male') : t(locale, 'patients.female')}
                      </span>
                    </td>
                    <td dir="ltr" className="text-start text-slate-600">
                      {patient.dateOfBirth ? formatDateOnly(patient.dateOfBirth, locale) : '-'}
                    </td>
                    <td>
                      <span className="badge-success">{ar ? 'نشط' : 'Active'}</span>
                    </td>
                    <td>
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/patients/${patient.id}`}
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-brand-700 transition hover:bg-brand-50"
                        >
                          {t(locale, 'patients.details')}
                        </Link>
                        <Link
                          href={`/appointments/new?patientId=${patient.id}`}
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-ink-700 transition hover:bg-slate-50"
                        >
                          {ar ? 'حجز' : 'Book'}
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
          <span>
            {ar
              ? `عرض ${startIdx} إلى ${endIdx} من ${meta.total || visibleRows.length} مريض`
              : `Showing ${startIdx} to ${endIdx} of ${meta.total || visibleRows.length} patients`}
          </span>
        </div>
        <Pagination page={meta.page} totalPages={meta.totalPages} basePath="/patients" query={{ search: search || undefined, gender: genderFilter || undefined }} />
      </Card>
    </div>
  );
}
