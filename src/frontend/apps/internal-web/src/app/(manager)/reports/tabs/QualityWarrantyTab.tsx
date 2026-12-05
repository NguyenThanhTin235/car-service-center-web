'use client';

import { WarrantyAnalysisBarChart } from '../components/ReportsCharts';
import { ReportKpiCard } from '../components/ReportKpiCard';
import type { QualityWarrantyData } from '../types';

const number = new Intl.NumberFormat('vi-VN');
const money = (value: number) => `${number.format(Math.round(value))} ₫`;
const panel = 'rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5';

export function QualityWarrantyTab({ data }: { data: QualityWarrantyData }) {
  const { quality, warranty } = data;
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <ReportKpiCard label="Lượt kiểm tra QC" value={number.format(quality.metrics.qcRecordCount)} icon="fact_check" tone="primary" highlight="navy" />
        <ReportKpiCard label="Đạt QC tổng thể" value={quality.metrics.overallPassRate === null ? '—' : `${number.format(quality.metrics.overallPassRate)}%`} detail={`${number.format(quality.metrics.failedRecordCount)} lượt không đạt`} icon="verified" tone="success" highlight="blue" />
        <ReportKpiCard label="Tỷ lệ làm lại" value={quality.metrics.reworkRate === null ? '—' : `${number.format(quality.metrics.reworkRate)}%`} detail={`${number.format(quality.metrics.reworkJobCount)} / ${number.format(quality.metrics.completedJobCount)} công việc hoàn tất`} icon="build_circle" tone="warning" highlight="silver" />
        <ReportKpiCard label="Lệnh bảo hành" value={number.format(warranty.metrics.warrantyWorkOrderCount)} detail={`${number.format(warranty.metrics.warrantyJobCount)} công việc được đánh dấu`} icon="assignment_late" tone="warning" highlight="obsidian" />
      </div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <section className={panel}>
          <h2 className="font-semibold text-slate-900 dark:text-white">Hạng mục QC không đạt nhiều nhất</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Nhóm theo {quality.failureGrouping === 'item' ? 'hạng mục kiểm tra' : 'mẫu kiểm tra'}.</p>
          {quality.topFailures.length === 0 ? <p className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">Không ghi nhận hạng mục không đạt trong kỳ.</p> : <ol className="mt-4 divide-y divide-slate-200 dark:divide-slate-800">{quality.topFailures.map((row, index) => <li key={`${row.label}-${index}`} className="flex items-center justify-between gap-4 py-3"><span className="min-w-0"><span className="mr-3 font-mono text-xs text-slate-500 dark:text-slate-400">{String(index + 1).padStart(2, '0')}</span><span className="font-medium text-slate-900 dark:text-white">{row.label}</span></span><span className="shrink-0 rounded-md bg-rose-50 px-2 py-1 font-mono text-xs tabular-nums text-rose-700 dark:bg-rose-950 dark:text-rose-200">{number.format(row.count)} lỗi</span></li>)}</ol>}
        </section>
        <section className={panel}>
          <div><h2 className="font-semibold text-slate-900 dark:text-white">Chi phí phụ tùng bảo hành</h2><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Giá vốn ròng sau khi trừ phụ tùng hoàn kho.</p></div>
          <div className="mt-4 grid grid-cols-2 gap-3"><ReportKpiCard label="Giá vốn ròng" value={money(warranty.metrics.netWarrantyPartCost)} icon="payments" tone="warning" /><ReportKpiCard label="Số lượng ròng" value={number.format(warranty.metrics.warrantyPartQuantity)} icon="inventory_2" /></div>
          {Array.isArray(warranty.rows) && warranty.rows.length > 0 && <div className="mt-4"><WarrantyAnalysisBarChart data={warranty.rows} dataKey="categoryName" fill="#0050cd" /></div>}
        </section>
      </div>

      {warranty.attribution.unattributedCount > 0 && <aside className="rounded-xl border border-amber-200 bg-amber-50 dark:border-amber-900 dark:bg-amber-950/50 p-4 text-sm text-slate-900 dark:text-white"><p className="font-semibold">Không quy trách nhiệm khi thiếu dữ liệu gốc</p><p className="mt-1 text-slate-500 dark:text-slate-400">{number.format(warranty.attribution.unattributedCount)} công việc bảo hành không có kỹ thuật viên được phân công ở công việc gốc. Không gán các trường hợp này cho kỹ thuật viên sửa chữa bảo hành.</p></aside>}

      <section className={panel}>
        <div><h2 className="font-semibold text-slate-900 dark:text-white">Phân bổ bảo hành theo hạng mục phụ tùng</h2><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Dựa trên phụ tùng gắn cờ bảo hành và biến động xuất kho / hoàn kho trong kỳ.</p></div>
        <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[480px] text-left text-sm"><thead className="bg-slate-50 dark:bg-slate-800/80 text-xs text-slate-500 dark:text-slate-400"><tr><th className="px-3 py-2.5">Nhóm phụ tùng</th><th className="px-3 py-2.5 text-right">SL ròng</th><th className="px-3 py-2.5 text-right">Giá vốn ròng</th></tr></thead><tbody className="divide-y divide-slate-200 dark:divide-slate-800">{warranty.rows.map((row, index) => <tr key={String(row.categoryId ?? row.sku ?? index)}><td className="px-3 py-3 font-medium">{String(row.categoryName ?? row.sku ?? '—')}</td><td className="px-3 py-3 text-right font-mono tabular-nums">{number.format(Number(row.partCount ?? row.quantity ?? 0))}</td><td className="px-3 py-3 text-right font-mono tabular-nums">{money(Number(row.netCost ?? 0))}</td></tr>)}{warranty.rows.length === 0 && <tr><td colSpan={3} className="px-3 py-8 text-center text-slate-500 dark:text-slate-400">Chưa có phụ tùng bảo hành được ghi nhận trong kỳ.</td></tr>}</tbody></table></div>
      </section>

      <section className={panel}>
        <h2 className="font-semibold text-slate-900 dark:text-white">Ghi nhận kỹ thuật viên từ công việc ban đầu</h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{warranty.attribution.rule}</p>
        <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[420px] text-left text-sm"><thead className="bg-slate-50 dark:bg-slate-800/80 text-xs text-slate-500 dark:text-slate-400"><tr><th className="px-3 py-2.5">Kỹ thuật viên công việc gốc</th><th className="px-3 py-2.5 text-right">Công việc bảo hành liên quan</th></tr></thead><tbody className="divide-y divide-slate-200 dark:divide-slate-800">{warranty.attribution.technicianRows.map((row) => <tr key={row.technicianId}><td className="px-3 py-3 font-medium">{row.technicianName}</td><td className="px-3 py-3 text-right font-mono tabular-nums">{number.format(row.warrantyJobCount)}</td></tr>)}{warranty.attribution.technicianRows.length === 0 && <tr><td colSpan={2} className="px-3 py-8 text-center text-slate-500 dark:text-slate-400">Chưa đủ liên kết công việc gốc để phân bổ kỹ thuật viên.</td></tr>}</tbody></table></div>
      </section>
    </div>
  );
}
