'use client';

import { formatNumber, formatVND } from '@/lib/utils/formatters';
import type { KPIMetric } from '@/hooks/useDashboardData';

const TILE_THEMES = [
  {
    container: 'bg-[#0c2340] text-white shadow-md border border-[#0c2340]',
    label: 'text-zinc-300',
    value: 'text-white',
    unit: 'text-zinc-300',
    icon: 'text-zinc-200',
    iconBg: 'bg-white/10 border border-white/15',
    helper: 'text-zinc-300/90',
    divider: 'border-white/10',
    track: 'bg-white/20',
    bar: 'bg-white',
    badge: 'bg-white/15 text-white',
  },
  {
    container: 'bg-[#0050cd] text-white shadow-md shadow-[#0050cd]/20 border border-[#0043ad]',
    label: 'text-blue-100',
    value: 'text-white',
    unit: 'text-blue-100',
    icon: 'text-blue-100',
    iconBg: 'bg-white/15 border border-white/15',
    helper: 'text-blue-100/90',
    divider: 'border-white/15',
    track: 'bg-white/25',
    bar: 'bg-white',
    badge: 'bg-white/20 text-white',
  },
  {
    container: 'bg-[#e4e7ec] text-zinc-900 shadow-xs border border-slate-300/80',
    label: 'text-slate-700',
    value: 'text-zinc-900',
    unit: 'text-slate-600',
    icon: 'text-slate-700',
    iconBg: 'bg-white border border-slate-300/80',
    helper: 'text-slate-600',
    divider: 'border-black/10',
    track: 'bg-slate-300',
    bar: 'bg-[#0050cd]',
    badge: 'bg-white text-zinc-900 border border-slate-300',
  },
  {
    container: 'bg-[#111827] text-white shadow-md border border-slate-800',
    label: 'text-slate-300',
    value: 'text-white',
    unit: 'text-slate-300',
    icon: 'text-amber-300',
    iconBg: 'bg-white/10 border border-white/15',
    helper: 'text-slate-300/90',
    divider: 'border-white/10',
    track: 'bg-white/20',
    bar: 'bg-amber-400',
    badge: 'bg-rose-500/20 text-rose-200 border border-rose-400/30',
  },
];

const ICONS: Record<string, string> = {
  totalRevenue: 'payments',
  activeWorkOrders: 'car_repair',
  qcPassRate: 'verified',
  criticalAlerts: 'warning',
};

type Props = {
  kpis: KPIMetric[];
  isLoading: boolean;
  onRevenue: () => void;
  onWip: () => void;
  onQuality: () => void;
  onAlerts: () => void;
};

export function ManagerKpiStrip({ kpis, isLoading, onRevenue, onWip, onQuality, onAlerts }: Props) {
  const actions: Record<string, () => void> = {
    totalRevenue: onRevenue,
    activeWorkOrders: onWip,
    qcPassRate: onQuality,
    criticalAlerts: onAlerts,
  };

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Đang tải KPI">
        {[0, 1, 2, 3].map((key) => (
          <div
            key={key}
            className="min-h-[144px] animate-pulse rounded-2xl border border-slate-200/80 bg-white p-5 flex flex-col justify-between dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-center justify-between">
              <div className="h-3.5 w-28 rounded bg-slate-200 dark:bg-slate-700" />
              <div className="h-9 w-9 rounded-xl bg-slate-100 dark:bg-slate-800" />
            </div>
            <div className="mt-3 h-8 w-32 rounded bg-slate-200 dark:bg-slate-700" />
            <div className="mt-3 h-3 w-40 rounded bg-slate-100 dark:bg-slate-800" />
          </div>
        ))}
      </div>
    );
  }

  if (!kpis.length) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
        Chưa có chỉ số để hiển thị.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {kpis.map((kpi, index) => {
        const theme = TILE_THEMES[index % TILE_THEMES.length];
        const iconName = ICONS[kpi.key] || 'analytics';
        const value =
          kpi.format === 'currency'
            ? formatVND(Number(kpi.value) || 0, true)
            : kpi.format === 'percent' && kpi.value !== '—'
            ? `${formatNumber(Number(kpi.value))}%`
            : typeof kpi.value === 'number'
            ? formatNumber(kpi.value)
            : kpi.value;

        const meta = kpi.meta || {};
        const helper =
          kpi.key === 'totalRevenue'
            ? `Chờ thu: ${formatVND(Number(meta.unpaidAmountDue) || 0, true)}`
            : kpi.key === 'activeWorkOrders'
            ? `${Number(meta.inExecutionCount) || 0} đang thi công · ${Number(meta.waitingCount) || 0} đang chờ`
            : kpi.key === 'qcPassRate'
            ? `${Number(meta.qcFail) || 0} không đạt · ${Number(meta.reworkJobsCount) || 0} làm lại`
            : `${Number(meta.overdueJobsCount) || 0} quá hạn · ${Number(meta.pendingAdjustmentsCount) || 0} phiếu kho chờ`;

        const progress = Math.max(0, Math.min(100, Number(meta.inExecutionPct) || 0));
        const numVal = typeof kpi.value === 'number' ? kpi.value : Number(kpi.value);
        const prevVal = typeof kpi.prevValue === 'number' ? kpi.prevValue : undefined;
        const delta =
          prevVal !== undefined && !isNaN(numVal) && prevVal > 0
            ? ((numVal - prevVal) / prevVal) * 100
            : null;

        return (
          <button
            key={kpi.key}
            type="button"
            data-testid="kpi-card"
            onClick={actions[kpi.key]}
            className={`min-h-[144px] rounded-2xl p-5 text-left flex flex-col justify-between transition-all hover:-translate-y-0.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0050cd] ${theme.container}`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <span className={`block truncate text-xs font-semibold tracking-wide ${theme.label}`}>
                  {kpi.label}
                </span>
                <div className="mt-2 flex flex-wrap items-baseline gap-2">
                  <span className={`font-mono text-2xl sm:text-3xl font-extrabold tracking-tight tabular-nums ${theme.value}`}>
                    {value}
                  </span>
                  {kpi.unit && (
                    <span className={`text-xs font-medium ${theme.unit}`}>{kpi.unit}</span>
                  )}
                  {delta !== null && (
                    <span className={`rounded-md px-2 py-0.5 font-mono text-xs font-semibold tabular-nums ${theme.badge}`}>
                      {delta > 0 ? '+' : ''}{delta.toFixed(1)}%
                    </span>
                  )}
                </div>
              </div>
              <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${theme.iconBg}`}>
                <span className={`material-symbols-outlined text-[18px] ${theme.icon}`} aria-hidden="true">
                  {iconName}
                </span>
              </div>
            </div>

            {kpi.key === 'activeWorkOrders' ? (
              <div className={`mt-3 pt-2.5 border-t ${theme.divider}`}>
                <div className={`mb-1.5 h-1.5 w-full overflow-hidden rounded-full ${theme.track}`}>
                  <div
                    style={{ width: `${progress}%` }}
                    className={`h-full rounded-full transition-[width] duration-300 ${theme.bar}`}
                  />
                </div>
                <p className={`truncate text-[11px] font-medium ${theme.helper}`}>{helper}</p>
              </div>
            ) : (
              <div className={`mt-3 pt-2.5 border-t ${theme.divider}`}>
                <p className={`truncate text-[11px] ${theme.helper}`}>{helper}</p>
              </div>
            )}
          </button>
        );
      })}
    </div>
  );
}
