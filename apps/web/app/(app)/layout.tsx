import { redirect } from 'next/navigation';
import { getLocale, t, type TranslationKey } from '@/lib/i18n';
import { getAccessToken } from '@/lib/session';
import { apiFetch } from '@/lib/api';
import { roleLabel } from '@/lib/format';
import { logoutAction } from '@/app/actions/auth';
import { AppShell, type NavIconName, type ShellNavSection } from '@/components/app-shell';

interface MeResponse {
  user: { id: string; fullName: string; email: string };
  tenant: {
    clinicId: string | null;
    clinicName: string | null;
    permissions: string[];
    roles: string[];
    branches: { id: string; name: string }[];
  } | null;
}

interface NavItemConfig {
  href: string;
  key: TranslationKey;
  icon: NavIconName;
  permission?: string;
}

interface NavSectionConfig {
  titleKey: TranslationKey;
  items: NavItemConfig[];
}

const SECTIONS: NavSectionConfig[] = [
  {
    titleKey: 'nav.section.clinic',
    items: [
      { href: '/dashboard', key: 'nav.dashboard', icon: 'dashboard' },
      { href: '/reception', key: 'nav.reception', icon: 'reception', permission: 'appointment:view' },
      { href: '/appointments', key: 'nav.appointments', icon: 'appointments', permission: 'appointment:view' },
      { href: '/patients', key: 'nav.patients', icon: 'patients', permission: 'patient:view' },
    ],
  },
  {
    titleKey: 'nav.section.clinical',
    items: [
      { href: '/encounters', key: 'nav.encounters', icon: 'encounters', permission: 'medical:view' },
      { href: '/prescriptions', key: 'nav.prescriptions', icon: 'prescriptions', permission: 'medical:view' },
      { href: '/lab', key: 'nav.lab', icon: 'lab', permission: 'lab:manage' },
      { href: '/doctors', key: 'nav.doctors', icon: 'doctors', permission: 'doctor:view' },
      { href: '/services', key: 'nav.services', icon: 'services', permission: 'service:manage' },
      { href: '/inventory', key: 'nav.inventory', icon: 'inventory', permission: 'inventory:manage' },
    ],
  },
  {
    titleKey: 'nav.section.finance',
    items: [
      { href: '/invoices', key: 'nav.invoices', icon: 'invoices', permission: 'invoice:view' },
      { href: '/payments', key: 'nav.payments', icon: 'payments', permission: 'invoice:view' },
      { href: '/expenses', key: 'nav.expenses', icon: 'expenses', permission: 'expense:manage' },
      { href: '/cashboxes', key: 'nav.cashboxes', icon: 'cashboxes', permission: 'cashbox:manage' },
      { href: '/insurance', key: 'nav.insurance', icon: 'insurance', permission: 'insurance:manage' },
      { href: '/reports', key: 'nav.reports', icon: 'reports', permission: 'report:view' },
    ],
  },
  {
    titleKey: 'nav.section.admin',
    items: [
      { href: '/branches', key: 'nav.branches', icon: 'branches', permission: 'branch:manage' },
      { href: '/staff', key: 'nav.staff', icon: 'staff', permission: 'user:manage' },
      { href: '/roles', key: 'nav.roles', icon: 'roles', permission: 'role:manage' },
      { href: '/audit', key: 'nav.audit', icon: 'audit', permission: 'audit:view' },
      { href: '/subscription', key: 'nav.subscription', icon: 'subscription' },
      { href: '/support', key: 'nav.support', icon: 'support' },
      { href: '/settings', key: 'nav.settings', icon: 'settings' },
      { href: '/admin', key: 'nav.admin', icon: 'admin', permission: 'platform:admin' },
    ],
  },
];

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const token = getAccessToken();
  if (!token) redirect('/login');

  let me: MeResponse;
  try {
    me = await apiFetch<MeResponse>('/auth/me');
  } catch {
    redirect('/login');
  }

  const locale = getLocale();
  const permissions = new Set(me.tenant?.permissions ?? []);
  const roles = me.tenant?.roles ?? [];

  if (!me.tenant?.clinicId) {
    if (roles.includes('patient')) redirect('/portal');
    if (permissions.has('platform:admin')) redirect('/admin');
  }

  const visibleSections: ShellNavSection[] = SECTIONS.map((section) => ({
    title: t(locale, section.titleKey),
    items: section.items
      .filter((item) => !item.permission || permissions.has(item.permission))
      .map((item) => ({
        href: item.href,
        label: t(locale, item.key),
        icon: item.icon,
      })),
  })).filter((section) => section.items.length > 0);

  return (
    <AppShell
      locale={locale}
      appName={t(locale, 'appName')}
      clinicName={me.tenant?.clinicName ?? t(locale, 'tagline')}
      userName={me.user.fullName}
      userRole={roles.map((role) => roleLabel(role, locale)).join('، ')}
      logoutLabel={t(locale, 'common.logout')}
      sections={visibleSections}
      logoutAction={logoutAction}
    >
      {children}
    </AppShell>
  );
}
