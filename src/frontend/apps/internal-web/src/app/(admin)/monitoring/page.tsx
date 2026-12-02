'use client';

import React from 'react';
import Link from 'next/link';
import StatusPill from '@/components/shared/StatusPill';
import MonitoringShell from '@/components/admin/monitoring/MonitoringShell';
import { ThresholdBar } from '@/components/admin/monitoring/MonitoringCharts';
import {
  formatBudgetAlertState,
  formatBusinessSeverity,
  formatOverallStatus,
  formatRedisStatus,
  formatStorageProvider,
  formatUptimeVi,
} from '@/components/admin/monitoring/monitoring-labels';
import { monitoringApi } from '@/lib/api/monitoring.api';
import { useMonitoringPoll } from '@/hooks/useMonitoringPoll';

export default function MonitoringOverviewPage() {
  const { data, loading, refreshing, error, lastUpdatedAt, isStale, refetch } =
    useMonitoringPoll((signal) => monitoringApi.getOverview(signal), 30_000);

  return (
    <MonitoringShell
      lastUpdatedAt={lastUpdatedAt}
      isRefreshing={refreshing}
      isStale={isStale}
      pollIntervalSec={30}
      onRefresh={refetch}
    >
      {error && !data ? (
        <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center space-y-3">
          <p className="text-sm font-medium text-rose-800">{error}</p>
          <button
            type="button"
            onClick={refetch}
            className="px-4 py-2 rounded-lg bg-rose-600 text-white text-xs font-medium hover:bg-rose-700"
          >
            Thử lại
          </button>
        </div>
      ) : loading && !data ? (
        <div className="space-y-4 animate-pulse" aria-busy="true">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="h-36 rounded-2xl bg-slate-200/70" />
            <div className="h-36 rounded-2xl bg-slate-200/70" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-36 rounded-2xl bg-white border border-slate-200" />
            ))}
          </div>
        </div>
      ) : data ? (
        <div className="space-y-6">
          {/* 2 Hero Cards matching Admin Portal Palette */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="relative rounded-2xl bg-[#0c2340] text-white p-5 shadow-md overflow-hidden">
              <div className="absolute inset-0 saas-subtle-grid pointer-events-none opacity-35" />
              <div className="relative z-10 flex items-start justify-between gap-4">
                <div>
                  <span className="text-xs font-semibold tracking-wide text-zinc-300">
                    Trạng thái tổng thể hệ thống
                  </span>
                  <div className="mt-2 flex items-center gap-2.5 flex-wrap">
                    <span className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                      {data.overallStatus === 'HEALTHY'
                        ? 'Hoạt động ổn định'
                        : data.overallStatus === 'WARNING'
                          ? 'Có cảnh báo cần chú ý'
                          : 'Sự cố nghiêm trọng'}
                    </span>
                    <StatusPill
                      label={formatOverallStatus(data.overallStatus)}
                      tone={
                        data.overallStatus === 'HEALTHY'
                          ? 'success'
                          : data.overallStatus === 'WARNING'
                            ? 'warning'
                            : 'danger'
                      }
                    />
                  </div>
                  <p className="mt-2.5 text-xs text-zinc-300">
                    Thời gian hoạt động Backend:{' '}
                    <span className="font-mono tabular-nums font-semibold text-white">
                      {formatUptimeVi(data.runtime.uptimeSeconds)}
                    </span>{' '}
                    · Tỷ lệ sẵn sàng 24 giờ:{' '}
                    <span className="font-mono tabular-nums font-semibold text-white">
                      {data.security?.uptimePercent24h ?? 100}%
                    </span>
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-[#0050cd] text-white p-5 shadow-md shadow-[#0050cd]/20 flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold tracking-wide text-blue-100">
                  Hiệu suất API &amp; Cảnh báo hạ tầng
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-white/15 border border-white/20 text-[11px] font-semibold">
                  <span className="font-mono tabular-nums">{data.alarms.activeAlarmCount}</span>{' '}
                  cảnh báo đang kích hoạt
                </span>
              </div>
              <div className="grid grid-cols-3 divide-x divide-white/20 pt-3 mt-3 border-t border-white/15">
                <div className="pr-3">
                  <div className="text-[11px] font-medium text-blue-100">Độ trễ P95</div>
                  <div className="text-xl sm:text-2xl font-extrabold font-mono tabular-nums mt-0.5">
                    {data.api.p95Ms}ms
                  </div>
                </div>
                <div className="px-3">
                  <div className="text-[11px] font-medium text-blue-100">Tỷ lệ lỗi 5xx</div>
                  <div className="text-xl sm:text-2xl font-extrabold font-mono tabular-nums mt-0.5">
                    {data.api.errorRatePercent}%
                  </div>
                </div>
                <div className="pl-3">
                  <div className="text-[11px] font-medium text-blue-100">Chi phí AWS</div>
                  <div className="text-xl sm:text-2xl font-extrabold font-mono tabular-nums mt-0.5">
                    {data.budget.actualUsd !== null
                      ? `$${data.budget.actualUsd}/$${data.budget.limitUsd}`
                      : 'Cục bộ'}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 6-Module Health Matrix */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* M1: Infrastructure */}
            <Link
              href="/monitoring/infrastructure"
              className="rounded-2xl bg-white border border-slate-200/90 p-5 shadow-xs hover:border-[#0050cd] transition-colors space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-slate-900">1. Hạ tầng AWS (EC2 / RDS)</h2>
                <StatusPill
                  label={
                    data.infrastructure.sourceStatus === 'OK'
                      ? 'Đã kết nối'
                      : data.infrastructure.sourceStatus === 'UNCONFIGURED'
                        ? 'Cục bộ'
                        : 'Gián đoạn'
                  }
                  tone={data.infrastructure.sourceStatus === 'OK' ? 'success' : 'neutral'}
                />
              </div>
              {data.infrastructure.sourceStatus === 'OK' ? (
                <div className="space-y-2">
                  <ThresholdBar label="CPU máy chủ EC2" value={data.infrastructure.ec2CpuPercent} max={100} />
                  <ThresholdBar label="RAM máy chủ EC2" value={data.infrastructure.ec2RamPercent} max={100} />
                  <ThresholdBar label="CPU cơ sở dữ liệu RDS" value={data.infrastructure.rdsCpuPercent} max={100} />
                </div>
              ) : (
                <p className="text-xs text-slate-500">
                  {data.infrastructure.reason || 'Chưa kết nối AWS CloudWatch'}
                </p>
              )}
            </Link>

            {/* M2 & M3: App & API */}
            <Link
              href="/monitoring/application-api"
              className="rounded-2xl bg-white border border-slate-200/90 p-5 shadow-xs hover:border-[#0050cd] transition-colors space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-slate-900">2-3. Ứng dụng &amp; API</h2>
                <StatusPill
                  label={data.api.errorRatePercent > 5 ? 'Cảnh báo' : 'Ổn định'}
                  tone={data.api.errorRatePercent > 5 ? 'danger' : 'success'}
                />
              </div>
              <div className="space-y-2.5">
                <ThresholdBar
                  label={`Bộ nhớ Heap (${data.runtime.heapUsedMb}/${data.runtime.heapLimitMb} MB)`}
                  value={data.runtime.heapUsedPercent}
                  max={100}
                />
                <div className="flex items-center justify-between text-xs pt-1">
                  <span className="text-slate-500">Độ trễ Event Loop P95 / Yêu cầu (1 giờ)</span>
                  <span className="font-mono tabular-nums font-semibold text-slate-800">
                    {data.runtime.eventLoopP95Ms}ms · {data.api.totalRequests} yêu cầu
                  </span>
                </div>
              </div>
            </Link>

            {/* M4: DB & Integrations */}
            <Link
              href="/monitoring/integrations"
              className="rounded-2xl bg-white border border-slate-200/90 p-5 shadow-xs hover:border-[#0050cd] transition-colors space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-slate-900">4. CSDL &amp; Tích hợp</h2>
                <StatusPill
                  label={data.integrations?.databaseConnected ? 'MySQL hoạt động' : 'MySQL mất kết nối'}
                  tone={data.integrations?.databaseConnected ? 'success' : 'danger'}
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="rounded-xl bg-slate-50 border border-slate-200/60 p-3">
                  <div className="text-xs text-slate-500">Bộ nhớ đệm Redis</div>
                  <div className="text-sm font-bold text-slate-900 mt-0.5">
                    {data.integrations?.redisStatus ? formatRedisStatus(data.integrations.redisStatus) : '—'}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200/60 p-3">
                  <div className="text-xs text-slate-500">Kết nối Socket.IO</div>
                  <div className="text-sm font-mono tabular-nums font-bold text-slate-900 mt-0.5">
                    {data.integrations?.socketClients ?? 0}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200/60 p-3">
                  <div className="text-xs text-slate-500">Độ trễ SQL TB</div>
                  <div className="text-sm font-mono tabular-nums font-bold text-slate-900 mt-0.5">
                    {data.integrations?.avgQueryMs ?? 0}ms
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200/60 p-3">
                  <div className="text-xs text-slate-500">Lưu trữ tệp</div>
                  <div className="text-sm font-bold text-slate-900 mt-0.5">
                    {data.integrations?.storageProvider ? formatStorageProvider(data.integrations.storageProvider) : '—'}
                  </div>
                </div>
              </div>
            </Link>

            {/* M5: Business Process */}
            <Link
              href="/monitoring/business"
              className="rounded-2xl bg-white border border-slate-200/90 p-5 shadow-xs hover:border-[#0050cd] transition-colors space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-slate-900">5. Vận hành Nghiệp vụ</h2>
                <StatusPill
                  label={formatBusinessSeverity(data.business?.overallStatus || 'OK')}
                  tone={
                    data.business?.overallStatus === 'CRITICAL'
                      ? 'danger'
                      : data.business?.overallStatus === 'WARNING'
                        ? 'warning'
                        : 'success'
                  }
                />
              </div>
              <div className="flex items-center gap-5 text-sm pt-1">
                <div>
                  <span className="text-xs text-slate-500">Nghiêm trọng:</span>{' '}
                  <span className="font-mono tabular-nums font-bold text-rose-600">
                    {data.business?.criticalCount ?? 0}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-slate-500">Cảnh báo tồn đọng:</span>{' '}
                  <span className="font-mono tabular-nums font-bold text-amber-600">
                    {data.business?.warningCount ?? 0}
                  </span>
                </div>
              </div>
            </Link>

            {/* M6: Security & Alerts */}
            <Link
              href="/monitoring/security-alerts"
              className="rounded-2xl bg-white border border-slate-200/90 p-5 shadow-xs hover:border-[#0050cd] transition-colors space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-slate-900">6. Bảo mật &amp; Cảnh báo</h2>
                <StatusPill
                  label={`${data.alarms.activeAlarmCount} cảnh báo AWS`}
                  tone={data.alarms.activeAlarmCount > 0 ? 'danger' : 'success'}
                />
              </div>
              <div className="flex items-center gap-5 text-sm pt-1">
                <div>
                  <span className="text-xs text-slate-500">Đăng nhập lỗi (24 giờ):</span>{' '}
                  <span className="font-mono tabular-nums font-bold text-slate-900">
                    {data.security?.loginFailed24h ?? 0}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-slate-500">Từ chối quyền 403:</span>{' '}
                  <span className="font-mono tabular-nums font-bold text-slate-900">
                    {data.security?.accessDenied24h ?? 0}
                  </span>
                </div>
              </div>
            </Link>

            {/* Budget Summary */}
            <Link
              href="/monitoring/infrastructure"
              className="rounded-2xl bg-white border border-slate-200/90 p-5 shadow-xs hover:border-[#0050cd] transition-colors space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-slate-900">Ngân sách AWS hàng tháng</h2>
                <StatusPill
                  label={
                    data.budget.sourceStatus === 'OK'
                      ? formatBudgetAlertState(data.budget.alertState)
                      : 'Chưa kết nối'
                  }
                  tone={
                    data.budget.alertState.startsWith('WARNING')
                      ? 'warning'
                      : data.budget.sourceStatus === 'OK'
                        ? 'success'
                        : 'neutral'
                  }
                />
              </div>
              <ThresholdBar
                label={`Ngân sách $${data.budget.limitUsd}/tháng`}
                value={data.budget.usedPercent}
                max={100}
                warnAt={80}
                dangerAt={100}
              />
            </Link>
          </div>
        </div>
      ) : null}
    </MonitoringShell>
  );
}
