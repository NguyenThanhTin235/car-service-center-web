'use client';

import { ReportKpiCard } from '../components/ReportKpiCard';
import type { QualityData } from '../types';

const number = new Intl.NumberFormat('vi-VN');
const panel = 'rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5';

export function QualityTab({ data }: { data: QualityData }) {
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <ReportKpiCard label="Lượt kiểm tra QC" value={number.format(data.metrics.qcRecordCount)} icon="fact_check" tone="primary" highlight="navy" />
        <ReportKpiCard label="Đạt QC tổng thể" value={data.metrics.overallPassRate === null ? '—' : `${number.format(data.metrics.overallPassRate)}%`} detail={`${number.format(data.metrics.failedRecordCount)} lượt không đạt`} icon="verified" tone="success" highlight="blue" />
        <ReportKpiCard label="Tỷ lệ làm lại" value={data.metrics.reworkRate === null ? '—' : `${number.format(data.metrics.reworkRate)}%`} detail={`${number.format(data.metrics.reworkJobCount)} / ${number.format(data.metrics.completedJobCount)} công việc hoàn tất`} icon="build_circle" tone="warning" highlight="silver" />
      </div>
      <section className={panel}>
        <h2 className="font-semibold text-slate-900 dark:text-white">Hạng mục QC không đạt nhiều nhất</h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Nhóm theo {data.failureGrouping === 'item' ? 'hạng mục kiểm tra' : 'mẫu kiểm tra'}.</p>
        {data.topFailures.length === 0 ? <p className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">Không ghi nhận hạng mục không đạt trong kỳ.</p> : <ol className="mt-4 divide-y divide-slate-200 dark:divide-slate-800">{data.topFailures.map((row, index) => <li key={`${row.label}-${index}`} className="flex items-center justify-between gap-4 py-3"><span className="min-w-0"><span className="mr-3 font-mono text-xs text-slate-500 dark:text-slate-400">{String(index + 1).padStart(2, '0')}</span><span className="font-medium text-slate-900 dark:text-white">{row.label}</span></span><span className="shrink-0 rounded-md bg-rose-50 px-2 py-1 font-mono text-xs tabular-nums text-rose-700 dark:bg-rose-950 dark:text-rose-200">{number.format(row.count)} lỗi</span></li>)}</ol>}
      </section>
    </div>
  );
}

