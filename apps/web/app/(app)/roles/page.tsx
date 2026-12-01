import Link from 'next/link';
import { getLocale, t } from '@/lib/i18n';
import { apiFetch, ApiError } from '@/lib/api';
import { roleLabel } from '@/lib/format';
import { Card, ErrorNote, PageHeader } from '@/components/ui';

interface RoleRow {
  id: string;
  name: string;
  nameAr: string | null;
  isSystem: boolean;
  permissions: Array<{ permission: { key: string; name: string; nameAr: string | null } }>;
}

export default async function RolesPage({
  searchParams,
}: {
  searchParams: { roleId?: string };
}) {
  const locale = getLocale();
  const ar = locale === 'ar';
  let roles: RoleRow[] = [];
  let error: string | null = null;
  try {
    roles = await apiFetch<RoleRow[]>('/roles');
  } catch (err) {
    error = err instanceof ApiError ? err.message : t(locale, 'common.error');
  }

  const selectedRole = roles.find((r) => r.id === searchParams.roleId) ?? roles[0] ?? null;

  return (
    <div className="space-y-5">
      <PageHeader
        breadcrumb={ar ? 'الرئيسية › الإدارة › الأدوار والصلاحيات' : 'Home › Admin › Roles & Permissions'}
        title={ar ? 'الأدوار والصلاحيات' : t(locale, 'roles.title')}
        subtitle={ar ? 'إدارة الأدوار وتحديد الصلاحيات المفروضة من الخادم' : 'Available roles and their server-enforced permissions'}
      />
      <ErrorNote message={error ?? undefined} />

      {roles.length > 0 ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <Card title={ar ? 'الأدوار' : 'Roles'}>
              <ul className="space-y-1.5">
                {roles.map((role) => {
                  const active = selectedRole?.id === role.id;
                  const label = ar ? role.nameAr ?? roleLabel(role.name, locale) : roleLabel(role.name, locale);
                  return (
                    <li key={role.id}>
                      <Link
                        href={`/roles?roleId=${role.id}`}
                        className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                          active ? 'bg-brand-600 text-white shadow-sm' : 'bg-slate-50 text-ink-800 hover:bg-slate-100'
                        }`}
                      >
                        <span>{label}</span>
                        <span className={`text-xs ${active ? 'text-white/85' : 'text-slate-400'}`}>
                          {role.permissions.length}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </Card>
          </div>

          <div className="lg:col-span-8">
            {selectedRole ? (
              <Card
                title={ar ? selectedRole.nameAr ?? roleLabel(selectedRole.name, locale) : roleLabel(selectedRole.name, locale)}
                actions={
                  <span className={selectedRole.isSystem ? 'badge-info' : 'badge-muted'}>
                    {selectedRole.isSystem ? (ar ? 'دور نظام' : 'System role') : ar ? 'دور مخصص' : 'Custom role'}
                  </span>
                }
              >
                <p className="mb-4 text-xs font-medium text-slate-500">
                  {ar
                    ? `يحتوي هذا الدور على ${selectedRole.permissions.length} صلاحية مفعلة:`
                    : `This role has ${selectedRole.permissions.length} active permissions:`}
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {selectedRole.permissions.map((rp) => (
                    <div
                      key={rp.permission.key}
                      className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2 text-xs"
                    >
                      <span className="font-medium text-ink-900">
                        {ar ? rp.permission.nameAr || rp.permission.name : rp.permission.name}
                      </span>
                      <code className="rounded bg-white px-1.5 py-0.5 text-[10px] text-slate-500" dir="ltr">
                        {rp.permission.key}
                      </code>
                    </div>
                  ))}
                </div>
              </Card>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
