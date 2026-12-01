import Link from 'next/link';
import { getLocale, t } from '@/lib/i18n';
import { apiFetch, apiFetchEnvelope, ApiError } from '@/lib/api';
import { formatDateOnly, formatMoney, formatRelativeTime, formatTimeOnly, getInitials, statusLabel, statusTone } from '@/lib/format';
import { EmptyState } from '@/components/ui';
import {
  AppointmentsOverviewCard,
  KpiSparkCard,
  QuickActionsCard,
  type DailySeriesPoint,
  type QuickActionItem,
} from '@/components/dashboard-widgets';

interface MeResponse {
  user: { id: string; fullName: string };
  tenant: { clinicName: string | null } | null;
}

interface DashboardResponse {
  totals: {
    totalPatients: number;
    newPatientsMonth: number;
    appointmentsToday: number;
    revenueToday: string;
    revenueMonth: string;
    outstanding: string;
    expensesMonth: string;
  };
  recentAppointments: Array<{
    id: string;
    startsAt: string;
    status: string;
    reason?: string | null;
    patient?: { id?: string; fullName: string } | null;
    doctor?: { id?: string; fullName: string } | null;
  }>;
}

interface AppointmentsReportResponse {
  byStatus: Array<{ status: string; _count: number }>;
  total: number;
  attendanceRate: number;
  noShowRate: number;
}

interface PatientRow {
  id: string;
  mrn: string;
  fullName: string;
  phone: string | null;
  gender: string | null;
  dateOfBirth: string | null;
  createdAt: string;
}

interface AppointmentRow {
  id: string;
  startsAt: string;
  endsAt: string;
  status: string;
  reason?: string | null;
  patient?: { id: string; fullName: string } | null;
  doctor?: { id: string; fullName: string } | null;
}

interface DoctorRow {
  id: string;
  fullName: string;
  title?: string | null;
  consultationFee: string | null;
  durationMinutes: number;
  isActive: boolean;
  specialties?: Array<{ specialty: { name: string; nameAr?: string | null } }>;
}

interface AuditRow {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  createdAt: string;
  actor?: { fullName: string } | null;
}

const CAIRO_DATE_FMT = new Intl.DateTimeFormat('en-CA', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  timeZone: 'Africa/Cairo',
});

function cairoDayKey(date: string | Date): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return '';
  return CAIRO_DATE_FMT.format(d);
}

function dotTone(status: string): string {
  switch (status) {
    case 'CONFIRMED':
    case 'COMPLETED':
      return 'bg-emerald-500';
    case 'CHECKED_IN':
    case 'IN_PROGRESS':
      return 'bg-brand-500';
    case 'CANCELLED':
    case 'NO_SHOW':
      return 'bg-rose-500';
    default:
      return 'bg-amber-400';
  }
}

function activityMeta(action: string, entityType: string, locale: 'ar' | 'en') {
  const arMap: Record<string, { title: string; tone: string }> = {
    'patient.create': { title: 'تسجيل مريض جديد', tone: 'bg-emerald-50 text-emerald-600' },
    'patient.update': { title: 'تحديث بيانات مريض', tone: 'bg-sky-50 text-sky-600' },
    'appointment.create': { title: 'حجز موعد جديد', tone: 'bg-sky-50 text-sky-600' },
    'appointment.check_in': { title: 'تسجيل حضور مريض', tone: 'bg-teal-50 text-teal-600' },
    'appointment.complete': { title: 'إتمام موعد كشف', tone: 'bg-emerald-50 text-emerald-600' },
    'appointment.cancel': { title: 'إلغاء موعد', tone: 'bg-rose-50 text-rose-600' },
    'invoice.create': { title: 'إصدار فاتورة جديدة', tone: 'bg-amber-50 text-amber-600' },
    'payment.create': { title: 'تحصيل دفعة مالية', tone: 'bg-emerald-50 text-emerald-600' },
    'encounter.create': { title: 'بدء زيارة طبية', tone: 'bg-violet-50 text-violet-600' },
    'prescription.create': { title: 'إصدار وصفة طبية', tone: 'bg-amber-50 text-amber-600' },
  };
  const enMap: Record<string, { title: string; tone: string }> = {
    'patient.create': { title: 'New patient registered', tone: 'bg-emerald-50 text-emerald-600' },
    'patient.update': { title: 'Patient profile updated', tone: 'bg-sky-50 text-sky-600' },
    'appointment.create': { title: 'New appointment scheduled', tone: 'bg-sky-50 text-sky-600' },
    'appointment.check_in': { title: 'Patient checked in', tone: 'bg-teal-50 text-teal-600' },
    'appointment.complete': { title: 'Appointment completed', tone: 'bg-emerald-50 text-emerald-600' },
    'appointment.cancel': { title: 'Appointment cancelled', tone: 'bg-rose-50 text-rose-600' },
    'invoice.create': { title: 'Invoice issued', tone: 'bg-amber-50 text-amber-600' },
    'payment.create': { title: 'Payment received', tone: 'bg-emerald-50 text-emerald-600' },
    'encounter.create': { title: 'Encounter started', tone: 'bg-violet-50 text-violet-600' },
    'prescription.create': { title: 'Prescription created', tone: 'bg-amber-50 text-amber-600' },
  };
  const entry = (locale === 'ar' ? arMap : enMap)[action];
  if (entry) return entry;
  return {
    title: `${entityType} (${action})`,
    tone: 'bg-slate-100 text-slate-600',
  };
}

const AVATAR_TONES = [
  'bg-sky-100 text-sky-700',
  'bg-emerald-100 text-emerald-700',
  'bg-violet-100 text-violet-700',
  'bg-amber-100 text-amber-700',
  'bg-rose-100 text-rose-700',
];

export default async function DashboardPage() {
  const locale = getLocale();

  const [meRes, dashRes, apptReportRes, patientsRes, appointmentsRes, doctorsRes, auditRes] = await Promise.allSettled([
    apiFetch<MeResponse>('/auth/me'),
    apiFetch<DashboardResponse>('/reports/dashboard'),
    apiFetch<AppointmentsReportResponse>('/reports/appointments'),
    apiFetchEnvelope<PatientRow[]>('/patients?page=1&pageSize=5'),
    apiFetchEnvelope<AppointmentRow[]>('/appointments?page=1&pageSize=60'),
    apiFetch<DoctorRow[]>('/doctors?pageSize=20'),
    apiFetchEnvelope<AuditRow[]>('/audit-logs?page=1&pageSize=5'),
  ]);

  const me = meRes.status === 'fulfilled' ? meRes.value : null;
  const dash = dashRes.status === 'fulfilled' ? dashRes.value : null;
  const dashError =
    dashRes.status === 'rejected'
      ? dashRes.reason instanceof ApiError
        ? dashRes.reason.message
        : t(locale, 'common.error')
      : null;

  const apptReport = apptReportRes.status === 'fulfilled' ? apptReportRes.value : null;
  const recentPatients = patientsRes.status === 'fulfilled' ? patientsRes.value.data : [];
  const allAppointments = appointmentsRes.status === 'fulfilled' ? appointmentsRes.value.data : [];
  const doctors = doctorsRes.status === 'fulfilled' ? doctorsRes.value : [];
  const auditLogs = auditRes.status === 'fulfilled' ? auditRes.value.data : [];

  const todayKey = cairoDayKey(new Date());
  const todaysAppointments = allAppointments
    .filter((appt) => cairoDayKey(appt.startsAt) === todayKey)
    .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime())
    .slice(0, 6);

  const displayAppointments =
    todaysAppointments.length > 0
      ? todaysAppointments
      : (dash?.recentAppointments ?? []).slice(0, 5);

  const dayLabelFmt = new Intl.DateTimeFormat(locale === 'ar' ? 'ar-EG' : 'en-US', {
    weekday: 'short',
    timeZone: 'Africa/Cairo',
  });

  const dayCounts = new Map<string, number>();
  for (const appt of allAppointments) {
    const key = cairoDayKey(appt.startsAt);
    if (key) dayCounts.set(key, (dayCounts.get(key) ?? 0) + 1);
  }

  const weeklySeries: DailySeriesPoint[] = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    const d = new Date(Date.now() - offset * 86_400_000);
    const key = cairoDayKey(d);
    weeklySeries.push({
      label: dayLabelFmt.format(d),
      count: dayCounts.get(key) ?? 0,
    });
  }

  const totalAppointments = apptReport?.total ?? allAppointments.length;
  const completedCount = apptReport?.byStatus.find((s) => s.status === 'COMPLETED')?._count ?? 0;
  const cancelledCount = apptReport?.byStatus.find((s) => s.status === 'CANCELLED')?._count ?? 0;
  const noShowCount = apptReport?.byStatus.find((s) => s.status === 'NO_SHOW')?._count ?? 0;

  const activeDoctorsCount = doctors.filter((d) => d.isActive).length;

  const todayDisplay = new Intl.DateTimeFormat(locale === 'ar' ? 'ar-EG' : 'en-US', {
    dateStyle: 'long',
    timeZone: 'Africa/Cairo',
  }).format(new Date());

  const quickActions: QuickActionItem[] = [
    {
      href: '/patients/new',
      title: locale === 'ar' ? 'مريض جديد' : 'New Patient',
      subtitle: locale === 'ar' ? 'تسجيل ملف مريض جديد' : 'Add a new patient to the system',
      tone: 'teal',
      icon: (
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
          <circle cx="8.5" cy="7" r="4" />
          <path d="M20 8v6M23 11h-6" />
        </svg>
      ),
    },
    {
      href: '/appointments/new',
      title: locale === 'ar' ? 'حجز موعد' : 'Schedule Appointment',
      subtitle: locale === 'ar' ? 'إضافة حجز جديد للمريض' : 'Book a new appointment',
      tone: 'blue',
      icon: (
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <rect x="3" y="4" width="18" height="18" rx="2" />
          <path d="M16 2v4M8 2v4M3 10h18M12 14v4M10 16h4" />
        </svg>
      ),
    },
    {
      href: '/invoices/new',
      title: locale === 'ar' ? 'فاتورة جديدة' : 'New Invoice',
      subtitle: locale === 'ar' ? 'إصدار فاتورة وتحصيل رسوم' : 'Create and issue an invoice',
      tone: 'purple',
      icon: (
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <path d="M14 2v6h6M9 15h6M9 11h2" />
        </svg>
      ),
    },
    {
      href: '/reception',
      title: locale === 'ar' ? 'مكتب الاستقبال' : 'Reception Desk',
      subtitle: locale === 'ar' ? 'متابعة الحضور وقائمة الانتظار' : 'Check-in & waiting queue',
      tone: 'amber',
      icon: (
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" />
          <rect x="9" y="3" width="6" height="4" rx="1" />
          <path d="M9 12h6M9 16h4" />
        </svg>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Welcome bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink-900">
            {locale === 'ar' ? `مرحبًا بعودتك، ${me?.user.fullName ?? ''}` : `Welcome back, ${me?.user.fullName ?? ''}`}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {locale === 'ar' ? 'إليك ملخص ما يحدث في عيادتك اليوم.' : "Here's what's happening with your clinic today."}
          </p>
        </div>
        <div className="inline-flex items-center gap-2 self-start rounded-xl border border-slate-200/90 bg-white px-3.5 py-2 text-xs font-medium text-ink-700 shadow-sm sm:self-auto">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className="text-slate-400" aria-hidden>
            <rect x="3" y="4" width="18" height="18" rx="2" />
            <path d="M16 2v4M8 2v4M3 10h18" />
          </svg>
          <span>{todayDisplay}</span>
        </div>
      </div>

      {dashError ? (
        <div className="alert-error" role="alert">
          {dashError}
        </div>
      ) : null}

      {/* Row 1: 4 KPI sparkline cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiSparkCard
          accent="blue"
          label={t(locale, 'dashboard.totalPatients')}
          value={String(dash?.totals.totalPatients ?? recentPatients.length)}
          sublabel={
            locale === 'ar'
              ? `+${dash?.totals.newPatientsMonth ?? 0} مريض جديد هذا الشهر`
              : `+${dash?.totals.newPatientsMonth ?? 0} new this month`
          }
          series={[12, 18, 15, 22, 19, 26, Math.max(dash?.totals.totalPatients ?? 24, 6)]}
          icon={
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
          }
        />

        <KpiSparkCard
          accent="emerald"
          label={t(locale, 'dashboard.appointmentsToday')}
          value={String(dash?.totals.appointmentsToday ?? todaysAppointments.length)}
          sublabel={
            locale === 'ar'
              ? `${totalAppointments} إجمالي المواعيد المسجلة`
              : `${totalAppointments} total appointments`
          }
          series={weeklySeries.map((item) => item.count + 1)}
          icon={
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <rect x="3" y="4" width="18" height="18" rx="2" />
              <path d="M16 2v4M8 2v4M3 10h18M9 16l2 2 4-4" />
            </svg>
          }
        />

        <KpiSparkCard
          accent="purple"
          label={t(locale, 'nav.doctors')}
          value={String(activeDoctorsCount || doctors.length)}
          sublabel={
            locale === 'ar'
              ? `${doctors.length} طبيب مسجل في العيادة`
              : `${doctors.length} registered doctors`
          }
          series={[3, 4, 4, 5, 5, 6, Math.max(doctors.length, 4)]}
          icon={
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M4.8 2.3A.3.3 0 1 0 5 2H4a2 2 0 0 0-2 2v5a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6V4a2 2 0 0 0-2-2h-1a.2.2 0 1 0 .3.3" />
              <path d="M8 15v1a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6v-4" />
              <circle cx="20" cy="10" r="2" />
            </svg>
          }
        />

        <KpiSparkCard
          accent="amber"
          label={t(locale, 'dashboard.revenueMonth')}
          value={formatMoney(dash?.totals.revenueMonth ?? '0', locale)}
          sublabel={
            locale === 'ar'
              ? `اليوم: ${formatMoney(dash?.totals.revenueToday ?? '0', locale)} • مستحق: ${formatMoney(dash?.totals.outstanding ?? '0', locale)}`
              : `Today: ${formatMoney(dash?.totals.revenueToday ?? '0', locale)} • Due: ${formatMoney(dash?.totals.outstanding ?? '0', locale)}`
          }
          series={[4, 7, 5, 9, 8, 12, 10]}
          icon={
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <path d="M14 2v6h6M8 13h8M8 17h5" />
            </svg>
          }
        />
      </div>

      {/* Row 2: Today's Appointments | Appointments Overview Chart | Quick Actions */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Today's Appointments */}
        <section className="card flex flex-col lg:col-span-5 xl:col-span-4">
          <div className="flex items-center justify-between gap-3 px-5 pt-5">
            <div>
              <h2 className="text-base font-semibold text-ink-900">
                {todaysAppointments.length > 0
                  ? locale === 'ar'
                    ? 'مواعيد اليوم'
                    : "Today's Appointments"
                  : t(locale, 'dashboard.recentAppointments')}
              </h2>
            </div>
            <Link href="/appointments" className="text-xs font-semibold text-brand-600 hover:underline">
              {locale === 'ar' ? 'عرض الكل' : 'View all'}
            </Link>
          </div>
          <div className="flex-1 px-5 py-4">
            {displayAppointments.length === 0 ? (
              <EmptyState
                message={t(locale, 'common.empty')}
                action={
                  <Link href="/appointments/new" className="btn-primary btn-sm">
                    {t(locale, 'appointments.new')}
                  </Link>
                }
              />
            ) : (
              <ul className="divide-y divide-slate-100">
                {displayAppointments.map((appt) => (
                  <li key={appt.id} className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1">
                    <div className="flex min-w-0 items-center gap-3">
                      <span dir="ltr" className="w-16 shrink-0 text-xs font-medium text-slate-500">
                        {formatTimeOnly(appt.startsAt, locale)}
                      </span>
                      <span className={`h-2 w-2 shrink-0 rounded-full ${dotTone(appt.status)}`} aria-hidden />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-ink-900">{appt.patient?.fullName ?? '-'}</p>
                        <p className="truncate text-xs text-slate-500">
                          {appt.reason || appt.doctor?.fullName || '-'}
                        </p>
                      </div>
                    </div>
                    <span className={`${statusTone(appt.status)} shrink-0`}>{statusLabel(appt.status, locale)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        {/* Appointments Overview */}
        <div className="lg:col-span-7 xl:col-span-5">
          <AppointmentsOverviewCard
            title={locale === 'ar' ? 'نظرة عامة على المواعيد' : 'Appointments Overview'}
            rangeLabel={locale === 'ar' ? 'آخر 7 أيام' : 'This Week'}
            series={weeklySeries}
            total={totalAppointments}
            completed={completedCount}
            cancelled={cancelledCount}
            noShow={noShowCount}
            labels={{
              total: locale === 'ar' ? 'إجمالي المواعيد' : 'Total Appointments',
              completed: locale === 'ar' ? 'مكتمل' : 'Completed',
              cancelled: locale === 'ar' ? 'ملغي' : 'Cancelled',
              noShow: locale === 'ar' ? 'لم يحضر' : 'No Show',
            }}
          />
        </div>

        {/* Quick Actions */}
        <div className="lg:col-span-12 xl:col-span-3">
          <QuickActionsCard title={locale === 'ar' ? 'إجراءات سريعة' : 'Quick Actions'} items={quickActions} />
        </div>
      </div>

      {/* Row 3: Recent Patients | Doctor Availability | Recent Activity */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Recent Patients */}
        <section className="card overflow-hidden lg:col-span-12 xl:col-span-5">
          <div className="flex items-center justify-between gap-3 px-5 py-4">
            <h2 className="text-base font-semibold text-ink-900">
              {locale === 'ar' ? 'أحدث المرضى' : 'Recent Patients'}
            </h2>
            <Link href="/patients" className="text-xs font-semibold text-brand-600 hover:underline">
              {locale === 'ar' ? 'عرض الكل' : 'View all'}
            </Link>
          </div>
          {recentPatients.length === 0 ? (
            <EmptyState
              message={t(locale, 'common.empty')}
              action={
                <Link href="/patients/new" className="btn-primary btn-sm">
                  {t(locale, 'patients.new')}
                </Link>
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="table">
                <thead>
                  <tr>
                    <th>{t(locale, 'common.name')}</th>
                    <th>{t(locale, 'patients.gender')}</th>
                    <th>{t(locale, 'common.date')}</th>
                    <th>{t(locale, 'common.phone')}</th>
                    <th>{t(locale, 'patients.mrn')}</th>
                  </tr>
                </thead>
                <tbody>
                  {recentPatients.map((patient, idx) => (
                    <tr key={patient.id} className="hover:bg-slate-50/70">
                      <td>
                        <Link href={`/patients/${patient.id}`} className="flex items-center gap-2.5 font-semibold text-ink-900 hover:text-brand-600">
                          <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${AVATAR_TONES[idx % AVATAR_TONES.length]}`}>
                            {getInitials(patient.fullName)}
                          </span>
                          <span className="truncate">{patient.fullName}</span>
                        </Link>
                      </td>
                      <td className="text-xs text-slate-600">
                        {patient.gender === 'MALE'
                          ? t(locale, 'patients.male')
                          : patient.gender === 'FEMALE'
                            ? t(locale, 'patients.female')
                            : '-'}
                      </td>
                      <td className="whitespace-nowrap text-xs text-slate-500">
                        {formatDateOnly(patient.createdAt, locale)}
                      </td>
                      <td dir="ltr" className="whitespace-nowrap text-start text-xs text-slate-600">
                        {patient.phone ?? '-'}
                      </td>
                      <td>
                        <span className="badge-success font-mono text-[11px]" dir="ltr">
                          {patient.mrn}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Doctor Availability */}
        <section className="card flex flex-col lg:col-span-6 xl:col-span-4">
          <div className="flex items-center justify-between gap-3 px-5 py-4">
            <h2 className="text-base font-semibold text-ink-900">
              {locale === 'ar' ? 'الأطباء المتاحون' : 'Doctor Availability'}
            </h2>
            <Link href="/doctors" className="text-xs font-semibold text-brand-600 hover:underline">
              {locale === 'ar' ? 'عرض الكل' : 'View all'}
            </Link>
          </div>
          <div className="flex-1 px-5 pb-5">
            {doctors.length === 0 ? (
              <EmptyState
                message={t(locale, 'common.empty')}
                action={
                  <Link href="/doctors" className="btn-secondary btn-sm">
                    {t(locale, 'doctors.new')}
                  </Link>
                }
              />
            ) : (
              <ul className="divide-y divide-slate-100">
                {doctors.slice(0, 5).map((doctor, idx) => {
                  const specialty = doctor.specialties?.[0]?.specialty;
                  const specialtyName = locale === 'ar' ? specialty?.nameAr || specialty?.name : specialty?.name;
                  return (
                    <li key={doctor.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold ${AVATAR_TONES[(idx + 1) % AVATAR_TONES.length]}`}>
                          {getInitials(doctor.fullName)}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-ink-900">{doctor.fullName}</p>
                          <p className="truncate text-xs text-slate-500">
                            {specialtyName ?? (locale === 'ar' ? `مدة الكشف ${doctor.durationMinutes} د` : `${doctor.durationMinutes} min consult`)}
                          </p>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2.5">
                        <span className={doctor.isActive ? 'badge-success' : 'badge-muted'}>
                          {doctor.isActive ? (locale === 'ar' ? 'متاح' : 'Available') : locale === 'ar' ? 'غير متاح' : 'Inactive'}
                        </span>
                        <span className="hidden text-xs font-medium text-slate-500 sm:inline">
                          {doctor.consultationFee ? formatMoney(doctor.consultationFee, locale) : '-'}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>

        {/* Recent Activity */}
        <section className="card flex flex-col lg:col-span-6 xl:col-span-3">
          <div className="flex items-center justify-between gap-3 px-5 py-4">
            <h2 className="text-base font-semibold text-ink-900">
              {locale === 'ar' ? 'النشاط الأخير' : 'Recent Activity'}
            </h2>
            <Link href="/audit" className="text-xs font-semibold text-brand-600 hover:underline">
              {locale === 'ar' ? 'عرض الكل' : 'View all'}
            </Link>
          </div>
          <div className="flex-1 px-5 pb-5">
            {auditLogs.length === 0 ? (
              <EmptyState message={t(locale, 'common.empty')} />
            ) : (
              <ul className="space-y-3.5">
                {auditLogs.map((log) => {
                  const meta = activityMeta(log.action, log.entityType, locale);
                  return (
                    <li key={log.id} className="flex items-start justify-between gap-2.5">
                      <div className="flex min-w-0 items-start gap-2.5">
                        <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${meta.tone}`}>
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                            <circle cx="12" cy="12" r="9" />
                            <path d="M12 8v4l2.5 2.5" />
                          </svg>
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-ink-900">{meta.title}</p>
                          <p className="truncate text-[11px] text-slate-500">
                            {log.actor?.fullName ?? log.entityType}
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 whitespace-nowrap text-[11px] text-slate-400">
                        {formatRelativeTime(log.createdAt, locale)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>
      </div>

      {/* Subtle footer */}
      <footer className="flex flex-col items-center justify-between gap-2 border-t border-slate-200/80 pt-4 text-xs text-slate-400 sm:flex-row">
        <p>© {new Date().getFullYear()} {t(locale, 'appName')} — {me?.tenant?.clinicName ?? t(locale, 'tagline')}</p>
        <div className="flex items-center gap-4">
          <Link href="/reports" className="hover:text-ink-700">{t(locale, 'nav.reports')}</Link>
          <Link href="/settings" className="hover:text-ink-700">{t(locale, 'nav.settings')}</Link>
          <Link href="/subscription" className="hover:text-ink-700">{t(locale, 'nav.subscription')}</Link>
        </div>
      </footer>
    </div>
  );
}
