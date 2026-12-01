import { getLocale, t } from '@/lib/i18n';
import { apiFetch, apiFetchEnvelope, ApiError } from '@/lib/api';
import { formatMoney } from '@/lib/format';
import { Card, EmptyState, ErrorNote, PageHeader, StatCard } from '@/components/ui';

interface CashboxRow {
  id: string;
  name: string;
  openingBalance: string;
  currentBalance: string;
  isActive: boolean;
}

interface PaymentRow {
  amount: string;
  createdAt: string;
}

interface ExpenseRow {
  amount: string;
  expenseDate: string;
}

const CAIRO_DAY = new Intl.DateTimeFormat('en-CA', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  timeZone: 'Africa/Cairo',
});

export default async function CashboxesPage() {
  const locale = getLocale();
  const ar = locale === 'ar';
  let boxes: CashboxRow[] = [];
  let payments: PaymentRow[] = [];
  let expenses: ExpenseRow[] = [];
  let error: string | null = null;

  try {
    const [boxRes, payRes, expRes] = await Promise.allSettled([
      apiFetch<CashboxRow[]>('/cashboxes'),
      apiFetchEnvelope<PaymentRow[]>('/payments?page=1&pageSize=100'),
      apiFetchEnvelope<ExpenseRow[]>('/expenses?page=1&pageSize=100'),
    ]);
    if (boxRes.status === 'fulfilled') boxes = boxRes.value;
    else error = boxRes.reason instanceof ApiError ? boxRes.reason.message : t(locale, 'common.error');
    if (payRes.status === 'fulfilled') payments = payRes.value.data;
    if (expRes.status === 'fulfilled') expenses = expRes.value.data;
  } catch (err) {
    error = err instanceof ApiError ? err.message : t(locale, 'common.error');
  }

  const totalCurrent = boxes.reduce((sum, b) => sum + Number(b.currentBalance || 0), 0);
  const totalRevenue = payments.reduce((sum, p) => sum + Number(p.amount || 0), 0);
  const totalExpenses = expenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);

  // Build 7-day cash flow series
  const days: Array<{ key: string; label: string; revenue: number; expense: number }> = [];
  const labelFmt = new Intl.DateTimeFormat(ar ? 'ar-EG' : 'en-US', { day: 'numeric', month: 'numeric', timeZone: 'Africa/Cairo' });
  for (let offset = 6; offset >= 0; offset -= 1) {
    const d = new Date(Date.now() - offset * 86_400_000);
    days.push({ key: CAIRO_DAY.format(d), label: labelFmt.format(d), revenue: 0, expense: 0 });
  }
  const dayMap = new Map(days.map((d) => [d.key, d]));
  for (const p of payments) {
    const k = CAIRO_DAY.format(new Date(p.createdAt));
    const entry = dayMap.get(k);
    if (entry) entry.revenue += Number(p.amount || 0);
  }
  for (const e of expenses) {
    const k = CAIRO_DAY.format(new Date(e.expenseDate));
    const entry = dayMap.get(k);
    if (entry) entry.expense += Number(e.amount || 0);
  }

  const maxVal = Math.max(100, ...days.flatMap((d) => [d.revenue, d.expense]));
  const w = 640;
  const h = 180;
  const padX = 28;
  const padY = 18;
  const plotW = w - padX * 2;
  const plotH = h - padY * 2;
  const toPoint = (idx: number, val: number) => {
    const x = padX + (idx / Math.max(days.length - 1, 1)) * plotW;
    const y = padY + plotH - (val / maxVal) * plotH;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  };
  const revPath = days.map((d, i) => toPoint(i, d.revenue)).join(' ');
  const expPath = days.map((d, i) => toPoint(i, d.expense)).join(' ');

  return (
    <div className="space-y-5">
      <PageHeader
        breadcrumb={ar ? 'الرئيسية › المالية › الخزينة' : 'Home › Finance › Cashboxes'}
        title={t(locale, 'nav.cashboxes')}
        subtitle={ar ? 'حركة الخزينة اليومية والأرصدة الحالية' : 'Daily cashbox movements and current balances'}
      />
      <ErrorNote message={error ?? undefined} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label={ar ? 'إجمالي الخزينة' : 'Total Cashbox Balance'} value={formatMoney(totalCurrent, locale)} tone="emerald" />
        <StatCard label={ar ? 'إجمالي الإيرادات' : 'Total Revenue'} value={formatMoney(totalRevenue, locale)} tone="brand" />
        <StatCard label={ar ? 'إجمالي المصروفات' : 'Total Expenses'} value={formatMoney(totalExpenses, locale)} tone="violet" />
      </div>

      <Card
        title={ar ? 'حركة الخزينة خلال آخر 7 أيام' : 'Cash Flow — Last 7 Days'}
        actions={
          <div className="flex items-center gap-4 text-xs font-semibold">
            <span className="flex items-center gap-1.5 text-brand-600">
              <span className="h-2.5 w-2.5 rounded-full bg-brand-600" />
              {ar ? 'الإيرادات' : 'Revenue'}
            </span>
            <span className="flex items-center gap-1.5 text-amber-600">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
              {ar ? 'المصروفات' : 'Expenses'}
            </span>
          </div>
        }
      >
        <div className="w-full overflow-x-auto">
          <svg viewBox={`0 0 ${w} ${h + 26}`} className="h-56 w-full min-w-[460px]" aria-hidden>
            {[0.25, 0.5, 0.75, 1].map((ratio) => {
              const y = padY + plotH * (1 - ratio);
              return <line key={ratio} x1={padX} y1={y} x2={w - padX} y2={y} stroke="#e2e8f0" strokeDasharray="4 4" />;
            })}
            <polyline fill="none" stroke="#2563eb" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" points={revPath} />
            <polyline fill="none" stroke="#f59e0b" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" points={expPath} />
            {days.map((d, i) => {
              const [rx, ry] = toPoint(i, d.revenue).split(',').map(Number);
              const [ex, ey] = toPoint(i, d.expense).split(',').map(Number);
              return (
                <g key={d.key}>
                  <circle cx={rx} cy={ry} r="4" fill="#2563eb" stroke="white" strokeWidth="1.5" />
                  <circle cx={ex} cy={ey} r="4" fill="#f59e0b" stroke="white" strokeWidth="1.5" />
                  <text x={rx} y={h + 16} textAnchor="middle" fontSize="11" fill="#64748b">
                    {d.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </Card>

      {boxes.length === 0 ? (
        <Card>
          <EmptyState message={t(locale, 'common.empty')} />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {boxes.map((box) => (
            <Card key={box.id} title={box.name}>
              <dl className="space-y-3 text-sm">
                <div className="flex justify-between border-b border-slate-100 pb-2">
                  <dt className="text-ink-500">{ar ? 'الرصيد الافتتاحي' : 'Opening balance'}</dt>
                  <dd className="font-medium text-ink-800">{formatMoney(box.openingBalance, locale)}</dd>
                </div>
                <div className="flex justify-between font-bold">
                  <dt className="text-ink-700">{ar ? 'الرصيد الحالي' : 'Current balance'}</dt>
                  <dd className="text-lg text-emerald-700">{formatMoney(box.currentBalance, locale)}</dd>
                </div>
              </dl>
              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                <span className={box.isActive ? 'badge-success' : 'badge-muted'}>
                  {box.isActive ? (ar ? 'نشطة' : 'Active') : ar ? 'مغلقة' : 'Closed'}
                </span>
                <span className="text-xs text-slate-400">EGP</span>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
