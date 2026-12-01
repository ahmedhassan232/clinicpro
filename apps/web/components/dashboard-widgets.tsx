import Link from 'next/link';
import type { ReactNode } from 'react';

export type KpiAccent = 'blue' | 'emerald' | 'purple' | 'amber';

const ACCENT_STYLES: Record<
  KpiAccent,
  {
    iconBg: string;
    iconText: string;
    subText: string;
    stroke: string;
    fill: string;
  }
> = {
  blue: {
    iconBg: 'bg-sky-50 ring-1 ring-sky-100',
    iconText: 'text-sky-600',
    subText: 'text-emerald-600',
    stroke: '#0284c7',
    fill: '#38bdf8',
  },
  emerald: {
    iconBg: 'bg-emerald-50 ring-1 ring-emerald-100',
    iconText: 'text-emerald-600',
    subText: 'text-emerald-600',
    stroke: '#059669',
    fill: '#34d399',
  },
  purple: {
    iconBg: 'bg-violet-50 ring-1 ring-violet-100',
    iconText: 'text-violet-600',
    subText: 'text-violet-600',
    stroke: '#7c3aed',
    fill: '#a78bfa',
  },
  amber: {
    iconBg: 'bg-amber-50 ring-1 ring-amber-100',
    iconText: 'text-amber-600',
    subText: 'text-amber-600',
    stroke: '#d97706',
    fill: '#fbbf24',
  },
};

function buildSmoothPath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const midX = (p0.x + p1.x) / 2;
    d += ` C ${midX.toFixed(1)} ${p0.y.toFixed(1)}, ${midX.toFixed(1)} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
  }
  return d;
}

export function KpiSparkCard({
  label,
  value,
  sublabel,
  accent,
  icon,
  series,
}: {
  label: string;
  value: string;
  sublabel: string;
  accent: KpiAccent;
  icon: ReactNode;
  series: number[];
}) {
  const style = ACCENT_STYLES[accent];
  const safeSeries = series.length >= 2 ? series : [2, 4, 3, 5, 4, 6, 5];
  const minVal = Math.min(...safeSeries);
  const maxVal = Math.max(...safeSeries);
  const span = Math.max(maxVal - minVal, 1);

  const width = 240;
  const height = 42;
  const pts = safeSeries.map((val, idx) => ({
    x: (idx / (safeSeries.length - 1)) * width,
    y: height - 6 - ((val - minVal) / span) * (height - 14),
  }));
  const linePath = buildSmoothPath(pts);
  const areaPath = `${linePath} L ${width} ${height} L 0 ${height} Z`;
  const gradId = `spark-${accent}`;

  return (
    <div className="card relative flex flex-col justify-between overflow-hidden px-5 pb-3 pt-5 transition hover:border-slate-300/80">
      <div className="flex items-start gap-3.5">
        <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${style.iconBg} ${style.iconText}`}>
          {icon}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-medium text-slate-500">{label}</p>
          <p className="mt-1 truncate text-2xl font-bold tracking-tight text-ink-900">{value}</p>
          <p className={`mt-1 truncate text-[11.5px] font-medium ${style.subText}`}>{sublabel}</p>
        </div>
      </div>

      <div className="mt-3 -mx-5 -mb-3">
        <svg viewBox={`0 0 ${width} ${height}`} className="h-10 w-full" preserveAspectRatio="none" aria-hidden>
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={style.fill} stopOpacity="0.18" />
              <stop offset="100%" stopColor={style.fill} stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={areaPath} fill={`url(#${gradId})`} />
          <path d={linePath} fill="none" stroke={style.stroke} strokeWidth="2" strokeLinecap="round" />
        </svg>
      </div>
    </div>
  );
}

export interface DailySeriesPoint {
  label: string;
  count: number;
}

export function AppointmentsOverviewCard({
  title,
  rangeLabel,
  series,
  total,
  completed,
  cancelled,
  noShow,
  labels,
}: {
  title: string;
  rangeLabel: string;
  series: DailySeriesPoint[];
  total: number;
  completed: number;
  cancelled: number;
  noShow: number;
  labels: {
    total: string;
    completed: string;
    cancelled: string;
    noShow: string;
  };
}) {
  const width = 560;
  const height = 190;
  const padLeft = 34;
  const padRight = 18;
  const padTop = 16;
  const padBottom = 28;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const rawMax = Math.max(...series.map((p) => p.count), 4);
  const niceMax = Math.ceil(rawMax / 4) * 4;
  const gridTicks = [0, 0.25, 0.5, 0.75, 1];

  const points = series.map((item, idx) => {
    const x = series.length <= 1 ? padLeft + plotW / 2 : padLeft + (idx / (series.length - 1)) * plotW;
    const y = padTop + plotH - (item.count / niceMax) * plotH;
    return { x, y, ...item };
  });

  const linePath = buildSmoothPath(points);
  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`
      : '';

  const pct = (part: number) => (total > 0 ? Math.round((part / total) * 100) : 0);

  return (
    <section className="card flex h-full flex-col justify-between">
      <div className="flex items-center justify-between gap-3 px-5 pt-5">
        <h2 className="text-base font-semibold text-ink-900">{title}</h2>
        <span className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600">
          {rangeLabel}
        </span>
      </div>

      <div className="px-4 pt-3">
        <svg viewBox={`0 0 ${width} ${height}`} className="h-52 w-full overflow-visible" role="img" aria-label={title}>
          <defs>
            <linearGradient id="overviewAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {gridTicks.map((ratio) => {
            const y = padTop + plotH - ratio * plotH;
            const tickValue = Math.round(niceMax * ratio);
            return (
              <g key={ratio}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="#e2e8f0"
                  strokeDasharray="3 3"
                  strokeWidth="1"
                />
                <text x={padLeft - 8} y={y + 3} textAnchor="end" fontSize="10" fill="#94a3b8">
                  {tickValue}
                </text>
              </g>
            );
          })}

          {areaPath ? <path d={areaPath} fill="url(#overviewAreaGrad)" /> : null}
          {linePath ? <path d={linePath} fill="none" stroke="#2563eb" strokeWidth="2.4" strokeLinecap="round" /> : null}

          {points.map((pt, idx) => (
            <g key={`${pt.label}-${idx}`}>
              <circle cx={pt.x} cy={pt.y} r="4" fill="#ffffff" stroke="#2563eb" strokeWidth="2.2">
                <title>{`${pt.label}: ${pt.count}`}</title>
              </circle>
              <text x={pt.x} y={height - 6} textAnchor="middle" fontSize="10.5" fill="#64748b">
                {pt.label}
              </text>
            </g>
          ))}
        </svg>
      </div>

      <div className="mt-2 grid grid-cols-2 gap-3 border-t border-slate-100 px-5 py-4 sm:grid-cols-4">
        <div>
          <p className="text-[11px] font-medium text-slate-500">{labels.total}</p>
          <p className="mt-1 text-lg font-bold text-ink-900">{total}</p>
        </div>
        <div>
          <p className="text-[11px] font-medium text-slate-500">{labels.completed}</p>
          <p className="mt-1 flex items-baseline gap-1.5 text-lg font-bold text-ink-900">
            <span>{completed}</span>
            <span className="text-[11px] font-semibold text-emerald-600">{pct(completed)}%</span>
          </p>
        </div>
        <div>
          <p className="text-[11px] font-medium text-slate-500">{labels.cancelled}</p>
          <p className="mt-1 flex items-baseline gap-1.5 text-lg font-bold text-ink-900">
            <span>{cancelled}</span>
            <span className="text-[11px] font-semibold text-rose-600">{pct(cancelled)}%</span>
          </p>
        </div>
        <div>
          <p className="text-[11px] font-medium text-slate-500">{labels.noShow}</p>
          <p className="mt-1 flex items-baseline gap-1.5 text-lg font-bold text-ink-900">
            <span>{noShow}</span>
            <span className="text-[11px] font-semibold text-amber-600">{pct(noShow)}%</span>
          </p>
        </div>
      </div>
    </section>
  );
}

export interface QuickActionItem {
  href: string;
  title: string;
  subtitle: string;
  tone: 'teal' | 'blue' | 'purple' | 'amber';
  icon: ReactNode;
}

const ACTION_TONES: Record<QuickActionItem['tone'], string> = {
  teal: 'bg-teal-50 text-teal-600',
  blue: 'bg-sky-50 text-sky-600',
  purple: 'bg-violet-50 text-violet-600',
  amber: 'bg-amber-50 text-amber-600',
};

export function QuickActionsCard({ title, items }: { title: string; items: QuickActionItem[] }) {
  return (
    <section className="card flex h-full flex-col p-5">
      <h2 className="mb-3.5 text-base font-semibold text-ink-900">{title}</h2>
      <div className="flex flex-1 flex-col justify-between gap-2.5">
        {items.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="group flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-3 transition hover:border-brand-200 hover:bg-white hover:shadow-sm"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${ACTION_TONES[item.tone]}`}>
                {item.icon}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-ink-900">{item.title}</p>
                <p className="truncate text-xs text-slate-500">{item.subtitle}</p>
              </div>
            </div>
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="flip shrink-0 text-slate-400 transition group-hover:text-brand-600"
              aria-hidden
            >
              <path d="m9 18 6-6-6-6" />
            </svg>
          </Link>
        ))}
      </div>
    </section>
  );
}
