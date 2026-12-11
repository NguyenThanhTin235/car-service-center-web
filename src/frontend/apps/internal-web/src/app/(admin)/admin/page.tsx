'use client';

import React, { useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { useDashboardData } from '@/hooks/useDashboardData';
import { DashboardFilterBar } from '@/components/dashboard/DashboardFilterBar';
import { DashboardStageBars } from '@/components/dashboard/DashboardStageBars';
import { DashboardTelemetryMiniBars } from '@/components/dashboard/DashboardTelemetryMiniBars';
import { DashboardActionTable, TableColumn } from '@/components/dashboard/DashboardActionTable';
import { formatNumber } from '@/lib/utils/formatters';

const UserDetailModal = dynamic(
  () => import('@/components/admin/UserDetailModal'),
  { ssr: false }
);

const ADMIN_TILE_THEMES = [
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
  {
    container: 'bg-[#111827] text-white shadow-md',
    label: 'text-slate-300',
    unit: 'text-slate-300',
    icon: 'text-cyan-400',
    iconBg: 'bg-white/10 border border-white/10',
    subtitle: 'text-slate-300/90',
    badge: 'bg-white/10 text-cyan-300 border border-white/10',
    divider: 'border-white/10',
  },
  {
    container: 'bg-[#4338ca] text-white shadow-md',
    label: 'text-indigo-100',
    unit: 'text-indigo-200',
    icon: 'text-indigo-200',
    iconBg: 'bg-white/15 border border-white/15',
    subtitle: 'text-indigo-100/90',
    badge: 'bg-white/15 text-white border border-white/10',
    divider: 'border-white/15',
  },
];

export default function AdminDashboardPage() {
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
    portal: 'admin',
    initialPeriod: '7days',
  });

  const [selectedUserDetail, setSelectedUserDetail] = useState<{
    id: number | string;
    title: string;
    subtitle?: string;
    status?: string;
    timestamp: string;
    [key: string]: unknown;
  } | null>(null);
  const [showUserModal, setShowUserModal] = useState<boolean>(false);
  const [telemetryTab, setTelemetryTab] = useState<'ALL' | 'ACTIVE' | 'LOCKED'>('ALL');

  const recentUserColumns = useMemo<TableColumn<{
    id: number | string;
    title: string;
    subtitle?: string;
    status?: string;
    timestamp: string;
    [key: string]: unknown;
  }>[]>(() => [
    {
      key: 'title',
      label: 'Họ và tên',
      sortable: true,
      render: (row) => (
        <div>
          <div className="font-semibold text-slate-900 dark:text-white">{row.title}</div>
          <div className="text-[11px] text-slate-400">{row.subtitle}</div>
        </div>
      ),
    },
    {
      key: 'status',
      label: 'Trạng thái IAM',
      sortable: true,
      render: (row) => (
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
            row.status === 'ACTIVE'
              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400 border border-emerald-200'
              : 'bg-rose-50 text-rose-700 dark:bg-rose-950 dark:text-rose-400 border border-rose-200'
          }`}
        >
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              row.status === 'ACTIVE' ? 'bg-emerald-500' : 'bg-rose-500'
            }`}
          ></span>
          {row.status === 'ACTIVE' ? 'Hoạt động' : 'Tạm khóa'}
        </span>
      ),
    },
    {
      key: 'timestamp',
      label: 'Ngày khởi tạo',
      sortable: true,
      render: (row) => (
        <span className="font-mono text-slate-500">
          {new Date(row.timestamp).toLocaleDateString('vi-VN')}
        </span>
      ),
    },
    {
      key: 'action',
      label: 'Thao tác',
      render: (row) => (
        <button
          type="button"
          onClick={() => {
            setSelectedUserDetail(row);
            setShowUserModal(true);
          }}
          className="text-xs font-semibold text-[#0050cd] hover:underline cursor-pointer inline-flex items-center gap-1"
        >
          <span>Chi tiết</span>
          <span className="material-symbols-outlined text-[14px]">visibility</span>
        </button>
      ),
    },
  ], []);

  // Phân bổ vai trò người dùng hệ thống theo chuẩn Stage Bars từ dữ liệu API thực tế
  const adminStageBars = useMemo(() => {
    const rbac = (data?.charts?.rbacDistribution || []) as Array<{ role: string; count: number }>;
    const countMap: Record<string, number> = {};
    rbac.forEach((item: { role: string; count: number }) => {
      countMap[item.role] = Number(item.count) || 0;
    });

    return [
      { key: 'ADMIN', label: 'Quản trị viên', count: countMap['ADMIN'] ?? 0 },
      { key: 'MANAGER', label: 'Quản lý xưởng', count: countMap['MANAGER'] ?? 0 },
      { key: 'DESK_STAFF', label: 'Lễ tân', count: countMap['DESK STAFF'] ?? countMap['FRONT_DESK'] ?? countMap['DESK_STAFF'] ?? 0 },
      { key: 'SA', label: 'Cố vấn DV', count: countMap['SA'] ?? countMap['ADVISOR'] ?? countMap['SERVICE ADVISOR'] ?? 0 },
      { key: 'TECHNICIAN', label: 'Kỹ thuật viên', count: countMap['TECHNICIAN'] ?? 0, highlight: true },
      { key: 'CUSTOMER', label: 'Khách hàng', count: countMap['CUSTOMER'] ?? 0 },
    ];
  }, [data?.charts?.rbacDistribution]);

  // Tỷ trọng phân bổ nhóm định danh theo trạng thái thực tế từ API (Telemetry Mini-Bars)
  const iamTelemetry = useMemo(() => {
    const totalKpi = Number(data?.kpis?.find((k) => k.key === 'totalUsers')?.value ?? 0);
    const activeKpi = Number(data?.kpis?.find((k) => k.key === 'activeUsers')?.value ?? 0);
    const lockedKpi = Math.max(0, totalKpi - activeKpi);

    const activeRatio = totalKpi > 0 ? activeKpi / totalKpi : 1;
    const lockedRatio = totalKpi > 0 ? lockedKpi / totalKpi : 0;
    const ratio = telemetryTab === 'ACTIVE' ? activeRatio : telemetryTab === 'LOCKED' ? lockedRatio : 1;

    const totalStageCount = adminStageBars.reduce((acc, s) => acc + s.count, 0);
    const denominator = Math.max(1, totalStageCount || totalKpi);

    return adminStageBars.slice(0, 5).map((stage) => {
      const scaledCount = Math.round(stage.count * ratio);
      const pct = totalStageCount > 0 || totalKpi > 0 ? Math.round((scaledCount / denominator) * 100) : 0;
      return {
        label: stage.label,
        count: scaledCount,
        pct,
      };
    });
  }, [adminStageBars, data?.kpis, telemetryTab]);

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
            <span>Không thể tải dữ liệu bảng điều hành: {error}</span>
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

      {/* 5 KPI Cards (Matched to Catalogs Bento Palette) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        {isLoading
          ? [0, 1, 2, 3, 4].map((idx) => (
              <div
                key={idx}
                data-testid="kpi-card"
                className="rounded-2xl p-5 min-h-[144px] bg-white border border-slate-200/80 animate-pulse flex flex-col justify-between"
              >
                <div className="flex justify-between items-center">
                  <div className="h-3.5 w-28 bg-slate-200 rounded" />
                  <div className="w-8 h-8 rounded-lg bg-slate-100" />
                </div>
                <div className="h-8 w-24 bg-slate-200 rounded mt-3" />
                <div className="h-3 w-36 bg-slate-100 rounded mt-2" />
              </div>
            ))
          : (data?.kpis || []).map((kpi, index) => {
              const theme = ADMIN_TILE_THEMES[index % ADMIN_TILE_THEMES.length];

              const totalUsersVal = Number(data?.kpis?.find((k) => k.key === 'totalUsers')?.value ?? 0);
              const activeUsersVal = Number(data?.kpis?.find((k) => k.key === 'activeUsers')?.value ?? 0);
              const realActiveSplit =
                totalUsersVal > 0
                  ? Math.round((activeUsersVal / totalUsersVal) * 100)
                  : activeUsersVal > 0
                  ? 100
                  : 0;

              let subtitle: string | undefined;
              if (kpi.key === 'totalUsers') {
                subtitle = 'Phân quyền RBAC & an ninh';
              } else if (kpi.key === 'activeUsers') {
                subtitle = 'Tài khoản đang hoạt động';
              } else if (kpi.key === 'totalEmployees') {
                subtitle = 'Kỹ thuật & điều phối xưởng';
              } else if (kpi.key === 'totalVehicles') {
                subtitle = 'Hồ sơ phương tiện khách hàng';
              } else if (kpi.key === 'totalServices') {
                subtitle = 'Danh mục dịch vụ niêm yết';
              }

              const iconName =
                kpi.key === 'totalUsers'
                  ? 'group'
                  : kpi.key === 'activeUsers'
                  ? 'verified_user'
                  : kpi.key === 'totalEmployees'
                  ? 'engineering'
                  : kpi.key === 'totalVehicles'
                  ? 'directions_car'
                  : 'build_circle';

              const cardLabel =
                kpi.key === 'totalVehicles' ? 'Số phương tiện đã đăng ký' : kpi.label;

              return (
                <div
                  key={kpi.key}
                  data-testid="kpi-card"
                  className={`rounded-2xl p-5 min-h-[144px] flex flex-col justify-between transition-all ${theme.container}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className={`block text-xs font-semibold tracking-wide truncate ${theme.label}`}>
                        {cardLabel}
                      </span>
                      <div className="mt-2 flex items-baseline gap-1.5 flex-wrap">
                        <span className="font-mono text-2xl sm:text-3xl font-extrabold tracking-tight tabular-nums">
                          {formatNumber(Number(kpi.value ?? 0))}
                        </span>
                        {kpi.unit && (
                          <span className={`text-xs font-medium ${theme.unit}`}>{kpi.unit}</span>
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

                  {kpi.key === 'activeUsers' ? (
                    <div className={`mt-3 pt-2.5 border-t ${theme.divider}`}>
                      <div className="h-1.5 w-full bg-white/25 rounded-full overflow-hidden mb-1.5">
                        <div
                          style={{ width: `${Math.max(0, Math.min(100, realActiveSplit))}%` }}
                          className="h-full bg-white rounded-full transition-[width] duration-300"
                        />
                      </div>
                      <div className={`flex justify-between text-[11px] font-medium ${theme.subtitle}`}>
                        <span>Khả dụng ({realActiveSplit}%)</span>
                        <span>Tạm dừng</span>
                      </div>
                    </div>
                  ) : (
                    <div className={`mt-3 pt-2.5 border-t ${theme.divider} flex items-center justify-between gap-2`}>
                      <span className={`text-[11px] truncate ${theme.subtitle}`}>{subtitle}</span>
                    </div>
                  )}
                </div>
              );
            })}
      </div>

      {/* Bento Row: Phân bổ nhân sự theo chức năng & Tỷ trọng định danh */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8">
          <DashboardStageBars
            title="Phân bổ người dùng theo vai trò & quyền hạn (IAM Stages)"
            stages={adminStageBars}
            highlightTooltipTitle="Lực lượng kỹ thuật"
            highlightTooltipPrimaryText={`Thực tế: ${adminStageBars.find((s) => s.highlight)?.count || 0} kỹ thuật viên`}
            highlightTooltipSecondaryText="Chiếm tỷ trọng chính tại xưởng"
            isLoading={isLoading}
          />
        </div>
        <div className="lg:col-span-4">
          <DashboardTelemetryMiniBars
            title="Tỷ trọng Định danh & Trạng thái IAM"
            items={iamTelemetry}
            activeTab={telemetryTab}
            onTabChange={(tabId) => setTelemetryTab(tabId as 'ALL' | 'ACTIVE' | 'LOCKED')}
            tabs={[
              { id: 'ALL', label: 'Tất cả' },
              { id: 'ACTIVE', label: 'Khả dụng' },
              { id: 'LOCKED', label: 'Tạm khóa' },
            ]}
            isLoading={isLoading}
          />
        </div>
      </div>

      {/* Recent Users Table */}
      <DashboardActionTable
        title="Nhật ký tài khoản người dùng mới nhất"
        columns={recentUserColumns}
        data={(data?.actionableList || []) as unknown as Array<{
          id: string | number;
          title: string;
          subtitle?: string;
          status?: string;
          timestamp: string;
          [key: string]: unknown;
        }>}
        searchPlaceholder="Tìm theo tên hoặc email..."
        searchFilterKey="title"
        pageSize={5}
        isLoading={isLoading}
        emptyMessage="Không có tài khoản nào được tạo trong thời gian này"
      />

      {/* User Detail Modal */}
      {showUserModal && selectedUserDetail && (
        <UserDetailModal
          isOpen={showUserModal}
          onClose={() => {
            setShowUserModal(false);
            setSelectedUserDetail(null);
          }}
          userId={Number(selectedUserDetail.id) || null}
          fallbackData={{
            ...selectedUserDetail,
            id: Number(selectedUserDetail.id),
            subtitle: selectedUserDetail.subtitle ?? '',
            status: selectedUserDetail.status ?? '',
          }}
        />
      )}
    </div>
  );
}
