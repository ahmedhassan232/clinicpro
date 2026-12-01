import Link from 'next/link';
import { getLocale, t } from '@/lib/i18n';
import { apiFetchEnvelope, ApiError } from '@/lib/api';
import { formatDateTime, formatTimeOnly, getInitials, statusLabel, statusTone } from '@/lib/format';
import { Card, EmptyState, PageHeader, Pagination, TableWrap } from '@/components/ui';
import { StatusActions } from './status-actions';

interface AppointmentRow {
  id: string;
  startsAt: string;
  endsAt: string;
  status: string;
  patient?: { id: string; fullName: string; phone: string | null } | null;
  doctor?: { id: string; fullName: string } | null;
  branch?: { id: string; name: string } | null;
}

export default async function AppointmentsPage({
  searchParams,
}: {
  searchParams: { page?: string; status?: string; date?: string; view?: string };
}) {
  const locale = getLocale();
  const ar = locale === 'ar';
  const page = Number(searchParams.page ?? '1') || 1;
  const status = searchParams.status ?? '';
  const date = searchParams.date ?? '';
  const view = searchParams.view === 'grid' ? 'grid' : 'list';

  let rows: AppointmentRow[] = [];
  let meta = { page: 1, totalPages: 1, total: 0 };
  let error: string | null = null;

  try {
    const query = new URLSearchParams({ page: String(page), pageSize: view === 'grid' ? '50' : '20' });
    if (status) query.set('status', status);
    if (date) query.set('date', date);
    const res = await apiFetchEnvelope<AppointmentRow[]>(`/appointments?${query.toString()}`);
    rows = res.data;
    meta = res.meta ?? meta;
  } catch (err) {
    error = err instanceof ApiError ? err.message : t(locale, 'common.error');
  }

  const statuses = ['PENDING', 'CONFIRMED', 'CHECKED_IN', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'NO_SHOW'];
  const doctorGroups = Array.from(
    rows.reduce((map, appt) => {
      const key = appt.doctor?.id ?? 'unassigned';
      const name = appt.doctor?.fullName ?? (ar ? 'غير محدد' : 'Unassigned');
      const existing = map.get(key) ?? { id: key, name, items: [] as AppointmentRow[] };
      existing.items.push(appt);
      map.set(key, existing);
      return map;
    }, new Map<string, { id: string; name: string; items: AppointmentRow[] }>()).values(),
  );

  const buildHref = (params: Record<string, string | undefined>) => {
    const q = new URLSearchParams();
    if (params.status) q.set('status', params.status);
    if (params.date) q.set('date', params.date);
    if (params.view === 'grid') q.set('view', 'grid');
    const str = q.toString();
    return str ? `/appointments?${str}` : '/appointments';
  };

  return (
    <div className="space-y-5">
      <PageHeader
        breadcrumb={ar ? 'الرئيسية › المواعيد' : 'Home › Appointments'}
        title={ar ? 'إدارة المواعيد' : t(locale, 'appointments.title')}
        subtitle={t(locale, 'appointments.subtitle')}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={buildHref({ status: status || undefined, date: date || undefined, view: view === 'grid' ? undefined : 'grid' })}
              className="btn-secondary btn-sm rounded-xl"
            >
              {view === 'grid' ? (ar ? 'عرض القائمة' : 'List View') : ar ? 'جدول الحجوزات' : 'Schedule Grid'}
            </Link>
            <Link href="/appointments/new" className="btn-primary rounded-xl shadow-sm">
              + {t(locale, 'appointments.new')}
            </Link>
          </div>
        }
      />

      {error ? (
        <div className="alert-error" role="alert">
          {error}
        </div>
      ) : null}

      <div className="card space-y-3 p-4">
        <div className="flex flex-wrap gap-2">
          <Link
            href={buildHref({ date: date || undefined, view })}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
              !status ? 'bg-brand-600 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {t(locale, 'common.all')} ({meta.total || rows.length})
          </Link>
          {statuses.map((value) => (
            <Link
              key={value}
              href={buildHref({ status: value, date: date || undefined, view })}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                status === value ? 'bg-brand-600 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {statusLabel(value, locale)}
            </Link>
          ))}
        </div>

        <form className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3" action="/appointments" method="get">
          {status ? <input type="hidden" name="status" value={status} /> : null}
          {view === 'grid' ? <input type="hidden" name="view" value="grid" /> : null}
          <input type="date" name="date" defaultValue={date} className="input w-44 bg-slate-50/70" dir="ltr" />
          <button type="submit" className="btn-secondary btn-sm rounded-xl">
            {ar ? 'تصفية بالتاريخ' : 'Filter by date'}
          </button>
          {date ? (
            <Link href={buildHref({ status: status || undefined, view })} className="btn-secondary btn-sm rounded-xl">
              {ar ? 'إلغاء التاريخ' : 'Clear date'}
            </Link>
          ) : null}
        </form>
      </div>

      {view === 'grid' ? (
        <Card title={ar ? 'جدول الحجوزات حسب الطبيب' : 'Schedule Grid by Doctor'}>
          {doctorGroups.length === 0 ? (
            <EmptyState
              message={t(locale, 'common.empty')}
              action={
                <Link href="/appointments/new" className="btn-primary btn-sm rounded-xl">
                  {t(locale, 'appointments.new')}
                </Link>
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {doctorGroups.map((group) => (
                <div key={group.id} className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4">
                  <div className="mb-3 flex items-center gap-2.5 border-b border-slate-200/70 pb-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">
                      {getInitials(group.name)}
                    </span>
                    <div>
                      <p className="text-sm font-bold text-ink-900">{group.name}</p>
                      <p className="text-[11px] text-slate-500">
                        {group.items.length} {ar ? 'موعد' : 'appointments'}
                      </p>
                    </div>
                  </div>
                  <div className="space-y-2.5">
                    {group.items.map((appt) => (
                      <div key={appt.id} className="rounded-xl border border-slate-200/70 bg-white p-3 shadow-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-brand-700" dir="ltr">
                            {formatTimeOnly(appt.startsAt, locale)}
                          </span>
                          <span className={statusTone(appt.status)}>{statusLabel(appt.status, locale)}</span>
                        </div>
                        <p className="mt-1.5 text-sm font-semibold text-ink-900">{appt.patient?.fullName ?? '-'}</p>
                        {appt.branch?.name ? <p className="text-[11px] text-slate-500">{appt.branch.name}</p> : null}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      ) : (
        <Card>
          {rows.length === 0 ? (
            <EmptyState
              message={t(locale, 'common.empty')}
              action={
                <Link href="/appointments/new" className="btn-primary btn-sm rounded-xl">
                  {t(locale, 'appointments.new')}
                </Link>
              }
            />
          ) : (
            <TableWrap>
              <table className="table">
                <thead>
                  <tr>
                    <th>{t(locale, 'common.date')}</th>
                    <th>{t(locale, 'appointments.patient')}</th>
                    <th>{t(locale, 'appointments.doctor')}</th>
                    <th>{ar ? 'الفرع' : 'Branch'}</th>
                    <th>{t(locale, 'common.status')}</th>
                    <th>{t(locale, 'common.actions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((appointment) => (
                    <tr key={appointment.id} className="hover:bg-slate-50/70">
                      <td dir="ltr" className="whitespace-nowrap text-start font-medium text-ink-800">
                        {formatDateTime(appointment.startsAt, locale)}
                      </td>
                      <td className="font-semibold text-ink-900">
                        {appointment.patient ? (
                          <Link href={`/patients/${appointment.patient.id}`} className="hover:text-brand-700 hover:underline">
                            {appointment.patient.fullName}
                          </Link>
                        ) : (
                          '-'
                        )}
                      </td>
                      <td>{appointment.doctor?.fullName ?? '-'}</td>
                      <td className="text-xs text-slate-500">{appointment.branch?.name ?? '-'}</td>
                      <td>
                        <span className={statusTone(appointment.status)}>{statusLabel(appointment.status, locale)}</span>
                      </td>
                      <td>
                        <StatusActions
                          appointmentId={appointment.id}
                          status={appointment.status}
                          labels={{
                            checkIn: t(locale, 'appointments.checkIn'),
                            complete: t(locale, 'appointments.complete'),
                            cancel: t(locale, 'appointments.cancel'),
                          }}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrap>
          )}
          <Pagination
            page={meta.page}
            totalPages={meta.totalPages}
            basePath="/appointments"
            query={{ status: status || undefined, date: date || undefined }}
          />
        </Card>
      )}
    </div>
  );
}
