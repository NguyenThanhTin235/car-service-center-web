'use client';

import { useState } from 'react';
import { ReportKpiCard } from '../components/ReportKpiCard';
import TablePagination from '@/components/shared/TablePagination';
import { usePermission } from '@/hooks/usePermission';
import { exportWorkbookToExcel } from '@/utils/exportToXlsx';
import { fetchReportExportPayload } from '../reportApi';
import type { InventoryData, ReportFilters } from '../types';

type InventorySheetKey = 'items' | 'periodLedgerSummary' | 'topConsumedItems';

const number = new Intl.NumberFormat('vi-VN');
const money = (value: number) => `${number.format(Math.round(value))} ₫`;
const panel = 'rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5';

export function InventoryTab({
  data,
  filters,
  onPageChange,
  onPageSizeChange,
}: {
  data: InventoryData;
  filters: ReportFilters;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
}) {
  const { hasAllPermissions } = usePermission();
  const [downloadingSheet, setDownloadingSheet] = useState<InventorySheetKey | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const canExport =
    hasAllPermissions(['analytics.report.view', 'analytics.report.export']) ||
    hasAllPermissions(['analytics.report.inventory.view', 'analytics.report.inventory.export']);

  const handleExportSheet = async (sheetKey: InventorySheetKey, filePrefix: string) => {
    setDownloadingSheet(sheetKey);
    setExportError(null);
    try {
      const { payload } = await fetchReportExportPayload('inventory', filters);
      const sheet = payload.sheets.find((candidate) => candidate.key === sheetKey);
      if (!sheet || sheet.rows.length === 0) {
        setExportError('Không có dữ liệu để xuất Excel.');
        return;
      }
      await exportWorkbookToExcel({
        fileName: `${filePrefix}-${filters.startDate}-${filters.endDate}.xlsx`,
        workshopName: payload.workshopName,
        period: payload.period,
        sheets: [sheet],
      });
    } catch (cause) {
      setExportError(cause instanceof Error ? cause.message : 'Xuất Excel chưa thành công.');
    } finally {
      setDownloadingSheet(null);
    }
  };

  const renderExportButton = (sheetKey: InventorySheetKey, filePrefix: string, disabled: boolean) => {
    if (!canExport) return null;
    const isBusy = downloadingSheet === sheetKey;
    return (
      <button
        type="button"
        onClick={() => void handleExportSheet(sheetKey, filePrefix)}
        disabled={disabled || downloadingSheet !== null}
        className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-emerald-600 dark:hover:bg-emerald-500"
      >
        <span aria-hidden="true" className={`material-symbols-outlined text-[16px] ${isBusy ? 'animate-spin' : ''}`}>
          {isBusy ? 'progress_activity' : 'download'}
        </span>
        {isBusy ? 'Đang xuất…' : 'Tải Excel'}
      </button>
    );
  };

  const visibleItemIds = new Set(data.items.map((item) => item.id));
  const ledgerRows = (data.periodLedgerSummary ?? []).filter((row) => visibleItemIds.has(row.itemId));
  return (
    <div className="space-y-5">
      {exportError && (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200">
          {exportError}
        </p>
      )}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <ReportKpiCard label="Mã hàng đang hoạt động" value={number.format(data.snapshot.totalActiveSkus)} icon="inventory_2" tone="primary" highlight="navy" />
        <ReportKpiCard label="Chạm ngưỡng đặt hàng" value={number.format(data.snapshot.lowStockCount)} icon="warning" tone="warning" highlight="blue" />
        <ReportKpiCard label="Hết hàng" value={number.format(data.snapshot.outOfStockCount)} icon="error" tone="warning" highlight="silver" />
        <ReportKpiCard label="Giá vốn tồn kho ước tính" value={money(data.snapshot.estimatedCostValue)} icon="domain" highlight="obsidian" />
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <ReportKpiCard label="Đã xuất" value={number.format(data.movementSummary.issuedQuantity)} icon="local_shipping" />
        <ReportKpiCard label="Đã hoàn" value={number.format(data.movementSummary.returnedQuantity)} icon="history" />
        <ReportKpiCard label="Xuất ròng" value={number.format(data.movementSummary.netIssuedQuantity)} icon="compare_arrows" tone="primary" />
        <ReportKpiCard label="Giá vốn xuất ròng" value={money(data.movementSummary.netIssuedCost)} icon="payments" />
      </div>

      <section className={panel}>
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div><h2 className="font-semibold text-slate-900 dark:text-white">Tình trạng phụ tùng</h2><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Danh sách hiện tại, sắp xếp theo mức thiếu hàng.</p></div>
          <div className="flex items-center gap-2">
            <span className="rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-1 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">{number.format(data.itemMeta.total)} mã hàng</span>
            {renderExportButton('items', 'tinh-trang-phu-tung', data.items.length === 0)}
          </div>
        </div>
        <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[680px] text-left text-sm"><thead className="sticky top-0 bg-slate-50 dark:bg-slate-800/80 text-xs text-slate-500 dark:text-slate-400"><tr><th className="px-3 py-2.5">Mã hàng / phụ tùng</th><th className="px-3 py-2.5">Nhóm</th><th className="px-3 py-2.5 text-right">Tồn</th><th className="px-3 py-2.5 text-right">Ngưỡng</th><th className="px-3 py-2.5 text-right">Thiếu</th><th className="px-3 py-2.5 text-right">Giá trị</th></tr></thead><tbody className="divide-y divide-slate-200 dark:divide-slate-800">{data.items.map((item) => <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/60"><td className="px-3 py-3"><span className="block font-medium text-slate-900 dark:text-white">{item.name}</span><span className="font-mono text-xs text-slate-500 dark:text-slate-400">{item.sku}</span></td><td className="px-3 py-3 text-slate-500 dark:text-slate-400">{item.categoryName}</td><td className="px-3 py-3 text-right font-mono tabular-nums">{number.format(item.onHand)}</td><td className="px-3 py-3 text-right font-mono tabular-nums">{number.format(item.reorderLevel)}</td><td className="px-3 py-3 text-right font-mono tabular-nums">{number.format(item.deficit)}</td><td className="px-3 py-3 text-right font-mono tabular-nums">{money(item.estimatedValue)}</td></tr>)}{data.items.length === 0 && <tr><td colSpan={6} className="px-3 py-10 text-center text-slate-500 dark:text-slate-400">Kho hiện không có mã hàng đang hoạt động.</td></tr>}</tbody></table></div>
        <div className="mt-4">
          <TablePagination
            totalRecords={data.itemMeta.total}
            totalPages={data.itemMeta.totalPages}
            currentPage={data.itemMeta.page}
            onPageChange={onPageChange}
            currentCount={data.items.length}
            recordLabel="mã phụ tùng"
            pageSize={data.itemMeta.limit}
            pageSizeOptions={[10, 25, 50]}
            onPageSizeChange={onPageSizeChange}
            className="rounded-xl dark:border-slate-800 dark:bg-slate-900"
          />
        </div>
      </section>

      <section className={panel}>
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div><h2 className="font-semibold text-slate-900 dark:text-white">Nhập – Xuất – Tồn theo kỳ</h2><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Hiển thị các phụ tùng trên trang hiện tại. Tồn đầu/cuối được tính từ lịch sử xuất nhập kho và tồn hiện thời.</p></div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 dark:text-slate-400">Đối soát theo mã phụ tùng</span>
            {renderExportButton('periodLedgerSummary', 'nhap-xuat-ton-theo-ky', (data.periodLedgerSummary ?? []).length === 0)}
          </div>
        </div>
        <div className="mt-4 max-h-80 overflow-auto"><table className="w-full min-w-[900px] text-left text-sm"><thead className="sticky top-0 bg-slate-50 dark:bg-slate-800 text-xs text-slate-500 dark:text-slate-400"><tr><th className="px-3 py-2.5">Phụ tùng</th><th className="px-3 py-2.5 text-right">Tồn đầu</th><th className="px-3 py-2.5 text-right">Nhập</th><th className="px-3 py-2.5 text-right">Xuất</th><th className="px-3 py-2.5 text-right">Hoàn</th><th className="px-3 py-2.5 text-right">Điều chỉnh</th><th className="px-3 py-2.5 text-right">Tồn cuối kỳ</th><th className="px-3 py-2.5">Đối soát</th></tr></thead><tbody className="divide-y divide-slate-200 dark:divide-slate-800">{ledgerRows.map((row) => <tr key={row.itemId}><td className="px-3 py-2.5"><span className="font-mono">{row.sku}</span><span className="ml-2 text-slate-500 dark:text-slate-400">{row.name}</span></td><td className="px-3 py-2.5 text-right font-mono tabular-nums">{number.format(row.openingOnHand)}</td><td className="px-3 py-2.5 text-right font-mono tabular-nums">{number.format(row.receiptQty)}</td><td className="px-3 py-2.5 text-right font-mono tabular-nums">{number.format(row.issueQty)}</td><td className="px-3 py-2.5 text-right font-mono tabular-nums">{number.format(row.returnQty)}</td><td className="px-3 py-2.5 text-right font-mono tabular-nums">{number.format(row.adjustmentQty)}</td><td className="px-3 py-2.5 text-right font-mono tabular-nums">{number.format(row.closingOnHand)}</td><td className={`px-3 py-2.5 text-xs font-semibold ${row.reconciled ? 'text-emerald-700 dark:text-emerald-300' : 'text-amber-700 dark:text-amber-300'}`}>{row.reconciled ? 'Khớp' : 'Cần kiểm tra'}</td></tr>)}{ledgerRows.length === 0 && <tr><td colSpan={8} className="px-3 py-8 text-center text-slate-500 dark:text-slate-400">Không có dữ liệu nhập – xuất – tồn cho các mã hàng trên trang này.</td></tr>}</tbody></table></div>
      </section>

      <section className={panel}>
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div><h2 className="font-semibold text-slate-900 dark:text-white">Phụ tùng xuất ròng nhiều</h2><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Đã chuẩn hóa chiều xuất và hoàn kho.</p></div>
          {renderExportButton('topConsumedItems', 'phu-tung-xuat-rong', data.topConsumedItems.length === 0)}
        </div>
        <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[520px] text-left text-sm"><thead className="bg-slate-50 dark:bg-slate-800/80 text-xs text-slate-500 dark:text-slate-400"><tr><th className="px-3 py-2.5">Mã hàng</th><th className="px-3 py-2.5">Tên</th><th className="px-3 py-2.5 text-right">SL ròng</th><th className="px-3 py-2.5 text-right">Giá vốn ròng</th></tr></thead><tbody className="divide-y divide-slate-200 dark:divide-slate-800">{data.topConsumedItems.map((item) => <tr key={item.itemId}><td className="px-3 py-3 font-mono">{item.sku}</td><td className="px-3 py-3">{item.name}</td><td className="px-3 py-3 text-right font-mono tabular-nums">{number.format(item.netIssuedQuantity)}</td><td className="px-3 py-3 text-right font-mono tabular-nums">{money(item.netIssuedCost)}</td></tr>)}{data.topConsumedItems.length === 0 && <tr><td colSpan={4} className="px-3 py-8 text-center text-slate-500 dark:text-slate-400">Chưa có giao dịch xuất/hoàn trong kỳ.</td></tr>}</tbody></table></div>
      </section>
    </div>
  );
}
