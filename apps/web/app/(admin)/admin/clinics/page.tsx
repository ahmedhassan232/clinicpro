import Link from 'next/link';
import { getLocale } from '@/lib/i18n';
import { apiFetchEnvelope, ApiError } from '@/lib/api';
import { formatDateOnly, statusLabel, statusTone } from '@/lib/format';
import { Card, EmptyState, ErrorNote, PageHeader, Pagination, TableWrap } from '@/components/ui';

interface ClinicRow {
  id: string;
  name: string;
  nameAr: string | null;
  slug: string;
  phone: string | null;
  email: string | null;
  governorate: string | null;
  status: string;
  createdAt: string;
  subscription: { status: string; plan: { name: string; nameAr: string | null } } | null;
  _count?: { patients: number; branches: number };
}

export default async function AdminClinicsPage({
  searchParams,
}: {
  searchParams: { page?: string; search?: string };
}) {
  const locale = getLocale();
  const ar = locale === 'ar';
  const page = Number(searchParams.page ?? '1') || 1;
  const search = searchParams.search?.trim() ?? '';

  const params = new URLSearchParams({ page: String(page), pageSize: '20' });
  if (search) params.set('search', search);

  let rows: ClinicRow[] = [];
  let total = 0;
  let totalPages = 1;
  let error: string | null = null;
  try {
    const envelope = await apiFetchEnvelope<ClinicRow[]>(`/admin/clinics?${params.toString()}`, { scoped: false });
    rows = envelope.data;
    total = envelope.meta?.total ?? rows.length;
    totalPages = envelope.meta?.totalPages ?? 1;
  } catch (err) {
    error = err instanceof ApiError ? err.message : ar ? 'تعذر تحميل العيادات.' : 'Could not load clinics.';
  }

  return (
    <>
      <PageHeader
        title={ar ? 'العيادات' : 'Clinics'}
        subtitle={ar ? `${total} عيادة مسجلة على المنصة` : `${total} clinics registered`}
      />
      <ErrorNote message={error ?? undefined} />

      <form className="mb-4 flex flex-wrap items-end gap-3" action="/admin/clinics" method="get">
        <div className="min-w-[220px] flex-1">
          <label className="label" htmlFor="search">
            {ar ? 'بحث بالاسم أو الهاتف' : 'Search by name or phone'}
          </label>
          <input id="search" name="search" defaultValue={search} className="input" />
        </div>
        <button type="submit" className="btn-primary">
          {ar ? 'بحث' : 'Search'}
        </button>
      </form>

      <Card>
        {rows.length === 0 ? (
          <EmptyState message={ar ? 'لا توجد عيادات مطابقة.' : 'No matching clinics.'} />
        ) : (
          <TableWrap>
            <table className="table">
              <thead>
                <tr>
                  <th>{ar ? 'العيادة' : 'Clinic'}</th>
                  <th>{ar ? 'المحافظة' : 'Governorate'}</th>
                  <th>{ar ? 'الحالة' : 'Status'}</th>
                  <th>{ar ? 'الباقة' : 'Plan'}</th>
                  <th>{ar ? 'تاريخ الإنشاء' : 'Created'}</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id}>
                    <td>
                      <p className="font-semibold text-ink-900">{ar ? row.nameAr ?? row.name : row.name}</p>
                      <p className="text-xs text-ink-500">{row.phone ?? row.email ?? row.slug}</p>
                    </td>
                    <td>{row.governorate ?? '—'}</td>
                    <td>
                      <span className={`badge ${statusTone(row.status)}`}>{statusLabel(row.status, locale)}</span>
                    </td>
                    <td>{row.subscription ? (ar ? row.subscription.plan.nameAr ?? row.subscription.plan.name : row.subscription.plan.name) : '—'}</td>
                    <td>{formatDateOnly(row.createdAt, locale)}</td>
                    <td className="text-end">
                      <Link href={`/admin/subscriptions?clinicId=${row.id}`} className="text-sm font-medium text-brand-700">
                        {ar ? 'الاشتراك' : 'Subscription'}
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        )}
      </Card>

      <Pagination page={page} totalPages={totalPages} basePath="/admin/clinics" query={{ search }} />
    </>
  );
}
