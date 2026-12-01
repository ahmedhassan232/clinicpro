import { getLocale, t } from '@/lib/i18n';
import { apiFetch, ApiError } from '@/lib/api';
import { formatMoney, statusLabel } from '@/lib/format';
import { Card, EmptyState, PageHeader, StatCard, TableWrap } from '@/components/ui';

interface RevenueResponse {
  total: string;
  byMethod: Array<{ method: string; _sum: { amount: string | null }; _count: number }>;
}
interface AppointmentsReport {
  total: number;
  attendanceRate: number;
  noShowRate: number;
  byStatus: Array<{ status: string; _count: number }>;
}
interface DoctorReport {
  id: string;
  fullName: string;
  appointments: number;
  encounters: number;
  prescriptions: number;
}
interface BranchReport {
  id: string;
  name: string;
  appointments: number;
  invoices: number;
  revenue: string;
}

const DONUT_COLORS = ['#2563eb', '#10b981', '#8b5cf6', '#f59e0b', '#ec4899'];

export default async function ReportsPage() {
  const locale = getLocale();
  const ar = locale === 'ar';

  let revenue: RevenueResponse | null = null;
  let appointments: AppointmentsReport | null = null;
  let doctors: DoctorReport[] = [];
  let branches: BranchReport[] = [];
  let error: string | null = null;

  try {
    [revenue, appointments, doctors, branches] = await Promise.all([
      apiFetch<RevenueResponse>('/reports/revenue'),
      apiFetch<AppointmentsReport>('/reports/appointments'),
      apiFetch<DoctorReport[]>('/reports/doctors'),
      apiFetch<BranchReport[]>('/reports/branches'),
    ]);
  } catch (err) {
    error = err instanceof ApiError ? err.message : t(locale, 'common.error');
  }

  const totalRevenueNum = Number(revenue?.total ?? 0) || 1;
  const totalApptsNum = appointments?.total || 1;
  const methods = revenue?.byMethod ?? [];
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  let offsetAccum = 0;

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb={ar ? 'الرئيسية › التقارير والتحليلات' : 'Home › Reports & Analytics'}
        title={ar ? 'التقارير والتحليلات' : t(locale, 'reports.title')}
        subtitle={ar ? 'مؤشرات الأداء المالي والطبي والتشغيلي' : 'Financial, clinical, and operational performance metrics'}
      />

      {error ? (
        <div className="alert-error" role="alert">
          {error}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label={ar ? 'إجمالي الإيرادات' : t(locale, 'common.total')} value={formatMoney(revenue?.total ?? '0', locale)} tone="emerald" />
        <StatCard label={ar ? 'إجمالي المواعيد' : 'Total appointments'} value={String(appointments?.total ?? 0)} tone="brand" />
        <StatCard label={t(locale, 'reports.attendance')} value={`${appointments?.attendanceRate ?? 0}%`} tone="violet" />
        <StatCard label={t(locale, 'reports.noShow')} value={`${appointments?.noShowRate ?? 0}%`} tone="amber" />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card title={t(locale, 'reports.revenueByMethod')}>
          {methods.length === 0 ? (
            <EmptyState message={t(locale, 'common.empty')} />
          ) : (
            <div className="flex flex-col items-center gap-6 sm:flex-row">
              <div className="relative h-40 w-40 shrink-0">
                <svg viewBox="0 0 150 150" className="h-full w-full -rotate-90" aria-hidden>
                  <circle cx="75" cy="75" r={radius} fill="none" stroke="#f1f5f9" strokeWidth="18" />
                  {methods.map((row, idx) => {
                    const amount = Number(row._sum.amount ?? 0);
                    const segLen = (amount / totalRevenueNum) * circumference;
                    const dashArray = `${segLen} ${circumference - segLen}`;
                    const dashOffset = -offsetAccum;
                    offsetAccum += segLen;
                    return (
                      <circle
                        key={row.method}
                        cx="75"
                        cy="75"
                        r={radius}
                        fill="none"
                        stroke={DONUT_COLORS[idx % DONUT_COLORS.length]}
                        strokeWidth="18"
                        strokeDasharray={dashArray}
                        strokeDashoffset={dashOffset}
                      />
                    );
                  })}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-[10px] font-medium text-slate-400">{ar ? 'الإجمالي' : 'Total'}</span>
                  <span className="text-xs font-extrabold text-ink-900">{formatMoney(revenue?.total ?? '0', locale)}</span>
                </div>
              </div>

              <div className="w-full flex-1 space-y-3">
                {methods.map((row, idx) => {
                  const amount = Number(row._sum.amount ?? 0);
                  const pct = Math.min(100, Math.round((amount / totalRevenueNum) * 100));
                  return (
                    <div key={row.method} className="flex items-center justify-between gap-2 text-sm">
                      <span className="flex items-center gap-2 font-medium text-ink-800">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: DONUT_COLORS[idx % DONUT_COLORS.length] }} />
                        {row.method} ({pct}%)
                      </span>
                      <span className="font-bold text-ink-900">{formatMoney(amount, locale)}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </Card>

        <Card title={ar ? 'توزيع حالات المواعيد' : 'Appointments by status'}>
          {(appointments?.byStatus ?? []).length === 0 ? (
            <EmptyState message={t(locale, 'common.empty')} />
          ) : (
            <div className="space-y-3">
              {(appointments?.byStatus ?? []).map((row) => {
                const pct = Math.min(100, Math.round((row._count / totalApptsNum) * 100));
                return (
                  <div key={row.status} className="space-y-1">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium text-ink-800">{statusLabel(row.status, locale)}</span>
                      <span className="font-bold text-ink-900">
                        {row._count} <span className="text-xs font-normal text-slate-400">({pct}%)</span>
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div className="h-full rounded-full bg-emerald-500" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <Card title={t(locale, 'reports.topDoctors')}>
          {doctors.length === 0 ? (
            <EmptyState message={t(locale, 'common.empty')} />
          ) : (
            <TableWrap>
              <table className="table">
                <thead>
                  <tr>
                    <th>{t(locale, 'common.name')}</th>
                    <th>{t(locale, 'nav.appointments')}</th>
                    <th>{t(locale, 'nav.encounters')}</th>
                    <th>{t(locale, 'nav.prescriptions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {doctors.map((doctor) => (
                    <tr key={doctor.id} className="hover:bg-slate-50/70">
                      <td className="font-semibold text-ink-900">{doctor.fullName}</td>
                      <td>{doctor.appointments}</td>
                      <td>{doctor.encounters}</td>
                      <td>{doctor.prescriptions}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrap>
          )}
        </Card>

        <Card title={t(locale, 'reports.branches')}>
          {branches.length === 0 ? (
            <EmptyState message={t(locale, 'common.empty')} />
          ) : (
            <TableWrap>
              <table className="table">
                <thead>
                  <tr>
                    <th>{t(locale, 'common.name')}</th>
                    <th>{t(locale, 'nav.appointments')}</th>
                    <th>{t(locale, 'nav.invoices')}</th>
                    <th>{ar ? 'الإيرادات' : 'Revenue'}</th>
                  </tr>
                </thead>
                <tbody>
                  {branches.map((branch) => (
                    <tr key={branch.id} className="hover:bg-slate-50/70">
                      <td className="font-semibold text-ink-900">{branch.name}</td>
                      <td>{branch.appointments}</td>
                      <td>{branch.invoices}</td>
                      <td className="font-bold text-emerald-700">{formatMoney(branch.revenue, locale)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrap>
          )}
        </Card>
      </div>
    </div>
  );
}
