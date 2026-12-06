'use client';

import type { ExecutiveData } from '../types';
import { ReportKpiCard } from '../components/ReportKpiCard';

const number = new Intl.NumberFormat('vi-VN');
const currency = (value: number) => `${number.format(Math.round(value))} ₫`;

export function ExecutiveTab({ data }: { data: ExecutiveData }) {
  const { kpis, coverage, dataQuality } = data;
  return (
    <div className="space-y-5">
      {dataQuality.warnings.length > 0 && (
        <aside className="rounded-xl border border-amber-200 bg-amber-50 dark:border-amber-900 dark:bg-amber-950/50 px-4 py-3" aria-label="Lưu ý về độ phủ dữ liệu">
          <p className="text-sm font-semibold text-slate-900 dark:text-white">Lưu ý về dữ liệu</p>
          <ul className="mt-1 list-inside list-disc text-sm text-slate-500 dark:text-slate-400">
            {dataQuality.warnings.map((warning) => <li key={warning}>{warning}</li>)}
          </ul>
        </aside>
      )}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <ReportKpiCard size="lg" label="Doanh thu" value={currency(kpis.revenue.value)} detail={kpis.revenue.basis === 'cash' ? 'Theo tiền đã thu' : 'Theo hóa đơn đã phát hành'} icon="payments" tone="success" highlight="navy" />
        <ReportKpiCard size="lg" label="Hóa đơn đã thu" value={number.format(kpis.paidInvoices.value)} detail="Số hóa đơn trong kỳ" icon="receipt_long" tone="primary" highlight="blue" />
        <ReportKpiCard size="lg" label="Lệnh hoàn tất" value={number.format(kpis.completedWorkOrders.value)} detail="Số lệnh đã hoàn tất trong kỳ" icon="task_alt" highlight="silver" />
        <ReportKpiCard size="lg" label="Chu kỳ sửa chữa TB" value={kpis.averageCycleTimeHours === null ? '—' : `${number.format(kpis.averageCycleTimeHours)} giờ`} detail={`${number.format(coverage.cycleTime.measuredCount)} / ${number.format(coverage.cycleTime.totalCompletedCount)} lệnh có đủ mốc`} icon="schedule" highlight="obsidian" />
        <ReportKpiCard size="lg" label="Sắp chạm mức đặt hàng" value={number.format(kpis.inventory.lowStockCount)} detail={`${number.format(kpis.inventory.outOfStockCount)} mã đã hết hàng`} icon="inventory_2" tone="warning" highlight="obsidian" />
        <ReportKpiCard size="lg" label="Đạt kiểm tra QC" value={kpis.quality.overallPassRate === null ? '—' : `${number.format(kpis.quality.overallPassRate)}%`} detail={`${number.format(kpis.quality.qcRecordCount)} lượt kiểm tra`} icon="verified" tone="success" highlight="silver" />
        <ReportKpiCard size="lg" label="Ca bảo hành" value={number.format(kpis.warranty.workOrderCount)} detail={`${currency(kpis.warranty.netWarrantyPartCost)} giá vốn phụ tùng ròng`} icon="build_circle" tone="warning" highlight="blue" />
        <ReportKpiCard size="lg" label="Công nợ đang mở" value={currency(kpis.openReceivables.amountDue)} detail={`${number.format(kpis.openReceivables.invoiceCount)} hóa đơn còn phải thu`} icon="account_balance_wallet" highlight="navy" />
      </div>
    </div>
  );
}
