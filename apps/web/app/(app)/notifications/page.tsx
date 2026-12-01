import Link from 'next/link';
import { getLocale, t } from '@/lib/i18n';
import { apiFetchEnvelope, ApiError } from '@/lib/api';
import { formatRelativeTime } from '@/lib/format';
import { Card, EmptyState, PageHeader } from '@/components/ui';

interface AuditRow {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  createdAt: string;
  actor?: { fullName: string } | null;
}

function describeEvent(action: string, entityType: string, ar: boolean): { title: string; tone: string; badge: string } {
  if (action.includes('appointment')) {
    return {
      title: ar ? `تحديث موعد (${action})` : `Appointment update (${action})`,
      tone: 'bg-brand-50 text-brand-600',
      badge: ar ? 'المواعيد' : 'Appointments',
    };
  }
  if (action.includes('invoice') || action.includes('payment')) {
    return {
      title: ar ? `حركة مالية (${action})` : `Billing event (${action})`,
      tone: 'bg-emerald-50 text-emerald-600',
      badge: ar ? 'المالية' : 'Billing',
    };
  }
  if (action.includes('inventory') || action.includes('stock')) {
    return {
      title: ar ? `تنبيه مخزون (${action})` : `Inventory alert (${action})`,
      tone: 'bg-amber-50 text-amber-600',
      badge: ar ? 'المخزون' : 'Inventory',
    };
  }
  return {
    title: `${entityType} — ${action}`,
    tone: 'bg-slate-100 text-slate-600',
    badge: ar ? 'النظام' : 'System',
  };
}

export default async function NotificationsPage({
  searchParams,
}: {
  searchParams: { filter?: string };
}) {
  const locale = getLocale();
  const ar = locale === 'ar';
  const filter = searchParams.filter ?? 'all';

  let logs: AuditRow[] = [];
  let error: string | null = null;
  try {
    const res = await apiFetchEnvelope<AuditRow[]>('/audit-logs?page=1&pageSize=30');
    logs = res.data;
  } catch (err) {
    error = err instanceof ApiError ? err.message : null;
  }

  const filtered = logs.filter((row) => {
    if (filter === 'appointments') return row.action.includes('appointment');
    if (filter === 'finance') return row.action.includes('invoice') || row.action.includes('payment');
    return true;
  });

  const tabs = [
    { id: 'all', label: ar ? `جميع الإشعارات (${logs.length})` : `All (${logs.length})` },
    { id: 'appointments', label: ar ? 'المواعيد' : 'Appointments' },
    { id: 'finance', label: ar ? 'الفواتير والمدفوعات' : 'Billing' },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        breadcrumb={ar ? 'الرئيسية › الإشعارات' : 'Home › Notifications'}
        title={ar ? 'الإشعارات والتنبيهات' : t(locale, 'nav.notifications')}
        subtitle={ar ? 'متابعة أحدث التنبيهات والأنشطة داخل العيادة' : 'Recent clinic alerts and activity updates'}
        actions={
          <Link href="/dashboard" className="btn-secondary btn-sm rounded-xl">
            {t(locale, 'common.back')}
          </Link>
        }
      />

      {error ? (
        <div className="alert-error" role="alert">
          {error}
        </div>
      ) : null}

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        {tabs.map((tab) => (
          <Link
            key={tab.id}
            href={tab.id === 'all' ? '/notifications' : `/notifications?filter=${tab.id}`}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
              filter === tab.id ? 'bg-brand-600 text-white shadow-sm' : 'bg-white text-slate-600 hover:bg-slate-100'
            }`}
          >
            {tab.label}
          </Link>
        ))}
      </div>

      <Card>
        {filtered.length === 0 ? (
          <EmptyState message={ar ? 'لا توجد إشعارات حالياً.' : 'No notifications at the moment.'} />
        ) : (
          <ul className="divide-y divide-slate-100">
            {filtered.map((item) => {
              const meta = describeEvent(item.action, item.entityType, ar);
              return (
                <li key={item.id} className="flex items-center justify-between gap-4 py-3.5">
                  <div className="flex items-center gap-3">
                    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-bold ${meta.tone}`}>
                      •
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-ink-900">{meta.title}</p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {item.actor?.fullName ? `${item.actor.fullName} • ` : ''}
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px]">{meta.badge}</span>
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 text-xs text-slate-400">{formatRelativeTime(item.createdAt, locale)}</span>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}
