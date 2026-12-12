'use client';

import React, { Suspense, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { useSearchParams, useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { useDashboardData } from '@/hooks/useDashboardData';
import { DashboardStageBars, type StageBarItem } from '@/components/dashboard/DashboardStageBars';
import { DashboardActionTable, type TableColumn } from '@/components/dashboard/DashboardActionTable';
import { ManagerFilterBar } from './components/ManagerFilterBar';
import { ManagerKpiStrip } from './components/ManagerKpiStrip';
import { ManagerRevenuePanel, ManagerFinancialSummaryCard } from './components/ManagerRevenuePanel';
import { ManagerAlertsPanel } from './components/ManagerAlertsPanel';
import { ManagerInsightsPanel } from './components/ManagerInsightsPanel';

const ReadOnlyROModal = dynamic(() => import('@/components/intake/ReadOnlyROModal'), { ssr: false });

const STATUS: Record<string, { label: string; classes: string }> = {
  DRAFT: { label: 'Tiếp nhận', classes: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200' },
  IN_PLANNING: { label: 'Lập kế hoạch', classes: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200' },
  PENDING_APPROVAL: { label: 'Chờ duyệt báo giá', classes: 'bg-amber-50 text-amber-800 dark:bg-amber-950 dark:text-amber-200' },
  APPROVED: { label: 'Đã duyệt giá', classes: 'bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-200' },
  IN_PROGRESS: { label: 'Đang sửa chữa', classes: 'bg-sky-50 text-sky-700 dark:bg-sky-950 dark:text-sky-200' },
  BILLING_REQUESTED: { label: 'Chờ thanh toán', classes: 'bg-violet-50 text-violet-700 dark:bg-violet-950 dark:text-violet-200' },
  FINANCIAL_CLEARED: { label: 'Chờ giao xe', classes: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-200' },
  RELEASED: { label: 'Đã giao xe', classes: 'bg-teal-50 text-teal-700 dark:bg-teal-950 dark:text-teal-200' },
  CLOSED: { label: 'Đã đóng phiếu', classes: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200' },
  CANCELLED: { label: 'Đã hủy', classes: 'bg-rose-50 text-rose-700 dark:bg-rose-950 dark:text-rose-200' },
};
const TERMINAL_STATUSES = new Set(['RELEASED', 'CLOSED', 'CANCELLED']);
const FILTERS = [
  { key: '', label: 'Tất cả đang mở' },
  { key: 'OVERDUE', label: 'Quá hạn SLA' },
  { key: 'WARRANTY_REWORK', label: 'Bảo hành / Làm lại' },
  { key: 'DRAFT', label: 'Tiếp nhận' },
  { key: 'IN_PLANNING', label: 'Lập kế hoạch' },
  { key: 'PENDING_APPROVAL', label: 'Chờ duyệt giá' },
  { key: 'APPROVED', label: 'Đã duyệt giá' },
  { key: 'IN_PROGRESS', label: 'Đang sửa chữa' },
  { key: 'BILLING_REQUESTED', label: 'Chờ thanh toán' },
  { key: 'FINANCIAL_CLEARED', label: 'Chờ giao xe' },
  { key: 'RELEASED', label: 'Đã giao xe' },
  { key: 'CLOSED', label: 'Đã đóng phiếu' },
  { key: 'CANCELLED', label: 'Đã hủy' },
];

const safeExcelCell = (value: unknown): string => {
  if (value === null || value === undefined) return '';
  const str = String(value);
  return /^[=+\-@|\t\r]/.test(str.trimStart()) ? `'${str}` : str;
};

export default function ManagerDashboardPage() {
  return <Suspense fallback={<div className="space-y-4 p-4"><div className="h-12 animate-pulse rounded-xl bg-slate-100"/><div className="h-36 animate-pulse rounded-2xl bg-slate-100"/></div>}><ManagerDashboardContent /></Suspense>;
}

function ManagerDashboardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const searchQuery = (searchParams.get('search') || '').trim().toLowerCase();
  const {
    period, setPeriod, customStartDate, setCustomStartDate, customEndDate, setCustomEndDate,
    includeCompleted, setIncludeCompleted, data, isLoading, isRefreshing, error, lastUpdated, refetch,
  } = useDashboardData({ portal: 'manager', initialPeriod: '7days' });
  const [selectedFilter, setSelectedFilter] = useState('');
  const [selectedWoId, setSelectedWoId] = useState<number | null>(null);
  const [exporting, setExporting] = useState(false);
  const filteredWorkOrders = useMemo(() => {
    const activeList = (data?.actionableList || []) as Array<{
      id: number | string;
      woNumber?: string;
      customerName?: string;
      vehiclePlate?: string;
      advisorName?: string;
      status: string;
      orderType?: string;
      overdueJobsCount?: number;
      reworkJobsCount?: number;
      updatedAt: string;
      [key: string]: unknown;
    }>;
    return activeList.filter((item) => {
      if (selectedFilter === 'OVERDUE' && !((item.overdueJobsCount ?? 0) > 0)) return false;
      if (selectedFilter === 'PENDING_APPROVAL' && item.status !== 'PENDING_APPROVAL') return false;
      if (selectedFilter === 'BILLING_REQUESTED' && item.status !== 'BILLING_REQUESTED') return false;
      if (selectedFilter === 'WARRANTY_REWORK' && item.orderType === 'NORMAL' && !((item.reworkJobsCount ?? 0) > 0)) return false;
      if (selectedFilter && !['OVERDUE', 'WARRANTY_REWORK'].includes(selectedFilter) && item.status !== selectedFilter) return false;
      if (searchQuery) {
        const searchable = `${item.woNumber} ${item.customerName} ${item.vehiclePlate}`.toLowerCase();
        if (!searchable.includes(searchQuery)) return false;
      }
      return true;
    });
  }, [data?.actionableList, selectedFilter, searchQuery]);

  const stageItems: StageBarItem[] = useMemo(() => {
    const stages = (data?.charts?.stagePipeline || []) as Array<{
      status: string;
      count: number;
      isPeriodScoped?: boolean;
    }>;
    const liveStages = stages.slice(0, 7);
    const busiest = liveStages.reduce<typeof liveStages[number] | null>(
      (best, stage) => (!best || stage.count > best.count ? stage : best),
      null
    )?.status;
    const labels: Record<string, string> = {
      DRAFT: 'Tiếp nhận', IN_PLANNING: 'Kế hoạch', PENDING_APPROVAL: 'Chờ duyệt', APPROVED: 'Đã duyệt',
      IN_PROGRESS: 'Đang sửa', BILLING_REQUESTED: 'Chờ thanh toán', FINANCIAL_CLEARED: 'Chờ giao xe', CLOSED: 'Hoàn tất kỳ này',
    };
    return stages.map((stage) => ({
      key: stage.status,
      label: labels[stage.status] || stage.status,
      count: Number(stage.count) || 0,
      highlight: stage.status === busiest && stage.count > 0,
      subLabel: stage.isPeriodScoped ? 'Trong kỳ' : undefined,
    }));
  }, [data?.charts?.stagePipeline]);

  const columns = useMemo<TableColumn<{
    id: number | string;
    woNumber?: string;
    customerName?: string;
    vehiclePlate?: string;
    advisorName?: string;
    status: string;
    orderType?: string;
    overdueJobsCount?: number;
    reworkJobsCount?: number;
    updatedAt: string;
    [key: string]: unknown;
  }>[]>(() => [
    { key: 'woNumber', label: 'Mã hồ sơ', sortable: true, render: (row) => <span className="inline-flex items-center gap-2 font-mono font-bold text-blue-700 dark:text-blue-300">{row.woNumber}{row.orderType && row.orderType !== 'NORMAL' && <span className="rounded bg-violet-100 px-1.5 py-0.5 text-[9px] font-sans text-violet-800 dark:bg-violet-950 dark:text-violet-200">BH</span>}</span> },
    { key: 'customerName', label: 'Khách hàng', sortable: true, render: (row) => <span className="font-medium text-slate-900 dark:text-white">{row.customerName}</span> },
    { key: 'vehiclePlate', label: 'Biển số', sortable: true, render: (row) => <span className="rounded bg-slate-100 px-2 py-1 font-mono text-xs dark:bg-slate-800">{row.vehiclePlate}</span> },
    { key: 'advisorName', label: 'Cố vấn (SA)', sortable: true },
    { key: 'status', label: 'Trạng thái', sortable: true, render: (row) => <span className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${STATUS[row.status]?.classes || STATUS.DRAFT.classes}`}>{STATUS[row.status]?.label || row.status}</span> },
    { key: 'risk', label: 'Cảnh báo', render: (row) => <div className="flex flex-wrap gap-1">{(row.overdueJobsCount ?? 0) > 0 && <span title="Số công việc vượt quá thời gian định mức SLA" className="rounded bg-rose-50 px-2 py-1 text-[10px] font-semibold text-rose-700 dark:bg-rose-950 dark:text-rose-200">Quá hạn {row.overdueJobsCount} job</span>}{(row.reworkJobsCount ?? 0) > 0 && <span title="Số công việc cần làm lại (Rework)" className="rounded bg-amber-50 px-2 py-1 text-[10px] font-semibold text-amber-800 dark:bg-amber-950 dark:text-amber-200">Làm lại {row.reworkJobsCount} job</span>}{!row.overdueJobsCount && !row.reworkJobsCount && <span className="text-slate-400">—</span>}</div> },
    { key: 'updatedAt', label: 'Cập nhật', sortable: true, render: (row) => <span className="font-mono text-[10px] text-slate-500">{new Date(row.updatedAt).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</span> },
    { key: 'action', label: 'Thao tác', render: (row) => <button type="button" onClick={() => setSelectedWoId(Number(row.id))} className="text-xs font-semibold text-blue-700 hover:underline dark:text-blue-300">Theo dõi →</button> },
  ], []);

  const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  const handleExportExcel = async () => {
    if (filteredWorkOrders.length === 0 || exporting) return;
    setExporting(true);
    try {
      const ExcelJS = (await import('exceljs')).default;
      const wb = new ExcelJS.Workbook();
      const ws = wb.addWorksheet('Lenh sua chua');

      ws.columns = [
        { header: 'Mã hồ sơ', key: 'woNumber', width: 18 },
        { header: 'Loại lệnh', key: 'orderType', width: 16 },
        { header: 'Khách hàng', key: 'customerName', width: 24 },
        { header: 'Biển số', key: 'vehiclePlate', width: 15 },
        { header: 'Cố vấn (SA)', key: 'advisorName', width: 22 },
        { header: 'Trạng thái', key: 'status', width: 20 },
        { header: 'Quá hạn SLA (job)', key: 'overdueJobsCount', width: 18 },
        { header: 'Làm lại (job)', key: 'reworkJobsCount', width: 14 },
        { header: 'Cập nhật', key: 'updatedAt', width: 20 },
      ];

      const headerRow = ws.getRow(1);
      headerRow.font = { bold: true };

      for (const row of filteredWorkOrders) {
        ws.addRow({
          woNumber: safeExcelCell(row.woNumber),
          orderType: row.orderType && row.orderType !== 'NORMAL' ? 'Bảo hành' : 'Thông thường',
          customerName: safeExcelCell(row.customerName),
          vehiclePlate: safeExcelCell(row.vehiclePlate),
          advisorName: safeExcelCell(row.advisorName),
          status: STATUS[row.status]?.label || row.status,
          overdueJobsCount: Number(row.overdueJobsCount ?? 0),
          reworkJobsCount: Number(row.reworkJobsCount ?? 0),
          updatedAt: row.updatedAt
            ? new Date(row.updatedAt).toLocaleString('vi-VN', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })
            : '',
        });
      }

      const buffer = await wb.xlsx.writeBuffer();
      const blob = new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const dateStr = new Date().toISOString().slice(0, 10);
      a.href = url;
      a.download = `Lenh_sua_chua_${dateStr}.xlsx`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success(`Đã xuất ${filteredWorkOrders.length} lệnh sửa chữa ra Excel`);
    } catch (err) {
      console.error('Export Excel error:', err);
      toast.error('Không thể xuất file Excel. Vui lòng thử lại.');
    } finally {
      setExporting(false);
    }
  };
  const lowStockCount = Number(data?.alerts?.summary?.lowStockItems) || 0;
  const pendingAdjustments = Number(data?.alerts?.summary?.pendingStockAdjustments) || 0;

  return <main className="flex min-w-0 w-full flex-col gap-5 pb-8">
    <ManagerFilterBar period={period} onPeriodChange={setPeriod} startDate={customStartDate} endDate={customEndDate} onStartDateChange={setCustomStartDate} onEndDateChange={setCustomEndDate} lowStockCount={lowStockCount} pendingAdjustmentCount={pendingAdjustments} isRefreshing={isRefreshing} lastUpdated={lastUpdated} onRefresh={refetch} />
    {error && <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800 dark:border-rose-900 dark:bg-rose-950 dark:text-rose-200"><span>Không thể tải dữ liệu điều hành xưởng: {error}</span><button type="button" onClick={refetch} className="min-h-9 rounded-lg bg-rose-700 px-3 font-semibold text-white">Thử lại</button></div>}

    <ManagerKpiStrip kpis={data?.kpis || []} isLoading={isLoading} onRevenue={() => router.push('/reports')} onWip={() => { setSelectedFilter(''); scrollTo('manager-workorders'); }} onQuality={() => { setSelectedFilter('WARRANTY_REWORK'); scrollTo('manager-workorders'); }} onAlerts={() => scrollTo('manager-alerts')} />

    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      <div className="flex flex-col gap-5 lg:col-span-7">
        <ManagerRevenuePanel data={(data?.charts?.trend || []) as unknown as React.ComponentProps<typeof ManagerRevenuePanel>['data']} isLoading={isLoading} />
        <div className="flex-1 flex flex-col">
          <DashboardStageBars title="Luồng công việc tại xưởng" subtitle={`7 trạng thái đầu là WIP hiện tại · Hoàn tất trong kỳ: ${data?.operationalMetrics?.completedInPeriodCount ?? 0}${data?.operationalMetrics?.avgCycleTimeHours != null ? ` · Chu kỳ TB ${data.operationalMetrics.avgCycleTimeHours} giờ` : ''}`} stages={stageItems} selectedStageKey={selectedFilter} onSelectStage={(key) => { setSelectedFilter((current) => current === key ? '' : key); if (key === 'CLOSED') setIncludeCompleted(true); }} isLoading={isLoading} />
        </div>
      </div>
      <div className="flex flex-col gap-5 lg:col-span-5">
        <ManagerFinancialSummaryCard financialSummary={data?.financialSummary} isLoading={isLoading} />
        <ManagerAlertsPanel items={(data?.alerts?.items || []) as unknown as React.ComponentProps<typeof ManagerAlertsPanel>['items']} isLoading={isLoading} error={error} onRetry={refetch} onOpenWorkOrder={setSelectedWoId} />
        <div id="manager-insights"><ManagerInsightsPanel workforce={data?.workforce as unknown as React.ComponentProps<typeof ManagerInsightsPanel>['workforce']} isLoading={isLoading} error={error} onRetry={refetch} /></div>
      </div>
    </div>

    <section id="manager-workorders" className="scroll-mt-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-1.5">
          {FILTERS.map((filter) => (
            <button
              key={filter.key || 'all'}
              type="button"
              onClick={() => {
                setSelectedFilter(filter.key);
                if (TERMINAL_STATUSES.has(filter.key)) {
                  setIncludeCompleted(true);
                }
              }}
              className={`min-h-8 rounded-full border px-3 text-xs font-semibold transition-colors ${
                selectedFilter === filter.key
                  ? 'border-blue-700 bg-blue-700 text-white'
                  : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              {filter.label}
            </button>
          ))}
          {selectedFilter && !FILTERS.some((f) => f.key === selectedFilter) && (
            <button
              type="button"
              onClick={() => setSelectedFilter('')}
              className="inline-flex min-h-8 items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-3 text-xs font-semibold text-blue-700 hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-950 dark:text-blue-300"
            >
              <span>Đang lọc: {STATUS[selectedFilter]?.label || selectedFilter}</span>
              <span aria-hidden="true">✕</span>
            </button>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <label className="inline-flex min-h-8 cursor-pointer items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
            <input
              type="checkbox"
              checked={includeCompleted}
              onChange={(event) => setIncludeCompleted(event.target.checked)}
              className="rounded border-slate-300 text-blue-700 focus:ring-blue-600"
            />
            Bao gồm hoàn tất trong kỳ
          </label>
          <button
            type="button"
            onClick={() => void handleExportExcel()}
            disabled={exporting || isLoading || filteredWorkOrders.length === 0}
            className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              {exporting ? 'progress_activity' : 'download'}
            </span>
            <span>{exporting ? 'Đang xuất...' : 'Tải file Excel'}</span>
          </button>
        </div>
      </div>
      <DashboardActionTable
        title="Hàng đợi lệnh sửa chữa"
        subtitle={includeCompleted ? 'Tối đa 100 lệnh gần cập nhật, gồm lệnh hoàn tất trong kỳ' : 'Các lệnh đang mở cần theo dõi'}
        columns={columns}
        data={filteredWorkOrders}
        pageSize={10}
        isLoading={isLoading}
        emptyMessage="Không có lệnh phù hợp với bộ lọc hiện tại"
        searchPlaceholder="Tìm mã hồ sơ, khách hàng, biển số..."
        searchFilterKey="woNumber"
      />
    </section>

    {selectedWoId !== null && <ReadOnlyROModal workOrderId={selectedWoId} onClose={() => setSelectedWoId(null)} />}
  </main>;
}
