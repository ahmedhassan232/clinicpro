import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getLocale, t } from '@/lib/i18n';
import { apiFetch, ApiError } from '@/lib/api';
import { formatDateOnly, formatDateTime, formatMoney, getInitials, statusLabel, statusTone } from '@/lib/format';
import { Card, EmptyState, PageHeader, StatCard, TableWrap } from '@/components/ui';

interface PatientDetail {
  id: string;
  mrn: string;
  fullName: string;
  phone: string | null;
  email: string | null;
  gender: string;
  dateOfBirth: string | null;
  nationalId: string | null;
  address: string | null;
  notes: string | null;
  allergies?: Array<{ id: string; name: string; severity?: string | null }>;
  conditions?: Array<{ id: string; name: string }>;
}

interface MedicalRecords {
  encounters?: Array<{ id: string; createdAt: string; status: string; chiefComplaint?: string | null; doctor?: { fullName: string } | null }>;
  prescriptions?: Array<{ id: string; createdAt: string; items?: Array<{ medicationName: string; dosage?: string | null }> }>;
  invoices?: Array<{ id: string; number: string; total: string; balance: string; status: string; createdAt: string }>;
}

export default async function PatientProfilePage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: { tab?: string };
}) {
  const locale = getLocale();
  const ar = locale === 'ar';
  const activeTab = searchParams.tab ?? 'medical';

  let patient: PatientDetail;
  try {
    patient = await apiFetch<PatientDetail>(`/patients/${params.id}`);
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) notFound();
    throw err;
  }

  let records: MedicalRecords = {};
  try {
    records = await apiFetch<MedicalRecords>(`/patients/${params.id}/medical-records`);
  } catch {
    records = {};
  }

  let statement: { summary?: { totalBilled: string; totalPaid: string; outstanding: string } } = {};
  try {
    statement = await apiFetch(`/invoices/statement/${params.id}`);
  } catch {
    statement = {};
  }

  const encounters = records.encounters ?? [];
  const prescriptions = records.prescriptions ?? [];
  const invoices = records.invoices ?? [];
  const allergies = patient.allergies ?? [];
  const conditions = patient.conditions ?? [];

  const tabs = [
    { id: 'medical', label: ar ? 'الملف الطبي' : 'Medical File' },
    { id: 'encounters', label: ar ? `الزيارات (${encounters.length})` : `Encounters (${encounters.length})` },
    { id: 'prescriptions', label: ar ? `الوصفات (${prescriptions.length})` : `Prescriptions (${prescriptions.length})` },
    { id: 'invoices', label: ar ? `الفواتير (${invoices.length})` : `Invoices (${invoices.length})` },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        breadcrumb={ar ? `الرئيسية › المرضى › ${patient.fullName}` : `Home › Patients › ${patient.fullName}`}
        title={patient.fullName}
        subtitle={`${t(locale, 'patients.mrn')}: ${patient.mrn}`}
        actions={
          <>
            <Link href="/patients" className="btn-secondary btn-sm rounded-xl">
              {t(locale, 'common.back')}
            </Link>
            <Link href={`/invoices/new?patientId=${patient.id}`} className="btn-secondary btn-sm rounded-xl">
              {t(locale, 'invoices.new')}
            </Link>
            <Link href={`/appointments/new?patientId=${patient.id}`} className="btn-primary btn-sm rounded-xl">
              + {t(locale, 'appointments.new')}
            </Link>
          </>
        }
      />

      {/* Hero summary bar */}
      <div className="card p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-600 to-sky-500 text-xl font-bold text-white shadow-sm">
              {getInitials(patient.fullName)}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-bold text-ink-900">{patient.fullName}</h2>
                <span className="badge-success">{ar ? 'نشط' : 'Active'}</span>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                <span dir="ltr" className="font-mono font-semibold text-ink-700">{patient.mrn}</span>
                {' • '}
                {patient.gender === 'MALE' ? t(locale, 'patients.male') : t(locale, 'patients.female')}
                {patient.phone ? ` • ${patient.phone}` : ''}
              </p>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3 sm:gap-5">
            <div className="rounded-xl bg-slate-50 px-3.5 py-2 text-center">
              <p className="text-[11px] text-slate-500">{ar ? 'الزيارات' : 'Visits'}</p>
              <p className="text-base font-bold text-ink-900">{encounters.length}</p>
            </div>
            <div className="rounded-xl bg-emerald-50 px-3.5 py-2 text-center">
              <p className="text-[11px] text-emerald-700">{ar ? 'الوصفات' : 'Rx'}</p>
              <p className="text-base font-bold text-emerald-700">{prescriptions.length}</p>
            </div>
            <div className="rounded-xl bg-amber-50 px-3.5 py-2 text-center">
              <p className="text-[11px] text-amber-700">{ar ? 'المتبقي' : 'Balance'}</p>
              <p className="text-base font-bold text-amber-800">{formatMoney(statement.summary?.outstanding ?? '0', locale)}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        {tabs.map((tab) => {
          const isCurrent = activeTab === tab.id;
          return (
            <Link
              key={tab.id}
              href={`/patients/${patient.id}?tab=${tab.id}`}
              className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
                isCurrent ? 'bg-brand-600 text-white shadow-sm' : 'bg-white text-slate-600 hover:bg-slate-100'
              }`}
            >
              {tab.label}
            </Link>
          );
        })}
      </div>

      {activeTab === 'medical' ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-4">
            <Card title={ar ? 'معلومات المريض' : t(locale, 'patients.details')}>
              <dl className="space-y-3 text-sm">
                <div className="flex justify-between gap-4 border-b border-slate-100 pb-2">
                  <dt className="text-ink-500">{t(locale, 'common.phone')}</dt>
                  <dd dir="ltr" className="font-medium text-ink-900">{patient.phone ?? '-'}</dd>
                </div>
                <div className="flex justify-between gap-4 border-b border-slate-100 pb-2">
                  <dt className="text-ink-500">{t(locale, 'common.email')}</dt>
                  <dd dir="ltr" className="font-medium text-ink-900">{patient.email ?? '-'}</dd>
                </div>
                <div className="flex justify-between gap-4 border-b border-slate-100 pb-2">
                  <dt className="text-ink-500">{t(locale, 'patients.gender')}</dt>
                  <dd className="font-medium text-ink-900">
                    {patient.gender === 'MALE' ? t(locale, 'patients.male') : t(locale, 'patients.female')}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 border-b border-slate-100 pb-2">
                  <dt className="text-ink-500">{t(locale, 'patients.birthDate')}</dt>
                  <dd dir="ltr" className="font-medium text-ink-900">{patient.dateOfBirth ? formatDateOnly(patient.dateOfBirth, locale) : '-'}</dd>
                </div>
                <div className="flex justify-between gap-4 border-b border-slate-100 pb-2">
                  <dt className="text-ink-500">{ar ? 'الرقم القومي' : 'National ID'}</dt>
                  <dd dir="ltr" className="font-medium text-ink-900">{patient.nationalId ?? '-'}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-ink-500">{ar ? 'العنوان' : 'Address'}</dt>
                  <dd className="font-medium text-ink-900">{patient.address ?? '-'}</dd>
                </div>
              </dl>
            </Card>

            <Card title={ar ? 'ملخص الحساب' : 'Account summary'}>
              <dl className="space-y-3 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-ink-500">{ar ? 'إجمالي الفواتير' : 'Total billed'}</dt>
                  <dd className="font-semibold">{formatMoney(statement.summary?.totalBilled ?? '0', locale)}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-ink-500">{ar ? 'إجمالي المدفوع' : 'Total paid'}</dt>
                  <dd className="font-semibold text-emerald-700">{formatMoney(statement.summary?.totalPaid ?? '0', locale)}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-ink-500">{ar ? 'المتبقي' : 'Outstanding'}</dt>
                  <dd className="font-bold text-rose-600">{formatMoney(statement.summary?.outstanding ?? '0', locale)}</dd>
                </div>
              </dl>
            </Card>
          </div>

          <div className="space-y-5 lg:col-span-8">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Card title={ar ? 'الحساسية والتنبيهات' : 'Allergies & Alerts'}>
                {allergies.length === 0 ? (
                  <p className="text-sm text-ink-500">{ar ? 'لا توجد حساسية مسجلة.' : 'No recorded allergies.'}</p>
                ) : (
                  <ul className="space-y-2 text-sm">
                    {allergies.map((allergy) => (
                      <li key={allergy.id} className="rounded-xl bg-rose-50 px-3 py-2 font-medium text-rose-700">
                        {allergy.name}
                      </li>
                    ))}
                  </ul>
                )}
              </Card>

              <Card title={ar ? 'الأمراض المزمنة' : 'Chronic Conditions'}>
                {conditions.length === 0 ? (
                  <p className="text-sm text-ink-500">{ar ? 'لا توجد أمراض مزمنة مسجلة.' : 'No recorded conditions.'}</p>
                ) : (
                  <ul className="space-y-2 text-sm">
                    {conditions.map((cond) => (
                      <li key={cond.id} className="rounded-xl bg-amber-50 px-3 py-2 font-medium text-amber-800">
                        {cond.name}
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            </div>

            {patient.notes ? (
              <Card title={t(locale, 'common.notes')}>
                <p className="text-sm text-ink-700">{patient.notes}</p>
              </Card>
            ) : null}

            <Card title={ar ? 'آخر الزيارات الطبية' : 'Recent Encounters'}>
              {encounters.length === 0 ? (
                <EmptyState message={t(locale, 'common.empty')} />
              ) : (
                <div className="space-y-3">
                  {encounters.slice(0, 5).map((enc) => (
                    <div key={enc.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3">
                      <div>
                        <p className="text-sm font-semibold text-ink-900">{enc.chiefComplaint ?? (ar ? 'كشف عام' : 'General consultation')}</p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {enc.doctor?.fullName ?? '-'} • <span dir="ltr">{formatDateTime(enc.createdAt, locale)}</span>
                        </p>
                      </div>
                      <span className={statusTone(enc.status)}>{statusLabel(enc.status, locale)}</span>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </div>
      ) : null}

      {activeTab === 'encounters' ? (
        <Card title={ar ? 'سجل الزيارات الطبية' : 'Encounters History'}>
          {encounters.length === 0 ? (
            <EmptyState message={t(locale, 'common.empty')} />
          ) : (
            <TableWrap>
              <table className="table">
                <thead>
                  <tr>
                    <th>{t(locale, 'common.date')}</th>
                    <th>{t(locale, 'appointments.doctor')}</th>
                    <th>{ar ? 'الشكوى' : 'Complaint'}</th>
                    <th>{t(locale, 'common.status')}</th>
                  </tr>
                </thead>
                <tbody>
                  {encounters.map((encounter) => (
                    <tr key={encounter.id}>
                      <td dir="ltr" className="text-start">{formatDateTime(encounter.createdAt, locale)}</td>
                      <td>{encounter.doctor?.fullName ?? '-'}</td>
                      <td>{encounter.chiefComplaint ?? '-'}</td>
                      <td>
                        <span className={statusTone(encounter.status)}>{statusLabel(encounter.status, locale)}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrap>
          )}
        </Card>
      ) : null}

      {activeTab === 'prescriptions' ? (
        <Card title={ar ? 'الوصفات الطبية' : 'Prescriptions'}>
          {prescriptions.length === 0 ? (
            <EmptyState message={t(locale, 'common.empty')} />
          ) : (
            <div className="space-y-3">
              {prescriptions.map((rx) => (
                <div key={rx.id} className="rounded-xl border border-slate-200/80 p-4">
                  <p className="text-xs font-medium text-slate-500" dir="ltr">{formatDateTime(rx.createdAt, locale)}</p>
                  <ul className="mt-2 space-y-1.5 text-sm">
                    {(rx.items ?? []).map((item, idx) => (
                      <li key={idx} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-1.5">
                        <span className="font-semibold text-ink-900">{item.medicationName}</span>
                        <span className="text-xs text-slate-600">{item.dosage ?? '-'}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </Card>
      ) : null}

      {activeTab === 'invoices' ? (
        <Card title={t(locale, 'nav.invoices')}>
          {invoices.length === 0 ? (
            <EmptyState message={t(locale, 'common.empty')} />
          ) : (
            <TableWrap>
              <table className="table">
                <thead>
                  <tr>
                    <th>{t(locale, 'invoices.number')}</th>
                    <th>{t(locale, 'common.date')}</th>
                    <th>{t(locale, 'common.total')}</th>
                    <th>{t(locale, 'invoices.balance')}</th>
                    <th>{t(locale, 'common.status')}</th>
                    <th>{t(locale, 'common.actions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {invoices.map((invoice) => (
                    <tr key={invoice.id}>
                      <td className="font-mono text-xs" dir="ltr">{invoice.number}</td>
                      <td dir="ltr" className="text-start">{formatDateTime(invoice.createdAt, locale)}</td>
                      <td>{formatMoney(invoice.total, locale)}</td>
                      <td>{formatMoney(invoice.balance, locale)}</td>
                      <td>
                        <span className={statusTone(invoice.status)}>{statusLabel(invoice.status, locale)}</span>
                      </td>
                      <td>
                        <Link href={`/invoices/${invoice.id}`} className="text-xs font-semibold text-brand-700 hover:underline">
                          {ar ? 'عرض' : 'View'}
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrap>
          )}
        </Card>
      ) : null}
    </div>
  );
}
