'use client';

import Link from 'next/link';
import { DashboardTrendChart, type TrendDataPoint } from '@/components/dashboard/DashboardTrendChart';
import { formatNumber, formatVND } from '@/lib/utils/formatters';

type Props = {
  data: TrendDataPoint[];
  isLoading: boolean;
};

export function ManagerRevenuePanel({ data, isLoading }: Props) {
  return (
    <section className="flex h-full flex-col">
      <DashboardTrendChart
        title="Doanh thu thực thu"
        subtitle="Theo ngày thanh toán trong kỳ đã chọn · GMT+7"
        data={data}
        format="currency"
        height={380}
        isLoading={isLoading}
      />
    </section>
  );
}

export function ManagerFinancialSummaryCard({
  financialSummary = {},
  isLoading,
}: {
  financialSummary?: Record<string, any>;
  isLoading: boolean;
}) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-3 dark:border-slate-800 dark:bg-slate-900">
        {[0, 1, 2].map((idx) => (
          <div key={idx} className="space-y-1.5 animate-pulse">
            <div className="h-3 w-20 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-4 w-24 rounded bg-slate-100 dark:bg-slate-800" />
          </div>
        ))}
      </div>
    );
  }

  const unpaidCount = Number(financialSummary.unpaidInvoicesCount) || 0;

  return (
    <div className="rounded-2xl border border-[#0c2340] bg-[#0c2340] p-4 text-white shadow-md">
      <div className="mb-3 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-200">
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            account_balance_wallet
          </span>
          Tóm tắt tài chính kỳ
        </span>
        <Link
          href="/reports"
          className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white transition-colors hover:bg-white/20"
        >
          Xem báo cáo <span aria-hidden="true">→</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        <Metric
          label="Giá trị đơn TB"
          value={
            financialSummary.averageOrderValue == null
              ? '—'
              : formatVND(Number(financialSummary.averageOrderValue), true)
          }
        />
        <Metric
          label="Duyệt báo giá"
          value={
            financialSummary.quoteApprovalRate == null
              ? '—'
              : `${formatNumber(Number(financialSummary.quoteApprovalRate))}%`
          }
          accent="text-emerald-300"
        />
        <Metric
          label="Hóa đơn chờ thu"
          value={`${formatNumber(unpaidCount)} · ${formatVND(
            Number(financialSummary.unpaidAmountDue) || 0,
            true
          )}`}
          accent={unpaidCount > 0 ? 'text-amber-300' : 'text-white'}
        />
      </div>
    </div>
  );
}

function Metric({ label, value, accent = 'text-white' }: { label: string; value: string; accent?: string }) {
  return (
    <div className="min-w-0 rounded-xl border border-white/10 bg-white/10 px-3 py-2.5">
      <p className="truncate text-[11px] text-zinc-300">{label}</p>
      <p className={`mt-1 truncate font-mono text-sm font-bold tabular-nums ${accent}`}>
        {value}
      </p>
    </div>
  );
}
