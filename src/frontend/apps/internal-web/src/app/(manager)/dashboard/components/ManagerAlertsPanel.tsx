'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';

type AlertItem = {
  id: string;
  type: string;
  severity: 'CRITICAL' | 'HIGH' | 'WARNING';
  title: string;
  subtitle: string;
  entityType: string;
  entityId: number;
  targetRoute?: string;
  ageHours?: number;
};

type Props = {
  items: AlertItem[];
  isLoading: boolean;
  error?: string | null;
  onRetry?: () => void;
  onOpenWorkOrder: (id: number) => void;
};

const FILTERS = [
  { id: 'all', label: 'Tất cả' },
  { id: 'shop', label: 'Xưởng & SLA' },
  { id: 'finance', label: 'Kho & Tài chính' },
];

const SEVERITY: Record<string, { label: string; cls: string }> = {
  CRITICAL: {
    label: 'Khẩn',
    cls: 'border border-rose-400/30 bg-rose-500/20 text-rose-200',
  },
  HIGH: {
    label: 'Cao',
    cls: 'border border-amber-400/30 bg-amber-500/20 text-amber-200',
  },
  WARNING: {
    label: 'Lưu ý',
    cls: 'border border-white/15 bg-white/10 text-slate-200',
  },
};

export function ManagerAlertsPanel({ items, isLoading, error, onRetry, onOpenWorkOrder }: Props) {
  const [filter, setFilter] = useState('all');

  const visible = useMemo(
    () =>
      items.filter((item) => {
        if (filter === 'shop') return ['OVERDUE_JOB', 'REWORK_JOB'].includes(item.type);
        if (filter === 'finance') return !['OVERDUE_JOB', 'REWORK_JOB'].includes(item.type);
        return true;
      }),
    [items, filter]
  );

  return (
    <section
      id="manager-alerts"
      className="flex h-full flex-col rounded-2xl border border-slate-800 bg-[#111827] p-5 text-white shadow-md"
    >
      <header className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold tracking-tight text-white">
            Cảnh báo cần xử lý
          </h2>
          <p className="mt-0.5 text-xs text-slate-300">
            Ngoại lệ ưu tiên để Manager can thiệp
          </p>
        </div>
        <span
          className={`shrink-0 rounded-full px-2.5 py-0.5 font-mono text-xs font-semibold tabular-nums ${
            visible.length > 0
              ? 'border border-rose-400/30 bg-rose-500/20 text-rose-200'
              : 'border border-white/15 bg-white/10 text-slate-200'
          }`}
        >
          {visible.length}
        </span>
      </header>

      <div
        className="mt-3 grid grid-cols-3 gap-1 rounded-lg bg-white/10 p-1"
        role="tablist"
        aria-label="Lọc cảnh báo"
      >
        {FILTERS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={filter === tab.id}
            onClick={() => setFilter(tab.id)}
            className={`min-h-8 rounded-md px-2 text-[11px] font-semibold transition-colors cursor-pointer ${
              filter === tab.id
                ? 'bg-white text-[#0c2340] shadow-xs'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="mt-3 space-y-2.5" aria-label="Đang tải cảnh báo">
          {[0, 1, 2, 3].map((row) => (
            <div key={row} className="h-14 animate-pulse rounded-xl bg-white/10" />
          ))}
        </div>
      ) : error ? (
        <div
          role="alert"
          className="mt-3 rounded-xl border border-rose-400/30 bg-rose-500/15 p-4 text-xs text-rose-200"
        >
          {error}{' '}
          <button type="button" onClick={onRetry} className="ml-2 font-semibold underline text-white">
            Thử lại
          </button>
        </div>
      ) : visible.length === 0 ? (
        <div className="mt-3 flex min-h-44 flex-1 flex-col items-center justify-center rounded-xl border border-white/10 bg-white/5 px-4 text-center">
          <span className="material-symbols-outlined text-3xl text-emerald-400" aria-hidden="true">
            task_alt
          </span>
          <p className="mt-2 text-sm font-semibold text-white">
            Xưởng đang vận hành ổn định
          </p>
          <p className="mt-1 text-xs text-slate-300">
            Không có cảnh báo tồn đọng trong nhóm này.
          </p>
        </div>
      ) : (
        <ul className="mt-3 max-h-[340px] flex-1 space-y-2 overflow-y-auto pr-1 [scrollbar-width:thin] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-white/20">
          {visible.map((item) => {
            const sev = SEVERITY[item.severity] || SEVERITY.WARNING;
            const content = (
              <>
                <span
                  className={`inline-flex w-11 shrink-0 items-center justify-center rounded-full py-0.5 text-[10px] font-bold ${sev.cls}`}
                >
                  {sev.label}
                </span>
                <span className="min-w-0 flex-1 text-left">
                  <span className="block truncate text-xs font-semibold text-white">
                    {item.title}
                  </span>
                  <span className="mt-0.5 block truncate text-[11px] tabular-nums text-slate-300">
                    {item.subtitle}
                  </span>
                </span>
                <span
                  className="material-symbols-outlined shrink-0 text-[16px] text-slate-400 transition-colors group-hover:text-white"
                  aria-hidden="true"
                >
                  {item.targetRoute ? 'north_east' : 'chevron_right'}
                </span>
              </>
            );

            return (
              <li key={item.id}>
                {item.targetRoute ? (
                  <Link
                    href={item.targetRoute}
                    className="group flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 transition-colors hover:border-white/25 hover:bg-white/10"
                  >
                    {content}
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      item.entityType === 'WORK_ORDER' || item.entityType === 'JOB'
                        ? onOpenWorkOrder(item.entityId)
                        : undefined
                    }
                    className="group flex w-full cursor-pointer items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-left transition-colors hover:border-white/25 hover:bg-white/10"
                  >
                    {content}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
