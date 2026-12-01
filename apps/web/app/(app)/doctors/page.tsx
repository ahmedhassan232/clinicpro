import Link from 'next/link';
import { getLocale, t } from '@/lib/i18n';
import { apiFetch, ApiError } from '@/lib/api';
import { formatMoney, getInitials } from '@/lib/format';
import { Card, EmptyState, PageHeader, StatCard, TableWrap } from '@/components/ui';
import { createDoctorAction } from '@/app/actions/directory';
import { ActionForm } from '@/components/action-form';

interface DoctorRow {
  id: string;
  fullName: string;
  phone: string | null;
  consultationFee: string | null;
  durationMinutes: number;
  isActive: boolean;
  specialties?: Array<{ specialty: { name: string; nameAr?: string | null } }>;
}

export default async function DoctorsPage({
  searchParams,
}: {
  searchParams: { search?: string; active?: string };
}) {
  const locale = getLocale();
  const ar = locale === 'ar';
  const search = searchParams.search?.trim().toLowerCase() ?? '';
  const activeFilter = searchParams.active ?? '';

  let doctors: DoctorRow[] = [];
  let error: string | null = null;
  try {
    doctors = await apiFetch<DoctorRow[]>('/doctors?pageSize=100');
  } catch (err) {
    error = err instanceof ApiError ? err.message : t(locale, 'common.error');
  }

  const visibleDoctors = doctors.filter((doc) => {
    if (activeFilter === 'active' && !doc.isActive) return false;
    if (activeFilter === 'inactive' && doc.isActive) return false;
    if (search) {
      const hay = `${doc.fullName} ${doc.phone ?? ''} ${(doc.specialties ?? []).map((s) => s.specialty.name).join(' ')}`.toLowerCase();
      if (!hay.includes(search)) return false;
    }
    return true;
  });

  const activeCount = doctors.filter((d) => d.isActive).length;

  return (
    <div className="space-y-5">
      <PageHeader
        breadcrumb={ar ? 'الرئيسية › الأطباء' : 'Home › Doctors'}
        title={ar ? 'إدارة الأطباء' : t(locale, 'doctors.title')}
        subtitle={ar ? 'أطباء العيادة والتخصصات وجداول العمل' : 'Clinic doctors, specialties, and schedules'}
      />

      {error ? (
        <div className="alert-error" role="alert">
          {error}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label={ar ? 'إجمالي الأطباء' : 'Total Doctors'} value={String(doctors.length)} tone="brand" />
        <StatCard label={ar ? 'الأطباء المتاحون' : 'Available Doctors'} value={String(activeCount)} tone="emerald" />
        <StatCard label={ar ? 'غير متاح' : 'Unavailable'} value={String(doctors.length - activeCount)} tone="slate" />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="space-y-4 xl:col-span-8">
          <div className="card p-4">
            <form className="flex flex-wrap items-center gap-3" action="/doctors" method="get">
              <input
                type="search"
                name="search"
                defaultValue={searchParams.search ?? ''}
                placeholder={ar ? 'ابحث باسم الطبيب أو التخصص...' : 'Search by doctor name or specialty...'}
                className="input min-w-[200px] flex-1 bg-slate-50/70"
              />
              <select name="active" defaultValue={activeFilter} className="input w-40 bg-slate-50/70">
                <option value="">{ar ? 'جميع الحالات' : 'All statuses'}</option>
                <option value="active">{ar ? 'متاح' : 'Available'}</option>
                <option value="inactive">{ar ? 'غير متاح' : 'Unavailable'}</option>
              </select>
              <button type="submit" className="btn-secondary rounded-xl">
                {t(locale, 'common.search')}
              </button>
              {search || activeFilter ? (
                <Link href="/doctors" className="btn-secondary rounded-xl text-xs">
                  {ar ? 'مسح' : 'Clear'}
                </Link>
              ) : null}
            </form>
          </div>

          <Card title={ar ? 'قائمة الأطباء' : t(locale, 'doctors.title')}>
            {visibleDoctors.length === 0 ? (
              <EmptyState message={t(locale, 'common.empty')} />
            ) : (
              <TableWrap>
                <table className="table">
                  <thead>
                    <tr>
                      <th className="w-10">#</th>
                      <th>{t(locale, 'common.name')}</th>
                      <th>{ar ? 'التخصص' : 'Specialty'}</th>
                      <th>{t(locale, 'common.phone')}</th>
                      <th>{t(locale, 'doctors.fee')}</th>
                      <th>{t(locale, 'doctors.duration')}</th>
                      <th>{t(locale, 'common.status')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleDoctors.map((doctor, idx) => {
                      const specialty = doctor.specialties?.[0]?.specialty;
                      return (
                        <tr key={doctor.id} className="hover:bg-slate-50/70">
                          <td className="text-xs text-slate-400">{idx + 1}</td>
                          <td>
                            <div className="flex items-center gap-2.5">
                              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-violet-50 text-xs font-bold text-violet-700">
                                {getInitials(doctor.fullName)}
                              </span>
                              <span className="font-semibold text-ink-900">{doctor.fullName}</span>
                            </div>
                          </td>
                          <td className="text-xs text-slate-600">
                            {specialty ? (ar ? specialty.nameAr || specialty.name : specialty.name) : ar ? 'طب عام' : 'General'}
                          </td>
                          <td dir="ltr" className="text-start text-slate-600">{doctor.phone ?? '-'}</td>
                          <td className="font-medium text-ink-900">
                            {doctor.consultationFee ? formatMoney(doctor.consultationFee, locale) : '-'}
                          </td>
                          <td className="text-slate-600">
                            {doctor.durationMinutes} {ar ? 'د' : 'm'}
                          </td>
                          <td>
                            <span className={doctor.isActive ? 'badge-success' : 'badge-danger'}>
                              {doctor.isActive ? (ar ? 'متاح' : 'Available') : ar ? 'غير متاح' : 'Unavailable'}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </TableWrap>
            )}
          </Card>
        </div>

        <div className="xl:col-span-4">
          <Card title={ar ? 'إضافة طبيب جديد' : t(locale, 'doctors.new')}>
            <ActionForm
              action={createDoctorAction}
              columns={1}
              submitLabel={t(locale, 'common.create')}
              fields={[
                { name: 'fullName', label: t(locale, 'common.name'), required: true, placeholder: ar ? 'د. أحمد محمد' : 'Dr. Ahmed Mohamed' },
                { name: 'phone', label: t(locale, 'common.phone'), type: 'tel', dir: 'ltr', placeholder: '01xxxxxxxxx' },
                { name: 'consultationFee', label: t(locale, 'doctors.fee'), type: 'number', min: 0, step: '0.01', placeholder: '300' },
                { name: 'durationMinutes', label: t(locale, 'doctors.duration'), type: 'number', min: 5, defaultValue: '20' },
              ]}
            />
          </Card>
        </div>
      </div>
    </div>
  );
}
