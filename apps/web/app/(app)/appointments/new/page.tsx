import Link from 'next/link';
import { getLocale, t } from '@/lib/i18n';
import { apiFetch } from '@/lib/api';
import { createAppointmentAction } from '@/app/actions/appointments';
import { ActionForm } from '@/components/action-form';
import { Card, PageHeader } from '@/components/ui';

interface PatientOption {
  id: string;
  fullName: string;
  mrn: string;
}
interface DoctorOption {
  id: string;
  fullName: string;
}
interface BranchOption {
  id: string;
  name: string;
}

export default async function NewAppointmentPage({ searchParams }: { searchParams: { patientId?: string } }) {
  const locale = getLocale();

  const [patients, doctors, branches] = await Promise.all([
    apiFetch<PatientOption[]>('/patients?pageSize=100').catch(() => [] as PatientOption[]),
    apiFetch<DoctorOption[]>('/doctors?pageSize=100').catch(() => [] as DoctorOption[]),
    apiFetch<BranchOption[]>('/branches').catch(() => [] as BranchOption[]),
  ]);

  return (
    <>
      <PageHeader
        title={t(locale, 'appointments.new')}
        subtitle={
          locale === 'ar'
            ? 'يمنع النظام تعارض المواعيد لنفس الطبيب تلقائيًا.'
            : 'The system automatically prevents double-booking for the same doctor.'
        }
        actions={
          <Link href="/appointments" className="btn-secondary btn-sm">
            {t(locale, 'common.back')}
          </Link>
        }
      />
      <Card>
        <ActionForm
          action={createAppointmentAction}
          submitLabel={t(locale, 'appointments.new')}
          fields={[
            {
              name: 'patientId',
              label: t(locale, 'appointments.patient'),
              type: 'select',
              required: true,
              defaultValue: searchParams.patientId,
              options: patients.map((p) => ({ value: p.id, label: `${p.fullName} — ${p.mrn}` })),
            },
            {
              name: 'doctorId',
              label: t(locale, 'appointments.doctor'),
              type: 'select',
              required: true,
              options: doctors.map((d) => ({ value: d.id, label: d.fullName })),
            },
            { name: 'startsAt', label: t(locale, 'appointments.start'), type: 'datetime-local', required: true, dir: 'ltr' },
            { name: 'durationMinutes', label: t(locale, 'doctors.duration'), type: 'number', defaultValue: '20', min: 5 },
            {
              name: 'branchId',
              label: t(locale, 'nav.branches'),
              type: 'select',
              options: branches.map((b) => ({ value: b.id, label: b.name })),
            },
            { name: 'reason', label: locale === 'ar' ? 'سبب الزيارة' : 'Reason', colSpan: 2 },
          ]}
        />
      </Card>
    </>
  );
}
