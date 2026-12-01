import { getLocale, t } from '@/lib/i18n';
import { apiFetch, ApiError } from '@/lib/api';
import { Card, EmptyState, PageHeader, StatCard, TableWrap } from '@/components/ui';
import { ActionForm } from '@/components/action-form';
import { createBranchAction } from '@/app/actions/directory';

interface BranchRow {
  id: string;
  name: string;
  phone: string | null;
  address: string | null;
  isActive: boolean;
}

export default async function BranchesPage() {
  const locale = getLocale();
  const ar = locale === 'ar';
  let branches: BranchRow[] = [];
  let error: string | null = null;
  try {
    branches = await apiFetch<BranchRow[]>('/branches');
  } catch (err) {
    error = err instanceof ApiError ? err.message : t(locale, 'common.error');
  }

  const activeCount = branches.filter((b) => b.isActive).length;

  return (
    <div className="space-y-5">
      <PageHeader
        breadcrumb={ar ? 'الرئيسية › الإدارة › الفروع' : 'Home › Admin › Branches'}
        title={ar ? 'إدارة الفروع' : t(locale, 'branches.title')}
        subtitle={ar ? 'فروع العيادة وبيانات التواصل وساعات العمل' : 'Clinic branches, contact details, and working hours'}
      />
      {error ? (
        <div className="alert-error" role="alert">
          {error}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label={ar ? 'إجمالي الفروع' : 'Total Branches'} value={String(branches.length)} tone="brand" />
        <StatCard label={ar ? 'فروع نشطة' : 'Active Branches'} value={String(activeCount)} tone="emerald" />
        <StatCard label={ar ? 'فروع متوقفة' : 'Inactive Branches'} value={String(branches.length - activeCount)} tone="slate" />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="xl:col-span-8">
          <Card title={t(locale, 'branches.title')}>
            {branches.length === 0 ? (
              <EmptyState message={t(locale, 'common.empty')} />
            ) : (
              <TableWrap>
                <table className="table">
                  <thead>
                    <tr>
                      <th className="w-10">#</th>
                      <th>{t(locale, 'common.name')}</th>
                      <th>{t(locale, 'branches.address')}</th>
                      <th>{t(locale, 'common.phone')}</th>
                      <th>{t(locale, 'common.status')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {branches.map((branch, idx) => (
                      <tr key={branch.id} className="hover:bg-slate-50/70">
                        <td className="text-xs text-slate-400">{idx + 1}</td>
                        <td className="font-semibold text-ink-900">{branch.name}</td>
                        <td className="text-slate-600">{branch.address ?? '-'}</td>
                        <td dir="ltr" className="text-start text-slate-600">{branch.phone ?? '-'}</td>
                        <td>
                          <span className={branch.isActive ? 'badge-success' : 'badge-danger'}>
                            {branch.isActive ? (ar ? 'نشط' : 'Active') : ar ? 'متوقف' : 'Inactive'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </TableWrap>
            )}
          </Card>
        </div>
        <div className="xl:col-span-4">
          <Card title={t(locale, 'branches.new')}>
            <ActionForm
              action={createBranchAction}
              columns={1}
              submitLabel={t(locale, 'common.create')}
              fields={[
                { name: 'name', label: t(locale, 'common.name'), required: true, placeholder: ar ? 'الفرع الرئيسي' : 'Main Branch' },
                { name: 'phone', label: t(locale, 'common.phone'), dir: 'ltr', placeholder: '0223456789' },
                { name: 'address', label: t(locale, 'branches.address'), placeholder: ar ? 'وسط البلد - القاهرة' : 'Downtown, Cairo' },
              ]}
            />
          </Card>
        </div>
      </div>
    </div>
  );
}
