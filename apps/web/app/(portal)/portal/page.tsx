import Link from 'next/link';
import { getLocale, t } from '@/lib/i18n';
import { apiFetch, ApiError } from '@/lib/api';
import { formatDateOnly, formatDateTime, formatMoney, statusLabel, statusTone } from '@/lib/format';
import { Card, EmptyState, ErrorNote, PageHeader, StatCard, TableWrap } from '@/components/ui';
import { cancelPortalAppointmentAction } from '@/app/actions/portal';

interface PortalProfile {
  id: string;
  mrn: string;
  fullName: string;
  dateOfBirth: string | null;
  gender: string;
  clinicId: string;
  clinic: { id: string; name: string; nameAr: string | null; phone: string | null };
}

interface PortalAppointment {
  id: string;
  startsAt: string;
  endsAt: string;
  status: string;
  reason: string | null;
  clinic: { id: string; name: string; nameAr: string | null };
  doctor: { id: string; fullName: string };
  branch: { id: string; name: string } | null;
}

interface PortalPrescription {
  id: string;
  createdAt: string;
  doctor: { fullName: string } | null;
  items: Array<{ id: string; medicationName: string; dosage: string | null; frequency: string | null; duration: string | null }>;
}

interface PortalLabOrder {
  id: string;
  status: string;
  createdAt: string;
  items: Array<{ id: string; testName: string }>;
  results: Array<{ id: string; testName: string; value: string | null; unit: string | null; isAbnormal: boolean }>;
}

interface PortalEncounter {
  id: string;
  status: string;
  chiefComplaint: string | null;
  treatmentPlan: string | null;
  createdAt: string;
  doctor: { fullName: string } | null;
}

interface PortalInvoice {
  id: string;
  number: string;
  status: string;
  total: string;
  paidAmount: string;
  balance: string;
  issuedAt: string | null;
}

interface PortalNotification {
  id: string;
  title: string;
  body: string;
  createdAt: string;
}

export default async function PatientPortalPage() {
  const locale = getLocale();
  const ar = locale === 'ar';

  let profiles: PortalProfile[] = [];
  let error: string | null = null;
  try {
    profiles = await apiFetch<PortalProfile[]>('/portal/me', { scoped: false });
  } catch (err) {
    error = err instanceof ApiError ? err.message : t(locale, 'common.error');
  }

  if (profiles.length === 0 && !error) {
    return (
      <>
        <PageHeader
          title={ar ? 'مرحبًا بك في بوابة المريض' : 'Welcome to the Patient Portal'}
          subtitle={ar ? 'اربط ملفك الطبي لعرض مواعيدك ووصفاتك وفواتيرك' : 'Link your medical file to view appointments, prescriptions and invoices'}
        />
        <Card title={ar ? 'ربط ملفك الطبي' : 'Link your medical record'}>
          <p className="mb-4 text-sm text-ink-600">
            {ar
              ? 'حسابك غير مرتبط بملف مريض حتى الآن. استخدم رقم الملف الطبي (MRN) ورقم الهاتف المسجل بالعيادة لربط ملفك.'
              : 'Your account is not linked to a clinic patient record yet. Link it using your MRN and registered phone number.'}
          </p>
          <Link href="/portal/link" className="btn-primary inline-flex">
            {ar ? 'ربط الملف الطبي الآن' : 'Link medical file'}
          </Link>
        </Card>
      </>
    );
  }

  let appointments: PortalAppointment[] = [];
  let prescriptions: PortalPrescription[] = [];
  let labOrders: PortalLabOrder[] = [];
  let encounters: PortalEncounter[] = [];
  let invoices: PortalInvoice[] = [];
  let notifications: PortalNotification[] = [];

  if (profiles.length > 0) {
    const results = await Promise.allSettled([
      apiFetch<PortalAppointment[]>('/portal/appointments?scope=all', { scoped: false }),
      apiFetch<PortalPrescription[]>('/portal/prescriptions', { scoped: false }),
      apiFetch<PortalLabOrder[]>('/portal/lab-results', { scoped: false }),
      apiFetch<PortalEncounter[]>('/portal/encounters', { scoped: false }),
      apiFetch<PortalInvoice[]>('/portal/invoices', { scoped: false }),
      apiFetch<PortalNotification[]>('/portal/notifications', { scoped: false }),
    ]);
    if (results[0].status === 'fulfilled') appointments = results[0].value;
    if (results[1].status === 'fulfilled') prescriptions = results[1].value;
    if (results[2].status === 'fulfilled') labOrders = results[2].value;
    if (results[3].status === 'fulfilled') encounters = results[3].value;
    if (results[4].status === 'fulfilled') invoices = results[4].value;
    if (results[5].status === 'fulfilled') notifications = results[5].value;
  }

  const upcomingCount = appointments.filter((a) => !['CANCELLED', 'NO_SHOW', 'COMPLETED'].includes(a.status)).length;
  const balanceTotal = invoices.reduce((sum, inv) => sum + Number(inv.balance || 0), 0);

  return (
    <>
      <PageHeader
        title={ar ? 'بوابة المريض' : 'Patient Portal'}
        subtitle={
          profiles[0]
            ? `${profiles[0].fullName} — ${t(locale, 'patients.mrn')}: ${profiles[0].mrn}`
            : undefined
        }
        actions={
          <Link href="/portal/book" className="btn-primary text-sm">
            {ar ? 'حجز موعد جديد' : 'Book appointment'}
          </Link>
        }
      />
      <ErrorNote message={error ?? undefined} />

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label={ar ? 'المواعيد القادمة' : 'Upcoming visits'} value={String(upcomingCount)} tone="brand" />
        <StatCard label={ar ? 'الوصفات الطبية' : 'Prescriptions'} value={String(prescriptions.length)} tone="emerald" />
        <StatCard label={ar ? 'طلبات التحاليل' : 'Lab results'} value={String(labOrders.length)} tone="amber" />
        <StatCard label={ar ? 'الرصيد المستحق' : 'Outstanding balance'} value={formatMoney(balanceTotal, locale)} tone="slate" />
      </div>

      <div className="space-y-6">
        <Card title={ar ? 'العيادات والملفات المرتبطة' : 'Linked clinic profiles'}>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {profiles.map((p) => (
              <div key={p.id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <p className="font-semibold text-ink-900">{ar && p.clinic.nameAr ? p.clinic.nameAr : p.clinic.name}</p>
                <p className="mt-1 text-xs text-ink-500">
                  {p.fullName} • {t(locale, 'patients.mrn')}: <span dir="ltr">{p.mrn}</span>
                </p>
                {p.dateOfBirth ? (
                  <p className="mt-1 text-xs text-ink-500">
                    {t(locale, 'patients.birthDate')}: <span dir="ltr">{formatDateOnly(p.dateOfBirth, locale)}</span>
                  </p>
                ) : null}
              </div>
            ))}
          </div>
        </Card>

        <Card title={ar ? 'مواعيدي' : 'My appointments'}>
          {appointments.length === 0 ? (
            <EmptyState message={t(locale, 'common.empty')} />
          ) : (
            <TableWrap>
              <table className="table">
                <thead>
                  <tr>
                    <th>{t(locale, 'common.date')}</th>
                    <th>{ar ? 'العيادة / الفرع' : 'Clinic / Branch'}</th>
                    <th>{t(locale, 'appointments.doctor')}</th>
                    <th>{t(locale, 'common.status')}</th>
                    <th>{t(locale, 'common.actions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {appointments.map((appt) => (
                    <tr key={appt.id}>
                      <td dir="ltr" className="whitespace-nowrap text-start">{formatDateTime(appt.startsAt, locale)}</td>
                      <td>
                        {ar && appt.clinic.nameAr ? appt.clinic.nameAr : appt.clinic.name}
                        {appt.branch ? ` — ${appt.branch.name}` : ''}
                      </td>
                      <td className="font-medium text-ink-900">{appt.doctor.fullName}</td>
                      <td>
                        <span className={statusTone(appt.status)}>{statusLabel(appt.status, locale)}</span>
                      </td>
                      <td>
                        {!['CANCELLED', 'NO_SHOW', 'COMPLETED'].includes(appt.status) ? (
                          <form action={cancelPortalAppointmentAction}>
                            <input type="hidden" name="appointmentId" value={appt.id} />
                            <button type="submit" className="btn-ghost btn-sm text-rose-600">
                              {t(locale, 'appointments.cancel')}
                            </button>
                          </form>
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

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card title={ar ? 'الوصفات الطبية' : 'Prescriptions'}>
            {prescriptions.length === 0 ? (
              <EmptyState message={t(locale, 'common.empty')} />
            ) : (
              <div className="space-y-3">
                {prescriptions.map((rx) => (
                  <div key={rx.id} className="rounded-xl border border-slate-200 p-4">
                    <div className="flex items-center justify-between text-xs text-ink-500">
                      <span>{rx.doctor?.fullName ?? '-'}</span>
                      <span dir="ltr">{formatDateTime(rx.createdAt, locale)}</span>
                    </div>
                    <ul className="mt-2 space-y-1 text-sm text-ink-800">
                      {rx.items.map((item) => (
                        <li key={item.id}>
                          • <span className="font-medium">{item.medicationName}</span>
                          {item.dosage ? ` (${item.dosage})` : ''}
                          {item.frequency ? ` — ${item.frequency}` : ''}
                          {item.duration ? ` — ${item.duration}` : ''}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card title={ar ? 'نتائج التحاليل' : 'Lab results'}>
            {labOrders.length === 0 ? (
              <EmptyState message={t(locale, 'common.empty')} />
            ) : (
              <div className="space-y-3">
                {labOrders.map((order) => (
                  <div key={order.id} className="rounded-xl border border-slate-200 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-ink-900">
                        {order.items.map((i) => i.testName).join('، ')}
                      </span>
                      <span className={statusTone(order.status)}>{statusLabel(order.status, locale)}</span>
                    </div>
                    {order.results.length > 0 ? (
                      <ul className="mt-2 space-y-1 text-xs text-ink-600">
                        {order.results.map((r) => (
                          <li key={r.id}>
                            {r.testName}: <span className="font-semibold text-ink-900">{r.value ?? '-'} {r.unit ?? ''}</span>
                            {r.isAbnormal ? <span className="ms-2 text-rose-600">({ar ? 'غير طبيعي' : 'Abnormal'})</span> : null}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-2 text-xs text-ink-500">{ar ? 'بانتظار صدور النتائج' : 'Awaiting results'}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card title={ar ? 'سجل الزيارات الطبية' : 'Visit history'}>
            {encounters.length === 0 ? (
              <EmptyState message={t(locale, 'common.empty')} />
            ) : (
              <div className="space-y-3">
                {encounters.map((enc) => (
                  <div key={enc.id} className="rounded-xl border border-slate-200 p-4">
                    <div className="flex items-center justify-between text-xs text-ink-500">
                      <span>{enc.doctor?.fullName ?? '-'}</span>
                      <span dir="ltr">{formatDateTime(enc.createdAt, locale)}</span>
                    </div>
                    <p className="mt-1 text-sm font-medium text-ink-900">{enc.chiefComplaint ?? (ar ? 'زيارة طبية' : 'Medical visit')}</p>
                    {enc.treatmentPlan ? <p className="mt-1 text-xs text-ink-600">{enc.treatmentPlan}</p> : null}
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card title={ar ? 'الفواتير والإشعارات' : 'Invoices & notifications'}>
            {invoices.length === 0 && notifications.length === 0 ? (
              <EmptyState message={t(locale, 'common.empty')} />
            ) : (
              <div className="space-y-4">
                {invoices.length > 0 ? (
                  <TableWrap>
                    <table className="table">
                      <thead>
                        <tr>
                          <th>{t(locale, 'invoices.number')}</th>
                          <th>{t(locale, 'common.total')}</th>
                          <th>{t(locale, 'invoices.balance')}</th>
                          <th>{t(locale, 'common.status')}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {invoices.map((inv) => (
                          <tr key={inv.id}>
                            <td dir="ltr" className="text-start font-mono text-xs">{inv.number}</td>
                            <td>{formatMoney(inv.total, locale)}</td>
                            <td>{formatMoney(inv.balance, locale)}</td>
                            <td><span className={statusTone(inv.status)}>{statusLabel(inv.status, locale)}</span></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </TableWrap>
                ) : null}
                {notifications.slice(0, 5).map((note) => (
                  <div key={note.id} className="rounded-xl bg-slate-50 p-3 text-xs">
                    <p className="font-semibold text-ink-900">{note.title}</p>
                    <p className="mt-0.5 text-ink-600">{note.body}</p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
