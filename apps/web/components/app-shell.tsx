'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState, type FormEvent, type ReactNode } from 'react';
import { LocaleSwitcher } from './locale-switcher';
import { ClinicProLogoMark } from './logo';
import { getInitials } from '@/lib/format';

export type NavIconName =
  | 'dashboard'
  | 'reception'
  | 'appointments'
  | 'patients'
  | 'encounters'
  | 'prescriptions'
  | 'lab'
  | 'doctors'
  | 'services'
  | 'invoices'
  | 'payments'
  | 'expenses'
  | 'cashboxes'
  | 'reports'
  | 'branches'
  | 'staff'
  | 'roles'
  | 'audit'
  | 'subscription'
  | 'settings'
  | 'insurance'
  | 'inventory'
  | 'support'
  | 'admin';

export interface ShellNavItem {
  href: string;
  label: string;
  icon: NavIconName;
}

export interface ShellNavSection {
  title: string;
  items: ShellNavItem[];
}

function NavIcon({ name, active }: { name: NavIconName; active?: boolean }) {
  const cls = `h-[18px] w-[18px] shrink-0 transition-colors ${active ? 'text-brand-600' : 'text-slate-400 group-hover:text-brand-600'}`;
  const common = { className: cls, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true };

  switch (name) {
    case 'dashboard':
      return (
        <svg {...common}>
          <rect x="3" y="3" width="7" height="9" rx="1.5" />
          <rect x="14" y="3" width="7" height="5" rx="1.5" />
          <rect x="14" y="12" width="7" height="9" rx="1.5" />
          <rect x="3" y="16" width="7" height="5" rx="1.5" />
        </svg>
      );
    case 'reception':
      return (
        <svg {...common}>
          <path d="M3 18h18" />
          <path d="M5 18v-2a7 7 0 0 1 14 0v2" />
          <path d="M12 6v3" />
          <path d="M9 6h6" />
        </svg>
      );
    case 'appointments':
      return (
        <svg {...common}>
          <rect x="3" y="4" width="18" height="18" rx="2" />
          <path d="M16 2v4M8 2v4M3 10h18" />
        </svg>
      );
    case 'patients':
      return (
        <svg {...common}>
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
    case 'encounters':
      return (
        <svg {...common}>
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <path d="M14 2v6h6M9 15h6M12 12v6" />
        </svg>
      );
    case 'prescriptions':
      return (
        <svg {...common}>
          <path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z" />
          <path d="m8.5 8.5 7 7" />
        </svg>
      );
    case 'lab':
      return (
        <svg {...common}>
          <path d="M9 3h6M10 3v6l-5 8a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-8V3" />
          <path d="M7.5 14h9" />
        </svg>
      );
    case 'doctors':
      return (
        <svg {...common}>
          <path d="M4.8 2.3A.3.3 0 1 0 5 2H4a2 2 0 0 0-2 2v5a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6V4a2 2 0 0 0-2-2h-1a.2.2 0 1 0 .3.3" />
          <path d="M8 15v1a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6v-4" />
          <circle cx="20" cy="10" r="2" />
        </svg>
      );
    case 'services':
      return (
        <svg {...common}>
          <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
        </svg>
      );
    case 'invoices':
      return (
        <svg {...common}>
          <path d="M4 2v20l3-2 3 2 3-2 3 2 4-2V2Z" />
          <path d="M8 7h8M8 11h8M8 15h5" />
        </svg>
      );
    case 'payments':
      return (
        <svg {...common}>
          <rect x="2" y="5" width="20" height="14" rx="2" />
          <path d="M2 10h20" />
        </svg>
      );
    case 'expenses':
      return (
        <svg {...common}>
          <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
        </svg>
      );
    case 'cashboxes':
      return (
        <svg {...common}>
          <path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1" />
          <path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4" />
        </svg>
      );
    case 'reports':
      return (
        <svg {...common}>
          <path d="M3 3v18h18" />
          <path d="m19 9-5 5-4-4-3 3" />
        </svg>
      );
    case 'branches':
      return (
        <svg {...common}>
          <path d="M3 21h18M5 21V7l8-4v18M19 21V11l-6-4" />
          <path d="M9 9v.01M9 12v.01M9 15v.01M9 18v.01" />
        </svg>
      );
    case 'staff':
      return (
        <svg {...common}>
          <circle cx="12" cy="8" r="4" />
          <path d="M5 20a7 7 0 0 1 14 0" />
        </svg>
      );
    case 'roles':
      return (
        <svg {...common}>
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
        </svg>
      );
    case 'audit':
      return (
        <svg {...common}>
          <path d="M12 8v4l3 3" />
          <circle cx="12" cy="12" r="9" />
        </svg>
      );
    case 'subscription':
      return (
        <svg {...common}>
          <path d="M12 2l3 6 6 .9-4.5 4.3 1.1 6.3L12 16.5 6.4 19.5l1.1-6.3L3 8.9 9 8l3-6Z" />
        </svg>
      );
    case 'admin':
      return (
        <svg {...common}>
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <path d="M3 9h18M9 21V9" />
        </svg>
      );
    case 'insurance':
      return (
        <svg {...common}>
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      );
    case 'inventory':
      return (
        <svg {...common}>
          <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
          <path d="m3.3 7 8.7 5 8.7-5M12 22V12" />
        </svg>
      );
    case 'support':
      return (
        <svg {...common}>
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
      );
    case 'settings':
    default:
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 0 1 0 4h-.09c-.66 0-1.25.4-1.51 1Z" />
        </svg>
      );
  }
}

export function AppShell({
  locale,
  appName,
  clinicName,
  userName,
  userRole,
  logoutLabel,
  sections,
  logoutAction,
  children,
}: {
  locale: 'ar' | 'en';
  appName: string;
  clinicName: string;
  userName: string;
  userRole: string;
  logoutLabel: string;
  sections: ShellNavSection[];
  logoutAction: () => Promise<void>;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const isActive = (href: string) => (href === '/dashboard' ? pathname === '/dashboard' : pathname === href || pathname.startsWith(`${href}/`));

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const q = searchTerm.trim();
    router.push(q ? `/patients?search=${encodeURIComponent(q)}` : '/patients');
    setMobileOpen(false);
  };

  const renderSidebarBody = (isMobile = false) => (
    <div className="flex h-full flex-col">
      <div className={`flex items-center gap-3 border-b border-slate-100 px-4 py-4 ${collapsed && !isMobile ? 'justify-center px-2' : ''}`}>
        <ClinicProLogoMark size={36} />
        {!collapsed || isMobile ? (
          <div className="min-w-0">
            <p className="truncate text-base font-extrabold tracking-tight text-ink-900">
              <span>Clinic</span>
              <span className="text-brand-600">Pro</span>
            </p>
            <p className="truncate text-[11px] text-slate-500">{clinicName}</p>
          </div>
        ) : null}
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {sections.map((section) => (
          <div key={section.title}>
            {!collapsed || isMobile ? (
              <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                {section.title}
              </p>
            ) : null}
            <ul className="space-y-0.5">
              {section.items.map((item) => {
                const active = isActive(item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      title={collapsed && !isMobile ? item.label : undefined}
                      className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13.5px] font-medium transition-all ${
                        active
                          ? 'bg-brand-50 text-brand-700 shadow-[inset_0_0_0_1px_rgba(29,102,240,0.1)] font-bold'
                          : 'text-slate-600 hover:bg-slate-50 hover:text-brand-600'
                      } ${collapsed && !isMobile ? 'justify-center px-2' : ''}`}
                    >
                      <NavIcon name={item.icon} active={active} />
                      {!collapsed || isMobile ? <span className="truncate">{item.label}</span> : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {!collapsed || isMobile ? (
        <div className="p-3">
          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/90 p-3.5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-brand-600 shadow-sm">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M3 18v-6a9 9 0 0 1 18 0v6" />
                  <path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z" />
                </svg>
              </span>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-ink-900">{locale === 'ar' ? 'إدارة العيادة والدعم' : '24/7 Clinic Support'}</p>
                <p className="truncate text-[11px] text-slate-500">{clinicName}</p>
              </div>
            </div>
            <Link
              href="/settings"
              onClick={() => setMobileOpen(false)}
              className="mt-3 block w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-center text-xs font-semibold text-ink-700 transition hover:bg-slate-100"
            >
              {locale === 'ar' ? 'إعدادات العيادة' : 'Clinic Settings'}
            </Link>
          </div>
        </div>
      ) : null}
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f6f8fc] lg:flex">
      {/* Desktop sidebar */}
      <aside
        className={`hidden shrink-0 border-e border-slate-200/80 bg-white transition-all duration-200 lg:flex lg:flex-col ${
          collapsed ? 'w-[76px]' : 'w-64'
        }`}
      >
        {renderSidebarBody(false)}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-white shadow-xl">
            {renderSidebarBody(true)}
          </aside>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 lg:hidden"
              aria-label={locale === 'ar' ? 'فتح القائمة' : 'Open menu'}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                <path d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => setCollapsed((prev) => !prev)}
              className="hidden h-9 w-9 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 lg:flex"
              aria-label={locale === 'ar' ? 'طي القائمة الجانبية' : 'Toggle sidebar'}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                <path d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <span className="text-sm font-bold text-ink-900 lg:hidden">{appName}</span>
          </div>

          <form onSubmit={handleSearch} className="hidden max-w-md flex-1 md:block">
            <div className="relative">
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={locale === 'ar' ? 'ابحث عن مريض بالاسم أو الهاتف أو رقم الملف...' : 'Search patients by name, phone, or MRN...'}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/80 py-2 pe-10 ps-4 text-sm text-ink-900 placeholder:text-slate-400 focus:border-brand-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-100"
              />
              <button
                type="submit"
                aria-label={locale === 'ar' ? 'بحث' : 'Search'}
                className="absolute inset-y-0 end-0 flex items-center pe-3 text-slate-400 hover:text-brand-600"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                  <circle cx="11" cy="11" r="8" />
                  <path d="m21 21-4.3-4.3" />
                </svg>
              </button>
            </div>
          </form>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/notifications"
              title={locale === 'ar' ? 'الإشعارات والتنبيهات' : 'Notifications'}
              className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200/80 bg-white text-slate-500 transition hover:bg-slate-50 hover:text-ink-900"
            >
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                <path d="M13.73 21a2 2 0 0 1-3.46 0" />
              </svg>
              <span className="absolute end-2 top-2 h-1.5 w-1.5 rounded-full bg-rose-500" />
            </Link>

            <LocaleSwitcher current={locale} />

            <Link href="/account" className="hidden items-center gap-2.5 border-s border-slate-200 ps-3 transition hover:opacity-85 sm:flex">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-600 to-brand-500 text-xs font-bold text-white shadow-sm">
                {getInitials(userName)}
              </div>
              <div className="leading-tight">
                <p className="text-xs font-semibold text-ink-900">{userName}</p>
                {userRole ? <p className="text-[11px] text-slate-500">{userRole}</p> : null}
              </div>
            </Link>

            <form action={logoutAction}>
              <button type="submit" className="btn-secondary btn-sm rounded-xl">
                {logoutLabel}
              </button>
            </form>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-7">{children}</main>
      </div>
    </div>
  );
}
