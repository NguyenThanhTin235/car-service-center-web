'use client';

import { useState } from 'react';
import { usePermission } from '@/hooks/usePermission';
import { exportWorkbookToExcel } from '@/utils/exportToXlsx';
import { createReportExportJob, downloadReportFile, fetchReportExportPayload } from '../reportApi';
import { RecentExportJobsPopover } from './RecentExportJobsPopover';
import type { ReportFilters, ReportTab } from '../types';
import { ReportSelect } from './ReportSelect';

type ExportFormat = 'xlsx' | 'pdf' | 'csv' | 'json';

function initialCsvTable(tab: ReportTab): string {
  if (tab === 'financial') return 'receivables';
  if (tab === 'operations') return 'services';
  if (tab === 'quality-warranty') return 'topFailures';
  return 'items';
}

function csvTables(tab: ReportTab) {
  if (tab === 'financial') return [
    { value: 'receivables', label: 'Công nợ phải thu' },
    { value: 'series', label: 'Doanh thu theo kỳ' },
    { value: 'paymentMethodMix', label: 'Theo phương thức thanh toán' },
    { value: 'revenueByLineType', label: 'Cơ cấu hạng mục hóa đơn (trước chiết khấu)' },
    { value: 'dailyPaymentReconciliation', label: 'Đối soát tiền thu theo ngày' },
  ];
  if (tab === 'operations') return [
    { value: 'services', label: 'Dịch vụ' },
    { value: 'funnel', label: 'Trạng thái lệnh' },
    { value: 'technicians', label: 'Kỹ thuật viên' },
    { value: 'advisors', label: 'Cố vấn' },
  ];
  if (tab === 'quality-warranty') return [
    { value: 'topFailures', label: 'Lỗi kiểm tra chất lượng' },
    { value: 'warrantyRows', label: 'Chi tiết bảo hành' },
    { value: 'technicianRows', label: 'Kỹ thuật viên bảo hành' },
  ];
  if (tab === 'inventory') return [
    { value: 'items', label: 'Tồn kho' },
    { value: 'periodLedgerSummary', label: 'Nhập – Xuất – Tồn theo kỳ' },
    { value: 'topConsumedItems', label: 'Phụ tùng sử dụng' },
  ];
  return [];
}

async function errorMessage(cause: unknown): Promise<string> {
  if (!cause || typeof cause !== 'object' || !('response' in cause)) return 'Xuất báo cáo chưa thành công.';
  const response = (cause as { response?: { data?: unknown } }).response;
  const body = response?.data;
  if (body instanceof Blob) {
    try {
      const parsed = JSON.parse(await body.text()) as { message?: string; error?: { message?: string } };
      return parsed.message || parsed.error?.message || 'Xuất báo cáo chưa thành công.';
    } catch {
      return 'Máy chủ không thể tạo tệp báo cáo. Vui lòng thử lại.';
    }
  }
  if (body && typeof body === 'object') {
    const parsed = body as { message?: string; error?: { message?: string } };
    return parsed.message || parsed.error?.message || 'Xuất báo cáo chưa thành công.';
  }
  return 'Xuất báo cáo chưa thành công.';
}

export function ReportExportButton({
  filters,
  hasPendingDateChange = false,
}: {
  filters: ReportFilters;
  hasPendingDateChange?: boolean;
}) {
  const { hasPermission, hasAllPermissions } = usePermission();
  const [format, setFormat] = useState<ExportFormat>('xlsx');
  const [table, setTable] = useState(() => initialCsvTable(filters.tab));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [truncated, setTruncated] = useState(false);
  const [jobMessage, setJobMessage] = useState<string | null>(null);
  const domain = filters.tab === 'financial' ? 'financial' : filters.tab === 'operations' ? 'operations' : filters.tab === 'inventory' ? 'inventory' : null;
  const canExport = hasAllPermissions(['analytics.report.view', 'analytics.report.export']) ||
    (domain !== null && hasAllPermissions([`analytics.report.${domain}.view`, `analytics.report.${domain}.export`]));
  if (!canExport) return null;

  const tables = csvTables(filters.tab);
  const tableValue = tables.some((option) => option.value === table) ? table : initialCsvTable(filters.tab);

  const handleBackgroundExport = async () => {
    setLoading(true);
    setError(null);
    setJobMessage(null);
    try {
      const job = await createReportExportJob(filters.tab, filters, format as 'csv' | 'pdf' | 'json', format === 'csv' ? tableValue : undefined);
      setJobMessage(`Đã xếp hàng tệp ${job.fileName}. Theo dõi trong “Tệp gần đây”.`);
    } catch (cause) {
      setError(await errorMessage(cause));
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async () => {
    setLoading(true);
    setError(null);
    setTruncated(false);
    try {
      setJobMessage(null);
      if (format === 'xlsx') {
        const { payload } = await fetchReportExportPayload(filters.tab, filters);
        await exportWorkbookToExcel({
          fileName: `bao-cao-${filters.tab}-${filters.startDate}-${filters.endDate}.xlsx`,
          workshopName: payload.workshopName,
          period: payload.period,
          sheets: payload.sheets,
        });
        setTruncated(payload.truncated);
      } else if (format === 'json') {
        const { payload } = await fetchReportExportPayload(filters.tab, filters);
        const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `bao-cao-${filters.tab}-${filters.startDate}-${filters.endDate}.json`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
        setTruncated(payload.truncated);
      } else {
        const result = await downloadReportFile(filters.tab, filters, format, undefined, format === 'csv' ? tableValue : undefined);
        const url = URL.createObjectURL(result.blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = result.fileName || `bao-cao-${filters.tab}.${format}`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
        setTruncated(result.truncated);
      }
    } catch (cause) {
      setError(await errorMessage(cause));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex flex-wrap items-center gap-2">
        <ReportSelect
          ariaLabel="Định dạng tệp"
          value={format}
          options={[
            { value: 'xlsx', label: 'Excel (.xlsx)' },
            { value: 'pdf', label: 'PDF (.pdf)' },
            { value: 'csv', label: 'CSV (.csv)' },
            { value: 'json', label: 'JSON (.json)' },
          ]}
          onChange={(nextFormat) => setFormat(nextFormat)}
          className="min-w-[132px]"
        />
        {format === 'csv' && tables.length > 0 && (
          <ReportSelect
            ariaLabel="Bảng dữ liệu CSV"
            value={tableValue}
            options={tables}
            onChange={setTable}
            className="min-w-[150px]"
          />
        )}
        <button type="button" onClick={handleExport} disabled={loading} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 text-xs font-semibold text-white transition-colors hover:bg-blue-800 disabled:cursor-wait disabled:opacity-60">
          <span aria-hidden="true" className={`material-symbols-outlined text-[18px] ${loading ? 'animate-spin' : ''}`}>{loading ? 'progress_activity' : 'download'}</span>
          {loading ? 'Đang tạo tệp…' : 'Xuất báo cáo'}
        </button>
        {format !== 'xlsx' && <button type="button" onClick={handleBackgroundExport} disabled={loading} className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 text-xs font-semibold text-blue-800 transition-colors hover:bg-blue-100 disabled:cursor-wait disabled:opacity-60 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-200 dark:hover:bg-blue-950/70"><span aria-hidden="true" className="material-symbols-outlined text-[17px]">schedule</span>Tạo nền</button>}
        <RecentExportJobsPopover />
      </div>
      {jobMessage && <p role="status" className="text-xs text-emerald-700 dark:text-emerald-300">{jobMessage}</p>}
      {hasPendingDateChange && <p className="text-xs text-amber-700 dark:text-amber-300">Ngày đã chỉnh nhưng chưa thống kê; tệp dùng kỳ đang hiển thị.</p>}
      {truncated && <p role="status" className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">Dữ liệu đã đạt giới hạn 5.000 dòng; tệp có thể chưa bao gồm toàn bộ chi tiết.</p>}
      {error && <p role="alert" className="text-xs text-rose-700 dark:text-rose-300">{error}</p>}
    </div>
  );
}
