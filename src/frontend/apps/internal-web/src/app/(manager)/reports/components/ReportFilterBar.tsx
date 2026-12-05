'use client';

import { useEffect, useState, type ReactNode } from 'react';
import type { ReportFilters, ReportTab } from '../types';
import { ReportSelect } from './ReportSelect';

const tabs: Array<{ id: ReportTab; label: string; icon: string }> = [
  { id: 'executive', label: 'Tổng quan', icon: 'space_dashboard' },
  { id: 'financial', label: 'Tài chính', icon: 'payments' },
  { id: 'operations', label: 'Điều hành xưởng', icon: 'engineering' },
  { id: 'inventory', label: 'Tồn kho', icon: 'inventory_2' },
  { id: 'quality-warranty', label: 'Chất lượng & bảo hành', icon: 'verified' },
];

type DateRange = Pick<ReportFilters, 'startDate' | 'endDate'>;

const fieldClass = 'flex min-h-11 min-w-[150px] flex-1 flex-col justify-center rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-medium text-slate-500 transition-colors hover:border-slate-300 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-400 dark:hover:border-slate-600';
const controlClass = 'w-full bg-transparent font-mono text-sm font-medium text-slate-900 outline-none dark:text-slate-100';

export function ReportFilterBar({
  filters,
  onChange,
  onStatistics,
  onPendingDateChange,
  isLoading = false,
  actions,
}: {
  filters: ReportFilters;
  onChange: (filters: Partial<ReportFilters>) => void;
  onStatistics: (range: DateRange) => void;
  onPendingDateChange?: (pending: boolean) => void;
  isLoading?: boolean;
  actions?: ReactNode;
}) {
  const [startDate, setStartDate] = useState(filters.startDate);
  const [endDate, setEndDate] = useState(filters.endDate);

  useEffect(() => {
    setStartDate(filters.startDate);
    setEndDate(filters.endDate);
  }, [filters.startDate, filters.endDate]);

  const invalidRange = Boolean(startDate && endDate && startDate > endDate);
  const hasPendingDateChange = startDate !== filters.startDate || endDate !== filters.endDate;
  useEffect(() => onPendingDateChange?.(hasPendingDateChange), [hasPendingDateChange, onPendingDateChange]);
  const handleStatistics = () => onStatistics({ startDate, endDate });

  return (
    <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-4" aria-label="Bộ lọc báo cáo">
      <div className="flex min-w-0 flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div role="tablist" aria-label="Nhóm báo cáo" className="no-scrollbar flex min-w-0 gap-1 overflow-x-auto rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={filters.tab === tab.id}
              onClick={() => onChange({ tab: tab.id })}
              className={`flex min-h-10 shrink-0 items-center gap-2 rounded-lg px-3 text-xs font-semibold transition-colors ${filters.tab === tab.id
                ? 'bg-white text-blue-700 shadow-sm dark:bg-slate-700 dark:text-blue-300'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'}`}
            >
              <span aria-hidden="true" className="material-symbols-outlined text-[18px]">{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </div>
        {actions && <div className="flex shrink-0 justify-start xl:justify-end">{actions}</div>}
      </div>

      <div className="flex flex-wrap items-end gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
        <label className={fieldClass}>
          Từ ngày
          <input type="date" value={startDate} max={endDate || undefined} onChange={(event) => setStartDate(event.target.value)} className={controlClass} />
        </label>
        <label className={fieldClass}>
          Đến ngày
          <input type="date" value={endDate} min={startDate || undefined} onChange={(event) => setEndDate(event.target.value)} className={controlClass} />
        </label>

        {filters.tab === 'financial' && (
          <ReportSelect
            label="Cơ sở doanh thu"
            value={filters.basis}
            options={[
              { value: 'cash', label: 'Tiền đã thu' },
              { value: 'accrual', label: 'Hóa đơn đã phát hành' },
            ]}
            onChange={(basis) => onChange({ basis })}
          />
        )}
        {filters.tab === 'financial' && (
          <ReportSelect
            label="Lọc theo"
            value={filters.granularity}
            options={[
              { value: 'day', label: 'Ngày' },
              { value: 'week', label: 'Tuần' },
              { value: 'month', label: 'Tháng' },
            ]}
            onChange={(granularity) => onChange({ granularity })}
          />
        )}
        <button
          type="button"
          onClick={handleStatistics}
          disabled={isLoading || invalidRange}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 text-xs font-semibold text-white transition-colors hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <span aria-hidden="true" className="material-symbols-outlined text-[18px]">bar_chart</span>
          Thống kê
        </button>
      </div>
      {invalidRange && <p role="alert" className="text-xs text-rose-700 dark:text-rose-300">Ngày bắt đầu phải nhỏ hơn hoặc bằng ngày kết thúc.</p>}
    </section>
  );
}
