'use client';

import Link from 'next/link';
import type { DashboardPeriod } from '@/hooks/useDashboardData';

const PERIODS: Array<{ key: DashboardPeriod; label: string }> = [
  { key: 'today', label: 'Hôm nay' },
  { key: '7days', label: '7 ngày' },
  { key: '30days', label: '30 ngày' },
  { key: 'this_month', label: 'Tháng này' },
  { key: 'custom', label: 'Tùy chọn' },
];

type Props = {
  period: DashboardPeriod;
  onPeriodChange: (period: DashboardPeriod) => void;
  startDate: string;
  endDate: string;
  onStartDateChange: (value: string) => void;
  onEndDateChange: (value: string) => void;
  lowStockCount: number;
  pendingAdjustmentCount: number;
  isRefreshing: boolean;
  lastUpdated?: Date;
  onRefresh: () => void;
};

export function ManagerFilterBar({
  period,
  onPeriodChange,
  startDate,
  endDate,
  onStartDateChange,
  onEndDateChange,
  lowStockCount,
  pendingAdjustmentCount,
  isRefreshing,
  lastUpdated,
  onRefresh,
}: Props) {
  const actionCount = lowStockCount + pendingAdjustmentCount;
  return (
    <section className="sticky top-16 z-20 -mx-4 -mt-4 flex flex-col gap-3 border-b border-slate-200/80 bg-white/95 px-4 py-2.5 shadow-2xs backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95 sm:-mx-6 sm:-mt-6 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800" role="group" aria-label="Khoảng thời gian dashboard">
          {PERIODS.map((option) => (
            <button
              key={option.key}
              type="button"
              onClick={() => onPeriodChange(option.key)}
              aria-pressed={period === option.key}
              className={`min-h-9 rounded-md px-3 text-xs font-semibold transition-colors ${period === option.key ? 'bg-white text-blue-700 shadow-sm dark:bg-slate-700 dark:text-blue-300' : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'}`}
            >
              {option.label}
            </button>
          ))}
        </div>
        {period === 'custom' && (
          <div className="flex flex-wrap items-center gap-2" aria-label="Khoảng ngày tùy chọn">
            <label className="sr-only" htmlFor="manager-start-date">Từ ngày</label>
            <input id="manager-start-date" type="date" value={startDate} onChange={(event) => onStartDateChange(event.target.value)} className="min-h-9 rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200" />
            <span className="text-xs text-slate-400">đến</span>
            <label className="sr-only" htmlFor="manager-end-date">Đến ngày</label>
            <input id="manager-end-date" type="date" value={endDate} min={startDate || undefined} onChange={(event) => onEndDateChange(event.target.value)} className="min-h-9 rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200" />
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 lg:justify-end">
        <Link href="/inventory" className="relative inline-flex min-h-9 items-center gap-2 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800">
          <span className="material-symbols-outlined text-base" aria-hidden="true">inventory_2</span>
          Kho vật tư
          {actionCount > 0 && <span className="rounded-full bg-amber-100 px-1.5 py-0.5 font-mono text-[10px] text-amber-800 dark:bg-amber-950 dark:text-amber-200">{actionCount}</span>}
        </Link>
        <Link href="/reports" className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800">
          <span className="material-symbols-outlined text-base" aria-hidden="true">monitoring</span>
          Báo cáo chi tiết
        </Link>
        <span className="hidden text-[11px] tabular-nums text-slate-400 xl:inline">{lastUpdated ? `Đồng bộ ${lastUpdated.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}` : 'Chưa đồng bộ'}</span>
        <button type="button" onClick={onRefresh} disabled={isRefreshing} className="inline-flex min-h-9 items-center gap-2 rounded-lg bg-blue-700 px-3 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-60">
          <span className={`material-symbols-outlined text-base ${isRefreshing ? 'animate-spin' : ''}`} aria-hidden="true">sync</span>
          {isRefreshing ? 'Đang tải' : 'Làm mới'}
        </button>
      </div>
    </section>
  );
}
