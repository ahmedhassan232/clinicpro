import Link from 'next/link';
import { getLocale, t } from '@/lib/i18n';
import { apiFetch, ApiError } from '@/lib/api';
import { formatMoney, formatTimeOnly } from '@/lib/format';
import { Card, EmptyState, ErrorNote, PageHeader } from '@/components/ui';
import { bookPortalAppointmentAction } from '@/app/actions/portal';

interface PortalProfile {
  clinicId: string;
  clinic: { id: string; name: string; nameAr: string | null };
}

interface PortalDoctor {
  id: string;
  fullName: string;
  title: string | null;
  consultationFee: string | null;
  durationMinutes: number;
}

interface AvailabilityResponse {
  date: string;
  slots: Array<{ startsAt: string; endsAt: string }>;
}

export default async function PortalBookPage({
  searchParams,
}: {
  searchParams: { clinicId?: string; doctorId?: string; date?: string };
}) {
  const locale = getLocale();
  const ar = locale === 'ar';

  let profiles: PortalProfile[] = [];
  let doctors: PortalDoctor[] = [];
  let slots: Array<{ startsAt: string; endsAt: string }> = [];
  let error: string | null = null;

  try {
    profiles = await apiFetch<PortalProfile[]>('/portal/me', { scoped: false });
  } catch (err) {
    error = err instanceof ApiError ? err.message : t(locale, 'common.error');
  }

  const clinicId = searchParams.clinicId ?? profiles[0]?.clinicId ?? '';
  const selectedDate = searchParams.date ?? new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  if (clinicId) {
    try {
      doctors = await apiFetch<PortalDoctor[]>(`/portal/doctors?clinicId=${encodeURIComponent(clinicId)}`, { scoped: false });
    } catch (err) {
      error = err instanceof ApiError ? err.message : t(locale, 'common.error');
    }
  }

  const doctorId = searchParams.doctorId ?? doctors[0]?.id ?? '';
  if (doctorId && selectedDate) {
    try {
      const avail = await apiFetch<AvailabilityResponse>(
        `/portal/availability?doctorId=${encodeURIComponent(doctorId)}&date=${encodeURIComponent(selectedDate)}`,
        { scoped: false },
      );
      slots = avail.slots ?? [];
    } catch (err) {
      error = err instanceof ApiError ? err.message : t(locale, 'common.error');
    }
  }

  return (
    <>
      <PageHeader
        title={ar ? 'حجز موعد جديد' : 'Book an appointment'}
        subtitle={ar ? 'اختر العيادة والطبيب والتاريخ لعرض المواعيد المتاحة' : 'Select clinic, doctor and date to view available slots'}
        actions={
          <Link href="/portal" className="btn-secondary btn-sm">
            {t(locale, 'common.back')}
          </Link>
        }
      />
      <ErrorNote message={error ?? undefined} />

      {profiles.length === 0 ? (
        <Card>
          <EmptyState
            message={ar ? 'اربط ملفك الطبي أولاً لتتمكن من الحجز.' : 'Link your medical record first to book.'}
            action={
              <Link href="/portal/link" className="btn-primary">
                {ar ? 'ربط الملف الطبي' : 'Link medical record'}
              </Link>
            }
          />
        </Card>
      ) : (
        <div className="space-y-6">
          <Card title={ar ? '1. اختيار الطبيب واليوم' : '1. Choose doctor & date'}>
            <form method="get" className="grid grid-cols-1 gap-4 sm:grid-cols-4 sm:items-end">
              <div>
                <label className="label" htmlFor="clinicId">{ar ? 'العيادة' : 'Clinic'}</label>
                <select id="clinicId" name="clinicId" defaultValue={clinicId} className="input">
                  {profiles.map((p) => (
                    <option key={p.clinicId} value={p.clinicId}>
                      {ar && p.clinic.nameAr ? p.clinic.nameAr : p.clinic.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="doctorId">{t(locale, 'appointments.doctor')}</label>
                <select id="doctorId" name="doctorId" defaultValue={doctorId} className="input">
                  {doctors.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.fullName} {d.consultationFee ? `(${formatMoney(d.consultationFee, locale)})` : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="date">{t(locale, 'common.date')}</label>
                <input id="date" name="date" type="date" defaultValue={selectedDate} className="input" />
              </div>
              <button type="submit" className="btn-secondary">
                {ar ? 'عرض المواعيد المتاحة' : 'Show available slots'}
              </button>
            </form>
          </Card>

          <Card title={ar ? '2. المواعيد المتاحة' : '2. Available slots'}>
            {slots.length === 0 ? (
              <EmptyState message={ar ? 'لا توجد فترات متاحة في هذا اليوم.' : 'No slots available on this date.'} />
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-6">
                {slots.map((slot) => (
                  <form key={slot.startsAt} action={bookPortalAppointmentAction}>
                    <input type="hidden" name="clinicId" value={clinicId} />
                    <input type="hidden" name="doctorId" value={doctorId} />
                    <input type="hidden" name="startsAt" value={slot.startsAt} />
                    <input type="hidden" name="endsAt" value={slot.endsAt} />
                    <button
                      type="submit"
                      className="w-full rounded-xl border border-brand-200 bg-brand-50/50 px-3 py-2.5 text-sm font-medium text-brand-700 transition hover:bg-brand-600 hover:text-white"
                    >
                      <span dir="ltr">{formatTimeOnly(slot.startsAt, locale)}</span>
                    </button>
                  </form>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}
    </>
  );
}
