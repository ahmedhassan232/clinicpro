import { getLocale, t } from '@/lib/i18n';
import { apiFetch, ApiError } from '@/lib/api';
import { formatDateOnly, getInitials, roleLabel } from '@/lib/format';
import { Card, EmptyState, PageHeader, StatCard, TableWrap } from '@/components/ui';
import { ActionForm } from '@/components/action-form';
import { createStaffAction } from '@/app/actions/directory';

interface StaffRow {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  status: string;
  createdAt: string;
}

const ROLES = [
  'clinic_manager',
  'branch_manager',
  'doctor',
  'assistant_doctor',
  'receptionist',
  'accountant',
  'nurse',
  'lab_technician',
  'pharmacist',
];

export default async function StaffPage() {
  const locale = getLocale();
  const ar = locale === 'ar';
  let staff: StaffRow[] = [];
  let error: string | null = null;
  try {
    staff = await apiFetch<StaffRow[]>('/users?pageSize=100');
  } catch (err) {
    error = err instanceof ApiError ? err.message : t(locale, 'common.error');
  }

  const activeCount = staff.filter((m) => m.status === 'ACTIVE').length;

  return (
    <div className="space-y-5">
      <PageHeader
        breadcrumb={ar ? 'الرئيسية › الإدارة › المستخدمون' : 'Home › Admin › Staff'}
        title={ar ? 'إدارة المستخدمين' : t(locale, 'staff.title')}
        subtitle={ar ? 'حسابات الموظفين والأطباء وصلاحياتهم' : 'Clinic team members, accounts, and roles'}
      />
      {error ? (
        <div className="alert-error" role="alert">
          {error}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label={ar ? 'إجمالي المستخدمين' : 'Total Users'} value={String(staff.length)} tone="brand" />
        <StatCard label={ar ? 'حسابات نشطة' : 'Active Accounts'} value={String(activeCount)} tone="emerald" />
        <StatCard label={ar ? 'حسابات موقوفة' : 'Suspended'} value={String(staff.length - activeCount)} tone="rose" />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="xl:col-span-8">
          <Card title={t(locale, 'staff.title')}>
            {staff.length === 0 ? (
              <EmptyState message={t(locale, 'common.empty')} />
            ) : (
              <TableWrap>
                <table className="table">
                  <thead>
                    <tr>
                      <th className="w-10">#</th>
                      <th>{t(locale, 'common.name')}</th>
                      <th>{t(locale, 'common.email')}</th>
                      <th>{t(locale, 'common.phone')}</th>
                      <th>{t(locale, 'common.status')}</th>
                      <th>{t(locale, 'common.date')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {staff.map((member, idx) => (
                      <tr key={member.id} className="hover:bg-slate-50/70">
                        <td className="text-xs text-slate-400">{idx + 1}</td>
                        <td>
                          <div className="flex items-center gap-2.5">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-bold text-brand-700">
                              {getInitials(member.fullName)}
                            </span>
                            <span className="font-semibold text-ink-900">{member.fullName}</span>
                          </div>
                        </td>
                        <td dir="ltr" className="text-start text-slate-600">{member.email}</td>
                        <td dir="ltr" className="text-start text-slate-600">{member.phone ?? '-'}</td>
                        <td>
                          <span className={member.status === 'ACTIVE' ? 'badge-success' : 'badge-danger'}>
                            {member.status === 'ACTIVE' ? (ar ? 'نشط' : 'Active') : ar ? 'موقوف' : 'Suspended'}
                          </span>
                        </td>
                        <td dir="ltr" className="text-start text-slate-600">{formatDateOnly(member.createdAt, locale)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </TableWrap>
            )}
          </Card>
        </div>
        <div className="xl:col-span-4">
          <Card title={t(locale, 'staff.new')}>
            <ActionForm
              action={createStaffAction}
              columns={1}
              submitLabel={t(locale, 'common.create')}
              fields={[
                { name: 'fullName', label: t(locale, 'common.name'), required: true },
                { name: 'email', label: t(locale, 'common.email'), type: 'email', required: true, dir: 'ltr' },
                { name: 'phone', label: t(locale, 'common.phone'), type: 'tel', dir: 'ltr', placeholder: '01xxxxxxxxx' },
                { name: 'password', label: t(locale, 'staff.passwordHint'), type: 'password', dir: 'ltr' },
                {
                  name: 'roleName',
                  label: t(locale, 'staff.role'),
                  type: 'select',
                  required: true,
                  defaultValue: 'receptionist',
                  options: ROLES.map((role) => ({ value: role, label: roleLabel(role, locale) })),
                },
              ]}
            />
          </Card>
        </div>
      </div>
    </div>
  );
}
