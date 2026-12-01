import Link from 'next/link';
import { getLocale, t } from '@/lib/i18n';
import { apiFetch } from '@/lib/api';
import { createInvoiceAction } from '@/app/actions/invoices';
import { ActionForm } from '@/components/action-form';
import { Card, PageHeader } from '@/components/ui';

interface PatientOption {
  id: string;
  fullName: string;
  mrn: string;
}
interface BranchOption {
  id: string;
  name: string;
}

export default async function NewInvoicePage({ searchParams }: { searchParams: { patientId?: string } }) {
  const locale = getLocale();
  const [patients, branches] = await Promise.all([
    apiFetch<PatientOption[]>('/patients?pageSize=100').catch(() => [] as PatientOption[]),
    apiFetch<BranchOption[]>('/branches').catch(() => [] as BranchOption[]),
  ]);

  return (
    <>
      <PageHeader
        title={t(locale, 'invoices.new')}
        subtitle={
          locale === 'ar'
            ? 'تُحسب الضريبة من إعدادات العيادة ويمكن تعديلها لكل فاتورة.'
            : 'Tax is calculated from clinic settings and can be adjusted per invoice.'
        }
        actions={
          <Link href="/invoices" className="btn-secondary btn-sm">
            {t(locale, 'common.back')}
          </Link>
        }
      />
      <Card>
        <ActionForm
          action={createInvoiceAction}
          submitLabel={t(locale, 'common.create')}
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
              name: 'branchId',
              label: t(locale, 'nav.branches'),
              type: 'select',
              options: branches.map((b) => ({ value: b.id, label: b.name })),
            },
            { name: 'description', label: t(locale, 'invoices.description'), required: true, colSpan: 2 },
            { name: 'unitPrice', label: t(locale, 'invoices.unitPrice'), type: 'number', required: true, min: 0, step: '0.01', dir: 'ltr' },
            { name: 'quantity', label: t(locale, 'invoices.quantity'), type: 'number', defaultValue: '1', min: 1 },
            { name: 'discount', label: locale === 'ar' ? 'الخصم' : 'Discount', type: 'number', defaultValue: '0', min: 0, step: '0.01' },
            { name: 'taxRate', label: t(locale, 'invoices.taxRate'), type: 'number', defaultValue: '0', min: 0, step: '0.01' },
          ]}
        />
      </Card>
    </>
  );
}
