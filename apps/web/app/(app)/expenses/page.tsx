import { getLocale, t } from '@/lib/i18n';
import { apiFetchEnvelope, ApiError } from '@/lib/api';
import { formatDateOnly, formatMoney } from '@/lib/format';
import { Card, EmptyState, ErrorNote, PageHeader, StatCard, TableWrap } from '@/components/ui';
import { ActionForm } from '@/components/action-form';
import { createExpenseAction } from '@/app/actions/directory';

interface ExpenseRow {
  id: string;
  category: string;
  description: string;
  amount: string;
  expenseDate: string;
}

export default async function ExpensesPage() {
  const locale = getLocale();
  const ar = locale === 'ar';
  let rows: ExpenseRow[] = [];
  let error: string | null = null;
  try {
    const res = await apiFetchEnvelope<ExpenseRow[]>('/expenses?pageSize=50');
    rows = res.data;
  } catch (err) {
    error = err instanceof ApiError ? err.message : t(locale, 'common.error');
  }

  const totalExpenses = rows.reduce((sum, e) => sum + Number(e.amount || 0), 0);
  const categoryTotals = rows.reduce<Record<string, number>>((acc, e) => {
    acc[e.category] = (acc[e.category] ?? 0) + Number(e.amount || 0);
    return acc;
  }, {});
  const topCategory = Object.entries(categoryTotals).sort((a, b) => b[1] - a[1])[0]?.[0] ?? '-';

  return (
    <div className="space-y-5">
      <PageHeader
        breadcrumb={ar ? 'الرئيسية › المالية › المصروفات' : 'Home › Finance › Expenses'}
        title={ar ? 'إدارة المصروفات' : t(locale, 'nav.expenses')}
        subtitle={ar ? 'متابعة مصروفات العيادة والتشغيل' : 'Clinic operating expenses'}
      />
      <ErrorNote message={error ?? undefined} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label={ar ? 'إجمالي المصروفات' : 'Total Expenses'} value={formatMoney(totalExpenses, locale)} tone="rose" />
        <StatCard label={ar ? 'عدد البنود' : 'Entries'} value={String(rows.length)} tone="brand" />
        <StatCard label={ar ? 'أكبر بند' : 'Top Category'} value={topCategory} tone="violet" />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="xl:col-span-8">
          <Card title={t(locale, 'nav.expenses')}>
            {rows.length === 0 ? (
              <EmptyState message={t(locale, 'common.empty')} />
            ) : (
              <TableWrap>
                <table className="table">
                  <thead>
                    <tr>
                      <th className="w-10">#</th>
                      <th>{ar ? 'التصنيف' : 'Category'}</th>
                      <th>{t(locale, 'invoices.description')}</th>
                      <th>{t(locale, 'common.amount')}</th>
                      <th>{t(locale, 'common.date')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((expense, idx) => (
                      <tr key={expense.id} className="hover:bg-slate-50/70">
                        <td className="text-xs text-slate-400">{idx + 1}</td>
                        <td>
                          <span className="badge-warn">{expense.category}</span>
                        </td>
                        <td className="font-medium text-ink-900">{expense.description}</td>
                        <td className="font-bold text-rose-600">{formatMoney(expense.amount, locale)}</td>
                        <td dir="ltr" className="whitespace-nowrap text-start text-slate-600">
                          {formatDateOnly(expense.expenseDate, locale)}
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
          <Card title={ar ? 'إضافة مصروف جديد' : 'New expense'}>
            <ActionForm
              action={createExpenseAction}
              columns={1}
              submitLabel={t(locale, 'common.create')}
              fields={[
                { name: 'category', label: ar ? 'التصنيف' : 'Category', required: true, placeholder: ar ? 'أدوية ومستلزمات' : 'Supplies' },
                { name: 'description', label: t(locale, 'invoices.description'), required: true },
                { name: 'amount', label: t(locale, 'common.amount'), type: 'number', required: true, min: 0, step: '0.01' },
                { name: 'expenseDate', label: t(locale, 'common.date'), type: 'date', dir: 'ltr' },
              ]}
            />
          </Card>
        </div>
      </div>
    </div>
  );
}
