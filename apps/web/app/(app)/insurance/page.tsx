import { getLocale, t } from '@/lib/i18n';
import { apiFetch, apiFetchEnvelope, ApiError } from '@/lib/api';
import { formatDateOnly, formatDateTime, formatMoney, statusLabel, statusTone } from '@/lib/format';
import { Card, EmptyState, ErrorNote, PageHeader, StatCard, TableWrap } from '@/components/ui';
import { ActionForm } from '@/components/action-form';
import {
  assignPatientInsuranceAction,
  createInsuranceClaimAction,
  createInsuranceCompanyAction,
  createInsurancePlanAction,
  updateInsuranceClaimStatusAction,
} from '@/app/actions/insurance';

interface InsurancePlanRow {
  id: string;
  name: string;
  coveragePercent: string;
}

interface InsuranceCompanyRow {
  id: string;
  name: string;
  nameAr: string | null;
  contactPerson: string | null;
  phone: string | null;
  plans: InsurancePlanRow[];
  _count?: { claims: number };
}

interface PolicyRow {
  id: string;
  membershipNumber: string;
  coverageStart: string | null;
  coverageEnd: string | null;
  patient: { id: string; fullName: string; mrn: string };
  plan: { id: string; name: string; coveragePercent: string; company: { name: string; nameAr: string | null } } | null;
}

interface ClaimRow {
  id: string;
  amount: string;
  status: string;
  notes: string | null;
  createdAt: string;
  company: { id: string; name: string; nameAr: string | null };
}

interface SimplePatient {
  id: string;
  fullName: string;
  mrn: string;
}

interface SimpleInvoice {
  id: string;
  number: string;
  total: string;
}

export default async function InsurancePage() {
  const locale = getLocale();
  const ar = locale === 'ar';

  let companies: InsuranceCompanyRow[] = [];
  let policies: PolicyRow[] = [];
  let claims: ClaimRow[] = [];
  let patients: SimplePatient[] = [];
  let invoices: SimpleInvoice[] = [];
  let error: string | null = null;

  try {
    const [companiesRes, policiesRes, claimsRes, patientsRes, invoicesRes] = await Promise.all([
      apiFetch<InsuranceCompanyRow[]>('/insurance/companies'),
      apiFetch<PolicyRow[]>('/insurance/policies'),
      apiFetchEnvelope<ClaimRow[]>('/insurance/claims?pageSize=50'),
      apiFetchEnvelope<SimplePatient[]>('/patients?pageSize=100'),
      apiFetchEnvelope<SimpleInvoice[]>('/invoices?pageSize=50'),
    ]);
    companies = companiesRes;
    policies = policiesRes;
    claims = claimsRes.data;
    patients = patientsRes.data;
    invoices = invoicesRes.data;
  } catch (err) {
    error = err instanceof ApiError ? err.message : t(locale, 'common.error');
  }

  const companyOptions = companies.map((c) => ({
    value: c.id,
    label: ar && c.nameAr ? c.nameAr : c.name,
  }));

  const planOptions = companies.flatMap((c) =>
    c.plans.map((p) => ({
      value: p.id,
      label: `${ar && c.nameAr ? c.nameAr : c.name} — ${p.name} (${p.coveragePercent}%)`,
    })),
  );

  const patientOptions = patients.map((p) => ({
    value: p.id,
    label: `${p.fullName} (${p.mrn})`,
  }));

  const invoiceOptions = invoices.map((inv) => ({
    value: inv.id,
    label: `${inv.number} — ${formatMoney(inv.total, locale)}`,
  }));

  const approvedTotal = claims
    .filter((c) => c.status === 'APPROVED' || c.status === 'PAID')
    .reduce((sum, c) => sum + Number(c.amount || 0), 0);

  return (
    <>
      <PageHeader
        title={t(locale, 'nav.insurance')}
        subtitle={ar ? 'إدارة شركات التأمين والخطط ووثائق المرضى والمطالبات' : 'Manage insurance companies, plans, policies and claims'}
      />
      <ErrorNote message={error ?? undefined} />

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label={ar ? 'شركات التأمين' : 'Companies'} value={String(companies.length)} tone="brand" />
        <StatCard label={ar ? 'وثائق المرضى' : 'Patient policies'} value={String(policies.length)} tone="emerald" />
        <StatCard label={ar ? 'المطالبات' : 'Claims'} value={String(claims.length)} tone="amber" />
        <StatCard label={ar ? 'المطالبات المعتمدة/المدفوعة' : 'Approved / paid'} value={formatMoney(approvedTotal, locale)} tone="slate" />
      </div>

      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
          <div className="xl:col-span-2">
            <Card title={ar ? 'شركات التأمين والخطط' : 'Insurance companies & plans'}>
              {companies.length === 0 ? (
                <EmptyState message={t(locale, 'common.empty')} />
              ) : (
                <TableWrap>
                  <table className="table">
                    <thead>
                      <tr>
                        <th>{t(locale, 'common.name')}</th>
                        <th>{ar ? 'المسؤول' : 'Contact'}</th>
                        <th>{t(locale, 'common.phone')}</th>
                        <th>{ar ? 'الخطط' : 'Plans'}</th>
                        <th>{ar ? 'المطالبات' : 'Claims'}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {companies.map((company) => (
                        <tr key={company.id}>
                          <td className="font-medium text-ink-900">{ar && company.nameAr ? company.nameAr : company.name}</td>
                          <td>{company.contactPerson ?? '-'}</td>
                          <td dir="ltr" className="text-start">{company.phone ?? '-'}</td>
                          <td>
                            {company.plans.length === 0 ? (
                              '-'
                            ) : (
                              <div className="flex flex-wrap gap-1">
                                {company.plans.map((p) => (
                                  <span key={p.id} className="badge-info">
                                    {p.name} ({p.coveragePercent}%)
                                  </span>
                                ))}
                              </div>
                            )}
                          </td>
                          <td>{company._count?.claims ?? 0}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </TableWrap>
              )}
            </Card>
          </div>

          <div className="space-y-6">
            <Card title={ar ? 'إضافة شركة تأمين' : 'Add insurance company'}>
              <ActionForm
                action={createInsuranceCompanyAction}
                columns={1}
                submitLabel={t(locale, 'common.create')}
                fields={[
                  { name: 'name', label: ar ? 'الاسم (EN)' : 'Company name', required: true },
                  { name: 'nameAr', label: ar ? 'الاسم (عربي)' : 'Arabic name' },
                  { name: 'contactPerson', label: ar ? 'مسؤول التواصل' : 'Contact person' },
                  { name: 'phone', label: t(locale, 'common.phone'), dir: 'ltr' },
                  { name: 'email', label: t(locale, 'common.email'), type: 'email', dir: 'ltr' },
                ]}
              />
            </Card>

            <Card title={ar ? 'إضافة خطة تغطية' : 'Add coverage plan'}>
              <ActionForm
                action={createInsurancePlanAction}
                columns={1}
                submitLabel={t(locale, 'common.create')}
                fields={[
                  { name: 'companyId', label: ar ? 'شركة التأمين' : 'Company', type: 'select', options: companyOptions, required: true },
                  { name: 'name', label: ar ? 'اسم الخطة' : 'Plan name', required: true },
                  { name: 'coveragePercent', label: ar ? 'نسبة التغطية %' : 'Coverage %', type: 'number', min: 0, step: '0.01', defaultValue: '80', required: true },
                ]}
              />
            </Card>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
          <div className="xl:col-span-2">
            <Card title={ar ? 'وثائق تأمين المرضى' : 'Patient insurance policies'}>
              {policies.length === 0 ? (
                <EmptyState message={t(locale, 'common.empty')} />
              ) : (
                <TableWrap>
                  <table className="table">
                    <thead>
                      <tr>
                        <th>{t(locale, 'appointments.patient')}</th>
                        <th>{ar ? 'الشركة / الخطة' : 'Company / Plan'}</th>
                        <th>{ar ? 'رقم العضوية' : 'Membership #'}</th>
                        <th>{ar ? 'تاريخ الانتهاء' : 'Expires'}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {policies.map((pol) => (
                        <tr key={pol.id}>
                          <td className="font-medium text-ink-900">
                            {pol.patient.fullName} <span className="text-xs text-ink-500">({pol.patient.mrn})</span>
                          </td>
                          <td>
                            {pol.plan
                              ? `${ar && pol.plan.company.nameAr ? pol.plan.company.nameAr : pol.plan.company.name} — ${pol.plan.name} (${pol.plan.coveragePercent}%)`
                              : '-'}
                          </td>
                          <td dir="ltr" className="text-start font-mono text-xs">{pol.membershipNumber}</td>
                          <td dir="ltr" className="text-start">{pol.coverageEnd ? formatDateOnly(pol.coverageEnd, locale) : '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </TableWrap>
              )}
            </Card>
          </div>

          <Card title={ar ? 'ربط مريض بوثيقة تأمين' : 'Assign patient policy'}>
            <ActionForm
              action={assignPatientInsuranceAction}
              columns={1}
              submitLabel={t(locale, 'common.save')}
              fields={[
                { name: 'patientId', label: t(locale, 'appointments.patient'), type: 'select', options: patientOptions, required: true },
                { name: 'planId', label: ar ? 'خطة التأمين' : 'Plan', type: 'select', options: planOptions },
                { name: 'membershipNumber', label: ar ? 'رقم العضوية' : 'Membership #', required: true, dir: 'ltr' },
                { name: 'coverageStart', label: ar ? 'تاريخ البدء' : 'Start date', type: 'date' },
                { name: 'coverageEnd', label: ar ? 'تاريخ الانتهاء' : 'End date', type: 'date' },
              ]}
            />
          </Card>
        </div>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
          <div className="xl:col-span-2">
            <Card title={ar ? 'المطالبات التأمينية' : 'Insurance claims'}>
              {claims.length === 0 ? (
                <EmptyState message={t(locale, 'common.empty')} />
              ) : (
                <TableWrap>
                  <table className="table">
                    <thead>
                      <tr>
                        <th>{t(locale, 'common.date')}</th>
                        <th>{ar ? 'الشركة' : 'Company'}</th>
                        <th>{t(locale, 'common.amount')}</th>
                        <th>{t(locale, 'common.status')}</th>
                        <th>{t(locale, 'common.actions')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {claims.map((claim) => (
                        <tr key={claim.id}>
                          <td dir="ltr" className="whitespace-nowrap text-start">{formatDateTime(claim.createdAt, locale)}</td>
                          <td className="font-medium text-ink-900">{ar && claim.company.nameAr ? claim.company.nameAr : claim.company.name}</td>
                          <td className="font-semibold">{formatMoney(claim.amount, locale)}</td>
                          <td>
                            <span className={statusTone(claim.status)}>{statusLabel(claim.status, locale)}</span>
                          </td>
                          <td>
                            <div className="flex flex-wrap gap-1">
                              {claim.status === 'DRAFT' ? (
                                <form action={updateInsuranceClaimStatusAction}>
                                  <input type="hidden" name="claimId" value={claim.id} />
                                  <input type="hidden" name="status" value="SUBMITTED" />
                                  <button type="submit" className="btn-secondary btn-sm">
                                    {ar ? 'تقديم' : 'Submit'}
                                  </button>
                                </form>
                              ) : null}
                              {claim.status === 'SUBMITTED' ? (
                                <>
                                  <form action={updateInsuranceClaimStatusAction}>
                                    <input type="hidden" name="claimId" value={claim.id} />
                                    <input type="hidden" name="status" value="APPROVED" />
                                    <button type="submit" className="btn-secondary btn-sm">
                                      {ar ? 'موافقة' : 'Approve'}
                                    </button>
                                  </form>
                                  <form action={updateInsuranceClaimStatusAction}>
                                    <input type="hidden" name="claimId" value={claim.id} />
                                    <input type="hidden" name="status" value="REJECTED" />
                                    <button type="submit" className="btn-ghost btn-sm text-rose-600">
                                      {ar ? 'رفض' : 'Reject'}
                                    </button>
                                  </form>
                                </>
                              ) : null}
                              {claim.status === 'APPROVED' ? (
                                <form action={updateInsuranceClaimStatusAction}>
                                  <input type="hidden" name="claimId" value={claim.id} />
                                  <input type="hidden" name="status" value="PAID" />
                                  <button type="submit" className="btn-primary btn-sm">
                                    {ar ? 'تحصيل' : 'Mark paid'}
                                  </button>
                                </form>
                              ) : null}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </TableWrap>
              )}
            </Card>
          </div>

          <Card title={ar ? 'إنشاء مطالبة تأمينية' : 'Create insurance claim'}>
            <ActionForm
              action={createInsuranceClaimAction}
              columns={1}
              submitLabel={t(locale, 'common.create')}
              fields={[
                { name: 'companyId', label: ar ? 'شركة التأمين' : 'Company', type: 'select', options: companyOptions, required: true },
                { name: 'patientId', label: t(locale, 'appointments.patient'), type: 'select', options: patientOptions },
                { name: 'invoiceId', label: ar ? 'الفاتورة (اختياري)' : 'Invoice (optional)', type: 'select', options: invoiceOptions },
                { name: 'amount', label: t(locale, 'common.amount'), type: 'number', min: 0.01, step: '0.01', required: true },
                { name: 'notes', label: t(locale, 'common.notes'), type: 'textarea' },
              ]}
            />
          </Card>
        </div>
      </div>
    </>
  );
}
