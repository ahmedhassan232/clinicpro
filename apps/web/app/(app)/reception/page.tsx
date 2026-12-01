import Link from 'next/link';
import { getLocale, t } from '@/lib/i18n';
import { apiFetch, apiFetchEnvelope, ApiError } from '@/lib/api';
import { formatDateTime, formatMoney, statusLabel, statusTone } from '@/lib/format';
import { Card, EmptyState, PageHeader, StatCard, TableWrap } from '@/components/ui';
import { StatusActions } from '../appointments/status-actions';

interface AppointmentRow {
  id: string;
  startsAt: string;
  status: string;
  patient?: { id: string; fullName: string; phone: string | null } | null;
  doctor?: { fullName: string } | null;
}

interface WaitingRow {
  id: string;
  position: number;
  status: string;
  patient?: { fullName: string; phone: string | null } | null;
}

interface InvoiceRow {
  id: string;
  number: string;
  balance: string;
  status: string;
  patient?: { fullName: string } | null;
}

export default async function ReceptionPage() {
  const locale = getLocale();
  const today = new Date();
  const dateParam = today.toISOString().slice(0, 10);

  let todayAppointments: AppointmentRow[] = [];
  let waiting: WaitingRow[] = [];
  let unpaid: InvoiceRow[] = [];
  let error: string | null = null;

  try {
    const [appointmentsEnvelope, waitingList, invoicesEnvelope] = await Promise.all([
      apiFetchEnvelope<AppointmentRow[]>(`/appointments?date=${dateParam}&pageSize=50`),
      apiFetch<WaitingRow[]>('/appointments/waiting-list'),
      apiFetchEnvelope<InvoiceRow[]>('/invoices?status=PARTIALLY_PAID&pageSize=10'),
    ]);
    todayAppointments = appointmentsEnvelope.data;
    waiting = waitingList;
    unpaid = invoicesEnvelope.data;
  } catch (err) {
    error = err instanceof ApiError ? err.message : t(locale, 'common.error');
  }

  const waitingCount = todayAppointments.filter((a) => ['PENDING', 'CONFIRMED', 'CHECKED_IN'].includes(a.status)).length;
  const completedCount = todayAppointments.filter((a) => a.status === 'COMPLETED').length;

  return (
    <>
      <PageHeader
        title={t(locale, 'nav.reception')}
        subtitle={locale === 'ar' ? 'شاشة الاستقبال: المواعيد، الانتظار والتحصيل' : 'Reception desk: appointments, queue and collection'}
        actions={
          <>
            <Link href="/patients/new" className="btn-secondary btn-sm">
              {t(locale, 'patients.new')}
            </Link>
            <Link href="/appointments/new" className="btn-primary btn-sm">
              {t(locale, 'appointments.new')}
            </Link>
            <Link href="/invoices/new" className="btn-secondary btn-sm">
              {t(locale, 'invoices.new')}
            </Link>
          </>
        }
      />

      {error ? (
        <div className="alert-error mb-4" role="alert">
          {error}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label={locale === 'ar' ? 'مواعيد اليوم' : "Today's appointments"} value={String(todayAppointments.length)} tone="brand" />
        <StatCard label={locale === 'ar' ? 'منتظرون / مؤكدون' : 'Waiting / confirmed'} value={String(waitingCount)} tone="amber" />
        <StatCard label={locale === 'ar' ? 'زيارات مكتملة' : 'Completed visits'} value={String(completedCount)} tone="emerald" />
      </div>

      <div className="mt-6 space-y-6">
        <Card title={locale === 'ar' ? 'مواعيد اليوم' : "Today's appointments"}>
          {todayAppointments.length === 0 ? (
            <EmptyState message={t(locale, 'common.empty')} />
          ) : (
            <TableWrap>
              <table className="table">
                <thead>
                  <tr>
                    <th>{t(locale, 'common.time')}</th>
                    <th>{t(locale, 'appointments.patient')}</th>
                    <th>{t(locale, 'common.phone')}</th>
                    <th>{t(locale, 'appointments.doctor')}</th>
                    <th>{t(locale, 'common.status')}</th>
                    <th>{t(locale, 'common.actions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {todayAppointments.map((appointment) => (
                    <tr key={appointment.id}>
                      <td dir="ltr" className="whitespace-nowrap text-start">{formatDateTime(appointment.startsAt, locale)}</td>
                      <td className="font-medium text-ink-900">
                        {appointment.patient ? (
                          <Link href={`/patients/${appointment.patient.id}`} className="hover:underline">
                            {appointment.patient.fullName}
                          </Link>
                        ) : (
                          '-'
                        )}
                      </td>
                      <td dir="ltr" className="text-start">{appointment.patient?.phone ?? '-'}</td>
                      <td>{appointment.doctor?.fullName ?? '-'}</td>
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
        </Card>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card title={locale === 'ar' ? 'قائمة الانتظار' : 'Waiting list'}>
            {waiting.length === 0 ? (
              <EmptyState message={t(locale, 'common.empty')} />
            ) : (
              <ol className="space-y-2 text-sm">
                {waiting.map((entry) => (
                  <li key={entry.id} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2">
                    <span className="font-medium text-ink-900">
                      #{entry.position} — {entry.patient?.fullName ?? '-'}
                    </span>
                    <span className="text-xs text-ink-500" dir="ltr">{entry.patient?.phone ?? ''}</span>
                  </li>
                ))}
              </ol>
            )}
          </Card>

          <Card title={locale === 'ar' ? 'فواتير بمبالغ متبقية' : 'Invoices with balances'}>
            {unpaid.length === 0 ? (
              <EmptyState message={t(locale, 'common.empty')} />
            ) : (
              <ul className="space-y-2 text-sm">
                {unpaid.map((invoice) => (
                  <li key={invoice.id} className="flex items-center justify-between rounded-lg bg-amber-50 px-3 py-2">
                    <Link href={`/invoices/${invoice.id}`} className="font-medium text-ink-900 hover:underline">
                      {invoice.number} — {invoice.patient?.fullName ?? '-'}
                    </Link>
                    <span className="font-semibold text-rose-600">{formatMoney(invoice.balance, locale)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
