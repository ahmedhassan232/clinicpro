import Link from 'next/link';
import type { ReactNode } from 'react';

export function PageHeader({
  title,
  subtitle,
  breadcrumb,
  actions,
}: {
  title: string;
  subtitle?: string;
  breadcrumb?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        {breadcrumb ? <p className="mb-1 text-xs font-medium text-slate-400">{breadcrumb}</p> : null}
        <h1 className="text-2xl font-bold tracking-tight text-ink-900">{title}</h1>
        {subtitle ? <p className="mt-1 text-sm text-ink-500">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  tone = 'brand',
  icon,
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: 'brand' | 'emerald' | 'amber' | 'rose' | 'slate' | 'violet';
  icon?: ReactNode;
}) {
  const tones: Record<string, { iconBg: string; valColor: string; hintTone: string }> = {
    brand: { iconBg: 'bg-sky-50 text-brand-600', valColor: 'text-ink-900', hintTone: 'text-emerald-600' },
    emerald: { iconBg: 'bg-emerald-50 text-emerald-600', valColor: 'text-ink-900', hintTone: 'text-emerald-600' },
    amber: { iconBg: 'bg-amber-50 text-amber-600', valColor: 'text-ink-900', hintTone: 'text-emerald-600' },
    rose: { iconBg: 'bg-rose-50 text-rose-600', valColor: 'text-ink-900', hintTone: 'text-rose-600' },
    violet: { iconBg: 'bg-violet-50 text-violet-600', valColor: 'text-ink-900', hintTone: 'text-emerald-600' },
    slate: { iconBg: 'bg-slate-100 text-ink-500', valColor: 'text-ink-900', hintTone: 'text-emerald-600' },
  };
  const t = tones[tone] ?? tones.brand;
  const defaultIcon = (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M3 3v18h18" />
      <path d="m19 9-5 5-4-4-3 3" />
    </svg>
  );
  return (
    <div className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_10px_30px_-24px_rgba(15,23,42,0.15)]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-ink-500">{label}</p>
          <p className={`mt-2 text-[26px] font-extrabold leading-none tracking-tight ${t.valColor}`}>{value}</p>
        </div>
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${t.iconBg}`} aria-hidden>
          {icon ?? defaultIcon}
        </span>
      </div>
      {hint ? <p className={`mt-2 text-[11px] font-semibold ${t.hintTone}`}>{hint}</p> : null}
    </div>
  );
}

export function EmptyState({ message, action }: { message: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 px-6 py-14 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
          <path d="M4 7h16M4 12h16M4 17h10" strokeLinecap="round" />
        </svg>
      </div>
      <p className="text-sm text-ink-500">{message}</p>
      {action}
    </div>
  );
}

export function Card({ title, children, actions }: { title?: string; children: ReactNode; actions?: ReactNode }) {
  return (
    <section className="card overflow-hidden">
      {title ? (
        <header className="card-header">
          <h2 className="text-base font-semibold text-ink-900">{title}</h2>
          {actions}
        </header>
      ) : null}
      <div className="card-body">{children}</div>
    </section>
  );
}

export function ErrorNote({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <div className="alert-error mb-4" role="alert">
      {message}
    </div>
  );
}

export function SuccessNote({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <div className="alert-success mb-4" role="status">
      {message}
    </div>
  );
}

export function TableWrap({ children }: { children: ReactNode }) {
  return <div className="overflow-x-auto">{children}</div>;
}

export function Pagination({
  page,
  totalPages,
  basePath,
  query = {},
}: {
  page: number;
  totalPages: number;
  basePath: string;
  query?: Record<string, string | undefined>;
}) {
  if (totalPages <= 1) return null;
  const buildHref = (target: number) => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) if (value) params.set(key, value);
    params.set('page', String(target));
    return `${basePath}?${params.toString()}`;
  };
  return (
    <nav className="flex items-center justify-between gap-3 border-t border-slate-100 px-5 py-3 text-sm">
      {page > 1 ? (
        <Link className="btn-secondary btn-sm" href={buildHref(page - 1)}>
          ‹
        </Link>
      ) : (
        <span />
      )}
      <span className="text-ink-500">
        {page} / {totalPages}
      </span>
      {page < totalPages ? (
        <Link className="btn-secondary btn-sm" href={buildHref(page + 1)}>
          ›
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}

export function SubmitButton({ label, pendingLabel }: { label: string; pendingLabel?: string }) {
  return (
    <button type="submit" className="btn-primary" aria-live="polite">
      {label}
    </button>
  );
}
