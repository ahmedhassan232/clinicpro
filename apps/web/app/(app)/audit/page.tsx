import { getLocale, t } from '@/lib/i18n';
import { apiFetchEnvelope, ApiError } from '@/lib/api';
import { formatDateTime } from '@/lib/format';
import { Card, EmptyState, PageHeader, Pagination, TableWrap } from '@/components/ui';

interface AuditRow {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  createdAt: string;
  actor?: { fullName: string; email: string } | null;
}

export default async function AuditPage({ searchParams }: { searchParams: { page?: string } }) {
  const locale = getLocale();
  const page = Number(searchParams.page ?? '1') || 1;

  let rows: AuditRow[] = [];
  let meta = { page: 1, totalPages: 1, total: 0 };
  let error: string | null = null;
  try {
    const res = await apiFetchEnvelope<AuditRow[]>(`/audit-logs?page=${page}&pageSize=30`);
    rows = res.data;
    meta = res.meta ?? meta;
  } catch (err) {
    error = err instanceof ApiError ? err.message : t(locale, 'common.error');
  }

  return (
    <>
      <PageHeader title={t(locale, 'audit.title')} subtitle={t(locale, 'audit.subtitle')} />
      {error ? (
        <div className="alert-error mb-4" role="alert">
          {error}
        </div>
      ) : null}
      <Card>
        {rows.length === 0 ? (
          <EmptyState message={t(locale, 'common.empty')} />
        ) : (
          <TableWrap>
            <table className="table">
              <thead>
                <tr>
                  <th>{t(locale, 'common.date')}</th>
                  <th>{t(locale, 'audit.action')}</th>
                  <th>{t(locale, 'audit.entity')}</th>
                  <th>{t(locale, 'audit.actor')}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((log) => (
                  <tr key={log.id}>
                    <td dir="ltr" className="whitespace-nowrap text-start">{formatDateTime(log.createdAt, locale)}</td>
                    <td className="font-mono text-xs" dir="ltr">{log.action}</td>
                    <td>{log.entityType}</td>
                    <td>{log.actor?.fullName ?? '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        )}
      </Card>
      <Pagination page={meta.page} totalPages={meta.totalPages} basePath="/audit" />
    </>
  );
}
