'use client';

import React, { useState, useMemo, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { useDashboardData } from '@/hooks/useDashboardData';
import { formatVND, formatNumber } from '@/lib/utils/formatters';
import { DashboardFilterBar } from '@/components/dashboard/DashboardFilterBar';
import { DashboardStatusBreakdown } from '@/components/dashboard/DashboardStatusBreakdown';
import { DashboardStageBars } from '@/components/dashboard/DashboardStageBars';
import { DashboardTelemetryMiniBars } from '@/components/dashboard/DashboardTelemetryMiniBars';
import { DashboardActionTable, TableColumn } from '@/components/dashboard/DashboardActionTable';

const MANAGER_TILE_THEMES = [
  {
    container: 'bg-[#0c2340] text-white shadow-md',
    label: 'text-zinc-300',
    unit: 'text-zinc-300',
    icon: 'text-zinc-300',
    iconBg: 'bg-white/10 border border-white/15',
    subtitle: 'text-zinc-300/90',
    badge: 'bg-white/15 text-white',
    divider: 'border-white/10',
  },
  {
    container: 'bg-[#0050cd] text-white shadow-md shadow-[#0050cd]/20',
    label: 'text-blue-100',
    unit: 'text-blue-100',
    icon: 'text-blue-100',
    iconBg: 'bg-white/15 border border-white/15',
    subtitle: 'text-blue-100/90',
    badge: 'bg-white/20 text-white',
    divider: 'border-white/15',
  },
  {
    container: 'bg-[#e4e7ec] text-zinc-900 shadow-xs border border-slate-300/80',
    label: 'text-slate-700',
    unit: 'text-slate-600',
    icon: 'text-slate-600',
    iconBg: 'bg-white border border-slate-300/80',
    subtitle: 'text-slate-600',
    badge: 'bg-white text-zinc-900 border border-slate-300',
    divider: 'border-black/10',
  },
];

const ReadOnlyROModal = dynamic(
  () => import('@/components/intake/ReadOnlyROModal'),
  { ssr: false }
);

const DashboardTrendChart = dynamic(
  () => import('@/components/dashboard/DashboardTrendChart').then((mod) => mod.DashboardTrendChart),
  {
    ssr: false,
    loading: () => (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm animate-pulse">
        <div className="h-4 w-44 bg-slate-200 dark:bg-slate-800 rounded mb-2" />
        <div className="h-3 w-64 bg-slate-100 dark:bg-slate-800 rounded mb-6" />
        <div className="h-[360px] w-full bg-slate-50 dark:bg-slate-800/50 rounded-lg" />
      </div>
    ),
  }
);

const WO_STATUS_CONFIG: Record<string, { label: string; badgeCls: string; dotColor: string }> = {
  DRAFT: { label: 'Tiếp nhận', badgeCls: 'bg-slate-100 text-slate-700 border-slate-200', dotColor: '#64748b' },
  IN_PLANNING: { label: 'Lập kế hoạch', badgeCls: 'bg-slate-100 text-slate-700 border-slate-200', dotColor: '#64748b' },
  PENDING_APPROVAL: { label: 'Chờ duyệt báo giá', badgeCls: 'bg-amber-50 text-amber-700 border-amber-200/80', dotColor: '#f59e0b' },
  APPROVED: { label: 'Đã duyệt giá', badgeCls: 'bg-blue-50 text-[#0050cd] border-blue-200/80', dotColor: '#0866ff' },
  IN_PROGRESS: { label: 'Đang sửa chữa', badgeCls: 'bg-sky-50 text-sky-700 border-sky-200/80', dotColor: '#0ea5e9' },
  BILLING_REQUESTED: { label: 'Chờ thanh toán', badgeCls: 'bg-purple-50 text-purple-700 border-purple-200/80', dotColor: '#8b5cf6' },
  FINANCIAL_CLEARED: { label: 'Chờ giao xe', badgeCls: 'bg-emerald-50 text-emerald-700 border-emerald-200/80', dotColor: '#10b981' },
  RELEASED: { label: 'Đã giao xe', badgeCls: 'bg-teal-50 text-teal-700 border-teal-200/80', dotColor: '#14b8a6' },
  CLOSED: { label: 'Đã đóng phiếu', badgeCls: 'bg-emerald-100 text-emerald-800 border-emerald-200/80', dotColor: '#475569' },
};

const TELEMETRY_TABS = [
  { id: 'ALL', label: 'Tất cả' },
  { id: 'ACTIVE', label: 'Đang sửa' },
  { id: 'WAITING', label: 'Chờ duyệt' },
];

const getManagerDashboardColumns = (
  onTrackWO: (woId: number) => void
): TableColumn<any>[] => [
  {
    key: 'woNumber',
    label: 'Mã hồ sơ',
    sortable: true,
    render: (row) => (
      <span className="font-mono font-bold text-[#0050cd] dark:text-blue-400">
        {row.woNumber}
      </span>
    ),
  },
  {
    key: 'customerName',
    label: 'Khách hàng',
    sortable: true,
    render: (row) => (
      <div className="font-medium text-slate-900 dark:text-white">
        {row.customerName}
      </div>
    ),
  },
  {
    key: 'vehiclePlate',
    label: 'Biển số xe',
    sortable: true,
    render: (row) => (
      <span className="font-mono text-xs font-semibold px-2.5 py-1 bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 rounded-lg">
        {row.vehiclePlate}
      </span>
    ),
  },
  {
    key: 'advisorName',
    label: 'Cố vấn (SA)',
    sortable: true,
    render: (row) => (
      <span className="text-slate-600 dark:text-slate-400">{row.advisorName}</span>
    ),
  },
  {
    key: 'status',
    label: 'Trạng thái',
    sortable: true,
    render: (row) => {
      const conf = WO_STATUS_CONFIG[row.status] || {
        label: row.status,
        badgeCls: 'bg-slate-100 text-slate-700 border-slate-200',
        dotColor: '#94a3b8',
      };
      return (
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${conf.badgeCls}`}
        >
          <span
            className="w-1.5 h-1.5 rounded-full shrink-0"
            style={{ backgroundColor: conf.dotColor }}
          ></span>
          {conf.label}
        </span>
      );
    },
  },
  {
    key: 'updatedAt',
    label: 'Cập nhật',
    sortable: true,
    render: (row) => (
      <span className="text-slate-400 text-xs font-mono">
        {new Date(row.updatedAt).toLocaleTimeString('vi-VN', {
          hour: '2-digit',
          minute: '2-digit',
          day: '2-digit',
          month: '2-digit',
        })}
      </span>
    ),
  },
  {
    key: 'action',
    label: 'Thao tác',
    render: (row) => (
      <button
        type="button"
        onClick={() => onTrackWO(Number(row.id))}
        className="text-xs font-semibold text-[#0050cd] hover:underline cursor-pointer"
      >
        Theo dõi →
      </button>
    ),
  },
];

export default function ManagerDashboardPage() {
  const {
    period,
    setPeriod,
    data,
    isLoading,
    isRefreshing,
    error,
    lastUpdated,
    refetch,
  } = useDashboardData({
    portal: 'manager',
    initialPeriod: '7days',
  });

  const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>('');
  const handleToggleStatusFilter = useCallback((status: string) => {
    setSelectedStatusFilter((prev) => (prev === status ? '' : status));
  }, []);
  const [telemetryTab, setTelemetryTab] = useState<'ALL' | 'ACTIVE' | 'WAITING'>('ALL');
  const [urlSearchQuery, setUrlSearchQuery] = useState<string>('');
  const [selectedWoId, setSelectedWoId] = useState<number | null>(null);

  const managerColumns = useMemo(
    () => getManagerDashboardColumns((woId) => setSelectedWoId(woId)),
    []
  );

  React.useEffect(() => {
    if (typeof window !== 'undefined') {
      const q = new URLSearchParams(window.location.search).get('search') || '';
      setUrlSearchQuery(q.trim());
    }
  }, []);

  // Cross-filtering applied to actionableList
  const filteredWorkOrders = useMemo(() => {
    let list = data?.actionableList || [];
    if (selectedStatusFilter === 'CLOSED') {
      list = list.filter((item: any) => item.status === 'CLOSED' || item.status === 'RELEASED');
    } else if (selectedStatusFilter) {
      list = list.filter((item: any) => item.status === selectedStatusFilter);
    }
    if (urlSearchQuery) {
      const kw = urlSearchQuery.toLowerCase();
      list = list.filter(
        (item: any) =>
          String(item.woNumber || '').toLowerCase().includes(kw) ||
          String(item.customerName || '').toLowerCase().includes(kw) ||
          String(item.vehiclePlate || '').toLowerCase().includes(kw)
      );
    }
    return list;
  }, [data?.actionableList, selectedStatusFilter, urlSearchQuery]);

  // Map Breakdown data (Horizontal Ranked Bars)
  const statusBreakdownData = useMemo(
    () =>
      (data?.charts?.distribution || []).map((item: any) => {
        const conf = WO_STATUS_CONFIG[item.category];
        return {
          category: item.category,
          label: conf?.label || item.category,
          count: item.count,
          color: conf?.dotColor,
        };
      }),
    [data?.charts?.distribution]
  );

  // 8 giai đoạn phân bổ quy trình xưởng từ nguồn dữ liệu đơn nhất (gộp RELEASED + CLOSED vào Hoàn tất)
  const managerStageBars = useMemo(() => {
    const countsByStatus: Record<string, number> = {};
    const pipeline = data?.charts?.stagePipeline || [];
    if (pipeline.length > 0) {
      pipeline.forEach((item: any) => {
        countsByStatus[item.status] = Number(item.count) || 0;
      });
    } else {
      const dist = data?.charts?.distribution || [];
      if (dist.length > 0) {
        dist.forEach((item: any) => {
          const key = item.category === 'RELEASED' ? 'CLOSED' : item.category;
          countsByStatus[key] = (countsByStatus[key] || 0) + (Number(item.count) || 0);
        });
      } else {
        (data?.actionableList || []).forEach((wo: any) => {
          const key = wo.status === 'RELEASED' ? 'CLOSED' : wo.status;
          countsByStatus[key] = (countsByStatus[key] || 0) + 1;
        });
      }
    }

    return [
      { key: 'DRAFT', label: 'Tiếp nhận', count: countsByStatus['DRAFT'] ?? 0 },
      { key: 'IN_PLANNING', label: 'Kế hoạch', count: countsByStatus['IN_PLANNING'] ?? 0, highlight: true },
      { key: 'PENDING_APPROVAL', label: 'Chờ duyệt', count: countsByStatus['PENDING_APPROVAL'] ?? 0 },
      { key: 'APPROVED', label: 'Đã duyệt', count: countsByStatus['APPROVED'] ?? 0 },
      { key: 'IN_PROGRESS', label: 'Đang sửa', count: countsByStatus['IN_PROGRESS'] ?? 0 },
      { key: 'BILLING_REQUESTED', label: 'Chờ TT', count: countsByStatus['BILLING_REQUESTED'] ?? 0 },
      { key: 'FINANCIAL_CLEARED', label: 'Chờ giao', count: countsByStatus['FINANCIAL_CLEARED'] ?? 0 },
      { key: 'CLOSED', label: 'Hoàn tất', count: countsByStatus['CLOSED'] ?? 0 },
    ];
  }, [data?.charts?.stagePipeline, data?.charts?.distribution, data?.actionableList]);

  // Tỷ trọng giai đoạn lệnh xe thực tế từ API (Telemetry Mini-Bars)
  const intakeTelemetry = useMemo(() => {
    const activeKeys = ['IN_PLANNING', 'APPROVED', 'IN_PROGRESS'];
    const waitingKeys = ['DRAFT', 'PENDING_APPROVAL', 'BILLING_REQUESTED', 'FINANCIAL_CLEARED'];

    const filteredStages =
      telemetryTab === 'ACTIVE'
        ? managerStageBars.filter((s) => activeKeys.includes(s.key))
        : telemetryTab === 'WAITING'
        ? managerStageBars.filter((s) => waitingKeys.includes(s.key))
        : managerStageBars.slice(0, 5);

    const totalStageCount = managerStageBars.reduce((acc, s) => acc + s.count, 0);
    const denominator = Math.max(1, totalStageCount);

    return filteredStages.map((stage) => ({
      label: stage.label,
      count: stage.count,
      pct: totalStageCount > 0 ? Math.round((stage.count / denominator) * 100) : 0,
    }));
  }, [managerStageBars, telemetryTab]);

  return (
    <div className="flex flex-col min-w-0 w-full space-y-6">
      {/* Filter Bar */}
      <DashboardFilterBar
        period={period}
        onPeriodChange={setPeriod}
        onRefresh={refetch}
        isRefreshing={isRefreshing}
        lastUpdated={lastUpdated}
      />

      {error && (
        <div
          role="alert"
          className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5 text-xs font-semibold text-rose-800">
            <span className="material-symbols-outlined text-[20px] text-rose-600">error</span>
            <span>Không thể tải dữ liệu điều hành xưởng: {error}</span>
          </div>
          <button
            type="button"
            onClick={refetch}
            className="h-9 px-3.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-colors cursor-pointer"
          >
            Thử lại
          </button>
        </div>
      )}

      {/* KPI Cards (Matched to Catalogs Bento Palette) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {isLoading
          ? [0, 1, 2].map((idx) => (
              <div
                key={idx}
                data-testid="kpi-card"
                className="rounded-2xl p-5 min-h-[144px] bg-white border border-slate-200/80 animate-pulse flex flex-col justify-between"
              >
                <div className="flex justify-between items-center">
                  <div className="h-3.5 w-28 bg-slate-200 rounded" />
                  <div className="w-8 h-8 rounded-lg bg-slate-100" />
                </div>
                <div className="h-8 w-32 bg-slate-200 rounded mt-3" />
                <div className="h-3 w-40 bg-slate-100 rounded mt-2" />
              </div>
            ))
          : (data?.kpis || []).map((kpi, index) => {
              const theme = MANAGER_TILE_THEMES[index % MANAGER_TILE_THEMES.length];

              const inExecCount = managerStageBars
                .filter((s) => ['IN_PLANNING', 'APPROVED', 'IN_PROGRESS'].includes(s.key))
                .reduce((acc, s) => acc + s.count, 0);
              const totalStageCount = managerStageBars.reduce((acc, s) => acc + s.count, 0);
              const realSplitPct =
                totalStageCount > 0
                  ? Math.round((inExecCount / totalStageCount) * 100)
                  : Number(kpi.value) > 0
                  ? 100
                  : 0;

              const numVal = typeof kpi.value === 'number' ? kpi.value : Number(kpi.value);
              const prevVal = typeof kpi.prevValue === 'number' ? kpi.prevValue : undefined;
              const delta =
                prevVal !== undefined && !isNaN(numVal) && prevVal > 0
                  ? ((numVal - prevVal) / prevVal) * 100
                  : null;

              const formattedValue =
                typeof kpi.value === 'number'
                  ? kpi.format === 'currency'
                    ? formatVND(kpi.value, true)
                    : formatNumber(kpi.value)
                  : kpi.value;

              const iconName =
                kpi.key === 'totalRevenue'
                  ? 'payments'
                  : kpi.key === 'activeWorkOrders'
                  ? 'car_repair'
                  : 'timer_off';

              let footerText = '';
              if (index === 0) footerText = 'Doanh số hóa đơn đã quyết toán';
              else if (index === 2) footerText = 'Cảnh báo công việc vượt SLA';

              return (
                <div
                  key={kpi.key}
                  data-testid="kpi-card"
                  className={`rounded-2xl p-5 min-h-[144px] flex flex-col justify-between transition-all ${theme.container}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className={`block text-xs font-semibold tracking-wide truncate ${theme.label}`}>
                        {kpi.label}
                      </span>
                      <div className="mt-2 flex items-baseline gap-2 flex-wrap">
                        <span className="font-mono text-2xl sm:text-3xl font-extrabold tracking-tight tabular-nums">
                          {formattedValue}
                        </span>
                        {kpi.unit && (
                          <span className={`text-xs font-medium ${theme.unit}`}>{kpi.unit}</span>
                        )}
                        {delta !== null && (
                          <span className={`px-2 py-0.5 rounded-md text-xs font-semibold font-mono tabular-nums ${theme.badge}`}>
                            {delta > 0 ? '+' : ''}{delta.toFixed(1)}%
                          </span>
                        )}
                      </div>
                    </div>
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${theme.iconBg}`}
                    >
                      <span className={`material-symbols-outlined text-[18px] ${theme.icon}`} aria-hidden="true">
                        {iconName}
                      </span>
                    </div>
                  </div>

                  {index === 1 ? (
                    <div className={`mt-3 pt-2.5 border-t ${theme.divider}`}>
                      <div className="h-1.5 w-full bg-white/25 rounded-full overflow-hidden mb-1.5">
                        <div
                          style={{ width: `${Math.max(0, Math.min(100, realSplitPct))}%` }}
                          className="h-full bg-white rounded-full transition-[width] duration-300"
                        />
                      </div>
                      <div className={`flex justify-between text-[11px] font-medium ${theme.subtitle}`}>
                        <span>Đang xử lý ({realSplitPct}%)</span>
                        <span>Chờ duyệt / TT</span>
                      </div>
                    </div>
                  ) : (
                    <div className={`mt-3 pt-2.5 border-t ${theme.divider} flex items-center justify-between gap-2`}>
                      <span className={`text-[11px] truncate ${theme.subtitle}`}>{footerText}</span>
                    </div>
                  )}
                </div>
              );
            })}
      </div>

      {/* Visual Analytics Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <DashboardTrendChart
            title="Biểu đồ Doanh thu Quyết toán Thực tế"
            data={data?.charts?.trend || []}
            format="currency"
            height={360}
            isLoading={isLoading}
          />
        </div>
        <div>
          <DashboardStatusBreakdown
            title="Cơ cấu Lệnh xe Đang Mở"
            data={statusBreakdownData}
            selectedCategory={selectedStatusFilter}
            onSelectCategory={handleToggleStatusFilter}
            height={360}
            isLoading={isLoading}
          />
        </div>
      </div>

      {/* Bento Row: Phân bổ 8 giai đoạn quy trình xưởng & Lưu lượng kênh tiếp nhận (Phong cách SA) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8">
          <DashboardStageBars
            title="Phân bổ phiếu công việc theo 8 giai đoạn quy trình xưởng"
            stages={managerStageBars}
            selectedStageKey={selectedStatusFilter}
            highlightTooltipTitle="Kế hoạch thi công"
            highlightTooltipPrimaryText={`Thực tế: ${managerStageBars.find((s) => s.highlight)?.count || 0} xe`}
            highlightTooltipSecondaryText="Ưu tiên bố trí khoang"
            onSelectStage={handleToggleStatusFilter}
            isLoading={isLoading}
          />
        </div>
        <div className="lg:col-span-4">
          <DashboardTelemetryMiniBars
            title="Tỷ trọng giai đoạn lệnh xe"
            items={intakeTelemetry}
            activeTab={telemetryTab}
            onTabChange={(tabId) => setTelemetryTab(tabId as 'ALL' | 'ACTIVE' | 'WAITING')}
            tabs={TELEMETRY_TABS}
            isLoading={isLoading}
          />
        </div>
      </div>

      {/* Active Work Orders Action Table */}
      <div>
        {selectedStatusFilter && (
          <div className="mb-3 flex items-center justify-between text-xs font-medium text-slate-700 bg-blue-50 dark:bg-blue-950/40 p-3 rounded-xl border border-blue-200 dark:border-blue-800">
            <span>
              Đang lọc theo trạng thái:{' '}
              <strong className="text-[#0050cd] dark:text-blue-400">
                {selectedStatusFilter === 'CLOSED'
                  ? 'Hoàn tất (Đã giao xe & Đã đóng)'
                  : WO_STATUS_CONFIG[selectedStatusFilter]?.label || selectedStatusFilter}
              </strong>
            </span>
            <button
              onClick={() => setSelectedStatusFilter('')}
              className="text-red-500 hover:text-red-700 font-bold px-2 py-0.5 rounded hover:bg-red-50 transition-colors"
            >
              ✕ Hủy lọc
            </button>
          </div>
        )}
        <DashboardActionTable
          title="Hàng Đợi Lệnh Sửa Chữa Đang Xử Lý"
          columns={managerColumns}
          data={filteredWorkOrders}
          searchPlaceholder="Tìm kiếm theo mã hồ sơ, tên khách hoặc biển số..."
          searchFilterKey="woNumber"
          pageSize={10}
          isLoading={isLoading}
          emptyMessage="Không có lệnh sửa chữa nào phù hợp với bộ lọc hiện tại"
        />
      </div>

      {selectedWoId !== null && (
        <ReadOnlyROModal
          workOrderId={selectedWoId}
          onClose={() => setSelectedWoId(null)}
        />
      )}
    </div>
  );
}
